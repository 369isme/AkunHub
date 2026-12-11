'use strict';
/* Video & Media helpers (v1.1.41): katalog layanan render + adapter
 * kirim prompt / amati status per layanan web. Tanpa dependensi
 * Electron supaya bisa dites di verify.js.
 *
 * JUJUR: AkunHub tidak punya model video sendiri. Render berjalan
 * lewat akun user yang sudah login (Flow/Veo, Kling, Runway, CapCut,
 * Suno, ElevenLabs) dan memakai kuota/kredit akun itu. Kirim = isi
 * kolom prompt asli + klik tombol generate asli; amati = baca DOM
 * halaman akun (indikator generate, elemen video/audio/gambar,
 * tombol unduh). Kalau kolom/tombol tidak ditemukan, hasilnya
 * gagal/manual jujur — tidak pernah pura-pura render selesai dan
 * tidak ada persen progress karangan. */

/* Layanan render yang dikenal Render Video. serviceId = id layanan
 * bawaan bila ada; selain itu layanan dicari/dibuat dari nama.
 * slug = slug Simple Icons untuk logo asli (logoForService). */
const RENDER_SERVICES = [
  { name: 'Flow', serviceId: 'flow', url: 'https://labs.google/fx/tools/flow', slug: null, kind: 'video', note: 'Google Flow (Veo) — lewat akun Google/Gemini Pro kamu.' },
  { name: 'Kling', serviceId: '', url: 'https://kling.ai', slug: 'kling', kind: 'video', note: 'Kling AI — memakai kredit akun Kling kamu.' },
  { name: 'Runway', serviceId: '', url: 'https://runwayml.com', slug: 'runway', kind: 'video', note: 'Runway — memakai kredit akun Runway kamu.' },
  { name: 'CapCut', serviceId: '', url: 'https://www.capcut.com', slug: 'capcut', kind: 'video', note: 'CapCut web — editor/AI video di akun CapCut kamu.' },
  { name: 'Suno', serviceId: 'suno', url: 'https://suno.com', slug: null, kind: 'audio', note: 'Suno — musik dari prompt, memakai kredit akun Suno kamu.' },
  { name: 'ElevenLabs', serviceId: 'elevenlabs', url: 'https://elevenlabs.io', slug: null, kind: 'audio', note: 'ElevenLabs — suara/narasi, memakai kuota akun kamu.' },
];

/* Status pekerjaan render yang jujur — hanya berubah dari
 * pengamatan nyata (hasil kirim, panen DOM, atau tanda user). */
const RENDER_STATUSES = ['mengirim', 'terkirim', 'menunggu', 'manual', 'selesai', 'gagal'];

const ADAPTERS = {
  flow: {
    inputs: ['textarea', '[contenteditable="true"]', 'input[type="text"]'],
    generate: ['button[aria-label*="Generate" i]', 'button[aria-label*="Create" i]', 'button[type="submit"]'],
    generateText: /generate|create|buat/i,
  },
  kling: {
    inputs: ['textarea', '[contenteditable="true"]'],
    generate: ['button[class*="generate" i]', 'button[aria-label*="Generate" i]', 'button[type="submit"]'],
    generateText: /generate|create|buat/i,
  },
  runway: {
    inputs: ['textarea', '[contenteditable="true"]'],
    generate: ['button[aria-label*="Generate" i]', 'button[type="submit"]'],
    generateText: /generate|create|buat/i,
  },
  capcut: {
    inputs: ['textarea', '[contenteditable="true"]', 'input[type="text"]'],
    generate: ['button[aria-label*="Generate" i]', 'button[aria-label*="Create" i]', 'button[type="submit"]'],
    generateText: /generate|create|buat/i,
  },
  suno: {
    inputs: ['textarea', '[contenteditable="true"]'],
    generate: ['button[aria-label*="Create" i]', 'button[type="submit"]'],
    generateText: /create|generate|buat/i,
  },
  elevenlabs: {
    inputs: ['textarea', '[contenteditable="true"]'],
    generate: ['button[aria-label*="Generate" i]', 'button[type="submit"]'],
    generateText: /generate|create|buat/i,
  },
  generic: {
    inputs: ['textarea', '[contenteditable="true"]', 'input[type="text"]'],
    generate: ['button[aria-label*="Generate" i]', 'button[aria-label*="Create" i]', 'button[type="submit"]'],
    generateText: /generate|create|buat/i,
  },
};
function adapterFor(serviceName) {
  const n = String(serviceName || '').toLowerCase();
  if (n.includes('flow')) return 'flow';
  if (n.includes('kling')) return 'kling';
  if (n.includes('runway')) return 'runway';
  if (n.includes('capcut')) return 'capcut';
  if (n.includes('suno')) return 'suno';
  if (n.includes('eleven')) return 'elevenlabs';
  return 'generic';
}

/* Susun prompt akhir: prompt user + petunjuk rasio/durasi/gaya
 * sebagai teks (pengaturan asli di UI layanan tetap milik layanan;
 * UI AkunHub mengatakannya jujur). */
function composePrompt({ prompt, ratio, duration, style }) {
  const parts = [String(prompt || '').trim()];
  const hints = [];
  if (ratio) hints.push('aspect ratio ' + ratio);
  if (duration) hints.push('duration ' + duration);
  if (style) hints.push('style: ' + style);
  if (hints.length) parts.push('(' + hints.join(', ') + ')');
  return parts.filter(Boolean).join(' ');
}

