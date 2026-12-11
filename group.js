'use strict';
/* Group Room helpers (v1.1.39, diperbaiki total v1.1.46): adapter
 * kirim/panen per layanan web + Local AI Agent Bridge. Tanpa
 * dependensi Electron supaya bisa dites di verify.js.
 *
 * Akar masalah live v1.1.45 (bukti user 2026-12-11, kirim ke semua
 * gagal termasuk bukan Muse; Gemini mentok "Menunggu balasan"):
 *  1. vis() lama menuntut getBoundingClientRect() > 0. Tab akun
 *     latar adalah WebContentsView yang TIDAK terpasang di jendela
 *     (hideAllViews melepasnya), jadi rect-nya 0 / halaman dianggap
 *     tersembunyi — composer yang sebenarnya ada dinyatakan
 *     "tidak ditemukan" di SEMUA layanan.
 *  2. Tidak ada polling: halaman SPA (Muse/Gemini/ChatGPT) merender
 *     composer sesudah did-finish-load; sekali cari langsung gagal.
 *     Tab lama yang sedang di halaman lain juga tidak dinavigasi
 *     kembali ke halaman chat.
 *  3. Tombol kirim ikut difilter vis() dan bisa masih disabled
 *     sesaat setelah teks diisi (framework belum mendaftarkan
 *     input), jadi "tombol kirim tidak ditemukan". Enter sintetis
 *     (KeyboardEvent buatan, isTrusted=false) diabaikan handler
 *     Angular/React Gemini — pesan tidak pernah terkirim.
 *  4. Baseline panen hanya count + teks terakhir: teks lama bisa
 *     lolos jadi "balasan" (Gemini memanen teks generik lama).
 *  5. sent:false tetap masuk mode menunggu 90 detik — kartu
 *     terlihat mentok "Menunggu balasan..." padahal tidak terkirim.
 *
 * Perbaikan v1.1.46: cari composer/tombol TANPA syarat rect
 * (skor kandidat: selector layanan, label/placeholder chat, jenis
 * elemen, ukuran/posisi bila tersedia), polling dari main process,
 * isi teks terpercaya (webContents.insertText di main) + strategi
 * DOM cadangan yang diverifikasi, klik tombol kirim dengan polling
 * sampai aktif, Enter terpercaya (sendInputEvent) sebagai cadangan,
 * verifikasi terkirim (composer kosong / pesan user muncul /
 * indikator generating) sebelum dinyatakan terkirim, baseline =
 * daftar teks balasan lama (hanya teks BARU yang dipanen), dan
 * diagnostik jujur (URL, judul, jumlah kandidat) tanpa isi chat.
 * Tidak ada balasan karangan: gagal = gagal jujur + fallback
 * Buka Akun + Simpan Hasil manual. */
const http = require('node:http');
const crypto = require('node:crypto');

