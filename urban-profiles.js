/* AkunHub v1.5.27 — Urban extension per profil Chrome, beda IP.
 *
 * User memilih jalur ini sesudah jujur dijelaskan: Urban desktop
 * Windows = satu tunnel seluruh Windows, satu IP, tanpa split
 * tunneling; yang bisa beda IP per akun adalah Urban VPN Proxy
 * (extension Chrome), karena extension itu browser proxy per
 * profil Chrome — profil berbeda bisa memilih negara/IP Urban
 * berbeda. Satu akun AkunHub = satu folder profil Chrome sendiri
 * di data AkunHub, terpisah total dari akun lain.
 *
 * Jujur, tidak diubah di sini: extension TIDAK dipasang diam-diam
 * (profil pertama kali hanya membuka halaman resminya di Chrome
 * Web Store untuk user pasang sendiri), tidak ada klaim Urban
 * aktif/IP beda sebelum user sendiri mengecek IP di profilnya,
 * dan extension Urban pernah dilaporkan mengumpulkan percakapan
 * AI — peringatan itu tampil di UI, terutama untuk akun AI.
 *
 * Modul ini murni (tanpa Electron) supaya argumen peluncuran
 * Chrome + folder profil per akun bisa diuji di verify.
 */
'use strict';

const path = require('node:path');

/* Halaman resmi Urban VPN Proxy di Chrome Web Store. */
const URBAN_EXTENSION_URL = 'https://chromewebstore.google.com/detail/urban-vpn-proxy/eppiocemhmnlbhjplcgkofciiegomcon';
/* Halaman cek IP yang dibuka di profil itu (user yang membaca
 * hasilnya; AkunHub tidak mengklaim apa pun dari sini). */
const URBAN_CHECK_IP_URL = 'https://whoer.net/';
const CHROME_DOWNLOAD_URL = 'https://www.google.com/chrome/';

function sanitizeAccountId(accountId) {
  return String(accountId || '').replace(/[^a-zA-Z0-9_-]/g, '-').replace(/^-+|-+$/g, '');
}

/* Folder profil Chrome khusus akun ini:
 * %APPDATA%/AkunHub/urban-profiles/<accountId> */
function urbanProfileDir(userDataDir, accountId) {
  const id = sanitizeAccountId(accountId);
  if (!id) return '';
  return path.join(String(userDataDir || ''), 'urban-profiles', id);
}

function urbanProfilesRoot(userDataDir) {
  return path.join(String(userDataDir || ''), 'urban-profiles');
}

/* Kandidat path chrome.exe umum di Windows (per-mesin +
 * per-user). Registry App Paths dicek terpisah di main. */
function chromeCandidates(env) {
  const e = env || {};
  const out = [];
  const add = (base) => {
    if (!base) return;
    out.push(path.win32.join(String(base), 'Google', 'Chrome', 'Application', 'chrome.exe'));
  };
  add(e.ProgramFiles);
  add(e['ProgramFiles(x86)']);
  add(e.LOCALAPPDATA);
  return [...new Set(out)];
}

function isHttpsUrl(url) {
  return /^https:\/\/[^\s]+$/i.test(String(url || ''));
}

/* Argumen peluncuran Chrome untuk satu profil akun. Hanya URL
 * https yang diteruskan; folder profil selalu --user-data-dir
 * khusus akun itu, jadi sesi/extension profil ini tidak pernah
 * tercampur profil akun lain atau Chrome utama user. */
function chromeLaunchArgs(profileDir, urls) {
  const args = [
    '--user-data-dir=' + String(profileDir || ''),
    '--no-first-run',
    '--no-default-browser-check',
  ];
  (Array.isArray(urls) ? urls : []).forEach((u) => {
    if (isHttpsUrl(u)) args.push(String(u));
  });
  return args;
}

/* URL yang dibuka saat tombol Buka/Cek IP ditekan. Profil
 * pertama kali (folder Default Chrome belum ada): halaman
 * layanan akun + halaman resmi extension untuk user pasang
 * sendiri. Cek IP: halaman cek IP di profil itu. */
function urbanOpenUrls({ serviceUrl, firstRun, checkIp }) {
  const urls = [];
  if (checkIp) urls.push(URBAN_CHECK_IP_URL);
  if (isHttpsUrl(serviceUrl)) urls.push(String(serviceUrl));
  if (firstRun) urls.push(URBAN_EXTENSION_URL);
  if (!urls.length) urls.push(URBAN_EXTENSION_URL);
  return urls;
}

module.exports = {
  URBAN_EXTENSION_URL,
  URBAN_CHECK_IP_URL,
  CHROME_DOWNLOAD_URL,
  sanitizeAccountId,
  urbanProfileDir,
  urbanProfilesRoot,
  chromeCandidates,
  chromeLaunchArgs,
  urbanOpenUrls,
  isHttpsUrl,
};
