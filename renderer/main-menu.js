'use strict';
/* Menu Utama pelengkap (v1.1.47): Pencarian Global, Favorit,
 * Notifikasi. notifications dideklarasikan di renderer.js (urutan
 * muat script — init async bisa lanjut sebelum file ini jalan).
 *
 * Semua isi dari DATA NYATA aplikasi: akun, layanan, Prompt
 * Library, Catatan, Tugas, proyek Studio, Media Vault, riwayat
 * percakapan, laporan riset, dan combo yang benar-benar ada.
 * Notifikasi hanya lahir dari kejadian nyata di aplikasi (render
 * selesai/gagal, sesi Group Room selesai/gagal, tugas jatuh
 * tempo/lewat, pembaruan tersedia, proxy gratis gagal, unduhan
 * masuk Media Vault) — tidak ada notifikasi contoh. */

let globalSearchQuery = '';

function mainHead(title, sub) {
  return '<div class="prov-head"><div class="prov-head-text"><h2 class="prov-title">' + esc(title) + '</h2>'
    + '<p class="prov-sub">' + esc(sub) + '</p></div></div>';
}
function svcLogoTile(svc) {
  if (!svc) return '';
  return '<span class="logo-tile sm">' + window.logoForService(svc) + '</span>';
}
function snippet(text, n) {
  const s = String(text || '').replace(/\s+/g, ' ').trim();
  return s.length > (n || 140) ? s.slice(0, n || 140) + '…' : s;
}

/* ---------------- Pencarian Global ---------------- */
/* Satu kotak cari menembus semua data nyata. Hasil dikelompokkan
 * per jenis; klik hasil membuka tempatnya. Lokal dan cepat:
 * hanya membaca state yang sudah ada di memori. */