/* Skrip kirim: isi kolom prompt + klik tombol generate.
 * Hasil jujur: {ok,sent,note} / {ok:false,error}. sent=false
 * artinya prompt terisi tapi tombol generate tidak ditemukan —
 * user menekan sendiri di tab akun (status manual). */
function sendRenderScript(text, adapterName) {
  const a = ADAPTERS[adapterName] || ADAPTERS.generic;
  return `(function(){var t=${JSON.stringify(String(text || ''))};var inputSels=${JSON.stringify(a.inputs)};var genSels=${JSON.stringify(a.generate)};var genRe=new RegExp(${JSON.stringify(a.generateText.source)},'i');
function vis(e){if(!e)return false;var s=getComputedStyle(e);return s.display!=='none'&&s.visibility!=='hidden';}/* v1.1.46: tanpa syarat rect — tab latar tidak terpasang di jendela, rect-nya 0. */
var box=null;for(var i=0;i<inputSels.length&&!box;i++){var els=Array.from(document.querySelectorAll(inputSels[i])).filter(vis);els.sort(function(x,y){return (y.offsetHeight*y.offsetWidth)-(x.offsetHeight*x.offsetWidth);});box=els[0]||null;}
if(!box)return{ok:false,error:'Kolom prompt tidak ditemukan di halaman ini. Pastikan sudah login dan halaman buat/render terbuka, lalu pakai Buka Akun dan tempel prompt manual.'};
try{box.focus();}catch(e){}
if(box.tagName==='TEXTAREA'||box.tagName==='INPUT'){var proto=box.tagName==='TEXTAREA'?window.HTMLTextAreaElement.prototype:window.HTMLInputElement.prototype;var setter=Object.getOwnPropertyDescriptor(proto,'value');if(setter&&setter.set)setter.set.call(box,t);else box.value=t;box.dispatchEvent(new Event('input',{bubbles:true}));box.dispatchEvent(new Event('change',{bubbles:true}));}
else{try{document.execCommand('selectAll',false,null);document.execCommand('insertText',false,t);}catch(e){box.textContent=t;}box.dispatchEvent(new InputEvent('input',{bubbles:true,inputType:'insertText',data:t}));}
var btn=null;for(var j=0;j<genSels.length&&!btn;j++){btn=Array.from(document.querySelectorAll(genSels[j])).filter(function(b){return vis(b)&&!b.disabled&&b.getAttribute('aria-disabled')!=='true';})[0]||null;}
if(!btn){var all=Array.from(document.querySelectorAll('button,[role="button"]')).filter(vis);btn=all.find(function(b){var s=((b.getAttribute('aria-label')||'')+' '+(b.title||'')+' '+(b.textContent||'')).trim();return genRe.test(s)&&!/cancel|batal|stop|berhenti|upgrade|subscribe/i.test(s)&&!b.disabled&&s.length<60;})||null;}
if(btn){btn.click();return{ok:true,sent:true,note:'Prompt diisi dan tombol generate diklik di akun ini.'};}
return{ok:true,sent:false,note:'Prompt sudah diisi, tombol generate tidak ditemukan — buka tab akun dan tekan generate sendiri.'};
})()`;
}

/* Skrip amati: baca keadaan nyata halaman akun — indikator sedang
 * generate, jumlah elemen hasil (video/audio/gambar besar), dan
 * ada/tidaknya tombol unduh. Bukan persen karangan. */
function probeRenderScript() {
  return `(function(){
function vis(e){if(!e)return false;var s=getComputedStyle(e);return s.display!=='none'&&s.visibility!=='hidden';}/* v1.1.46: tanpa syarat rect — tab latar tidak terpasang di jendela, rect-nya 0. */
var generating=Array.from(document.querySelectorAll('button,[role="button"],[role="progressbar"],[class*="progress" i],[class*="loading" i],[class*="generating" i]')).some(function(b){if(!vis(b))return false;var s=((b.getAttribute('aria-label')||'')+' '+(b.textContent||'')+' '+(b.className||''));return /generating|rendering|processing|in queue|queued|sedang|memproses|antrean/i.test(s);});
var videos=Array.from(document.querySelectorAll('video')).filter(vis).length;
var audios=Array.from(document.querySelectorAll('audio')).filter(vis).length;
var images=Array.from(document.querySelectorAll('img')).filter(function(im){var r=im.getBoundingClientRect();return vis(im)&&((r.width>=160&&r.height>=90)||(im.naturalWidth>=320&&im.naturalHeight>=180));}).length;
var downloadBtn=Array.from(document.querySelectorAll('button,a,[role="button"]')).some(function(b){if(!vis(b))return false;var s=((b.getAttribute('aria-label')||'')+' '+(b.title||'')+' '+(b.textContent||''));return /download|unduh/i.test(s)&&s.length<60;});
return{generating:generating,videos:videos,audios:audios,images:images,mediaCount:videos+audios+images,downloadBtn:downloadBtn,url:location.href,title:document.title};
})()`;
}

/* Nama file aman untuk folder Media Vault aplikasi. */
function safeFileName(name) {
  const base = String(name || 'unduhan').split(/[\\/]/).pop().replace(/[<>:"|?*\x00-\x1f]/g, '_').trim();
  return (base || 'unduhan').slice(0, 180);
}

module.exports = { RENDER_SERVICES, RENDER_STATUSES, ADAPTERS, adapterFor, composePrompt, sendRenderScript, probeRenderScript, safeFileName };