const ADAPTERS = {
  muse: {
    inputs: ['[contenteditable="true"]', 'div[role="textbox"]', 'textarea', '[contenteditable=""]'],
    send: ['button[aria-label*="Send" i]', 'button[aria-label*="Kirim" i]', 'button[type="submit"]'],
    replies: ['[data-message-author-role="assistant"]', 'main [class*="assistant"]', 'main article', 'main [class*="message"]'],
    users: ['[data-message-author-role="user"]', 'main [class*="user"]'],
  },
  chatgpt: {
    inputs: ['#prompt-textarea', 'div[contenteditable="true"][id*="prompt" i]', 'textarea', '[contenteditable="true"]'],
    send: ['button[data-testid="send-button"]', 'button[data-testid="composer-submit-button"]', 'button[aria-label*="Send" i]', 'button[aria-label*="Kirim" i]', 'button[type="submit"]'],
    replies: ['[data-message-author-role="assistant"]', 'main article'],
    users: ['[data-message-author-role="user"]'],
  },
  gemini: {
    inputs: ['rich-textarea .ql-editor', 'rich-textarea [contenteditable="true"]', '.ql-editor[contenteditable="true"]', '[contenteditable="true"]', 'textarea'],
    send: ['button.send-button', '.send-button-container button', 'button[aria-label*="Send" i]', 'button[aria-label*="Kirim" i]', 'button[type="submit"]'],
    replies: ['message-content', 'model-response', 'main [class*="response"]', 'main article'],
    users: ['user-query', 'main [class*="user-query"]'],
  },
  claude: {
    inputs: ['div[contenteditable="true"].ProseMirror', '[data-testid="chat-input"]', '[contenteditable="true"]', 'textarea'],
    send: ['button[aria-label*="Send" i]', 'button[aria-label*="Kirim" i]', 'button[type="submit"]'],
    replies: ['[data-testid="assistant-message"]', 'main [class*="assistant"]', 'main article', 'main [class*="message"]'],
    users: ['[data-testid="user-message"]', 'main [class*="user"]'],
  },
  deepseek: {
    inputs: ['textarea#chat-input', 'textarea[placeholder*="DeepSeek" i]', 'textarea', '[contenteditable="true"]'],
    send: ['div[role="button"][aria-label*="Send" i]', 'button[aria-label*="Send" i]', '[class*="send" i][role="button"]', 'button[type="submit"]'],
    replies: ['main [class*="assistant"]', 'main [class*="message"]', 'main article'],
    users: ['main [class*="user"]'],
  },
  generic: {
    inputs: ['textarea', '[contenteditable="true"]', 'div[role="textbox"]', '[contenteditable=""]', 'input[type="text"]'],
    send: ['button[aria-label*="Send" i]', 'button[aria-label*="Kirim" i]', 'button[type="submit"]'],
    replies: ['[data-message-author-role="assistant"]', 'main [class*="assistant"]', 'main article', 'main [class*="message"]'],
    users: ['[data-message-author-role="user"]', 'main [class*="user"]'],
  },
};
function adapterFor(serviceName) {
  const n = String(serviceName || '').toLowerCase();
  if (n.includes('muse')) return 'muse';
  if (n.includes('chatgpt') || n === 'openai') return 'chatgpt';
  if (n.includes('gemini')) return 'gemini';
  if (n.includes('claude') || n.includes('anthropic')) return 'claude';
  if (n.includes('deepseek')) return 'deepseek';
  return 'generic';
}

/* Runtime di dalam halaman akun. HARUS mandiri (di-stringify dan
 * dijalankan via executeJavaScript): tidak boleh mereferensi apa
 * pun dari luar. cfg = { inputs, send, replies, users, text }. */