function globalSearchEntries() {
  const out = [];
  for (const a of accounts) {
    const svc = svcById(a.serviceId);
    out.push({
      kind: 'Akun', id: a.id, svc,
      title: a.name,
      sub: (svc ? svc.name : a.serviceId) + (a.email ? ' • ' + a.email : '') + (a.workLabel ? ' • ' + a.workLabel : '') + (a.note ? ' • ' + snippet(a.note, 60) : ''),
      body: [a.name, svc ? svc.name : '', a.email, a.workLabel, a.note].join(' '),
    });
  }
  for (const s of SERVICES) {
    const n = accounts.filter((a) => a.serviceId === s.id).length;
    out.push({
      kind: 'Layanan', id: s.id, svc: s,
      title: s.name,
      sub: (n ? n + ' akun' : 'Belum ada akun') + ' • ' + s.url,
      body: [s.name, s.url].join(' '),
    });
  }
  for (const p of promptLibrary) {
    out.push({ kind: 'Prompt', id: p.id, svc: null, title: p.title, sub: (p.tag ? p.tag + ' • ' : '') + 'diubah ' + fmtLast(p.updatedAt), body: [p.title, p.tag, p.body].join(' ') });
  }
  for (const n of catatanList) {
    out.push({ kind: 'Catatan', id: n.id, svc: null, title: n.title, sub: 'diubah ' + fmtLast(n.updatedAt) + (n.body ? ' • ' + snippet(n.body, 90) : ''), body: [n.title, n.body].join(' ') });
  }
  for (const t of tugasList) {
    out.push({
      kind: 'Tugas', id: t.id, svc: null, title: t.title,
      sub: (t.done ? 'Selesai' : 'Belum selesai') + (t.due ? ' • tenggat ' + t.due : '') + ' • prioritas ' + (t.priority || 'sedang'),
      body: [t.title, t.priority, t.due].join(' '),
    });
  }
  for (const p of studioProjects) {
    const svc = SERVICES.find((s) => s.name.toLowerCase() === String(p.serviceName || '').toLowerCase()) || null;
    out.push({
      kind: 'Proyek Studio', id: p.id, svc, title: p.title,
      sub: (p.serviceName || '') + ' • ' + (p.scenes || []).length + ' adegan • diubah ' + fmtLast(p.updatedAt),
      body: [p.title, p.prompt, p.serviceName, (p.scenes || []).map((sc) => sc.text).join(' ')].join(' '),
    });
  }
  for (const v of mediaVault) {
    const svc = SERVICES.find((s) => s.name.toLowerCase() === String(v.serviceName || '').toLowerCase()) || null;
    out.push({
      kind: 'Media Vault', id: v.id, svc, title: v.name,
      sub: [v.serviceName, v.accountName, fmtLast(v.addedAt)].filter(Boolean).join(' • '),
      body: [v.name, v.serviceName, v.accountName, v.path].join(' '),
    });
  }
  if (typeof riwayatEntries === 'function') {
    for (const e of riwayatEntries()) {
      out.push({
        kind: 'Riwayat', id: e.key, svc: null, title: snippet(e.title, 120),
        sub: ((typeof RIWAYAT_KIND !== 'undefined' && RIWAYAT_KIND[e.kind]) || e.kind) + ' • ' + fmtLast(e.time) + (e.status ? ' • ' + e.status : ''),
        body: [e.title, e.taskText, (e.participants || []).join(' '), (e.detail || []).map((d) => d.text).join(' ')].join(' '),
      });
    }
  }
  for (const r of researchReports) {
    out.push({
      kind: 'Laporan Riset', id: r.id, svc: null, title: snippet(r.topic, 120),
      sub: fmtLast(r.createdAt) + ' • ' + (r.entries || []).length + ' peneliti',
      body: [r.topic, r.detail, r.synthesis, (r.entries || []).map((e) => e.name + ' ' + e.text).join(' ')].join(' '),
    });
  }
  /* v1.1.58: pencarian global menemukan otomasi + hasil perintah. */
  for (const a of (typeof automations !== 'undefined' ? automations : [])) {
    out.push({ kind: 'Otomasi', id: a.id, svc: svcById('n8n'), title: a.name,
      sub: a.flow + ' • ' + (a.enabled ? 'Aktif' : 'Nonaktif') + (a.lastStatus ? ' • terakhir ' + a.lastStatus : ''),
      body: [a.name, a.flow, a.trigger, a.command].join(' ') });
  }
  for (const r of (typeof commandHistory !== 'undefined' ? commandHistory : [])) {
    out.push({ kind: 'Hasil Perintah', id: r.id, svc: r.serviceId ? svcById(r.serviceId) : null,
      title: r.title || r.command, sub: r.status + ' • ' + fmtLast(r.time) + (r.via ? ' • via ' + r.via : ''),
      body: [r.title, r.command, r.text, r.note].join(' ') });
  }
  /* v1.1.61: pencarian global menemukan riwayat Pengendali. */
  for (const r of (typeof controllerRuns !== 'undefined' ? controllerRuns : [])) {
    out.push({ kind: 'Pengendali', id: r.id, svc: null,
      title: r.command, sub: r.status + ' • ' + fmtLast(r.time) + ' • ' + (r.steps || []).length + ' langkah',
      body: [r.command, r.resultText].join(' ') });
  }
  /* v1.1.66: pencarian global menemukan pesan Email Terpadu. */
  for (const m of (typeof emailState !== 'undefined' ? emailState.messages || [] : [])) {
    const acc = accounts.find((a) => a.id === m.accountId);
    out.push({ kind: 'Email', id: m.accountId + '::' + m.id, svc: svcById(m.serviceId),
      title: (m.subject || '(tanpa subjek)'),
      sub: (m.sender || '') + (acc ? ' • ' + acc.name : '') + (m.timeText ? ' • ' + m.timeText : ''),
      body: [m.sender, m.subject, m.snippet, acc ? acc.name : ''].join(' ') });
  }
  for (const c of combos) {
    const names = (c.serviceIds || []).map((id) => { const s = svcById(id); return s ? s.name : id; });
    out.push({ kind: 'Combo', id: c.id, svc: null, title: c.name, sub: names.join(', '), body: [c.name, names.join(' ')].join(' ') });
  }
  return out;
}
const GLOBAL_SEARCH_KINDS = ['Akun', 'Layanan', 'Email', 'Pengendali', 'Prompt', 'Catatan', 'Tugas', 'Proyek Studio', 'Media Vault', 'Riwayat', 'Laporan Riset', 'Otomasi', 'Hasil Perintah', 'Combo'];
function globalSearchResultsHTML() {
  const q = globalSearchQuery.trim().toLowerCase();
  const all = globalSearchEntries();
  if (!q) {
    const counts = GLOBAL_SEARCH_KINDS
      .map((k) => [k, all.filter((e) => e.kind === k).length])
      .filter(([, n]) => n > 0)
      .map(([k, n]) => k + ' (' + n + ')').join(' • ');
    return '<div class="prov-empty">Ketik kata kunci untuk mencari di semua data aplikasi'
      + (counts ? ':<br><b>' + esc(counts) + '</b>' : '. Belum ada data yang bisa dicari — tambahkan akun, prompt, catatan, atau tugas dulu.')
      + '</div>';
  }
  const tokens = q.split(/\s+/).filter(Boolean);
  const hits = all.filter((e) => {
    const hay = (e.title + ' ' + e.sub + ' ' + e.body).toLowerCase();
    return tokens.every((tok) => hay.includes(tok));
  });
  if (!hits.length) {
    return '<div class="prov-empty">Tidak ada hasil untuk “' + esc(globalSearchQuery.trim()) + '” di akun, layanan, prompt, catatan, tugas, proyek Studio, Media Vault, riwayat, laporan riset, maupun combo.</div>';
  }
  let out = '<p class="work-meta">' + hits.length + ' hasil untuk “' + esc(globalSearchQuery.trim()) + '”</p>';
  for (const kind of GLOBAL_SEARCH_KINDS) {
    const list = hits.filter((e) => e.kind === kind);
    if (!list.length) continue;
    out += '<div class="prov-section"><h3 class="prov-section-title">' + esc(kind) + ' <span>(' + list.length + ')</span></h3>'
      + list.slice(0, 30).map((e) =>
        '<button type="button" class="main-result" data-main-act="search-open" data-kind="' + esc(e.kind) + '" data-id="' + esc(e.id) + '">'
        + svcLogoTile(e.svc)
        + '<span class="main-result-text"><b>' + esc(e.title) + '</b><span>' + esc(e.sub) + '</span></span>'
        + '<span class="main-result-go">Buka →</span></button>').join('')
      + (list.length > 30 ? '<p class="work-meta">…dan ' + (list.length - 30) + ' hasil ' + esc(kind) + ' lain — persempit kata kuncinya.</p>' : '')
      + '</div>';
  }
  return out;
}
function renderSearchPage() {
  const el = $('#page-search');
  if (!el) return;
  el.innerHTML = mainHead('Pencarian Global', 'Satu kotak cari untuk semua data nyata aplikasi: akun, layanan, prompt, catatan, tugas, proyek Studio, Media Vault, riwayat, laporan riset, dan combo. Klik hasil untuk membuka tempatnya.')
    + '<div class="media-form-row"><label>Cari di semua data<input type="text" id="globalSearch" placeholder="cth. pasar pagi, 10 Muse, riset, video…" value="' + esc(globalSearchQuery) + '" autocomplete="off" /></label></div>'
    + '<div id="globalSearchResults">' + globalSearchResultsHTML() + '</div>';
  bindCustomLogoFallbacks();
  const input = $('#globalSearch');
  if (input) { input.focus(); input.setSelectionRange(input.value.length, input.value.length); }
}
async function openSearchResult(kind, id) {
  if (kind === 'Akun') {
    const acc = accounts.find((a) => a.id === id);
    if (acc) { await openAccount(acc); return; }
  } else if (kind === 'Layanan') {
    const svc = svcById(id);
    if (svc) {
      const list = accounts.filter((a) => a.serviceId === svc.id);
      if (list.length) { await openAccount(list[0]); return; }
      showHomePage('providers');
      toast('Layanan ' + svc.name + ' belum punya akun — tambahkan dari Providers.');
      return;
    }
  } else if (kind === 'Prompt') {
    promptEditingId = id; showHomePage('prompts'); return;
  } else if (kind === 'Catatan') {
    catatanEditingId = id; showHomePage('catatan'); return;
  } else if (kind === 'Tugas') {
    tugasEditingId = id; showHomePage('tugas'); return;
  } else if (kind === 'Proyek Studio') {
    studioEditingId = id; showHomePage('studio'); return;
  } else if (kind === 'Media Vault') {
    const v = mediaVault.find((x) => x.id === id);
    vaultQuery = v ? v.name : ''; vaultFilter = 'semua';
    showHomePage('vault'); return;
  } else if (kind === 'Riwayat') {
    riwayatOpenKey = id; riwayatFilter = 'semua'; riwayatQuery = '';
    showHomePage('riwayat'); return;
  } else if (kind === 'Laporan Riset') {
    risetOpenId = id; showHomePage('riset'); return;
  } else if (kind === 'Otomasi') {
    if (typeof automationExpandedId !== 'undefined') automationExpandedId = id;
    showAgentHub('n8n'); return;
  } else if (kind === 'Hasil Perintah') {
    if (typeof commandOpenResult === 'function') { commandOpenResult(id); return; }
  } else if (kind === 'Pengendali') {
    if (typeof controllerState !== 'undefined') controllerState.runId = id;
    showHomePage('pengendali'); return;
  } else if (kind === 'Email') {
    showHomePage('email'); return;
  } else if (kind === 'Combo') {
    showHomePage('combos'); return;
  }
  toast('Hasil itu sudah tidak ada — datanya mungkin sudah dihapus.');
}

