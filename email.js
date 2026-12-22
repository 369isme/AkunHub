'use strict';
/* Email Terpadu helpers (v1.1.66, permintaan user 15:47: email
 * 30+, semua pesan masuk dalam 1 ruang/notifikasi, tidak buka
 * satu-satu). Tanpa dependensi Electron supaya bisa dites di
 * verify.js.
 *
 * Panen daftar pesan masuk NYATA dari sesi login tiap akun email
 * (view sliver 1px seperti peserta Group Room v1.1.65 — viewport
 * nyata 1200x800 supaya SPA Gmail/Outlook/Proton merender daftar
 * pesannya). Yang dibaca hanya baris daftar kotak masuk yang
 * memang tampil: pengirim, subjek, cuplikan, waktu, belum
 * dibaca. Tidak ada pesan karangan: akun belum login / kotak
 * masuk tidak ketemu dinyatakan jujur per akun.
 *
 * Adapter per layanan:
 *  - gmail: baris tr.zA (belum dibaca tr.zE), pengirim .yW
 *    span[email], subjek .bog, cuplikan .y2, waktu .xW span[title].
 *  - outlook: [role="option"]/[data-convid], aria-label memuat
 *    pengirim/subjek/waktu, belum dibaca dari aria/class.
 *  - proton: [data-testid="message-item"]/.item-container,
 *    pengirim/subjek/waktu dari testid/class item-*.
 *  - generic: baris tr/[role=row]/[role=listitem]/li/article
 *    dengan heuristik teks (layanan email custom user).
 * UI layanan bisa berubah — kalau baris tidak ketemu, statusnya
 * "Kotak masuk tidak ketemu" + diagnostik, bukan daftar palsu. */

function kindFor(serviceName, url) {
  const n = String(serviceName || '').toLowerCase();
  const u = String(url || '').toLowerCase();
  if (n.includes('gmail') || u.includes('mail.google.')) return 'gmail';
  if (n.includes('outlook') || n.includes('hotmail') || u.includes('outlook.')) return 'outlook';
  if (n.includes('proton') || u.includes('proton.me') || u.includes('protonmail.')) return 'proton';
  return 'generic';
}

/* Parse teks waktu daftar email -> epoch ms (0 = tidak terbaca).
 * Bentuk yang ditangani: ISO/datetime, "9:41 AM", "09.41",
 * "Kemarin"/"Yesterday", "8 Des"/"Dec 8"/"8 Dec 2026",
 * "08/12/2026", "12/8/26". Urutan gabungan memakai ini; yang
 * tidak terbaca jatuh ke urutan panen (terbaru di atas). */
const MONTHS = {
  jan: 0, feb: 1, mar: 2, apr: 3, mei: 4, may: 4, jun: 5, jul: 6,
  agu: 7, ags: 7, aug: 7, sep: 8, okt: 9, oct: 9, nov: 10, des: 11, dec: 11,
};
function parseEmailTime(text, nowMs) {
  const now = nowMs || Date.now();
  const raw = String(text || '').trim();
  if (!raw) return 0;
  const iso = Date.parse(raw);
  if (Number.isFinite(iso) && /\d{4}-\d{2}-\d{2}/.test(raw)) return iso;
  const t = raw.toLowerCase().replace(/\s+/g, ' ');
  const timeM = t.match(/(\d{1,2})[:.](\d{2})(?::(\d{2}))?\s*(am|pm)?/);
  let hh = 0; let mm = 0; let hasTime = false;
  if (timeM) {
    hh = Number(timeM[1]); mm = Number(timeM[2]); hasTime = true;
    if (timeM[4] === 'pm' && hh < 12) hh += 12;
    if (timeM[4] === 'am' && hh === 12) hh = 0;
  }
  const d = new Date(now);
  if (/kemarin|yesterday/.test(t)) {
    d.setDate(d.getDate() - 1);
    d.setHours(hasTime ? hh : 12, mm, 0, 0);
    return d.getTime();
  }
  if (/hari ini|today/.test(t) || (hasTime && !/\d{1,2}\s*(jan|feb|mar|apr|mei|may|jun|jul|agu|ags|aug|sep|okt|oct|nov|des|dec)/.test(t) && !/\d{1,2}[/-]\d{1,2}/.test(t))) {
    d.setHours(hh, mm, 0, 0);
    /* Jam yang masih di masa depan hari ini = kemarin (daftar
     * email tidak menampilkan pesan dari masa depan). */
    if (d.getTime() > now + 5 * 60 * 1000) d.setDate(d.getDate() - 1);
    return d.getTime();
  }
  const dm = t.match(/(\d{1,2})\s*(jan|feb|mar|apr|mei|may|jun|jul|agu|ags|aug|sep|okt|oct|nov|des|dec)[a-z]*\.?(?:\s*,?\s*(\d{4}))?/)
    || t.match(/(jan|feb|mar|apr|mei|may|jun|jul|agu|ags|aug|sep|okt|oct|nov|des|dec)[a-z]*\.?\s+(\d{1,2})(?:\s*,?\s*(\d{4}))?/);
  if (dm) {
    const dayFirst = /^\d/.test(dm[0]);
    const day = Number(dayFirst ? dm[1] : dm[2]);
    const mon = MONTHS[dayFirst ? dm[2] : dm[1]];
    const year = dm[3] ? Number(dm[3]) : d.getFullYear();
    const out = new Date(year, mon, day, hasTime ? hh : 12, mm, 0, 0);
    if (!dm[3] && out.getTime() > now + 24 * 3600 * 1000) out.setFullYear(year - 1);
    return out.getTime();
  }
  const slash = t.match(/(\d{1,2})[/-](\d{1,2})[/-](\d{2,4})/);
  if (slash) {
    let a = Number(slash[1]); let b = Number(slash[2]);
    const year = slash[3].length === 2 ? 2000 + Number(slash[3]) : Number(slash[3]);
    /* Indonesia: hari/bulan. Kalau angka pertama > 12 pasti hari;
     * kalau angka kedua > 12 berarti bulan/hari (format AS). */
    let day = a; let mon = b - 1;
    if (b > 12 && a <= 12) { day = b; mon = a - 1; }
    const out = new Date(year, mon, day, hasTime ? hh : 12, mm, 0, 0);
    return Number.isFinite(out.getTime()) ? out.getTime() : 0;
  }
  return Number.isFinite(iso) ? iso : 0;
}

