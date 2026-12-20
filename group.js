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
 * Buka Akun + Simpan Hasil manual.
 *
 * v1.1.60 (bukti user: 35 peserta macet "Mengirim" 5 menit):
 * akar masalahnya BUKAN dispatch (sudah seketika v1.1.57) tapi
 * (1) backgroundThrottling:true untuk semua view — tab peserta
 * tersembunyi/tidak terpasang di-throttle Chromium (timer/rAF
 * diperlambat, sesudah ~5 menit intensive throttling), SPA
 * lambat merender composer & mendaftarkan input; (2) tiap
 * probe/state/harvest memanggil diag() yang memindai ulang
 * SEMUA kandidat composer + SEMUA tombol (termasuk innerHTML)
 * + innerText semua balasan + getComputedStyle leluhur —
 * dipolling 250-300ms x 35 peserta = CPU jenuh, executeJavaScript
 * antre; (3) timeout bertumpuk (muat 20-25dtk + composer 30dtk
 * + klik 6dtk + verifikasi 8+8+8dtk) dengan status tetap
 * "Mengirim" sepanjang itu; (4) balasan hanya ditampilkan
 * sesudah selesai+stabil, tidak ada parsial mengalir.
 * Perbaikan: throttling dimatikan hanya selama tab bekerja
 * (main), jalur cepat selector adapter tanpa diag (diag penuh
 * sekali saja saat gagal), MutationObserver di halaman yang
 * meng-cache balasan terakhir (panen = baca cache, bukan pindai
 * DOM), batas kirim pendek per fase, dan parsial tampil di
 * kartu <=1 detik sesudah AI mulai menulis. */
const http = require('node:http');
const crypto = require('node:crypto');