function pageRuntime(cfg) {
  function norm(s) { return String(s || '').replace(/\s+/g, ' ').trim(); }
  function labelOf(e) {
    return norm([e.getAttribute && e.getAttribute('aria-label'), e.title, e.getAttribute && e.getAttribute('placeholder'),
      e.getAttribute && e.getAttribute('data-testid'), e.id, typeof e.className === 'string' ? e.className : ''].join(' '));
  }
  function styleHidden(e) {
    var n = e;
    for (var i = 0; n && i < 6; i += 1) {
      if (n.getAttribute && (n.getAttribute('aria-hidden') === 'true' || n.hidden)) return true;
      try {
        var s = getComputedStyle(n);
        if (s.display === 'none' || s.visibility === 'hidden') return true;
      } catch (err) { /* abaikan */ }
      n = n.parentElement;
    }
    return false;
  }
  function rectOf(e) {
    try { var r = e.getBoundingClientRect(); return { w: r.width || 0, h: r.height || 0, top: r.top || 0, left: r.left || 0 }; }
    catch (err) { return { w: 0, h: 0, top: 0, left: 0 }; }
  }
  function disabled(e) {
    return !!(e.disabled || (e.getAttribute && (e.getAttribute('aria-disabled') === 'true' || e.getAttribute('disabled') !== null)));
  }
  var BAD_INPUT = /search|cari|filter|email|e-mail|password|kata sandi|username|nama pengguna|login|masuk|otp|kode verifikasi|phone|telepon/i;
  var CHAT_WORD = /message|chat|prompt|tulis|ketik|ask|tanya|pesan|describe|jelaskan|reply|balas|type|input|gemini|claude|deepseek|muse/i;
  function composerCandidates() {
    var seen = new Set(); var out = [];
    var sels = cfg.inputs.concat(['textarea', '[contenteditable="true"]', '[contenteditable=""]', '[role="textbox"]', 'input[type="text"]']);
    sels.forEach(function (sel, selIdx) {
      var els = [];
      try { els = Array.from(document.querySelectorAll(sel)); } catch (err) { els = []; }
      els.forEach(function (e) {
        if (seen.has(e)) return; seen.add(e);
        var tag = (e.tagName || '').toLowerCase();
        var type = String(e.getAttribute && e.getAttribute('type') || '').toLowerCase();
        if (['hidden', 'password', 'search', 'email', 'url', 'tel', 'number', 'checkbox', 'radio', 'file'].includes(type)) return;
        if (disabled(e) || e.readOnly) return;
        if (styleHidden(e)) return;
        var label = labelOf(e);
        if (BAD_INPUT.test(label) && !CHAT_WORD.test(label.replace(BAD_INPUT, ''))) return;
        var ce = e.isContentEditable || e.getAttribute('contenteditable') === 'true' || e.getAttribute('contenteditable') === '';
        if (tag !== 'textarea' && tag !== 'input' && !ce && e.getAttribute('role') !== 'textbox') return;
        var r = rectOf(e);
        var score = 0;
        if (selIdx < cfg.inputs.length) score += 60 - selIdx * 6;
        if (ce) score += 30;
        if (tag === 'textarea') score += 28;
        if (tag === 'input') score -= 25;
        if (CHAT_WORD.test(label)) score += 25;
        if (e.closest && e.closest('form')) score += 8;
        if (e.closest && e.closest('main')) score += 6;
        if (e.closest && e.closest('header,nav,aside')) score -= 30;
        if (r.w > 0 && r.h > 0) score += Math.min(20, (r.w * r.h) / 4000) + (r.top > (window.innerHeight || 0) / 2 ? 8 : 0);
        out.push({ el: e, score: score, kind: ce ? 'contenteditable' : tag });
      });
    });
    out.sort(function (a, b) { return b.score - a.score; });
    return out;
  }
  function findComposer() {
    var cands = composerCandidates();
    return { box: cands.length ? cands[0].el : null, kind: cands.length ? cands[0].kind : '', count: cands.length };
  }
  function composerText(box) {
    if (!box) return '';
    if (box.tagName === 'TEXTAREA' || box.tagName === 'INPUT') return String(box.value || '');
    return String(box.innerText || box.textContent || '');
  }
  var SEND_WORD = /(^|\s)(send|kirim|submit)(\s|$)|send message|kirim pesan|↑|➤|➔/i;
  var SEND_BAD = /cancel|batal|stop|berhenti|hentikan|attach|lampir|upload|unggah|mic|microphone|voice|suara|model|menu|plus|tambah|search|cari|login|sign in|masuk|upgrade|subscribe|langganan/i;
  function sendCandidates(box) {
    var seen = new Set(); var out = [];
    var sels = cfg.send.concat(['button', '[role="button"]', 'input[type="submit"]']);
    sels.forEach(function (sel, selIdx) {
      var els = [];
      try { els = Array.from(document.querySelectorAll(sel)); } catch (err) { els = []; }
      els.forEach(function (b) {
        if (seen.has(b)) return; seen.add(b);
        if (styleHidden(b)) return;
        var label = norm([b.getAttribute && b.getAttribute('aria-label'), b.title,
          b.getAttribute && b.getAttribute('data-testid'), typeof b.className === 'string' ? b.className : '',
          norm(b.textContent).slice(0, 40)].join(' '));
        var iconSend = false;
        try { iconSend = !!b.querySelector('mat-icon,svg') && /send/i.test(b.innerHTML || ''); } catch (err) { iconSend = false; }
        var isSubmit = (b.getAttribute && b.getAttribute('type') === 'submit') || b.type === 'submit';
        if (!SEND_WORD.test(label) && !iconSend && !isSubmit) return;
        if (SEND_BAD.test(label) && !SEND_WORD.test(label)) return;
        var score = 0;
        if (selIdx < cfg.send.length) score += 60 - selIdx * 6;
        if (SEND_WORD.test(label)) score += 30;
        if (iconSend) score += 15;
        if (isSubmit) score += 10;
        if (box) {
          var n = box; var depth = 0;
          while (n && depth < 8) {
            if (n.contains && n.contains(b)) { score += Math.max(0, 32 - depth * 5); break; }
            n = n.parentElement; depth += 1;
          }
          var rb = rectOf(b); var rc = rectOf(box);
          if (rb.w > 0 && rc.w > 0) score += Math.max(0, 15 - Math.abs(rb.top - rc.top) / 40);
        }
        out.push({ el: b, score: score, label: label.slice(0, 60), disabled: disabled(b) });
      });
    });
    out.sort(function (a, b) { return b.score - a.score; });
    return out;
  }
  function replyTexts() {
    var texts = []; var seen = new Set();
    for (var i = 0; i < cfg.replies.length; i += 1) {
      var els = [];
      try { els = Array.from(document.querySelectorAll(cfg.replies[i])); } catch (err) { els = []; }
      els.forEach(function (e) {
        if (styleHidden(e)) return;
        var t = norm(e.innerText || e.textContent || '');
        if (t && t.length < 30000 && !seen.has(t)) { seen.add(t); texts.push(t); }
      });
      if (texts.length) break;
    }
    return texts;
  }
  function generating() {
    var els = [];
    try { els = Array.from(document.querySelectorAll('button,[role="button"],[aria-busy="true"],[role="progressbar"]')); } catch (err) { els = []; }
    return els.some(function (b) {
      if (styleHidden(b)) return false;
      if (b.getAttribute && b.getAttribute('aria-busy') === 'true') return true;
      var s = norm([b.getAttribute && b.getAttribute('aria-label'), b.title, norm(b.textContent).slice(0, 60)].join(' '));
      return /stop generating|stop response|stop streaming|berhenti|hentikan|membatalkan/i.test(s);
    });
  }
  function userEcho(snippet) {
    if (!snippet) return false;
    var needle = norm(snippet).slice(0, 80);
    if (!needle) return false;
    for (var i = 0; i < cfg.users.length; i += 1) {
      var els = [];
      try { els = Array.from(document.querySelectorAll(cfg.users[i])); } catch (err) { els = []; }
      for (var j = 0; j < els.length; j += 1) {
        if (norm(els[j].innerText || els[j].textContent || '').includes(needle)) return true;
      }
    }
    return false;
  }
  function diag(found) {
    var cands = composerCandidates();
    var sends = sendCandidates(found && found.box ? found.box : (cands.length ? cands[0].el : null));
    var passwords = 0;
    try { passwords = document.querySelectorAll('input[type="password"]').length; } catch (err) { passwords = 0; }
    return {
      url: String(location.href || '').slice(0, 200),
      title: norm(document.title).slice(0, 120),
      readyState: document.readyState,
      composerCount: cands.length,
      sendCount: sends.length,
      sendEnabled: sends.filter(function (s) { return !s.disabled; }).length,
      replyCount: replyTexts().length,
      passwordFields: passwords,
    };
  }
  function selectAllIn(box) {
    try {
      box.focus();
      if (box.tagName === 'TEXTAREA' || box.tagName === 'INPUT') { box.select(); return; }
      var sel = window.getSelection();
      var range = document.createRange();
      range.selectNodeContents(box);
      sel.removeAllRanges(); sel.addRange(range);
    } catch (err) { /* abaikan */ }
  }
  return {
    probe: function () {
      var f = findComposer();
      return { hasComposer: !!f.box, kind: f.kind, diag: diag(f) };
    },
    focus: function () {
      var f = findComposer();
      if (!f.box) return { ok: false, diag: diag(f) };
      selectAllIn(f.box);
      return { ok: true, kind: f.kind, diag: diag(f), textBefore: norm(composerText(f.box)).slice(0, 80) };
    },
    fill: function () {
      var t = String(cfg.text || '');
      var f = findComposer();
      if (!f.box) return { ok: false, diag: diag(f) };
      var box = f.box;
      var needle = norm(t).slice(0, 60);
      function entered() { return norm(composerText(box)).includes(needle); }
      selectAllIn(box);
      try { document.execCommand('insertText', false, t); } catch (err) { /* strategi berikut */ }
      if (!entered() && (box.tagName === 'TEXTAREA' || box.tagName === 'INPUT')) {
        var proto = box.tagName === 'TEXTAREA' ? window.HTMLTextAreaElement.prototype : window.HTMLInputElement.prototype;
        var setter = Object.getOwnPropertyDescriptor(proto, 'value');
        if (setter && setter.set) setter.set.call(box, t); else box.value = t;
        box.dispatchEvent(new Event('input', { bubbles: true }));
        box.dispatchEvent(new Event('change', { bubbles: true }));
      }
      if (!entered() && box.isContentEditable) {
        try { box.dispatchEvent(new InputEvent('beforeinput', { bubbles: true, cancelable: true, inputType: 'insertText', data: t })); } catch (err) { /* abaikan */ }
        if (!entered()) {
          box.textContent = t;
          box.dispatchEvent(new InputEvent('input', { bubbles: true, inputType: 'insertText', data: t }));
        }
      }
      return { ok: entered(), kind: f.kind, diag: diag(f) };
    },
    clickSend: function () {
      var f = findComposer();
      var sends = sendCandidates(f.box);
      var btn = sends.find(function (s) { return !s.disabled; });
      if (!btn) return { ok: false, diag: diag(f) };
      try { btn.el.focus(); } catch (err) { /* abaikan */ }
      btn.el.click();
      return { ok: true, label: btn.label, diag: diag(f) };
    },
    state: function () {
      var f = findComposer();
      var texts = replyTexts();
      return {
        composerLen: norm(composerText(f.box)).length,
        composerHasText: norm(composerText(f.box)).includes(norm(cfg.text || '').slice(0, 60)),
        generating: generating(),
        userEcho: userEcho(cfg.text || ''),
        replyCount: texts.length,
        texts: texts,
        diag: diag(f),
      };
    },
    harvest: function () {
      var texts = replyTexts();
      return {
        count: texts.length,
        text: texts.length ? texts[texts.length - 1] : '',
        texts: texts,
        generating: generating(),
        diag: diag(findComposer()),
      };
    },
  };
}
function pageScript(adapterName, method, text) {
  const a = ADAPTERS[adapterName] || ADAPTERS.generic;
  const cfg = { inputs: a.inputs, send: a.send, replies: a.replies, users: a.users || [], text: String(text || '') };
  return '(' + pageRuntime.toString() + ')(' + JSON.stringify(cfg) + ').' + method + '()';
}
function probeScript(adapterName) { return pageScript(adapterName, 'probe'); }
function focusScript(adapterName) { return pageScript(adapterName, 'focus'); }
function fillScript(text, adapterName) { return pageScript(adapterName, 'fill', text); }
function clickSendScript(adapterName) { return pageScript(adapterName, 'clickSend'); }
function stateScript(text, adapterName) { return pageScript(adapterName, 'state', text); }
function harvestScript(adapterName) { return pageScript(adapterName, 'harvest'); }
/* Kompatibilitas: kirim sekali jalan tanpa orkestrasi main.
 * Main process TIDAK lagi memakai ini untuk Group Room (memakai
 * probe/focus/insertText/clickSend/state + verifikasi); tetap
 * diekspor untuk verify dan pemanggil lama. Tanpa syarat rect. */
