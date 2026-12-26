/**
 * AkunHub — Windows (Electron) v1.1.10
 * ============================================
 * Inti aplikasi ini adalah ISOLASI SESI PER AKUN.
 *
 * Setiap akun mendapat partition Electron-nya sendiri, misal:
 *   1 Muse AI  ->  persist:muse-muse-01
 *   2 Muse AI  ->  persist:muse-muse-02
 *   1 Gmail    ->  persist:gmail-gmail-01
 *
 * Partition = penyimpanan (cookie, localStorage, cache, sesi login)
 * yang terpisah di disk, di bawah folder userData Windows:
 *   %APPDATA%\AkunHub\Partitions\persist-<layanan>-<akun>
 *
 * Akibatnya:
 *  - Login email A di 1 Muse AI tidak pernah tercampur dengan email B
 *    di 2 Muse AI, karena keduanya memakai cookie yang berbeda.
 *  - Menutup lalu membuka lagi aplikasi tidak membuat logout: sesi
 *    tersimpan di partition itu sampai user menekan "Logout akun ini".
 *  - Logout / hapus sesi satu akun tidak mengganggu akun lain.
 *
 * v1.1 — TAB SEPERTI CHROME:
 *  - Viewer tidak lagi satu WebContentsView global. Main process
 *    mengelola BANYAK WebContentsView sekaligus dalam sebuah Map
 *    (satu view per tab akun). Pindah tab = sembunyikan view lain,
 *    tampilkan view tab aktif. Tutup tab = destroy view itu saja.
 *  - Tab "New Tab" TIDAK punya WebContentsView: isinya halaman
 *    sederhana di renderer (daftar cepat akun).
 *  - Setiap tab akun tetap memakai partition-nya sendiri
 *    (persist:<serviceId>-<accountId>). Tidak pernah ada partition
 *    bersama. Partition tidak pernah diturunkan dari nama atau alamat surel.
 *
 * Login dilakukan user sendiri di dalam WebContentsView, di halaman
 * resmi tiap layanan (muse.ai, Google, dll). Daftar akun: nama,
 * label email (hanya teks penanda, BUKAN bukti login), catatan,
 * favorit, dan waktu terakhir dibuka — di accounts.json di folder
 * userData. Password HANYA tersimpan kalau user menyimpannya sendiri
 * di menu Sinkronisasi/Pengelola Sandi (v1.5.27): brankas terenkripsi
 * AES-256-GCM kunci kata sandi utama (scrypt), tidak pernah plaintext,
 * tidak pernah dicatat di log, dan sesi/cookie login tidak dipindah
 * antar perangkat.
 * SATU pengecualian (v1.1.28, diminta eksplisit): API Key untuk
 * endpoint kompatibel (Providers > Add Anthropic/OpenAI Compatible).
 * Key itu disimpan di store yang sama, terenkripsi safeStorage OS
 * (DPAPI Windows) bila tersedia, dan HANYA dikirim ke base URL yang
 * user isi sendiri saat menekan Tes. Key tidak pernah dicatat di log.
 *
 * ROUTER AI LOKAL (v1.1.35): AkunHub juga menjalankan server HTTP
 * kecil di 127.0.0.1:8317 (modul router/ — tanpa dependensi baru).
 * Claude Code / Codex diarahkan ke sana; router meneruskan permintaan
 * ke provider dengan API key user (yang dihubungkan lewat Providers),
 * menerjemahkan format Anthropic <-> OpenAI bila perlu, dan pindah
 * provider saat kuota habis (429/5xx). API key router disimpan
 * terenkripsi (router-providers.json, safeStorage/DPAPI) dan TIDAK
 * PERNAH dikirim ke renderer — renderer hanya menerima nama provider,
 * status, dan jumlah model. Token lokal dibuat otomatis sekali dan
 * hanya ditampilkan saat user meminta di halaman Endpoint.
 * Shutdown mematikan router dulu sebelum aplikasi ditutup.
 *
 * Tidak ada status "Terhubung" palsu: kartu akun TIDAK menampilkan
 * status login. Yang ditampilkan hanya label email (jika user mengisinya)
 * dan "Terakhir dibuka". Apakah suatu akun sedang login atau tidak
 * hanya bisa dilihat di dalam halaman layanan itu sendiri.
 */

'use strict';

const { app, BrowserWindow, WebContentsView, session, ipcMain, dialog, safeStorage, screen, shell, net } = require('electron');
const path = require('node:path');
const fs = require('node:fs');

/* v1.1.35: Router AI lokal (modul router/ — Node bawaan saja). */
const { createRouter } = require('./router/server.js');
const { createRouterStore } = require('./router/store.js');
const { seedProviders } = require('./router/seed.js');
/* v1.1.39: Group Room (adapter kirim/panen + bridge lokal) + CLI Tools fungsional. */
const crypto = require('node:crypto');
const groupHelpers = require('./group.js');
const cliTools = require('./cli-tools.js');
/* v1.1.41: Video & Media (Render Video/Studio/Media Vault/Render Tracker). */
const mediaHelpers = require('./media.js');
/* v1.1.66: Email Terpadu (panen kotak masuk semua akun email). */
const emailHelpers = require('./email.js');

const APP_VERSION = '1.5.60';
const MAX_ACCOUNTS_PER_SERVICE = 100;

// Nama aplikasi (menentukan folder userData Windows:
// %APPDATA%\AkunHub\accounts.json dan ...\Partitions\...).
app.setName('AkunHub');
/* v1.5.8: logo luar (shortcut desktop, installer, taskbar) ikut logo
 * baru robot pusat. AppUserModelId disamakan dengan appId installer
 * supaya taskbar/pin Windows memakai identitas + ikon AkunHub yang
 * sama, bukan ikon lama. Di Windows ikon jendela memakai .ico
 * multi-ukuran (16-256px) yang sama dengan ikon exe/installer. */
if (process.platform === 'win32') app.setAppUserModelId('id.akunhub.app');
const APP_ICON = path.join(__dirname, 'build', process.platform === 'win32' ? 'icon.ico' : 'icon.png');

/* v1.1.94: klip sambutan Pengendali diputar bersuara saat
 * halaman dibuka (seperti TTS sambutan sebelumnya yang
 * bicara tanpa klik). Tanpa ini Chromium menolak play()
 * bersuara sebelum ada gestur user dan sambutan jatuh ke
 * TTS. */
app.commandLine.appendSwitch('autoplay-policy', 'no-user-gesture-required');

/* ------------------------------------------------------------------ */
/*  Migrasi data dari nama lama (v1.0.0 = "Istana Virtual")            */
/* ------------------------------------------------------------------ */

// Di v1.0.0 data tersimpan di %APPDATA%\Istana Virtual\ (accounts.json
// + Partitions\). Kalau app.setName diganti begitu saja, folder userData
// baru jadi %APPDATA%\AkunHub\ dan data lama tidak terbaca — akun dan
// sesi login akan terlihat hilang. Karena itu, saat pertama kali jalan
// sebagai AkunHub, salin data lama ke folder baru (COPY, folder lama
// dibiarkan sebagai cadangan, TIDAK dihapus). Dijalankan SEBELUM
// loadStore / sebelum viewer pertama dibuka.
const LEGACY_APP_NAME = 'Istana Virtual';

function migrateLegacyUserData() {
  const newDir = app.getPath('userData');
  const newStore = path.join(newDir, 'accounts.json');
  if (fs.existsSync(newStore)) return { migrated: false, reason: 'data baru sudah ada' };
  const legacyDir = path.join(path.dirname(newDir), LEGACY_APP_NAME);
  const legacyStore = path.join(legacyDir, 'accounts.json');
  if (!fs.existsSync(legacyStore)) return { migrated: false, reason: 'tidak ada data lama' };
  try {
    fs.mkdirSync(newDir, { recursive: true });
    fs.copyFileSync(legacyStore, newStore);
    const legacyPartitions = path.join(legacyDir, 'Partitions');
    if (fs.existsSync(legacyPartitions)) {
      fs.cpSync(legacyPartitions, path.join(newDir, 'Partitions'), { recursive: true });
    }
    console.log('[migrasi] Data lama dari "%APPDATA%\\Istana Virtual" disalin ke "%APPDATA%\\AkunHub". Folder lama dibiarkan sebagai cadangan (tidak dihapus).');
    return { migrated: true };
  } catch (err) {
    console.error('[migrasi] GAGAL menyalin data lama:', err.message);
    return { migrated: false, reason: err.message };
  }
}

let mainWindow = null;
/**
 * Semua tab akun yang sedang terbuka.
 * Map<tabId, { view, serviceId, accountId, name, url, partition, title, currentUrl }>
 * tabId stabil per akun: `tab-<serviceId>-<accountId>`, misal `tab-muse-muse-01`.
 * Satu akun = satu tab = satu view = satu partition. Akun yang sama
 * tidak pernah diduplikasi: openViewer mengaktifkan tab lamanya.
 */
const views = new Map();
let activeTabId = null;
/** Jarak atas WebContentsView = tinggi tab strip + address bar + catatan.
 *  Diperbarui renderer lewat IPC 'viewer:set-bounds' setelah mengukur.
 *  Nilainya dalam px CSS renderer; bounds view memakai DIP jendela,
 *  jadi dikalikan mainZoomFactor saat diterapkan (v1.1.37). */
let viewerTop = 116;
/** Faktor zoom jendela utama (UI menu + tab strip) — v1.1.37.
 *  Zoom UI sekarang zoom browser beneran lewat
 *  mainWindow.webContents.setZoomFactor (layout reflow, konten
 *  memenuhi jendela di semua level), BUKAN CSS zoom di #homeView
 *  seperti v1.1.36 (di zoom <100% UI menyusut jadi separuh jendela,
 *  sisanya kosong). Satu nilai yang sama dengan zoomLevel renderer
 *  dan zoom tab akun. */
let mainZoomFactor = 1;

/* ------------------------------------------------------------------ */
/*  Tab Tidur — hemat memori/CPU (v1.1.32)                             */
/*  Tiap tab yang terbuka adalah satu WebContentsView Chromium penuh   */
/*  yang menjalankan muse.ai dll — makin banyak tab terbuka, makin     */
/*  berat aplikasi ("lemot"). Tab yang sudah lama tidak aktif          */
/*  "ditidurkan": view-nya di-destroy (memori/CPU bebas), tapi TAB-nya */
/*  tetap di strip dan PARTITION-nya tetap ada — sesi login hidup di   */
/*  partition (cookie/storage di disk), bukan di view. Klik tab tidur  */
/*  = view dibuat ulang dengan partition yang sama, halaman dimuat     */
/*  lagi, user tetap login. Tidak ada angka/status palsu: yang         */
/*  ditampilkan hanya tanda ☾ di tab yang memang sedang tidur.         */
/* ------------------------------------------------------------------ */
const SLEEP_CHECK_MS = 15000; /* v1.5.13: periksa tiap 30 detik (loop murah) supaya tab yang baru selesai bekerja/lewat batas cepat tidur */
const SLEEP_MINUTES_MIN = 0; /* 0 = tidak pernah tidur otomatis */
const SLEEP_MINUTES_MAX = 120;
const SLEEP_MINUTES_DEFAULT = 5; /* v1.1.49: profil baru tidur lebih cepat (pengaturan tersimpan user tetap dihormati) */
const MAX_LIVE_BACKGROUND_TABS = 0; /* v1.5.40 RINGAN KAYAK KAPAS (user setuju): hanya tab aktif yang hidup. Tab latar ditidurkan sesudah grace singkat BACKGROUND_SLEEP_GRACE_MS (klik balik cepat tetap instan), view di-destroy, tab + partition/sesi login tetap, klik bangun lagi. Pengecualian: tab sibuk Group Room/render (busyUntil) dan tab dengan unduhan aktif (activeDownloads) tidak pernah ditidurkan. Tab Tidur=Mati tetap dihormati (tanpa batas). */
const BACKGROUND_SLEEP_GRACE_MS = 2500; /* v1.5.56 ENTENG: tab latar tidur total sesudah 2,5 detik (view di-destroy, sesi/partition tetap, klik bangun lagi); pengecualian sibuk Group Room/render + unduhan aktif tetap berlaku */
let sleepMinutes = SLEEP_MINUTES_DEFAULT;
let sleepTimer = null;
function clampSleepMinutes(v) {
  const n = Number(v);
  if (!Number.isFinite(n)) return SLEEP_MINUTES_DEFAULT;
  return Math.min(SLEEP_MINUTES_MAX, Math.max(SLEEP_MINUTES_MIN, Math.round(n)));
}
function loadSleepSetting() {
  try {
    const s = loadStore();
    if (s && s.settings && s.settings.tabSleepMinutes != null) sleepMinutes = clampSleepMinutes(s.settings.tabSleepMinutes);
  } catch (err) { /* pakai default 15 menit */ }
}

/* ------------------------------------------------------------------ */
/*  Partition                                                          */
/* ------------------------------------------------------------------ */

/**
 * Nama partition yang stabil untuk satu akun. Stabil = tidak memakai
 * email/nama (bisa diubah user), melainkan id akun yang tidak berubah
 * sejak akun dibuat, misal "muse-01".
 */
function partitionFor(serviceId, accountId) {
  const safe = String(`${serviceId}-${accountId}`).replace(/[^a-zA-Z0-9_-]/g, '-');
  return `persist:${safe}`;
}

function tabIdFor(serviceId, accountId) {
  return `tab-${serviceId}-${accountId}`;
}

/* v1.5.50: Gmail langsung kotak masuk (user video 2026-12-22:
 * tampilan Gmail nyangkut landing workspace.google.com "AI-powered
 * email", minta seperti akhir video = kotak masuk). URL layanan
 * Gmail sekarang mail.google.com/mail/u/0/#inbox; tab lama yang
 * nyangkut di landing/root Gmail dialihkan ke kotak masuk di tab
 * yang sama, partition/sesi per akun tidak berubah. Halaman login
 * accounts.google.com TIDAK disentuh (login tetap jalan, sesudah
 * login Google mendarat di kotak masuk). */
const GMAIL_INBOX_URL = 'https://mail.google.com/mail/u/0/#inbox';
function isGmailLandingUrl(url) {
  let u;
  try { u = new URL(String(url || '')); } catch (err) { return false; }
  const host = u.hostname.toLowerCase();
  const pathName = u.pathname.toLowerCase();
  if (host === 'workspace.google.com' && /(^|\/)gmail(\/|$)/.test(pathName)) return true;
  if ((host === 'www.google.com' || host === 'google.com' || host === 'gmail.com' || host === 'www.gmail.com')
    && /(^|\/)gmail(\/|$)/.test(pathName)) return true;
  if (host === 'mail.google.com' && (pathName === '/' || pathName === '/mail' || pathName === '/mail/')) return true;
  return false;
}
function gmailInboxRedirect(serviceId, url) {
  if (serviceId !== 'gmail') return null;
  return isGmailLandingUrl(url) ? GMAIL_INBOX_URL : null;
}

/* ------------------------------------------------------------------ */
/*  Pengerasan keamanan (v1.1.10) — tidak ada keamanan "tak terbatas",  */
/*  tapi ini lapisan maksimal yang praktis untuk aplikasi lokal:       */
/*  - Izin perangkat (kamera/mik/lokasi/notifikasi/dll) DITOLAK semua  */
/*    di tiap partition — situs tidak bisa minta akses perangkat.      */
/*  - Navigasi di tab hanya https — http/file/data: diblokir.          */
/*  - Popup https (+ about:blank awal pola OAuth, v1.1.42) —      */
/*    partition akun yang sama (bukan webview); <webview> tetap     */
/*    dilarang menempel.                                             */
/*  - Download file berbahaya (.exe/.msi/.bat/.ps1/dll/dll) diblokir.   */
/*  - accounts.json dienkripsi pakai safeStorage OS (DPAPI Windows)    */
/*    kalau tersedia; kalau tidak, tetap tersimpan seperti biasa.       */
/* ------------------------------------------------------------------ */

const hardenedSessions = new Set();
const DANGEROUS_DOWNLOAD = /\.(exe|msi|bat|cmd|ps1|psm1|vbs|js|scr|com|dll|sys|reg)$/i;
/* v1.5.11: installer aplikasi Windows VPN resmi (.exe/.msi) boleh
 * diunduh HANYA bila halaman tab asalnya situs resmi provider VPN
 * itu (atau URL unduhannya dari domain resmi itu) — user
 * tetap memilih folder+nama sendiri lewat dialog Simpan. File
 * berbahaya lain, dan .exe dari situs mana pun selain itu, tetap
 * diblokir. Tanpa ini tombol Install VPN tidak akan pernah bisa
 * mengunduh aplikasinya di dalam AkunHub. */
const VPN_OFFICIAL_HOSTS = ['urban-vpn.com', 'protonvpn.com', 'proton.me', 'windscribe.com', 'privadovpn.com', 'hide.me', 'tunnelbear.com', 'hotspotshield.com'];
function isOfficialVpnHost(host) {
  const h = String(host || '').toLowerCase();
  return VPN_OFFICIAL_HOSTS.some((d) => h === d || h.endsWith('.' + d));
}
function isOfficialVpnInstaller(item, webContents) {
  const urls = [];
  try { urls.push(item.getURL()); } catch (err) {}
  try { (item.getURLChain ? item.getURLChain() : []).forEach((u) => urls.push(u)); } catch (err) {}
  try { if (webContents && !webContents.isDestroyed()) urls.push(webContents.getURL()); } catch (err) {}
  return urls.some((u) => { try { return isOfficialVpnHost(new URL(u).hostname); } catch (err) { return false; } });
}
/* v1.1.41: unduhan dari tab akun masuk folder Media Vault aplikasi
 * (userData/MediaVault) supaya tercatat otomatis di menu Media
 * Vault dengan layanan+akun asalnya. File berbahaya tetap diblokir. */
function mediaVaultDir() { return path.join(app.getPath('userData'), 'MediaVault'); }
function uniqueVaultPath(filename) {
  const dir = mediaVaultDir();
  fs.mkdirSync(dir, { recursive: true });
  const safe = mediaHelpers.safeFileName(filename);
  const ext = path.extname(safe);
  const stem = ext ? safe.slice(0, -ext.length) : safe;
  let candidate = path.join(dir, safe);
  let n = 1;
  while (fs.existsSync(candidate)) { candidate = path.join(dir, stem + ' (' + n + ')' + ext); n += 1; }
  return candidate;
}
function hardenSession(partition) {
  if (hardenedSessions.has(partition)) return;
  hardenedSessions.add(partition);
  const ses = session.fromPartition(partition);
  /* v1.5.23 copas Paste + v1.5.30 copas Copy (user video:
   * tombol copy kode Muse "Failed to copy code"): hanya dua
   * izin clipboard yang diizinkan sempit — clipboard-read untuk
   * Paste, clipboard-sanitized-write untuk Copy; semua izin lain
   * (kamera/mikrofon/lokasi/notifikasi/dll) tetap ditolak. */
  const clipboardAllowed = (permission) => permission === 'clipboard-read' || permission === 'clipboard-sanitized-write';
  try { ses.setPermissionRequestHandler((_wc, permission, callback) => callback(clipboardAllowed(permission))); } catch (err) { /* abaikan */ }
  try { if (typeof ses.setPermissionCheckHandler === 'function') ses.setPermissionCheckHandler((_wc, permission) => clipboardAllowed(permission)); } catch (err) { /* abaikan */ }
  ses.on('will-download', (_event, item, webContents) => {
    const name = String(item.getFilename() || '');
    if (DANGEROUS_DOWNLOAD.test(name) && !(/\.(exe|msi)$/i.test(name) && isOfficialVpnInstaller(item, webContents))) {
      console.warn('[keamanan] Download berbahaya diblokir:', name);
      item.cancel();
      if (mainWindow && !mainWindow.isDestroyed()) mainWindow.webContents.send('media:download-progress', { filename: name, state: 'blocked', percent: 0, path: '' });
      return;
    }
    /* v1.3.0 seperti Chrome: pilih folder+nama dulu sebelum jalan. */
    let savePath = '';
    try { item.pause(); } catch (err) {}
    const sendDl=(ch,data)=>{ if(mainWindow&&!mainWindow.isDestroyed()) mainWindow.webContents.send(ch,data); };
    (async()=>{
      let def=''; try{ def=path.join(app.getPath('downloads'), mediaHelpers.safeFileName(name)); }catch(err){ def=mediaHelpers.safeFileName(name); }
      const r=await dialog.showSaveDialog(mainWindow,{title:'Simpan unduhan',defaultPath:def,buttonLabel:'Simpan'});
      if(r.canceled||!r.filePath){ try{item.cancel();}catch(err){} sendDl('media:download-progress',{filename:name,state:'cancelled',percent:0,path:''}); return; }
      savePath=r.filePath; item.setSavePath(savePath);
      sendDl('media:download-progress',{filename:path.basename(savePath),state:'progressing',percent:0,path:savePath});
      try{item.resume();}catch(err){}
    })();
    /* v1.5.40: tab dengan unduhan aktif tidak ditidurkan (activeDownloads). */
    let dlTab=null; for (const t of views.values()) { if (t.view && t.view.webContents === webContents) { dlTab=t; break; } }
    if (dlTab) dlTab.activeDownloads=(dlTab.activeDownloads||0)+1;
    item.on('updated',(_e,state)=>{ const total=item.getTotalBytes()||0, got=item.getReceivedBytes()||0; sendDl('media:download-progress',{filename:path.basename(savePath||name),state,percent:total?Math.round(got/total*100):0,received:got,total,path:savePath}); });
    item.once('done', (_e, state) => {
      if (dlTab) { dlTab.activeDownloads=Math.max(0,(dlTab.activeDownloads||1)-1); if (!dlTab.activeDownloads) scheduleBackgroundSleep(); }
      let size = 0;
      try { if (savePath && fs.existsSync(savePath)) size = fs.statSync(savePath).size; } catch (err) { /* abaikan */ }
      let serviceId = ''; let accountId = ''; let accountName = '';
      for (const tab of views.values()) {
        if (tab.view && tab.view.webContents === webContents) { serviceId = tab.serviceId || ''; accountId = tab.accountId || ''; accountName = tab.name || ''; break; }
      }
      if (mainWindow && !mainWindow.isDestroyed()) {
        mainWindow.webContents.send('media:download-done', {
          filename: path.basename(savePath || name), path: savePath, size, state,
          serviceId, accountId, accountName, partition,
        });
      }
    });
  });
}

app.on('web-contents-created', (_event, contents) => {
  /* Jangan pernah izinkan <webview> menempel dan jangan pernah buka
   * jendela baru dari konten web — popup ditangani per-view di bawah. */
  contents.on('will-attach-webview', (e) => e.preventDefault());
  contents.setWindowOpenHandler(() => ({ action: 'deny' }));
});

/* ------------------------------------------------------------------ */
/*  Proxy per akun (v1.1)                                              */
/* ------------------------------------------------------------------ */

/**
 * Terapkan proxy untuk SATU partition/akun saja — TIDAK PERNAH untuk
 * session global/default. Dipanggil SEBELUM loadURL saat tab dibuka,
 * dan saat pengaturan proxy akun diubah.
 * proxy = { enabled, type: 'http'|'https'|'socks5', host, port }.
 * v1.5.20: proxy sendiri ber-username/password
 * didukung — kredensial HANYA yang user isi sendiri untuk
 * proxy-nya, tersimpan di store terenkripsi yang sama, dan
 * hanya diberikan ke proxy host:port itu saat Chromium meminta
 * auth proxy (app 'login', authInfo.isProxy). Password akun
 * layanan tetap tidak pernah diminta/disimpan.
 * Kalau proxy dimatikan / tidak valid -> mode direct (tanpa proxy).
 * Kalau proxy salah / host tidak terjangkau, halaman gagal dimuat
 * seperti biasa — aplikasi tidak menampilkan status "Proxy terhubung".
 */
/* Kredensial auth proxy per host:port (proxy sendiri user).
 * Diisi applyProxy dari proxy akun yang sedang diterapkan;
 * handler 'login' di bawah hanya menjawab tantangan auth PROXY
 * untuk host:port yang terdaftar, bukan auth situs mana pun. */
const proxyAuthByHostPort = new Map();
app.on('login', (event, _webContents, _request, authInfo, callback) => {
  if (!authInfo || !authInfo.isProxy) return;
  const cred = proxyAuthByHostPort.get(String(authInfo.host || '') + ':' + String(authInfo.port || ''));
  if (!cred) return;
  event.preventDefault();
  callback(cred.username, cred.password);
});
function buildProxyRules(proxy) {
  if (!proxy || !proxy.enabled) return null;
  const host = String(proxy.host || '').trim();
  const port = Number(proxy.port);
  if (!host || /[\s/:]/.test(host) || !Number.isInteger(port) || port < 1 || port > 65535) return null;
  if (proxy.type === 'socks5') return `socks5://${host}:${port}`;
  return `http=${host}:${port};https=${host}:${port}`;
}

/* ---------------- Proxy (v1.1.22) ----------------
 * AkunHub TIDAK PUNYA server proxy sendiri. "Proxy" mengambil
 * daftar proxy publik (ProxyScrape, cadangan daftar GitHub
 * TheSpeedX), lalu MENGUJI tiap kandidat lewat partition akun itu:
 * hanya proxy yang benar-benar merespons (ipify mengembalikan IP)
 * yang dipakai. Negara/wilayah proxy DIDETEKSI dari IP keluar
 * lewat ip-api.com — bukan label yang ditebak. Kalau tidak ada yang
 * merespons, kembalikan error jujur dan partition kembali direct.
 * Peringatan jujur ada di UI: proxy publik lambat, bisa mati kapan
 * saja, dan pemiliknya bisa melihat lalu lintas — jangan dipakai
 * untuk hal sensitif. */
async function fetchTextTimeout(url, ms) {
  try {
    /* net.fetch (bukan global fetch): global fetch di main process
     * Electron gagal di jaringan yang mencegat TLS (proxy MITM),
     * sementara net.fetch memakai network stack Chromium yang sama
     * dengan tampilan browser — dan menghormati proxy user. */
    const res = await net.fetch(url, { signal: AbortSignal.timeout(ms), headers: { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AkunHub', Accept: 'application/json,text/plain,*/*' } });
    if (!res.ok) return '';
    return await res.text();
  } catch (err) { return ''; }
}

/* v1.5.30 MAKSIMAL VPN/PROXY (user: belum maksimal). Audit
 * botol leher v1.5.29: (1) pool bersama mengunduh 26 daftar
 * sumber TIAP ronde tanpa cache (4 ronde = s.d. 104 unduhan);
 * (2) kandidat hidup hasil uji dibuang — ganti proxy mati
 * mengunduh + menguji ulang dari nol; (3) geo IP keluar diuji
 * lewat proxy lambat itu sendiri, berurutan sesudah ipify,
 * dan diulang untuk IP yang sama; (4) cache daftar sumber
 * cuma satu negara, ganti negara = unduh ulang.
 * Perbaikan: cache kandidat HIDUP (hasil uji nyata, maks 10
 * menit, dipakai ulang untuk akun berikutnya/ganti mati —
 * akun tetap memverifikasi IP keluarnya sendiri sebelum ON
 * hijau, jadi kejujuran tidak berubah), cache geo per IP
 * keluar, geo dibaca langsung (bukan lewat proxy lambat),
 * cache daftar sumber per negara + cache sumber pool 5 menit. */
const LIVE_PROXY_CACHE_MS = 10 * 60 * 1000;
const liveProxyCache = new Map(); /* host:port -> {...hit, at} */
/* v1.5.54 (user: semua kartu Muse OFF): kandidat yang baru
 * terbukti mati TIDAK diuji ulang tiap ronde/tiap menit —
 * dulu pindaian kolam menguji ulang 1.200 kandidat mati yang
 * sama berulang-ulang, jadi semua akun menunggu lama dalam
 * keadaan OFF. Cache negatif 10 menit: pindaian berikutnya
 * langsung lanjut ke kandidat segar yang lebih dalam. */
const DEAD_PROXY_CACHE_MS = 10 * 60 * 1000;
const deadProxyCache = new Map(); /* host:port -> at */
function rememberDeadProxy(cand) {
  deadProxyCache.set(String(cand || ''), Date.now());
  if (deadProxyCache.size > 4000) {
    const oldest = [...deadProxyCache.entries()].sort((a, b) => a[1] - b[1]).slice(0, deadProxyCache.size - 4000);
    for (const [k] of oldest) deadProxyCache.delete(k);
  }
}
function isDeadProxy(cand) {
  const at = deadProxyCache.get(String(cand || ''));
  if (!at) return false;
  if (Date.now() - at > DEAD_PROXY_CACHE_MS) { deadProxyCache.delete(String(cand || '')); return false; }
  return true;
}
const geoByExitIp = new Map(); /* exitIp -> {country,...} */
const proxyStats = { downloads: 0, tested: 0, cacheHits: 0, geoCacheHits: 0, warmed: 0 };
function rememberLiveProxy(hit) {
  if (!hit || !hit.host || !hit.port || !hit.exitIp || !hit.country) return;
  liveProxyCache.set(hit.host + ':' + hit.port, { ...hit, at: Date.now() });
  if (liveProxyCache.size > 400) {
    const oldest = [...liveProxyCache.entries()].sort((a, b) => a[1].at - b[1].at).slice(0, liveProxyCache.size - 400);
    for (const [k] of oldest) liveProxyCache.delete(k);
  }
}
function freshLiveProxies() {
  const now = Date.now(); const out = [];
  for (const [k, v] of liveProxyCache) {
    if (now - v.at > LIVE_PROXY_CACHE_MS) { liveProxyCache.delete(k); continue; }
    out.push(v);
  }
  return out.sort((a, b) => b.at - a.at);
}
function evictLiveProxies(hostPorts) {
  for (const h of (Array.isArray(hostPorts) ? hostPorts : [])) {
    liveProxyCache.delete(String(h || '').trim());
    deadProxyCache.delete(String(h || '').trim()); /* v1.5.54: host yang di-exclude eksplisit boleh diuji lagi nanti */
  }
}
async function geoOfExitIp(exitIp) {
  const key = String(exitIp || '');
  if (!key) return null;
  const hit = geoByExitIp.get(key);
  if (hit && Date.now() - hit.at < 30 * 60 * 1000) { proxyStats.geoCacheHits += 1; return hit; }
  try {
    const res = await net.fetch('http://ip-api.com/json/' + encodeURIComponent(key) + '?fields=status,country,countryCode,regionName,city', { signal: AbortSignal.timeout(5000) });
    if (!res.ok) return null;
    const g = await res.json();
    if (!g || g.status !== 'success' || !g.countryCode) return null;
    const geo = { country: g.countryCode, countryName: g.country || '', region: g.regionName || '', city: g.city || '', at: Date.now() };
    geoByExitIp.set(key, geo);
    if (geoByExitIp.size > 600) geoByExitIp.delete(geoByExitIp.keys().next().value);
    return geo;
  } catch (err) { return null; }
}
/* Uji satu kandidat proxy di partisi SEMENTARA (bukan partisi akun).
 * Partisi sementara penting: setProxy berlaku per sesi, jadi kalau
 * beberapa kandidat diuji paralel di sesi yang sama, mereka saling
 * menimpa proxy-nya. Partisi sementara membuat tiap uji terisolasi. */
/* v1.5.13 PERFORMA: dulu TIAP uji kandidat membuat partisi
 * sementara BARU yang tidak pernah dibersihkan — watchdog 40 akun
 * bisa menumpuk ribuan sesi Chromium per jam (memori bocor pelan).
 * Sekarang kolam tetap 16 partisi uji dipakai bergantian dengan
 * kunci per slot: uji paralel tetap terisolasi (satu slot = satu
 * uji), jumlah sesi terbatas selamanya. Partisi akun tidak
 * pernah dipakai untuk uji kandidat. */
const PROXY_TEST_POOL_SIZE = 16;
const proxyTestPoolBusy = new Array(PROXY_TEST_POOL_SIZE).fill(false);
const proxyTestPoolWaiters = [];
function acquireProxyTestSlot() {
  return new Promise((resolve) => {
    const i = proxyTestPoolBusy.indexOf(false);
    if (i !== -1) { proxyTestPoolBusy[i] = true; resolve(i); }
    else proxyTestPoolWaiters.push(resolve);
  });
}
function releaseProxyTestSlot(i) {
  const next = proxyTestPoolWaiters.shift();
  if (next) next(i); else proxyTestPoolBusy[i] = false;
}
async function testFreeProxyCandidate(cand, timeoutMs) {
  const tmo = Math.max(1200, Math.min(6000, Number(timeoutMs) || 4000));
  const started = Date.now();
  const [host, port] = String(cand).split(':');
  if (!host || !port) return null;
  const slot = await acquireProxyTestSlot();
  const tmp = session.fromPartition('tmp-proxy-pool-' + slot);
  try {
    await tmp.setProxy({ proxyRules: `http://${host}:${port}` });
    const ipRes = await tmp.fetch('https://api.ipify.org?format=json', { signal: AbortSignal.timeout(tmo) });
    if (!ipRes.ok) { rememberDeadProxy(cand); return null; } /* v1.5.54 */
    const ipData = await ipRes.json();
    if (!ipData || !ipData.ip) { rememberDeadProxy(cand); return null; } /* v1.5.54 */
    /* v1.5.30: geo IP keluar dibaca langsung + di-cache per
     * IP (dulu lewat proxy lambat itu sendiri, berurutan). */
    const geo = await geoOfExitIp(String(ipData.ip));
    const hit = { host, port: Number(port), type: 'http', exitIp: String(ipData.ip),
      country: geo ? geo.country : '', countryName: geo ? geo.countryName : '',
      region: geo ? geo.region : '', city: geo ? geo.city : '', free: true, ms: Date.now() - started };
    proxyStats.tested += 1;
    rememberLiveProxy(hit);
    return hit;
  } catch (err) { rememberDeadProxy(cand); return null; } finally { releaseProxyTestSlot(slot); } /* v1.5.54 */
}
/* v1.5.8 (user: "suruh beneran aktif", whoer masih Indonesia
 * padahal pill ON Filipina): bukti IP keluar lewat partisi akun
 * itu sendiri, dengan proxy akun diterapkan dulu persis seperti
 * tabnya. Mode VPN Sistem = direct, jadi yang terbaca adalah
 * jalur Windows saat itu — kalau aplikasi VPN belum terhubung,
 * IP keluar tetap Indonesia dan hasilnya jujur tidak cocok.
 * Negara dibaca dari IP keluar (ip-api), bukan label pilihan. */
async function verifyExitIp(partition, proxy) {
  const applied = await applyProxy(partition, proxy || null);
  if (!applied.ok) return { ok: false, error: 'proxy akun gagal diterapkan: ' + (applied.error || 'tidak diketahui') };
  const ses = session.fromPartition(partition);
  try {
    const ipRes = await ses.fetch('https://api.ipify.org?format=json', { signal: AbortSignal.timeout(6000) });
    if (!ipRes.ok) return { ok: false, error: 'IP keluar tidak terbaca (HTTP ' + ipRes.status + ')' };
    const ipData = await ipRes.json();
    if (!ipData || !ipData.ip) return { ok: false, error: 'IP keluar tidak terbaca' };
    /* v1.5.30: geo sumber pertama + kedua PARALEL dan langsung
     * (dulu berurutan lewat proxy akun: s.d. 6+5+4 detik). */
    const [geo1, g2] = await Promise.all([
      geoOfExitIp(String(ipData.ip)),
      net.fetch('https://ipwho.is/' + encodeURIComponent(ipData.ip), { signal: AbortSignal.timeout(4000) })
        .then((r) => (r.ok ? r.json() : null)).catch(() => null),
    ]);
    if (!geo1 || !geo1.country) return { ok: false, exitIp: String(ipData.ip), error: 'negara IP keluar ' + ipData.ip + ' tidak terbaca' };
    const g = { countryCode: geo1.country, country: geo1.countryName, regionName: geo1.region, city: geo1.city };
    /* v1.5.18 ON terbukti whoer: negara IP keluar dicek sumber
     * kedua juga. Dua sumber beda negara = TIDAK disebut ON
     * (whoer bisa membaca negara yang lain), alasan aslinya
     * ditampilkan. Sumber kedua gagal dihubungi: satu sumber
     * tetap dipakai dan dicatat geoChecked=1, tidak dikarang. */
    let geoChecked = 1;
    try {
      if (g2 && g2.success !== false && g2.country_code) {
        geoChecked = 2;
        if (String(g2.country_code).toUpperCase() !== String(g.countryCode).toUpperCase()) {
          return { ok: false, exitIp: String(ipData.ip), country: g.countryCode, countryName: g.country || '', region: g.regionName || '', city: g.city || '', geoMismatch: true,
            error: 'negara IP keluar ' + ipData.ip + ' beda antar sumber (' + (g.country || g.countryCode) + ' vs ' + (g2.country || g2.country_code) + ') — tidak disebut ON, coba kandidat lain' };
        }
      }
    } catch (err) { /* sumber kedua tidak terjangkau: geoChecked tetap 1 */ }
    return { ok: true, exitIp: String(ipData.ip), country: g.countryCode, countryName: g.country || '', region: g.regionName || '', city: g.city || '', geoChecked };
  } catch (err) {
    return { ok: false, error: 'cek IP keluar gagal: ' + String((err && err.message) || err).slice(0, 120) };
  }
}
/* v1.3.0: cocok wilayah pilihan user ("New South Wales — Sydney",
 * "Jakarta", dst.) dengan regionName/city hasil deteksi IP keluar.
 * Satu bagian nama yang cocok (saling mengandung, tanpa peduli
 * huruf besar/kecil) sudah cukup; kosong = wilayah mana saja. */
function freeProxyRegionMatch(hit, wantedRegion) {
  const wanted = String(wantedRegion || '').trim().toLowerCase();
  if (!wanted) return true;
  const parts = wanted.split('—').map((x) => x.trim()).filter(Boolean);
  const have = [hit && hit.region, hit && hit.city].map((x) => String(x || '').trim().toLowerCase()).filter(Boolean);
  return parts.some((p) => have.some((h) => h.includes(p) || p.includes(h)));
}
const freeProxySourceCache = new Map(); /* v1.5.30: per negara, ganti negara tidak unduh ulang */
async function fetchFreeProxySources(countryParam) {
  const now = Date.now();
  const cachedSrc = freeProxySourceCache.get(countryParam);
  if (cachedSrc && cachedSrc.texts && (now - cachedSrc.at) < 5 * 60 * 1000) return cachedSrc.texts;
  proxyStats.downloads += 5;
  const sources = [
    fetchTextTimeout('https://proxylist.geonode.com/api/proxy-list?limit=100&page=1&sort_by=lastChecked&sort_type=desc&protocols=http%2Chttps' + (countryParam !== 'all' ? '&country=' + countryParam : ''), 12000),
    fetchTextTimeout('https://api.proxyscrape.com/v2/?request=getproxies&protocol=http&timeout=10000&country=' + countryParam + '&ssl=all&anonymity=all', 12000),
    fetchTextTimeout('https://raw.githubusercontent.com/monosans/proxy-list/main/proxies/http.txt', 12000),
    fetchTextTimeout('https://raw.githubusercontent.com/proxifly/free-proxy-list/main/proxies/protocols/http/data.txt', 12000),
    fetchTextTimeout('https://raw.githubusercontent.com/TheSpeedX/PROXY-List/master/http.txt', 12000),
  ];
  const texts = await Promise.all(sources);
  if (texts.some((x) => x)) freeProxySourceCache.set(countryParam, { at: now, texts });
  return texts;
}
async function findFreeProxy(serviceId, accountId, countryCode, regionName, excludeList, excludeIps) {
  /* v1.1.25: Proxy dirombak total — inilah perbaikan atas
   * "Tidak ada proxy yang merespons" (v1.1.22–v1.1.24).
   * Penyebabnya: hanya 6 kandidat acak dari SATU daftar mentah
   * (ProxyScrape) yang diuji satu per satu; daftar proxy
   * publik sebagian besar sudah mati, jadi 6 acak hampir pasti
   * gagal semua. Perbaikan: (1) sumber UTAMA Geonode — memberi data
   * kesehatan tiap proxy (terakhir dicek, latensi, uptime), jadi yang
   * diuji duluan adalah yang paling segar & cepat; (2) sampai 30
   * kandidat, bukan 6; (3) diuji paralel 5 sekaligus di partisi
   * sementara (terisolasi), yang pertama hidup langsung dipakai.
   * Negara tetap dihormati: kalau negara yang dipilih tidak ada
   * proxy-nya, gagal jujur — JANGAN diam-diam pakai negara lain.
   * v1.3.0: wilayah juga bisa dipilih (menu Negara & wilayah VPN).
   * API publik tidak menyediakan filter wilayah, jadi kandidat diuji
   * lebih banyak dan wilayahnya diverifikasi dari IP keluar
   * (regionName/city ip-api); yang tidak cocok wilayahnya TIDAK
   * dipakai diam-diam — gagal jujur kalau tidak ada yang cocok.
   * Negara pilihan juga diverifikasi dari IP keluar, bukan hanya
   * percaya label daftar. */
  const countryParam = String(countryCode || '').toUpperCase().replace(/[^A-Z]/g, '').slice(0, 2) || 'all';
  const wantedRegion = String(regionName || '').trim().slice(0, 80);
  /* v1.5.4 (user: proxy gak bisa, 30 kandidat gagal semua):
   * sumber lama sebagian mati (Geonode 403, daftar mentah
   * basi). Sekarang SEMUA sumber digabung selalu: Geonode,
   * ProxyScrape, monosans, proxifly, TheSpeedX — segar dari
   * repo yang diperbarui berkala. Sampai 160 kandidat diuji
   * paralel 15 sekaligus. Negara pilihan tetap diutamakan
   * dan diverifikasi IP keluar; bila negara/wilayah pilihan
   * tidak ada yang hidup, dipakai negara mana saja yang
   * terbukti hidup dengan tanda jujur fallbackFrom — status
   * menampilkan negara IP keluar aslinya, tidak pura-pura. */
  /* v1.5.30 cache-first SEBELUM unduh daftar apa pun. */
  {
    const exH = new Set(Array.isArray(excludeList) ? excludeList.map((x) => String(x || '').trim()).filter(Boolean) : []);
    const exI = new Set(Array.isArray(excludeIps) ? excludeIps.map((x) => String(x || '').trim()).filter(Boolean) : []);
    evictLiveProxies([...exH]);
    for (const hit of freshLiveProxies()) {
      if (exH.has(hit.host + ':' + hit.port) || exI.has(String(hit.exitIp))) continue;
      if ((countryParam === 'all' || hit.country === countryParam) && freeProxyRegionMatch(hit, wantedRegion)) {
        proxyStats.cacheHits += 1; return { ...hit, cached: true };
      }
    }
  }
  const maxCandidates = wantedRegion ? 200 : 160;
  const excludeHosts = new Set(Array.isArray(excludeList) ? excludeList.map((x) => String(x || '').trim()).filter(Boolean) : []);
  const seen = new Set(excludeHosts); /* v1.5.12: kandidat yang sudah gagal verifikasi IP di akun ini tidak dicoba lagi, lanjut kandidat bersih berikutnya */
  const addCand = (raw) => {
    const c = String(raw || '').trim().replace(/^https?:\/\//, '');
    if (/^\d{1,3}(\.\d{1,3}){3}:\d{2,5}$/.test(c) && !seen.has(c) && !isDeadProxy(c)) { seen.add(c); return c; } /* v1.5.54: lewati yang baru terbukti mati */
    return null;
  };
  let candidates = [];
  const pushList = (txt, shuffle) => {
    let list = String(txt || '').split(/\r?\n/).map((x) => x.trim()).filter(Boolean);
    if (shuffle) list = list.sort(() => Math.random() - 0.5);
    for (const item of list) { const c = addCand(item); if (c) candidates.push(c); }
  };
  /* v1.5.13 PERFORMA: daftar 5 sumber di-cache 5 menit per
   * negara — nyalakan banyak akun/retry kandidat berikutnya
   * tidak mengunduh 5 daftar yang sama berulang-ulang (dulu:
   * 39 akun bulk = sampai 195 unduhan daftar). Kandidat tetap
   * diacak + di-exclude yang gagal + diverifikasi IP keluarnya
   * satu-satu, jadi cache tidak mengubah kejujuran status. */
  const [geoTxt, scrapeTxt, monoTxt, proxiflyTxt, speedTxt] = await fetchFreeProxySources(countryParam);
  try {
    const geo = JSON.parse(geoTxt || '{"data":[]}');
    for (const r of (Array.isArray(geo.data) ? geo.data : [])) {
      if (!r || !r.ip || !r.port) continue;
      if (r.protocols && !r.protocols.some((x) => x === 'http' || x === 'https')) continue;
      const c = addCand(r.ip + ':' + r.port); if (c) candidates.push(c);
    }
  } catch (err) { /* sumber lain tetap jalan */ }
  pushList(scrapeTxt, true); pushList(monoTxt, true); pushList(proxiflyTxt, true); pushList(speedTxt, true);
  candidates = candidates.slice(0, maxCandidates);
  let fallbackHit = null;
  let regionFallbackHit = null;
  let dupIpHit = null;
  /* v1.5.18 (user: IP tiap akun harus beda-beda): IP keluar yang
   * sudah dipakai akun lain TIDAK boleh diberikan ke akun ini,
   * walau proxy-nya hidup dan negaranya cocok. Pencarian lanjut
   * ke kandidat berikutnya sampai IP-nya benar-benar beda. */
  const excludeIpSet = new Set(Array.isArray(excludeIps) ? excludeIps.map((x) => String(x || '').trim()).filter(Boolean) : []);
  /* v1.5.13 PERFORMA: batch uji 15 -> 8 paralel per pencarian
   * (bulk 2 akun = maks 16 uji bersamaan, dulu 4x15=60 yang
   * menenggelamkan jaringan/CPU dan bikin tab aktif Connecting).
   * Jumlah kandidat maksimum tetap sama, jadi peluang ketemu
   * tidak dikurangi; berhenti lebih awal begitu ada yang hidup. */
  /* v1.5.30: kandidat HIDUP dari cache dulu (ganti proxy mati
   * secepatnya, tanpa unduh/uji ulang). Yang di-exclude
   * (baru gagal verifikasi akun) dibuang dari cache. Akun
   * tetap memverifikasi IP keluarnya sendiri sebelum ON. */
  evictLiveProxies([...excludeHosts]);
  for (const hit of freshLiveProxies()) {
    if (hit.exitIp && excludeIpSet.has(String(hit.exitIp))) continue;
    if (excludeHosts.has(hit.host + ':' + hit.port)) continue;
    const countryOk = countryParam === 'all' || hit.country === countryParam;
    if (countryOk && freeProxyRegionMatch(hit, wantedRegion)) { proxyStats.cacheHits += 1; return { ...hit, cached: true }; }
  }
  for (let i = 0; i < candidates.length; i += 8) {
    const batch = candidates.slice(i, i + 8);
    const results = await Promise.all(batch.map((c) => testFreeProxyCandidate(c)));
    for (const hit of results) {
      if (!hit) continue;
      if (hit.exitIp && excludeIpSet.has(String(hit.exitIp))) { if (!dupIpHit) dupIpHit = hit; continue; }
      const countryOk = countryParam === 'all' || hit.country === countryParam;
      const regionOk = freeProxyRegionMatch(hit, wantedRegion);
      if (countryOk && regionOk) return hit;
      /* v1.5.18 (user: kota/wilayah usahakan ada tertentu, gpp
       * tidak ada): negara cocok tapi kota beda disimpan sebagai
       * cadangan kota — dipakai hanya kalau kota pilihan tidak
       * ketemu yang hidup, dengan tanda jujur regionFallbackFrom
       * dan kota aslinya ditampilkan. Negara tetap tidak boleh
       * diganti diam-diam. */
      if (countryOk && wantedRegion && !regionFallbackHit) regionFallbackHit = hit;
      if (!fallbackHit) fallbackHit = hit;
    }
    /* v1.5.18: TIDAK berhenti di 60 kandidat saat negara pilihan
     * belum ketemu — kandidat negara pilihan (mis. Kanada) bisa
     * ada sesudahnya; berhenti awal = whoer tidak pernah Kanada. */
  }
  if (regionFallbackHit) return { ...regionFallbackHit, regionFallbackFrom: wantedRegion };
  if (fallbackHit && countryParam === 'all' && !wantedRegion) return fallbackHit;
  if (fallbackHit) {
    /* Negara/wilayah pilihan tidak ketemu yang hidup: gagal
     * jujur, negara lain TIDAK dipakai diam-diam. */
    throw new Error('Tidak ada kandidat ' + (countryParam !== 'all' ? countryParam : wantedRegion) + ' yang hidup dengan IP beda dari akun lain setelah menguji ' + candidates.length + ' kandidat dari 5 sumber (yang hidup ' + (fallbackHit.countryName || fallbackHit.country || 'negara lain') + ', tidak dipakai diam-diam). Coba lagi nanti, atau pilih negara bertanda Tersedia.');
  }
  if (dupIpHit) throw new Error('Kandidat yang hidup IP keluarnya (' + dupIpHit.exitIp + ') sudah dipakai akun lain, jadi tidak dipakai supaya IP tiap akun beda-beda. Coba lagi nanti atau pilih negara lain.');
  throw new Error('Tidak ada proxy yang merespons setelah menguji ' + candidates.length + ' kandidat dari 5 sumber. Coba lagi nanti, atau pakai Proxy Sendiri.');
}



/* v1.5.22 (user video: "ini kok bisanya cuma 1 ya" — 36 akun
 * cuma 1 ON): pencarian per akun menguji ulang 160 kandidat
 * yang sama untuk tiap akun (2 pekerja = sangat lama) dan
 * host/IP lama akun OFF ikut di-exclude, jadi akun berikutnya
 * kehabisan kandidat hidup. Sekarang SATU pindaian kolam
 * bersama: kandidat dari semua sumber (Geonode US 3 halaman
 * + ProxyScrape US + daftar mentah) diuji SEKALI, yang hidup
 * + negara Muse tersedia + IP keluar beda-beda dikumpulkan
 * sampai cukup untuk semua akun terpilih (US dulu sesuai
 * urutan prioritas), lalu dibagikan satu-satu ke akun.
 * Berhenti begitu US cukup; kalau US kurang, negara Muse
 * tersedia berikutnya dipakai apa adanya (label negara asli
 * tampil di pill, tidak dikarang US). */
let poolSourceCache = { at: 0, texts: null };
async function findFreeProxyPool(count, countries, excludeList, excludeIps, maxTested) {
  const want = Math.max(1, Math.min(100, Number(count) || 1));
  const prio = (Array.isArray(countries) ? countries : []).map((c) => String(c || '').toUpperCase()).filter(Boolean);
  const prioSet = new Set(prio.length ? prio : ['US']);
  const seen = new Set(Array.isArray(excludeList) ? excludeList.map((x) => String(x || '').trim()).filter(Boolean) : []);
  const excludeIpSet = new Set(Array.isArray(excludeIps) ? excludeIps.map((x) => String(x || '').trim()).filter(Boolean) : []);
  /* v1.5.30: kandidat HIDUP cache dipakai duluan — ronde
   * berikutnya/ganti mati tidak mengunduh 26 daftar lagi. */
  evictLiveProxies([...seen]);
  const cachedHits = []; const cachedIps = new Set();
  for (const hit of freshLiveProxies()) {
    if (!prioSet.has(hit.country) || seen.has(hit.host + ':' + hit.port)) continue;
    if (excludeIpSet.has(String(hit.exitIp)) || cachedIps.has(String(hit.exitIp))) continue;
    cachedIps.add(String(hit.exitIp)); cachedHits.push({ ...hit, cached: true });
  }
  cachedHits.sort((a, b) => prio.indexOf(a.country) - prio.indexOf(b.country) || b.at - a.at);
  if (cachedHits.length >= want) {
    proxyStats.cacheHits += want;
    return { hits: cachedHits, tested: 0, candidates: 0, cached: cachedHits.length, downloads: 0 };
  }
  const candidates = [];
  const addCand = (raw) => {
    const c = String(raw || '').trim().replace(/^https?:\/\//, '');
    if (/^\d{1,3}(\.\d{1,3}){3}:\d{2,5}$/.test(c) && !seen.has(c) && !liveProxyCache.has(c) && !isDeadProxy(c)) { seen.add(c); candidates.push(c); } /* v1.5.54 */
  };
  const geoUrl = (page, country) => 'https://proxylist.geonode.com/api/proxy-list?limit=100&page=' + page + '&sort_by=lastChecked&sort_type=desc&protocols=http%2Chttps' + (country ? '&country=' + country : '');
  /* v1.5.23 (user: semua tetep nyala barengan jangan giliran):
   * pasokan kandidat diperluas targeted negara tempat Muse
   * tersedia berikutnya (urutan prioritas sesudah US) + 3
   * halaman dunia — dulu cuma US + 1 halaman dunia, jadi
   * kandidat hidup negara Muse tersedia cepat habis dan akun
   * berikutnya tidak kebagian (nyala giliran). Semua unduhan
   * paralel, yang gagal dibiarkan kosong. */
  const targeted = ['CA', 'BR', 'MX', 'IN', 'JP', 'KR', 'SG', 'TW', 'AU', 'GB', 'DE', 'FR', 'NL', 'IT', 'ES', 'PL'];
  /* v1.5.30: 26 daftar sumber pool di-cache 5 menit (dulu
   * diunduh ulang TIAP ronde: 4 ronde = 104 unduhan). */
  let texts = null; let downloads = 0;
  if (poolSourceCache.texts && Date.now() - poolSourceCache.at < 5 * 60 * 1000) texts = poolSourceCache.texts;
  else {
  downloads = 26; proxyStats.downloads += 26;
  texts = await Promise.all([
    fetchTextTimeout(geoUrl(1, 'US'), 12000), fetchTextTimeout(geoUrl(2, 'US'), 12000), fetchTextTimeout(geoUrl(3, 'US'), 12000),
    fetchTextTimeout('https://api.proxyscrape.com/v2/?request=getproxies&protocol=http&timeout=10000&country=US&ssl=all&anonymity=all', 12000),
    fetchTextTimeout(geoUrl(1, ''), 12000), fetchTextTimeout(geoUrl(2, ''), 12000), fetchTextTimeout(geoUrl(3, ''), 12000),
    fetchTextTimeout('https://raw.githubusercontent.com/monosans/proxy-list/main/proxies/http.txt', 12000),
    fetchTextTimeout('https://raw.githubusercontent.com/proxifly/free-proxy-list/main/proxies/protocols/http/data.txt', 12000),
    fetchTextTimeout('https://raw.githubusercontent.com/TheSpeedX/PROXY-List/master/http.txt', 12000),
    ...targeted.map((c) => fetchTextTimeout(geoUrl(1, c), 12000)),
  ]);
  if (texts.some((x) => x)) poolSourceCache = { at: Date.now(), texts };
  }
  for (const txt of texts.slice(0, 3).concat(texts.slice(10)).concat(texts.slice(4, 7))) {
    try {
      const geo = JSON.parse(txt || '{"data":[]}');
      for (const r of (Array.isArray(geo.data) ? geo.data : [])) {
        if (!r || !r.ip || !r.port) continue;
        if (r.protocols && !r.protocols.some((x) => x === 'http' || x === 'https')) continue;
        addCand(r.ip + ':' + r.port);
      }
    } catch (err) { /* sumber lain tetap jalan */ }
  }
  for (const txt of [texts[3], texts[7], texts[8], texts[9]]) {
    const list = String(txt || '').split(/\r?\n/).map((x) => x.trim()).filter(Boolean).sort(() => Math.random() - 0.5);
    for (const item of list) addCand(item);
  }
  const hits = cachedHits.slice(); const hitIps = new Set(cachedIps); let tested = 0;
  /* v1.5.23: berhenti begitu kandidat hidup negara Muse
   * tersedia cukup untuk SEMUA akun yang menunggu (kandidat US
   * diuji duluan sesuai urutan sumber, hasil diurutkan prioritas
   * US dulu di bawah) — dulu hanya berhenti kalau US saja
   * cukup, jadi pindaian jalan terus sampai 700 kandidat dan
   * akun menunggu lama; batas uji dinaikkan 700 -> 1200 supaya
   * 36-40 akun sekaligus kebagian IP beda-beda. */
  for (let i = 0; i < candidates.length && tested < (Number(maxTested) || 1200); i += 16) {
    if (hits.length >= want) break;
    const batch = candidates.slice(i, i + 16); tested += batch.length;
    const results = await Promise.all(batch.map((c) => testFreeProxyCandidate(c, 3000)));
    for (const hit of results) {
      if (!hit || !hit.exitIp || !prioSet.has(hit.country)) continue;
      if (excludeIpSet.has(String(hit.exitIp)) || hitIps.has(String(hit.exitIp))) continue;
      hitIps.add(String(hit.exitIp)); hits.push(hit);
    }
  }
  hits.sort((a, b) => prio.indexOf(a.country) - prio.indexOf(b.country));
  return { hits, tested, candidates: candidates.length, cached: cachedHits.length, downloads };
}

/* v1.5.16 (user: tanda negara jangan label belum-diuji, langsung
 * Tersedia/Tidak tersedia, langsung ON/OFF bisa, cek ringan
 * jangan lemot): ketersediaan negara Bawaan dicek RINGAN di
 * latar belakang — satu unduhan daftar segar Geonode (100
 * kandidat terakhir dicek sumbernya, negara tiap kandidat
 * diketahui), lalu maks 2 kandidat per negara diuji hidup,
 * 4 negara bersamaan, negara pilihan user duluan, hasil
 * di-cache 10 menit dan permintaan bersamaan digabung jadi
 * satu. Tersedia HANYA kalau kandidat terbukti hidup dan IP
 * keluarnya benar negara itu; negara yang kandidatnya gagal
 * semua / tidak ada kandidatnya = Tidak tersedia saat cek ini
 * (klik ON tetap mencoba semua sumber lewat findFreeProxy).
 * Geonode kosong/gagal: sampel 24 kandidat daftar lain diuji,
 * negara yang ketemu hidup = Tersedia, sisanya Tidak tersedia
 * saat cek ini. Tidak ada uji 160 kandidat per negara dan
 * tidak ada yang menunggu cek ini untuk ON/OFF. */
let freeProxyAvailCache = { at: 0, result: null, promise: null, deep: {} };
async function checkFreeProxyAvailability(priorityCountry, wantCountries) {
  const wanted = String(priorityCountry || '').toUpperCase().replace(/[^A-Z]/g, '').slice(0, 2);
  /* v1.5.22 (user: "lagi2 cuma tersedia 1. buat banyak yg
   * tersedia, kalo bisa yg tersedia semua"): daftar negara
   * Muse tersedia (51) dicek SEMUANYA targeted, bukan cuma
   * negara yang kebetulan masuk 3 halaman daftar dunia.
   * Tersedia tetap HANYA yang terbukti hidup + IP keluar
   * negara itu — tidak dikarang; yang gagal sesudah semua
   * kandidat targeted-nya diuji = Tidak tersedia jujur. */
  const wantList = [...new Set((Array.isArray(wantCountries) ? wantCountries : [])
    .map((c) => String(c || '').toUpperCase().replace(/[^A-Z]/g, '').slice(0, 2))
    .filter((c) => /^[A-Z]{2}$/.test(c)))].slice(0, 60);
  const cached = freeProxyAvailCache.result;
  const cacheAge = Date.now() - freeProxyAvailCache.at;
  /* v1.5.19 AKURAT (user: US ON terbukti whoer Los Angeles tapi
   * label Tidak tersedia): cache lama tidak boleh menahan cek
   * negara pilihan yang belum pernah dicek mendalam — negara
   * pilihan selalu dapat cek targeted segar. */
  const wantCovered = !wantList.length || wantList.every((c) => cached && cached.countries[c]);
  const wantAllAvail = wantList.length && wantList.every((c) => cached && cached.countries[c] && cached.countries[c].status === 'available');
  if (cached && wantCovered && (wantAllAvail ? cacheAge < 10 * 60 * 1000 : cacheAge < 2 * 60 * 1000)
    && (!wanted || freeProxyAvailCache.deep[wanted]
      || (cached.countries[wanted] && cached.countries[wanted].status === 'available'))) return cached;
  if (freeProxyAvailCache.promise) return freeProxyAvailCache.promise;
  freeProxyAvailCache.promise = (async () => {
    const countries = {};
    let tested = 0;
    /* v1.5.30: negara dengan kandidat hidup segar di cache
     * langsung Tersedia tanpa uji ulang (bukti uji nyata
     * sebelumnya, maks 10 menit) — sapuan jauh lebih ringan. */
    for (const hit of freshLiveProxies()) {
      if (!countries[hit.country]) countries[hit.country] = { status: 'available', tested: 0, detail: (hit.city || hit.region || '') + ' IP keluar ' + hit.exitIp + ' (terbukti hidup, dari cache)' };
    }
    const byCountry = new Map();
    const addGeo = (txt) => {
      try {
        const geo = JSON.parse(txt || '{"data":[]}');
        for (const r of (Array.isArray(geo.data) ? geo.data : [])) {
          const code = String((r && r.country) || '').toUpperCase();
          if (!/^[A-Z]{2}$/.test(code) || !r.ip || !r.port) continue;
          if (r.protocols && !r.protocols.some((x) => x === 'http' || x === 'https')) continue;
          if (!byCountry.has(code)) byCountry.set(code, []);
          const list = byCountry.get(code);
          const cand = r.ip + ':' + r.port;
          if (list.length < 24 && !list.includes(cand)) list.push(cand);
        }
      } catch (err) { /* halaman lain tetap jalan */ }
    };
    /* v1.5.19: daftar segar diperdalam — 3 halaman Geonode
     * terakhir dicek sumbernya (dulu 1 halaman/100 kandidat
     * dunia, negara pilihan sering cuma kebagian 0-2 kandidat
     * lalu divonis Tidak tersedia padahal jalur ON yang menguji
     * s.d. 160 kandidat terfilter negara berhasil). */
    const geoUrl = (page) => 'https://proxylist.geonode.com/api/proxy-list?limit=100&page=' + page + '&sort_by=lastChecked&sort_type=desc&protocols=http%2Chttps';
    const pages = await Promise.all([1, 2, 3, 4, 5, 6].map((p) => fetchTextTimeout(geoUrl(p), 12000)));
    pages.forEach(addGeo);
    /* Negara pilihan: cek TARGETED seperti jalur ON — kandidat
     * terfilter negara itu dari Geonode + ProxyScrape + daftar
     * lain, diuji batch sampai 64 kandidat sebelum vonis apa
     * pun. Gagal sesaat 1-2 kandidat TIDAK jadi Tidak tersedia. */
    if (wanted && !(countries[wanted] && countries[wanted].status === 'available')) {
      const [geoTxt, scrapeTxt, monoTxt, proxiflyTxt, speedTxt] = await fetchFreeProxySources(wanted);
      const seen = new Set(); const cands = [];
      const push = (c) => { const v = String(c || '').trim().replace(/^https?:\/\//, ''); if (/^\d{1,3}(\.\d{1,3}){3}:\d{2,5}$/.test(v) && !seen.has(v)) { seen.add(v); cands.push(v); } };
      try {
        const geo = JSON.parse(geoTxt || '{"data":[]}');
        for (const r of (Array.isArray(geo.data) ? geo.data : [])) if (r && r.ip && r.port) push(r.ip + ':' + r.port);
      } catch (err) { /* sumber lain tetap jalan */ }
      String(scrapeTxt || '').split(/\r?\n/).forEach(push);
      (byCountry.get(wanted) || []).forEach(push);
      for (const txt of [monoTxt, proxiflyTxt, speedTxt]) String(txt || '').split(/\r?\n/).forEach(push);
      const picks = cands.slice(0, 64);
      let hit = null; let tried = 0;
      for (let i = 0; i < picks.length && !hit; i += 4) {
        const batch = picks.slice(i, i + 4); tried += batch.length; tested += batch.length;
        const hits = await Promise.all(batch.map((c) => testFreeProxyCandidate(c, 3000)));
        hit = hits.find((h) => h && h.country === wanted) || null;
      }
      countries[wanted] = hit
        ? { status: 'available', tested: tried, detail: (hit.city || hit.region || '') + (hit.exitIp ? ' IP keluar ' + hit.exitIp : '') + ' (terbukti hidup, ' + tried + ' kandidat diuji)' }
        : { status: 'unavailable', tested: tried, detail: tried + ' kandidat segar negara ini teruji gagal saat cek ini — klik ON tetap mencoba semua sumber' };
      freeProxyAvailCache.deep[wanted] = Date.now();
    }
    /* v1.5.22: negara Muse tersedia yang kandidatnya sedikit
     * (<4) di daftar dunia diambil TARGETED per negara
     * (Geonode country=XX + ProxyScrape country=XX), 8 negara
     * bersamaan — negara kecil (Bahrain, Kuwait, Malta, dst.)
     * tidak lagi selamanya Mengecek… hanya karena tidak masuk
     * daftar dunia teratas. */
    const emitAvail = (code) => {
      try {
        if (mainWindow && !mainWindow.isDestroyed()) {
          mainWindow.webContents.send('free-proxy:availability-progress', { code, status: countries[code].status, detail: countries[code].detail || '' });
        }
      } catch (err) { /* jendela tertutup: hasil akhir tetap dikembalikan */ }
    };
    if (wantList.length) {
      const needy = wantList.filter((c) => c !== wanted && !(countries[c] && countries[c].status === 'available') && (byCountry.get(c) || []).length < 4);
      for (let k = 0; k < needy.length; k += 8) {
        await Promise.all(needy.slice(k, k + 8).map(async (code) => {
          const [geoTxt, scrapeTxt] = await Promise.all([
            fetchTextTimeout('https://proxylist.geonode.com/api/proxy-list?limit=100&page=1&sort_by=lastChecked&sort_type=desc&protocols=http%2Chttps&country=' + code, 10000),
            fetchTextTimeout('https://api.proxyscrape.com/v2/?request=getproxies&protocol=http&timeout=10000&country=' + code + '&ssl=all&anonymity=all', 10000),
          ]);
          if (!byCountry.has(code)) byCountry.set(code, []);
          const list = byCountry.get(code);
          const pushCand = (cand) => { if (/^\d{1,3}(\.\d{1,3}){3}:\d{2,5}$/.test(cand) && list.length < 24 && !list.includes(cand)) list.push(cand); };
          try {
            const geo = JSON.parse(geoTxt || '{"data":[]}');
            for (const r of (Array.isArray(geo.data) ? geo.data : [])) {
              if (r && r.ip && r.port && (!r.protocols || r.protocols.some((x) => x === 'http' || x === 'https'))) pushCand(r.ip + ':' + r.port);
            }
          } catch (err) { /* ProxyScrape tetap jalan */ }
          String(scrapeTxt || '').split(/\r?\n/).forEach((line) => pushCand(line.trim().replace(/^https?:\/\//, '')));
        }));
      }
    }
    if (byCountry.size || wantList.length) {
      /* Semua negara Muse tersedia diuji (urutan prioritas,
       * US dulu), 4 negara bersamaan, kandidat per negara
       * diuji batch 4 paralel s.d. 24 sebelum vonis — jauh
       * lebih cepat + dalam dari uji satu-satu s.d. 8 dulu,
       * jadi yang Tersedia ketemu sebanyak-banyaknya.
       * Hasil tiap negara dikirim progresif ke renderer
       * supaya daftar negara langsung berubah, tidak menunggu
       * semua selesai. */
      const codes = (wantList.length ? wantList : [...byCountry.keys()].slice(0, 64))
        .filter((c) => c !== wanted && !(countries[c] && countries[c].status === 'available'));
      let idx = 0;
      const worker = async () => {
        while (idx < codes.length) {
          const code = codes[idx]; idx += 1;
          const list = (byCountry.get(code) || []).slice(0, 24);
          let hit = null; let tried = 0;
          for (let b = 0; b < list.length && !hit; b += 4) {
            const batch = list.slice(b, b + 4); tried += batch.length; tested += batch.length;
            const hits = await Promise.all(batch.map((c) => testFreeProxyCandidate(c, 2500)));
            hit = hits.find((h) => h && h.country === code) || null;
          }
          countries[code] = hit
            ? { status: 'available', tested: tried, detail: (hit.city || hit.region || '') + (hit.exitIp ? ' IP keluar ' + hit.exitIp : '') + ' (terbukti hidup, ' + tried + ' kandidat diuji)' }
            : { status: 'unavailable', tested: tried, detail: tried
              ? tried + ' kandidat targeted negara ini teruji gagal saat cek ini — klik ON tetap mencoba semua sumber'
              : 'tidak ada kandidat negara ini dari semua sumber saat cek ini — klik ON tetap mencoba semua sumber' };
          emitAvail(code);
        }
      };
      await Promise.all([worker(), worker(), worker(), worker()]);
    } else if (!wanted) {
      const [, scrapeTxt, monoTxt, proxiflyTxt, speedTxt] = await fetchFreeProxySources('all');
      const seen = new Set(); const sample = [];
      for (const txt of [scrapeTxt, monoTxt, proxiflyTxt, speedTxt]) {
        for (const line of String(txt || '').split(/\r?\n/)) {
          const c = line.trim().replace(/^https?:\/\//, '');
          if (/^\d{1,3}(\.\d{1,3}){3}:\d{2,5}$/.test(c) && !seen.has(c)) { seen.add(c); sample.push(c); }
        }
      }
      const picks = sample.sort(() => Math.random() - 0.5).slice(0, 24);
      let idx = 0;
      const worker = async () => {
        while (idx < picks.length) {
          const cand = picks[idx]; idx += 1; tested += 1;
          const h = await testFreeProxyCandidate(cand, 2200);
          if (h && /^[A-Z]{2}$/.test(h.country || '') && !countries[h.country]) {
            countries[h.country] = { status: 'available', tested: 1, detail: (h.city || h.region || '') + (h.exitIp ? ' IP keluar ' + h.exitIp : '') };
          }
        }
      };
      await Promise.all([worker(), worker(), worker(), worker()]);
    }
    /* Bukti Tersedia yang masih segar dari cek sebelumnya tidak
     * dibuang hanya karena cek ini tidak sempat menguji negara
     * itu lagi. */
    if (cached && cacheAge < 10 * 60 * 1000) {
      Object.keys(cached.countries || {}).forEach((code) => {
        if (!countries[code] && cached.countries[code].status === 'available') countries[code] = cached.countries[code];
      });
    }
    const result = { ok: true, at: Date.now(), tested, countries };
    freeProxyAvailCache = { at: Date.now(), result, promise: null, deep: freeProxyAvailCache.deep };
    return result;
  })();
  try { return await freeProxyAvailCache.promise; }
  catch (err) { freeProxyAvailCache.promise = null; return { ok: false, tested: 0, countries: {}, error: String((err && err.message) || err).slice(0, 120) }; }
}

/* v1.5.30 pemanasan ringan: uji maks 64 kandidat dari sumber
 * pool yang sudah ter-cache supaya ada kandidat hidup cadangan
 * sebelum dibutuhkan (ganti mati instan). Throttle 5 menit,
 * 8 paralel, berhenti begitu cadangan cukup. Dipanggil saat
 * panel/daftar negara dibuka, bukan berkala saat semua ON. */
let warmAt = 0; let warmPromise = null;
async function warmFreeProxyCache(countries) {
  const prioSet = new Set((Array.isArray(countries) && countries.length ? countries : ['US', 'CA']).map((c) => String(c).toUpperCase()));
  const spare = freshLiveProxies().filter((h) => prioSet.has(h.country)).length;
  if (spare >= 16) return { spare, tested: 0, skipped: true };
  if (warmPromise) return warmPromise;
  if (Date.now() - warmAt < 5 * 60 * 1000) return { spare, tested: 0, skipped: true };
  warmAt = Date.now();
  warmPromise = (async () => {
    const pool = await findFreeProxyPool(16, [...prioSet], [], [], 64); /* maks 64 uji, ringan */
    proxyStats.warmed += 1;
    return { spare: freshLiveProxies().filter((h) => prioSet.has(h.country)).length, tested: pool.tested || 0, cached: pool.cached || 0 };
  })();
  try { return await warmPromise; } finally { warmPromise = null; }
}
/* Daftar proxy hidup untuk halaman Proxy Pools: kandidat dari
 * sumber yang sama diuji terbatas (maks 32, 8 bersamaan),
 * hanya yang terbukti hidup yang dikembalikan. */
async function listFreeProxies(countryCode) {
  const countryParam = String(countryCode || '').toUpperCase().replace(/[^A-Z]/g, '').slice(0, 2) || 'all';
  const [geoTxt, scrapeTxt, monoTxt, proxiflyTxt, speedTxt] = await fetchFreeProxySources(countryParam);
  const seen = new Set(); const candidates = [];
  const add = (raw) => {
    const c = String(raw || '').trim().replace(/^https?:\/\//, '');
    if (/^\d{1,3}(\.\d{1,3}){3}:\d{2,5}$/.test(c) && !seen.has(c)) { seen.add(c); candidates.push(c); }
  };
  try {
    const geo = JSON.parse(geoTxt || '{"data":[]}');
    for (const r of (Array.isArray(geo.data) ? geo.data : [])) if (r && r.ip && r.port) add(r.ip + ':' + r.port);
  } catch (err) { /* sumber lain tetap jalan */ }
  for (const txt of [scrapeTxt, monoTxt, proxiflyTxt, speedTxt]) String(txt || '').split(/\r?\n/).forEach(add);
  const picks = candidates.slice(0, 32);
  const proxies = [];
  for (let i = 0; i < picks.length; i += 8) {
    const hits = await Promise.all(picks.slice(i, i + 8).map((c) => testFreeProxyCandidate(c)));
    for (const h of hits) if (h && (countryParam === 'all' || h.country === countryParam)) proxies.push(h);
  }
  return { tested: picks.length, failed: picks.length - proxies.length, proxies };
}


/* ---------------- VPN Bawaan: tunnel WireGuard di dalam AkunHub (v1.5.16) ----------------
 * User: "vpn cuma bisa ke 1 akun? buat sama kayak proxy" — VPN
 * harus bisa per akun, banyak barengan, di dalam AkunHub, tanpa
 * unduh aplikasi VPN ke laptop.
 * Jalan bersihnya: SATU tunnel WireGuard userspace jalan di latar
 * belakang AkunHub (wireproxy.exe dibundel di dalam aplikasi,
 * lisensi ISC, lihat build/LICENSE-wireproxy.txt), terhubung ke
 * Cloudflare WARP (registrasi perangkat sekali, otomatis, tanpa
 * akun user). Tunnel diekspos sebagai SOCKS5 lokal 127.0.0.1;
 * tiap akun yang dinyalakan VPN Bawaan-nya diarahkan partition-
 * nya ke SOCKS5 itu — sama persis cara proxy per akun bekerja:
 * klik ON/OFF satuan, centang 39 dari 40, yang tidak dipilih
 * tidak disentuh. Satu proses tunnel melayani semua akun, jadi
 * ringan (bukan 39 proses / 39 registrasi).
 * Batas jujur (ditulis juga di UI):
 * - Negara keluar TIDAK bisa dipilih: WARP keluar di server
 *   Cloudflare terdekat dari lokasi user. Pill menampilkan negara
 *   IP keluar aslinya sesudah terbukti, bukan negara pilihan.
 * - Semua akun VPN Bawaan berbagi IP keluar yang sama (satu
 *   tunnel). Yang mau negara/IP beda tiap akun tetap pakai
 *   Proxy Bawaan per akun.
 * - Klien tidak resmi Cloudflare (registrasi perangkat seperti
 *   wgcf/usque). Kalau registrasi/handshake gagal, ON tidak
 *   pernah pura-pura: tetap OFF + alasan asli.
 * Kunci privat WireGuard disimpan terenkripsi safeStorage
 * (DPAPI Windows) bila tersedia, sama seperti accounts.json;
 * file config wireproxy ditulis ke folder data aplikasi saat
 * tunnel dinyalakan. */
const { spawn } = require('node:child_process');
const netSocket = require('node:net');
let tunnelProc = null;
let tunnelState = { running: false, port: 0, exitIp: '', country: '', countryName: '', region: '', city: '', checkedAt: 0, error: '' };
let tunnelEnsurePromise = null;
function tunnelBinaryPath() {
  const candidates = [
    process.resourcesPath ? path.join(process.resourcesPath, 'wireproxy.exe') : '',
    path.join(__dirname, 'build', 'wireproxy.exe'),
  ].filter(Boolean);
  return candidates.find((p) => fs.existsSync(p)) || '';
}
function tunnelStorePath() { return path.join(app.getPath('userData'), 'tunnel-warp.json'); }
function loadTunnelStore() {
  try {
    const data = JSON.parse(fs.readFileSync(tunnelStorePath(), 'utf8'));
    if (data && data.encrypted && typeof data.data === 'string') {
      if (!safeStorage.isEncryptionAvailable()) return null;
      return JSON.parse(safeStorage.decryptString(Buffer.from(data.data, 'base64')));
    }
    return data;
  } catch (err) { return null; }
}
function saveTunnelStore(obj) {
  const plain = JSON.stringify(obj);
  const out = safeStorage.isEncryptionAvailable()
    ? { encrypted: true, data: safeStorage.encryptString(plain).toString('base64') }
    : obj;
  fs.writeFileSync(tunnelStorePath(), JSON.stringify(out));
}
async function registerWarpDevice() {
  const { publicKey, privateKey } = crypto.generateKeyPairSync('x25519');
  const b64 = (s) => Buffer.from(String(s).replace(/-/g, '+').replace(/_/g, '/'), 'base64').toString('base64');
  const res = await net.fetch('https://api.cloudflareclient.com/v0a1922/reg', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'User-Agent': 'okhttp/3.12.1', 'CF-Client-Version': 'a-6.3-1922' },
    body: JSON.stringify({ key: b64(publicKey.export({ format: 'jwk' }).x), install_id: '', fcm_token: '', tos: new Date().toISOString(), model: 'PC', serial_number: '', locale: 'en_US' }),
    signal: AbortSignal.timeout(15000),
  });
  const data = await res.json().catch(() => null);
  if (!res.ok || !data || !data.config || !data.config.peers || !data.config.peers[0]) {
    throw new Error('registrasi tunnel ditolak server (HTTP ' + res.status + ')');
  }
  const peer = data.config.peers[0];
  const addr = (data.config.interface && data.config.interface.addresses) || {};
  const store = {
    privateKey: b64(privateKey.export({ format: 'jwk' }).d),
    peerPublicKey: peer.public_key,
    endpointHost: String(peer.endpoint.host || 'engage.cloudflareclient.com:2408').split(':')[0],
    addressV4: addr.v4 || '172.16.0.2',
    addressV6: addr.v6 || '',
    registeredAt: Date.now(),
  };
  saveTunnelStore(store);
  return store;
}
function waitSocksPort(port, timeoutMs) {
  const started = Date.now();
  return new Promise((resolve) => {
    const tryOnce = () => {
      const s = netSocket.connect(port, '127.0.0.1');
      s.once('connect', () => { s.end(); resolve(true); });
      s.once('error', () => { s.end(); if (Date.now() - started > timeoutMs) resolve(false); else setTimeout(tryOnce, 250); });
    };
    tryOnce();
  });
}
async function verifyTunnelEgress(port) {
  const tmp = session.fromPartition('tmp-tunnel-check');
  await tmp.setProxy({ proxyRules: 'socks5://127.0.0.1:' + port });
  const ipRes = await tmp.fetch('https://api.ipify.org?format=json', { signal: AbortSignal.timeout(8000) });
  if (!ipRes.ok) throw new Error('IP keluar tunnel tidak terbaca (HTTP ' + ipRes.status + ')');
  const ipData = await ipRes.json();
  if (!ipData || !ipData.ip) throw new Error('IP keluar tunnel tidak terbaca');
  let geo = {};
  try {
    const geoRes = await tmp.fetch('http://ip-api.com/json/' + encodeURIComponent(ipData.ip) + '?fields=status,country,countryCode,regionName,city', { signal: AbortSignal.timeout(5000) });
    if (geoRes.ok) geo = await geoRes.json();
  } catch (err) { /* negara dibaca ulang saat verifikasi akun */ }
  return { exitIp: String(ipData.ip), country: geo.countryCode || '', countryName: geo.country || '', region: geo.regionName || '', city: geo.city || '' };
}
function stopTunnel() {
  if (tunnelProc) { try { tunnelProc.kill(); } catch (err) { /* sudah mati */ } tunnelProc = null; }
  tunnelState = { running: false, port: 0, exitIp: '', country: '', countryName: '', region: '', city: '', checkedAt: 0, error: tunnelState.error || '' };
}
async function ensureTunnel() {
  if (tunnelProc && tunnelState.running && (Date.now() - tunnelState.checkedAt) < 10 * 60 * 1000) {
    return { ok: true, host: '127.0.0.1', port: tunnelState.port, exitIp: tunnelState.exitIp, country: tunnelState.country, countryName: tunnelState.countryName, region: tunnelState.region, city: tunnelState.city, shared: true };
  }
  if (tunnelEnsurePromise) return tunnelEnsurePromise;
  tunnelEnsurePromise = (async () => {
    const bin = tunnelBinaryPath();
    if (!bin) return { ok: false, error: 'komponen tunnel (wireproxy.exe) tidak ketemu di dalam AkunHub' };
    let store = loadTunnelStore();
    if (!store || !store.privateKey) {
      try { store = await registerWarpDevice(); }
      catch (err) { return { ok: false, error: 'registrasi tunnel gagal: ' + String((err && err.message) || err).slice(0, 140) }; }
    }
    const reasons = [];
    /* Port endpoint WARP yang resmi dikenal; coba berurutan kalau
     * handshake port pertama diblokir jaringan user. */
    for (const endpointPort of [2408, 500, 4500]) {
      stopTunnel();
      const socksPort = 25344;
      const conf = '[Interface]\nPrivateKey = ' + store.privateKey + '\nAddress = ' + store.addressV4 + '/32\n'
        + (store.addressV6 ? 'Address = ' + store.addressV6 + '/128\n' : '')
        + 'DNS = 1.1.1.1\nMTU = 1280\n[Peer]\nPublicKey = ' + store.peerPublicKey
        + '\nEndpoint = ' + store.endpointHost + ':' + endpointPort
        + '\nAllowedIPs = 0.0.0.0/0, ::/0\nPersistentKeepalive = 25\n[Socks5]\nBindAddress = 127.0.0.1:' + socksPort + '\n';
      const confPath = path.join(app.getPath('userData'), 'tunnel-warp.conf');
      try { fs.writeFileSync(confPath, conf); } catch (err) { return { ok: false, error: 'config tunnel gagal ditulis: ' + err.message }; }
      try {
        tunnelProc = spawn(bin, ['-c', confPath], { windowsHide: true, stdio: 'ignore' });
      } catch (err) { return { ok: false, error: 'tunnel gagal dijalankan: ' + err.message }; }
      tunnelProc.on('exit', () => { if (tunnelState.port === socksPort) { tunnelProc = null; tunnelState.running = false; } });
      const listening = await waitSocksPort(socksPort, 8000);
      if (!listening) { reasons.push('port ' + endpointPort + ': tunnel tidak mulai'); continue; }
      try {
        const egress = await verifyTunnelEgress(socksPort);
        tunnelState = { running: true, port: socksPort, ...egress, checkedAt: Date.now(), error: '' };
        return { ok: true, host: '127.0.0.1', port: socksPort, ...egress, shared: true };
      } catch (err) {
        reasons.push('port ' + endpointPort + ': ' + String((err && err.message) || err).slice(0, 100));
      }
    }
    stopTunnel();
    tunnelState.error = reasons.join('; ');
    return { ok: false, error: 'tunnel belum terhubung (' + reasons.join('; ') + '). Jaringan mungkin memblokir UDP WireGuard.' };
  })();
  try { return await tunnelEnsurePromise; } finally { tunnelEnsurePromise = null; }
}

/* ---------------- VPN sistem (v1.1.22) ----------------
 * AkunHub TIDAK PUNYA server VPN sendiri — tidak ada tombol yang
 * berpura-pura menyalakan VPN. Mode "VPN Sistem" berarti akun itu
 * koneksi langsung (tanpa proxy), supaya aplikasi VPN di
 * Windows (mis. Proton VPN / Windscribe) yang menjalankannya.
 * openExternal hanya mengizinkan situs resmi VPN itu
 * (Proton/Windscribe/Urban VPN). Urban VPN tidak bisa dibundel
 * (tidak ada API/config publik) — jalur bersihnya aplikasi resmi
 * user + mode VPN Sistem, dijelaskan jujur di UI. */
const VPN_PROVIDER_URLS = [
  'https://protonvpn.com/free-vpn',
  'https://windscribe.com/',
  'https://www.urban-vpn.com/',
  'https://privadovpn.com/freevpn/',
  'https://hide.me/',
  'https://www.tunnelbear.com/',
  'https://www.hotspotshield.com/free-vpn/',
];

/* v1.1.28: dokumentasi resmi CLI (Providers > CLI Tools). Hanya
 * origin-origin ini yang boleh dibuka dari halaman itu — sama
 * seperti VPN di atas, URL lain ditolak. */
const DOC_URLS = [
  'https://code.claude.com/docs/en/overview',
  'https://developers.openai.com/codex/',
  'https://geminicli.com/docs/',
  'https://github.com/QwenLM/qwen-code',
  'https://kilocode.ai/docs',
  'https://docs.cline.bot/',
  'https://opencode.ai/docs/',
];

/* v1.1.28: tes keterjangkauan provider (Providers > Test All,
 * Endpoint > Tes). GET HTTPS ke URL resmi dengan timeout — yang
 * diukur hanya "server merespons atau tidak", bukan status API.
 * Status HTTP apa pun (200/401/403/404) = terjangkau; hanya
 * error jaringan / timeout yang = tidak merespons. */
async function pingUrl(url, timeoutMs) {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), timeoutMs || 8000);
  const started = Date.now();
  try {
    const res = await net.fetch(url, { method: 'GET', redirect: 'follow', signal: ctrl.signal, headers: { 'User-Agent': 'AkunHub/1.5.60' } });
    return { ok: true, status: res.status, ms: Date.now() - started };
  } catch (err) {
    return { ok: false, status: 0, ms: Date.now() - started, error: err && err.name === 'AbortError' ? 'timeout' : String((err && err.message) || err).slice(0, 120) };
  } finally { clearTimeout(timer); }
}

/* v1.1.28: tes endpoint kompatibel (Add Anthropic/OpenAI Compatible).
 * GET {baseUrl}/models dengan key user — sukses HANYA kalau 200 +
 * JSON valid. Key tidak pernah dicatat di log dan tidak dikembalikan
 * di hasil. */
async function testCompatible(kind, baseUrl, apiKey) {
  const base = String(baseUrl || '').replace(/\/+$/, '');
  if (!/^https:\/\//i.test(base)) throw new Error('Base URL harus diawali https://');
  if (!apiKey || String(apiKey).length < 8) throw new Error('API Key belum diisi.');
  const headers = kind === 'anthropic'
    ? { 'x-api-key': String(apiKey), 'anthropic-version': '2023-06-01' }
    : { Authorization: 'Bearer ' + String(apiKey) };
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 12000);
  try {
    const res = await net.fetch(base + '/models', { method: 'GET', headers, signal: ctrl.signal });
    let count = null; let validJson = false;
    try {
      const j = await res.json();
      validJson = !!(j && typeof j === 'object');
      if (j && Array.isArray(j.data)) count = j.data.length;
    } catch (e) { /* bukan JSON */ }
    return { ok: res.status === 200 && validJson, status: res.status, count };
  } catch (err) {
    return { ok: false, status: 0, error: err && err.name === 'AbortError' ? 'timeout' : String((err && err.message) || err).slice(0, 120) };
  } finally { clearTimeout(timer); }
}

/* v1.5.41 (user: proxy/VPN HANYA untuk AI dan AI agent):
 * pertahanan lapis kedua di main untuk layanan bawaan non-AI
 * (media sosial + email/marketplace/lainnya) — proxy apa pun
 * yang dikirim renderer untuk layanan ini dibuang, sesinya
 * selalu direct. Layanan custom dikategorikan renderer
 * (proxyAllowedForAccount) sebelum proxy dikirim ke sini. */
const NON_AI_BUILTIN_SERVICE_IDS = new Set(['youtube', 'instagram', 'threads', 'facebook', 'tiktok', 'gmail', 'outlook', 'proton', 'shopee', 'chrome']);
function proxyForService(serviceId, proxy) {
  return NON_AI_BUILTIN_SERVICE_IDS.has(String(serviceId || '')) ? null : (proxy || null);
}
const appliedProxyRules = new Map();
async function applyProxy(partition, proxy) {
  if (proxy && proxy.host && proxy.port && proxy.username) {
    proxyAuthByHostPort.set(String(proxy.host).trim() + ':' + Number(proxy.port), { username: String(proxy.username), password: String(proxy.password || '') });
  }
  const rules = buildProxyRules(proxy);
  /* v1.1.49: proxy sama untuk partition yang sama tidak diterapkan
   * ulang — setProxy di jalur buka/pindah akun jadi nyaris tanpa beban. */
  const cacheKey = rules || 'direct';
  if (appliedProxyRules.get(partition) === cacheKey) return { ok: true, rules: cacheKey, cached: true };
  const ses = session.fromPartition(partition);
  try {
    if (rules) await ses.setProxy({ proxyRules: rules });
    else await ses.setProxy({ mode: 'direct' });
    appliedProxyRules.set(partition, cacheKey);
    return { ok: true, rules: rules || 'direct' };
  } catch (err) {
    console.error('[proxy] gagal menerapkan proxy untuk', partition, err.message);
    return { ok: false, error: err.message };
  }
}

/* ------------------------------------------------------------------ */
/*  Penyimpanan lokal (hanya metadata akun, tanpa kredensial)          */
/* ------------------------------------------------------------------ */

const FORBIDDEN_KEYS = ['password', 'pass', 'token', 'secret', 'cookie', 'credential', 'apiKey', 'apikey'];

function storePath() {
  return path.join(app.getPath('userData'), 'accounts.json');
}

function loadStore() {
  try {
    const raw = fs.readFileSync(storePath(), 'utf8');
    let data = JSON.parse(raw);
    /* Format baru v1.1.10: { encrypted: true, data: "<base64>" } —
     * didekripsi pakai safeStorage OS (DPAPI di Windows). Format lama
     * (JSON biasa) tetap dibaca supaya instalasi lama tidak rusak. */
    if (data && data.encrypted && typeof data.data === 'string') {
      try {
        if (safeStorage.isEncryptionAvailable()) {
          const plain = safeStorage.decryptString(Buffer.from(data.data, 'base64'));
          data = JSON.parse(plain);
        } else {
          console.warn('[store] accounts.json terenkripsi tapi safeStorage tidak tersedia di OS ini.');
          return { version: 1, accounts: [] };
        }
      } catch (err) {
        console.error('[store] gagal mendekripsi accounts.json:', err.message);
        return { version: 1, accounts: [] };
      }
    }
    if (data && typeof data === 'object' && Array.isArray(data.accounts)) return data;
  } catch (err) {
    if (err.code !== 'ENOENT') console.error('[store] gagal membaca accounts.json:', err.message);
  }
  return { version: 1, accounts: [] };
}

function saveStore(data) {
  /* v1.1.49: baca store lama SEKALI saja. Dulu tiap bagian memanggil
   * loadStore() sendiri (14x baca + dekripsi DPAPI + parse per simpan)
   * dan persist() ada di jalur buka akun — terasa lemot. */
  let prevStore = null;
  try { prevStore = loadStore(); } catch (err) { prevStore = null; }
  // Pertahanan berlapis: buang field kredensial apa pun sebelum disimpan.
  const clean = {
    version: 1,
    /* v1.1.69: kartu KOSONG tanpa label email asli tidak pernah
     * disimpan lagi (backstop migrasi renderer). Kartu berlabel
     * email unik selalu dipertahankan; partisi tidak disentuh. */
    accounts: (data.accounts || []).filter((a) => {
      if (!a || typeof a !== 'object') return false;
      const email = String(a.email || '').trim();
      if (email !== '' && !/^kosong$/i.test(email)) return true;
      const marker = /(^|[^A-Za-z])KOSONG([^A-Za-z]|$)/i;
      return !(marker.test(String(a.name || '')) || marker.test(email));
    }).map((a) => {
      const out = {};
      for (const [k, v] of Object.entries(a)) {
        if (FORBIDDEN_KEYS.includes(k.toLowerCase())) continue;
        out[k] = v;
      }
      return out;
    }),
  };
  /* v1.1.10: pertahankan pengaturan (zoom dashboard) yang sudah tersimpan,
   * atau pakai yang baru dikirim renderer — selalu dikunci 50-150%. */
  let settings = {};
  try { const prev = prevStore; if (prev && typeof prev.settings === 'object') settings = { ...prev.settings }; } catch (err) { /* abaikan */ }
  if (data.settings && typeof data.settings === 'object') settings = { ...settings, ...data.settings };
  const z = Number(settings.zoom);
  settings.zoom = Number.isFinite(z) ? Math.min(150, Math.max(50, Math.round(z / 10) * 10)) : 100;
  clean.settings = settings;
  /* v1.1.17: pertahankan layanan tambahan user (Tambah Layanan).
   * Hanya field aman yang disimpan: id, name, url, tab, slug, logoUrl.
   * URL harus https — selain itu dibuang, supaya tidak ada skema
   * berbahaya yang tersimpan dan dibuka nanti. */
  let customServices = [];
  try { const prev = prevStore; if (prev && Array.isArray(prev.customServices)) customServices = prev.customServices; } catch (err) { /* abaikan */ }
  if (Array.isArray(data.customServices)) customServices = data.customServices;
  clean.customServices = customServices
    .filter((s) => s && typeof s === 'object' && typeof s.id === 'string' && typeof s.name === 'string' && s.name.trim())
    .map((s) => ({
      id: String(s.id).slice(0, 60),
      name: String(s.name).trim().slice(0, 60),
      url: /^https:\/\//i.test(String(s.url || '')) ? String(s.url).trim() : '',
      tab: ['ai', 'sosial', 'akun'].includes(s.tab) ? s.tab : 'akun',
      /* v1.1.26: slug null dipertahankan (bukan jadi '') — itu penanda
       * preset yang SUDAH diverifikasi tanpa logo Simple Icons, supaya
       * setelah reload pun tetap ubin huruf, bukan tebakan CDN 404. */
      slug: s.slug === null ? null : String(s.slug || '').replace(/[^a-z0-9-]/g, '').slice(0, 60),
      /* v1.1.28: logo = nama file aset lokal (assets/providers/) —
       * hanya pola nama file aman yang disimpan. */
      logo: /^[a-z0-9._-]+\.(svg|png)$/i.test(String(s.logo || '')) ? String(s.logo).slice(0, 60) : '',
      logoUrl: /^https:\/\//i.test(String(s.logoUrl || '')) ? String(s.logoUrl).trim() : '',
      custom: true,
    }))
    .filter((s) => s.url);
  /* v1.1.28: combo layanan (Providers > Combos) — hanya id, nama,
   * dan daftar id layanan. */
  let combos = [];
  try { const prev = prevStore; if (prev && Array.isArray(prev.combos)) combos = prev.combos; } catch (err) { /* abaikan */ }
  if (Array.isArray(data.combos)) combos = data.combos;
  clean.combos = combos
    .filter((c) => c && typeof c === 'object' && typeof c.name === 'string' && c.name.trim())
    .map((c) => ({
      id: String(c.id || '').replace(/[^a-z0-9-]/g, '').slice(0, 60) || ('combo-' + Date.now()),
      name: String(c.name).trim().slice(0, 60),
      serviceIds: Array.isArray(c.serviceIds) ? c.serviceIds.filter((x) => typeof x === 'string').map((x) => String(x).slice(0, 60)) : [],
    }))
    .filter((c) => c.serviceIds.length > 0);
  /* v1.1.28: konfigurasi endpoint kompatibel (Providers > Add
   * Anthropic/OpenAI Compatible). API Key disimpan di store ini,
   * yang dienkripsi safeStorage OS (DPAPI Windows) bila tersedia —
   * pola yang sama seperti accounts.json. Key HANYA dikirim ke
   * base URL yang user isi sendiri, saat menekan Tes. */
  let compatConfigs = [];
  try { const prev = prevStore; if (prev && Array.isArray(prev.compatConfigs)) compatConfigs = prev.compatConfigs; } catch (err) { /* abaikan */ }
  if (Array.isArray(data.compatConfigs)) compatConfigs = data.compatConfigs;
  clean.compatConfigs = compatConfigs
    .filter((c) => c && typeof c === 'object' && typeof c.name === 'string' && c.name.trim() && /^https:\/\//i.test(String(c.baseUrl || '')))
    .map((c) => ({
      id: String(c.id || '').replace(/[^a-z0-9-]/g, '').slice(0, 60) || ('compat-' + Date.now()),
      name: String(c.name).trim().slice(0, 60),
      baseUrl: String(c.baseUrl).trim().slice(0, 200),
      apiKey: String(c.apiKey || '').slice(0, 300),
      kind: c.kind === 'anthropic' ? 'anthropic' : 'openai',
      status: ['connected', 'failed', 'untested'].includes(c.status) ? c.status : 'untested',
      lastTested: typeof c.lastTested === 'string' ? c.lastTested.slice(0, 40) : null,
    }));
  /* v1.1.39: sesi Group Room (instruksi + hasil asli per peserta).
   * Dibatasi 20 sesi terakhir; teks dipotong supaya store tidak bengkak.
   * Token bridge TIDAK pernah masuk store ini. */
  let groupSessions = [];
  try { const prev = prevStore; if (prev && Array.isArray(prev.groupSessions)) groupSessions = prev.groupSessions; } catch (err) { /* abaikan */ }
  if (Array.isArray(data.groupSessions)) groupSessions = data.groupSessions;
  clean.groupSessions = groupSessions.slice(-20).map((g) => ({
    id: String((g && g.id) || '').slice(0, 80),
    text: String((g && g.text) || '').slice(0, 20000),
    mode: String((g && g.mode) || '').slice(0, 30),
    source: String((g && g.source) || 'user').slice(0, 30),
    time: String((g && g.time) || '').slice(0, 40),
    status: String((g && g.status) || '').slice(0, 30),
    results: (g && Array.isArray(g.results) ? g.results : []).slice(0, 120).map((r) => ({
      participantId: String((r && r.participantId) || '').slice(0, 120),
      name: String((r && r.name) || '').slice(0, 80),
      status: String((r && r.status) || '').slice(0, 30),
      result: String((r && r.result) || '').slice(0, 30000),
      error: String((r && r.error) || '').slice(0, 500),
      time: String((r && r.time) || '').slice(0, 40),
    })),
  })).filter((g) => g.id && g.text);
  /* v1.1.41: Video & Media — proyek Studio, pekerjaan Render
   * Tracker, catatan Media Vault. Hanya field aman, dibatasi
   * jumlahnya supaya store tidak bengkak. Status render hanya dari
   * daftar jujur RENDER_STATUSES. */
  const str = (v, n) => String(v == null ? '' : v).slice(0, n);
  let studioProjects = [];
  try { const prev = prevStore; if (prev && Array.isArray(prev.studioProjects)) studioProjects = prev.studioProjects; } catch (err) { /* abaikan */ }
  if (Array.isArray(data.studioProjects)) studioProjects = data.studioProjects;
  clean.studioProjects = studioProjects.slice(-200).map((p) => ({
    id: str(p && p.id, 80),
    title: str(p && p.title, 200),
    prompt: str(p && p.prompt, 20000),
    serviceName: str(p && p.serviceName, 80),
    accountId: str(p && p.accountId, 80),
    scenes: (p && Array.isArray(p.scenes) ? p.scenes : []).slice(0, 200).map((sc) => ({
      id: str(sc && sc.id, 80), text: str(sc && sc.text, 5000), jobId: str(sc && sc.jobId, 80),
    })).filter((sc) => sc.id && sc.text),
    createdAt: str(p && p.createdAt, 40),
    updatedAt: str(p && p.updatedAt, 40),
  })).filter((p) => p.id && p.title);
  let renderJobs = [];
  try { const prev = prevStore; if (prev && Array.isArray(prev.renderJobs)) renderJobs = prev.renderJobs; } catch (err) { /* abaikan */ }
  if (Array.isArray(data.renderJobs)) renderJobs = data.renderJobs;
  clean.renderJobs = renderJobs.slice(-500).map((j) => ({
    id: str(j && j.id, 80),
    serviceName: str(j && j.serviceName, 80),
    serviceId: str(j && j.serviceId, 80),
    accountId: str(j && j.accountId, 80),
    accountName: str(j && j.accountName, 120),
    prompt: str(j && j.prompt, 20000),
    ratio: str(j && j.ratio, 20),
    duration: str(j && j.duration, 20),
    style: str(j && j.style, 200),
    projectId: str(j && j.projectId, 80),
    sceneId: str(j && j.sceneId, 80),
    status: mediaHelpers.RENDER_STATUSES.includes(j && j.status) ? j.status : 'manual',
    note: str(j && j.note, 1000),
    baselineMedia: Number.isFinite(Number(j && j.baselineMedia)) ? Math.max(0, Math.round(Number(j.baselineMedia))) : 0,
    vaultId: str(j && j.vaultId, 80),
    createdAt: str(j && j.createdAt, 40),
    updatedAt: str(j && j.updatedAt, 40),
  })).filter((j) => j.id && j.serviceName);
  let mediaVault = [];
  try { const prev = prevStore; if (prev && Array.isArray(prev.mediaVault)) mediaVault = prev.mediaVault; } catch (err) { /* abaikan */ }
  if (Array.isArray(data.mediaVault)) mediaVault = data.mediaVault;
  clean.mediaVault = mediaVault.slice(-2000).map((v) => ({
    id: str(v && v.id, 80),
    name: str(v && v.name, 300),
    path: str(v && v.path, 1000),
    size: Number.isFinite(Number(v && v.size)) ? Math.max(0, Math.round(Number(v.size))) : 0,
    serviceName: str(v && v.serviceName, 80),
    accountName: str(v && v.accountName, 120),
    source: ['unduhan', 'manual', 'render'].includes(v && v.source) ? v.source : 'manual',
    jobId: str(v && v.jobId, 80),
    addedAt: str(v && v.addedAt, 40),
  })).filter((v) => v.id && v.path);
  /* v1.1.43: AI & Kerja — Prompt Library, Catatan, Tugas. Data
   * lokal user sendiri; hanya field aman, dibatasi jumlahnya. */
  let promptLibrary = [];
  try { const prev = prevStore; if (prev && Array.isArray(prev.promptLibrary)) promptLibrary = prev.promptLibrary; } catch (err) { /* abaikan */ }
  if (Array.isArray(data.promptLibrary)) promptLibrary = data.promptLibrary;
  clean.promptLibrary = promptLibrary.slice(-1000).map((p) => ({
    id: str(p && p.id, 80),
    title: str(p && p.title, 300),
    tag: str(p && p.tag, 80),
    body: str(p && p.body, 50000),
    fav: !!(p && p.fav),
    createdAt: str(p && p.createdAt, 40),
    updatedAt: str(p && p.updatedAt, 40),
  })).filter((p) => p.id && p.title && p.body);
  let catatanList = [];
  try { const prev = prevStore; if (prev && Array.isArray(prev.catatanList)) catatanList = prev.catatanList; } catch (err) { /* abaikan */ }
  if (Array.isArray(data.catatanList)) catatanList = data.catatanList;
  clean.catatanList = catatanList.slice(-1000).map((n) => ({
    id: str(n && n.id, 80),
    title: str(n && n.title, 300),
    body: str(n && n.body, 100000),
    fav: !!(n && n.fav),
    createdAt: str(n && n.createdAt, 40),
    updatedAt: str(n && n.updatedAt, 40),
  })).filter((n) => n.id && (n.title || n.body));
  let tugasList = [];
  try { const prev = prevStore; if (prev && Array.isArray(prev.tugasList)) tugasList = prev.tugasList; } catch (err) { /* abaikan */ }
  if (Array.isArray(data.tugasList)) tugasList = data.tugasList;
  clean.tugasList = tugasList.slice(-1000).map((t) => ({
    id: str(t && t.id, 80),
    title: str(t && t.title, 500),
    priority: ['tinggi', 'sedang', 'rendah'].includes(t && t.priority) ? t.priority : 'sedang',
    due: /^\d{4}-\d{2}-\d{2}$/.test(String((t && t.due) || '')) ? String(t.due) : '',
    done: !!(t && t.done),
    fav: !!(t && t.fav),
    doneAt: str(t && t.doneAt, 40),
    createdAt: str(t && t.createdAt, 40),
    updatedAt: str(t && t.updatedAt, 40),
  })).filter((t) => t.id && t.title);
  /* v1.1.44: laporan Riset Web + riwayat aktivitas (bantuan
   * render/terjemahan/riset) untuk menu Riwayat Percakapan. */
  let researchReports = [];
  try { const prev = prevStore; if (prev && Array.isArray(prev.researchReports)) researchReports = prev.researchReports; } catch (err) { /* abaikan */ }
  if (Array.isArray(data.researchReports)) researchReports = data.researchReports;
  clean.researchReports = researchReports.slice(-200).map((r) => ({
    id: str(r && r.id, 80),
    topic: str(r && r.topic, 1000),
    detail: str(r && r.detail, 5000),
    createdAt: str(r && r.createdAt, 40),
    synthesis: str(r && r.synthesis, 100000),
    synthesisBy: str(r && r.synthesisBy, 200),
    entries: (Array.isArray(r && r.entries) ? r.entries : []).slice(0, 80).map((e) => ({
      name: str(e && e.name, 200), angle: str(e && e.angle, 300),
      ok: !!(e && e.ok), text: str(e && e.text, 100000), error: str(e && e.error, 1000),
    })),
  })).filter((r) => r.id && r.topic);
  let activityHistory = [];
  try { const prev = prevStore; if (prev && Array.isArray(prev.activityHistory)) activityHistory = prev.activityHistory; } catch (err) { /* abaikan */ }
  if (Array.isArray(data.activityHistory)) activityHistory = data.activityHistory;
  clean.activityHistory = activityHistory.slice(-300).map((a) => ({
    id: str(a && a.id, 80),
    kind: ['bantuan-render', 'terjemahan', 'riset'].includes(a && a.kind) ? a.kind : 'bantuan-render',
    title: str(a && a.title, 1000),
    taskText: str(a && a.taskText, 20000),
    status: str(a && a.status, 40),
    time: str(a && a.time, 40),
    results: (Array.isArray(a && a.results) ? a.results : []).slice(0, 80).map((e) => ({
      name: str(e && e.name, 200), ok: !!(e && e.ok),
      text: str(e && e.text, 50000), error: str(e && e.error, 1000),
    })),
  })).filter((a) => a.id && a.title);
  /* v1.1.47: notifikasi kejadian nyata (render/Group Room/tugas/
   * pembaruan/proxy/unduhan). Hanya field aman, dibatasi 300. */
  let notifications = [];
  try { const prev = prevStore; if (prev && Array.isArray(prev.notifications)) notifications = prev.notifications; } catch (err) { /* abaikan */ }
  if (Array.isArray(data.notifications)) notifications = data.notifications;
  clean.notifications = notifications.slice(0, 300).map((n) => ({
    id: str(n && n.id, 80),
    kind: ['render', 'group', 'tugas', 'update', 'proxy', 'vault', 'info', 'otomasi', 'perintah', 'email'].includes(n && n.kind) ? n.kind : 'info',
    title: str(n && n.title, 300),
    body: str(n && n.body, 2000),
    page: str(n && n.page, 40),
    dedupKey: str(n && n.dedupKey, 200),
    time: str(n && n.time, 40),
    read: !!(n && n.read),
  })).filter((n) => n.id && n.title);
  /* v1.1.58: daftar otomasi n8n + hasil Menu Perintah universal.
   * Tanpa sanitizer ini keduanya hilang tiap aplikasi ditutup. */
  let automations = [];
  try { const prev = prevStore; if (prev && Array.isArray(prev.automations)) automations = prev.automations; } catch (err) { /* abaikan */ }
  if (Array.isArray(data.automations)) automations = data.automations;
  clean.automations = automations.slice(0, 100).map((a) => {
    const s = (a && a.schedule) || {};
    return {
      id: str(a && a.id, 80),
      name: str(a && a.name, 200),
      icon: str(a && a.icon, 8),
      flow: str(a && a.flow, 500),
      trigger: str(a && a.trigger, 300),
      schedule: ['daily', 'interval', 'manual'].includes(s.type)
        ? { type: s.type, time: /^\d{2}:\d{2}$/.test(String(s.time || '')) ? String(s.time) : '08:00',
            minutes: Math.min(10080, Math.max(5, Math.round(Number(s.minutes) || 60))) }
        : { type: 'manual' },
      enabled: !!(a && a.enabled),
      kind: ['email-summary', 'social-draft', 'trend-research', 'dm-draft', 'quota-report', 'custom'].includes(a && a.kind) ? a.kind : 'custom',
      command: str(a && a.command, 4000),
      lastRun: str(a && a.lastRun, 40),
      lastStatus: ['SUCCESS', 'PARTIAL', 'FAILED', 'UNKNOWN', ''].includes(a && a.lastStatus) ? a.lastStatus : '',
      lastNote: str(a && a.lastNote, 500),
      lastScheduledDate: str(a && a.lastScheduledDate, 40),
      custom: !!(a && a.custom),
    };
  }).filter((a) => a.id && a.name);
  let commandHistory = [];
  try { const prev = prevStore; if (prev && Array.isArray(prev.commandHistory)) commandHistory = prev.commandHistory; } catch (err) { /* abaikan */ }
  if (Array.isArray(data.commandHistory)) commandHistory = data.commandHistory;
  clean.commandHistory = commandHistory.slice(0, 100).map((r) => ({
    id: str(r && r.id, 80),
    time: str(r && r.time, 40),
    status: ['SUCCESS', 'PARTIAL', 'FAILED', 'UNKNOWN'].includes(r && r.status) ? r.status : 'UNKNOWN',
    title: str(r && r.title, 300),
    command: str(r && r.command, 4000),
    text: str(r && r.text, 20000),
    note: str(r && r.note, 1000),
    via: str(r && r.via, 200),
    contextKey: str(r && r.contextKey, 100),
    serviceId: str(r && r.serviceId, 80),
    accountId: str(r && r.accountId, 80),
    agentId: str(r && r.agentId, 80),
  })).filter((r) => r.id && (r.title || r.command));
  /* v1.1.61: riwayat Pengendali Pusat (perintah + langkah +
   * hasil). Tanpa sanitizer ini riwayatnya hilang tiap tutup. */
  let controllerRuns = [];
  try { const prev = prevStore; if (prev && Array.isArray(prev.controllerRuns)) controllerRuns = prev.controllerRuns; } catch (err) { /* abaikan */ }
  if (Array.isArray(data.controllerRuns)) controllerRuns = data.controllerRuns;
  clean.controllerRuns = controllerRuns.slice(0, 30).map((r) => ({
    id: str(r && r.id, 80),
    time: str(r && r.time, 40),
    command: str(r && r.command, 4000),
    status: ['SUCCESS', 'PARTIAL', 'FAILED', 'UNKNOWN'].includes(r && r.status) ? r.status : 'UNKNOWN',
    resultText: str(r && r.resultText, 30000),
    approvalAccountId: str(r && r.approvalAccountId, 80),
    steps: (Array.isArray(r && r.steps) ? r.steps : []).slice(0, 12).map((s) => ({
      kind: ['group', 'render', 'social', 'email', 'automation', 'task', 'note', 'approval'].includes(s && s.kind) ? s.kind : 'group',
      title: str(s && s.title, 300),
      desc: str(s && s.desc, 500),
      status: ['queued', 'running', 'done', 'partial', 'failed', 'stopped'].includes(s && s.status) ? s.status : 'queued',
      note: str(s && s.note, 1000),
      text: str(s && s.text, 20000),
      via: str(s && s.via, 300),
    })),
  })).filter((r) => r.id && r.command);
  /* v1.1.66: Email Terpadu — cache pesan gabungan + status per
   * akun + tanda sudah dilihat lokal + saklar cek otomatis.
   * Hanya field aman; isi pesan penuh TIDAK disimpan, hanya
   * baris daftar (pengirim/subjek/cuplikan/waktu). */
  let emailState = null;
  try { const prev = prevStore; if (prev && prev.emailState && typeof prev.emailState === 'object') emailState = prev.emailState; } catch (err) { /* abaikan */ }
  if (data.emailState && typeof data.emailState === 'object') emailState = data.emailState;
  emailState = emailState || {};
  const emailStatus = {};
  if (emailState.accountStatus && typeof emailState.accountStatus === 'object') {
    for (const [k, v] of Object.entries(emailState.accountStatus).slice(0, 200)) {
      if (!v || typeof v !== 'object') continue;
      emailStatus[String(k).slice(0, 80)] = {
        status: ['ready', 'login', 'no-inbox', 'checking', 'unknown'].includes(v.status) ? v.status : 'unknown',
        error: str(v.error, 500),
        checkedAt: str(v.checkedAt, 40),
        unread: Math.max(0, Math.min(9999, Math.round(Number(v.unread) || 0))),
        total: Math.max(0, Math.min(9999, Math.round(Number(v.total) || 0))),
      };
    }
  }
  clean.emailState = {
    messages: (Array.isArray(emailState.messages) ? emailState.messages : []).slice(0, 600).map((m) => ({
      id: str(m && m.id, 400),
      accountId: str(m && m.accountId, 80),
      serviceId: str(m && m.serviceId, 80),
      sender: str(m && m.sender, 160),
      accountEmail: str(m && m.accountEmail, 200),
      subject: str(m && m.subject, 300),
      snippet: str(m && m.snippet, 300),
      timeText: str(m && m.timeText, 80),
      timeMs: Math.max(0, Math.round(Number(m && m.timeMs) || 0)),
      unread: !!(m && m.unread),
      href: /^https:\/\//i.test(String((m && m.href) || '')) ? str(m.href, 500) : '',
      seq: Math.max(0, Math.round(Number(m && m.seq) || 0)),
    })).filter((m) => m.id && m.accountId && (m.sender || m.subject)),
    accountStatus: emailStatus,
    seen: (Array.isArray(emailState.seen) ? emailState.seen : []).slice(0, 2000).map((x) => str(x, 400)).filter(Boolean),
    autoCheck: emailState.autoCheck !== false,
    lastCheckAt: str(emailState.lastCheckAt, 40),
  };
  fs.mkdirSync(path.dirname(storePath()), { recursive: true });
  /* Enkripsi pakai safeStorage OS kalau tersedia (DPAPI Windows) —
   * file accounts.json di disk tidak lagi bisa dibaca langsung.
   * Kalau safeStorage tidak tersedia (mis. Linux tanpa keyring),
   * simpan seperti biasa supaya aplikasi tetap jalan. */
  let text = JSON.stringify(clean, null, 2);
  try {
    if (safeStorage.isEncryptionAvailable()) {
      text = JSON.stringify({ encrypted: true, data: safeStorage.encryptString(JSON.stringify(clean)).toString('base64') });
    }
  } catch (err) {
    console.warn('[store] enkripsi safeStorage gagal, simpan tanpa enkripsi:', err.message);
  }
  fs.writeFileSync(storePath(), text, 'utf8');
  return clean;
}


/* ------------------------------------------------------------------ */
/*  Sinkronisasi + Pengelola Sandi (v1.5.28: semua akun AkunHub       */
/*  disatukan berkelompok per layanan, kartu per akun gaya Chrome)    */
/*  Brankas login terenkripsi AES-256-GCM, kunci turunan kata sandi    */
/*  utama (scrypt) — modul sync-vault.js. Password tidak pernah        */
/*  dikirim ke renderer kecuali user menekan Tampilkan/Salin sesudah   */
/*  brankas dibuka, tidak pernah dicatat di log, file brankas dan      */
/*  file sinkron tidak pernah plaintext. Sesi/cookie login TIDAK       */
/*  dipindah antar perangkat; yang tersinkron daftar akun +            */
/*  pengaturan + login tersimpan terenkripsi.                          */
/* ------------------------------------------------------------------ */
const syncVault = require('./sync-vault.js');
/* v1.5.27: Urban extension per profil Chrome (beda IP per akun). */
const urbanProfiles = require('./urban-profiles.js');
const SYNC_FILE_NAME = 'akunhub-sinkronisasi.terenkripsi.json';
const SYNC_BUILTIN_SERVICES = [
  { id: 'muse', name: 'Muse AI', url: 'https://muse.ai' },
  { id: 'flow', name: 'Flow', url: 'https://labs.google/fx/tools/flow' },
  { id: 'suno', name: 'Suno', url: 'https://suno.com' },
  { id: 'elevenlabs', name: 'ElevenLabs', url: 'https://elevenlabs.io' },
  { id: 'claude', name: 'Claude', url: 'https://claude.ai' },
  { id: 'chatgpt', name: 'ChatGPT', url: 'https://chatgpt.com' },
  { id: 'gemini', name: 'Gemini', url: 'https://gemini.google.com' },
  { id: 'dola', name: 'Dola', url: 'https://www.dola.com' },
  { id: 'manus', name: 'Cue by Manus', url: 'https://manus.im' },
  { id: 'n8n', name: 'n8n', url: 'https://app.n8n.cloud' },
  { id: 'youtube', name: 'YouTube', url: 'https://www.youtube.com' },
  { id: 'instagram', name: 'Instagram', url: 'https://www.instagram.com' },
  { id: 'threads', name: 'Threads', url: 'https://www.threads.net' },
  { id: 'facebook', name: 'Facebook', url: 'https://www.facebook.com' },
  { id: 'tiktok', name: 'TikTok', url: 'https://www.tiktok.com' },
  { id: 'gmail', name: 'Gmail', url: 'https://mail.google.com/mail/u/0/#inbox' },
  { id: 'outlook', name: 'Outlook', url: 'https://outlook.live.com' },
  { id: 'proton', name: 'Proton Mail', url: 'https://mail.proton.me' },
  { id: 'shopee', name: 'Shopee', url: 'https://shopee.co.id' },
  { id: 'chrome', name: 'Chrome', url: 'https://www.google.com/chrome/' },
];
let syncKey = null;       /* Buffer kunci brankas saat terbuka, null = terkunci */
let syncSalt = null;
let syncEntries = [];     /* entri login (dengan password) hanya di memori main saat terbuka */
let syncAutoTimer = null;

function syncVaultPath() { return path.join(app.getPath('userData'), 'brankas-login.terenkripsi.json'); }
function syncConfigPath() { return path.join(app.getPath('userData'), 'sinkronisasi.json'); }
function syncConfigLoad() {
  try {
    const c = JSON.parse(fs.readFileSync(syncConfigPath(), 'utf8'));
    if (c && typeof c === 'object') return c;
  } catch (err) { /* belum ada */ }
  return { enabled: false, folder: '', autoSync: true, lastSyncAt: '', lastError: '', localUpdatedAt: '' };
}
function syncConfigSave(patch) {
  const c = { ...syncConfigLoad(), ...patch };
  fs.mkdirSync(path.dirname(syncConfigPath()), { recursive: true });
  fs.writeFileSync(syncConfigPath(), JSON.stringify(c, null, 2), 'utf8');
  return c;
}
function syncServicesAll(store) {
  const custom = (store && Array.isArray(store.customServices)) ? store.customServices : [];
  return SYNC_BUILTIN_SERVICES.concat(custom.map((s) => ({ id: s.id, name: s.name, url: s.url })));
}
function syncVaultExists() { return fs.existsSync(syncVaultPath()); }

/* v1.5.46: tanpa kata sandi utama — kunci brankas acak perangkat
 * disimpan terenkripsi safeStorage OS (DPAPI Windows), tidak pernah
 * plaintext, tidak dikirim ke renderer. Brankas lama berkunci kata
 * sandi utama: sekali dibuka, kata sandinya disimpan terenkripsi
 * perangkat yang sama supaya tidak pernah ditanya lagi. */
function syncDeviceKeyPath() { return path.join(app.getPath('userData'), 'kunci-brankas-perangkat.json'); }
function syncDeviceSecretLoad() {
  try {
    if (!safeStorage.isEncryptionAvailable()) return '';
    const d = JSON.parse(fs.readFileSync(syncDeviceKeyPath(), 'utf8'));
    if (d && d.encrypted && typeof d.data === 'string') return safeStorage.decryptString(Buffer.from(d.data, 'base64'));
  } catch (err) { /* belum ada */ }
  return '';
}
function syncDeviceSecretSave(secret) {
  if (!safeStorage.isEncryptionAvailable()) return false;
  fs.mkdirSync(path.dirname(syncDeviceKeyPath()), { recursive: true });
  fs.writeFileSync(syncDeviceKeyPath(), JSON.stringify({ encrypted: true, data: safeStorage.encryptString(String(secret)).toString('base64') }, null, 2), 'utf8');
  return true;
}

/* v1.5.46 pemulihan kata sandi utama lewat Gmail terdaftar.
 * Gmail pemulihan HANYA dipilih dari akun Gmail yang sudah ada di
 * AkunHub (tidak ketik bebas). Saat ditunjuk selagi brankas terbuka,
 * rahasia brankas dibungkus kunci pemulihan acak terenkripsi;
 * kunci pemulihan sendiri disimpan terenkripsi safeStorage.
 * Tanpa bungkusan ini brankas lama tetap tidak bisa dibuka.
 * Kode 6 digit sekali pakai, kedaluwarsa 10 menit, maks 5 coba,
 * hanya hash-nya disimpan, kode tidak pernah ditampilkan aplikasi
 * dan dikirim lewat sesi Gmail akun pemulihan itu sendiri. */
function syncRecoveryPath() { return path.join(app.getPath('userData'), 'pemulihan-brankas.json'); }
function syncRecoveryLoad() {
  try { const d = JSON.parse(fs.readFileSync(syncRecoveryPath(), 'utf8')); return d && typeof d === 'object' ? d : null; }
  catch (err) { return null; }
}
function syncRecoverySave(rec) {
  fs.mkdirSync(path.dirname(syncRecoveryPath()), { recursive: true });
  fs.writeFileSync(syncRecoveryPath(), JSON.stringify(rec, null, 2), 'utf8');
}
async function syncRecoverySendGmail(rec, code) {
  const store = loadStore();
  const accounts = Array.isArray(store.accounts) ? store.accounts : [];
  const account = accounts.find((a) => a && a.serviceId === 'gmail' && a.id === rec.accountId)
    || accounts.find((a) => a && a.serviceId === 'gmail' && String(a.email || '').toLowerCase() === String(rec.email || '').toLowerCase());
  if (!account) return { ok: false, error: 'Akun Gmail pemulihan tidak ketemu di AkunHub.' };
  const ensured = await ensureGroupTab({ serviceId: 'gmail', accountId: account.id, name: account.name || 'Gmail', url: 'https://mail.google.com/mail/u/0/#inbox?compose=new' });
  if (!ensured.ok || !ensured.tab) return { ok: false, error: ensured.error || 'Sesi Gmail pemulihan tidak bisa dibuka.' };
  const tab = ensured.tab;
  const script = `(async () => {
    const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
    const setVal = (el, v) => { el.focus(); document.execCommand('selectAll', false, null); document.execCommand('insertText', false, v); el.dispatchEvent(new Event('input', { bubbles: true })); };
    for (let i = 0; i < 40; i += 1) {
      if (/accounts\\.google\\./.test(location.href)) return { ok: false, error: 'Gmail pemulihan belum login di AkunHub.' };
      const to = document.querySelector('input[aria-label="To recipients"], textarea[aria-label="To"], input[name="to"]');
      const subj = document.querySelector('input[name="subjectbox"], input[aria-label="Subject"]');
      const body = document.querySelector('div[aria-label="Message Body"], div[g_editable="true"]');
      if (to && subj && body) {
        setVal(to, ${'__TO__'}); await sleep(300);
        to.dispatchEvent(new KeyboardEvent('keydown', { key: 'Tab', bubbles: true }));
        setVal(subj, 'Kode pemulihan AkunHub'); await sleep(200);
        body.focus(); document.execCommand('insertText', false, ${'__BODY__'});
        await sleep(400);
        const send = Array.from(document.querySelectorAll('div[role="button"], button')).find((b) => /^(send|kirim)$/i.test((b.getAttribute('aria-label') || b.textContent || '').trim()));
        if (!send) return { ok: false, error: 'Tombol Kirim Gmail tidak ketemu.' };
        send.click(); await sleep(2500);
        const still = document.querySelector('input[name="subjectbox"]');
        return still ? { ok: false, error: 'Gmail belum mengonfirmasi terkirim.' } : { ok: true };
      }
      await sleep(500);
    }
    return { ok: false, error: 'Form tulis Gmail tidak ketemu — pastikan akun Gmail pemulihan sudah login.' };
  })()`.replace('__TO__', JSON.stringify(rec.email))
    .replace('__BODY__', JSON.stringify('Kode pemulihan kata sandi utama AkunHub kamu: ' + code + '\nKode ini sekali pakai dan kedaluwarsa 10 menit. Jangan berikan ke siapa pun.'));
  try {
    return await Promise.race([
      tab.view.webContents.executeJavaScript(script, true),
      new Promise((r) => setTimeout(() => r({ ok: false, error: 'Kirim kode lewat Gmail timeout.' }), 35000)),
    ]);
  } catch (err) { return { ok: false, error: 'Kirim kode gagal: ' + String(err && err.message || err) }; }
}
let syncLegacyNeedMaster = false;
function syncEnsureUnlocked() {
  if (syncKey && syncSalt) return true;
  const secret = syncDeviceSecretLoad();
  if (syncVaultExists()) {
    if (!secret) { syncLegacyNeedMaster = true; return false; }
    try {
      const opened = syncVault.decryptPayload(JSON.parse(fs.readFileSync(syncVaultPath(), 'utf8')), secret);
      syncKey = opened.key; syncSalt = opened.salt;
      syncEntries = Array.isArray(opened.payload.entries) ? opened.payload.entries : [];
      if (syncMergeDuplicates() > 0) syncPersistVault();
      syncLegacyNeedMaster = false;
      return true;
    } catch (err) { syncLegacyNeedMaster = true; return false; }
  }
  const fresh = secret || crypto.randomBytes(32).toString('base64');
  if (!syncDeviceSecretSave(fresh)) return false;
  const fileObj = syncVault.encryptPayload({ entries: [] }, fresh);
  fs.mkdirSync(path.dirname(syncVaultPath()), { recursive: true });
  fs.writeFileSync(syncVaultPath(), JSON.stringify(fileObj, null, 2), 'utf8');
  const opened = syncVault.decryptPayload(fileObj, fresh);
  syncKey = opened.key; syncSalt = opened.salt; syncEntries = [];
  syncLegacyNeedMaster = false;
  return true;
}
/* v1.5.48: lupa kata sandi utama brankas lama — mulai brankas baru.
 * Hanya boleh jalan bila brankas lama ADA dan belum terbuka
 * (legacyNeedMaster). Brankas lama TIDAK dihapus: file-nya
 * di-rename apa adanya (tetap terenkripsi) ke nama arsip bertanggal
 * unik di folder userData yang sama, tidak pernah menimpa arsip
 * lama. Catatan pemulihan Gmail lama (bungkusannya hanya membuka
 * brankas lama) ikut diarsipkan dengan cara yang sama supaya tidak
 * menyesatkan; sesudah brankas baru jadi, Gmail pemulihan bisa
 * ditunjuk lagi di Setelan. Urutan aman: kunci perangkat baru
 * disiapkan + diverifikasi bolak-balik safeStorage dan isi brankas
 * baru diverifikasi dekripsi DI MEMORI dulu, baru file lama
 * di-rename. safeStorage tidak tersedia = gagal jujur dan brankas
 * lama tidak disentuh sama sekali. Gagal di tengah sesudah rename =
 * nama file lama dikembalikan persis seperti semula. */
function syncArchivePathFor(baseName) {
  const dir = app.getPath('userData');
  const stamp = new Date().toISOString().replace(/[:.]/g, '-');
  let candidate = path.join(dir, baseName + '-' + stamp + '.terenkripsi.json');
  for (let n = 2; fs.existsSync(candidate); n += 1) {
    candidate = path.join(dir, baseName + '-' + stamp + '-' + n + '.terenkripsi.json');
  }
  return candidate;
}
function syncStartFreshVault() {
  syncEnsureUnlocked();
  if (syncKey && syncSalt) return { ok: false, error: 'Brankas sudah terbuka — tidak perlu mulai brankas baru.' };
  if (!syncVaultExists() || !syncLegacyNeedMaster) {
    return { ok: false, error: 'Tidak ada brankas lama terkunci — mulai brankas baru hanya untuk brankas lama yang lupa kata sandi utamanya.' };
  }
  if (!safeStorage.isEncryptionAvailable()) {
    return { ok: false, error: 'Enkripsi perangkat (safeStorage) tidak tersedia — brankas lama tidak disentuh dan brankas baru tidak dibuat plaintext.' };
  }
  /* Siapkan + verifikasi kunci perangkat dan brankas baru dulu,
   * sebelum file lama disentuh apa pun. */
  const fresh = crypto.randomBytes(32).toString('base64');
  let deviceKeyJson;
  let fileObj;
  try {
    const encrypted = safeStorage.encryptString(String(fresh));
    if (safeStorage.decryptString(encrypted) !== fresh) throw new Error('verifikasi kunci perangkat gagal');
    deviceKeyJson = JSON.stringify({ encrypted: true, data: encrypted.toString('base64') }, null, 2);
    fileObj = syncVault.encryptPayload({ entries: [] }, fresh);
    const check = syncVault.decryptPayload(fileObj, fresh);
    if (!Array.isArray(check.payload.entries) || check.payload.entries.length !== 0) {
      throw new Error('verifikasi brankas baru gagal');
    }
  } catch (err) {
    return { ok: false, error: 'Brankas baru gagal disiapkan (' + String(err && err.message || err) + ') — brankas lama tidak disentuh.' };
  }
  const vaultPath = syncVaultPath();
  const archivePath = syncArchivePathFor('brankas-lama-arsip');
  const recoveryPath = syncRecoveryPath();
  const recoveryArchivePath = fs.existsSync(recoveryPath)
    ? syncArchivePathFor('pemulihan-brankas-lama-arsip') : '';
  const deviceKeyPath = syncDeviceKeyPath();
  let priorDeviceKey = null;
  try {
    priorDeviceKey = fs.existsSync(deviceKeyPath) ? fs.readFileSync(deviceKeyPath) : null;
  } catch (err) {
    return { ok: false, error: 'Kunci perangkat lama tidak bisa dibaca (' + String(err && err.message || err) + ') — brankas lama tidak disentuh.' };
  }
  let vaultArchived = false;
  let recoveryArchived = false;
  try {
    fs.renameSync(vaultPath, archivePath); /* arsip: rename, bukan hapus */
    vaultArchived = true;
    if (recoveryArchivePath) {
      fs.renameSync(recoveryPath, recoveryArchivePath);
      recoveryArchived = true;
    }
    fs.mkdirSync(path.dirname(deviceKeyPath), { recursive: true });
    fs.writeFileSync(deviceKeyPath, deviceKeyJson, 'utf8');
    fs.writeFileSync(vaultPath, JSON.stringify(fileObj, null, 2), 'utf8');
    /* Bukti akhir dari disk: brankas baru benar-benar terbuka
     * dengan kunci perangkat yang baru disimpan. */
    const secret = syncDeviceSecretLoad();
    const opened = syncVault.decryptPayload(JSON.parse(fs.readFileSync(vaultPath, 'utf8')), secret);
    syncKey = opened.key; syncSalt = opened.salt; syncEntries = [];
    syncLegacyNeedMaster = false;
  } catch (err) {
    /* Kembalikan persis seperti semula: brankas baru yang mungkin
     * sudah tertulis diarsipkan (rename, tidak dihapus), lalu nama
     * file lama dipulihkan. */
    try {
      if (vaultArchived && fs.existsSync(vaultPath)) {
        fs.renameSync(vaultPath, syncArchivePathFor('brankas-baru-gagal-arsip'));
      }
    } catch (e) { /* lanjut pulihkan */ }
    try { if (vaultArchived && fs.existsSync(archivePath)) fs.renameSync(archivePath, vaultPath); } catch (e) { /* alasan asli di bawah */ }
    try { if (recoveryArchived && fs.existsSync(recoveryArchivePath)) fs.renameSync(recoveryArchivePath, recoveryPath); } catch (e) { /* lanjut pulihkan */ }
    try {
      if (priorDeviceKey) fs.writeFileSync(deviceKeyPath, priorDeviceKey);
      else if (fs.existsSync(deviceKeyPath)) {
        fs.renameSync(deviceKeyPath, syncArchivePathFor('kunci-perangkat-gagal-arsip'));
      }
    } catch (e) { /* lanjut */ }
    syncKey = null; syncSalt = null; syncEntries = [];
    syncLegacyNeedMaster = syncVaultExists();
    return { ok: false, error: 'Mulai brankas baru gagal (' + String(err && err.message || err) + ') — brankas lama dikembalikan seperti semula, tidak ada yang hilang.' };
  }
  return {
    ok: true,
    archivedFile: path.basename(archivePath),
    status: syncStatus(),
  };
}
function syncPersistVault() {
  if (!syncKey || !syncSalt) throw new Error('Brankas lama perlu dibuka sekali dengan kata sandi utama, sesudah itu tidak ditanya lagi.');
  const fileObj = syncVault.encryptPayloadWithKey({ entries: syncEntries }, syncKey, syncSalt);
  fs.mkdirSync(path.dirname(syncVaultPath()), { recursive: true });
  fs.writeFileSync(syncVaultPath(), JSON.stringify(fileObj, null, 2), 'utf8');
}
function syncMarkLocalChanged() {
  syncConfigSave({ localUpdatedAt: new Date().toISOString() });
  syncScheduleAuto();
}
function syncScheduleAuto() {
  const c = syncConfigLoad();
  if (!c.enabled || !c.autoSync || !c.folder) return;
  if (syncAutoTimer) clearTimeout(syncAutoTimer);
  syncAutoTimer = setTimeout(() => {
    syncAutoTimer = null;
    syncNow().catch(() => { /* alasan asli tersimpan di status */ });
  }, 1200);
}
function syncPayloadNow() {
  const store = loadStore();
  return { kind: 'akunhub-sinkronisasi', store, entries: syncEntries };
}
async function syncNow() {
  const c = syncConfigLoad();
  if (!c.enabled) return { ok: false, error: 'Sinkronisasi belum aktif.' };
  if (!c.folder) { syncConfigSave({ lastError: 'Folder sinkron belum dipilih.' }); return { ok: false, error: 'Folder sinkron belum dipilih.' }; }
  syncEnsureUnlocked();
  if (!syncKey || !syncSalt) {
    syncConfigSave({ lastError: 'Brankas lama perlu dibuka sekali — buka dulu dengan kata sandi utama, lalu sinkron jalan lagi.' });
    return { ok: false, error: 'Brankas lama perlu dibuka sekali dengan kata sandi utama.' };
  }
  const target = path.join(c.folder, SYNC_FILE_NAME);
  try {
    /* Konflik: versi di folder lebih baru dari perubahan lokal
     * terakhir dan belum pernah kita sinkronkan — versi terbaru
     * menang, jangan timpa; user diminta Pulihkan. */
    if (fs.existsSync(target)) {
      const existing = JSON.parse(fs.readFileSync(target, 'utf8'));
      const existingAt = String(existing.updatedAt || '');
      if (existingAt && existingAt > String(c.localUpdatedAt || '') && existingAt > String(c.lastSyncAt || '')) {
        const msg = 'Ada versi lebih baru di folder sinkron (' + existingAt + ') — klik Pulihkan supaya tidak tertimpa.';
        syncConfigSave({ lastError: msg });
        return { ok: false, conflict: true, error: msg };
      }
    }
    const now = new Date().toISOString();
    const fileObj = syncVault.encryptPayloadWithKey(syncPayloadNow(), syncKey, syncSalt, now);
    fs.mkdirSync(c.folder, { recursive: true });
    const tmp = target + '.tmp';
    fs.writeFileSync(tmp, JSON.stringify(fileObj, null, 2), 'utf8');
    fs.renameSync(tmp, target);
    syncConfigSave({ lastSyncAt: now, lastError: '', localUpdatedAt: now });
    return { ok: true, lastSyncAt: now, file: target };
  } catch (err) {
    syncConfigSave({ lastError: String(err && err.message || err) });
    return { ok: false, error: String(err && err.message || err) };
  }
}
function syncStatus() {
  syncEnsureUnlocked();
  const c = syncConfigLoad();
  const store = loadStore();
  const services = syncServicesAll(store);
  const accounts = Array.isArray(store.accounts) ? store.accounts : [];
  const unlocked = !!(syncKey && syncSalt);
  const entries = unlocked ? syncEntries.map(syncVault.publicEntry) : [];
  /* v1.5.28: SEMUA akun AkunHub disatukan ke Pengelola Sandi,
   * berkelompok per layanan/situs — mis. semua akun Facebook di
   * kelompok Facebook, semua Gmail di accounts.google.com. Yang
   * belum ada login tersimpan tetap tampil Belum disimpan, entri
   * brankas tanpa akun AkunHub tetap masuk kelompok situsnya.
   * Tidak ada akun tertinggal di luar kelompoknya. */
  const cards = unlocked ? syncVault.unifiedCards(accounts, syncEntries, services) : [];
  const accountRows = accounts.map((a) => {
    const svc = services.find((s) => s.id === a.serviceId);
    const card = cards.find((c) => c.accountId === a.id);
    return {
      accountId: a.id, serviceId: a.serviceId,
      serviceName: svc ? svc.name : a.serviceId,
      name: a.name || '', email: a.email || '',
      entryId: card ? card.entryId : '',
      saved: unlocked ? !!(card && card.saved) : null,
    };
  });
  return {
    ok: true,
    vaultExists: syncVaultExists(),
    unlocked,
    legacyNeedMaster: syncLegacyNeedMaster,
    recoveryEmail: (syncRecoveryLoad() || {}).email || '',
    recoveryReady: !!(syncRecoveryLoad() && syncRecoveryLoad().wrapped),
    enabled: !!c.enabled,
    folder: c.folder || '',
    autoSync: c.autoSync !== false,
    lastSyncAt: c.lastSyncAt || '',
    lastError: c.lastError || '',
    entries,
    cards,
    /* v1.5.51 Mode Gali: identitas unik hasil galian entri brankas
     * (Gmail/email/username + situs pemakai + status sandi + tanda
     * BARU + jumlah password berulang). Password plaintext tidak
     * pernah ikut — penghitungan berulang di sync-vault sisi main. */
    galiIdentities: unlocked ? syncVault.galiIdentities(syncEntries, accounts) : [],
    pendingAccountIds: Array.from(syncPendingLogins.keys()),
    accounts: accountRows,
    services,
  };
}
/* v1.5.28: sesudah simpan/impor/tawaran, duplikat nama vs Gmail
 * lengkap di kelompok yang sama digabung jadi satu kartu. */
function syncMergeDuplicates() {
  const r = syncVault.mergeDuplicateEntries(syncEntries);
  syncEntries = r.entries;
  return r.merged;
}
function syncRequireUnlocked() {
  syncEnsureUnlocked();
  if (!syncKey || !syncSalt) throw new Error('Brankas lama perlu dibuka sekali dengan kata sandi utama, sesudah itu tidak ditanya lagi.');
}
function syncCleanEntry(input, existing) {
  const store = loadStore();
  const services = syncServicesAll(store);
  const url = String(input.url || (existing && existing.url) || '').trim();
  const username = String(input.username != null ? input.username : (existing && existing.username) || '').trim();
  const gmail = String(input.gmail != null ? input.gmail : (existing && existing.gmail) || '').trim()
    || (/@gmail\.com$/i.test(username) ? username : '');
  const entry = {
    id: (existing && existing.id) || ('login-' + crypto.randomBytes(8).toString('hex')),
    accountId: String(input.accountId != null ? input.accountId : (existing && existing.accountId) || ''),
    serviceId: String(input.serviceId != null ? input.serviceId : (existing && existing.serviceId) || ''),
    site: String(input.site != null ? input.site : (existing && existing.site) || '').trim(),
    url,
    username: syncVault.displayUsernameOf({ username, gmail }),
    gmail,
    note: String(input.note != null ? input.note : (existing && existing.note) || '').trim(),
    password: input.password ? String(input.password) : (existing ? existing.password : ''),
    updatedAt: new Date().toISOString(),
  };
  if (!entry.serviceId && url) entry.serviceId = syncVault.serviceIdForUrl(url, services);
  if (!entry.accountId) {
    const m = syncVault.matchAccount(entry, store.accounts || [], services);
    entry.accountId = m.accountId;
    if (!entry.serviceId) entry.serviceId = m.serviceId;
  }
  if (!entry.site) {
    const svc = services.find((s) => s.id === entry.serviceId);
    entry.site = svc ? svc.name : (syncVault.hostOf(url) || 'Situs');
  }
  return entry;
}


/* v1.5.27 tawaran simpan sesudah login: kandidat login yang baru
 * dipakai hanya hidup di memori main (maks 2 menit), tidak disimpan
 * sebelum user menekan Simpan, password tidak dikirim ke renderer.
 * Tawaran hanya muncul kalau form login benar-benar hilang dari
 * halaman; kalau tidak yakin, tidak ada klaim berhasil dan tidak
 * ada tawaran — simpan manual lewat tombol kunci tetap bisa. */
const syncPendingLogins = new Map(); /* accountId -> kandidat */
const syncPendingUsernames = new Map(); /* accountId -> {username, at} langkah email Google dll */
function syncOfferCheck(tab, candidate) {
  const delays = [2500, 6000, 12000];
  delays.forEach((delay) => {
    setTimeout(async () => {
      try {
        if (syncPendingLogins.get(candidate.accountId) !== candidate) return;
        if (candidate.offered) return;
        if (!tab.view || tab.view.webContents.isDestroyed()) return;
        const r = await tab.view.webContents.executeJavaScript(
          `(function(){ var ps=[].slice.call(document.querySelectorAll('input[type="password"]')).filter(function(el){ var r=el.getBoundingClientRect(); var st=getComputedStyle(el); return r.width>0&&r.height>0&&st.display!=='none'&&st.visibility!=='hidden'; }); return { passwordFields: ps.length, url: location.href }; })()`,
          true,
        );
        if (!r || r.passwordFields > 0) return; /* form masih ada: tidak yakin, jangan tawarkan */
        const c = syncConfigLoad();
        if (Array.isArray(c.neverAsk) && c.neverAsk.includes(candidate.accountId)) return;
        if (syncKey && syncEntries.some((e) => e.accountId === candidate.accountId
          && [e.gmail, e.username].some((v) => syncVault.identitiesEquivalent(v, candidate.username))
          && e.password === candidate.password)) {
          syncPendingLogins.delete(candidate.accountId);
          return; /* sudah tersimpan persis sama */
        }
        candidate.offered = true;
        if (mainWindow && !mainWindow.isDestroyed()) {
          mainWindow.webContents.send('sync:offer-save', {
            accountId: candidate.accountId,
            serviceId: candidate.serviceId,
            username: candidate.username,
            gmail: candidate.gmail,
          });
        }
      } catch (err) { /* tidak yakin: diam, simpan manual tetap bisa */ }
    }, delay);
  });
  setTimeout(() => {
    if (syncPendingLogins.get(candidate.accountId) === candidate) syncPendingLogins.delete(candidate.accountId);
  }, 120000);
}
function syncSavePending(accountId) {
  syncRequireUnlocked();
  const candidate = syncPendingLogins.get(String(accountId || ''));
  if (!candidate) throw new Error('Login yang baru dipakai sudah kedaluwarsa — simpan manual lewat tombol kunci.');
  const store = loadStore();
  const services = syncServicesAll(store);
  const svc = services.find((s) => s.id === candidate.serviceId);
  const existing = syncEntries.find((e) => e.accountId === candidate.accountId
    && [e.gmail, e.username].some((v) => syncVault.identitiesEquivalent(v, candidate.username)
      || syncVault.identitiesEquivalent(v, candidate.gmail)));
  const entry = syncCleanEntry({
    accountId: candidate.accountId,
    serviceId: candidate.serviceId,
    site: svc ? svc.name : syncVault.hostOf(candidate.url),
    url: candidate.url,
    username: candidate.username,
    gmail: candidate.gmail,
    password: candidate.password,
  }, existing || null);
  if (existing) syncEntries = syncEntries.map((e) => (e.id === entry.id ? entry : e));
  else syncEntries.push(entry);
  syncMergeDuplicates();
  syncPersistVault();
  syncPendingLogins.delete(candidate.accountId);
  syncMarkLocalChanged();
  return entry;
}

/* ------------------------------------------------------------------ */
/*  Router AI lokal (v1.1.35)                                          */
/*  Server HTTP kecil di 127.0.0.1:8317 — Claude Code / Codex          */
/*  diarahkan ke sini, router meneruskan ke provider dengan API key    */
/*  user. Config di router-providers.json (terenkripsi safeStorage     */
/*  bila tersedia, pola sama seperti accounts.json); log pemakaian di   */
/*  router-usage.jsonl. API key + token TIDAK PERNAH dikirim ke        */
/*  renderer kecuali lewat router:getToken (saat user meminta tampil   */
/*  di halaman Endpoint).                                              */
/* ------------------------------------------------------------------ */
let routerStore = null;
let routerCfg = null; /* { ok, data: { version, token, enabled, port, providers[] }, ... } */
let router = null;
let routerStartError = null;

function routerConfigPath() { return path.join(app.getPath('userData'), 'router-providers.json'); }
function routerUsagePath() { return path.join(app.getPath('userData'), 'router-usage.jsonl'); }

/* Provider yang boleh dilayani router: didukung + sudah punya API key.
 * Provider tanpa key tidak pernah masuk ke router — permintaan modelnya
 * dijawab 404 jujur oleh router. */
function routerLiveProviders() {
  if (!routerCfg || !routerCfg.data || !Array.isArray(routerCfg.data.providers)) return [];
  return routerCfg.data.providers
    .filter((p) => p.supported && p.apiKey)
    .map((p) => ({ name: p.name, format: p.format, baseUrl: p.baseUrl, apiKey: p.apiKey, models: Array.isArray(p.models) ? p.models : [], enabled: p.enabled !== false }));
}
function saveRouterConfig() {
  if (routerStore && routerCfg && routerCfg.data) {
    try { routerStore.save(routerCfg.data); } catch (err) { console.error('[router] gagal menyimpan config:', err.message); }
  }
}
function applyRouterProviders() {
  if (router) { try { router.setProviders(routerLiveProviders()); } catch (err) { console.error('[router] setProviders gagal:', err.message); } }
}
/* Status untuk renderer: TANPA token, TANPA API key — hanya nama,
 * status dukungan, ada/tidaknya key, jumlah model, dan hasil tes. */
function routerPublicStatus() {
  const st = router ? router.getStatus() : { running: false, host: '127.0.0.1', port: 8317, url: 'http://127.0.0.1:8317', providers: [] };
  const cfg = routerCfg && routerCfg.data ? routerCfg.data : { enabled: true, token: null, providers: [] };
  return {
    ok: true,
    enabled: !!cfg.enabled,
    running: !!st.running,
    url: st.url,
    port: st.port,
    tokenSet: !!cfg.token,
    startError: routerStartError,
    providers: (cfg.providers || []).map((p) => ({
      name: p.name, section: p.section, supported: !!p.supported, supportNote: p.supportNote || '',
      format: p.format || '', enabled: p.enabled !== false, hasKey: !!p.apiKey,
      models: Array.isArray(p.models) ? p.models : [], lastStatus: p.lastStatus || null, lastTested: p.lastTested || null,
    })),
  };
}
function sendRouterLog(msg) {
  try {
    if (mainWindow && !mainWindow.isDestroyed()) mainWindow.webContents.send('router:status', { msg: String(msg) });
  } catch (err) { /* renderer belum siap — abaikan */ }
}
async function startRouter() {
  if (!router) return { ok: false, error: 'Router belum diinisialisasi.' };
  if (!routerCfg || !routerCfg.data || !routerCfg.data.enabled) return { ok: false, error: 'Router dimatikan di Pengaturan.' };
  try {
    routerStartError = null;
    const st = await router.start();
    return { ok: true, running: st.running, url: st.url };
  } catch (e) {
    routerStartError = e.message;
    sendRouterLog('Router gagal start: ' + e.message);
    return { ok: false, error: e.message };
  }
}
async function stopRouter() {
  if (router) { try { await router.stop(); } catch (err) { /* abaikan */ } }
  return { ok: true };
}
function initRouter() {
  try {
    routerStore = createRouterStore({ filePath: routerConfigPath(), cryptoAdapter: safeStorage });
    const loaded = routerStore.load();
    if (!loaded.ok) {
      console.error('[router] config router tidak bisa dibaca:', loaded.error);
      routerCfg = { ok: false, data: null, encrypted: false };
      return;
    }
    if (!loaded.data) {
      routerCfg = { ok: true, data: { version: 1, token: null, enabled: true, port: 8317, providers: seedProviders() }, encrypted: loaded.encrypted };
      routerStore.save(routerCfg.data);
    } else {
      routerCfg = loaded;
      /* Seed bertambah (mis. preset baru v1.1.34): provider yang belum
       * ada di config ditambahkan — config lama user tidak dihapus. */
      const seeded = seedProviders();
      const have = new Set((routerCfg.data.providers || []).map((p) => p.name));
      const missing = seeded.filter((p) => !have.has(p.name));
      if (missing.length) {
        routerCfg.data.providers = [...(routerCfg.data.providers || []), ...missing];
        routerStore.save(routerCfg.data);
      }
    }
  } catch (e) {
    console.error('[router] gagal menyiapkan config:', e.message);
    routerCfg = { ok: false, data: null };
    return;
  }
  if (!routerCfg || !routerCfg.data) return;
  router = createRouter({
    providers: routerLiveProviders(),
    token: routerCfg.data.token,
    usageFile: routerUsagePath(),
    port: routerCfg.data.port || 8317,
    onLog: (msg) => sendRouterLog(msg),
  });
  /* Token pertama dibuat router (acak) — simpan supaya tetap sama
   * di restart berikutnya. */
  if (!routerCfg.data.token) {
    routerCfg.data.token = router.getToken();
    saveRouterConfig();
  }
  if (routerCfg.data.enabled) {
    startRouter().catch(() => { /* startError sudah dicatat */ });
  }
}

/* ------------------------------------------------------------------ */
/*  Jendela utama                                                      */
/* ------------------------------------------------------------------ */

/* ------------------------------------------------------------------ */
/*  Ukuran/posisi jendela windowed (v1.1.11)                              */
/*  Supaya Restore kembali ke ukuran & posisi semula persis seperti      */
/*  sebelum dimaksimalkan, bukan ukuran acak. Disimpan di userData       */
/*  (window-state.json) supaya tetap sama saat aplikasi dibuka lagi.     */
/* ------------------------------------------------------------------ */
let windowedBounds = null;
function windowStatePath() { return path.join(app.getPath('userData'), 'window-state.json'); }
function loadWindowedBounds() {
  try {
    const d = JSON.parse(fs.readFileSync(windowStatePath(), 'utf8'));
    if (d && Number.isFinite(d.width) && Number.isFinite(d.height) && d.width >= 1024 && d.height >= 640) return d;
  } catch (err) { /* belum ada / rusak, pakai default */ }
  return null;
}
/* v1.1.18: jendela tidak boleh "nyangkut" di luar layar. Kalau posisi/
 * ukuran tersimpan membuat bar atas (tab strip dengan + — □ ×) tidak
 * kelihatan — mis. jendela tergeser ke atas atau lebih sempit dari
 * layar sehingga wallpaper laptop kelihatan di kanan — posisi dan
 * ukuran dipaksa masuk ke dalam area kerja layar utama. */
function clampBoundsToScreen(b) {
  try {
    const wa = screen.getPrimaryDisplay().workArea;
    const width = Math.min(b.width, wa.width);
    const height = Math.min(b.height, wa.height);
    const x = Math.max(wa.x, Math.min(Number.isFinite(b.x) ? b.x : wa.x, wa.x + wa.width - 200));
    const y = Math.max(wa.y, Math.min(Number.isFinite(b.y) ? b.y : wa.y, wa.y + wa.height - 120));
    return { x, y, width, height };
  } catch (err) { return b; }
}
function saveWindowedBounds(bounds) {
  if (!bounds) return;
  try {
    fs.mkdirSync(path.dirname(windowStatePath()), { recursive: true });
    fs.writeFileSync(windowStatePath(), JSON.stringify({ x: bounds.x, y: bounds.y, width: bounds.width, height: bounds.height }), 'utf8');
    windowedBounds = { x: bounds.x, y: bounds.y, width: bounds.width, height: bounds.height };
  } catch (err) { /* abaikan */ }
}

function createMainWindow() {
  const savedBounds = loadWindowedBounds();
  if (savedBounds) windowedBounds = clampBoundsToScreen(savedBounds);
  /* v1.1.28: warna latar jendela mengikuti tema tersimpan supaya
   * tidak ada kilatan gelap saat aplikasi dibuka dalam mode terang
   * (renderer menerapkan data-theme setelah store dimuat). */
  let startTheme = 'dark';
  try {
    const prev = loadStore();
    if (prev && prev.settings && prev.settings.theme === 'light') startTheme = 'light';
    /* v1.1.37: zoom jendela utama dari settings tersimpan diterapkan
     * sejak jendela dibuat supaya tidak ada kilatan 100% sebelum
     * renderer selesai memuat store (renderer menerapkan ulang nilai
     * yang sama lewat IPC 'window:set-zoom' di applyZoom). */
    const z = prev && prev.settings ? Number(prev.settings.zoom) : NaN;
    if (Number.isFinite(z)) mainZoomFactor = Math.min(150, Math.max(50, Math.round(z / 10) * 10)) / 100;
  } catch (err) { /* abaikan */ }
  mainWindow = new BrowserWindow({
    width: savedBounds ? savedBounds.width : 1280,
    height: savedBounds ? savedBounds.height : 860,
    x: savedBounds && Number.isFinite(savedBounds.x) ? savedBounds.x : undefined,
    y: savedBounds && Number.isFinite(savedBounds.y) ? savedBounds.y : undefined,
    minWidth: 1024,
    minHeight: 640,
    title: 'AkunHub',
    icon: APP_ICON,
    /* v1.1.12: frameless — bar judul Windows (yang bertuliskan AkunHub
     * di atas tab strip) dihapus supaya tampilannya penuh seperti
     * Chrome: tab strip jadi elemen paling atas. Nama AkunHub tetap
     * jadi nama jendela/aplikasi & ikon taskbar. Kontrol — □ × ada
     * di tab strip (bukan di bar OS lagi), drag lewat area kosong
     * tab strip. */
    frame: false,
    autoHideMenuBar: true,
    backgroundColor: startTheme === 'light' ? '#e9eef2' : '#070b10',
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
      spellcheck: false,
      webSecurity: true,
      allowRunningInsecureContent: false,
      webviewTag: false,
    },
  });
  hardenSession('');

  /* v1.1.37: terapkan zoom tersimpan ke jendela utama sebelum halaman
   * dimuat (anti-kilatan); renderer mengonfirmasi nilai yang sama
   * lewat applyZoom() setelah store termuat. */
  try { mainWindow.webContents.setZoomFactor(mainZoomFactor); } catch (err) { /* abaikan */ }
  /* v1.1.70: variabel counter-zoom bar atas dipasang sejak
   * dom-ready supaya bar tab tidak berkedip ikut zoom sebelum
   * renderer menerapkan zoom tersimpan. */
  mainWindow.webContents.on('dom-ready', () => {
    const f = mainZoomFactor || 1;
    mainWindow.webContents.executeJavaScript(
      "document.documentElement.style.setProperty('--top-zoom', '" + String(0.78 / f) + "');"
    ).catch(() => {});
  });
  mainWindow.loadFile(path.join(__dirname, 'renderer', 'index.html'));

  mainWindow.on('close', () => {
    /* Simpan ukuran/posisi windowed terakhir (bukan saat maksimal). */
    try { if (mainWindow && !mainWindow.isMaximized()) saveWindowedBounds(mainWindow.getBounds()); } catch (err) { /* abaikan */ }
  });
  mainWindow.on('closed', () => {
    mainWindow = null;
    views.clear();
    activeTabId = null;
  });

  // Jika ukuran jendela berubah, kirim ulang bounds ke view tab aktif.
  mainWindow.on('resize', () => {
    applyBoundsToActive();
  });

  // Teruskan status maximize ke renderer supaya ikon □ berubah
  // jadi ikon restore (dua kotak) saat jendela sudah maximize.
  mainWindow.on('maximize', () => {
    try { mainWindow.webContents.send('window:maximize-changed', { maximized: true }); } catch (err) { /* abaikan */ }
  });
  mainWindow.on('unmaximize', () => {
    /* Pulihkan ukuran/posisi windowed yang tersimpan sebelum maximize,
     * supaya kembali persis seperti semula (bukan ukuran acak). */
    try { if (windowedBounds) mainWindow.setBounds(windowedBounds); } catch (err) { /* abaikan */ }
    try { mainWindow.webContents.send('window:maximize-changed', { maximized: false }); } catch (err) { /* abaikan */ }
  });
}

app.whenReady().then(() => {
  migrateLegacyUserData();
  /* v1.1.32: baca pengaturan Tab Tidur + jalankan timer pemeriksa. */
  loadSleepSetting();
  startSleepTimer();
  /* v1.1.35: siapkan + jalankan router AI lokal (bila diaktifkan). */
  initRouter();
  initBridge();
  createMainWindow();
  /* Cek update otomatis saat dibuka (diam-diam; memberi tahu hanya
   * kalau ada update / ada masalah). */
  if (mainWindow) {
    mainWindow.webContents.once('did-finish-load', () => {
      if (setupAutoUpdaterOnce()) setTimeout(() => { checkForUpdates(); }, 3000);
    });
  }

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createMainWindow();
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});

/* v1.1.35: Shutdown mematikan router dulu (port 8317 bebas) sebelum
 * aplikasi ditutup — baik lewat menu Shutdown (app:quit) maupun lewat
 * × jendela (window-all-closed -> app.quit -> before-quit). */
app.on('before-quit', (e) => {
  stopTunnel(); /* v1.5.16: tunnel VPN Bawaan ikut mati, tidak ada proses yatim */
  if ((router && router.getStatus().running) || (bridge && bridge.running())) {
    e.preventDefault();
    Promise.allSettled([stopRouter(), bridge ? bridge.stop() : Promise.resolve()]).then(() => app.quit()).catch(() => app.quit());
  }
});

/* ------------------------------------------------------------------ */
/*  Auto-update via GitHub Releases (v1.1.13)                          */
/*  PENYEBAB BUG v1.1.13–v1.1.23 (ditemukan v1.1.24): isUpdateConfigured
 *  dulu membaca package.json -> build.publish. Tapi electron-builder
 *  MENGHAPUS field "build" dari package.json di aplikasi yang sudah
 *  di-install ("'build' in the application package.json is not
 *  supported since 3.0") — jadi di SEMUA build ter-install, owner/repo
 *  terbaca kosong dan tombol Cek Pembaruan selalu bilang repo belum
 *  disiapkan, padahal rilisnya ada. electron-updater sendiri TIDAK
 *  membaca package.json — dia membaca app-update.yml yang dibuat
 *  electron-builder di folder resources. Jadi v1.1.24 membaca sumber
 *  yang SAMA dengan electron-updater: app-update.yml dulu, lalu
 *  package.json (saat dev), lalu konstanta repo ini sebagai cadangan.
 *  Update HANYA mengganti file program; data akun & sesi login       */
/*  di %APPDATA%\\AkunHub TIDAK disentuh dan TIDAK dihapus.           */
/*  Jujur: kalau repo belum disiapkan / belum ada rilis / tidak ada    */
/*  internet, cek update mengembalikan pesan gagal — tidak pernah      */
/*  mengklaim update berhasil kalau belum.                             */
/* ------------------------------------------------------------------ */
let autoUpdater = null;
try { ({ autoUpdater } = require('electron-updater')); } catch (err) { autoUpdater = null; }
let updateAvailableInfo = null;
let autoUpdaterSetupDone = false;
function setupAutoUpdaterOnce() { if (!autoUpdaterSetupDone) { autoUpdaterSetupDone = setupAutoUpdater(); } return autoUpdaterSetupDone; }
/* Repo update AkunHub — dipakai hanya sebagai cadangan terakhir kalau
 * app-update.yml maupun package.json tidak terbaca. */
const UPDATE_OWNER_FALLBACK = '369isme';
const UPDATE_REPO_FALLBACK = 'AkunHub';
function updateRepoConfig() {
  /* 1) app-update.yml — inilah yang dibaca electron-updater di aplikasi
   * ter-install (process.resourcesPath/app-update.yml). */
  try {
    const fs = require('fs');
    const path = require('path');
    const ymlPath = path.join(process.resourcesPath, 'app-update.yml');
    const yml = fs.readFileSync(ymlPath, 'utf8');
    const pick = (key) => {
      const m = yml.match(new RegExp('^' + key + ':\\s*(.+)$', 'm'));
      return m ? String(m[1]).trim().replace(/^['"]|['"]$/g, '') : '';
    };
    if (pick('provider') === 'github' && pick('owner') && pick('repo')) {
      return { owner: pick('owner'), repo: pick('repo') };
    }
  } catch (err) { /* belum ter-install / dev — lanjut ke cadangan */ }
  /* 2) package.json -> build.publish (hanya ada saat dev / sebelum di-build). */
  try {
    const pkg = require('./package.json');
    const pub = pkg && pkg.build && pkg.build.publish;
    if (pub && pub.provider === 'github') return { owner: pub.owner || '', repo: pub.repo || '' };
  } catch (err) { /* abaikan */ }
  /* 3) Cadangan terakhir: konstanta repo AkunHub sendiri. */
  return { owner: UPDATE_OWNER_FALLBACK, repo: UPDATE_REPO_FALLBACK };
}
function isUpdateConfigured() {
  const c = updateRepoConfig();
  return !!(c.owner && c.repo);
}
function sendUpdateStatus(state, extra) {
  if (!mainWindow) return;
  try { mainWindow.webContents.send('update:status', Object.assign({ state }, extra || {})); } catch (err) { /* abaikan */ }
}
function setupAutoUpdater() {
  if (!autoUpdater) { sendUpdateStatus('unavailable', { message: 'Auto-update tidak tersedia di build ini.' }); return false; }
  if (!isUpdateConfigured()) {
    sendUpdateStatus('not-configured', { message: 'Belum bisa cek update — repo GitHub belum disiapkan (lihat UPDATE_REPO.md).' });
    return false;
  }
  autoUpdater.autoDownload = false; /* download hanya setelah user klik Update */
  autoUpdater.autoInstallOnAppQuit = false;
  autoUpdater.allowPrerelease = false; /* v1.5.58: hanya rilis Latest resmi */
  /* v1.5.58: feed GitHub dipasang EKSPLISIT — dulu hanya mengandalkan
   * app-update.yml; kalau file itu tidak ada/terbaca di build
   * ter-install, cek update diam-diam tidak menemukan rilis Latest
   * padahal rilisnya ada (user: tidak ada pembaruan muncul). */
  try { const c = updateRepoConfig(); autoUpdater.setFeedURL({ provider: 'github', owner: c.owner, repo: c.repo }); } catch (err) { /* app-update.yml tetap jadi cadangan */ }
  autoUpdater.on('update-available', (info) => {
    updateAvailableInfo = info;
    sendUpdateStatus('available', { version: info && info.version });
  });
  autoUpdater.on('update-not-available', () => sendUpdateStatus('up-to-date', { version: APP_VERSION }));
  autoUpdater.on('download-progress', (prog) => sendUpdateStatus('downloading', { percent: Math.round((prog && prog.percent) || 0) }));
  autoUpdater.on('update-downloaded', (info) => sendUpdateStatus('downloaded', { version: info && info.version }));
  autoUpdater.on('error', (err) => sendUpdateStatus('error', { message: 'Gagal cek update: ' + (err && err.message ? err.message : 'tidak ada internet / rilis belum diterbitkan.') }));
  return true;
}
const UPDATE_CHECK_TIMEOUT_MS = 30000; /* v1.1.32: batas waktu cek update */
async function checkForUpdates() {
  if (!autoUpdater) return { ok: false, error: 'Auto-update tidak tersedia di build ini.' };
  if (!isUpdateConfigured()) return { ok: false, error: 'Belum bisa cek update — repo GitHub belum disiapkan (lihat UPDATE_REPO.md).' };
  try {
    /* v1.1.32: batas waktu — tanpa ini, kalau jaringan menggantung
     * (mis. TLS dicegat / GitHub lambat), tombol Cek Pembaruan macet
     * selamanya di "Mengecek…" dan tidak pernah memberi hasil. */
    let timer;
    const timeout = new Promise((_, reject) => { timer = setTimeout(() => reject(new Error('timeout ' + (UPDATE_CHECK_TIMEOUT_MS / 1000) + ' detik')), UPDATE_CHECK_TIMEOUT_MS); });
    const result = await Promise.race([autoUpdater.checkForUpdates(), timeout]);
    clearTimeout(timer);
    /* v1.5.58: hasil cek dibaca langsung juga — kalau event
     * update-available terlewat (renderer belum siap mendengar),
     * status tetap dikirim dari hasil ini, versi baru tampil. */
    if (result && result.updateInfo && result.updateInfo.version && result.updateInfo.version !== APP_VERSION) {
      updateAvailableInfo = result.updateInfo;
      sendUpdateStatus('available', { version: result.updateInfo.version });
      return { ok: true, version: result.updateInfo.version };
    }
    if (result && result.updateInfo) { sendUpdateStatus('up-to-date', { version: APP_VERSION }); return { ok: true }; }
    if (result === null || result === undefined) {
      /* electron-updater: di build dev (belum di-package, isPackaged=false)
       * checkForUpdates() langsung resolve null TANPA event apa pun —
       * kalau dibiarkan, tombol Cek Pembaruan macet selamanya di
       * "Mengecek…" karena renderer menunggu event yang tak pernah datang.
       * Di build ter-install ini tidak terjadi (updater selalu mengirim
       * event update-available / update-not-available / error). */
      const msg = 'Cek update hanya tersedia di aplikasi yang sudah ter-install (build ini dijalankan dari source).';
      sendUpdateStatus('error', { message: msg });
      return { ok: false, error: msg };
    }
    return { ok: true };
  } catch (err) {
    const msg = 'Gagal cek update: ' + (err && err.message ? err.message : 'tidak ada internet / rilis belum diterbitkan.');
    sendUpdateStatus('error', { message: msg });
    return { ok: false, error: msg };
  }
}
ipcMain.handle('update:check', () => { setupAutoUpdaterOnce(); return checkForUpdates(); }); /* v1.5.58: klik Cek Pembaruan selalu menyiapkan updater dulu */
ipcMain.handle('update:download', async () => {
  if (!autoUpdater || !updateAvailableInfo) return { ok: false, error: 'Belum ada update yang tersedia untuk diunduh.' };
  try { await autoUpdater.downloadUpdate(); return { ok: true }; }
  catch (err) { return { ok: false, error: 'Gagal mengunduh update: ' + (err && err.message ? err.message : 'tidak ada internet.') }; }
});
ipcMain.handle('update:install', () => {
  if (!autoUpdater) return { ok: false, error: 'Auto-update tidak tersedia di build ini.' };
  if (!updateAvailableInfo) return { ok: false, error: 'Belum ada update yang sudah diunduh untuk di-install.' };
  autoUpdater.quitAndInstall(false, true);
  return { ok: true };
});

/* ------------------------------------------------------------------ */
/*  Viewer multi-tab (satu WebContentsView per tab akun)               */
/* ------------------------------------------------------------------ */

/* Buat (atau buat ulang) WebContentsView untuk satu tab — dipakai saat
 * tab pertama dibuka (openViewer/openBrowserTab) dan saat tab tidur
 * dibangunkan (wakeTab). Partition SELALU tab.partition, jadi sesi
 * login tidak pernah tercampur atau hilang. Proxy diterapkan SEBELUM
 * view dibuat, oleh pemanggil (applyProxy). */

/* ------------------------------------------------------------------ */
/*  Popup OAuth/konektor (v1.1.34, diperbaiki v1.1.42)                 */
/* ------------------------------------------------------------------ */
/* v1.1.42: pola connect OAuth yang sangat umum adalah
 * window.open('about:blank') DULU (supaya tidak kena popup blocker
 * selagi menunggu URL dari server), baru popup.location diarahkan
 * ke URL authorize HTTPS. Handler v1.1.34 menolak semua non-HTTPS
 * termasuk about:blank, sehingga window.open() mengembalikan null
 * dan halaman connect gagal dengan "Couldn't open the connection
 * page. Please allow pop-ups and try again." — persis yang dialami
 * user saat klik GitHub Connect di Muse. Sekarang popup kosong /
 * about:blank diizinkan sebagai jendela asli dengan partition akun
 * yang sama, dan navigasi DI DALAM popup tetap HTTPS-only
 * (will-navigate/will-redirect: http:, file:, data:, javascript:
 * diblokir; hanya about:blank awal + https: yang boleh).
 * Handler yang sama dipasang rekursif ke jendela popup
 * (did-create-window), jadi popup yang membuka popup lagi (rantai
 * OAuth) juga bekerja — sebelumnya popup kena handler deny global
 * dari web-contents-created. window.opener/postMessage TIDAK
 * diputus (tidak ada noopener paksa) supaya halaman connect bisa
 * memberi tahu halaman asal setelah authorize. */
function isAllowedPopupUrl(url) {
  const u = String(url || '');
  return u === '' || /^about:blank([#?].*)?$/.test(u) || u.startsWith('https:');
}
/* v1.1.56: link eksternal = tab anak AkunHub penuh (permintaan user:
 * YouTube dari Muse kebuka sebagai tab "YouTube • 12 Muse AI" di
 * strip atas, bukan jendela popup / panel samping). Yang TETAP
 * jendela popup: pola OAuth/Connect/login — blank-first
 * about:blank (v1.1.42), URL auth (oauth/authorize/login/connect/
 * sso/consent, host accounts./login./auth./sso.), dan popup berukuran
 * eksplisit (width=/height=/popup=, pola jendela OAuth/share).
 * window.open/target=_blank HTTPS beda host di luar pola itu dibuka
 * sebagai tab anak sesi/partisi akun yang sama. Panel browser
 * internal muse.ai adalah UI di dalam halaman Muse sendiri (stream
 * browser jarak jauh) — tidak ada window.open/navigasi lokal yang
 * bisa dicegat Electron; yang bisa dicegat adalah link/window.open
 * nyata dari halaman akun, dan itu sekarang jadi tab anak. */
function isAuthPopupUrl(url) {
  let u;
  try { u = new URL(String(url || '')); } catch (err) { return false; }
  const host = u.hostname.toLowerCase();
  if (/^(accounts|login|auth|sso|id|identity|oauth)\./.test(host)) return true;
  const seg = u.pathname.toLowerCase().split('/').filter(Boolean);
  const authSeg = ['oauth', 'oauth2', 'authorize', 'authorization', 'login', 'signin', 'sign-in',
    'log-in', 'auth', 'authentication', 'connect', 'consent', 'sso', 'saml', 'oidc',
    'openid-connect', 'checkpoint', 'dialog'];
  if (seg.some((s) => authSeg.includes(s))) return true;
  const q = u.searchParams;
  if (q.has('client_id') && (q.has('redirect_uri') || q.get('response_type') === 'code')) return true;
  return false;
}
function hasPopupFeatures(features) {
  return /(^|,)\s*(width|height)\s*=/.test(String(features || ''))
    || /(^|,)\s*popup\s*=\s*(yes|true|1)/i.test(String(features || ''));
}
function shouldOpenAsChildTab(ownerTab, isPopup, popupUrl, features) {
  if (!ownerTab || isPopup || ownerTab.hidden) return false;
  if (!String(popupUrl).startsWith('https:')) return false;
  const current = ownerTab.currentUrl || ownerTab.url || '';
  /* Host/situs sama: perilaku lama (popup aplikasi) dipertahankan;
   * navigasi biasa host sama tetap di tab yang sama. */
  if (current && isSameSite(current, popupUrl)) return false;
  if (hasPopupFeatures(features)) return false;
  if (isAuthPopupUrl(popupUrl)) return false;
  return true;
}
function popupBrowserWindowOptions(partition, features) {
  /* Ukuran yang diminta situs (mis. width=500,height=600) dipakai
   * kalau masuk akal; kalau tidak, ukuran popup OAuth yang wajar. */
  let w = 560, h = 680;
  const mw = String(features || '').match(/width=(\d+)/);
  const mh = String(features || '').match(/height=(\d+)/);
  if (mw) w = Math.min(1200, Math.max(320, parseInt(mw[1], 10) || w));
  if (mh) h = Math.min(1000, Math.max(320, parseInt(mh[1], 10) || h));
  return {
    width: w,
    height: h,
    center: true,
    ...(mainWindow ? { parent: mainWindow } : {}),
    title: 'AkunHub',
    icon: APP_ICON,
    autoHideMenuBar: true,
    webPreferences: {
      partition,
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
      spellcheck: false,
      webSecurity: true,
      allowRunningInsecureContent: false,
      webviewTag: false,
      backgroundThrottling: true,
    },
  };
}
/* Pasang handler popup ke satu webContents (tab akun atau jendela
 * popup). Berlaku juga untuk window.open dari iframe di dalamnya.
 * isPopup=true menambahkan penjaga navigasi HTTPS-only di dalam
 * jendela popup itu sendiri. */
function attachPopupHandlers(contents, partition, isPopup, ownerTab) {
  contents.setWindowOpenHandler(({ url: popupUrl, features, disposition }) => {
    /* v1.1.45: klik tengah / Ctrl+klik tautan (disposition tab)
     * membuka TAB TURUNAN di sesi akun yang sama seperti Chrome —
     * bukan jendela popup. v1.1.56: link eksternal biasa juga
     * (target=_blank / window.open HTTPS beda host, disposition
     * default/new-window) jadi tab anak penuh di strip. Popup
     * OAuth (about:blank-dulu, URL auth, berukuran eksplisit) dan
     * window.open host sama tetap jendela popup. */
    if (ownerTab && (disposition === 'foreground-tab' || disposition === 'background-tab')
      && String(popupUrl).startsWith('https:')
      /* window.open tanpa ukuran juga datang sebagai disposition tab:
       * URL auth / popup berukuran tetap jendela popup (OAuth wajib),
       * bukan tab anak. */
      && !isAuthPopupUrl(popupUrl) && !hasPopupFeatures(features)) {
      /* Tab peserta tersembunyi (Group Room) tidak melahirkan tab
       * terlihat — strip tetap satu tab room (v1.1.50). */
      if (!ownerTab.hidden) openExternalInNewTab(ownerTab, popupUrl, disposition === 'background-tab');
      return { action: 'deny' };
    }
    if (shouldOpenAsChildTab(ownerTab, isPopup, popupUrl, features)) {
      openExternalInNewTab(ownerTab, popupUrl, false);
      return { action: 'deny' };
    }
    if (!isAllowedPopupUrl(popupUrl)) return { action: 'deny' };
    return {
      action: 'allow',
      overrideBrowserWindowOptions: popupBrowserWindowOptions(partition, features),
    };
  });
  /* Popup yang membuka popup lagi: handler yang sama berlaku
   * rekursif, partition tetap partition akun ini. */
  contents.on('did-create-window', (popupWindow) => {
    attachPopupHandlers(popupWindow.webContents, partition, true, ownerTab);
  });
  if (isPopup) {
    contents.on('will-navigate', (e, url) => {
      if (!isAllowedPopupUrl(url)) e.preventDefault();
    });
    contents.on('will-redirect', (e, url) => {
      if (!String(url).startsWith('https:')) e.preventDefault();
    });
    contents.on('will-attach-webview', (e) => e.preventDefault());
  }
}

/* v1.5.38: preconnect seperlunya — hangatkan koneksi origin tujuan
 * di sesi partition akun itu (proxy akun ikut) sesaat sebelum
 * loadURL, supaya buka/bangun akun terasa instan. Hanya origin
 * halaman itu sendiri, 2 soket; gagal = abaikan. */
function preconnectOrigin(partition, url) {
  try {
    const ses = session.fromPartition(partition);
    if (ses && typeof ses.preconnect === 'function') {
      ses.preconnect({ url: new URL(url).origin, numSockets: 2 });
    }
  } catch (err) { /* abaikan */ }
}
function createViewForTab(tab) {
  hardenSession(tab.partition);
  const view = new WebContentsView({
    webPreferences: {
      partition: tab.partition,
      /* v1.1.27: preload viewer — hanya meneruskan Ctrl+gulir dan
       * Ctrl +/- / Ctrl 0 ke main (zoom di dalam akun). Tidak mengubah
       * hardening apa pun: contextIsolation/nodeIntegration/sandbox/
       * webSecurity tetap seperti di atas. */
      preload: path.join(__dirname, 'renderer', 'viewer-preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
      spellcheck: false,
      webSecurity: true,
      allowRunningInsecureContent: false,
      webviewTag: false,
      /* v1.1.32: throttle timer/rAF halaman yang tersembunyi — tab
       * latar tidak boleh makan CPU diam-diam. */
      backgroundThrottling: true,
    },
  });
  tab.view = view;
  attachTabEvents(tab.tabId, tab);

  /* Popup (mis. jendela login Google / tombol Connect GitHub di
   * Muse) dibuka sebagai JENDELA POPUP BENAR dengan PARTITION YANG
   * SAMA dengan tab akun ini — sesi/login tetap milik akun itu dan
   * window.open() mengembalikan window (bukan null), termasuk pola
   * about:blank-dulu-baru-navigasi-HTTPS (v1.1.42). Lihat
   * attachPopupHandlers di atas. */
  attachPopupHandlers(view.webContents, tab.partition, false, tab);
  return view;
}

/* v1.1.60: tab peserta Group Room tersembunyi/tidak terpasang
 * di-throttle Chromium (backgroundThrottling:true) — timer/rAF
 * SPA diperlambat, sesudah ~5 menit intensive throttling; itu
 * ikut membuat 35 peserta macet "Mengirim" (bukti user 06:30).
 * Selama tab BEKERJA (kirim/panen/render/baca perintah)
 * throttling dimatikan; sesudah selesai (release-tabs / tidak
 * sibuk lagi) dinyalakan lagi supaya tab latar idle tetap hemat. */
function setTabThrottling(tab, on) {
  if (!tab || !tab.view) return;
  try { tab.view.webContents.setBackgroundThrottling(!!on); } catch (err) { /* abaikan */ }
  tab.throttling = !!on;
}
function applyBoundsToActive() {
  if (!mainWindow) return;
  const tab = activeTabId ? views.get(activeTabId) : null;
  if (!tab || !tab.view) return;
  const [w, h] = mainWindow.getContentSize();
  /* v1.1.37: viewerTop diukur renderer dalam px CSS; bounds view
   * dalam DIP jendela. Saat jendela utama di-zoom (setZoomFactor),
   * tab strip + address bar ikut membesar/mengecil, jadi jarak atas
   * view harus diskalakan faktor yang sama supaya view tetap persis
   * di bawah address bar. */
  /* v1.1.70: bar atas di-counter-zoom renderer, viewerTop sudah
   * tinggi visual DIP apa adanya — tidak dikalikan zoom lagi. */
  const y = Math.round(viewerTop);
  tab.view.setBounds({ x: 0, y, width: w, height: Math.max(0, h - y) });
}

/** Sembunyikan semua view dari jendela utama (tanpa destroy). Tab tidur
 *  tidak punya view (sudah di-destroy saat tidur) — dilewati. */
function hideAllViews() {
  if (!mainWindow) return;
  for (const tab of views.values()) {
    if (!tab.view) continue;
    /* v1.1.65: peserta latar yang sedang bekerja terpasang
     * offscreen (attachGroupViewOffscreen) — jangan dilepas di
     * tengah kirim/panen, viewport-nya harus tetap nyata. */
    if (tab.hidden && tab.busyUntil && tab.busyUntil > Date.now()) continue;
    try {
      mainWindow.contentView.removeChildView(tab.view);
    } catch (err) {
      /* view memang tidak terpasang, abaikan */
    }
  }
}

/** Tampilkan view tab aktif, sembunyikan yang lain. Tab tidur
 *  dibangunkan dulu (view dibuat ulang dengan partition yang sama). */
async function activateTab(tabId) {
  if (!mainWindow) return { ok: false, error: 'Jendela utama belum siap.' };
  // tabId kosong / 'newtab' / tidak dikenal = New Tab: tidak ada view.
  if (!tabId || !views.has(tabId)) {
    /* v1.1.32: tab yang ditinggalkan mulai dihitung masa tidak aktifnya. */
    if (activeTabId && views.has(activeTabId)) views.get(activeTabId).lastActiveAt = Date.now();
    hideAllViews();
    activeTabId = tabId && views.has(tabId) ? tabId : null;
    scheduleBackgroundSleep(); /* v1.5.40: tab yang ditinggal tidur sesudah grace */
    return { ok: true, activeTabId, tabId: activeTabId };
  }
  const target = views.get(tabId);
  if (target.sleeping) await wakeTab(tabId);
  if (activeTabId && activeTabId !== tabId && views.has(activeTabId)) {
    views.get(activeTabId).lastActiveAt = Date.now();
  }
  hideAllViews();
  const tab = views.get(tabId);
  activeTabId = tabId;
  tab.lastActiveAt = Date.now();
  mainWindow.contentView.addChildView(tab.view);
  applyBoundsToActive();
  sendTabUpdate(tabId);
  enforceLiveTabCap(); /* v1.5.40: MAX_LIVE_BACKGROUND_TABS=0, tab latar tidur sesudah grace, sesi tetap */
  scheduleBackgroundSleep();
  return { ok: true, activeTabId, tabId };
}

function sendTabUpdate(tabId) {
  const tab = views.get(tabId);
  if (!tab || !tab.view || !mainWindow || mainWindow.isDestroyed()) return;
  try {
    const wc = tab.view.webContents;
    mainWindow.webContents.send('viewer:tab-updated', {
      tabId,
      url: tab.currentUrl || tab.url,
      title: tab.title || tab.name,
      canGoBack: wc.canGoBack(),
      canGoForward: wc.canGoForward(),
      favicon: tab.favicon || '',
    });
  } catch (err) {
    console.error('[viewer] gagal mengirim tab-updated:', err.message);
  }
}

/* v1.1.29: "situs yang sama" = hostname sama atau subdomain dari
 * hostname itu (muse.ai ↔ www.muse.ai). Situs lain = tab baru. */
function isSameSite(a, b) {
  try {
    const ha = new URL(a).hostname.toLowerCase();
    const hb = new URL(b).hostname.toLowerCase();
    return ha === hb || ha.endsWith('.' + hb) || hb.endsWith('.' + ha);
  } catch (err) {
    return false;
  }
}

/* v1.1.29: buka URL situs luar di tab browser internal BARU dengan
 * partition akun yang sama (sesi login tetap), lalu beri tahu
 * renderer supaya tab-nya muncul di tab strip. Dipakai saat tab akun
 * mau dinavigasi ke situs lain (will-navigate). */
function openExternalInNewTab(tab, url, background) {
  let host = url;
  try { host = new URL(url).hostname; } catch (err) { /* pakai URL mentah */ }
  openBrowserTab({
    url, partition: tab.partition, name: host,
    serviceId: tab.serviceId, accountId: tab.accountId, proxy: tab.proxy,
    notify: true, background: !!background,
  }).catch((err) => console.error('[viewer] gagal membuka tautan luar di tab baru:', err.message));
}

const faviconCache = new Map(); /* v1.1.49: favicon per host di-cache, tidak fetch ulang tiap tab/navigasi */

/* v1.3.5: halaman error muse.ai "Something went wrong" + Try again.
 * Diagnosis dari kode v1.3.4: Electron ^34.5 (Chromium bawaan
 * Electron), TIDAK ada user-agent khusus untuk halaman akun, reload
 * biasa memakai cache partition, dan tidak ada deteksi halaman
 * error sama sekali — jadi error SPA muse.ai (mis. aset lama di
 * cache/service worker partition sesudah muse.ai berubah) tampil
 * apa adanya dan tombol Try again memuat ulang dari cache yang
 * sama. Proxy/VPN per akun juga bisa ikut menyebabkan, tapi itu
 * per partition. Penyebab server/akun/rate-limit muse.ai TIDAK
 * bisa dibuktikan dari aplikasi dan tidak dikarang di sini.
 * Pemulihan aman: deteksi -> muat ulang bypass cache SEKALI ->
 * kalau masih error, beri tahu renderer (banner + tombol
 * "Perbaiki halaman akun ini"). Perbaikan manual membersihkan
 * cache + service worker + cache storage partition akun ITU saja,
 * TANPA cookie/localstorage/indexdb (login tetap) dan tanpa
 * menyentuh partition akun lain, lalu reload. */
function isMuseErrorPageText(text) {
  const t = String(text || '');
  return t.includes('Something went wrong') && t.includes('Try again');
}
function sendPageError(tabId, tab, stage, detail, extra) {
  if (!mainWindow || mainWindow.isDestroyed()) return;
  try {
    mainWindow.webContents.send('viewer:page-error', {
      tabId, name: tab.name || '', serviceId: tab.serviceId || '',
      accountId: tab.accountId || '', stage, detail: detail || '',
      url: tab.currentUrl || tab.url || '', ...(extra || {}),
    });
  } catch (err) { /* abaikan */ }
}
async function probeMuseErrorPage(tab) {
  if (!tab || !tab.view || tab.view.webContents.isDestroyed()) return false;
  let host = '';
  try { host = new URL(tab.view.webContents.getURL()).hostname.toLowerCase(); } catch (err) { return false; }
  if (host !== 'muse.ai' && host !== 'www.muse.ai') return false;
  try {
    const text = await tab.view.webContents.executeJavaScript(
      "(()=>{try{return (document.body?document.body.innerText:'').slice(0,4000)}catch(e){return ''}})()", true);
    return isMuseErrorPageText(text);
  } catch (err) { return false; }
}
function scheduleMuseErrorProbe(tabId, tab) {
  /* SPA bisa menampilkan error sesudah did-finish-load; periksa
   * bertahap, berhenti begitu ketemu / tab ditutup / diganti. */
  [1200, 3500, 7000].forEach((ms) => {
    setTimeout(async () => {
      if (!views.has(tabId) || views.get(tabId) !== tab || !tab.view) return;
      if (tab.pageErrorStage === 'still') return;
      const isErr = await probeMuseErrorPage(tab);
      if (!isErr) return;
      if (!tab.pageErrorBypassTried) {
        tab.pageErrorBypassTried = true;
        tab.pageErrorStage = 'bypass';
        sendPageError(tabId, tab, 'bypass', 'Halaman error muse.ai terdeteksi — mencoba muat ulang tanpa cache sekali, login tidak dihapus.');
        try { tab.view.webContents.reloadIgnoringCache(); } catch (err) { /* abaikan */ }
      } else if (tab.pageErrorStage !== 'still') {
        tab.pageErrorStage = 'still';
        sendPageError(tabId, tab, 'still', 'Masih error sesudah muat ulang tanpa cache. Tekan "Perbaiki halaman akun ini" untuk membersihkan cache + service worker akun ini saja (login tetap). Kalau tetap error, penyebabnya di luar aplikasi (server/akun muse.ai) — tunggu lalu coba lagi, atau matikan proxy/VPN akun ini.');
      }
    }, ms);
  });
}
/* v1.5.49 watchdog halaman putih selesai-muat: SPA yang selesai
 * dimuat tapi body-nya kosong (putih diam, mis. muse.ai) dulu
 * tidak terdeteksi sama sekali — watchdog lama hanya mengawasi
 * loading macet. Probe ringan 3 + 8 detik sesudah did-finish-load:
 * body tanpa teks berarti + tanpa elemen berarti = putih, kirim
 * tahap 'white-page' ke renderer (renderer yang memutuskan
 * sambung proxy dulu / reload terbatas, maks 3 ronde). Probe
 * berhenti begitu ada isi; cap kirim per tab direset navigasi. */
async function probeWhitePage(tab) {
  if (!tab || !tab.view || tab.view.webContents.isDestroyed()) return false;
  const wc = tab.view.webContents;
  if (wc.isLoading()) return false;
  let url = '';
  try { url = wc.getURL(); } catch (err) { return false; }
  if (!/^https:/.test(url)) return false;
  try {
    return await wc.executeJavaScript(
      "(()=>{try{var b=document.body;if(!b)return true;var t=(b.innerText||'').trim();"
      + "var els=b.querySelectorAll('a,button,input,textarea,select,img,video,canvas,svg,[role=button]').length;"
      + "return t.length<2&&els===0}catch(e){return false}})()", true);
  } catch (err) { return false; }
}
function scheduleWhitePageProbe(tabId, tab) {
  [3000, 8000].forEach((ms) => {
    const timer = setTimeout(async () => {
      if (!views.has(tabId) || views.get(tabId) !== tab || !tab.view) return;
      if (tab.hidden) return; /* peserta Group Room tersembunyi tidak diutak-atik */
      const blank = await probeWhitePage(tab);
      if (!blank) { tab.whiteProbeSends = 0; return; }
      if ((tab.whiteProbeSends || 0) >= 4) return; /* renderer membatasi reload; jangan spam */
      tab.whiteProbeSends = (tab.whiteProbeSends || 0) + 1;
      sendPageError(tabId, tab, 'white-page',
        'Halaman putih terdeteksi — menyambungkan proxy / memuat ulang sendiri…');
    }, ms);
    if (timer && typeof timer.unref === 'function') timer.unref();
  });
}
async function repairAccountPage(payload) {
  const p = payload && typeof payload === 'object' ? payload : {};
  let tab = null; let tabId = null;
  if (p.tabId && views.has(p.tabId)) { tabId = p.tabId; tab = views.get(p.tabId); }
  else if (p.serviceId && p.accountId) {
    for (const [id, t] of views) {
      if (t.serviceId === p.serviceId && t.accountId === p.accountId && !t.isBrowser) { tabId = id; tab = t; break; }
    }
  }
  const partition = tab ? tab.partition
    : (p.serviceId && p.accountId ? partitionFor(p.serviceId, p.accountId) : null);
  if (!partition) return { ok: false, error: 'Akun tidak ditemukan.' };
  const ses = session.fromPartition(partition);
  try {
    /* Hanya cache + service worker + cache storage. Cookie,
     * localstorage, indexdb TIDAK disentuh: login tetap. */
    await ses.clearCache();
    await ses.clearStorageData({ storages: ['serviceworkers', 'cachestorage'] });
  } catch (err) {
    return { ok: false, error: 'Gagal membersihkan cache akun ini: ' + err.message };
  }
  if (tab) {
    tab.pageErrorBypassTried = false;
    tab.pageErrorStage = null;
    if (tab.view && !tab.view.webContents.isDestroyed()) {
      try { tab.view.webContents.loadURL(tab.currentUrl || tab.url); } catch (err) { /* abaikan */ }
    }
  }
  return { ok: true, partition, reloaded: !!(tab && tab.view) };
}

function attachTabEvents(tabId, tab) {
  const wc = tab.view.webContents;
  /* v1.5.38: indikator loading ringan + watchdog halaman putih.
   * did-start/stop-loading diteruskan ke renderer (bar tipis di
   * bawah address bar, hanya tab aktif yang ditampilkan). Kalau
   * halaman masih loading >20 detik tanpa selesai (putih macet),
   * muat ulang SEKALI otomatis; percobaan berikutnya tidak
   * diulang supaya tidak loop — user tetap bisa Refresh manual /
   * Perbaiki halaman. Flag direset tiap halaman berhasil selesai. */
  const sendLoading = (loading) => {
    if (mainWindow && !mainWindow.isDestroyed()) {
      try { mainWindow.webContents.send('viewer:tab-loading', { tabId, loading: !!loading }); } catch (err) { /* abaikan */ }
    }
  };
  wc.on('did-start-loading', () => {
    sendLoading(true);
    if (tab.loadWatchdog) clearTimeout(tab.loadWatchdog);
    tab.loadWatchdog = setTimeout(() => {
      tab.loadWatchdog = null;
      try {
        /* v1.5.49: loading macet putih dimuat ulang maks 3 kali
         * (dulu sekali lalu menyerah putih selamanya), tetap
         * berbatas supaya tidak loop tanpa henti. */
        if (!wc.isDestroyed() && wc.isLoading() && (tab.loadWatchdogRetries || 0) < 3) {
          tab.loadWatchdogRetries = (tab.loadWatchdogRetries || 0) + 1;
          tab.loadRetried = true;
          wc.reload();
        }
      } catch (err) { /* abaikan */ }
    }, 20000); /* watchdog halaman putih 20 detik, muat ulang berbatas maks 3 kali */
    if (tab.loadWatchdog && typeof tab.loadWatchdog.unref === 'function') tab.loadWatchdog.unref();
  });
  wc.on('did-stop-loading', () => {
    sendLoading(false);
    if (tab.loadWatchdog) { clearTimeout(tab.loadWatchdog); tab.loadWatchdog = null; }
  });
  const update = (url) => {
    if (url) tab.currentUrl = url;
    sendTabUpdate(tabId);
  };
  /* Hanya https yang boleh dinavigasi di tab — http/file/data: diblokir,
   * supaya situs tidak bisa mengalihkan tab ke halaman tidak aman. */
  wc.on('will-navigate', (e, url) => {
    if (!String(url).startsWith('https:')) { e.preventDefault(); return; }
    /* v1.1.29: navigasi ke SITUS LAIN (mis. Pengaturan Muse →
     * "Akun Meta" ke accountscenter.meta.com) dibuka di tab baru
     * dengan partition akun yang sama — sesi tetap login — supaya
     * tab akun tidak "hilang" ke situs luar (dulu tab langsung
     * pindah dan tidak ada tombol kembali). Navigasi di situs yang
     * sama (termasuk subdomain, mis. muse.ai ↔ www.muse.ai) tetap
     * di tab ini. Redirect server (302, mis. kembali dari login
     * Google) tidak lewat will-navigate, jadi alur login tetap
     * mendarat di tab yang benar. */
    const current = tab.currentUrl || tab.url || '';
    /* v1.5.50: tab Gmail menuju landing promosi Gmail = alihkan ke
     * kotak masuk di tab yang sama (bukan tab anak landing). */
    const gmailInbox = gmailInboxRedirect(tab.serviceId, url);
    if (gmailInbox) {
      e.preventDefault();
      tab.currentUrl = gmailInbox;
      try { wc.loadURL(gmailInbox); } catch (err) { /* abaikan */ }
      return;
    }
    /* v1.1.50 Group Room satu tab: tab peserta tersembunyi tidak
     * boleh melahirkan tab turunan terlihat (strip banjir). Navigasi
     * situs lain di tab tersembunyi berjalan di tempat — sesi tetap
     * akun itu, dan ensureGroupTab menavigasi balik ke chat layanan
     * pada kiriman berikutnya. */
    if (current && !isSameSite(current, url) && !tab.hidden) {
      e.preventDefault();
      openExternalInNewTab(tab, url);
    }
  });
  wc.on('did-navigate', (_e, url) => {
    tab.whiteProbeSends = 0;
    /* v1.5.50: redirect server mendarat di landing Gmail (tab lama
     * nyangkut) = langsung kotak masuk, sesi akun sama. Berbatas
     * 3 kali/menit supaya tidak loop kalau Google memantul. */
    const gmailInbox = gmailInboxRedirect(tab.serviceId, url);
    if (gmailInbox) {
      const now = Date.now();
      if (!tab.gmailRedirectAt || now - tab.gmailRedirectAt > 60000) { tab.gmailRedirectAt = now; tab.gmailRedirects = 0; }
      if ((tab.gmailRedirects || 0) < 3) {
        tab.gmailRedirects = (tab.gmailRedirects || 0) + 1;
        tab.currentUrl = gmailInbox;
        update(gmailInbox);
        try { wc.loadURL(gmailInbox); } catch (err) { /* abaikan */ }
        return;
      }
    }
    update(url);
  });
  wc.on('did-navigate-in-page', (_e, url) => update(url));
  wc.on('page-title-updated', (_e, title) => {
    if (title) tab.title = title;
    sendTabUpdate(tabId);
  });
  wc.on('did-finish-load', () => {
    tab.loadRetried = false;
    tab.loadWatchdogRetries = 0;
    update(wc.getURL());
    scheduleMuseErrorProbe(tabId, tab);
    scheduleWhitePageProbe(tabId, tab); /* v1.5.49: putih selesai-muat ikut diawasi */
    /* v1.5.46: simpan sekali, login berikutnya terisi otomatis */
    setTimeout(() => { syncAutoFillTab(tab).catch(() => {}); }, 600);
    /* v1.1.56: cadangan favicon tab anak — sebagian halaman tidak
     * memicu page-favicon-updated; ambil /favicon.ico asal situs. */
    if (tab.isBrowser && !tab.favicon) {
      try { fetchTabFavicon(tabId, tab, new URL(wc.getURL()).origin + '/favicon.ico'); } catch (err) { /* abaikan */ }
    }
  });
  /* v1.1.45: favicon situs untuk tab turunan/riset. Diambil di main
   * dan dikirim sebagai data URI kecil (CSP renderer tidak membuka
   * img-src ke semua domain). Gagal/besar = tanpa favicon, renderer
   * memakai logo layanan akun. */
  /* v1.3.5: kegagalan muat frame utama dilaporkan jujur ke
   * renderer (bukan halaman kosong diam-diam). -3 = dibatalkan
   * (navigasi diganti), itu bukan error. */
  wc.on('did-fail-load', (_e, errorCode, errorDescription, validatedURL, isMainFrame) => {
    if (!isMainFrame || errorCode === -3) return;
    /* v1.5.20 (user screenshot 6 Muse AI halaman putih +
     * ERR_PROXY_CONNECTION_FAILED, "sering gini", "ngeganggu
     * banget"): proxy akun yang mati TIDAK lagi cuma banner +
     * halaman putih. Error proxy dikenali di sini dan dikirim
     * sebagai tahap khusus supaya renderer langsung mengganti
     * proxy hidup (negara Muse tersedia, US dulu) atau melepas
     * proxy mati lalu memuat ulang halaman sendiri. */
    const desc = String(errorDescription || '');
    /* v1.5.40: ERR_CERT_AUTHORITY_INVALID dsb dari proxy rusak
     * (mis. proxy Belanda menyodorkan sertifikat tidak sah) =
     * proxy mati, ganti proxy hidup otomatis. Keamanan
     * sertifikat TIDAK dilonggarkan: tidak ada ignore cert
     * errors, sertifikat tetap diverifikasi Chromium penuh.
     * Tanpa proxy di tab ini, error sertifikat adalah error
     * situs asli dan dilaporkan apa adanya. */
    const isCertError = /ERR_CERT_/.test(desc)
      || (errorCode <= -200 && errorCode >= -219);
    const isProxyError = /ERR_(PROXY|TUNNEL|SOCKS)_/.test(desc)
      || [-130, -111, -120, -115, -136].includes(errorCode)
      || (isCertError && !!tab.proxy);
    if (isProxyError) {
      sendPageError(tabId, tab, 'proxy-failed',
        'Proxy akun ini mati (' + desc + ') — mengganti proxy hidup / melepasnya dan memuat ulang sendiri…',
        { errorCode, errorDescription: desc, failedUrl: validatedURL || '' });
      return;
    }
    sendPageError(tabId, tab, 'load-failed',
      'Halaman gagal dimuat (' + errorDescription + '). Cek koneksi/proxy/VPN akun ini, lalu muat ulang atau tekan "Perbaiki halaman akun ini".');
  });
  wc.on('page-favicon-updated', (_e, favicons) => {
    const fav = Array.isArray(favicons) ? favicons.find((f) => /^https:/.test(String(f))) : null;
    if (fav) fetchTabFavicon(tabId, tab, fav);
  });
}

async function fetchTabFavicon(tabId, tab, fav) {
  if (!fav || tab.faviconSource === fav) return;
  tab.faviconSource = fav;
  if (faviconCache.has(fav)) { tab.favicon = faviconCache.get(fav); sendTabUpdate(tabId); return; }
  try {
    /* Lewat sesi partisi akun itu sendiri: proxy akun ikut dipakai,
     * sama seperti halaman tab anaknya. */
    const ses = session.fromPartition(tab.partition);
    const res = await ses.fetch(fav, { signal: AbortSignal.timeout(5000) });
    if (!res.ok) return;
    const type = String(res.headers.get('content-type') || '');
    if (!/^image\//.test(type)) return;
    const buf = Buffer.from(await res.arrayBuffer());
    if (!buf.length || buf.length > 65536) return;
    tab.favicon = 'data:' + type.split(';')[0] + ';base64,' + buf.toString('base64');
    if (faviconCache.size > 200) faviconCache.clear();
    faviconCache.set(fav, tab.favicon);
    sendTabUpdate(tabId);
  } catch (err) { /* tanpa favicon */ }
}

function closeTab(tabId) {
  const tab = views.get(tabId);
  if (!tab) return { ok: true, activeTabId, existed: false };
  /* v1.1.32: tab tidur tidak punya view — tidak ada yang dilepas /
   * di-destroy, cukup hapus catatannya. */
  if (tab.view) {
    if (mainWindow) {
      try {
        mainWindow.contentView.removeChildView(tab.view);
      } catch (err) {
        /* sudah dilepas, abaikan */
      }
    }
    try {
      tab.view.webContents.destroy();
    } catch (err) {
      /* sudah hancur, abaikan */
    }
  }
  views.delete(tabId);
  // Kalau tab yang ditutup adalah tab aktif, aktifkan tab lain yang tersisa.
  if (activeTabId === tabId) {
    /* v1.1.50: tab peserta tersembunyi tidak pernah jadi tab aktif. */
    const remaining = [...views.entries()].filter(([, t]) => !t.hidden).map(([id]) => id);
    activeTabId = null;
    if (remaining.length > 0) {
      activateTab(remaining[remaining.length - 1]);
    }
  }
  return { ok: true, activeTabId, existed: true };
}

function closeAllTabs() {
  for (const tabId of [...views.keys()]) closeTab(tabId);
  activeTabId = null;
  return { ok: true };
}

/* ------------------------------------------------------------------ */
/*  Tab Tidur — tidur / bangun / timer (v1.1.32)                       */
/* ------------------------------------------------------------------ */

function notifySleepState(tabId, sleeping) {
  if (!mainWindow || mainWindow.isDestroyed()) return;
  try { mainWindow.webContents.send('viewer:tab-sleep-state', { tabId, sleeping }); } catch (err) { /* abaikan */ }
}

/* Tidurkan SATU tab latar: view di-destroy, tab + partition tetap.
 * Tab aktif tidak boleh ditidurkan (harus pindah dulu). */
function sleepTab(tabId) {
  const tab = views.get(tabId);
  if (!tab) return { ok: false, error: 'Tab tidak ditemukan.' };
  if (tabId === activeTabId) return { ok: false, error: 'Tab yang sedang aktif tidak bisa ditidurkan.' };
  if (tab.sleeping || !tab.view) return { ok: true, slept: false, already: true };
  if (mainWindow) {
    try { mainWindow.contentView.removeChildView(tab.view); } catch (err) { /* abaikan */ }
  }
  try { tab.view.webContents.destroy(); } catch (err) { /* abaikan */ }
  tab.view = null;
  tab.sleeping = true;
  tab.sleepAt = new Date().toISOString();
  notifySleepState(tabId, true);
  return { ok: true, slept: true };
}

/* Bangunkan tab tidur: buat view baru dengan partition yang sama,
 * terapkan proxy akunnya, muat ulang halaman terakhirnya. */
async function wakeTab(tabId) {
  const tab = views.get(tabId);
  if (!tab) return { ok: false, error: 'Tab tidak ditemukan.' };
  if (!tab.sleeping || tab.view) return { ok: true, woken: false };
  await applyProxy(tab.partition, tab.proxy);
  createViewForTab(tab);
  tab.sleeping = false;
  tab.sleepAt = null;
  tab.lastActiveAt = Date.now();
  /* v1.5.50: tab Gmail tidur yang terakhir nyangkut landing
   * dibangunkan langsung ke kotak masuk. */
  const wakeUrl = gmailInboxRedirect(tab.serviceId, tab.currentUrl || tab.url) || tab.currentUrl || tab.url;
  tab.currentUrl = wakeUrl;
  preconnectOrigin(tab.partition, wakeUrl);
  tab.view.webContents.loadURL(wakeUrl);
  notifySleepState(tabId, false);
  return { ok: true, woken: true };
}

/* Tidurkan semua tab latar sekarang (aksi manual dari Settings /
 * menu •••). Mengembalikan jumlah tab yang benar-benar ditidurkan. */
function sleepBackgroundTabs() {
  let slept = 0;
  for (const tabId of [...views.keys()]) {
    if (tabId === activeTabId) continue;
    const r = sleepTab(tabId);
    if (r && r.slept) slept += 1;
  }
  return { ok: true, slept };
}

/* v1.1.49 PERFORMA: akar lemot saat banyak akun dibuka adalah tiap
 * tab = satu WebContentsView Chromium penuh yang tetap hidup di
 * latar (31 Muse = 31 halaman SPA berat; terukur 12 tab stub =
 * 12 view hidup, pohon proses ~1,9 GB). Sekarang view latar hidup
 * dibatasi MAX_LIVE_BACKGROUND_TABS: yang paling lama tidak aktif
 * ditidurkan (view di-destroy, tab + sesi login tetap, klik untuk
 * bangun). Tab aktif dan tab yang sedang bekerja (Group Room
 * kirim/panen, render — busyUntil) tidak pernah ditidurkan.
 * Pengaturan Tab Tidur = Mati (0) tetap dihormati: tanpa batas. */
let backgroundSleepTimer = null;
/* v1.5.40: jadwalkan peniduran tab latar tepat sesudah grace
 * berakhir, tanpa timer berkala berat (satu timeout, unref). */
function scheduleBackgroundSleep() {
  if (backgroundSleepTimer) return;
  backgroundSleepTimer = setTimeout(() => { backgroundSleepTimer = null; enforceLiveTabCap(); }, BACKGROUND_SLEEP_GRACE_MS + 250);
  if (backgroundSleepTimer && typeof backgroundSleepTimer.unref === 'function') backgroundSleepTimer.unref();
}
function enforceLiveTabCap() {
  if (!sleepMinutes || sleepMinutes <= 0) return 0;
  const now = Date.now();
  const live = [...views.entries()]
    .filter(([id, tab]) => id !== activeTabId && tab.view && !tab.sleeping && !(tab.busyUntil && tab.busyUntil > now) && !(tab.activeDownloads > 0))
    .sort((a, b) => (a[1].lastActiveAt || 0) - (b[1].lastActiveAt || 0));
  let slept = 0;
  while (live.length > MAX_LIVE_BACKGROUND_TABS) {
    const [id, tab] = live[0];
    /* Grace singkat: tab yang baru ditinggal (<12 detik) belum
     * ditidurkan; timer scheduleBackgroundSleep menidurkannya
     * begitu grace lewat. Tab sibuk/unduhan sudah disaring. */
    if (now - (tab.lastActiveAt || 0) < BACKGROUND_SLEEP_GRACE_MS) { scheduleBackgroundSleep(); break; }
    live.shift();
    const r = sleepTab(id);
    if (r && r.slept) slept += 1;
  }
  return slept;
}

/* Pemeriksaan berkala: tab yang tidak aktif lebih lama dari batas
 * tidur otomatis. Tab aktif tidak pernah ditidurkan. */
function checkTabSleep() {
  if (!mainWindow || mainWindow.isDestroyed()) return;
  if (!sleepMinutes || sleepMinutes <= 0) return;
  const limitMs = sleepMinutes * 60 * 1000;
  const now = Date.now();
  for (const [tabId, tab] of views) {
    if (tabId === activeTabId || tab.sleeping || !tab.view) continue;
    if (tab.busyUntil && tab.busyUntil > now) continue; /* v1.1.49: sedang kirim/panen/render */
    if (tab.activeDownloads > 0) continue; /* v1.5.40: unduhan aktif tidak ditidurkan */
    if (tab.throttling === false) setTabThrottling(tab, true); /* v1.1.60: kerja selesai, hemat lagi */
    const idleMs = now - (tab.lastActiveAt || now);
    if (idleMs >= limitMs) sleepTab(tabId);
  }
  enforceLiveTabCap();
}
function startSleepTimer() {
  if (sleepTimer) return;
  sleepTimer = setInterval(checkTabSleep, SLEEP_CHECK_MS);
  if (sleepTimer && typeof sleepTimer.unref === 'function') sleepTimer.unref();
}

async function openViewer({ serviceId, accountId, name, url, proxy }) {
  proxy = proxyForService(serviceId, proxy); /* v1.5.41: non-AI direct */
  if (!mainWindow) return { ok: false, error: 'Jendela utama belum siap.' };
  if (!serviceId || !accountId || !url) return { ok: false, error: 'Data akun tidak lengkap.' };
  let target;
  try {
    target = new URL(url);
  } catch (err) {
    return { ok: false, error: 'URL layanan tidak valid.' };
  }
  if (target.protocol !== 'https:') return { ok: false, error: 'Hanya URL https yang diizinkan.' };
  /* v1.5.50: buka akun Gmail = langsung kotak masuk. */
  const gmailInbox = gmailInboxRedirect(serviceId, target.toString());
  if (gmailInbox) target = new URL(gmailInbox);

  const tabId = tabIdFor(serviceId, accountId);
  // Akun yang sama sudah terbuka: aktifkan tab lamanya, jangan duplikat.
  if (views.has(tabId)) {
    const existing = views.get(tabId);
    /* v1.5.50: tab Gmail lama nyangkut landing/root = alihkan ke
     * kotak masuk saat dibuka lagi (tidur: wakeTab memuatnya). */
    const stuckInbox = gmailInboxRedirect(serviceId, existing.currentUrl || existing.url);
    if (stuckInbox) {
      existing.url = stuckInbox;
      existing.currentUrl = stuckInbox;
      if (existing.view && !existing.sleeping) {
        try { existing.view.webContents.loadURL(stuckInbox); } catch (err) { /* abaikan */ }
      }
    }
    /* v1.1.50: tab peserta Group Room yang tersembunyi dimunculkan
     * hanya saat user sendiri membuka akunnya (Buka Akun / BUKA). */
    existing.hidden = false;
    existing.name = name || existing.name;
    existing.proxy = proxy;
    // Terapkan ulang proxy akun ini (mis. baru diubah di modal Edit).
    await applyProxy(existing.partition, proxy);
    await activateTab(tabId);
    return { ok: true, tabId, partition: existing.partition, existing: true };
  }

  const partition = partitionFor(serviceId, accountId);
  hardenSession(partition);
  // Proxy diterapkan ke partition akun INI SAJA, sebelum halaman dimuat.
  await applyProxy(partition, proxy);
  const tab = {
    tabId,
    view: null,
    serviceId,
    accountId,
    name,
    url: target.toString(),
    partition,
    title: name,
    currentUrl: target.toString(),
    proxy: proxy || null,
    /* v1.1.32: Tab Tidur — kapan terakhir aktif + sedang tidur/tidak. */
    lastActiveAt: Date.now(),
    sleeping: false,
    sleepAt: null,
  };
  views.set(tabId, tab);
  createViewForTab(tab);

  await activateTab(tabId);
  preconnectOrigin(partition, target.toString());
  tab.view.webContents.loadURL(target.toString());

  return { ok: true, tabId, partition, existing: false };
}

let browserTabCounter = 0;
/**
 * Tab browser internal (v1.1, pengganti "Buka di Chrome" eksternal).
 * Membuka URL sebagai tab BARU di dalam aplikasi, memakai partition
 * yang diberikan — partition akun yang sama (sesi login tetap sama)
 * atau 'persist:browser' untuk tab dari New Tab kosong.
 * TIDAK PERNAH melempar ke browser luar. Partition akun Muse/Gmail
 * tidak pernah dicampur dengan partition browser umum.
 */
async function openBrowserTab({ url, partition, name, serviceId, accountId, proxy, notify, background }) {
  proxy = proxyForService(serviceId, proxy); /* v1.5.41: tab anak non-AI direct */
  if (!mainWindow) return { ok: false, error: 'Jendela utama belum siap.' };
  if (!url) return { ok: false, error: 'URL tidak ada.' };
  let target;
  try {
    target = new URL(url);
  } catch (err) {
    return { ok: false, error: 'URL tidak valid.' };
  }
  if (target.protocol !== 'https:') return { ok: false, error: 'Hanya URL https yang diizinkan.' };
  /* v1.5.50: tab anak dari akun Gmail ke landing Gmail = kotak masuk. */
  const gmailInboxChild = gmailInboxRedirect(serviceId, target.toString());
  if (gmailInboxChild) target = new URL(gmailInboxChild);
  const safePartition = /^persist:[a-zA-Z0-9_-]+$/.test(String(partition || ''))
    ? String(partition)
    : 'persist:browser';
  // Tab browser dari akun memakai proxy akun itu; tab dari New Tab
  // kosong memakai direct (applyProxy tanpa proxy = direct).
  hardenSession(safePartition);
  await applyProxy(safePartition, proxy);
  browserTabCounter += 1;
  const tabId = `tab-browser-${browserTabCounter}`;
  const tab = {
    tabId,
    view: null,
    serviceId: serviceId || 'browser',
    accountId: accountId || 'browser',
    name: name || target.hostname,
    url: target.toString(),
    partition: safePartition,
    title: name || target.hostname,
    currentUrl: target.toString(),
    isBrowser: true,
    /* v1.1.32: proxy disimpan supaya tab tidur bisa dibangunkan
     * dengan proxy yang sama; lastActiveAt/sleeping untuk Tab Tidur. */
    proxy: proxy || null,
    lastActiveAt: Date.now(),
    sleeping: false,
    sleepAt: null,
  };
  views.set(tabId, tab);
  createViewForTab(tab);
  /* v1.1.45: Ctrl+klik = tab latar, tidak merebut tampilan. */
  if (!background) await activateTab(tabId); else scheduleBackgroundSleep(); /* v1.5.40: tab latar baru tidur sesudah grace kecuali sibuk/unduhan */
  preconnectOrigin(safePartition, target.toString());
  tab.view.webContents.loadURL(target.toString());
  /* v1.1.29: tab yang dibuat dari main (tautan luar dari tab akun)
   * harus muncul di tab strip renderer — kirim event tab-opened.
   * Tab dari IPC renderer (openBrowserTabInternal) tidak perlu
   * (renderer sudah membuat tab-nya dari jawaban IPC). */
  if (notify && mainWindow) {
    try {
      mainWindow.webContents.send('viewer:tab-opened', {
        tabId, name: tab.name, url: target.toString(), title: tab.title,
        serviceId: tab.serviceId, accountId: tab.accountId, isBrowser: true,
        background: !!background,
      });
    } catch (err) {
      console.error('[viewer] gagal mengirim tab-opened:', err.message);
    }
  }
  return { ok: true, tabId, partition: safePartition };
}

/** Ambil tab dari payload: { tabId } atau string tabId, atau tab aktif. */
function resolveTab(payload) {
  if (typeof payload === 'string' && views.has(payload)) return { tabId: payload, tab: views.get(payload) };
  if (payload && typeof payload === 'object' && payload.tabId && views.has(payload.tabId)) {
    return { tabId: payload.tabId, tab: views.get(payload.tabId) };
  }
  if (activeTabId && views.has(activeTabId)) return { tabId: activeTabId, tab: views.get(activeTabId) };
  return { tabId: null, tab: null };
}

/* ------------------------------------------------------------------ */
/*  IPC                                                                */
/* ------------------------------------------------------------------ */

ipcMain.handle('store:load', () => loadStore());

ipcMain.handle('store:save', (_event, data) => {
  if (!data || typeof data !== 'object') throw new Error('Data tidak valid.');
  /* v1.1.32: pengaturan Tab Tidur ikut tersimpan — perbarui nilai
   * timer di memori supaya tidak perlu restart aplikasi. */
  if (data.settings && data.settings.tabSleepMinutes != null) sleepMinutes = clampSleepMinutes(data.settings.tabSleepMinutes);
  const saved = saveStore(data);
  /* v1.5.27: perubahan data = auto sinkron terenkripsi (kalau aktif). */
  try { syncMarkLocalChanged(); } catch (err) { /* status jujur di menu Sinkronisasi */ }
  return saved;
});


/* v1.5.27: Sinkronisasi + Pengelola Sandi. */
ipcMain.handle('sync:status', () => syncStatus());
ipcMain.handle('sync:create-vault', (_event, payload) => {
  const master = String(payload && payload.masterPassword || '') || crypto.randomBytes(32).toString('base64');
  if (syncVaultExists()) { syncEnsureUnlocked(); return syncKey ? { ok: true, status: syncStatus() } : { ok: false, legacyNeedMaster: true, error: 'Brankas lama perlu dibuka sekali dengan kata sandi utama.' }; }
  if (!syncDeviceSecretSave(master)) return { ok: false, error: 'Enkripsi perangkat (safeStorage) tidak tersedia — brankas tidak dibuat plaintext.' };
  const fileObj = syncVault.encryptPayload({ entries: [] }, master);
  fs.mkdirSync(path.dirname(syncVaultPath()), { recursive: true });
  fs.writeFileSync(syncVaultPath(), JSON.stringify(fileObj, null, 2), 'utf8');
  const opened = syncVault.decryptPayload(fileObj, master);
  syncKey = opened.key; syncSalt = opened.salt; syncEntries = [];
  syncMarkLocalChanged();
  return { ok: true, status: syncStatus() };
});
ipcMain.handle('sync:unlock', (_event, payload) => {
  const master = String(payload && payload.masterPassword || '');
  if (!syncVaultExists()) { syncEnsureUnlocked(); return { ok: !!syncKey, status: syncStatus() }; }
  try {
    const fileObj = JSON.parse(fs.readFileSync(syncVaultPath(), 'utf8'));
    const opened = syncVault.decryptPayload(fileObj, master);
    syncKey = opened.key; syncSalt = opened.salt;
    syncEntries = Array.isArray(opened.payload.entries) ? opened.payload.entries : [];
    if (syncMergeDuplicates() > 0) syncPersistVault();
    syncDeviceSecretSave(master); syncLegacyNeedMaster = false;
  } catch (err) {
    return { ok: false, error: String(err && err.message || err) };
  }
  syncScheduleAuto();
  return { ok: true, status: syncStatus() };
});

/* v1.5.48: lupa kata sandi utama — arsipkan brankas lama
 * terenkripsi, mulai brankas baru kunci perangkat. Guard +
 * urutan aman ada di syncStartFreshVault. */
ipcMain.handle('sync:start-fresh-vault', () => {
  try { return syncStartFreshVault(); }
  catch (err) { return { ok: false, error: String(err && err.message || err) }; }
});
ipcMain.handle('sync:recovery-setup', (_event, payload) => {
  syncEnsureUnlocked();
  if (!syncKey || !syncSalt) return { ok: false, error: 'Buka brankas dulu, baru tunjuk Gmail pemulihan.' };
  const store = loadStore();
  const account = (Array.isArray(store.accounts) ? store.accounts : [])
    .find((a) => a && a.serviceId === 'gmail' && a.id === String(payload && payload.accountId || ''));
  if (!account) return { ok: false, error: 'Pilih akun Gmail yang sudah terdaftar di AkunHub.' };
  const email = String(account.email || '').trim();
  if (!/@(gmail|googlemail)\.com$/i.test(email)) return { ok: false, error: 'Akun Gmail terpilih belum ada alamat Gmail lengkapnya di label akun.' };
  const secret = syncDeviceSecretLoad();
  if (!secret) return { ok: false, error: 'Rahasia brankas tidak ketemu — buka brankas sekali dulu.' };
  if (!safeStorage.isEncryptionAvailable()) return { ok: false, error: 'Enkripsi perangkat tidak tersedia — pemulihan tidak dibuat plaintext.' };
  const { recoveryKey, wrapped } = syncVault.wrapRecoverySecret(secret);
  syncRecoverySave({
    email, accountId: account.id, wrapped,
    keyEncrypted: safeStorage.encryptString(recoveryKey).toString('base64'),
    createdAt: new Date().toISOString(),
  });
  return { ok: true, status: syncStatus() };
});
ipcMain.handle('sync:recovery-send', async () => {
  const rec = syncRecoveryLoad();
  if (!rec || !rec.wrapped) return { ok: false, error: 'Gmail pemulihan belum ditunjuk — tanpa itu brankas lama tidak bisa dibuka lewat kode.' };
  const code = String(crypto.randomInt(0, 1000000)).padStart(6, '0');
  const salt = crypto.randomBytes(16).toString('hex');
  rec.codeHash = syncVault.hashRecoveryCode(code, salt);
  rec.codeSalt = salt;
  rec.expiresAt = Date.now() + 10 * 60 * 1000;
  rec.attempts = 0;
  syncRecoverySave(rec);
  const sent = await syncRecoverySendGmail(rec, code);
  if (!sent.ok) {
    delete rec.codeHash; delete rec.codeSalt; delete rec.expiresAt; delete rec.attempts;
    syncRecoverySave(rec);
    return { ok: false, error: sent.error || 'Kode gagal dikirim.' };
  }
  return { ok: true, email: rec.email };
});
ipcMain.handle('sync:recovery-verify', (_event, payload) => {
  const rec = syncRecoveryLoad();
  if (!rec || !rec.wrapped) return { ok: false, error: 'Gmail pemulihan belum ditunjuk — brankas lama tidak bisa dibuka lewat kode.' };
  const check = syncVault.recoveryCodeValid(rec, String(payload && payload.code || '').trim());
  if (!check.ok) {
    rec.attempts = Number(rec.attempts || 0) + 1;
    if (rec.attempts >= 5) { delete rec.codeHash; delete rec.codeSalt; delete rec.expiresAt; }
    syncRecoverySave(rec);
    return { ok: false, error: check.error };
  }
  try {
    const recoveryKey = safeStorage.decryptString(Buffer.from(rec.keyEncrypted, 'base64'));
    const secret = syncVault.unwrapRecoverySecret(rec.wrapped, recoveryKey);
    const opened = syncVault.decryptPayload(JSON.parse(fs.readFileSync(syncVaultPath(), 'utf8')), secret);
    syncKey = opened.key; syncSalt = opened.salt;
    syncEntries = Array.isArray(opened.payload.entries) ? opened.payload.entries : [];
    delete rec.codeHash; delete rec.codeSalt; delete rec.expiresAt; delete rec.attempts;
    const newMaster = String(payload && payload.newMasterPassword || '');
    if (newMaster) {
      const fileObj = syncVault.encryptPayload({ entries: syncEntries }, newMaster);
      fs.writeFileSync(syncVaultPath(), JSON.stringify(fileObj, null, 2), 'utf8');
      const reopened = syncVault.decryptPayload(fileObj, newMaster);
      syncKey = reopened.key; syncSalt = reopened.salt;
      syncDeviceSecretSave(newMaster);
      const wrap = syncVault.wrapRecoverySecret(newMaster);
      rec.wrapped = wrap.wrapped;
      rec.keyEncrypted = safeStorage.encryptString(wrap.recoveryKey).toString('base64');
    } else {
      syncDeviceSecretSave(secret);
    }
    syncRecoverySave(rec);
    syncLegacyNeedMaster = false;
    syncScheduleAuto();
    return { ok: true, status: syncStatus() };
  } catch (err) {
    return { ok: false, error: String(err && err.message || err) };
  }
});
ipcMain.handle('sync:lock', () => ({ ok: true, status: syncStatus() })); /* v1.5.46 kunci perangkat: tidak ada kunci manual */
ipcMain.handle('sync:save-entry', (_event, payload) => {
  try {
    syncRequireUnlocked();
    const input = payload || {};
    const existing = input.id ? syncEntries.find((e) => e.id === input.id) : null;
    if (input.id && !existing) return { ok: false, error: 'Login tersimpan itu tidak ketemu.' };
    const entry = syncCleanEntry(input, existing);
    if (!entry.username && !entry.gmail) return { ok: false, error: 'Isi username atau Gmail dulu.' };
    if (!entry.password) return { ok: false, error: 'Isi password dulu.' };
    if (existing) syncEntries = syncEntries.map((e) => (e.id === entry.id ? entry : e));
    else syncEntries.push(entry);
    const mergedCount = syncMergeDuplicates();
    syncPersistVault();
    syncMarkLocalChanged();
    return { ok: true, merged: mergedCount, entry: syncVault.publicEntry(entry), status: syncStatus() };
  } catch (err) { return { ok: false, error: String(err && err.message || err) }; }
});
ipcMain.handle('sync:delete-entry', (_event, payload) => {
  try {
    syncRequireUnlocked();
    const id = String(payload && payload.id || '');
    const before = syncEntries.length;
    syncEntries = syncEntries.filter((e) => e.id !== id);
    if (syncEntries.length === before) return { ok: false, error: 'Login tersimpan itu tidak ketemu.' };
    syncPersistVault();
    syncMarkLocalChanged();
    return { ok: true, status: syncStatus() };
  } catch (err) { return { ok: false, error: String(err && err.message || err) }; }
});
/* Tampilkan/Salin: password hanya keluar sesudah brankas dibuka dan
 * user menekan tombolnya sendiri. Tidak dicatat di log. */
ipcMain.handle('sync:reveal', (_event, payload) => {
  try {
    syncRequireUnlocked();
    const e = syncEntries.find((x) => x.id === String(payload && payload.id || ''));
    if (!e) return { ok: false, error: 'Login tersimpan itu tidak ketemu.' };
    return { ok: true, password: e.password };
  } catch (err) { return { ok: false, error: String(err && err.message || err) }; }
});
ipcMain.handle('sync:pick-folder', async () => {
  const r = await dialog.showOpenDialog(mainWindow, {
    title: 'Pilih folder sinkron (mis. folder Google Drive di PC ini)',
    properties: ['openDirectory', 'createDirectory'],
  });
  if (r.canceled || !r.filePaths[0]) return { ok: false, canceled: true };
  syncConfigSave({ folder: r.filePaths[0] });
  return { ok: true, folder: r.filePaths[0], status: syncStatus() };
});
ipcMain.handle('sync:set-config', (_event, payload) => {
  const patch = {};
  if (payload && payload.enabled != null) patch.enabled = !!payload.enabled;
  if (payload && payload.autoSync != null) patch.autoSync = !!payload.autoSync;
  if (payload && typeof payload.folder === 'string') patch.folder = payload.folder;
  syncConfigSave(patch);
  if (patch.enabled) syncScheduleAuto();
  return { ok: true, status: syncStatus() };
});
ipcMain.handle('sync:now', async () => {
  const r = await syncNow();
  return { ...r, status: syncStatus() };
});
ipcMain.handle('sync:restore', async (_event, payload) => {
  const master = String(payload && payload.masterPassword || '') || syncDeviceSecretLoad();
  if (!master) return { ok: false, error: 'File pulihan ini berkunci kata sandi utama lama — masukkan sekali untuk memulihkan.' };
  const c = syncConfigLoad();
  let file = c.folder ? path.join(c.folder, SYNC_FILE_NAME) : '';
  if (!file || !fs.existsSync(file)) {
    const r = await dialog.showOpenDialog(mainWindow, {
      title: 'Pilih file sinkronisasi AkunHub terenkripsi',
      filters: [{ name: 'Sinkronisasi AkunHub', extensions: ['json'] }],
      properties: ['openFile'],
    });
    if (r.canceled || !r.filePaths[0]) return { ok: false, canceled: true };
    file = r.filePaths[0];
  }
  let opened;
  try {
    opened = syncVault.decryptPayload(JSON.parse(fs.readFileSync(file, 'utf8')), master);
  } catch (err) {
    return { ok: false, error: String(err && err.message || err) };
  }
  const data = opened.payload || {};
  if (!data.store || !Array.isArray(data.store.accounts)) {
    return { ok: false, error: 'Isi file sinkronisasi tidak lengkap (daftar akun tidak ada).' };
  }
  /* Cadangan data sekarang dulu — pulihkan tidak menghapus diam-diam. */
  const stamp = new Date().toISOString().replace(/[:.]/g, '-');
  const backupDir = path.join(app.getPath('userData'), 'cadangan-sinkronisasi-' + stamp);
  fs.mkdirSync(backupDir, { recursive: true });
  if (fs.existsSync(storePath())) fs.copyFileSync(storePath(), path.join(backupDir, 'accounts.json'));
  if (syncVaultExists()) fs.copyFileSync(syncVaultPath(), path.join(backupDir, 'brankas-login.terenkripsi.json'));
  saveStore(data.store);
  syncKey = opened.key; syncSalt = opened.salt;
  syncEntries = Array.isArray(data.entries) ? data.entries : [];
  syncMergeDuplicates();
  syncPersistVault();
  syncDeviceSecretSave(master); syncLegacyNeedMaster = false;
  syncConfigSave({ lastSyncAt: new Date().toISOString(), lastError: '', localUpdatedAt: new Date().toISOString() });
  return { ok: true, backupDir, accountCount: data.store.accounts.length, entryCount: syncEntries.length, status: syncStatus() };
});
/* Impor dari Chrome: file CSV ekspor sandi dibaca lokal saja, tidak
 * diunggah ke mana pun, password tidak ditampilkan/dicatat. */
ipcMain.handle('sync:import-chrome', async (_event, payload) => {
  try { syncRequireUnlocked(); } catch (err) { return { ok: false, error: String(err.message || err) }; }
  const r = await dialog.showOpenDialog(mainWindow, {
    title: 'Pilih file CSV ekspor sandi Chrome',
    filters: [{ name: 'CSV ekspor sandi Chrome', extensions: ['csv'] }],
    properties: ['openFile'],
  });
  if (r.canceled || !r.filePaths[0]) return { ok: false, canceled: true };
  let parsed;
  try {
    parsed = syncVault.parseChromeCsv(fs.readFileSync(r.filePaths[0], 'utf8'));
  } catch (err) {
    return { ok: false, error: String(err && err.message || err) };
  }
  const store = loadStore();
  const services = syncServicesAll(store);
  let imported = 0; let matched = 0; let updated = 0;
  for (const raw of parsed.entries) {
    const m = syncVault.matchAccount(raw, store.accounts || [], services);
    const svc = services.find((s) => s.id === m.serviceId);
    const entry = syncCleanEntry({
      accountId: m.accountId,
      serviceId: m.serviceId,
      site: raw.site || (svc ? svc.name : syncVault.hostOf(raw.url)),
      url: raw.url, username: raw.username, gmail: raw.gmail, note: raw.note, password: raw.password,
    }, null);
    /* Duplikat nama vs Gmail lengkap di kelompok sama = akun sama,
     * digabung ke entri/akun AkunHub yang sudah ada, tidak dobel. */
    const dup = syncEntries.find((e) => syncVault.groupKeyOfEntry(e) === syncVault.groupKeyOfEntry(entry)
      && [e.gmail, e.username].some((v) => [entry.gmail, entry.username]
        .some((w) => syncVault.identitiesEquivalent(v, w))));
    if (dup) {
      entry.id = dup.id;
      syncEntries = syncEntries.map((e) => (e.id === dup.id ? entry : e));
      updated += 1;
    } else {
      syncEntries.push(entry);
      imported += 1;
    }
    if (m.accountId) matched += 1;
  }
  const mergedCount = syncMergeDuplicates();
  syncPersistVault();
  syncMarkLocalChanged();
  /* v1.5.51 Mode Gali: CSV ekspor isinya password plaintext —
   * sesudah impor berhasil file-nya dihapus aplikasi. Gagal
   * menghapus dilaporkan jujur supaya user menghapus manual.
   * Sumber sinkron (email pemilik daftar) hanya dicatat sebagai
   * riwayat impor di renderer, tidak masuk brankas. */
  let csvDeleted = false; let csvDeleteError = '';
  try { fs.unlinkSync(r.filePaths[0]); csvDeleted = true; }
  catch (err) { csvDeleteError = String((err && err.code) || (err && err.message) || err); }
  return {
    ok: true, imported, updated, matched, merged: mergedCount,
    total: parsed.entries.length, skipped: parsed.skipped,
    fileName: path.basename(r.filePaths[0]),
    csvDeleted, csvDeleteError,
    source: String((payload && payload.source) || '').trim(),
    status: syncStatus(),
  };
});
ipcMain.handle('sync:export-encrypted', async () => {
  try { syncRequireUnlocked(); } catch (err) { return { ok: false, error: String(err.message || err) }; }
  const r = await dialog.showSaveDialog(mainWindow, {
    title: 'Ekspor terenkripsi',
    defaultPath: SYNC_FILE_NAME,
    buttonLabel: 'Ekspor',
    filters: [{ name: 'Sinkronisasi AkunHub', extensions: ['json'] }],
  });
  if (r.canceled || !r.filePath) return { ok: false, canceled: true };
  const fileObj = syncVault.encryptPayloadWithKey(syncPayloadNow(), syncKey, syncSalt);
  fs.writeFileSync(r.filePath, JSON.stringify(fileObj, null, 2), 'utf8');
  return { ok: true, file: r.filePath };
});
/* Isi login tersimpan: hanya domain+akun yang cocok, user tetap
 * menekan tombol login layanannya sendiri. Password jalan dari main
 * langsung ke halaman akun itu, tidak lewat renderer. */

/* v1.5.46: isi otomatis login tersimpan semua akun. Hanya akun+
 * domain cocok, kolom sandi kosong, tanpa submit otomatis. */
async function syncAutoFillTab(tab) {
  if (!tab || !tab.view || tab.hidden || !tab.accountId || !syncKey) return;
  const store = loadStore();
  const account = (store.accounts || []).find((a) => a.id === tab.accountId);
  if (!account) return;
  const entry = syncEntries.find((e) => e.accountId && e.accountId === tab.accountId)
    || syncEntries.find((e) => e.serviceId === tab.serviceId && String(account.email || '').trim()
      && [e.gmail, e.username].some((v) => syncVault.identitiesEquivalent(v, account.email)));
  if (!entry || !entry.password) return;
  const pageUrl = tab.view.webContents.getURL();
  if (!syncVault.autofillAllowed(entry, pageUrl, syncServicesAll(store))) return;
  const script = `(function(){
    var user = ${JSON.stringify(entry.gmail || entry.username || '')};
    var pass = ${JSON.stringify(entry.password || '')};
    function setVal(el, v){ if(!el||!v||el.value) return false;
      var d=Object.getOwnPropertyDescriptor(el.constructor.prototype,'value');
      if(d&&d.set)d.set.call(el,v); else el.value=v;
      el.dispatchEvent(new Event('input',{bubbles:true}));
      el.dispatchEvent(new Event('change',{bubbles:true})); return true; }
    function visible(el){ var r=el.getBoundingClientRect(),st=getComputedStyle(el);
      return r.width>0&&r.height>0&&st.display!=='none'&&st.visibility!=='hidden'&&!el.disabled&&!el.readOnly; }
    var inputs=Array.prototype.slice.call(document.querySelectorAll('input')).filter(visible);
    var passEl=inputs.filter(function(el){return el.type==='password';})[0]||null;
    if(!passEl) return false;
    var userEl=inputs.filter(function(el){ var t=(el.type||'text').toLowerCase();
      if(['password','hidden','checkbox','radio','submit','button','file','search'].indexOf(t)>=0)return false;
      var hint=((el.name||'')+' '+(el.id||'')+' '+(el.autocomplete||'')+' '+(el.placeholder||'')).toLowerCase();
      return t==='email'||/user|email|login|phone|akun|nama/.test(hint); })[0]||null;
    setVal(userEl,user); return setVal(passEl,pass);
  })()`;
  await tab.view.webContents.executeJavaScript(script, true);
}
ipcMain.handle('sync:autofill', async (_event, payload) => {
  try { syncRequireUnlocked(); } catch (err) { return { ok: false, error: String(err.message || err) }; }
  const { tabId, tab } = resolveTab(payload || {});
  if (!tab || !tab.view) return { ok: false, error: 'Tab akun belum terbuka.' };
  const accountId = String(payload && payload.accountId || tab.accountId || '');
  const serviceId = String(payload && payload.serviceId || tab.serviceId || '');
  const store = loadStore();
  const account = (store.accounts || []).find((a) => a.id === accountId);
  const entry = syncEntries.find((e) => e.accountId && e.accountId === accountId)
    || syncEntries.find((e) => e.serviceId === serviceId && account && String(account.email || '').trim()
      && [e.gmail, e.username].some((v) => syncVault.identitiesEquivalent(v, account.email)));
  if (!entry) return { ok: false, error: 'Belum ada login tersimpan untuk akun ini — simpan dulu di menu Sinkronisasi.' };
  const pageUrl = tab.view.webContents.getURL();
  if (!syncVault.autofillAllowed(entry, pageUrl, syncServicesAll(store))) {
    return { ok: false, error: 'Domain halaman ini tidak cocok dengan login tersimpan akun ini — tidak diisi demi keamanan.' };
  }
  const script = `(function(){
    var user = ${JSON.stringify(entry.gmail || entry.username || '')};
    var pass = ${JSON.stringify(entry.password || '')};
    function setVal(el, v){
      if (!el || !v) return false;
      var proto = el.constructor && el.constructor.prototype;
      var desc = proto && Object.getOwnPropertyDescriptor(proto, 'value');
      if (desc && desc.set) desc.set.call(el, v); else el.value = v;
      el.dispatchEvent(new Event('input', { bubbles: true }));
      el.dispatchEvent(new Event('change', { bubbles: true }));
      return true;
    }
    function visible(el){
      if (!el) return false;
      var r = el.getBoundingClientRect();
      var st = getComputedStyle(el);
      return r.width > 0 && r.height > 0 && st.display !== 'none' && st.visibility !== 'hidden' && !el.disabled && !el.readOnly;
    }
    var inputs = Array.prototype.slice.call(document.querySelectorAll('input')).filter(visible);
    var passEl = inputs.filter(function(el){ return el.type === 'password'; })[0] || null;
    var userEl = inputs.filter(function(el){
      var t = (el.type || 'text').toLowerCase();
      if (['password','hidden','checkbox','radio','submit','button','file','search'].indexOf(t) >= 0) return false;
      var hint = ((el.name || '') + ' ' + (el.id || '') + ' ' + (el.autocomplete || '') + ' ' + (el.placeholder || '')).toLowerCase();
      return t === 'email' || /user|email|login|phone|akun|nama/.test(hint);
    })[0] || inputs.filter(function(el){ return ['text','email','tel'].indexOf((el.type || 'text').toLowerCase()) >= 0; })[0] || null;
    var filledUser = setVal(userEl, user);
    var filledPass = setVal(passEl, pass);
    if (passEl && filledPass) passEl.focus(); else if (userEl && filledUser) userEl.focus();
    return { filledUser: filledUser, filledPass: filledPass };
  })()`;
  try {
    const r = await tab.view.webContents.executeJavaScript(script, true);
    if (!r || (!r.filledUser && !r.filledPass)) {
      return { ok: false, error: 'Kolom email/password tidak ketemu di halaman ini — buka halaman login layanannya dulu.' };
    }
    return { ok: true, filledUser: !!r.filledUser, filledPass: !!r.filledPass, tabId };
  } catch (err) {
    return { ok: false, error: 'Gagal mengisi form: ' + String(err && err.message || err) };
  }
});


/* v1.5.27: kandidat login dari viewer-preload + jawaban tawaran. */
ipcMain.on('sync:login-submitted', (event, payload) => {
  try {
    let foundTab = null;
    for (const tab of views.values()) {
      if (tab.view && tab.view.webContents === event.sender) { foundTab = tab; break; }
    }
    if (!foundTab || !foundTab.accountId) return;
    const username = String(payload && payload.username || '').trim();
    const password = String(payload && payload.password || '');
    if (username && !password) {
      syncPendingUsernames.set(foundTab.accountId, { username, at: Date.now() });
      return;
    }
    if (!password) return;
    const remembered = syncPendingUsernames.get(foundTab.accountId);
    const finalUsername = username || (remembered && Date.now() - remembered.at < 300000 ? remembered.username : '');
    if (!finalUsername) return;
    const candidate = {
      accountId: foundTab.accountId,
      serviceId: foundTab.serviceId || '',
      username: finalUsername,
      gmail: /@gmail\.com$/i.test(finalUsername) ? finalUsername : '',
      password,
      url: String(payload && payload.url || ''),
      at: Date.now(),
      offered: false,
    };
    syncPendingLogins.set(candidate.accountId, candidate);
    syncOfferCheck(foundTab, candidate);
  } catch (err) { /* diam: tawaran saja, bukan jalur kritis */ }
});
ipcMain.handle('sync:offer-answer', (_event, payload) => {
  const accountId = String(payload && payload.accountId || '');
  const action = String(payload && payload.action || '');
  if (action === 'never') {
    const c = syncConfigLoad();
    const neverAsk = Array.isArray(c.neverAsk) ? c.neverAsk : [];
    if (!neverAsk.includes(accountId)) neverAsk.push(accountId);
    syncConfigSave({ neverAsk });
    syncPendingLogins.delete(accountId);
    return { ok: true };
  }
  if (action === 'later') {
    syncPendingLogins.delete(accountId);
    return { ok: true };
  }
  if (action === 'save') {
    syncEnsureUnlocked();
    if (!syncKey || !syncSalt) return { ok: false, needUnlock: true, error: 'Brankas lama perlu dibuka sekali, sesudah itu login langsung tersimpan.' };
    try {
      const entry = syncSavePending(accountId);
      return { ok: true, entry: syncVault.publicEntry(entry), status: syncStatus() };
    } catch (err) { return { ok: false, error: String(err && err.message || err) }; }
  }
  return { ok: false, error: 'Pilihan tidak dikenal.' };
});
ipcMain.handle('sync:save-pending', (_event, payload) => {
  try {
    const entry = syncSavePending(String(payload && payload.accountId || ''));
    return { ok: true, entry: syncVault.publicEntry(entry), status: syncStatus() };
  } catch (err) { return { ok: false, error: String(err && err.message || err) }; }
});

ipcMain.handle('app:info', () => ({
  version: APP_VERSION,
  platform: process.platform,
  userDataPath: app.getPath('userData'),
  // v1.1.13: update lewat GitHub Releases (electron-updater).
  // Kalau repo belum disiapkan, update:check mengembalikan pesan jujur.
  updateServer: 'github',
}));

ipcMain.handle('window:minimize', () => {
  // Minimize JENDELA ke taskbar (bukan minimize tab — itu urusan renderer).
  if (mainWindow) mainWindow.minimize();
  return { ok: true };
});

ipcMain.handle('window:maximize-toggle', () => {
  // □ maximize / restore JENDELA (bukan tab). Klik sekali maximize
  // (mengisi layar sampai tepi, bar judul TETAP kelihatan — BUKAN
  // fullscreen F11 yang menyembunyikan bar judul), klik lagi kembali
  // ke ukuran semula. TIDAK PERNAH pakai setFullScreen di sini.
  if (!mainWindow) return { ok: false, error: 'Jendela utama belum siap.' };
  if (mainWindow.isMaximized()) {
    mainWindow.unmaximize();
    try { if (windowedBounds) mainWindow.setBounds(windowedBounds); } catch (err) { /* abaikan */ }
  } else {
    try { saveWindowedBounds(mainWindow.getBounds()); } catch (err) { /* abaikan */ }
    mainWindow.maximize();
  }
  const maximized = mainWindow.isMaximized();
  try { mainWindow.webContents.send('window:maximize-changed', { maximized }); } catch (err) { /* abaikan */ }
  return { ok: true, maximized };
});

ipcMain.handle('window:close', () => {
  /* v1.1.22: × di pojok kanan atas menutup JENDELA (seperti Chrome),
   * bukan tab. Tab ditutup lewat × di tab itu sendiri, Ctrl+W,
   * klik tengah pada tab, atau menu ••• akun. */
  if (mainWindow) mainWindow.close();
  return { ok: true };
});

ipcMain.handle('free-proxy:list', async (_event, payload) => listFreeProxies(payload && payload.country));
ipcMain.handle('free-proxy:availability', async (_event, payload) => checkFreeProxyAvailability(payload && payload.country, payload && payload.countries));
ipcMain.handle('free-proxy:pool', async (_event, payload) => findFreeProxyPool(payload && payload.count, payload && payload.countries, payload && payload.exclude, payload && payload.excludeIps));
ipcMain.handle('free-proxy:warm', async (_event, payload) => warmFreeProxyCache(payload && payload.countries));
ipcMain.handle('free-proxy:stats', async () => ({ ...proxyStats, liveCached: freshLiveProxies().length }));
ipcMain.handle('free-proxy:find', async (_event, payload) => {
  if (!payload || !payload.serviceId || !payload.accountId) throw new Error('Data akun tidak lengkap.');
  if (NON_AI_BUILTIN_SERVICE_IDS.has(String(payload.serviceId))) throw new Error('Proxy/VPN hanya untuk layanan AI dan AI agent.');
  return findFreeProxy(payload.serviceId, payload.accountId, payload.country || '', payload.region || '', payload.exclude || [], payload.excludeIps || []);
});
/* v1.4.8: uji ulang proxy yang sedang aktif (watchdog
 * auto-ganti kandidat). Hanya host:port IP publik yang diterima. */
ipcMain.handle('free-proxy:test', async (_event, payload) => {
  const host = String((payload && payload.host) || '').trim();
  const port = Number(payload && payload.port);
  if (!/^\d{1,3}(\.\d{1,3}){3}$/.test(host) || !(port >= 1 && port <= 65535)) throw new Error('Alamat proxy tidak valid.');
  const hit = await testFreeProxyCandidate(host + ':' + port);
  return hit ? { ok: true, ...hit } : { ok: false };
});

ipcMain.handle('vpn-tunnel:ensure', async () => ensureTunnel());
ipcMain.handle('vpn-tunnel:status', async () => ({ running: !!(tunnelProc && tunnelState.running), port: tunnelState.port, exitIp: tunnelState.exitIp, country: tunnelState.country, countryName: tunnelState.countryName, city: tunnelState.city, error: tunnelState.error }));
ipcMain.handle('vpn:verify-exit', async (_event, payload) => {
  const serviceId = String((payload && payload.serviceId) || '').replace(/[^a-zA-Z0-9_-]/g, '-');
  const accountId = String((payload && payload.accountId) || '').replace(/[^a-zA-Z0-9_-]/g, '-');
  if (!serviceId || !accountId) throw new Error('Data akun tidak lengkap.');
  return verifyExitIp('persist:' + serviceId + '-' + accountId, proxyForService(serviceId, payload && payload.proxy ? payload.proxy : null));
});
ipcMain.handle('shell:open-external', async (_event, payload) => {
  const url = String((payload && payload.url) || '');
  const allowed = (list) => list.some((u) => url === u || url.startsWith(u.split('/').slice(0, 3).join('/') + '/'));
  if (!allowed(VPN_PROVIDER_URLS) && !allowed(DOC_URLS)) throw new Error('URL tidak diizinkan.');
  await shell.openExternal(url);
  return { ok: true };
});

/* ------------------------------------------------------------------ */
/* v1.5.27: Urban extension per profil Chrome — beda IP per akun.     */
/* Satu akun = satu folder profil Chrome sendiri di                   */
/* %APPDATA%/AkunHub/urban-profiles/<accountId>. Extension tidak      */
/* dipasang diam-diam: profil pertama kali hanya membuka halaman      */
/* resmi Urban VPN Proxy di Chrome Web Store untuk user pasang        */
/* sendiri. Hanya profil yang diklik yang dibuka (ringan); membuka    */
/* banyak profil Chrome makan RAM, UI memperingatkan itu.             */
/* ------------------------------------------------------------------ */
function findChromeExe() {
  for (const candidate of urbanProfiles.chromeCandidates(process.env)) {
    try { if (fs.existsSync(candidate)) return candidate; } catch (e) { /* lanjut */ }
  }
  /* Registry App Paths (per-mesin lalu per-user). */
  if (process.platform === 'win32') {
    const { execFileSync } = require('node:child_process');
    for (const hive of ['HKLM', 'HKCU']) {
      try {
        const out = execFileSync('reg.exe', ['query', hive + '\\SOFTWARE\\Microsoft\\Windows\\CurrentVersion\\App Paths\\chrome.exe', '/ve'], { encoding: 'utf8', windowsHide: true, timeout: 4000 });
        const m = out.match(/REG_SZ\s+(.+chrome\.exe)/i);
        if (m && fs.existsSync(m[1].trim())) return m[1].trim();
      } catch (e) { /* Chrome tidak terdaftar di hive ini */ }
    }
  }
  return '';
}
function urbanProfileState(accountId) {
  const dir = urbanProfiles.urbanProfileDir(app.getPath('userData'), accountId);
  if (!dir) return { created: false, dir: '' };
  let created = false;
  try { created = fs.existsSync(path.join(dir, 'Default')); } catch (e) { created = false; }
  return { created, dir };
}
/* v1.5.31: Urban desktop dibuka otomatis saat AkunHub dibuka
 * (sesudah user mengaktifkan sekali di panel). AkunHub hanya
 * MELUNCURKAN aplikasi Urban-nya sekali per sesi aplikasi dan
 * mengecek IP sistem nyata; tombol Connect Urban tidak bisa
 * ditekan dari luar — itu jujur ditulis di UI. Belum terpasang
 * = panduan Cara pasang resmi, tidak memasang diam-diam.
 * Urban aktif HANYA disebut kalau IP sistem terbukti negara
 * tersedia (US/Kanada dulu); IP masih Indonesia/negara tidak
 * tersedia = belum Connect / negara salah. */
function findUrbanDesktopExe() {
  for (const candidate of urbanProfiles.urbanDesktopCandidates(process.env)) {
    try { if (fs.existsSync(candidate)) return candidate; } catch (e) { /* lanjut */ }
  }
  if (process.platform === 'win32') {
    const { execFileSync } = require('node:child_process');
    for (const exeName of ['Urban VPN.exe', 'UrbanVPN.exe', 'urban-vpn.exe']) {
      for (const hive of ['HKLM', 'HKCU']) {
        try {
          const out = execFileSync('reg.exe', ['query', hive + '\\SOFTWARE\\Microsoft\\Windows\\CurrentVersion\\App Paths\\' + exeName, '/ve'], { encoding: 'utf8', windowsHide: true, timeout: 4000 });
          const m = out.match(/REG_SZ\s+(.+\.exe)/i);
          if (m && fs.existsSync(m[1].trim())) return m[1].trim();
        } catch (e) { /* tidak terdaftar di hive ini */ }
      }
    }
  }
  return '';
}
async function systemExitIp() {
  /* IP sistem apa adanya (lewat tunnel Urban kalau Urban
   * tersambung, karena tunnel-nya seluruh Windows). */
  const ipRes = await net.fetch('https://api.ipify.org?format=json', { signal: AbortSignal.timeout(6000) });
  if (!ipRes.ok) throw new Error('cek IP sistem gagal (HTTP ' + ipRes.status + ')');
  const ipData = await ipRes.json();
  const geo = await geoOfExitIp(String(ipData.ip));
  return { exitIp: String(ipData.ip), country: (geo && geo.countryCode) || '', countryName: (geo && geo.country) || '', city: (geo && geo.city) || '' };
}
let urbanDesktopLaunchedThisSession = false;
ipcMain.handle('urban:desktop-status', async () => {
  const exePath = findUrbanDesktopExe();
  let sys = { exitIp: '', country: '', countryName: '', city: '' };
  let sysError = '';
  try { sys = await systemExitIp(); } catch (e) { sysError = e.message; }
  return { ok: true, installed: !!exePath, exePath, launchedThisSession: urbanDesktopLaunchedThisSession, downloadUrl: urbanProfiles.URBAN_DESKTOP_URL, ...sys, sysError };
});
ipcMain.handle('urban:desktop-launch', async () => {
  const exePath = findUrbanDesktopExe();
  if (!exePath) {
    return { ok: false, installed: false, downloadUrl: urbanProfiles.URBAN_DESKTOP_URL, error: 'Urban VPN desktop belum terpasang di PC ini. Pasang dari halaman resmi Urban (tombol Cara pasang), lalu aktifkan lagi.' };
  }
  if (urbanDesktopLaunchedThisSession) return { ok: true, installed: true, alreadyLaunched: true, exePath };
  try {
    const child = spawn(exePath, [], { detached: true, stdio: 'ignore', windowsHide: false });
    child.on('error', () => {});
    child.unref();
    urbanDesktopLaunchedThisSession = true;
  } catch (e) {
    return { ok: false, installed: true, exePath, error: 'Aplikasi Urban tidak bisa dibuka: ' + e.message };
  }
  return { ok: true, installed: true, launched: true, exePath };
});
ipcMain.handle('urban:open-all', async (_event, payload) => {
  /* v1.5.31 tombol "Buka semua profil Urban sekaligus" — hanya
   * sesudah user menekan tombol itu + konfirmasi RAM di UI;
   * tidak pernah membuka semua profil otomatis saat aplikasi
   * dibuka. Profil yang sudah dibuat saja, dibuka bergantian
   * jeda singkat supaya PC tidak kaget. */
  const items = (Array.isArray(payload && payload.items) ? payload.items : []).slice(0, 100);
  const chromePath = findChromeExe();
  if (!chromePath) return { ok: false, opened: 0, error: 'Chrome tidak ditemukan di PC ini.', downloadUrl: urbanProfiles.CHROME_DOWNLOAD_URL };
  let opened = 0; const skipped = [];
  items.forEach((item, i) => {
    const accountId = urbanProfiles.sanitizeAccountId(item && item.accountId);
    if (!accountId || !urbanProfileState(accountId).created) { skipped.push(String((item && item.accountId) || '')); return; }
    const dir = urbanProfiles.urbanProfileDir(app.getPath('userData'), accountId);
    const urls = urbanProfiles.urbanOpenUrls({ serviceUrl: item && item.url, firstRun: false, checkIp: false });
    setTimeout(() => {
      try {
        const child = spawn(chromePath, urbanProfiles.chromeLaunchArgs(dir, urls), { detached: true, stdio: 'ignore', windowsHide: false });
        child.on('error', () => {});
        child.unref();
      } catch (e) { /* profil ini gagal dibuka, yang lain tetap jalan */ }
    }, i * 700);
    opened += 1;
  });
  return { ok: true, opened, skipped };
});
ipcMain.handle('urban:status', async (_event, payload) => {
  const ids = Array.isArray(payload && payload.accountIds) ? payload.accountIds.slice(0, 500) : [];
  const profiles = {};
  let createdCount = 0;
  ids.forEach((id) => {
    const st = urbanProfileState(id);
    profiles[String(id)] = st;
    if (st.created) createdCount += 1;
  });
  const chromePath = findChromeExe();
  return { ok: true, chromeFound: !!chromePath, chromePath, profiles, createdCount };
});
ipcMain.handle('urban:open', async (_event, payload) => {
  const accountId = urbanProfiles.sanitizeAccountId(payload && payload.accountId);
  if (!accountId) return { ok: false, error: 'Data akun tidak lengkap.' };
  const chromePath = findChromeExe();
  if (!chromePath) {
    return { ok: false, chromeFound: false, error: 'Chrome tidak ditemukan di PC ini. Pasang Chrome dulu dari halaman resmi Google, lalu coba lagi.', downloadUrl: urbanProfiles.CHROME_DOWNLOAD_URL };
  }
  const dir = urbanProfiles.urbanProfileDir(app.getPath('userData'), accountId);
  const firstRun = !urbanProfileState(accountId).created;
  try { fs.mkdirSync(dir, { recursive: true }); } catch (e) { return { ok: false, error: 'Folder profil tidak bisa dibuat: ' + e.message }; }
  const urls = urbanProfiles.urbanOpenUrls({
    serviceUrl: payload && payload.url,
    firstRun,
    checkIp: !!(payload && payload.checkIp),
  });
  try {
    const child = spawn(chromePath, urbanProfiles.chromeLaunchArgs(dir, urls), { detached: true, stdio: 'ignore', windowsHide: false });
    child.on('error', () => {});
    child.unref();
  } catch (e) {
    return { ok: false, error: 'Chrome tidak bisa dibuka: ' + e.message };
  }
  return { ok: true, chromeFound: true, firstRun, dir, urls };
});
ipcMain.handle('urban:prepare', async (_event, payload) => {
  /* Centang banyak: hanya menyiapkan folder profil, Chrome
   * tetap dibuka satu-satu pilihan user (ringan). */
  const ids = Array.isArray(payload && payload.accountIds) ? payload.accountIds.slice(0, 500) : [];
  let prepared = 0;
  const failures = [];
  ids.forEach((id) => {
    const dir = urbanProfiles.urbanProfileDir(app.getPath('userData'), id);
    if (!dir) { failures.push(String(id)); return; }
    try { fs.mkdirSync(dir, { recursive: true }); prepared += 1; } catch (e) { failures.push(String(id)); }
  });
  return { ok: failures.length === 0, prepared, failures };
});
ipcMain.handle('urban:delete', async (_event, payload) => {
  /* Hapus profil hanya sesudah konfirmasi eksplisit di UI.
   * Penjaga path: yang dihapus wajib di dalam urban-profiles. */
  const accountId = urbanProfiles.sanitizeAccountId(payload && payload.accountId);
  if (!accountId) return { ok: false, error: 'Data akun tidak lengkap.' };
  const root = path.resolve(urbanProfiles.urbanProfilesRoot(app.getPath('userData')));
  const dir = path.resolve(urbanProfiles.urbanProfileDir(app.getPath('userData'), accountId));
  if (!dir.startsWith(root + path.sep)) return { ok: false, error: 'Folder profil tidak aman, tidak dihapus.' };
  try {
    fs.rmSync(dir, { recursive: true, force: true });
    return { ok: true };
  } catch (e) {
    return { ok: false, error: 'Profil tidak bisa dihapus (mungkin Chrome profil itu masih terbuka, tutup dulu): ' + e.message };
  }
});

/* v1.1.28: layar Providers — tes keterjangkauan, tes endpoint
 * kompatibel, dan Shutdown. */
ipcMain.handle('providers:ping', async (_event, payload) => {
  const url = String((payload && payload.url) || '');
  if (!/^https:\/\//i.test(url)) throw new Error('URL harus diawali https://');
  return pingUrl(url, 8000);
});
ipcMain.handle('providers:test-compatible', async (_event, payload) => {
  if (!payload) throw new Error('Data tidak lengkap.');
  return testCompatible(payload.kind === 'anthropic' ? 'anthropic' : 'openai', payload.baseUrl, payload.apiKey);
});
ipcMain.handle('app:quit', async () => { await stopRouter(); if (bridge) await bridge.stop(); app.quit(); return { ok: true }; });

/* v1.1.35: Router AI lokal — IPC. Token/API key TIDAK PERNAH dikirim
 * ke renderer kecuali lewat router:getToken (saat user meminta tampil
 * atau salin di halaman Endpoint). */
ipcMain.handle('router:getStatus', () => routerPublicStatus());
ipcMain.handle('router:getToken', () => {
  if (!routerCfg || !routerCfg.data || !routerCfg.data.token) return { ok: false, error: 'Token router belum dibuat.' };
  return { ok: true, token: routerCfg.data.token };
});
ipcMain.handle('router:regenerateToken', () => {
  if (!router) return { ok: false, error: 'Router belum diinisialisasi.' };
  const token = router.regenerateToken();
  if (routerCfg && routerCfg.data) { routerCfg.data.token = token; saveRouterConfig(); }
  return { ok: true, token };
});
ipcMain.handle('router:setEnabled', async (_event, payload) => {
  const enabled = !!(payload && payload.enabled);
  if (!routerCfg || !routerCfg.data) return { ok: false, error: 'Config router belum siap.' };
  routerCfg.data.enabled = enabled;
  saveRouterConfig();
  if (enabled) {
    const r = await startRouter();
    return { ok: r.ok, error: r.error || '', status: routerPublicStatus() };
  }
  await stopRouter();
  return { ok: true, status: routerPublicStatus() };
});
ipcMain.handle('router:testProvider', async (_event, payload) => {
  const name = String((payload && payload.name) || '');
  const p = routerCfg && routerCfg.data ? (routerCfg.data.providers || []).find((x) => x.name === name) : null;
  if (!p) return { ok: false, error: 'Provider tidak dikenal: ' + name };
  if (!p.supported) return { ok: false, error: p.supportNote || 'Provider ini tidak didukung router.' };
  const apiKey = payload && typeof payload.apiKey === 'string' && payload.apiKey ? payload.apiKey : p.apiKey;
  if (!apiKey) return { ok: false, error: 'Belum ada API key untuk ' + name + ' — tekan Hubungkan dulu.' };
  if (!router) return { ok: false, error: 'Router belum diinisialisasi.' };
  const r = await router.testProviderModels({ name: p.name, format: p.format, baseUrl: p.baseUrl, apiKey });
  return { ok: !!r.ok, status: r.status || 0, models: Array.isArray(r.models) ? r.models : [], error: r.error || '' };
});
ipcMain.handle('router:saveProviderKey', async (_event, payload) => {
  const name = String((payload && payload.name) || '');
  const apiKey = String((payload && payload.apiKey) || '').trim();
  if (!name || !apiKey) return { ok: false, error: 'Nama provider dan API key wajib diisi.' };
  if (!routerCfg || !routerCfg.data) return { ok: false, error: 'Config router belum siap.' };
  const p = (routerCfg.data.providers || []).find((x) => x.name === name);
  if (!p) return { ok: false, error: 'Provider tidak dikenal: ' + name };
  if (!p.supported) return { ok: false, error: p.supportNote || 'Provider ini tidak didukung router.' };
  if (!router) return { ok: false, error: 'Router belum diinisialisasi.' };
  /* Tes dulu dengan key yang dimasukkan: hanya bila upstream menjawab
   * 200 + daftar model, key disimpan (terenkripsi) + status
   * 'connected'. Bila gagal (401 key salah, 429 kuota, timeout),
   * key TIDAK disimpan sebagai terhubung — hanya lastStatus 'failed'
   * yang dicatat supaya UI jujur. Daftar model kosong pada jawaban
   * 200 tetap disimpan (key valid, belum ada model yang bisa dipakai). */
  const r = await router.testProviderModels({ name: p.name, format: p.format, baseUrl: p.baseUrl, apiKey });
  const now = new Date().toISOString();
  if (r.ok) {
    p.apiKey = apiKey;
    p.models = Array.isArray(r.models) ? r.models : [];
    p.lastStatus = 'connected';
    p.lastTested = now;
    p.enabled = true;
    saveRouterConfig();
    applyRouterProviders();
    return { ok: true, status: r.status || 200, models: p.models, noModels: p.models.length === 0, routerStatus: routerPublicStatus() };
  }
  p.lastStatus = 'failed';
  p.lastTested = now;
  saveRouterConfig();
  return { ok: false, status: r.status || 0, models: [], error: r.error || ('Upstream menjawab HTTP ' + (r.status || '?')) };
});
ipcMain.handle('router:setProviderEnabled', (_event, payload) => {
  const name = String((payload && payload.name) || '');
  const enabled = !!(payload && payload.enabled);
  if (!routerCfg || !routerCfg.data) return { ok: false, error: 'Config router belum siap.' };
  const p = (routerCfg.data.providers || []).find((x) => x.name === name);
  if (!p) return { ok: false, error: 'Provider tidak dikenal: ' + name };
  p.enabled = enabled;
  saveRouterConfig();
  applyRouterProviders();
  return { ok: true, status: routerPublicStatus() };
});
ipcMain.handle('router:getUsage', () => {
  if (!router) return { ok: false, error: 'Router belum diinisialisasi.' };
  try { return { ok: true, usage: router.getUsage() }; }
  catch (e) { return { ok: false, error: e.message }; }
});

ipcMain.handle('viewer:open', async (_event, payload) => openViewer(payload));

ipcMain.handle('viewer:set-proxy', async (_event, payload) => {
  // Ubah proxy tab aktif (dari modal Edit / toggle cepat menu •••):
  // terapkan ke partition tab itu saja, lalu muat ulang halamannya
  // supaya proxy baru dipakai.
  const { tab } = resolveTab(payload);
  if (!tab) return { ok: false, error: 'Tab tidak ditemukan.' };
  const proxy = proxyForService(tab.serviceId, payload && typeof payload === 'object' ? payload.proxy : null);
  const r = await applyProxy(tab.partition, proxy);
  if (!r.ok) return r;
  tab.proxy = proxy || null;
  /* v1.1.32: tab tidur tidak punya view — proxy tersimpan di tab,
   * diterapkan saat tab dibangunkan (wakeTab).
   * v1.5.49: reload hanya kalau aturan proxy benar-benar berubah
   * atau diminta paksa (lepas proxy mati) — dulu applyProxyToOpenTabs
   * me-reload SEMUA tab tiap ronde penjaga walau proxy sama. */
  if (tab.view && (!r.cached || (payload && payload.forceReload))) tab.view.webContents.reload();
  return { ok: true, rules: r.rules };
});

/* v1.1.32: Tab Tidur — tidur manual per tab / semua tab latar. */
ipcMain.handle('viewer:sleep-tab', (_event, tabId) => sleepTab(String(tabId || '')));
ipcMain.handle('viewer:sleep-background', () => sleepBackgroundTabs());

ipcMain.handle('viewer:open-browser-tab', async (_event, payload) => openBrowserTab(payload || {}));

ipcMain.handle('viewer:activate-tab', (_event, tabId) => activateTab(tabId));

ipcMain.handle('viewer:close-tab', (_event, tabId) => closeTab(tabId));

ipcMain.handle('viewer:navigate', (_event, payload) => {
  const { tab } = resolveTab(payload);
  if (!tab) return { ok: false, error: 'Tab tidak ditemukan.' };
  const raw = payload && typeof payload === 'object' ? payload.url : null;
  if (!raw) return { ok: false, error: 'URL tidak ada.' };
  let target;
  try {
    target = new URL(raw);
  } catch (err) {
    return { ok: false, error: 'URL tidak valid.' };
  }
  if (target.protocol !== 'https:') return { ok: false, error: 'Hanya URL https yang diizinkan.' };
  /* v1.5.50: ketik/navigasi landing Gmail di tab Gmail = kotak masuk. */
  const gmailInboxNav = gmailInboxRedirect(tab.serviceId, target.toString());
  if (gmailInboxNav) target = new URL(gmailInboxNav);
  /* v1.1.32: tab tidur tidak punya view — URL baru dicatat, dimuat
   * saat tab dibangunkan. */
  tab.currentUrl = target.toString();
  tab.url = target.toString();
  if (tab.view) tab.view.webContents.loadURL(target.toString());
  return { ok: true };
});

ipcMain.handle('viewer:set-bounds', (_event, top) => {
  const t = Number(top);
  /* v1.5.22: batas atas dilonggarkan — daftar negara/panel VPN
   * dari address bar menggeser halaman tab turun sementara
   * supaya tidak tertutup view native (milih negara macet). */
  if (Number.isFinite(t) && t >= 40 && t <= 4000) viewerTop = Math.round(t);
  applyBoundsToActive();
  return { ok: true, top: viewerTop };
});

ipcMain.handle('viewer:close', () => {
  // Kompatibilitas lama: tutup tab aktif (kalau ada), kalau tidak ada tutup semua.
  if (activeTabId) return closeTab(activeTabId);
  return closeAllTabs();
});

ipcMain.handle('viewer:refresh', (_event, payload) => {
  const { tab } = resolveTab(payload);
  if (tab && tab.view) tab.view.webContents.reload();
  return { ok: true };
});

ipcMain.handle('window:set-zoom', (_event, payload) => {
  /* v1.1.37: zoom UI menu utama = zoom browser beneran di jendela
   * utama (webContents.setZoomFactor): layout reflow dan konten
   * memenuhi jendela di semua level (50–150%). Menggantikan CSS
   * zoom di #homeView (v1.1.36) yang membuat UI menyusut jadi
   * separuh jendela di zoom <100%. Tab strip ikut ter-zoom (bagian
   * renderer utama). Bounds view tab aktif diskalakan ulang lewat
   * applyBoundsToActive (viewerTop px CSS × mainZoomFactor). */
  if (!mainWindow || mainWindow.isDestroyed()) return { ok: false, error: 'Jendela utama belum siap.' };
  const f = Number(payload && payload.factor);
  if (!Number.isFinite(f) || f < 0.5 || f > 1.5) return { ok: false, error: 'Faktor zoom harus 0.5-1.5.' };
  mainZoomFactor = f;
  try { mainWindow.webContents.setZoomFactor(f); } catch (err) { return { ok: false, error: err.message }; }
  applyBoundsToActive();
  return { ok: true, factor: f };
});

ipcMain.handle('viewer:set-zoom', (_event, payload) => {
  /* Zoom isi tab aktif (webview Muse dll): setZoomFactor per
   * WebContents — tidak menyentuh partition/sesi akun mana pun,
   * jadi login tiap akun tetap terpisah. */
  const { tab } = resolveTab(payload);
  if (!tab) return { ok: false, error: 'Tab tidak ditemukan.' };
  /* v1.1.32: tab tidur tidak punya view — zoom diterapkan lagi oleh
   * renderer (applyWebZoom) saat tab dibangunkan. */
  if (!tab.view) return { ok: true, sleeping: true };
  const f = Number(payload && payload.factor);
  if (!Number.isFinite(f) || f < 0.5 || f > 1.5) return { ok: false, error: 'Faktor zoom harus 0.5-1.5.' };
  try { tab.view.webContents.setZoomFactor(f); } catch (err) { return { ok: false, error: err.message }; }
  return { ok: true, factor: f };
});

/* --- Zoom dari dalam akun (v1.1.27) -------------------------------- */
/* Cari tab dari webContents pengirim — dipakai IPC viewer preload
 * (Ctrl+gulir / Ctrl +/- di dalam halaman layanan). */
function tabByWebContents(wc) {
  if (!wc) return null;
  for (const [tabId, tab] of views) {
    if (tab && tab.view && tab.view.webContents === wc) return { tabId, tab };
  }
  return null;
}
/* Ubah faktor zoom view pengirim sebesar satu langkah (0.1 = 10%),
 * batas 0.5–1.5 — SAMA dengan rentang/step zoom dashboard. Faktor
 * dihitung dari getZoomFactor() view itu sendiri supaya tidak bentrok
 * dengan zoomLevel renderer. Setelah diubah, renderer diberitahu lewat
 * 'viewer:zoom-from-view' supaya zoomLevel + label pill ikut berubah
 * (satu sumber kebenaran tetap zoomLevel di renderer). */
function stepViewZoom(sender, dir) {
  const found = tabByWebContents(sender);
  if (!found || !mainWindow || mainWindow.isDestroyed()) return;
  const wc = found.tab.view.webContents;
  const cur = wc.getZoomFactor();
  const next = Math.min(1.5, Math.max(0.5, Math.round((cur + dir * 0.1) * 10) / 10));
  if (next === cur) return; /* sudah di batas — jangan spam renderer */
  try { wc.setZoomFactor(next); } catch (err) { return; }
  mainWindow.webContents.send('viewer:zoom-from-view', { factor: next, tabId: found.tabId });
}
function resetViewZoom(sender) {
  const found = tabByWebContents(sender);
  if (!found || !mainWindow || mainWindow.isDestroyed()) return;
  const wc = found.tab.view.webContents;
  if (wc.getZoomFactor() === 1) return;
  try { wc.setZoomFactor(1); } catch (err) { return; }
  mainWindow.webContents.send('viewer:zoom-from-view', { factor: 1, tabId: found.tabId });
}
ipcMain.on('viewer:zoom-step', (event, dir) => {
  stepViewZoom(event.sender, Number(dir) >= 0 ? 1 : -1);
});
ipcMain.on('viewer:zoom-reset', (event) => {
  resetViewZoom(event.sender);
});
/* v1.1.45: Ctrl+T/Ctrl+W dari dalam halaman akun — viewer-preload
 * meneruskan, main memvalidasi pengirimnya tab yang dikenal, lalu
 * renderer yang membuka/menutup tab (satu sumber kebenaran daftar
 * tab ada di renderer). */
ipcMain.on('viewer:tab-shortcut', (event, action) => {
  if (action !== 'new-tab' && action !== 'close-tab') return;
  if (!tabByWebContents(event.sender)) return;
  if (mainWindow && !mainWindow.isDestroyed()) {
    mainWindow.webContents.send('viewer:tab-shortcut', { action });
  }
});

ipcMain.handle('viewer:back', (_event, payload) => {
  const { tab } = resolveTab(payload);
  if (tab && tab.view && tab.view.webContents.canGoBack()) {
    tab.view.webContents.goBack();
    return { ok: true, wentBack: true };
  }
  return { ok: true, wentBack: false };
});

ipcMain.handle('viewer:go-forward', (_event, payload) => {
  const { tab } = resolveTab(payload);
  if (tab && tab.view && tab.view.webContents.canGoForward()) {
    tab.view.webContents.goForward();
    return { ok: true, wentForward: true };
  }
  return { ok: true, wentForward: false };
});

/* v1.3.5: perbaiki halaman akun ini — cache + service worker
 * partition akun itu saja, login tetap, akun lain tidak disentuh. */
ipcMain.handle('viewer:repair-page', async (_event, payload) => repairAccountPage(payload));

ipcMain.handle('viewer:logout', async (_event, payload) => {
  // Logout SATU akun ini saja: hapus cookie + storage di partition-nya.
  // Akun lain memakai partition lain, jadi tidak terganggu.
  const { tab } = resolveTab(payload);
  if (!tab) return { ok: false, error: 'Tidak ada akun yang sedang dibuka.' };
  const ses = session.fromPartition(tab.partition);
  try {
    await ses.clearStorageData({
      storages: ['cookies', 'localstorage', 'sessionstorage', 'indexdb', 'caches'],
    });
    await ses.clearCache();
    /* v1.1.32: tab tidur tidak punya view — sesi sudah dihapus dari
     * partition; halaman dimuat lagi saat tab dibangunkan. */
    if (tab.view) tab.view.webContents.loadURL(tab.url);
    return { ok: true };
  } catch (err) {
    return { ok: false, error: err.message };
  }
});

ipcMain.handle('viewer:confirm', async (_event, message) => {
  const result = await dialog.showMessageBox(mainWindow, {
    type: 'question',
    buttons: ['Batal', 'Ya, lanjutkan'],
    defaultId: 0,
    cancelId: 0,
    title: 'AkunHub',
    message: String(message || 'Lanjutkan?'),
  });
  return { confirmed: result.response === 1 };
});

/* ------------------------------------------------------------------ */
/*  Group Room + Local AI Agent Bridge + CLI Tools (v1.1.39)           */
/*  Kirim beneran ke akun asli: tab akun dibuat/dibangunkan TANPA      */
/*  merebut tampilan (view latar, partition login terpisah tetap),     */
/*  kolom chat diisi + tombol kirim diklik (group.js), balasan        */
/*  dipanen dari DOM. Gagal = dilaporkan jujur, tidak ada balasan     */
/*  karangan. Bridge hanya 127.0.0.1:47821 + token; token disimpan    */
/*  terenkripsi (bridge.json), hanya tampil saat user meminta.        */
/* ------------------------------------------------------------------ */
let bridge = null;
let bridgeToken = null;
let bridgeStartError = null;
function bridgeConfigPath() { return path.join(app.getPath('userData'), 'bridge.json'); }
function loadBridgeToken() {
  try {
    const d = JSON.parse(fs.readFileSync(bridgeConfigPath(), 'utf8'));
    if (d && d.encrypted && typeof d.data === 'string' && safeStorage.isEncryptionAvailable()) {
      const plain = JSON.parse(safeStorage.decryptString(Buffer.from(d.data, 'base64')));
      if (plain && typeof plain.token === 'string' && plain.token.length >= 24) return plain.token;
    }
    if (d && typeof d.token === 'string' && d.token.length >= 24) return d.token;
  } catch (err) { /* buat baru */ }
  return null;
}
function saveBridgeToken() {
  try {
    fs.mkdirSync(path.dirname(bridgeConfigPath()), { recursive: true });
    let text = JSON.stringify({ token: bridgeToken });
    try {
      if (safeStorage.isEncryptionAvailable()) text = JSON.stringify({ encrypted: true, data: safeStorage.encryptString(JSON.stringify({ token: bridgeToken })).toString('base64') });
    } catch (err) { /* simpan biasa */ }
    fs.writeFileSync(bridgeConfigPath(), text, 'utf8');
  } catch (err) { console.error('[bridge] gagal menyimpan token:', err.message); }
}
function initBridge() {
  bridgeToken = loadBridgeToken() || crypto.randomBytes(24).toString('hex');
  saveBridgeToken();
  bridge = groupHelpers.createBridge({
    version: APP_VERSION,
    getToken: () => bridgeToken,
    getAccounts: () => (loadStore().accounts || []).map((a) => ({ id: a.id, name: a.name, serviceId: a.serviceId })),
    getSessions: () => loadStore().groupSessions || [],
    onInstruction: ({ text, targets }) => {
      const store = loadStore();
      const session = { id: 'bridge-' + Date.now(), text, mode: 'bridge', source: 'bridge-antigravity', time: new Date().toISOString(), status: 'menunggu', results: [] };
      saveStore({ ...store, groupSessions: [...(store.groupSessions || []), session] });
      if (mainWindow && !mainWindow.isDestroyed()) mainWindow.webContents.send('group:bridge-instruction', { sessionId: session.id, text, targets });
      return { sessionId: session.id, targets: targets.length };
    },
  });
  bridge.start(47821).then((r) => { if (!r.ok) { bridgeStartError = r.error; console.error('[bridge] gagal start:', r.error); } });
}
function waitTabLoaded(tab, timeoutMs) {
  return new Promise((resolve) => {
    if (!tab.view) { resolve(false); return; }
    const wc = tab.view.webContents;
    if (!wc.isLoading()) { resolve(true); return; }
    const done = (ok) => { clearTimeout(timer); wc.removeListener('did-finish-load', onLoad); wc.removeListener('did-fail-load', onFail); resolve(ok); };
    const onLoad = () => done(true);
    const onFail = () => done(false);
    const timer = setTimeout(() => done(false), timeoutMs || 20000);
    wc.once('did-finish-load', onLoad);
    wc.once('did-fail-load', onFail);
  });
}
/* v1.1.65 (bukti user 15:13: 37 peserta semua Gagal padahal
 * login): tab peserta dulu TIDAK terpasang di jendela sama
 * sekali (view lepas, viewport 0x0, visibility hidden) — SPA
 * muse.ai tidak merender kolom chat di viewport 0 / halaman
 * tersembunyi, probe composer tidak pernah ketemu sampai
 * timeout, padahal akun yang sama dibuka manual login normal.
 * Sekarang peserta terpasang dengan ukuran nyata 1200x800
 * menyisakan sliver 1px di tepi kiri jendela (terukur di
 * Electron: offscreen penuh tetap 0x0 hidden, sliver 1px =
 * viewport 1200x800 + visibility visible): layout nyata,
 * tidak menutupi UI, strip tetap satu tab room. Dilepas lagi
 * saat release-tabs / tidur. */
function attachGroupViewOffscreen(tab) {
  if (!mainWindow || !tab || !tab.view) return;
  try {
    mainWindow.contentView.addChildView(tab.view);
    tab.view.setBounds({ x: -1199, y: 0, width: 1200, height: 800 }); /* sliver 1px: terukur viewport 1200x800 + visible; offscreen penuh = 0x0 hidden */
    tab.groupOffscreen = true;
  } catch (err) { /* abaikan */ }
}
function detachGroupView(tab) {
  if (!mainWindow || !tab || !tab.view || !tab.groupOffscreen) return;
  try { mainWindow.contentView.removeChildView(tab.view); } catch (err) { /* sudah lepas */ }
  tab.groupOffscreen = false;
}
async function ensureGroupTab({ serviceId, accountId, name, url, proxy, forceUrl, prewarm }) {
  proxy = proxyForService(serviceId, proxy); /* v1.5.41: non-AI direct */
  if (!mainWindow) return { ok: false, error: 'Jendela utama belum siap.' };
  let target;
  try { target = new URL(url); } catch (err) { return { ok: false, error: 'URL layanan tidak valid.' }; }
  if (target.protocol !== 'https:') return { ok: false, error: 'Hanya URL https yang diizinkan.' };
  /* v1.5.50: peserta Gmail landing/root = kotak masuk (URL compose
   * ?compose=new bukan landing, tetap utuh). */
  const gmailInboxGroup = gmailInboxRedirect(serviceId, target.toString());
  if (gmailInboxGroup) target = new URL(gmailInboxGroup);
  const tabId = tabIdFor(serviceId, accountId);
  if (views.has(tabId)) {
    const tab = views.get(tabId);
    tab.busyUntil = Date.now() + 180000; /* v1.1.57: tandai sibuk SEBELUM apa pun */
    tab.proxy = proxy;
    await applyProxy(tab.partition, proxy);
    if (tab.sleeping || !tab.view) await wakeTab(tabId);
    setTabThrottling(tab, false); /* v1.1.60: bekerja = tanpa throttle */
    if (tab.tabId !== activeTabId) attachGroupViewOffscreen(tab); /* v1.1.65 viewport nyata */
    const wasLoaded = !!(tab.view && !tab.view.webContents.isLoading());
    tab.lastActiveAt = Date.now();
    /* v1.1.46: tab lama bisa sedang di halaman lain (riset FB/GitHub
     * di sesi akun ini, halaman login, about:blank). Kalau host-nya
     * bukan host layanan, navigasi kembali ke halaman chat layanan
     * — sesi/partisi tetap akun yang sama. */
    let curHost = '';
    try { curHost = new URL(tab.view.webContents.getURL() || tab.currentUrl || '').host; } catch (err) { curHost = ''; }
    /* v1.1.58: Menu Perintah baca halaman (mis. hasil cari Shopee)
     * memaksa navigasi ke URL tujuan walau host sama; kirim chat
     * Group Room tidak memakai forceUrl (perilaku lama utuh). */
    let curUrl = '';
    try { curUrl = tab.view.webContents.getURL() || tab.currentUrl || ''; } catch (err) { curUrl = ''; }
    const navigated = curHost !== target.host || (forceUrl && curUrl !== target.toString());
    if (navigated) {
      tab.view.webContents.loadURL(target.toString());
      tab.currentUrl = target.toString();
    }
    /* v1.1.60 prewarm/reuse: tab yang sudah terbuka & termuat di
     * host yang sama dipakai ulang SEKETIKA (tanpa tunggu muat).
     * Yang baru navigasi ditunggu maks 8 detik lalu lanjut probe
     * composer (SPA sering siap sebelum did-finish-load; dulu
     * menunggu 20-25 detik penuh ikut menumpuk status Mengirim). */
    if (!prewarm && (navigated || !wasLoaded)) await waitTabLoaded(tab, 8000); /* v1.1.61 prewarm: muat di latar, jangan ditunggu */
    tab.busyUntil = Date.now() + 180000; /* v1.1.49: jangan ditidurkan selagi kirim/panen/render */
    return { ok: true, tabId, tab, reused: wasLoaded && !navigated };
  }
  const partition = partitionFor(serviceId, accountId);
  hardenSession(partition);
  await applyProxy(partition, proxy);
  const tab = { tabId, view: null, serviceId, accountId, name, url: target.toString(), partition, title: name, currentUrl: target.toString(), proxy: proxy || null, lastActiveAt: Date.now(), sleeping: false, sleepAt: null, groupBackground: true, hidden: true, busyUntil: Date.now() + 180000 };
  views.set(tabId, tab);
  createViewForTab(tab);
  setTabThrottling(tab, false); /* v1.1.60 */
  attachGroupViewOffscreen(tab); /* v1.1.65: terpasang offscreen 1200x800, bukan lepas 0x0 */
  tab.view.webContents.loadURL(target.toString());
  if (!prewarm) await waitTabLoaded(tab, 8000); /* v1.1.61 prewarm: jangan ditunggu */
  /* v1.1.50 Group Room SATU TAB (disetujui user): peserta bekerja
   * di latar TANPA tab terlihat di strip — tidak ada event
   * tab-opened. Kemajuan terlihat di kartu Group Room; tab akun
   * hanya muncul bila user klik Buka Akun (openViewer meng-unhide).
   * Berlaku juga pembantu Render/Studio, Terjemahan, Riset, dan
   * Prompt kirim ke akun — semuanya lewat ensureGroupTab ini. */
  tab.busyUntil = Date.now() + 180000;
  enforceLiveTabCap();
  return { ok: true, tabId, tab, reused: false };
}
/* v1.1.46: orkestrasi kirim Group Room dari main process.
 * Halaman SPA merender composer sesudah load, tab latar tidak
 * terpasang di jendela (rect 0), tombol kirim bisa aktif terlambat,
 * dan Enter sintetis diabaikan framework — jadi: polling composer,
 * isi teks terpercaya (insertText), polling tombol kirim, Enter
 * terpercaya (sendInputEvent) sebagai cadangan, lalu VERIFIKASI
 * terkirim sebelum dinyatakan terkirim. Gagal = jujur + diagnostik. */
const groupSleepMs = (ms) => new Promise((r) => setTimeout(r, ms));
/* v1.1.57: pembatalan per run + kunci kirim per tab.
 * Stop di renderer mengirim runId ke sini; loop polling kirim
 * berhenti seketika (dulu kirim lama tetap jalan sampai timeout
 * dan menahan kirim ulang). Kunci per tab mencegah run lama dan
 * run baru mengisi composer akun yang sama bersamaan. */
const groupCancelledRuns = new Map(); /* runId -> waktu batal */
function groupRunCancelled(runId) { return !!(runId && groupCancelledRuns.has(runId)); }
ipcMain.handle('group:cancel', (_event, runId) => {
  if (runId) groupCancelledRuns.set(String(runId), Date.now());
  const cutoff = Date.now() - 10 * 60 * 1000;
  for (const [id, t] of groupCancelledRuns) if (t < cutoff) groupCancelledRuns.delete(id);
  return { ok: true };
});
/* Sesudah run selesai tab peserta latar kembali ke batas tab
 * hidup (tidur, sesi login tetap) — dispatch massal seketika
 * tidak meninggalkan puluhan view hidup yang bikin lemot. */
ipcMain.handle('group:release-tabs', (_event, list) => {
  for (const item of Array.isArray(list) ? list : []) {
    const tab = views.get(tabIdFor(String(item.serviceId || ''), String(item.accountId || '')));
    if (tab) {
      tab.busyUntil = 0;
      tab.groupReady = false;
      if (tab.tabId !== activeTabId) { setTabThrottling(tab, true); detachGroupView(tab); } /* v1.1.60/65 hemat lagi */
      if (tab.view) tab.view.webContents.executeJavaScript(groupHelpers.unwatchScript('generic'), true).catch(() => {});
    }
  }
  return { ok: true, slept: enforceLiveTabCap() };
});
const groupSendLocks = new Map(); /* tabId -> promise rantai */
function groupWithTabLock(tabId, fn) {
  const prev = groupSendLocks.get(tabId) || Promise.resolve();
  const run = prev.catch(() => {}).then(fn);
  groupSendLocks.set(tabId, run.catch(() => {}));
  return run;
}
async function groupEval(tab, script, timeoutMs) {
  /* v1.1.61: executeJavaScript ke halaman macet tidak boleh
   * menggantung fase kirim selamanya (kartu Mengirim diam).
   * v1.1.65: batas per panggilan mengikuti sisa deadline fase,
   * supaya satu probe macet tidak menelan seluruh anggaran. */
  const limit = Math.max(800, Math.min(timeoutMs || 6000, 6000));
  return Promise.race([
    tab.view.webContents.executeJavaScript(script, true),
    groupSleepMs(limit).then(() => { throw new Error('Timeout membaca halaman akun (' + Math.round(limit / 1000) + ' detik).'); }),
  ]);
}
async function waitForComposer(tab, adapter, targetUrl, timeoutMs, runId) {
  const deadline = Date.now() + (timeoutMs || 30000);
  let last = null;
  let navigated = false;
  let loginSince = 0;
  while (Date.now() < deadline) {
    if (groupRunCancelled(runId)) return last;
    tab.lastActiveAt = Date.now();
    try { last = await groupEval(tab, groupHelpers.probeScript(adapter), Math.min(3000, deadline - Date.now())); } catch (err) { last = null; }
    if (last && last.hasComposer) { tab.groupReady = true; return last; }
    /* v1.1.65: gagal cepat HANYA bila bukti halaman login asli
     * (password + URL/judul login). Composer belum ketemu di
     * halaman login-normal bukan vonis belum login. */
    if (last && last.diag && last.diag.loginPage) {
      if (!loginSince) loginSince = Date.now();
      else if (Date.now() - loginSince > 1500) return last;
    } else loginSince = 0;
    /* Separuh jalan belum ada composer dan URL bukan halaman chat
     * layanan: navigasi sekali ke URL chat, lalu polling lagi. */
    if (!navigated && targetUrl && Date.now() > deadline - (timeoutMs || 30000) / 2) {
      let cur = '';
      try { cur = tab.view.webContents.getURL() || ''; } catch (err) { cur = ''; }
      if (cur !== targetUrl) {
        navigated = true;
        tab.view.webContents.loadURL(targetUrl);
        tab.currentUrl = targetUrl;
        await waitTabLoaded(tab, 6000);
        continue;
      }
      navigated = true;
    }
    await groupSleepMs(200);
  }
  return last;
}
async function verifySent(tab, adapter, text, baselineCount, timeoutMs, runId, baselineMain) {
  const deadline = Date.now() + (timeoutMs || 8000);
  let last = null;
  while (Date.now() < deadline) {
    if (groupRunCancelled(runId)) return { sent: false, cancelled: true, state: last };
    tab.lastActiveAt = Date.now();
    try { last = await groupEval(tab, groupHelpers.stateScript(text, adapter)); } catch (err) { last = null; }
    if (last && (!last.composerHasText || last.generating || last.userEcho || last.replyCount > baselineCount || (baselineMain && String(last.mainTail || '').length > baselineMain.length + 30))) return { sent: true, state: last };
    await groupSleepMs(200);
  }
  return { sent: false, state: last };
}
/* v1.1.61 prewarm peserta: semua tab peserta dimuat bersamaan
 * di latar saat Group Room/Pengendali dibuka — kirim sesudahnya
 * memakai tab hangat (reuse seketika), bukan 35 tab dingin
 * bersamaan yang membuat fase Mengirim macet. */
/* v1.1.65 CEK KESIAPAN (user 15:14: "sebelum ku kirim kau cek
 * dulu bisa enggaknya, jadi biar gk kerja berkali2 tuk hal yg
 * sama"): tiap peserta dicek NYATA sebelum kirim — tab hidup
 * offscreen, halaman termuat, kolom chat ketemu. Hasil per
 * peserta: ready (Siap) / login (Belum login, bukti halaman
 * login) / no-composer (Kolom tidak ketemu). Kirim hanya ke
 * yang Siap; tidak ada lagi kirim massal lalu gagal semua. */
async function groupCheckOne(item, timeoutMs) {
  const ensured = await ensureGroupTab({ ...(item || {}), prewarm: true }).catch((e) => ({ ok: false, error: e.message }));
  if (!ensured.ok) return { ok: false, status: 'no-composer', ready: false, error: ensured.error || 'Tab akun gagal dibuka.' };
  const tab = ensured.tab;
  const adapter = groupHelpers.adapterFor(item.serviceName || item.serviceId);
  await waitTabLoaded(tab, 10000);
  let probe = await waitForComposer(tab, adapter, String(item.url || ''), timeoutMs || 20000, '');
  if ((!probe || !probe.hasComposer) && !(probe && probe.diag && probe.diag.loginPage)) {
    /* v1.1.72 (38 Muse kolom tidak ketemu): halaman varian
     * lambat — refresh lembut SEKALI lalu probe ulang, jujur
     * bila memang halaman login. */
    try { tab.view.webContents.reload(); } catch (err) { /* abaikan */ }
    await waitTabLoaded(tab, 10000);
    probe = await waitForComposer(tab, adapter, String(item.url || ''), 15000, '');
  }
  if (probe && probe.hasComposer) {
    tab.groupReady = true;
    return { ok: true, status: 'ready', ready: true, tabId: ensured.tabId };
  }
  const d = await groupEval(tab, groupHelpers.diagScript(adapter), 3000).catch(() => probe && probe.diag);
  if (d && d.loginPage) return { ok: false, status: 'login', ready: false, tabId: ensured.tabId, diag: d || null,
    error: 'Belum login — halaman login terdeteksi. Buka Akun dan login dulu.' };
  return { ok: false, status: 'no-composer', ready: false, tabId: ensured.tabId, diag: d || null,
    error: 'Kolom chat tidak ketemu di halaman ini (sudah ditunggu termuat). ' + groupHelpers.diagText(d) };
}
/* v1.1.82 ringan: sesudah cek kesiapan, tab peserta tidak
 * ditahan tanpa throttle 3 menit. Masa sibuk dipendekkan ke
 * 60 detik (cukup untuk kirim sesudah cek) + throttling
 * dinyalakan lagi; batas tab hidup menidurkan sisanya. */
function groupCoolCheckedTabs(items) {
  for (const item of items || []) {
    const tab = views.get(tabIdFor(String(item.serviceId || ''), String(item.accountId || '')));
    if (!tab || tab.tabId === activeTabId) continue;
    tab.busyUntil = Math.min(tab.busyUntil || 0, Date.now() + 60000);
    setTabThrottling(tab, true);
  }
}
ipcMain.handle('group:check-readiness', async (_event, list) => {
  const items = (Array.isArray(list) ? list : []).slice(0, 80);
  const results = await Promise.all(items.map((item) => groupCheckOne(item || {}, 20000)
    .then((r) => ({ serviceId: item.serviceId, accountId: item.accountId, ...r }))
    .catch((e) => ({ serviceId: item.serviceId, accountId: item.accountId, ok: false, status: 'no-composer', ready: false, error: e.message }))));
  groupCoolCheckedTabs(items);
  return { ok: true, results, ready: results.filter((r) => r.ready).length, total: items.length };
});
ipcMain.handle('group:prewarm-tabs', async (_event, list) => {
  const items = (Array.isArray(list) ? list : []).slice(0, 80);
  /* v1.1.65: prewarm sekalian membuktikan composer siap di
   * latar (bukan sekadar loadURL lalu ditinggal dingin). */
  const results = await Promise.all(items.map((item) => groupCheckOne(item || {}, 25000).catch((e) => ({ ok: false, error: e.message }))));
  groupCoolCheckedTabs(items);
  return { ok: true, warmed: results.filter((r) => r && r.ok).length, ready: results.filter((r) => r && r.ready).length, total: items.length };
});
ipcMain.handle('group:send-to-account', async (_event, payload) => {
  const tabId = tabIdFor(String(payload && payload.serviceId || ''), String(payload && payload.accountId || ''));
  return groupWithTabLock(tabId, () => groupSendToAccount(payload || {}));
});
const groupSentKeys = new Map(); /* idempotensi: run+akun+isi sama tidak terkirim dua kali */
async function groupSendToAccount(payload) {
  const text = String((payload && payload.text) || '').trim().slice(0, 20000);
  if (!text) return { ok: false, error: 'Pesan kosong.' };
  const runId = String(payload.runId || '');
  if (groupRunCancelled(runId)) return { ok: false, cancelled: true, error: 'Dihentikan user.' };
  const sentKey = runId ? runId + '|' + String(payload.serviceId || '') + '|' + String(payload.accountId || '') + '|' + require('node:crypto').createHash('sha256').update(text).digest('hex') : '';
  if (sentKey && groupSentKeys.has(sentKey)) return { ...groupSentKeys.get(sentKey), alreadySent: true };
  const ensured = await ensureGroupTab(payload || {});
  if (!ensured.ok) return ensured;
  const tab = ensured.tab;
  const adapter = groupHelpers.adapterFor(payload.serviceName || payload.serviceId);
  try {
    /* v1.1.65: SPA akun asli (37 tab bersamaan) butuh waktu
     * merender composer sesudah load — tab yang sudah terbukti
     * siap (cek kesiapan/prewarm) langsung jalan, yang belum
     * ditunggu sampai 25 detik. Anggaran total fase kirim di
     * renderer 90 detik, bukan race 30 detik yang memvonis
     * semua peserta gagal padahal main masih bekerja. */
    let probe = await waitForComposer(tab, adapter, String(payload.url || ''), tab.groupReady ? 8000 : 25000, runId);
    if ((!probe || !probe.hasComposer) && !(probe && probe.diag && probe.diag.loginPage) && !groupRunCancelled(runId)) {
      try { tab.view.webContents.reload(); } catch (err) { /* abaikan */ }
      await waitTabLoaded(tab, 10000);
      probe = await waitForComposer(tab, adapter, String(payload.url || ''), 15000, runId);
    }
    if (groupRunCancelled(runId)) return { ok: false, tabId: ensured.tabId, cancelled: true, error: 'Dihentikan user.' };
    if (!probe || !probe.hasComposer) {
      const d = await groupEval(tab, groupHelpers.diagScript(adapter)).catch(() => probe && probe.diag);
      const loginHint = d && d.loginPage ? ' Halaman ini halaman login — login dulu di tab akun itu.' : ' Halaman bukan halaman login; kolom chatnya yang tidak ketemu (UI berubah / belum selesai termuat).';
      return { ok: false, tabId: ensured.tabId, error: 'Kolom chat tidak ditemukan setelah menunggu halaman termuat.' + loginHint + ' Lalu pakai Buka Akun + Simpan Hasil manual. ' + groupHelpers.diagText(d), diag: d || null };
    }
    await groupEval(tab, groupHelpers.unwatchScript(adapter)).catch(() => null); /* cache run lama jangan jadi baseline */
    const baseline = await groupEval(tab, groupHelpers.snapshotScript(adapter)).catch(() => ({ count: 0, text: '', texts: [] }));
    const baselineTexts = baseline && Array.isArray(baseline.texts) && baseline.texts.length ? baseline.texts : (baseline && baseline.text ? [baseline.text] : []);
    const baselineMain = (baseline && baseline.mainTail) || ''; /* v1.1.72 diff panen */
    const baselineCount = (baseline && baseline.count) || 0;
    /* Isi teks: fokus + insertText terpercaya dulu (memicu framework
     * seperti ketikan asli), strategi DOM cadangan bila belum masuk. */
    await groupEval(tab, groupHelpers.focusScript(adapter)).catch(() => null);
    try { tab.view.webContents.focus(); } catch (err) { /* abaikan */ }
    try { await tab.view.webContents.insertText(text); } catch (err) { /* cadangan di bawah */ }
    await groupSleepMs(80);
    let state = await groupEval(tab, groupHelpers.stateScript(text, adapter)).catch(() => null);
    if (!state || !state.composerHasText) {
      const filled = await groupEval(tab, groupHelpers.fillScript(text, adapter)).catch(() => null);
      await groupSleepMs(80);
      state = await groupEval(tab, groupHelpers.stateScript(text, adapter)).catch(() => null);
      if ((!state || !state.composerHasText) && !(filled && filled.ok)) {
        const d = await groupEval(tab, groupHelpers.diagScript(adapter)).catch(() => (filled && filled.diag) || probe.diag);
        return { ok: false, tabId: ensured.tabId, error: 'Teks tidak berhasil masuk ke kolom chat. Pakai Buka Akun + Simpan Hasil manual. ' + groupHelpers.diagText(d), diag: d || null };
      }
    }
    /* Klik tombol kirim: polling sampai tombol aktif (framework
     * mendaftarkan input dulu), lalu verifikasi terkirim. */
    let clicked = null;
    const clickDeadline = Date.now() + 1500; /* v1.1.61 fase pendek */
    while (Date.now() < clickDeadline && !clicked) {
      if (groupRunCancelled(runId)) return { ok: false, tabId: ensured.tabId, cancelled: true, error: 'Dihentikan user.' };
      const c = await groupEval(tab, groupHelpers.clickSendScript(adapter)).catch(() => null);
      if (c && c.ok) clicked = c;
      else await groupSleepMs(200);
    }
    let verdict = clicked
      ? await verifySent(tab, adapter, text, baselineCount, 2000, runId, baselineMain)
      : { sent: false, state: null };
    if (!verdict.sent) {
      /* Cadangan: Enter TERPERCAYA (sendInputEvent), bukan
       * KeyboardEvent sintetis yang diabaikan Angular/React. */
      await groupEval(tab, groupHelpers.focusScript(adapter)).catch(() => null);
      const wc = tab.view.webContents;
      wc.sendInputEvent({ type: 'keyDown', keyCode: 'Return' });
      wc.sendInputEvent({ type: 'char', keyCode: 'Return' });
      wc.sendInputEvent({ type: 'keyUp', keyCode: 'Return' });
      verdict = await verifySent(tab, adapter, text, baselineCount, 2000, runId, baselineMain);
    }
    if (!verdict.sent && !clicked) {
      /* Enter belum menggerakkan apa-apa: coba tombol sekali lagi
       * (mungkin baru aktif sekarang), lalu verifikasi lagi. */
      const c = await groupEval(tab, groupHelpers.clickSendScript(adapter)).catch(() => null);
      if (c && c.ok) verdict = await verifySent(tab, adapter, text, baselineCount, 1500, runId, baselineMain);
    }
    if (!verdict.sent && (verdict.cancelled || groupRunCancelled(runId))) {
      return { ok: false, tabId: ensured.tabId, cancelled: true, error: 'Dihentikan user.' };
    }
    if (!verdict.sent) {
      const d = await groupEval(tab, groupHelpers.diagScript(adapter)).catch(() => probe.diag);
      return { ok: false, tabId: ensured.tabId, sent: false, sentUnknown: true, error: 'Teks terisi tapi pengiriman tidak terverifikasi (kolom chat tidak kosong, tidak ada indikator membalas). Periksa tab akun, tekan kirim sendiri di sana, lalu Simpan Hasil. ' + groupHelpers.diagText(d), diag: d || null };
    }
    /* v1.1.60: pasang MutationObserver SEGERA sesudah terkirim —
     * token pertama balasan langsung ter-cache di halaman. */
    await groupEval(tab, groupHelpers.watchScript(adapter, text)).catch(() => null);
    const sentResult = {
      ok: true, tabId: ensured.tabId, sent: true, reused: !!ensured.reused,
      note: 'Kolom chat diisi, terkirim, dan terverifikasi di halaman akun.',
      baselineCount,
      baselineText: baselineTexts.length ? baselineTexts[baselineTexts.length - 1] : '',
      baselineTexts, baselineMain,
      diag: (verdict.state && verdict.state.diag) || probe.diag,
    };
    if (sentKey) { groupSentKeys.set(sentKey, sentResult); if (groupSentKeys.size > 500) groupSentKeys.delete(groupSentKeys.keys().next().value); }
    return sentResult;
  } catch (err) { return { ok: false, tabId: ensured.tabId, error: err.message }; }
}
ipcMain.handle('group:harvest-account', async (_event, payload) => {
  const tabId = tabIdFor(String(payload && payload.serviceId || ''), String(payload && payload.accountId || ''));
  const tab = views.get(tabId);
  if (!tab || !tab.view) return { ok: false, error: 'Tab akun belum terbuka.' };
  tab.lastActiveAt = Date.now();
  tab.busyUntil = Date.now() + 180000;
  const adapter = groupHelpers.adapterFor(payload.serviceName || payload.serviceId);
  try {
    const r = await tab.view.webContents.executeJavaScript(groupHelpers.harvestScript(adapter), true);
    return { ok: true, count: r ? r.count || 0 : 0, text: r ? r.text || '' : '', texts: (r && r.texts) || [], mainTail: (r && r.mainTail) || '', generating: !!(r && r.generating), diag: (r && r.diag) || null };
  } catch (err) { return { ok: false, error: err.message }; }
});
/* v1.1.58: Menu Perintah universal — baca halaman akun asli
 * (kotak masuk email, feed/DM medsos, hasil cari marketplace)
 * di tab latar tersembunyi partisi akun itu sendiri. Hanya
 * membaca teks terlihat; tidak pernah klik kirim/posting/beli.
 * Hasil mentah dikembalikan ke renderer untuk diringkas AI atau
 * ditampilkan apa adanya — tidak ada data karangan. */
function commandReadScript(kind) {
  return `(function(){
    var kind = ${JSON.stringify('KIND')};
    var clean = function(s){ return String(s||'').replace(/\s+/g,' ').trim(); };
    var visible = function(el){
      var r = el.getBoundingClientRect();
      var st = window.getComputedStyle(el);
      return st.display !== 'none' && st.visibility !== 'hidden' && (r.width > 0 || r.height > 0 || el.children.length > 0);
    };
    var passwordFields = document.querySelectorAll('input[type="password"]').length;
    var seen = {}; var rows = [];
    var push = function(text, href){
      text = clean(text);
      if (text.length < 3 || text.length > 400) return;
      var key = text.toLowerCase();
      if (seen[key]) return; seen[key] = 1;
      rows.push({ text: text, href: href || '' });
    };
    var sels = kind === 'email'
      ? 'tr, [role="row"], [role="listitem"], li, article'
      : kind === 'marketplace'
        ? 'a, article, li, [class*="product"], [class*="item"]'
        : 'article, li, [role="article"], [role="listitem"], a';
    var els = document.querySelectorAll(sels);
    for (var i = 0; i < els.length && rows.length < 80; i++) {
      var el = els[i];
      if (!visible(el)) continue;
      var text = clean(el.innerText || el.textContent || '');
      if (kind === 'marketplace' && text.length > 220) continue;
      var href = '';
      var a = el.tagName === 'A' ? el : el.querySelector('a[href]');
      if (a) href = a.href || '';
      push(text, href);
    }
    if (rows.length < 5) {
      var blocks = document.querySelectorAll('h1,h2,h3,h4,p');
      for (var j = 0; j < blocks.length && rows.length < 80; j++) {
        if (visible(blocks[j])) push(blocks[j].innerText || blocks[j].textContent || '', '');
      }
    }
    return {
      title: document.title || '',
      url: location.href,
      passwordFields: passwordFields,
      rows: rows.slice(0, 80),
      bodyText: clean(document.body ? (document.body.innerText || '') : '').slice(0, 12000),
    };
  })()`.replace('KIND', kind);
}
ipcMain.handle('command:read-account', async (_event, payload) => {
  const p = payload || {};
  const tabId = tabIdFor(String(p.serviceId || ''), String(p.accountId || ''));
  return groupWithTabLock(tabId, async () => {
    const ensured = await ensureGroupTab({ ...p, forceUrl: true });
    if (!ensured.ok) return ensured;
    const tab = ensured.tab;
    const kind = ['email', 'social', 'marketplace', 'generic'].includes(p.kind) ? p.kind : 'generic';
    /* Halaman SPA (Gmail/Shopee) merender isi sesudah load:
     * polling ekstraksi sampai baris cukup atau batas 12 detik. */
    const deadline = Date.now() + 12000;
    let last = null;
    while (Date.now() < deadline) {
      tab.lastActiveAt = Date.now();
      tab.busyUntil = Date.now() + 180000;
      try { last = await tab.view.webContents.executeJavaScript(commandReadScript(kind), true); } catch (err) { last = null; }
      if (last && last.passwordFields > 0) {
        return { ok: false, tabId: ensured.tabId, login: true, error: 'Halaman ini tampaknya halaman login — login dulu di tab akun itu, lalu jalankan perintah lagi.', title: last.title, url: last.url };
      }
      if (last && (last.rows || []).length >= 5) break;
      await groupSleepMs(600);
    }
    if (!last || !(last.rows || []).length) {
      return { ok: false, tabId: ensured.tabId, error: 'Tidak ada isi yang bisa dibaca dari halaman akun ini. Buka akunnya untuk memeriksa (mungkin belum login / UI berubah), lalu coba lagi.', title: last ? last.title : '', url: last ? last.url : String(p.url || '') };
    }
    return { ok: true, tabId: ensured.tabId, title: last.title, url: last.url, rows: last.rows, bodyText: last.bodyText };
  });
});
/* v1.1.66 Email Terpadu (user 15:47: email 30+, semua pesan
 * masuk dalam 1 ruang, tidak buka satu-satu): tiap akun email
 * dicek NYATA dari sesi loginnya sendiri — tab sliver 1px
 * viewport nyata (v1.1.65), panen baris kotak masuk terbaru.
 * Status per akun jujur: ready (Siap) / login (Belum login,
 * bukti halaman login) / no-inbox (Kotak masuk tidak ketemu).
 * Pool 8 akun bersamaan supaya 30+ akun tetap ringan; sesudah
 * cek tab latar dilepas lagi (hemat RAM), sesi tetap login. */
async function emailCheckOne(item) {
  const tabId = tabIdFor(String(item.serviceId || ''), String(item.accountId || ''));
  return groupWithTabLock(tabId, async () => {
    const isActive = tabId === activeTabId;
    const ensured = await ensureGroupTab({ ...item, prewarm: true, forceUrl: !isActive })
      .catch((e) => ({ ok: false, error: e.message }));
    if (!ensured.ok) return { ok: false, status: 'no-inbox', error: ensured.error || 'Tab akun gagal dibuka.', messages: [] };
    const tab = ensured.tab;
    const kind = emailHelpers.kindFor(item.serviceName || item.serviceId, item.url);
    const script = emailHelpers.inboxScript(kind);
    await waitTabLoaded(tab, 10000);
    const deadline = Date.now() + 15000;
    let last = null;
    while (Date.now() < deadline) {
      tab.lastActiveAt = Date.now();
      tab.busyUntil = Date.now() + 180000;
      try { last = await groupEval(tab, script, Math.min(3000, deadline - Date.now())); } catch (err) { last = null; }
      if (last && last.loginPage) break;
      if (last && (last.messages || []).length) break;
      if (last && last.inboxFound && Date.now() > deadline - 9000) break; /* kotak masuk kosong tapi nyata */
      await groupSleepMs(500);
    }
    /* Lepas lagi tab latar sesudah cek (kecuali tab aktif user). */
    if (tab.tabId !== activeTabId) { tab.busyUntil = 0; setTabThrottling(tab, true); detachGroupView(tab); }
    enforceLiveTabCap();
    if (last && last.loginPage) {
      return { ok: false, status: 'login', tabId: ensured.tabId, messages: [],
        error: 'Belum login — halaman login terdeteksi. Buka Akun dan login dulu.' };
    }
    if (last && last.inboxFound) {
      const now = Date.now();
      const messages = (last.messages || []).map((m) => ({
        ...m,
        timeMs: emailHelpers.parseEmailTime(m.timeText, now),
      }));
      return { ok: true, status: 'ready', tabId: ensured.tabId, messages, accountEmail: String(last.accountEmail || '').slice(0, 200),
        unread: messages.filter((m) => m.unread).length, total: messages.length };
    }
    const d = last && last.diag;
    return { ok: false, status: 'no-inbox', tabId: ensured.tabId, messages: [],
      error: 'Kotak masuk tidak ketemu di halaman ini (sudah ditunggu termuat).'
        + (d ? ' Diagnostik: baris kandidat ' + d.rowCandidates + ', viewport ' + d.innerWidth + 'x' + d.innerHeight + ' ' + d.visibility + '.' : '')
        + ' Buka Akun untuk memeriksa login/halaman email, lalu Perbarui.' };
  });
}
ipcMain.handle('email:check-accounts', async (_event, list) => {
  const items = (Array.isArray(list) ? list : []).slice(0, 120);
  const results = new Array(items.length);
  let next = 0;
  async function worker() {
    while (next < items.length) {
      const i = next; next += 1;
      const item = items[i] || {};
      results[i] = await emailCheckOne(item)
        .then((r) => ({ serviceId: item.serviceId, accountId: item.accountId, ...r }))
        .catch((e) => ({ serviceId: item.serviceId, accountId: item.accountId, ok: false, status: 'no-inbox', error: e.message, messages: [] }));
    }
  }
  await Promise.all(Array.from({ length: Math.min(8, items.length) }, () => worker()));
  return { ok: true, results, ready: results.filter((r) => r && r.status === 'ready').length, total: items.length };
});
ipcMain.handle('bridge:status', () => ({ ok: true, running: !!(bridge && bridge.running()), port: 47821, url: 'http://127.0.0.1:47821', agent: 'Antigravity', error: bridgeStartError }));
ipcMain.handle('bridge:token', () => bridgeToken ? { ok: true, token: bridgeToken } : { ok: false, error: 'Token bridge belum dibuat.' });
ipcMain.handle('bridge:regenerate-token', () => { bridgeToken = crypto.randomBytes(24).toString('hex'); saveBridgeToken(); return { ok: true, token: bridgeToken }; });
ipcMain.handle('cli:detect', async () => ({ ok: true, tools: await cliTools.detectAll() }));
ipcMain.handle('cli:pick-folder', async () => {
  const r = await dialog.showOpenDialog(mainWindow, { title: 'Pilih folder proyek', properties: ['openDirectory'] });
  if (r.canceled || !r.filePaths.length) return { ok: false, canceled: true };
  return { ok: true, folder: r.filePaths[0] };
});
function routerEnvFor(tool) {
  if (!tool || !tool.router || !routerCfg || !routerCfg.data || !routerCfg.data.token) return {};
  if (tool.router === 'anthropic') return { ANTHROPIC_BASE_URL: 'http://127.0.0.1:8317', ANTHROPIC_API_KEY: routerCfg.data.token };
  return { OPENAI_BASE_URL: 'http://127.0.0.1:8317/v1', OPENAI_API_KEY: routerCfg.data.token };
}
ipcMain.handle('cli:install', async (_event, payload) => {
  const tool = cliTools.toolByName(String(payload && payload.name || ''));
  if (!tool) return { ok: false, error: 'Tool tidak dikenal.' };
  if (!payload || payload.confirmed !== true) return { ok: false, error: 'Install butuh persetujuan eksplisit user.' };
  const cmd = cliTools.installCommand(tool, process.platform);
  if (!cmd) return { ok: false, error: tool.note || 'Tidak ada perintah install untuk tool ini.' };
  const r = cliTools.openVisibleTerminal(cmd, payload.folder || undefined, {});
  return { ...r, command: cmd };
});
ipcMain.handle('cli:run', async (_event, payload) => {
  const tool = cliTools.toolByName(String(payload && payload.name || ''));
  if (!tool) return { ok: false, error: 'Tool tidak dikenal.' };
  if (!payload || payload.confirmed !== true) return { ok: false, error: 'Menjalankan tool butuh persetujuan eksplisit user.' };
  if (!tool.bin) return { ok: false, error: tool.note || 'Tool ini tidak punya perintah CLI untuk dijalankan.' };
  const folder = String(payload.folder || '');
  if (!folder || !fs.existsSync(folder)) return { ok: false, error: 'Pilih folder proyek dulu.' };
  const env = payload.useRouter ? routerEnvFor(tool) : {};
  if (payload.useRouter && tool.router && !Object.keys(env).length) return { ok: false, error: 'Router lokal belum siap (token belum dibuat).' };
  const r = cliTools.openVisibleTerminal(tool.bin, folder, env);
  return { ...r, command: tool.bin, router: !!(payload.useRouter && tool.router) };
});
ipcMain.handle('cli:run-prompt', async (_event, payload) => {
  const tool = cliTools.toolByName(String(payload && payload.name || ''));
  if (!tool) return { ok: false, error: 'Tool tidak dikenal.' };
  const env = payload && payload.useRouter ? routerEnvFor(tool) : {};
  return cliTools.runPrompt(tool, String(payload && payload.prompt || ''), String(payload && payload.folder || ''), env, 180000);
});

/* ------------------------------------------------------------------ */
/*  Video & Media (v1.1.41): Render Video / Studio / Media Vault /    */
/*  Render Tracker. Render berjalan lewat akun user yang login;      */
/*  AkunHub mengisi prompt + klik generate (media.js), status hanya  */
/*  dari pengamatan DOM nyata atau tanda user. Unduhan tab akun      */
/*  masuk folder Media Vault aplikasi (lihat hardenSession).         */
/* ------------------------------------------------------------------ */
ipcMain.handle('media:send-render', async (_event, payload) => {
  const prompt = String((payload && payload.prompt) || '').trim();
  if (!prompt) return { ok: false, error: 'Prompt kosong.' };
  const ensured = await ensureGroupTab(payload || {});
  if (!ensured.ok) return ensured;
  const adapter = mediaHelpers.adapterFor(payload.serviceName || payload.serviceId);
  const fullPrompt = mediaHelpers.composePrompt({
    prompt: prompt.slice(0, 20000),
    ratio: String(payload.ratio || ''), duration: String(payload.duration || ''), style: String(payload.style || ''),
  });
  try {
    const baseline = await ensured.tab.view.webContents.executeJavaScript(mediaHelpers.probeRenderScript(), true).catch(() => null);
    const r = await ensured.tab.view.webContents.executeJavaScript(mediaHelpers.sendRenderScript(fullPrompt, adapter), true);
    if (!r || !r.ok) return { ok: false, tabId: ensured.tabId, error: (r && r.error) || 'Gagal mengirim prompt render.', baselineMedia: baseline ? baseline.mediaCount || 0 : 0 };
    return { ok: true, tabId: ensured.tabId, sent: !!r.sent, note: r.note || '', baselineMedia: baseline ? baseline.mediaCount || 0 : 0 };
  } catch (err) { return { ok: false, tabId: ensured.tabId, error: err.message }; }
});
ipcMain.handle('media:probe-account', async (_event, payload) => {
  const tabId = tabIdFor(String(payload && payload.serviceId || ''), String(payload && payload.accountId || ''));
  const tab = views.get(tabId);
  if (!tab || !tab.view) return { ok: false, error: 'Tab akun belum terbuka — buka akunnya dulu, lalu cek lagi.' };
  try {
    const r = await tab.view.webContents.executeJavaScript(mediaHelpers.probeRenderScript(), true);
    return { ok: true, generating: !!(r && r.generating), videos: r ? r.videos || 0 : 0, audios: r ? r.audios || 0 : 0, images: r ? r.images || 0 : 0, mediaCount: r ? r.mediaCount || 0 : 0, downloadBtn: !!(r && r.downloadBtn), url: r ? r.url || '' : '', title: r ? r.title || '' : '' };
  } catch (err) { return { ok: false, error: err.message }; }
});
ipcMain.handle('media:pick-files', async () => {
  const r = await dialog.showOpenDialog(mainWindow, {
    title: 'Pilih file media untuk Media Vault',
    properties: ['openFile', 'multiSelections'],
    filters: [
      { name: 'Media', extensions: ['mp4', 'mov', 'webm', 'mkv', 'mp3', 'wav', 'm4a', 'ogg', 'png', 'jpg', 'jpeg', 'webp', 'gif'] },
      { name: 'Semua file', extensions: ['*'] },
    ],
  });
  if (r.canceled || !r.filePaths.length) return { ok: false, canceled: true };
  const files = r.filePaths.map((p) => {
    let size = 0;
    try { size = fs.statSync(p).size; } catch (err) { /* abaikan */ }
    return { path: p, name: path.basename(p), size };
  });
  return { ok: true, files };
});
ipcMain.handle('media:check-files', (_event, payload) => {
  const paths = Array.isArray(payload && payload.paths) ? payload.paths.slice(0, 2000) : [];
  const results = {};
  for (const p of paths) {
    const key = String(p || '');
    try { const st = fs.statSync(key); results[key] = { exists: st.isFile(), size: st.size }; }
    catch (err) { results[key] = { exists: false, size: 0 }; }
  }
  return { ok: true, results, vaultDir: mediaVaultDir() };
});
ipcMain.handle('media:open-path', async (_event, payload) => {
  const p = String((payload && payload.path) || '');
  if (!p || !fs.existsSync(p)) return { ok: false, error: 'File tidak ditemukan di disk.' };
  const err = await shell.openPath(p);
  return err ? { ok: false, error: err } : { ok: true };
});
ipcMain.handle('media:show-in-folder', (_event, payload) => {
  const p = String((payload && payload.path) || '');
  if (!p || !fs.existsSync(p)) return { ok: false, error: 'File tidak ditemukan di disk.' };
  shell.showItemInFolder(p);
  return { ok: true };
});
ipcMain.handle('media:vault-dir', () => {
  try { fs.mkdirSync(mediaVaultDir(), { recursive: true }); } catch (err) { /* abaikan */ }
  return { ok: true, vaultDir: mediaVaultDir() };
});


module.exports = { partitionFor, MAX_ACCOUNTS_PER_SERVICE, migrateLegacyUserData, LEGACY_APP_NAME };