/* ---------------- Favorit ---------------- */
function favStarBtn(act, id, on, label) {
  return '<button type="button" class="fav-star' + (on ? ' on' : '') + '" data-main-act="' + act + '" data-id="' + esc(id) + '"'
    + ' title="' + esc(on ? 'Lepas dari Favorit' : 'Tandai favorit') + '" aria-label="' + esc(label || 'Favorit') + '">' + starSVG(on) + '</button>';
}
function renderFavoritesPage() {
  const el = $('#page-favorites');
  if (!el) return;
  const favAccounts = accounts.filter((a) => a.fav);
  const favPrompts = promptLibrary.filter((p) => p.fav);
  const favNotes = catatanList.filter((n) => n.fav);
  const favTasks = tugasList.filter((t) => t.fav);
  const total = favAccounts.length + favPrompts.length + favNotes.length + favTasks.length;
  let out = mainHead('Favorit', 'Semua yang kamu bintangi: akun, prompt, catatan, dan tugas. Klik untuk membuka; klik bintang untuk melepasnya dari Favorit.');
  if (!total) {
    out += '<div class="prov-empty">Belum ada favorit. Bintangi akun dari kartu di Dashboard, atau prompt/catatan/tugas dari tombol bintang di menunya masing-masing — yang dibintangi akan berkumpul di sini.</div>';
    el.innerHTML = out;
    return;
  }
  if (favAccounts.length) {
    out += '<div class="prov-section"><h3 class="prov-section-title">Akun Favorit <span>(' + favAccounts.length + ')</span></h3>'
      + favAccounts.map((a) => {
        const svc = svcById(a.serviceId);
        return '<div class="main-result-row">'
          + '<button type="button" class="main-result" data-main-act="search-open" data-kind="Akun" data-id="' + esc(a.id) + '">'
          + svcLogoTile(svc)
          + '<span class="main-result-text"><b>' + esc(a.name) + '</b><span>' + esc(svc ? svc.name : a.serviceId) + (a.email ? ' • ' + esc(a.email) : '') + '</span></span>'
          + '<span class="main-result-go">Buka →</span></button>'
          + favStarBtn('fav-account', a.id, true, 'Lepas akun dari Favorit')
          + '</div>';
      }).join('') + '</div>';
  }
  const workSection = (title, list, kind, subOf) => {
    if (!list.length) return '';
    return '<div class="prov-section"><h3 class="prov-section-title">' + esc(title) + ' <span>(' + list.length + ')</span></h3>'
      + list.map((x) =>
        '<div class="main-result-row">'
        + '<button type="button" class="main-result" data-main-act="search-open" data-kind="' + esc(kind) + '" data-id="' + esc(x.id) + '">'
        + '<span class="main-result-text"><b>' + esc(x.title) + '</b><span>' + esc(subOf(x)) + '</span></span>'
        + '<span class="main-result-go">Buka →</span></button>'
        + favStarBtn('fav-' + kind.toLowerCase(), x.id, true, 'Lepas dari Favorit')
        + '</div>').join('') + '</div>';
  };
  out += workSection('Prompt Favorit', favPrompts, 'Prompt', (p) => (p.tag ? p.tag + ' • ' : '') + snippet(p.body, 90));
  out += workSection('Catatan Favorit', favNotes, 'Catatan', (n) => 'diubah ' + fmtLast(n.updatedAt) + (n.body ? ' • ' + snippet(n.body, 90) : ''));
  out += workSection('Tugas Favorit', favTasks, 'Tugas', (t) => (t.done ? 'Selesai' : 'Belum selesai') + (t.due ? ' • tenggat ' + t.due : ''));
  el.innerHTML = out;
  bindCustomLogoFallbacks();
}