function sendScript(text, adapterName) {
  const a = ADAPTERS[adapterName] || ADAPTERS.generic;
  const cfg = { inputs: a.inputs, send: a.send, replies: a.replies, users: a.users || [], text: String(text || '') };
  return '(function(){var rt=(' + pageRuntime.toString() + ')(' + JSON.stringify(cfg) + ');'
    + 'var f=rt.fill();if(!f.ok)return{ok:false,error:"Kolom chat tidak ditemukan atau teks tidak masuk.",diag:f.diag};'
    + 'var c=rt.clickSend();if(c.ok)return{ok:true,sent:true,note:"Kolom chat diisi dan tombol kirim diklik.",diag:c.diag};'
    + 'return{ok:true,sent:false,note:"Kolom chat diisi, tombol kirim tidak ditemukan.",diag:c.diag};})()';
}
/* Hanya balasan BARU sesudah baseline yang boleh jadi hasil.
 * baselineTexts = teks balasan yang sudah ada sebelum kirim;
 * teks lama (termasuk yang muncul lagi) dan gema prompt sendiri
 * tidak pernah dihitung balasan. Murni, dites di verify.js. */
function newReply(baselineTexts, texts, prompt) {
  const base = new Map();
  for (const t of baselineTexts || []) base.set(t, (base.get(t) || 0) + 1);
  const needle = String(prompt || '').replace(/\s+/g, ' ').trim().slice(0, 80);
  let found = '';
  for (const t of texts || []) {
    const n = base.get(t) || 0;
    if (n > 0) { base.set(t, n - 1); continue; }
    if (needle && t.includes(needle)) continue;
    found = t;
  }
  return found;
}
function diagText(d) {
  if (!d) return '';
  const host = (() => { try { return new URL(d.url).host; } catch (err) { return d.url || ''; } })();
  return 'Diagnostik: ' + (host || '(tanpa URL)')
    + (d.title ? ' "' + d.title + '"' : '')
    + ', kolom chat kandidat ' + (d.composerCount || 0)
    + ', tombol kirim ' + (d.sendCount || 0) + ' (' + (d.sendEnabled || 0) + ' aktif)'
    + ', balasan lama ' + (d.replyCount || 0)
    + (d.passwordFields ? ', ada kolom password (kemungkinan halaman login)' : '') + '.';
}
function tokenOk(given, expected) {
  if (!given || !expected) return false;
  const a = Buffer.from(String(given)); const b = Buffer.from(String(expected));
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}
function createBridge(opts) {
  let server = null;
  function sendJson(res, code, obj) { res.writeHead(code, { 'Content-Type': 'application/json' }); res.end(JSON.stringify(obj)); }
  function handler(req, res) {
    const u = new URL(req.url || '/', 'http://127.0.0.1');
    if (u.pathname === '/health') { sendJson(res, 200, { ok: true, app: 'AkunHub', version: opts.version, agent: 'Antigravity' }); return; }
    if (!tokenOk(req.headers['x-bridge-token'], opts.getToken())) { sendJson(res, 401, { ok: false, error: 'Token bridge tidak valid.' }); return; }
    if (u.pathname === '/api/accounts' && req.method === 'GET') { sendJson(res, 200, { ok: true, accounts: opts.getAccounts() }); return; }
    if (u.pathname === '/api/group' && req.method === 'GET') { sendJson(res, 200, { ok: true, sessions: opts.getSessions() }); return; }
    if (u.pathname === '/api/group/send' && req.method === 'POST') {
      let body = ''; let tooBig = false;
      req.on('data', (c) => { body += c; if (body.length > 65536) { tooBig = true; req.destroy(); } });
      req.on('end', () => {
        if (tooBig) { sendJson(res, 413, { ok: false, error: 'Body terlalu besar.' }); return; }
        try {
          const d = JSON.parse(body || '{}');
          const text = String(d.text || '').trim();
          if (!text) { sendJson(res, 400, { ok: false, error: 'text kosong' }); return; }
          const r = opts.onInstruction({ text: text.slice(0, 20000), targets: Array.isArray(d.targets) ? d.targets.filter((x) => typeof x === 'string').slice(0, 100) : [] });
          sendJson(res, 200, { ok: true, sessionId: r.sessionId, targets: r.targets, note: 'Instruksi masuk sebagai sesi Group Room. Antigravity tidak otomatis tersambung — ini hanya pintu masuk lokal bertoken.' });
        } catch (e) { sendJson(res, 400, { ok: false, error: e.message }); }
      });
      return;
    }
    sendJson(res, 404, { ok: false, error: 'Endpoint tidak dikenal.' });
  }
  return {
    start(port) {
      if (server) return Promise.resolve({ ok: true, port: port || 47821, already: true });
      const p = Number(port) || 47821;
      server = http.createServer(handler);
      return new Promise((resolve) => {
        server.once('error', (err) => { server = null; resolve({ ok: false, error: err.message, port: p }); });
        server.listen(p, '127.0.0.1', () => resolve({ ok: true, port: p, url: 'http://127.0.0.1:' + p }));
      });
    },
    stop() {
      if (!server) return Promise.resolve({ ok: true, stopped: false });
      const s = server; server = null;
      return new Promise((resolve) => s.close(() => resolve({ ok: true, stopped: true })));
    },
    running() { return !!server; },
  };
}
module.exports = { ADAPTERS, adapterFor, sendScript, harvestScript, probeScript, focusScript, fillScript, clickSendScript, stateScript, newReply, diagText, createBridge, tokenOk };