/* Runtime di dalam halaman akun email. HARUS mandiri
 * (di-stringify, dijalankan via executeJavaScript). */
function inboxRuntime(kind) {
  function norm(s) { return String(s || '').replace(/\s+/g, ' ').trim(); }
  function txt(el) { return el ? norm(el.innerText || el.textContent || '') : ''; }
  function first(root, sels) {
    for (var i = 0; i < sels.length; i += 1) {
      try { var el = root.querySelector(sels[i]); if (el) return el; } catch (err) { /* abaikan */ }
    }
    return null;
  }
  function loginEvidence(passwords) {
    var u = String(location.href || '').toLowerCase();
    var t = norm(document.title).toLowerCase();
    if (/(accounts\.google\.|login\.live\.|login\.microsoftonline\.|account\.proton\.|signin|sign-in|\/login)/.test(u)) return true;
    return passwords > 0 && /(login|sign[-_ ]?in|masuk|auth|oauth)/.test(u + ' ' + t);
  }
  var ROW_SELS = {
    gmail: ['tr.zA'],
    outlook: ['[data-convid]', '[role="listbox"] [role="option"]', '[role="option"][aria-label]'],
    proton: ['[data-testid="message-item"]', '.item-container', '[data-shortcut-target="message-item"]'],
    generic: ['tr', '[role="row"]', '[role="listitem"]', 'li', 'article'],
  };
  function rowEls() {
    var sels = ROW_SELS[kind] || ROW_SELS.generic;
    for (var i = 0; i < sels.length; i += 1) {
      var els = Array.prototype.slice.call(document.querySelectorAll(sels[i]));
      /* Baris pesan sungguhan punya teks cukup panjang; baris
       * header/toolbar pendek dibuang. */
      els = els.filter(function (el) { return txt(el).length >= 8; });
      if (els.length) return els;
    }
    return [];
  }
  function inboxMarkers() {
    var t = norm(document.title).toLowerCase();
    if (/(inbox|kotak masuk)/.test(t)) return true;
    var sels = ['[gh="cm"]', '.aic .T-I', '[aria-label*="Compose" i]', '[aria-label*="Tulis" i]',
      '[aria-label*="New mail" i]', '[aria-label*="Email baru" i]', '[data-testid="compose-button"]',
      '[aria-label*="Inbox" i]', '[aria-label*="Kotak Masuk" i]'];
    for (var i = 0; i < sels.length; i += 1) {
      try { if (document.querySelector(sels[i])) return true; } catch (err) { /* abaikan */ }
    }
    return false;
  }
  function senderOf(row) {
    var el = first(row, ['.yW span[email]', 'span[email]', '[data-testid*="sender" i]', '.item-senders', '[class*="sender" i]']);
    if (el) {
      var name = norm(el.getAttribute('name') || el.getAttribute('title') || txt(el));
      if (name) return name;
    }
    el = first(row, ['strong', 'b']);
    if (el && txt(el).length <= 80) return txt(el);
    return '';
  }
  function subjectOf(row) {
    var el = first(row, ['.bog', '.bqe', '[data-testid*="subject" i]', '.item-subject', '[class*="subject" i]', 'h3', 'h4']);
    if (el && txt(el)) return txt(el);
    return '';
  }
  function snippetOf(row, subject) {
    var el = first(row, ['.y2', '[data-testid*="snippet" i]', '[data-testid*="preview" i]', '[class*="snippet" i]', '[class*="preview" i]']);
    var s = el ? txt(el).replace(/^[-–—]\s*/, '') : '';
    if (s && s !== subject) return s;
    return '';
  }
  function timeOf(row) {
    var el = first(row, ['time[datetime]', '.xW span[title]', '[data-testid*="date" i]', '.item-date', '[class*="date" i]', 'time']);
    if (el) {
      var dt = el.getAttribute('datetime') || el.getAttribute('title') || txt(el);
      if (dt) return norm(dt);
    }
    var m = txt(row).match(/(\d{1,2}[:.]\d{2}\s*(?:am|pm)?|kemarin|yesterday|\d{1,2}\s*(?:jan|feb|mar|apr|mei|may|jun|jul|agu|ags|aug|sep|okt|oct|nov|des|dec)[a-z]*|\d{1,2}[/-]\d{1,2}[/-]\d{2,4})\s*$/i);
    return m ? m[1] : '';
  }
  function unreadOf(row, subjectEl) {
    var cls = String(row.className || '');
    if (/(^|\s)(zE|unread|is-unread|item-container--unread)(\s|$)/i.test(cls)) return true;
    var aria = norm(row.getAttribute && row.getAttribute('aria-label')).toLowerCase();
    if (/(^|[\s,])(unread|belum dibaca)([\s,]|$)/.test(aria)) return true;
    if (row.querySelector && row.querySelector('[class*="unread" i], [aria-label*="unread" i], [aria-label*="belum dibaca" i]')) return true;
    if (subjectEl) {
      try {
        var w = getComputedStyle(subjectEl).fontWeight;
        if (w === 'bold' || Number(w) >= 600) return true;
      } catch (err) { /* abaikan */ }
    }
    return false;
  }
  function idOf(row, sender, subject, timeText) {
    var id = row.getAttribute && (row.getAttribute('data-legacy-thread-id') || row.getAttribute('data-thread-id')
      || row.getAttribute('data-convid') || row.getAttribute('data-message-id') || row.getAttribute('id'));
    if (id) return String(id).slice(0, 160);
    var a = row.querySelector && row.querySelector('a[href]');
    if (a && a.href && /^https:/.test(a.href)) return a.href.slice(0, 300);
    return (sender + '|' + subject + '|' + timeText).slice(0, 300);
  }
  function accountEmailOf() {
    /* v1.5.42: alamat email sumber akun yang sedang login,
     * untuk pill pesan (pengganti label '2 Gmail'). Gmail
     * menaruhnya di judul tab + tombol akun; layanan lain di
     * aria-label/title elemen akun. Hanya alamat yang memang
     * tampil di halaman, tidak dikarang. */
    var re = /[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/;
    var m = String(document.title || '').match(re);
    if (m) return m[0];
    var els = document.querySelectorAll('[aria-label*="@"], [title*="@"], a[href*="SignOutOptions"], [data-email]');
    for (var i = 0; i < els.length; i += 1) {
      var s = (els[i].getAttribute('data-email') || '') + ' ' + (els[i].getAttribute('aria-label') || '') + ' ' + (els[i].getAttribute('title') || '');
      m = s.match(re);
      if (m) return m[0];
    }
    return '';
  }
  var passwords = 0;
  try { passwords = document.querySelectorAll('input[type="password"]').length; } catch (err) { passwords = 0; }
  var rows = rowEls();
  var messages = [];
  var seen = {};
  for (var i = 0; i < rows.length && messages.length < 30; i += 1) {
    var row = rows[i];
    var subjectEl = first(row, ['.bog', '.bqe', '[data-testid*="subject" i]', '.item-subject', '[class*="subject" i]', 'h3', 'h4']);
    var sender = senderOf(row);
    var subject = subjectEl ? txt(subjectEl) : subjectOf(row);
    var snippet = snippetOf(row, subject);
    var timeText = timeOf(row);
    if (!sender && !subject) {
      /* Cadangan jujur: pecah teks baris apa adanya (generic). */
      var whole = txt(row);
      if (whole.length < 8) continue;
      subject = whole.slice(0, 160);
    }
    var id = idOf(row, sender, subject, timeText);
    if (seen[id]) continue;
    seen[id] = 1;
    var link = row.querySelector && row.querySelector('a[href]');
    messages.push({
      id: id,
      sender: sender.slice(0, 160),
      subject: subject.slice(0, 300),
      snippet: snippet.slice(0, 300),
      timeText: timeText.slice(0, 80),
      unread: unreadOf(row, subjectEl),
      href: link && /^https:/.test(link.href || '') ? String(link.href).slice(0, 500) : '',
      seq: i,
    });
  }
  return {
    title: norm(document.title).slice(0, 160),
    url: String(location.href || '').slice(0, 300),
    accountEmail: accountEmailOf(),
    loginPage: loginEvidence(passwords),
    inboxFound: messages.length > 0 || inboxMarkers(),
    messages: messages,
    diag: {
      rowCandidates: rows.length,
      passwordFields: passwords,
      innerWidth: window.innerWidth || 0,
      innerHeight: window.innerHeight || 0,
      visibility: document.visibilityState || '',
    },
  };
}
function inboxScript(kind) {
  const k = ['gmail', 'outlook', 'proton', 'generic'].includes(kind) ? kind : 'generic';
  return '(' + inboxRuntime.toString() + ')(' + JSON.stringify(k) + ')';
}

module.exports = { kindFor, parseEmailTime, inboxScript };