const ADAPTERS = {
  muse: {
    /* v1.1.61: composer Muse diprioritaskan dari placeholder/
     * label pesan — selector contenteditable generik saja bisa
     * memilih editor lain di halaman (diagnosa macet Mengirim). */
    inputs: ['textarea[placeholder*="Message" i]', 'textarea[placeholder*="pesan" i]', 'textarea[placeholder*="Muse" i]', '[contenteditable="true"][aria-placeholder*="Message" i]', '[contenteditable="true"][data-placeholder*="Message" i]', 'div[role="textbox"][aria-label*="Message" i]', '[data-testid*="composer" i] textarea', '[data-testid*="composer" i] [contenteditable="true"]', '[contenteditable="true"][data-placeholder]', '[contenteditable="true"]', 'div[role="textbox"]', 'textarea', '[contenteditable=""]'],
    send: ['button[aria-label*="Send message" i]', 'button[aria-label*="Kirim pesan" i]', 'button[aria-label*="Send" i]', 'button[aria-label*="Kirim" i]', 'button[type="submit"]'],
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
  flow: {
    /* v1.1.72 (bukti user 17:14: Flow kandidat 0): prompt box
     * Flow bukan textarea biasa — contenteditable varian
     * plaintext-only / role textbox / placeholder create. */
    inputs: ['[contenteditable="plaintext-only"]', '[aria-label*="prompt" i]', '[data-placeholder*="create" i]', '[placeholder*="create" i]', '[placeholder*="describe" i]', 'div[role="textbox"]', '[contenteditable="true"]', '[contenteditable]:not([contenteditable="false"])', 'textarea', 'input[type="text"]'],
    send: ['button[aria-label*="Generate" i]', 'button[aria-label*="Create" i]', 'button[aria-label*="Send" i]', 'button[aria-label*="Kirim" i]', 'button[type="submit"]'],
    replies: ['main [class*="message"]', 'main article', 'main [class*="response"]'],
    users: ['main [class*="user"]'],
  },
  suno: {
    inputs: ['textarea[placeholder*="song" i]', 'textarea[placeholder*="music" i]', '[contenteditable="plaintext-only"]', 'div[role="textbox"]', '[contenteditable="true"]', 'textarea'],
    send: ['button[aria-label*="Create" i]', 'button[aria-label*="Generate" i]', 'button[type="submit"]'],
    replies: ['main [class*="song"]', 'main article', 'main [class*="message"]'],
    users: ['main [class*="user"]'],
  },
  elevenlabs: {
    inputs: ['textarea[placeholder*="text" i]', 'textarea[placeholder*="speech" i]', '[contenteditable="plaintext-only"]', 'div[role="textbox"]', '[contenteditable="true"]', 'textarea'],
    send: ['button[aria-label*="Generate" i]', 'button[aria-label*="Create" i]', 'button[type="submit"]'],
    replies: ['main article', 'main [class*="message"]'],
    users: ['main [class*="user"]'],
  },
  dola: {
    inputs: ['textarea[placeholder*="message" i]', '[contenteditable="plaintext-only"]', 'div[role="textbox"]', '[contenteditable="true"]', 'textarea'],
    send: ['button[aria-label*="Send" i]', 'button[aria-label*="Kirim" i]', 'button[type="submit"]'],
    replies: ['main [class*="assistant"]', 'main article', 'main [class*="message"]'],
    users: ['main [class*="user"]'],
  },
  manus: {
    inputs: ['textarea[placeholder*="task" i]', 'textarea[placeholder*="message" i]', '[contenteditable="plaintext-only"]', 'div[role="textbox"]', '[contenteditable="true"]', 'textarea'],
    send: ['button[aria-label*="Send" i]', 'button[aria-label*="Kirim" i]', 'button[type="submit"]'],
    replies: ['main [class*="assistant"]', 'main article', 'main [class*="message"]'],
    users: ['main [class*="user"]'],
  },
  n8n: {
    inputs: ['textarea[placeholder*="prompt" i]', '[contenteditable="plaintext-only"]', 'div[role="textbox"]', '[contenteditable="true"]', 'textarea'],
    send: ['button[aria-label*="Send" i]', 'button[aria-label*="Execute" i]', 'button[type="submit"]'],
    replies: ['main article', 'main [class*="message"]'],
    users: ['main [class*="user"]'],
  },
  generic: {
    inputs: ['textarea', '[contenteditable="true"]', '[contenteditable="plaintext-only"]', 'div[role="textbox"]', '[contenteditable=""]', '[contenteditable]:not([contenteditable="false"])', 'input[type="text"]'],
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
  if (n === 'flow' || n.includes('google flow') || n.includes('flow ai')) return 'flow';
  if (n.includes('suno')) return 'suno';
  if (n.includes('elevenlabs') || n.includes('eleven labs')) return 'elevenlabs';
  if (n.includes('dola')) return 'dola';
  if (n.includes('manus')) return 'manus';
  if (n.includes('n8n')) return 'n8n';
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
  var CHAT_WORD = /message|chat|prompt|tulis|ketik|ask|tanya|pesan|describe|jelaskan|reply|balas|type|input|create|generate|song|music|voice|speech|task|gemini|claude|deepseek|muse/i;
  function composerCandidates(ignoreHidden) {
    var seen = new Set(); var out = [];
    var sels = cfg.inputs.concat(['textarea', '[contenteditable="true"]', '[contenteditable="plaintext-only"]', '[contenteditable=""]', '[contenteditable]:not([contenteditable="false"])', '[role="textbox"]', '[data-placeholder]', 'input[type="text"]']);
    sels.forEach(function (sel, selIdx) {
      var els = [];
      try { els = Array.from(document.querySelectorAll(sel)); } catch (err) { els = []; }
      els.forEach(function (e) {
        if (seen.has(e)) return; seen.add(e);
        var tag = (e.tagName || '').toLowerCase();
        var type = String(e.getAttribute && e.getAttribute('type') || '').toLowerCase();
        if (['hidden', 'password', 'search', 'email', 'url', 'tel', 'number', 'checkbox', 'radio', 'file'].includes(type)) return;
        if (disabled(e) || e.readOnly) return;
        if (!ignoreHidden && styleHidden(e)) return;
        var label = labelOf(e);
        if (BAD_INPUT.test(label) && !CHAT_WORD.test(label.replace(BAD_INPUT, ''))) return;
        var ce = e.isContentEditable || ['true', '', 'plaintext-only'].includes(e.getAttribute('contenteditable'));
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
  /* v1.1.60 jalur cepat: selector adapter dicoba langsung, kandidat
   * pertama yang layak langsung dipakai — tanpa memindai semua
   * textarea/contenteditable/button di halaman. Pindai penuh
   * (composerCandidates) hanya cadangan bila jalur cepat kosong. */
  function fastComposer() {
    var found = [];
    for (var i = 0; i < cfg.inputs.length; i += 1) {
      var els = [];
      try { els = Array.from(document.querySelectorAll(cfg.inputs[i])); } catch (err) { els = []; }
      for (var j = 0; j < els.length; j += 1) {
        var e = els[j];
        if (found.some(function (f) { return f.box === e; })) continue;
        var type = String(e.getAttribute && e.getAttribute('type') || '').toLowerCase();
        if (['hidden', 'password', 'search', 'email', 'url', 'tel', 'number', 'checkbox', 'radio', 'file'].includes(type)) continue;
        if (disabled(e) || e.readOnly) continue;
        if (e.getAttribute && (e.getAttribute('aria-hidden') === 'true' || e.hidden)) continue;
        var label = labelOf(e);
        if (BAD_INPUT.test(label) && !CHAT_WORD.test(label.replace(BAD_INPUT, ''))) continue;
        var ce = e.isContentEditable || ['true', '', 'plaintext-only'].includes(e.getAttribute('contenteditable'));
        found.push({ box: e, kind: ce ? 'contenteditable' : (e.tagName || '').toLowerCase(), count: 1, fast: true, selIdx: i });
      }
      /* Selector paling spesifik yang menghasilkan tepat satu
       * kandidat langsung dipakai; banyak kandidat = biar skor
       * composerCandidates yang memilih (jangan asal pertama). */
      if (found.length === 1) return found[0];
      if (found.length > 1) return null;
    }
    return null;
  }
  function findComposer() {
    var fast = fastComposer();
    if (fast) return fast;
    var cands = composerCandidates();
    /* v1.1.72: Flow kandidat 0 — kolom bisa di bawah leluhur
     * aria-hidden/visibility hidden di tab sliver; coba lagi
     * tanpa filter hidden sebelum menyerah. */
    if (!cands.length) cands = composerCandidates(true);
    return { box: cands.length ? cands[0].el : null, kind: cands.length ? cands[0].kind : '', count: cands.length };
  }
  function composerText(box) {
    if (!box) return '';
    if (box.tagName === 'TEXTAREA' || box.tagName === 'INPUT') return String(box.value || '');
    return String(box.innerText || box.textContent || '');
  }
  var SEND_WORD = /(^|\s)(send|kirim|submit|generate|create|execute)(\s|$)|send message|kirim pesan|↑|➤|➔/i;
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
    /* v1.5.17 panen bersih: baseline dari SEMUA selector balasan,
     * bukan berhenti di selector pertama yang cocok — selector
     * pertama bisa elemen lama/sidebar, sedangkan balasan asli
     * lama ada di selector lain dan lolos jadi "baru". */
    var texts = []; var seen = new Set();
    for (var i = 0; i < cfg.replies.length; i += 1) {
      var els = [];
      try { els = Array.from(document.querySelectorAll(cfg.replies[i])); } catch (err) { els = []; }
      els.forEach(function (e) {
        if (styleHidden(e)) return;
        if (e.closest && e.closest('header,nav,aside,footer,form,[class*="sidebar" i],[class*="chat-list" i],[class*="conversation-list" i],[class*="history" i],[role="navigation"],[role="listbox"]')) return;
        var t = norm(e.innerText || e.textContent || '');
        if (t && t.length < 30000 && !seen.has(t)) { seen.add(t); texts.push(t); }
      });
    }
    return texts.slice(-60);
  }
  var UI_CHROME_RE = /^(connecting|chats?|new chat|chat baru|message|pesan|send|kirim|stop|berhenti|copy|salin|retry|coba lagi|thinking|generating|menulis|mengetik|loading|memuat|upgrade|sign in|log ?in|masuk|share|bagikan|edit|delete|hapus|rename|search chats?|cari chat|history|riwayat|settings|pengaturan|profile|profil|message muse|message chatgpt|ask gemini|tanya gemini|gemini can make mistakes.*|claude can make mistakes.*|chatgpt can make mistakes.*)$/i;
  function isUiChrome(t) {
    var s = norm(t).replace(/[\u2026.]+$/, '').trim();
    return s.length <= 60 && UI_CHROME_RE.test(s);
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
    /* v1.1.61 cadangan: pesan user tampil sebagai blok teks di
     * main (DOM Muse tidak memakai atribut ChatGPT). */
    var blocks = [];
    try { blocks = Array.from(document.querySelectorAll('main p, main li, main article, main [role="article"], main div')); } catch (err) { blocks = []; }
    return blocks.some(function (e) {
      if (e.closest && e.closest('header,nav,aside,form')) return false;
      return norm(e.innerText || e.textContent || '').includes(needle);
    });
  }
  /* v1.1.60: indikator generating jalur cepat — selector sempit,
   * bukan memindai semua button + textContent-nya. */
  function generatingFast() {
    var sels = ['[aria-busy="true"]', 'button[aria-label*="stop" i]', '[role="button"][aria-label*="stop" i]',
      'button[aria-label*="berhenti" i]', 'button[aria-label*="hentikan" i]', '[role="progressbar"]'];
    for (var i = 0; i < sels.length; i += 1) {
      var els = [];
      try { els = Array.from(document.querySelectorAll(sels[i])); } catch (err) { els = []; }
      for (var j = 0; j < els.length; j += 1) {
        var b = els[j];
        if (b.hidden || (b.getAttribute && b.getAttribute('aria-hidden') === 'true')) continue;
        if (b.getAttribute && b.getAttribute('aria-busy') === 'true') return true;
        var s = norm([b.getAttribute && b.getAttribute('aria-label'), b.title].join(' '));
        if (/stop|berhenti|hentikan/i.test(s) && !/stopwatch|stopped/i.test(s)) return true;
        if (b.getAttribute && b.getAttribute('role') === 'progressbar') return true;
      }
    }
    return false;
  }
  /* Balasan TERAKHIR saja (streaming selalu di elemen terakhir):
   * innerText satu elemen, bukan semua riwayat chat. */
  function mainTail() {
    var m = document.querySelector('main') || document.body;
    var t = norm(m ? (m.innerText || m.textContent || '') : '');
    return t.slice(-24000);
  }
  function stripDisclaimerTail(s) {
    return String(s || '').replace(/\s*(gemini|claude|chatgpt|muse|deepseek|ai)?\s*(can make mistakes|may make mistakes|dapat membuat kesalahan|bisa membuat kesalahan|mungkin membuat kesalahan|may display inaccurate|dapat menampilkan informasi yang tidak akurat)[^.]*\.?\s*([^.]*\b(double-check|periksa kembali|verify|verifikasi)\b[^.]*\.?)?\s*$/i, '').trim();
  }
  function isDisclaimerOnly(t) {
    /* v1.5.17: jawaban asli + disclaimer di ekor BUKAN
     * disclaimer saja — yang tersisa sesudah ekor dibuang
     * menentukan. Dulu jawaban <220 huruf ikut terbuang. */
    var s = norm(t);
    if (s.length > 220) return false;
    if (!/(can make mistakes|may make mistakes|dapat membuat kesalahan|bisa membuat kesalahan|mungkin membuat kesalahan|may display inaccurate|dapat menampilkan informasi yang tidak akurat)/i.test(s)) return false;
    return stripDisclaimerTail(s).length < 20;
  }
  function replyLast() {
    /* v1.1.72 (bukti user 17:15: Siap + Menulis lalu timeout
     * 120 detik, 1-12 Muse): selector pertama yang cocok bisa
     * elemen balasan LAMA, sedangkan streaming baru ada di
     * elemen lain — panen lama mengembalikan teks lama terus
     * sehingga tidak pernah "baru". Sekarang semua kandidat
     * (selector balasan + blok daun main) dikumpulkan dan yang
     * TERAKHIR menurut urutan dokumen yang menang; mainTail
     * ikut dikembalikan untuk diff baseline di renderer. */
    var needle = norm(window.__akunhubPrompt || cfg.text || '').slice(0, 80);
    var cands = []; var seenEl = new Set();
    function consider(e, leafOnly) {
      if (!e || seenEl.has(e)) return; seenEl.add(e);
      if (e.hidden || (e.getAttribute && e.getAttribute('aria-hidden') === 'true')) return;
      if (e.closest && e.closest('header,nav,aside,footer,form,[class*="sidebar" i],[class*="chat-list" i],[class*="conversation-list" i],[class*="history" i],[class*="composer" i],[class*="suggestion" i],[class*="disclaimer" i],[class*="footer" i],[role="navigation"],[role="listbox"],[role="toolbar"]')) return;
      if (e.closest && e.closest('a')) return; /* judul chat di daftar = tautan, bukan balasan */
      if (leafOnly && e.children && e.children.length > 3) return;
      /* Blok berisi kolom chat/tombol adalah UI, bukan balasan
       * (smoke v1.1.72: panen mengambil teks tombol "Send"). */
      if (e.querySelector && e.querySelector('textarea,input,[contenteditable],button,[role="button"]')) return;
      var t = norm(e.innerText || e.textContent || '');
      if (!t || t.length < 2 || t.length >= 30000) return;
      if (needle && t.includes(needle) && t.length < needle.length + 120) return;
      if (isDisclaimerOnly(t)) return; /* disclaimer layanan bukan balasan */
      if (isUiChrome(t)) return; /* v1.5.17: teks UI (Connecting/Chats/dll) bukan balasan */
      cands.push({ el: e, text: t });
    }
    cfg.replies.forEach(function (sel) {
      var els = [];
      try { els = Array.from(document.querySelectorAll(sel)); } catch (err) { els = []; }
      els.forEach(function (e) { consider(e, false); });
    });
    var blocks = [];
    try { blocks = Array.from(document.querySelectorAll('main p, main li, main article, main [role="article"], main div')); } catch (err) { blocks = []; }
    blocks.forEach(function (e) { consider(e, true); });
    cands.sort(function (a, b) {
      var pos = a.el.compareDocumentPosition ? a.el.compareDocumentPosition(b.el) : 0;
      if (pos & 4) return -1; /* b sesudah a */
      if (pos & 2) return 1;
      return a.text.length - b.text.length;
    });
    var last = cands.length ? cands[cands.length - 1] : null;
    /* v1.5.17: semua kandidat terakhir ikut dikembalikan —
     * renderer mengklasifikasi satu-satu dan memilih jawaban
     * BARU terakhir, bukan percaya elemen paling akhir di DOM
     * (yang sering footer/saran/UI sesudah jawaban asli). */
    var seenT = new Set(); var candTexts = [];
    cands.forEach(function (c) { if (!seenT.has(c.text)) { seenT.add(c.text); candTexts.push(c.text); } });
    return { count: cands.length, text: last ? last.text : '', texts: candTexts.slice(-24), mainTail: mainTail() };
  }
  function loginEvidence(passwords) {
    /* v1.1.65: vonis "belum login" hanya dari bukti halaman
     * login asli (kolom password + URL/judul login), bukan dari
     * composer yang belum ketemu di halaman yang sudah login. */
    var u = String(location.href || '').toLowerCase();
    var t = norm(document.title).toLowerCase();
    return passwords > 0 && /(login|sign[-_ ]?in|masuk|auth|oauth)/.test(u + ' ' + t);
  }
  function diagLight() {
    var passwords = 0;
    try { passwords = document.querySelectorAll('input[type="password"]').length; } catch (err) { passwords = 0; }
    return { url: String(location.href || '').slice(0, 200), title: norm(document.title).slice(0, 120),
      readyState: document.readyState, composerCount: 0, sendCount: 0, sendEnabled: 0, replyCount: 0,
      passwordFields: passwords, loginPage: loginEvidence(passwords),
      innerWidth: window.innerWidth || 0, innerHeight: window.innerHeight || 0,
      visibility: document.visibilityState || '' };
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
      loginPage: loginEvidence(passwords),
      innerWidth: window.innerWidth || 0, innerHeight: window.innerHeight || 0,
      visibility: document.visibilityState || '',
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
      /* Ringan: diag penuh (pindai semua) hanya diminta sekali
       * saat gagal final lewat diagFull. */
      return { hasComposer: !!f.box, kind: f.kind, diag: f.box ? null : diagLight() };
    },
    diagFull: function () { return diag(findComposer()); },
    focus: function () {
      var f = findComposer();
      if (!f.box) return { ok: false, diag: diagLight() };
      selectAllIn(f.box);
      return { ok: true, kind: f.kind, diag: null, textBefore: norm(composerText(f.box)).slice(0, 80) };
    },
    fill: function () {
      var t = String(cfg.text || '');
      var f = findComposer();
      if (!f.box) return { ok: false, diag: diagLight() };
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
      return { ok: entered(), kind: f.kind, diag: entered() ? null : diagLight() };
    },
    clickSend: function () {
      /* Jalur cepat: selector kirim adapter, tapi WAJIB dekat
       * composer (leluhur bersama <=8 tingkat / form sama) —
       * button[type=submit] jauh bisa tombol lain (diagnosa
       * macet Mengirim di Muse asli). */
      var box0 = findComposer().box;
      function nearBox(b) {
        if (!box0) return true;
        var n = box0; var depth = 0;
        while (n && depth < 12) {
          if (n.contains && n.contains(b)) return true;
          n = n.parentElement; depth += 1;
        }
        return false;
      }
      for (var i = 0; i < cfg.send.length; i += 1) {
        var els = [];
        try { els = Array.from(document.querySelectorAll(cfg.send[i])); } catch (err) { els = []; }
        for (var j = 0; j < els.length; j += 1) {
          var b = els[j];
          if (disabled(b) || b.hidden || (b.getAttribute && b.getAttribute('aria-hidden') === 'true')) continue;
          if (!nearBox(b)) continue;
          var label = norm([b.getAttribute && b.getAttribute('aria-label'), b.title, norm(b.textContent).slice(0, 40)].join(' '));
          if (SEND_BAD.test(label) && !SEND_WORD.test(label)) continue;
          try { b.focus(); } catch (err) { /* abaikan */ }
          b.click();
          return { ok: true, label: label.slice(0, 60), diag: null };
        }
      }
      var f = findComposer();
      var sends = sendCandidates(f.box);
      var btn = sends.find(function (s) { return !s.disabled; });
      if (!btn) return { ok: false, diag: diagLight() };
      try { btn.el.focus(); } catch (err) { /* abaikan */ }
      btn.el.click();
      return { ok: true, label: btn.label, diag: null };
    },
    state: function () {
      /* Ringan: tanpa diag, tanpa innerText semua balasan. */
      var f = findComposer();
      var ct = norm(composerText(f.box));
      var last = replyLast();
      return {
        composerLen: ct.length,
        composerHasText: ct.includes(norm(cfg.text || '').slice(0, 60)),
        generating: generatingFast(),
        userEcho: userEcho(cfg.text || ''),
        replyCount: last.count,
        texts: last.text ? [last.text] : [], mainTail: last.mainTail || '',
        diag: null,
      };
    },
    snapshot: function () {
      var last = replyLast();
      /* v1.5.17 baseline lengkap: teks selector balasan + semua
       * kandidat daun yang nanti bisa terpanen, supaya teks lama
       * dalam bentuk apa pun dikenali sebagai lama. */
      var seenB = new Set(); var texts = [];
      replyTexts().concat(last.texts || []).forEach(function (t) {
        if (t && !isDisclaimerOnly(t) && !seenB.has(t)) { seenB.add(t); texts.push(t); }
      });
      return { count: last.count, text: last.text, texts: texts.slice(-80), mainTail: last.mainTail || '' };
    },
    harvest: function () {
      /* Cache MutationObserver (watch) bila segar: panen = baca
       * cache, nol pindai DOM. Cadangan: balasan terakhir saja. */
      var cache = window.__akunhubReply;
      if (cache && Date.now() - cache.at < 2000) {
        return { count: cache.count, text: cache.text, texts: cache.texts || (cache.text ? [cache.text] : []), mainTail: cache.mainTail || '',
          generating: cache.generating, observed: true, diag: null };
      }
      var last = replyLast();
      return { count: last.count, text: last.text, texts: last.texts || (last.text ? [last.text] : []), mainTail: last.mainTail || '',
        generating: generatingFast(), observed: false, diag: null };
    },
    /* v1.1.60: observer di halaman — tiap perubahan DOM (token
     * streaming masuk) memperbarui cache balasan terakhir,
     * di-throttle 120ms di dalam halaman. Renderer tinggal
     * membaca cache tiap 300ms: parsial tampil <=1 detik
     * sesudah AI mulai menulis, tanpa pindai DOM besar 35x. */
    watch: function () {
      if (cfg.text) window.__akunhubPrompt = cfg.text;
      try { if (window.__akunhubObs) window.__akunhubObs.disconnect(); } catch (err) { /* abaikan */ }
      if (window.__akunhubObsTimer) { clearInterval(window.__akunhubObsTimer); window.__akunhubObsTimer = null; }
      var pending = false;
      function update() {
        pending = false;
        var last = replyLast();
        window.__akunhubReply = { count: last.count, text: last.text, texts: last.texts || [], mainTail: last.mainTail || '', generating: generatingFast(), at: Date.now() };
      }
      function schedule() { if (!pending) { pending = true; setTimeout(update, 120); } }
      update();
      var obs = new MutationObserver(schedule);
      obs.observe(document.body || document.documentElement, { childList: true, subtree: true, characterData: true });
      window.__akunhubObs = obs;
      /* Tombol Stop hilang / generating berubah tanpa mutasi teks:
       * segarkan cache berkala ringan. */
      window.__akunhubObsTimer = setInterval(update, 600);
      return { ok: true };
    },
    unwatch: function () {
      try { if (window.__akunhubObs) window.__akunhubObs.disconnect(); } catch (err) { /* abaikan */ }
      window.__akunhubObs = null;
      if (window.__akunhubObsTimer) { clearInterval(window.__akunhubObsTimer); window.__akunhubObsTimer = null; }
      return { ok: true };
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
function snapshotScript(adapterName) { return pageScript(adapterName, 'snapshot'); }
function watchScript(adapterName, text) { return pageScript(adapterName, 'watch', text); }
function unwatchScript(adapterName) { return pageScript(adapterName, 'unwatch'); }
function diagScript(adapterName) { return pageScript(adapterName, 'diagFull'); }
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
const DISCLAIMER_RE = /(can make mistakes|may make mistakes|dapat membuat kesalahan|bisa membuat kesalahan|mungkin membuat kesalahan|may display inaccurate|dapat menampilkan informasi yang tidak akurat)/i;
function isDisclaimerOnly(text) {
  const s = String(text || '').replace(/\s+/g, ' ').trim();
  return s.length > 0 && s.length <= 220 && DISCLAIMER_RE.test(s) && stripDisclaimerTail(s).length < 20;
}
/* Klasifikasi panen: hanya jawaban BARU tugas ini yang lolos.
 * Disclaimer saja, teks lama (persis/terkandung di baseline),
 * dan gema prompt = bukan balasan, dengan alasan asli. */
const UI_CHROME_RE = /^(connecting|chats?|new chat|chat baru|message|pesan|send|kirim|stop|berhenti|copy|salin|retry|coba lagi|thinking|generating|menulis|mengetik|loading|memuat|upgrade|sign in|log ?in|masuk|share|bagikan|edit|delete|hapus|rename|search chats?|cari chat|history|riwayat|settings|pengaturan|profile|profil|message muse|message chatgpt|ask gemini|tanya gemini)$/i;
function stripDisclaimerTail(s) {
  return String(s || '').replace(/\s*(gemini|claude|chatgpt|muse|deepseek|ai)?\s*(can make mistakes|may make mistakes|dapat membuat kesalahan|bisa membuat kesalahan|mungkin membuat kesalahan|may display inaccurate|dapat menampilkan informasi yang tidak akurat)[^.]*\.?\s*([^.]*\b(double-check|periksa kembali|verify|verifikasi)\b[^.]*\.?)?\s*$/i, '').trim();
}
function classifyHarvest(baselineTexts, baselineMain, text, prompt) {
  /* v1.5.17 panen bersih akun asli: disclaimer di ekor jawaban
   * asli dibuang (jawabannya tetap dipakai), disclaimer saja /
   * teks UI / potongan teks lama / potongan prompt sendiri
   * (termasuk digest ronde sebelumnya) tidak pernah lolos. */
  let s = String(text || '').replace(/\s+/g, ' ').trim();
  if (!s) return { ok: false, reason: 'kosong' };
  if (isDisclaimerOnly(s)) return { ok: false, reason: 'disclaimer' };
  s = stripDisclaimerTail(s);
  if (!s) return { ok: false, reason: 'disclaimer' };
  if (s.length <= 60 && UI_CHROME_RE.test(s.replace(/[\u2026.]+$/, '').trim())) return { ok: false, reason: 'teks-ui' };
  const promptNorm = String(prompt || '').replace(/\s+/g, ' ').trim();
  const needle = promptNorm.slice(0, 80);
  if (needle && s.includes(needle)) return { ok: false, reason: 'gema-prompt' };
  if (promptNorm && s.length >= 30 && promptNorm.includes(s)) return { ok: false, reason: 'gema-prompt' };
  for (const b of baselineTexts || []) {
    const base = String(b || '').replace(/\s+/g, ' ').trim();
    if (!base) continue;
    if (s === base) return { ok: false, reason: 'teks-lama' };
    /* Potongan paragraf balasan lama bukan jawaban baru. */
    if (s.length >= 20 && base.includes(s)) return { ok: false, reason: 'teks-lama' };
    /* Elemen sama bertambah (streaming menempel): yang baru
     * hanya ekornya sesudah teks lama. */
    if (s.startsWith(base) && s.length > base.length + 2) {
      const tail = stripDisclaimerTail(s.slice(base.length).trim());
      if (tail && !isDisclaimerOnly(tail)) return { ok: true, text: tail };
      return { ok: false, reason: 'teks-lama' };
    }
  }
  const main = String(baselineMain || '').replace(/\s+/g, ' ').trim();
  if (main && s.length >= 30 && main.includes(s)) return { ok: false, reason: 'teks-lama' };
  if (main && s.length >= 40 && main.includes(s.slice(0, 160))) return { ok: false, reason: 'teks-lama' };
  return { ok: true, text: s };
}
function newReply(baselineTexts, texts, prompt) {
  let found = '';
  for (const t of texts || []) {
    const c = classifyHarvest(baselineTexts, '', t, prompt);
    if (c.ok) found = c.text;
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
    + (d.loginPage ? ', bukti halaman login' : '')
    + (d.innerWidth != null ? ', viewport ' + d.innerWidth + 'x' + (d.innerHeight || 0) + ' ' + (d.visibility || '') : '') + '.';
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
module.exports = { ADAPTERS, adapterFor, sendScript, harvestScript, snapshotScript, classifyHarvest, isDisclaimerOnly, stripDisclaimerTail, probeScript, focusScript, fillScript, clickSendScript, stateScript, watchScript, unwatchScript, diagScript, newReply, diagText, createBridge, tokenOk };