/* ---------------- Notifikasi ---------------- */
/* Hanya kejadian nyata. dedupKey mencegah kejadian yang sama
 * (mis. tugas jatuh tempo yang sama, versi update yang sama)
 * tercatat berulang kali. */
function notifyEvent(kind, title, body, page, dedupKey) {
  if (!Array.isArray(notifications)) notifications = [];
  if (dedupKey && notifications.some((n) => n.dedupKey === dedupKey)) return null;
  const n = {
    id: 'notif-' + Date.now() + '-' + Math.random().toString(36).slice(2, 7),
    kind: String(kind || 'info'),
    title: String(title || ''),
    body: String(body || ''),
    page: String(page || ''),
    dedupKey: String(dedupKey || ''),
    time: new Date().toISOString(),
    read: false,
  };
  notifications = [n, ...notifications].slice(0, 300);
  updateNotifBadge();
  persist();
  if (homePage === 'notifications') renderNotificationsPage();
  return n;
}
function unreadNotifCount() {
  return (Array.isArray(notifications) ? notifications : []).filter((n) => !n.read).length;
}
function updateNotifBadge() {
  const badge = $('#notifBadge');
  if (!badge) return;
  const n = unreadNotifCount();
  badge.textContent = n > 99 ? '99+' : String(n);
  badge.style.display = n > 0 ? '' : 'none';
  badge.title = n + ' notifikasi belum dibaca';
}
/* Tugas jatuh tempo hari ini / sudah lewat — dicek saat aplikasi
 * dibuka dan saat tugas disimpan; sekali per tugas+tenggat. */
