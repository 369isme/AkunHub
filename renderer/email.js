'use strict';
/* Email Terpadu (v1.1.66, user 15:47: "email saya banyak lebih
 * 30, bisa gk ada menu semua email pesan yg masuk bisa dalam 1
 * notifikasi/chat ... pesan email masuk dalam 1 ruang").
 *
 * Satu ruang daftar gabungan dari SEMUA akun email di AkunHub
 * (Gmail/Outlook/Proton + layanan email custom), dicek nyata
 * dari sesi login masing-masing lewat main (email:check-accounts,
 * view sliver seperti peserta Group Room). Tidak ada pesan
 * palsu: akun belum login / kotak masuk tidak ketemu tampil
 * jujur per akun. Klik pesan membuka akun email itu di tabnya
 * dan menandai sudah dilihat lokal (badge berkurang); status
 * dibaca di layanan aslinya tidak diubah aplikasi.
 *
 * emailState dideklarasikan di renderer.js (dimuat loadAccounts,
 * disimpan persist + sanitizer main). */

let emailChecking = false;
let emailFilterAccount = '';
let emailQuery = '';
let emailTimer = null;
let emailFirstTimer = null;

function emailServiceIds() {
  return SERVICES.filter((s) => ['gmail', 'outlook', 'proton'].includes(s.id)
    || (typeof commandCategory === 'function' && commandCategory(s) === 'email')).map((s) => s.id);
}
function emailAccounts() {
  const ids = emailServiceIds();
  return accounts.filter((a) => ids.includes(a.serviceId));
}
function emailMsgKey(m) { return m.accountId + '::' + m.id; }
/* v1.5.42 (user: pill '4 Gmail'/'2 Gmail' saja yang diubah ke
 * emailnya): teks pill = alamat email sumber pesan itu masuk.
 * Urutan bukti: alamat terpanen dari sesi login akun itu,
 * lalu label email akun bila memang alamat lengkap, terakhir
 * nama akun apa adanya (jujur, tidak dikarang). */
function emailSourceLabel(m, acc) {
  const harvested = String((m && m.accountEmail) || '').trim();
  if (harvested.includes('@')) return harvested;
  const st = (emailState.accountStatus[m.accountId] || {});
  if (String(st.accountEmail || '').includes('@')) return st.accountEmail;
  const label = String((acc && acc.email) || '').trim();
  if (label.includes('@')) return label;
  return acc ? acc.name : m.accountId;
}
function emailSeenSet() { return new Set(Array.isArray(emailState.seen) ? emailState.seen : []); }
function emailUnreadCount() {
  const seen = emailSeenSet();
  return (emailState.messages || []).filter((m) => m.unread && !seen.has(emailMsgKey(m))).length;
}
function updateEmailBadges() {
  /* v1.1.82: Email Terpadu TIDAK di sidebar lagi — badge
   * hanya di panel tab Akun Dashboard. */
  const n = emailUnreadCount();
  const dash = $('#emailDashBadge');
  if (dash) {
    dash.textContent = n > 99 ? '99+' : String(n);
    dash.style.display = n > 0 ? '' : 'none';
  }
}
/* Panel masuk di tab Akun Dashboard, di atas grup Gmail
 * (user 15:47 "taro sini") + badge belum dibaca di situ juga. */
