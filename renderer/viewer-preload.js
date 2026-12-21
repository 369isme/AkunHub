/**
 * Viewer preload (v1.1.27) — zoom di dalam akun seperti Chrome.
 * Disuntikkan ke WebContentsView akun & tab browser internal.
 * Tugasnya HANYA menangkap Ctrl+gulir dan Ctrl +/- / Ctrl 0 lalu
 * meneruskannya ke main process lewat IPC.
 *
 * Keamanan: TIDAK membuka akses Node ke halaman layanan — yang dipakai
 * hanya ipcRenderer.send (satu arah, tanpa nilai kembali). Halaman
 * (muse.ai, Google, dll.) tidak bisa memanggil API ini: listener
 * berjalan di isolated world preload, bukan di halaman. Semua flag
 * hardening view tetap dipertahankan (contextIsolation true,
 * nodeIntegration false, sandbox true, webSecurity true).
 *
 * Kenapa perlu: shortcut Ctrl +/- di renderer (document keydown)
 * tidak pernah sampai saat fokus ada di dalam WebContentsView — tombol
 * keyboard masuk ke halaman layanan, bukan ke renderer. Dan Ctrl+gulir
 * belum ada handler-nya sama sekali.
 *
 * Main process yang menghitung faktor baru (getZoomFactor + langkah
 * 0.1, batas 0.5–1.5) lalu memberitahu renderer lewat event
 * 'viewer:zoom-from-view' supaya zoomLevel + label pill ikut berubah.
 * Jadi satu sumber kebenaran tetap zoomLevel di renderer.
 */
'use strict';

const { ipcRenderer } = require('electron');

/* Ctrl+gulir = zoom seperti Chrome: gulir ke atas membesar, ke bawah
 * mengecil. preventDefault (non-passive, capture) juga mematikan zoom
 * bawaan Chromium supaya faktor tidak berubah dua kali (sekali oleh
 * Chromium, sekali oleh kita). Trackpad mengirim banyak event wheel
 * beruntun — dibatasi satu langkah per 80 ms supaya tidak melompat. */
let lastWheelStep = 0;
window.addEventListener('wheel', (e) => {
  if (!e.ctrlKey && !e.metaKey) return;
  e.preventDefault();
  e.stopPropagation();
  const now = Date.now();
  if (now - lastWheelStep < 80) return;
  lastWheelStep = now;
  ipcRenderer.send('viewer:zoom-step', e.deltaY < 0 ? 1 : -1);
}, { passive: false, capture: true });

/* Ctrl +/- / Ctrl 0 di dalam akun — keydown ditangkap di sini (capture)
 * sebelum halaman sempat memakai/menelannya. */
window.addEventListener('keydown', (e) => {
  if (!e.ctrlKey && !e.metaKey) return;
  if (e.key === '+' || e.key === '=') {
    e.preventDefault();
    e.stopPropagation();
    ipcRenderer.send('viewer:zoom-step', 1);
  } else if (e.key === '-' || e.key === '_') {
    e.preventDefault();
    e.stopPropagation();
    ipcRenderer.send('viewer:zoom-step', -1);
  } else if (e.key === '0') {
    e.preventDefault();
    e.stopPropagation();
    ipcRenderer.send('viewer:zoom-reset');
  } else if (e.key === 't' || e.key === 'T') {
    /* v1.1.45: Ctrl+T di dalam akun = tab baru sesi akun ini. */
    e.preventDefault();
    e.stopPropagation();
    ipcRenderer.send('viewer:tab-shortcut', 'new-tab');
  } else if (e.key === 'w' || e.key === 'W') {
    e.preventDefault();
    e.stopPropagation();
    ipcRenderer.send('viewer:tab-shortcut', 'close-tab');
  }
}, true);

/* v1.5.26: tawaran "Simpan login ini?" sesudah login. Saat form
 * login dikirim (submit / Enter di kolom password / klik tombol
 * masuk), username+Gmail+password yang baru dipakai diteruskan ke
 * main process SAJA (satu arah, isolated world — halaman layanan
 * tidak bisa memanggil ini). Main yang memutuskan menawari simpan
 * hanya kalau form login benar-benar hilang; password tidak pernah
 * ditampilkan dan tidak disimpan sebelum user menekan Simpan. */
function syncVisibleInput(el) {
  if (!el) return false;
  const r = el.getBoundingClientRect();
  const st = getComputedStyle(el);
  return r.width > 0 && r.height > 0 && st.display !== 'none' && st.visibility !== 'hidden' && !el.disabled;
}
function syncReadLoginFields(scope) {
  const root = scope && scope.querySelectorAll ? scope : document;
  const inputs = Array.prototype.slice.call(root.querySelectorAll('input')).filter(syncVisibleInput);
  const passEl = inputs.filter((el) => el.type === 'password' && el.value)[0] || null;
  const userEl = inputs.filter((el) => {
    const t = (el.type || 'text').toLowerCase();
    if (['password', 'hidden', 'checkbox', 'radio', 'submit', 'button', 'file', 'search'].indexOf(t) >= 0) return false;
    const hint = ((el.name || '') + ' ' + (el.id || '') + ' ' + (el.autocomplete || '') + ' ' + (el.placeholder || '')).toLowerCase();
    return (t === 'email' || /user|email|login|phone|akun|nama/.test(hint)) && el.value;
  })[0] || null;
  return {
    username: userEl ? String(userEl.value).trim() : '',
    password: passEl ? String(passEl.value) : '',
  };
}
let syncLastSentAt = 0;
function syncSendLogin(scope) {
  const now = Date.now();
  if (now - syncLastSentAt < 800) return;
  const fields = syncReadLoginFields(scope);
  if (!fields.username && !fields.password) return;
  syncLastSentAt = now;
  ipcRenderer.send('sync:login-submitted', {
    username: fields.username,
    password: fields.password,
    url: location.href,
  });
}
document.addEventListener('submit', (e) => { syncSendLogin(e.target); }, true);
document.addEventListener('keydown', (e) => {
  if (e.key === 'Enter' && e.target && e.target.type === 'password') syncSendLogin(e.target.form || document);
}, true);
document.addEventListener('click', (e) => {
  const btn = e.target && e.target.closest ? e.target.closest('button, input[type="submit"]') : null;
  if (!btn) return;
  const form = btn.form || (btn.closest ? btn.closest('form') : null);
  const scope = form || document;
  const hasPassword = Array.prototype.slice.call(scope.querySelectorAll('input[type="password"]'))
    .some((el) => syncVisibleInput(el) && el.value);
  if (!hasPassword) return;
  const label = String(btn.textContent || btn.value || '').toLowerCase();
  if (btn.type === 'submit' || /log ?in|masuk|sign ?in|lanjut|next|continue/.test(label)) syncSendLogin(scope);
}, true);