function checkTugasNotifications() {
  const today = new Date();
  const todayStr = today.getFullYear() + '-' + String(today.getMonth() + 1).padStart(2, '0') + '-' + String(today.getDate()).padStart(2, '0');
  let added = 0;
  for (const t of tugasList) {
    if (t.done || !t.due || t.due > todayStr) continue;
    const overdue = t.due < todayStr;
    const n = notifyEvent('tugas',
      overdue ? 'Tugas sudah lewat tenggat' : 'Tugas jatuh tempo hari ini',
      t.title + ' — tenggat ' + t.due + (overdue ? ' (sudah lewat)' : ' (hari ini)'),
      'tugas', 'tugas:' + t.id + ':' + t.due);
    if (n) added += 1;
  }
  return added;
}
const NOTIF_KIND_LABEL = {
  render: 'Render', group: 'Group Room', tugas: 'Tugas', update: 'Pembaruan',
  proxy: 'Proxy', vault: 'Media Vault', info: 'Info', otomasi: 'Otomasi', perintah: 'Menu Perintah', email: 'Email Terpadu',
};
function renderNotificationsPage() {
  const el = $('#page-notifications');
  if (!el) return;
  const unread = unreadNotifCount();
  let out = mainHead('Notifikasi', 'Kejadian nyata di aplikasi ini: render selesai/gagal, sesi Group Room, tugas jatuh tempo, pembaruan tersedia, proxy gagal, dan unduhan masuk Media Vault.'
    + (unread ? ' ' + unread + ' belum dibaca.' : ''));
  if (!notifications.length) {
    out += '<div class="prov-empty">Belum ada notifikasi. Notifikasi muncul sendiri saat kejadian nyata terjadi di aplikasi — misalnya render selesai, sesi Group Room beres, tugas jatuh tempo, atau unduhan masuk Media Vault.</div>';
    el.innerHTML = out;
    return;
  }
  out += '<div class="media-row-actions">'
    + '<button type="button" class="prov-btn" data-main-act="notif-read-all"' + (unread ? '' : ' disabled') + '>Tandai Semua Dibaca</button>'
    + '<button type="button" class="prov-btn danger" data-main-act="notif-clear">Hapus Semua</button>'
    + '</div>';
  out += notifications.map((n) =>
    '<article class="work-item main-notif' + (n.read ? ' read' : ' unread') + '" data-notif-id="' + esc(n.id) + '">'
    + '<div class="work-item-head"><span class="work-chip">' + esc(NOTIF_KIND_LABEL[n.kind] || n.kind) + '</span>'
    + '<b>' + esc(n.title) + '</b>'
    + (n.read ? '' : '<span class="main-notif-dot" title="Belum dibaca"></span>')
    + '<span class="work-meta">' + esc(fmtLast(n.time)) + '</span></div>'
    + (n.body ? '<div class="work-body">' + esc(n.body) + '</div>' : '')
    + '<div class="media-row-actions">'
    + (n.page ? '<button type="button" class="prov-btn primary" data-main-act="notif-open" data-id="' + esc(n.id) + '">Buka Menu Terkait</button>' : '')
    + (n.read ? '' : '<button type="button" class="prov-btn" data-main-act="notif-read" data-id="' + esc(n.id) + '">Tandai Dibaca</button>')
    + '<button type="button" class="prov-btn danger" data-main-act="notif-delete" data-id="' + esc(n.id) + '">Hapus</button>'
    + '</div></article>').join('');
  el.innerHTML = out;
}