function emailDashboardPanelHTML() {
  /* v1.1.82 (user: "unified email taro sini aja" + koreksi
   * jangan di sidebar): Email Terpadu jadi bagian utama tab
   * Akun di atas Gmail — panel besar ringkasan belum dibaca,
   * Perbarui, Buka Satu Ruang, dan daftar email terbaru
   * langsung tampil di panel bila sudah dicek. Satu pintu
   * saja, tidak duplikat sidebar. */
  const list = emailAccounts();
  const n = emailUnreadCount();
  const ready = list.filter((a) => (emailState.accountStatus[a.id] || {}).status === 'ready').length;
  const sub = !list.length
    ? 'Belum ada akun email — tambah akun Gmail/Outlook/Proton di bawah, lalu semua pesan masuknya berkumpul di sini.'
    : list.length + ' akun email' + (emailState.lastCheckAt ? ' • ' + ready + ' siap • dicek ' + fmtLast(emailState.lastCheckAt) : ' • belum dicek, tekan Perbarui')
      + (n ? ' • ' + n + ' belum dibaca' : ' • tidak ada yang belum dibaca');
  const latest = (typeof emailSortedMessages === 'function' ? emailSortedMessages() : []).slice(0, 5);
  const latestHTML = latest.length
    ? '<div class="email-dash-list">' + latest.map((m) => {
        const acc = accounts.find((a) => a.id === m.accountId);
        const svc = svcById(m.serviceId);
        const isUnread = m.unread && !m.seenLocal;
        return '<button type="button" class="email-msg' + (isUnread ? ' unread' : '') + '" data-email-act="open-msg" data-id="' + esc(emailMsgKey(m)) + '"'
          + ' title="Buka di akun ' + esc(acc ? acc.name : '') + '">'
          + svcLogoTile(svc)
          + '<span class="email-msg-main"><span class="email-msg-top"><b>' + esc(m.sender || '(pengirim tidak terbaca)') + '</b>'
          + (isUnread ? '<span class="main-notif-dot" title="Belum dibaca"></span>' : '')
          + '<span class="email-msg-acc">' + esc(emailSourceLabel(m, acc)) + '</span>'
          + '<span class="email-msg-time">' + esc(m.timeText || fmtLast(new Date(m.timeMs).toISOString())) + '</span></span>'
          + '<span class="email-msg-subject">' + esc(m.subject || '(tanpa subjek)') + '</span></span></button>';
      }).join('') + '</div>'
    : (list.length ? '<p class="email-dash-empty">' + (emailChecking ? 'Sedang mengecek kotak masuk semua akun email…'
        : emailState.lastCheckAt ? 'Belum ada pesan terbaca — akun belum login / kotak masuk tidak ketemu ditandai di Satu Ruang.'
        : 'Tekan Perbarui untuk mengumpulkan pesan masuk semua akun email di sini.') + '</p>' : '');
  return '<div class="email-dash-row">'
    + '<span class="email-dash-ico" aria-hidden="true"><svg viewBox="0 0 24 24"><rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3.5 7 8.5 6 8.5-6"/></svg></span>'
    + '<span class="email-dash-text"><b>Email Terpadu</b><span>' + esc(sub) + '</span></span>'
    + '<span class="side-badge email-dash-badge" id="emailDashBadge" style="display:' + (n > 0 ? '' : 'none') + '">' + (n > 99 ? '99+' : n) + '</span>'
    + '<button type="button" class="prov-btn" data-email-act="refresh"' + (emailChecking || !list.length ? ' disabled' : '') + '>' + (emailChecking ? 'Mengecek…' : '⟳ Perbarui') + '</button>'
    + '<button type="button" class="prov-btn primary" data-email-act="open-page">Buka Satu Ruang →</button>'
    + '</div>' + latestHTML;
}
function emailSortedMessages() {
  const seen = emailSeenSet();
  return [...(emailState.messages || [])]
    .map((m) => ({ ...m, seenLocal: seen.has(emailMsgKey(m)) }))
    .sort((a, b) => (b.timeMs - a.timeMs) || (a.seq - b.seq));
}
function emailStatusChip(acc) {
  const st = emailState.accountStatus[acc.id] || { status: 'unknown' };
  const svc = svcById(acc.serviceId);
  const label = emailChecking && st.status === 'checking' ? 'Mengecek…'
    : st.status === 'ready' ? 'Siap ✓' + (st.unread ? ' • ' + st.unread + ' belum dibaca' : '')
    : st.status === 'login' ? 'Belum login'
    : st.status === 'no-inbox' ? 'Kotak masuk tidak ketemu'
    : 'Belum dicek';
  return '<button type="button" class="email-acc-chip st-' + esc(st.status) + (emailFilterAccount === acc.id ? ' active' : '') + '"'
    + ' data-email-act="filter" data-id="' + esc(acc.id) + '" title="' + esc(st.error || ('Filter pesan dari ' + acc.name)) + '">'
    + svcLogoTile(svc)
    + '<span class="email-acc-name">' + esc(acc.name) + '</span>'
    + '<span class="email-acc-status">' + esc(label) + '</span></button>';
}
function renderEmailPage() {
  const el = $('#page-email');
  if (!el) return;
  const list = emailAccounts();
  const unread = emailUnreadCount();
  let out = mainHead('Email Terpadu',
    'Semua pesan masuk dari ' + list.length + ' akun email kamu dalam satu ruang — dicek nyata dari sesi login tiap akun, tanpa membuka satu-satu. Klik pesan untuk membuka akun emailnya.'
    + (unread ? ' ' + unread + ' belum dibaca.' : '')
    + (emailState.lastCheckAt ? ' Terakhir dicek ' + fmtLast(emailState.lastCheckAt) + '.' : ''));
  out += '<div class="media-row-actions email-toolbar">'
    + '<button type="button" class="prov-btn primary" data-email-act="refresh"' + (emailChecking || !list.length ? ' disabled' : '') + '>'
    + (emailChecking ? 'Mengecek semua akun…' : '⟳ Perbarui') + '</button>'
    + '<label class="email-auto"><input type="checkbox" id="emailAutoCheck"' + (emailState.autoCheck ? ' checked' : '') + ' /> Cek otomatis tiap 5 menit</label>'
    + '<label class="email-search"><input type="search" id="emailSearch" placeholder="Cari pengirim / subjek…" value="' + esc(emailQuery) + '" autocomplete="off" /></label>'
    + (emailFilterAccount ? '<button type="button" class="prov-btn" data-email-act="filter" data-id="">Semua akun</button>' : '')
    + '</div>';
  if (!list.length) {
    out += '<div class="prov-empty">Belum ada akun email di AkunHub. Tambahkan akun Gmail, Outlook, atau Proton Mail dari tab Akun di Dashboard — sesudah login di tab akunnya, pesan masuknya akan berkumpul di sini.</div>';
    el.innerHTML = out;
    return;
  }
  out += '<div class="email-acc-row">' + list.map(emailStatusChip).join('') + '</div>';
  const q = emailQuery.trim().toLowerCase();
  const msgs = emailSortedMessages().filter((m) =>
    (!emailFilterAccount || m.accountId === emailFilterAccount)
    && (!q || (m.sender + ' ' + m.subject + ' ' + m.snippet).toLowerCase().includes(q)));
  if (!msgs.length) {
    out += '<div class="prov-empty">'
      + (emailChecking ? 'Sedang mengecek kotak masuk semua akun email…'
        : !emailState.lastCheckAt ? 'Belum pernah dicek. Tekan Perbarui — tiap akun dicek dari sesi loginnya sendiri.'
        : q || emailFilterAccount ? 'Tidak ada pesan yang cocok dengan filter/pencarian ini.'
        : 'Tidak ada pesan yang terbaca dari kotak masuk akun-akun email. Akun yang belum login / kotak masuknya tidak ketemu ditandai di chip atas — buka akunnya, login, lalu Perbarui.')
      + '</div>';
    el.innerHTML = out;
    bindCustomLogoFallbacks();
    return;
  }
  out += '<div class="email-list">' + msgs.map((m) => {
    const acc = accounts.find((a) => a.id === m.accountId);
    const svc = svcById(m.serviceId);
    const isUnread = m.unread && !m.seenLocal;
    return '<button type="button" class="email-msg' + (isUnread ? ' unread' : '') + '" data-email-act="open-msg" data-id="' + esc(emailMsgKey(m)) + '"'
      + ' title="Buka di akun ' + esc(acc ? acc.name : '') + '">'
      + svcLogoTile(svc)
      + '<span class="email-msg-main">'
      + '<span class="email-msg-top"><b>' + esc(m.sender || '(pengirim tidak terbaca)') + '</b>'
      + (isUnread ? '<span class="main-notif-dot" title="Belum dibaca"></span>' : '')
      + '<span class="email-msg-acc">' + esc(emailSourceLabel(m, acc)) + '</span>'
      + '<span class="email-msg-time">' + esc(m.timeText || fmtLast(new Date(m.timeMs).toISOString())) + '</span></span>'
      + '<span class="email-msg-subject">' + esc(m.subject || '(tanpa subjek)') + '</span>'
      + (m.snippet ? '<span class="email-msg-snippet">' + esc(m.snippet) + '</span>' : '')
      + '</span></button>';
  }).join('') + '</div>';
  el.innerHTML = out;
  bindCustomLogoFallbacks();
}
async function emailCheckAll(manual) {
  const list = emailAccounts();
  if (emailChecking || !list.length) return { ok: false, reason: emailChecking ? 'checking' : 'no-accounts' };
  if (!window.istana || !window.istana.emailCheckAccounts) return { ok: false, reason: 'no-ipc' };
  emailChecking = true;
  const prevKnown = new Set((emailState.messages || []).map(emailMsgKey));
  const hadCheckedBefore = !!emailState.lastCheckAt;
  for (const a of list) {
    const prev = emailState.accountStatus[a.id] || {};
    emailState.accountStatus[a.id] = { ...prev, status: 'checking' };
  }
  if (homePage === 'email') renderEmailPage();
  try {
    const payload = list.map((a) => {
      const svc = svcById(a.serviceId);
      return { serviceId: a.serviceId, accountId: a.id, name: a.name, serviceName: svc ? svc.name : a.serviceId, url: accountUrl(a), proxy: effectiveProxyOf(a) };
    });
    const r = await window.istana.emailCheckAccounts(payload);
    const results = (r && r.results) || [];
    const checkedIds = new Set(results.map((x) => x.accountId));
    let kept = (emailState.messages || []).filter((m) => !checkedIds.has(m.accountId));
    const fresh = [];
    for (const res of results) {
      emailState.accountStatus[res.accountId] = {
        status: res.status || 'no-inbox',
        error: res.error || '',
        checkedAt: new Date().toISOString(),
        unread: res.unread || 0,
        accountEmail: res.accountEmail || (emailState.accountStatus[res.accountId] || {}).accountEmail || '',
        total: res.total || (res.messages || []).length,
      };
      for (const m of res.messages || []) {
        fresh.push({ ...m, accountId: res.accountId, serviceId: res.serviceId, accountEmail: m.accountEmail || res.accountEmail || '' });
      }
    }
    emailState.messages = [...fresh, ...kept].slice(0, 600);
    emailState.lastCheckAt = new Date().toISOString();
    /* Notifikasi hanya pesan BARU yang belum dibaca (bukan
     * panen pertama — itu bukan kejadian baru). */
    if (hadCheckedBefore) {
      const seen = emailSeenSet();
      const baru = fresh.filter((m) => m.unread && !prevKnown.has(emailMsgKey(m)) && !seen.has(emailMsgKey(m)));
      if (baru.length && typeof notifyEvent === 'function') {
        const first = baru[0];
        const acc = accounts.find((a) => a.id === first.accountId);
        notifyEvent('email', baru.length + ' email baru masuk',
          (first.sender || 'Pengirim') + ' — ' + (first.subject || '(tanpa subjek)')
          + (acc ? ' • ' + acc.name : '') + (baru.length > 1 ? ' • dan ' + (baru.length - 1) + ' lainnya' : ''),
          'email', 'email:' + baru.map(emailMsgKey).sort().join(',').slice(0, 180));
      }
    }
    await persist();
    return { ok: true, ready: results.filter((x) => x.status === 'ready').length, total: list.length };
  } catch (err) {
    for (const a of list) {
      if ((emailState.accountStatus[a.id] || {}).status === 'checking') {
        emailState.accountStatus[a.id] = { status: 'no-inbox', error: 'Cek gagal: ' + err.message, checkedAt: new Date().toISOString(), unread: 0, total: 0 };
      }
    }
    if (manual) toast('Cek email gagal: ' + err.message);
    return { ok: false, reason: err.message };
  } finally {
    emailChecking = false;
    updateEmailBadges();
    if (homePage === 'email') renderEmailPage();
    if (homePage === 'dashboard' && state.tab === 'akun') render();
  }
}
function emailScheduleAuto() {
  clearInterval(emailTimer);
  clearTimeout(emailFirstTimer);
  if (!emailState.autoCheck) return;
  /* Ringan: cek pertama 60 detik sesudah aplikasi dibuka (tidak
   * membebani start), lalu tiap 5 menit. Bisa dimatikan. */
  emailFirstTimer = setTimeout(() => { emailCheckAll(false); }, 60000);
  emailTimer = setInterval(() => { emailCheckAll(false); }, 5 * 60 * 1000);
}
function emailInit() {
  updateEmailBadges();
  emailScheduleAuto();
}
document.addEventListener('click', async (e) => {
  const b = e.target.closest('[data-email-act]');
  if (!b) return;
  const act = b.dataset.emailAct;
  if (act === 'open-page') { showHomePage('email'); return; }
  if (act === 'refresh') { await emailCheckAll(true); return; }
  if (act === 'filter') {
    emailFilterAccount = emailFilterAccount === b.dataset.id ? '' : (b.dataset.id || '');
    renderEmailPage();
    return;
  }
  if (act === 'open-msg') {
    const key = b.dataset.id;
    const m = (emailState.messages || []).find((x) => emailMsgKey(x) === key);
    if (!m) return;
    if (!emailState.seen.includes(key)) {
      emailState.seen = [key, ...emailState.seen].slice(0, 2000);
      await persist();
      updateEmailBadges();
    }
    const acc = accounts.find((a) => a.id === m.accountId);
    if (acc) await openAccount(acc);
    else toast('Akun email itu sudah tidak ada di AkunHub.');
  }
});
document.addEventListener('input', (e) => {
  if (e.target.id === 'emailSearch') {
    emailQuery = e.target.value;
    const pos = e.target.selectionStart;
    renderEmailPage();
    const input = $('#emailSearch');
    if (input) { input.focus(); try { input.setSelectionRange(pos, pos); } catch (err) { /* abaikan */ } }
  }
});
document.addEventListener('change', async (e) => {
  if (e.target.id === 'emailAutoCheck') {
    emailState.autoCheck = !!e.target.checked;
    await persist();
    emailScheduleAuto();
    toast(emailState.autoCheck ? 'Cek email otomatis tiap 5 menit: ON' : 'Cek email otomatis: OFF');
  }
});
