'use strict';
/* Group Room helpers (v1.1.39): adapter kirim/panen per layanan web +
 * Local AI Agent Bridge. Tanpa dependensi Electron supaya bisa dites
 * di verify.js. Kirim = isi kolom chat asli + klik tombol kirim asli;
 * panen = baca node balasan asli dari DOM. Tidak ada balasan karangan:
 * kalau kolom/tombol/node tidak ditemukan, hasilnya gagal jujur. */
const http = require('node:http');
const crypto = require('node:crypto');

const ADAPTERS = {
  muse: {
    inputs: ['textarea', '[contenteditable="true"]', 'input[type="text"]'],
    send: ['button[aria-label*="Send" i]', 'button[aria-label*="Kirim" i]', 'button[type="submit"]'],
    replies: ['[data-message-author-role="assistant"]', 'main [class*="assistant"]', 'main article', 'main [class*="message"]'],
  },
  chatgpt: {
    inputs: ['#prompt-textarea', 'textarea', '[contenteditable="true"]'],
    send: ['button[data-testid="send-button"]', 'button[aria-label*="Send" i]', 'button[type="submit"]'],
    replies: ['[data-message-author-role="assistant"]', 'main article'],
  },
  gemini: {
    inputs: ['rich-textarea [contenteditable="true"]', '[contenteditable="true"]', 'textarea'],
    send: ['button[aria-label*="Send" i]', 'button[aria-label*="Kirim" i]', 'button.send-button', 'button[type="submit"]'],
    replies: ['message-content', 'model-response', 'main [class*="response"]', 'main article'],
  },
  claude: {
    inputs: ['[contenteditable="true"]', 'textarea'],
    send: ['button[aria-label*="Send" i]', 'button[aria-label*="Kirim" i]', 'button[type="submit"]'],
    replies: ['[data-testid="assistant-message"]', 'main [class*="assistant"]', 'main article', 'main [class*="message"]'],
  },
  deepseek: {
    inputs: ['textarea', '[contenteditable="true"]'],
    send: ['button[aria-label*="Send" i]', 'div[role="button"][aria-label*="Send" i]', 'button[type="submit"]'],
    replies: ['main [class*="assistant"]', 'main [class*="message"]', 'main article'],
  },
  generic: {
    inputs: ['textarea', '[contenteditable="true"]', 'input[type="text"]'],
    send: ['button[aria-label*="Send" i]', 'button[aria-label*="Kirim" i]', 'button[type="submit"]'],
    replies: ['[data-message-author-role="assistant"]', 'main [class*="assistant"]', 'main article', 'main [class*="message"]'],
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
function sendScript(text, adapterName) {
  const a = ADAPTERS[adapterName] || ADAPTERS.generic;
  return `(function(){var t=${JSON.stringify(String(text || ''))};var inputSels=${JSON.stringify(a.inputs)};var sendSels=${JSON.stringify(a.send)};
function vis(e){if(!e)return false;var r=e.getBoundingClientRect();var s=getComputedStyle(e);return r.width>0&&r.height>0&&s.display!=='none'&&s.visibility!=='hidden';}
var box=null;for(var i=0;i<inputSels.length&&!box;i++){var els=Array.from(document.querySelectorAll(inputSels[i])).filter(vis);els.sort(function(x,y){return (y.offsetHeight*y.offsetWidth)-(x.offsetHeight*x.offsetWidth);});box=els[0]||null;}
if(!box)return{ok:false,error:'Kolom chat tidak ditemukan di halaman ini. Pastikan sudah login dan halaman chat terbuka, lalu pakai Buka Akun + Simpan Hasil manual.'};
try{box.focus();}catch(e){}
if(box.tagName==='TEXTAREA'||box.tagName==='INPUT'){var proto=box.tagName==='TEXTAREA'?window.HTMLTextAreaElement.prototype:window.HTMLInputElement.prototype;var setter=Object.getOwnPropertyDescriptor(proto,'value');if(setter&&setter.set)setter.set.call(box,t);else box.value=t;box.dispatchEvent(new Event('input',{bubbles:true}));box.dispatchEvent(new Event('change',{bubbles:true}));}
else{try{document.execCommand('selectAll',false,null);document.execCommand('insertText',false,t);}catch(e){box.textContent=t;}box.dispatchEvent(new InputEvent('input',{bubbles:true,inputType:'insertText',data:t}));}
var btn=null;for(var j=0;j<sendSels.length&&!btn;j++){btn=Array.from(document.querySelectorAll(sendSels[j])).filter(function(b){return vis(b)&&!b.disabled&&b.getAttribute('aria-disabled')!=='true';})[0]||null;}
if(!btn){var all=Array.from(document.querySelectorAll('button,[role="button"]')).filter(vis);btn=all.find(function(b){var s=((b.getAttribute('aria-label')||'')+' '+(b.title||'')+' '+(b.textContent||'')).trim();return /(^|\\s)(send|kirim)(\\s|$)|↑|➤/i.test(s)&&!/cancel|batal|stop|berhenti/i.test(s)&&!b.disabled;})||null;}
if(btn){btn.click();return{ok:true,sent:true,note:'Kolom chat diisi dan tombol kirim diklik.'};}
['keydown','keypress','keyup'].forEach(function(type){box.dispatchEvent(new KeyboardEvent(type,{key:'Enter',code:'Enter',keyCode:13,which:13,bubbles:true,cancelable:true}));});
return{ok:true,sent:false,note:'Kolom chat diisi, tombol kirim tidak ditemukan — Enter dikirim; periksa tab akun.'};
})()`;
}
function harvestScript(adapterName) {
  const a = ADAPTERS[adapterName] || ADAPTERS.generic;
  return `(function(){var sels=${JSON.stringify(a.replies)};var texts=[];var seen=new Set();
for(var i=0;i<sels.length;i++){try{var els=Array.from(document.querySelectorAll(sels[i]));for(var j=0;j<els.length;j++){var t=(els[j].innerText||els[j].textContent||'').trim();if(t&&t.length<30000&&!seen.has(t)){seen.add(t);texts.push(t);}}}catch(e){}if(texts.length)break;}
var generating=Array.from(document.querySelectorAll('button,[role="button"]')).some(function(b){var s=((b.getAttribute('aria-label')||'')+' '+(b.textContent||''));return /stop generating|stop response|berhenti|hentikan/i.test(s);});
return{count:texts.length,text:texts.length?texts[texts.length-1]:'',generating:generating};})()`;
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
module.exports = { ADAPTERS, adapterFor, sendScript, harvestScript, createBridge, tokenOk };