/* ---------------- Kejadian ---------------- */
document.addEventListener('click', async (e) => {
  const b = e.target.closest('[data-main-act]');
  if (!b) return;
  const act = b.dataset.mainAct;
  const id = b.dataset.id || '';
  if (act === 'search-open') { await openSearchResult(b.dataset.kind, id); return; }
  if (act === 'fav-account') {
    const a = accounts.find((x) => x.id === id);
    if (a) { a.fav = !a.fav; await persist(); render(); renderFavoritesPage(); }
    return;
  }
  if (act === 'fav-prompt' || act === 'fav-catatan' || act === 'fav-tugas') {
    const list = act === 'fav-prompt' ? promptLibrary : act === 'fav-catatan' ? catatanList : tugasList;
    const x = list.find((i) => i.id === id);
    if (x) { x.fav = !x.fav; await persist(); renderFavoritesPage(); }
    return;
  }
  if (act === 'notif-open') {
    const n = notifications.find((x) => x.id === id);
    if (!n) return;
    n.read = true;
    await persist();
    updateNotifBadge();
    if (n.page === 'agent') showAgentHub('n8n');
    else showHomePage(n.page);
    return;
  }
  if (act === 'notif-read') {
    const n = notifications.find((x) => x.id === id);
    if (n) { n.read = true; await persist(); updateNotifBadge(); renderNotificationsPage(); }
    return;
  }
  if (act === 'notif-delete') {
    notifications = notifications.filter((x) => x.id !== id);
    await persist(); updateNotifBadge(); renderNotificationsPage();
    return;
  }
  if (act === 'notif-read-all') {
    notifications.forEach((n) => { n.read = true; });
    await persist(); updateNotifBadge(); renderNotificationsPage();
    return;
  }
  if (act === 'notif-clear') {
    const ok = await workConfirm('Hapus semua notifikasi? Kejadian aslinya tetap tercatat di menu masing-masing.');
    if (!ok) return;
    notifications = [];
    await persist(); updateNotifBadge(); renderNotificationsPage();
  }
});
document.addEventListener('input', (e) => {
  if (e.target.id === 'globalSearch') {
    globalSearchQuery = e.target.value;
    const box = $('#globalSearchResults');
    if (box) { box.innerHTML = globalSearchResultsHTML(); bindCustomLogoFallbacks(); }
  }
});
