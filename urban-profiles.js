/* AkunHub v1.5.27 — Urban extension per profil Chrome, beda IP.
 * v1.5.31: Urban desktop dibuka otomatis saat AkunHub dibuka
 * (sesudah user mengaktifkan sekali) + semua akun Muse connect
 * otomatis negara tersedia dengan IP keluar beda tiap akun.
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
/* Halaman resmi unduhan Urban VPN untuk Windows. */
const URBAN_DESKTOP_URL = 'https://www.urban-vpn.com/free-products/free-windows-vpn/';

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

/* v1.5.31: kandidat path aplikasi Urban VPN desktop di Windows.
 * Nama folder/exe Urban berbeda antar versi installer, jadi
 * beberapa kandidat umum dicek; registry App Paths dicek
 * terpisah di main. Tidak ketemu = belum terpasang, AkunHub
 * menampilkan panduan Cara pasang resmi, tidak memasang
 * diam-diam. */
function urbanDesktopCandidates(env) {
  const e = env || {};
  const out = [];
  const folders = ['Urban VPN', 'UrbanVPN', 'Urban Cyber Security\\Urban VPN'];
  const exes = ['Urban VPN.exe', 'UrbanVPN.exe', 'urban-vpn.exe'];
  const add = (base, sub) => {
    if (!base) return;
    for (const f of folders) for (const x of exes) {
      out.push(sub ? path.win32.join(String(base), sub, f, x) : path.win32.join(String(base), f, x));
    }
  };
  add(e.ProgramFiles); add(e['ProgramFiles(x86)']);
  add(e.LOCALAPPDATA, 'Programs'); add(e.LOCALAPPDATA);
  return [...new Set(out)];
}

/* v1.5.31 setelan "Saat AkunHub dibuka". Urban otomatis:
 * bawaan MATI sampai user mengaktifkan sekali di panel,
 * sesudah itu tersimpan dan Urban dibuka tiap AkunHub dibuka.
 * Muse connect otomatis: bawaan nyala (penjaga nyala yang
 * sudah ada), bisa dimatikan user di panel. Nilai rusak =
 * kembali ke bawaan itu, tidak menebak. */
function normalizeAutoStartSettings(raw) {
  const r = (raw && typeof raw === 'object') ? raw : {};
  return {
    urbanAutoLaunch: r.urbanAutoLaunch === true,
    museAutoConnect: r.museAutoConnect !== false,
  };
}

/* v1.5.31: rencana connect otomatis akun Muse saat aplikasi
 * dibuka. Akun OFF manual TIDAK pernah jadi target (tetap
 * mati, tidak dinyalakan paksa); akun Muse lain semua target,
 * negara tersedia US dulu lalu Kanada (urutan daftar yang
 * diberikan pemanggil). Murni supaya bisa diuji di verify. */
function museAutoConnectPlan(accounts, museCountries) {
  const list = Array.isArray(accounts) ? accounts : [];
  const muse = list.filter((a) => a && a.serviceId === 'muse');
  const manualOff = muse.filter((a) => a.manualOff === true);
  const targets = muse.filter((a) => a.manualOff !== true);
  return {
    total: muse.length,
    manualOff: manualOff.length,
    targetIds: targets.map((a) => a.id),
    countries: Array.isArray(museCountries) ? museCountries.slice(0, 2) : ['US', 'CA'],
  };
}

/* v1.5.31 bukti IP unik: dari akun yang ON terbukti, hitung
 * IP keluar uniknya. IP sama dengan akun lain = duplikat,
 * akun itu belum boleh disebut ON hijau dan harus cari IP
 * lain. Bukti tampil: "ON N • IP unik N". */
function uniqueExitIpProof(entries) {
  const list = (Array.isArray(entries) ? entries : []).filter((e) => e && e.on && e.exitIp);
  const byIp = new Map();
  for (const e of list) {
    const ip = String(e.exitIp);
    if (!byIp.has(ip)) byIp.set(ip, []);
    byIp.get(ip).push(e.id);
  }
  const duplicateIds = [];
  for (const ids of byIp.values()) if (ids.length > 1) duplicateIds.push(...ids);
  return { on: list.length, unique: byIp.size, duplicateIds };
}

/* v1.5.31 status Urban desktop dari IP sistem nyata: aktif
 * HANYA kalau IP sistem terbukti negara tersedia; terpasang
 * tapi IP masih negara tidak tersedia = belum Connect /
 * negara salah, panduan pilih US/Kanada lalu Connect.
 * AkunHub tidak bisa menekan tombol Connect Urban dari luar. */
function urbanDesktopState(input) {
  const i = input || {};
  if (!i.installed) return { kind: 'not-installed' };
  const countries = Array.isArray(i.museCountries) ? i.museCountries : [];
  if (i.exitCountry && countries.includes(i.exitCountry)) {
    return { kind: 'active', country: i.exitCountry, exitIp: i.exitIp || '' };
  }
  return { kind: 'not-connected', country: i.exitCountry || '', exitIp: i.exitIp || '' };
}

module.exports = {
  URBAN_EXTENSION_URL,
  URBAN_CHECK_IP_URL,
  CHROME_DOWNLOAD_URL,
  URBAN_DESKTOP_URL,
  urbanDesktopCandidates,
  normalizeAutoStartSettings,
  museAutoConnectPlan,
  uniqueExitIpProof,
  urbanDesktopState,
  sanitizeAccountId,
  urbanProfileDir,
  urbanProfilesRoot,
  chromeCandidates,
  chromeLaunchArgs,
  urbanOpenUrls,
  isHttpsUrl,
};
