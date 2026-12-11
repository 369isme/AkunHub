/* Verifikasi statis proyek AkunHub — Windows.
 * Dijalankan: node scripts/verify.js
 * Memeriksa: katalog layanan, urutan, logo, isolasi partition,
 * dan larangan status/kredensial palsu. BUKAN pengganti uji .exe
 * di Windows — lihat README bagian "Yang sudah / belum diverifikasi". */
'use strict';

const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const root = path.join(__dirname, '..');
let failures = 0;
function check(name, ok, detail) {
  console.log(`${ok ? 'OK  ' : 'FAIL'} ${name}${detail ? ` — ${detail}` : ''}`);
  if (!ok) failures += 1;
}
function read(p) { return fs.readFileSync(path.join(root, p), 'utf8'); }
function readBin(p) { return fs.readFileSync(path.join(root, p)); }
/* Dimensi PNG dari IHDR (offset 16 lebar, 20 tinggi, 25 tipe warna:
 * 3 = palet, 6 = RGBA). */
function pngInfo(buf) {
  if (buf.length < 26 || buf[0] !== 0x89 || buf[1] !== 0x50 || buf[2] !== 0x4e || buf[3] !== 0x47) return null;
  return { w: buf.readUInt32BE(16), h: buf.readUInt32BE(20), colorType: buf[25] };
}

/* --- 1. File inti ada --- */
for (const f of ['package.json', 'main.js', 'preload.js', 'renderer/index.html', 'renderer/styles.css', 'renderer/renderer.js', 'renderer/services.js', 'renderer/logos.js', 'renderer/countries.js', 'renderer/presets.js', 'renderer/viewer-preload.js', 'README.md']) {
  check(`file ada: ${f}`, fs.existsSync(path.join(root, f)));
}

/* --- 2. Katalog layanan (dijalankan di VM, tanpa Electron) --- */
const sandbox = { window: {}, console };
vm.createContext(sandbox);
vm.runInContext(read('renderer/services.js'), sandbox);
const SERVICES = sandbox.window.SERVICES;
const SEED = sandbox.window.SEED_ACCOUNTS;
check('jumlah layanan = 20', SERVICES.length === 20, `dapat ${SERVICES.length}`);
check('layanan AI = 10', SERVICES.filter((s) => s.tab === 'ai').length === 10);
check('layanan Media Sosial = 5', SERVICES.filter((s) => s.tab === 'sosial').length === 5);
check('layanan Akun = 5', SERVICES.filter((s) => s.tab === 'akun').length === 5);
const sosial = SERVICES.filter((s) => s.tab === 'sosial').map((s) => s.id);
check('TikTok setelah Facebook', sosial.indexOf('tiktok') === sosial.indexOf('facebook') + 1, sosial.join(', '));
const akun = SERVICES.filter((s) => s.tab === 'akun').map((s) => s.id);
check('Chrome paling bawah di Akun (setelah Shopee)', akun[akun.length - 1] === 'chrome' && akun[akun.length - 2] === 'shopee', akun.join(', '));
const chrome = SERVICES.find((s) => s.id === 'chrome');
check('URL Chrome umum', chrome.url === 'https://www.google.com/chrome/', chrome.url);
check('semua URL https', SERVICES.every((s) => s.url.startsWith('https://')));
check('id layanan unik', new Set(SERVICES.map((s) => s.id)).size === SERVICES.length);
check('akun awal Muse AI = 11', SEED.length === 11, `dapat ${SEED.length}`);
check('id akun awal stabil & unik', new Set(SEED.map((a) => a.id)).size === 11 && SEED[0].id === 'muse-01' && SEED[10].id === 'muse-11');
check('akun awal tanpa password', SEED.every((a) => !('password' in a) && !('token' in a)));

/* --- 3. Logo asli untuk semua layanan --- */
/* v1.1.32: 5 layanan memakai file logo ASLI sebagai <img> (Muse PNG
 * dari user + 4 file SVG resmi) — bukan inline SVG, supaya tidak ada
 * lagi fill url(#...) yang bisa gagal ter-resolve (logo Gemini jadi
 * kotak putih kosong). Sisanya tetap inline SVG glyph resmi. */
const IMG_LOGOS = { muse: 'assets/muse.png', gemini: 'assets/gemini.png', n8n: 'assets/n8n.png', gmail: 'assets/gmail.svg', instagram: 'assets/instagram.svg', outlook: 'assets/outlook.svg' };
vm.runInContext(read('renderer/logos.js'), sandbox);
for (const svc of SERVICES) {
  const svg = sandbox.window.logoSVG(svc.id);
  if (IMG_LOGOS[svc.id]) {
    check(`logo ${svc.id} = file logo asli (${IMG_LOGOS[svc.id]})`, typeof svg === 'string' && svg.includes('<img') && svg.includes(IMG_LOGOS[svc.id]), svg.slice(0, 80));
    check(`file logo ${svc.id} ada`, fs.existsSync(path.join(root, 'renderer', IMG_LOGOS[svc.id])));
    continue;
  }
  check(`logo ${svc.id}`, typeof svg === 'string' && svg.includes('<svg') && svg.length > 50, 'mengembalikan SVG');
}
check('logo Chrome bukan glyph satu warna (ada multi-warna)', read('renderer/logos.js').includes('chromeLogo'));
/* v1.1: setiap referensi gradient url(#xxx) harus punya definisinya
 * di dalam SVG yang sama — kalau tidak, fill gagal dan logo jadi
 * kotak putih kosong (dulu terjadi di Instagram, Gemini, Dola, Outlook). */
for (const svc of SERVICES) {
  const svg = sandbox.window.logoSVG(svc.id);
  if (IMG_LOGOS[svc.id]) continue; /* file <img> asli — bukan inline SVG, tidak ada gradient url(#). */
  const refs = [...svg.matchAll(/url\(#([A-Za-z0-9_-]+)\)/g)].map((m) => m[1]);
  const missing = refs.filter((id) => !svg.includes(`<linearGradient id="${id}"`) && !svg.includes(`<radialGradient id="${id}"`));
  check(`logo ${svc.id}: semua gradient terdefinisi (${refs.length ? refs.join(', ') : 'tanpa gradient'})`, missing.length === 0, missing.length ? `hilang: ${missing.join(', ')}` : '');
  check(`logo ${svc.id}: ada isi terlihat (path/rect/circle/ellipse/polygon)`, /<(path|rect|circle|ellipse|polygon)[ >]/.test(svg));
}

/* --- 4. Isolasi sesi di main.js --- */
function stripComments(src) {
  return src.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|\s)\/\/.*$/gm, '$1');
}
const main = read('main.js');
check('main memakai WebContentsView', main.includes('WebContentsView'));
check('main memakai session partition persist:', main.includes('partitionFor') && main.includes('persist:'));
check('partition stabil dari serviceId+accountId (bukan email)', /partitionFor\(serviceId, accountId\)/.test(stripComments(main)) && !/partition.*email/i.test(stripComments(main)));
check('logout per akun = clearStorageData pada partition itu', main.includes('clearStorageData'));
check('popup login dibuka di view yang sama (setWindowOpenHandler)', main.includes('setWindowOpenHandler'));
check('tidak ada jalur ke Chrome luar (openExternal hanya untuk situs VPN gratis resmi, bukan akun)', /VPN_PROVIDER_URLS/.test(main) && read('renderer/renderer.js').includes("'https://protonvpn.com/free-vpn'") && read('renderer/renderer.js').includes("'https://windscribe.com/'"));
check('tombol/menu "Buka di Tab Baru" membuka tab browser internal', main.includes("'viewer:open-browser-tab'") && main.includes('persist:browser') && read('renderer/renderer.js').includes('openBrowserTab'));
check('penyimpanan membuang field kredensial', main.includes('FORBIDDEN_KEYS') && main.includes("'password'"));
check('tidak ada klaim "Terhubung" di main.js (di luar komentar)', !/Terhubung/.test(stripComments(main)));
/* --- Keamanan v1.1.12 --- */
check('keamanan: izin perangkat ditolak (setPermissionRequestHandler -> false)', main.includes('setPermissionRequestHandler') && main.includes('callback(false)'));
check('keamanan: navigasi tab hanya https (will-navigate)', main.includes("wc.on('will-navigate'") && main.includes("startsWith('https:')"));
check('keamanan: popup hanya https', main.includes("if (!String(popupUrl).startsWith('https:')) return { action: 'deny' }"));
check('keamanan: webview tidak bisa menempel (will-attach-webview)', main.includes("will-attach-webview") && main.includes('preventDefault()'));
check('keamanan: download berbahaya diblokir (.exe/.msi/.bat/.ps1)', main.includes('DANGEROUS_DOWNLOAD') && main.includes('item.cancel()'));
check('keamanan: accounts.json dienkripsi safeStorage kalau tersedia', main.includes('safeStorage.encryptString') && main.includes('safeStorage.decryptString'));
check('keamanan: webSecurity + allowRunningInsecureContent false di semua webPreferences', (main.match(/webSecurity: true/g) || []).length >= 2 && main.includes('function createViewForTab') && main.includes('allowRunningInsecureContent: false'));
check('keamanan: CSP sudah ada di renderer/index.html', read('renderer/index.html').includes('Content-Security-Policy'));

/* --- 5. Renderer: tanpa status palsu / password --- */
const renderer = read('renderer/renderer.js');
const html = read('renderer/index.html');
/* --- Pembeda proxy v1.1.12: tanda SAMA di mana-mana + negara proxy --- */
check('proxy: tab akun ber-proxy punya lencana PROXY + class tab-proxy', renderer.includes('tab-proxy-badge') && renderer.includes("el.className += ' tab-proxy'"));
check('proxy: kartu akun ber-proxy punya class card-proxy-on + lencana pill', renderer.includes('card-proxy-on') && read('renderer/styles.css').includes('.card-proxy-on'));
check('proxy: address bar punya lencana proxy (#proxyBadge)', html.includes('id="proxyBadge"') && renderer.includes("$('#proxyBadge')"));
check('proxy: lencana menampilkan negara proxy (proxyLabel pakai countryName/region)', renderer.includes('proxyLabel') && renderer.includes('countryName') && renderer.includes('region'));
/* --- Auto-update via GitHub v1.1.13 --- */
check('update: electron-updater terpasang (dependencies)', (function(){ try { const d = JSON.parse(read('package.json')); return !!(d.dependencies && d.dependencies['electron-updater']); } catch (e) { return false; } })());
check('update: konfigurasi publish github ada di package.json (owner placeholder jelas)', (function(){ try { const d = JSON.parse(read('package.json')); const pub = d.build && d.build.publish; return pub && pub.provider === 'github' && typeof pub.owner === 'string' && typeof pub.repo === 'string'; } catch (e) { return false; } })());
check('update: main memakai electron-updater + quitAndInstall hanya setelah update diunduh', main.includes("require('electron-updater')") && main.includes('quitAndInstall') && main.includes('updateAvailableInfo') && main.includes('autoDownload = false'));
check('update: tombol Cek Pembaruan ada di toolbar dashboard (bukan bar atas)', read('renderer/index.html').includes('id="checkUpdateBtn"') && read('renderer/index.html').includes('Cek Pembaruan'));
check('update: status jujur kalau repo belum disiapkan (tidak ada klaim update palsu)', main.includes('Belum bisa cek update') && renderer.includes("if (updateCheckByUser) toast(data.message"));
check('update v1.1.17: publish owner = 369isme, repo = AkunHub', (function(){ try { const d = JSON.parse(read('package.json')); const pub = d.build && d.build.publish; return pub && pub.provider === 'github' && pub.owner === '369isme' && pub.repo === 'AkunHub'; } catch (e) { return false; } })());
check('update v1.1.17: build.publish.releaseType = "release" (supaya publish ke release yang sudah ada, bukan draft)', (function(){ try { const d = JSON.parse(read('package.json')); const pub = d.build && d.build.publish; return pub && pub.releaseType === 'release'; } catch (e) { return false; } })());
check('update v1.1.17: tidak ada lagi owner lama 369isme-create di konfigurasi aktif', !read('package.json').includes('369isme-create') && !read('UPDATE-CARA-PAKAI.md').includes('github.com/369isme-create/AkunHub.git') && !read('UPDATE_REPO.md').includes('"owner": "369isme-create"'));
check('update v1.1.14: tidak ada lagi placeholder GANTI-OWNER di kode/dokumen', ['main.js','preload.js','renderer/renderer.js','renderer/index.html','package.json','README.md','UPDATE_REPO.md','UPDATE-CARA-PAKAI.md'].every((f) => !read(f).includes('GANTI-OWNER')));
check('update: workflow build-release.yml ada (build Windows di GitHub Actions)', fs.existsSync('.github/workflows/build-release.yml') && read('.github/workflows/build-release.yml').includes('windows-latest') && read('.github/workflows/build-release.yml').includes('--publish always'));
check('update: panduan UPDATE-CARA-PAKAI.md + UPDATE_REPO.md ada', fs.existsSync('UPDATE-CARA-PAKAI.md') && fs.existsSync('UPDATE_REPO.md'));
/* --- Frameless seperti Chrome v1.1.12 --- */
check('frameless: tab strip ada di luar #viewer dan sebelum #dashboard (elemen paling atas)', read('renderer/index.html').indexOf('id="tabStrip"') < read('renderer/index.html').indexOf('id="dashboard"') && read('renderer/index.html').indexOf('id="tabStrip"') < read('renderer/index.html').indexOf('id="viewer"'));
check('frameless: tidak ada bar/header AkunHub di atas tab strip', !/id="appTitleBar"|id="titleBar"|class="title-bar"/.test(read('renderer/index.html')));
check('frameless: tab strip bisa di-drag, tombol/tab tidak ikut ke-drag (no-drag)', read('renderer/styles.css').includes('-webkit-app-region:drag') && read('renderer/styles.css').includes('-webkit-app-region:no-drag'));
check('frameless: tombol + — □ × tetap ada di tab strip', html.includes('id="newTabBtn"') && html.includes('id="winMinimize"') && html.includes('id="winMaximize"') && html.includes('id="winClose"'));
/* --- Maximize / Restore jendela v1.1.12 --- */
check('maximize: tombol □ jendela ada di kelompok — □ × (winMaximize)', html.includes('id="winMaximize"') && html.includes('id="winMinimize"') && html.includes('id="winClose"'));
check('maximize: handler maximize/restore ada di main (maximize/unmaximize, bukan fullscreen)', main.includes("'window:maximize-toggle'") && main.includes('.maximize()') && main.includes('.unmaximize()') && !/setFullScreen\(true\)/.test(main));
check('maximize: ikon berubah jadi ❐ (dua kotak bertumpuk) saat maksimal + tooltip jelas', renderer.includes("'❐'") && renderer.includes('Pulihkan ukuran jendela') && renderer.includes('Maksimalkan (jendela penuh sampai tepi layar)'));
check('maximize: ukuran/posisi windowed disimpan & dipulihkan (window-state.json)', main.includes('window-state.json') && main.includes('saveWindowedBounds') && main.includes('setBounds(windowedBounds)'));
check('maximize: klik ganda tab strip = maximize/restore', renderer.includes("dblclick") && renderer.includes("toggleMaximize()"));
/* --- Tanda proxy langsung berubah v1.1.12 --- */
check('proxy v1.1.12: kartu menampilkan status besar "Proxy aktif → Negara — Wilayah"', renderer.includes('proxyStatusText') && renderer.includes("'Proxy aktif'") && renderer.includes("' → '"));
check('proxy v1.1.12: negara belum dipilih ditampilkan, bukan ditebak', renderer.includes('Negara belum dipilih'));
check('proxy v1.1.12: tab menampilkan lencana PROXY + kode negara', renderer.includes('⬢ PROXY') && renderer.includes('px.country'));
check('proxy v1.1.12: toggle proxy dari menu ••• langsung perbarui tab + address bar (renderTabStrip)', renderer.includes('tanpa renderTabStrip'));
check('proxy v1.1.12: negara proxy SENDIRI dari label pilihan user (countryName); deteksi IP hanya untuk proxy GRATIS di main', renderer.includes('px.countryName') && !/fetch\(/.test(renderer) && main.includes('ip-api.com'));
/* --- Zoom dashboard v1.1.12 --- */
check('zoom: kontrol − / persentase / + ada di toolbar dashboard (bukan bar atas)', html.includes('id="zoomOutBtn"') && html.includes('id="zoomInBtn"') && html.includes('id="zoomLabel"'));
check('zoom: rentang 50-150% langkah 10% default 100%', renderer.includes('ZOOM_MIN = 50') && renderer.includes('ZOOM_MAX = 150') && renderer.includes('ZOOM_STEP = 10') && renderer.includes('let zoomLevel = 100'));
check('zoom: zoom hanya ubah ukuran kartu, jumlah kolom mengikuti baris per kolom (v1.1.18)', (function(){ const blocks = read('renderer/styles.css').match(/\.cards\{[^}]*\}/g) || []; const grid = blocks.find((b) => b.includes('display:grid')); return !!grid && !grid.includes('repeat(4,1fr)') && grid.includes('grid-auto-flow:column'); })());
check('zoom: level tersimpan di store settings dan dimuat lagi', renderer.includes('settings: { zoom: zoomLevel, rowsPerColumn, theme, disabledServices, providersLang, tabSleepMinutes }') && renderer.includes('data.settings.zoom') && main.includes('settings.zoom'));
check('zoom: shortcut Ctrl + / Ctrl - / Ctrl 0', renderer.includes("e.key === '+'") && renderer.includes("e.key === '-'") && renderer.includes("e.key === '0'"));
check('zoom: isi tab aktif ikut di-zoom via setZoomFactor (per WebContents, bukan partition)', main.includes("'viewer:set-zoom'") && main.includes('setZoomFactor') && read('preload.js').includes('setZoomFactor'));
check('v1.1.12: address bar bersih — tidak ada tombol ← → ⟳, —, ⏻, ↗ (hanya kotak URL + lencana proxy)', !html.includes('id="navBack"') && !html.includes('id="navForward"') && !html.includes('id="navRefresh"') && !html.includes('id="minimizeTab"') && !html.includes('id="viewerLogout"') && !html.includes('id="viewerOpenTab"') && html.includes('id="urlInput"') && html.includes('id="proxyBadge"'));
/* v1.1.28: "Terhubung" BOLEH muncul hanya sebagai status endpoint
 * kompatibel HASIL TES NYATA (kamus I18N + pesan tes) — bukan status
 * login akun / provider. Semua kemunculan sah dicatat di sini. */
const legitTerhubung = ["'common.connected': 'Terhubung'", '<b>Terhubung</b> hanya setelah tes nyata berhasil', "'compat.testOk': 'Terhubung"];
let scrubbedRenderer = stripComments(renderer);
for (const s of legitTerhubung) scrubbedRenderer = scrubbedRenderer.split(s).join('');
check('renderer tidak menampilkan "Terhubung" palsu (hanya status kompatibel hasil tes nyata)', !/Terhubung/.test(scrubbedRenderer) && !/Terhubung/.test(html));
check('renderer tidak punya input password akun (hanya field API Key kompatibel yang ter-mask)', (function(){ const pw = html.match(/<input[^>]*type="password"[^>]*>/g) || []; return pw.length === 1 && pw[0].includes('id="fCompatKey"') && !/password/i.test(stripComments(renderer)); })());
check('renderer memakai window.istana (preload), bukan Node langsung', renderer.includes('window.istana.') && !/require\(['"]electron/.test(renderer));
check('BUKA memanggil openViewer (di dalam aplikasi)', renderer.includes('openViewer'));
check('Cek Update jujur (tanpa server update)', renderer.includes('Tidak ada server update'));

/* --- Tambah Layanan (v1.1.17): logo otomatis dari Simple Icons --- */
check('tambah layanan: tombol + Tambah Layanan ada di toolbar dashboard', html.includes('id="addServiceBtn"') && html.includes('Tambah Layanan'));
check('tambah layanan: modal layanan ada (nama/kategori/URL/logo + preview)', html.includes('id="serviceModalScrim"') && html.includes('id="fSvcName"') && html.includes('id="fSvcTab"') && html.includes('id="fSvcUrl"') && html.includes('id="fSvcLogoUrl"') && html.includes('id="svcLogoPreview"'));
check('tambah layanan: slug CapCut = capcut, URL logo = cdn.simpleicons.org/capcut', (function(){ const sb = { window: {}, console }; vm.createContext(sb); vm.runInContext(read('renderer/logos.js'), sb); return sb.window.simpleIconSlug('CapCut') === 'capcut' && sb.window.customLogoUrl({ name: 'CapCut' }) === 'https://cdn.simpleicons.org/capcut'; })());
check('tambah layanan: logo layanan tambahan pakai <img> CDN, bukan glyph bawaan', read('renderer/logos.js').includes('cdn.simpleicons.org') && read('renderer/logos.js').includes('customLogoUrl') && read('renderer/logos.js').includes('logoForService'));
check('tambah layanan: logo gagal dimuat diganti ubin huruf awal (bukan kotak kosong)', read('renderer/renderer.js').includes('bindCustomLogoFallbacks') && read('renderer/logos.js').includes('letterTile'));
check('tambah layanan: CSP mengizinkan gambar dari cdn.simpleicons.org', html.includes('https://cdn.simpleicons.org'));
check('tambah layanan: layanan tambahan disimpan di store (customServices) + digabung ke katalog', renderer.includes('customServices') && renderer.includes('mergeServices') && renderer.includes('customServices, combos, compatConfigs });'));
check('tambah layanan: main menyimpan customServices (hanya field aman, URL harus https)', main.includes('customServices') && main.includes("tab: ['ai', 'sosial', 'akun'].includes(s.tab)"));
check('tambah layanan: URL layanan ditebak dari nama yang dikenal (CapCut -> capcut.com)', renderer.includes('KNOWN_URLS') && renderer.includes("'capcut': 'https://www.capcut.com'"));
check('tambah layanan: layanan tambahan bisa dihapus (tombol ✕ di grup, diblokir kalau masih ada akun)', renderer.includes('data-del-service') && renderer.includes('deleteCustomService') && renderer.includes('Hapus dulu semua akun'));
check('tambah layanan: katalog bawaan tetap 20 (layanan tambahan hanya runtime, bukan hardcode)', SERVICES.length === 20);

/* --- 6. Tab seperti Chrome (v1.1) --- */
/* --- Urutan ke bawah per kolom (v1.1.18) --- */
check('urutan ke bawah (v1.1.18): .cards pakai grid-auto-flow:column dengan baris dari --card-rows', read('renderer/styles.css').includes('grid-auto-flow:column') && read('renderer/styles.css').includes('grid-template-rows:repeat(var(--card-rows,4),auto)'));
check('urutan ke bawah (v1.1.18): grid tetap di tengah (justify-content:center)', read('renderer/styles.css').includes('justify-content:center'));
check('urutan ke bawah (v1.1.18): kontrol Baris ↓ ada di toolbar dashboard', html.includes('id="rowsMinusBtn"') && html.includes('id="rowsPlusBtn"') && html.includes('id="rowsLabel"'));
check('urutan ke bawah (v1.1.18): default 4 baris, rentang 2-12', renderer.includes('let rowsPerColumn = 4') && renderer.includes('ROWS_MIN = 2') && renderer.includes('ROWS_MAX = 12'));
check('urutan ke bawah (v1.1.18): jumlah baris tersimpan di settings dan dimuat lagi', renderer.includes('rowsPerColumn') && renderer.includes('data.settings.rowsPerColumn') && renderer.includes('--card-rows'));
check('tutup tab (v1.1.18): tombol × di tiap tab lebih besar dan jelas (28px)', read('renderer/styles.css').includes('.tab-close') && read('renderer/styles.css').includes('width:28px'));
check('tutup tab (v1.1.18): menu ••• akun punya "Tutup tab akun ini"', html.includes('data-act="closetab"') && renderer.includes("act === 'closetab'"));
check('tutup tab (v1.1.18): Ctrl+W menutup tab aktif', renderer.includes("e.key === 'w'") && renderer.includes('closeTab(activeTabId)'));
check('jendela (v1.1.18): posisi/ukuran tersimpan dijepit ke layar supaya bar atas tidak hilang', main.includes('clampBoundsToScreen') && main.includes('getPrimaryDisplay') && main.includes('workArea'));

/* --- Ikut mengecil, tetap kelihatan (v1.1.19) --- */
check('ikut mengecil (v1.1.19): toolbar dashboard bisa membungkus (flex-wrap) supaya kontrol tidak terpotong', read('renderer/styles.css').includes('.toolbar{display:flex;align-items:center;gap:10px;margin-top:18px;flex-wrap:wrap}'));
check('ikut mengecil (v1.1.19): fitLayout batasi kolom supaya kartu tetap cukup lebar saat jendela dikecilkan', renderer.includes('function fitLayout()') && renderer.includes('maxCols') && renderer.includes("g.style.setProperty('--card-rows'"));
check('ikut mengecil (v1.1.19): fitLayout jalan saat render dan saat jendela di-resize', renderer.includes('fitLayout();') && renderer.includes("window.addEventListener('resize'"));
check('ikut mengecil (v1.1.19): tab aktif digeser ke tampilan di tab strip', renderer.includes('scrollIntoView'));

/* --- Status update hanya muncul kalau ada update (v1.1.20) --- */
check('status update (v1.1.20): bar status kosong kalau repo belum diatur / sudah terbaru', renderer.includes("st.textContent = '';") && renderer.includes('updateCheckByUser'));
check('status update (v1.1.20): status tetap tampil saat update tersedia / mengunduh / sudah diunduh', renderer.includes("st.textContent = 'Update tersedia v'") && renderer.includes("st.textContent = 'Update v'"));
check('status update (v1.1.20): hasil tanpa update hanya jadi toast kalau user yang menekan Cek Pembaruan', renderer.includes("if (updateCheckByUser) toast("));

/* --- Tab strip tidak lagi tertutup viewer (v1.1.21) --- */
check('tab strip kelihatan (v1.1.21): viewer mulai di bawah tab strip, bukan inset:0', read('renderer/styles.css').includes('top:var(--viewer-top,48px)') && !read('renderer/styles.css').includes('#viewer{position:fixed;inset:0'));
check('tab strip kelihatan (v1.1.21): layoutViewer atur top viewer dari tinggi tab strip', renderer.includes('function layoutViewer()') && renderer.includes("--viewer-top") && renderer.includes('strip.offsetHeight'));
check('tab strip kelihatan (v1.1.21): layoutViewer dipanggil saat viewer dibuka, tab strip di-render, dan jendela di-resize', renderer.includes('layoutViewer();'));

/* --- Tab ala Chrome + proxy gratis + VPN sistem (v1.1.22) --- */
check('tab ala Chrome (v1.1.22): × pojok kanan menutup jendela, bukan tab', renderer.includes('closeWindow()') && main.includes("'window:close'"));
check('tab ala Chrome (v1.1.22): klik tengah pada tab menutup tab', renderer.includes("auxclick") && renderer.includes('e.button !== 1'));
check('tab ala Chrome (v1.1.22): × tab dan × jendela merah saat hover', read('renderer/styles.css').includes('.tab-close:hover{background:#e81123') && read('renderer/styles.css').includes('.win-btn-close:hover{background:#e81123'));
check('proxy gratis (v1.1.22): main cari + uji proxy publik, negara dideteksi dari IP', main.includes('findFreeProxy') && main.includes('api.proxyscrape.com') && main.includes('ip-api.com') && main.includes("'free-proxy:find'"));
check('proxy gratis (v1.1.22): mode koneksi per akun + menu ON/OFF sekali klik', renderer.includes('function connModeOf') && renderer.includes('function effectiveProxyOf') && renderer.includes("act === 'freeproxy'"));
check('VPN sistem (v1.1.22): jujur tidak punya server VPN sendiri, hanya dua situs resmi yang diizinkan', main.includes('VPN_PROVIDER_URLS') && main.includes('protonvpn.com') && renderer.includes("act === 'vpn'") && renderer.includes('tidak punya server VPN sendiri'));
check('proxy gratis (v1.1.22): modal Koneksi + tombol cari proxy + tombol VPN', read('renderer/index.html').includes('fConnMode') && read('renderer/index.html').includes('fFreeFindBtn') && read('renderer/index.html').includes('fVpnProtonBtn'));

/* --- Pilih negara proxy gratis (v1.1.23) --- */
check('pilih negara proxy gratis (v1.1.23): main filter ProxyScrape per negara, gagal jujur kalau negara itu kosong', main.includes('country=${countryParam}') && main.includes("countryParam === 'all'") && main.includes('Tidak ada proxy gratis untuk negara itu'));
check('pilih negara proxy gratis (v1.1.23): modal ada dropdown negara + disimpan per akun', read('renderer/index.html').includes('fFreeCountry') && renderer.includes('freeCountry') && renderer.includes("country: acc.freeCountry"));
check('VPN (v1.1.23): negara & wilayah VPN dipilih di aplikasi VPN, dijelaskan di modal', read('renderer/index.html').includes('Negara &amp; wilayah VPN dipilih di aplikasi VPN-nya'));

/* --- Tombol Cek Pembaruan benar-benar jalan (v1.1.24) --- */
check('updater jalan (v1.1.24): repo dibaca dari app-update.yml seperti electron-updater, bukan hanya package.json', main.includes('app-update.yml') && main.includes('process.resourcesPath') && main.includes("pick('provider')"));
check('updater jalan (v1.1.24): cadangan package.json saat dev + konstanta repo 369isme/AkunHub', main.includes('UPDATE_OWNER_FALLBACK') && main.includes("'369isme'") && main.includes("'AkunHub'"));
check('updater jalan (v1.1.24): komentar penyebab bug (build dihapus dari package.json ter-install) tercatat', main.includes('PENYEBAB BUG v1.1.13'));

/* --- Proxy Gratis benar-benar dicari sampai ketemu (v1.1.25) --- */
check('proxy gratis v1.1.25: sumber utama Geonode (data kesehatan: lastChecked, latensi)', main.includes('proxylist.geonode.com') && main.includes('sort_by=lastChecked'));
check('proxy gratis v1.1.25: sampai 30 kandidat, bukan 6', main.includes('candidates.length >= 30'));
check('proxy gratis v1.1.25: uji paralel 5 sekaligus di partisi sementara (terisolasi)', main.includes('testFreeProxyCandidate') && main.includes('tmp-proxy-') && main.includes('Promise.all(batch.map'));
check('proxy gratis v1.1.25: ProxyScrape & GitHub tetap jadi cadangan', main.includes('api.proxyscrape.com') && main.includes('TheSpeedX/PROXY-List'));
check('proxy gratis v1.1.25: pesan gagal menyebut 30 kandidat & saran Proxy Sendiri', main.includes('menguji 30 kandidat'));

/* --- Menu ••• bisa digulir & tidak mentok (v1.1.25) --- */
check('menu v1.1.25: CSS max-height + overflow-y auto supaya bisa digulir', read('renderer/styles.css').includes('max-height:min(78vh,560px)') && read('renderer/styles.css').includes('overflow-y:auto'));
check('menu v1.1.25: posisi dihitung dari tinggi & lebar ASLI menu, bukan angka tetap 260', read('renderer/renderer.js').includes('menuEl.offsetHeight') && read('renderer/renderer.js').includes('menuEl.offsetWidth'));

/* --- Preset Tambah Layanan: 40 provider MAAM (v1.1.26, +2 di v1.1.28) --- */
/* Satu sumber data: renderer/presets.js (disalin dari katalog terverifikasi).
 * slug string = logo Simple Icons SUDAH terverifikasi ada; slug null =
 * SUDAH terverifikasi TIDAK ada — langsung ubin huruf, jangan ditebak. */
vm.runInContext(read('renderer/presets.js'), sandbox);
const PRESETS = sandbox.window.PRESET_PROVIDERS;
const PRESET_SECTIONS = sandbox.window.PRESET_SECTIONS;
check('preset v1.1.26: jumlah preset = 40', PRESETS.length === 40, `dapat ${PRESETS.length}`);
check('preset v1.1.26: 4 grup (OAuth/Gratis/API Key/Kompatibel API Key)', JSON.stringify(PRESET_SECTIONS) === JSON.stringify(['OAuth', 'Gratis', 'API Key', 'Kompatibel API Key']), (PRESET_SECTIONS || []).join(', '));
const presetBySection = (sec) => PRESETS.filter((p) => p.section === sec).length;
check('preset v1.1.26: OAuth 7, Gratis 4, API Key 28, Kompatibel API Key 1', presetBySection('OAuth') === 7 && presetBySection('Gratis') === 4 && presetBySection('API Key') === 28 && presetBySection('Kompatibel API Key') === 1, `OAuth ${presetBySection('OAuth')}, Gratis ${presetBySection('Gratis')}, API Key ${presetBySection('API Key')}, Kompatibel ${presetBySection('Kompatibel API Key')}`);
check('preset v1.1.26: semua URL https', PRESETS.every((p) => p.url.startsWith('https://')));
check('preset v1.1.26: nama preset unik', new Set(PRESETS.map((p) => p.name.toLowerCase())).size === PRESETS.length);
check('preset v1.1.26: tidak ada preset bernama Gemini/ChatGPT/Claude (sudah ada di bawaan)', !PRESETS.some((p) => ['gemini', 'chatgpt', 'claude'].includes(p.name.toLowerCase())));
check('preset v1.1.26: Gemini diganti Google AI Studio (aistudio.google.com)', (function(){ const p = PRESETS.find((x) => x.name === 'Google AI Studio'); return !!p && p.url === 'https://aistudio.google.com/'; })());
check('preset v1.1.26: OpenAI pakai platform.openai.com (beda dari ChatGPT)', (function(){ const p = PRESETS.find((x) => x.name === 'OpenAI'); return !!p && p.url === 'https://platform.openai.com/'; })());
check('preset v1.1.26: Anthropic pakai console.anthropic.com (beda dari Claude)', (function(){ const p = PRESETS.find((x) => x.name === 'Anthropic'); return !!p && p.url === 'https://console.anthropic.com/'; })());
check('preset v1.1.26: Claude Code ada dan beda dari Claude', (function(){ const p = PRESETS.find((x) => x.name === 'Claude Code'); return !!p && p.url !== 'https://claude.ai'; })());
const withLogo = PRESETS.filter((p) => typeof p.slug === 'string' && p.slug);
const noLogo = PRESETS.filter((p) => p.slug === null);
check('preset v1.1.26: 21 preset berlogo, 19 tanpa logo (slug null)', withLogo.length === 21 && noLogo.length === 19, `berlogo ${withLogo.length}, tanpa logo ${noLogo.length}`);
/* v1.1.28: logo ASLI lokal untuk ke-40 preset (aset di
 * renderer/assets/providers/) — 16 dari Simple Icons, 17 dari
 * situs resmi provider, OpenAI dari glyph resmi di logos.js.
 * CDN hanya cadangan untuk layanan yang diketik manual. */
check('logo v1.1.28: ke-40 preset punya field logo', PRESETS.every((p) => typeof p.logo === 'string' && !!p.logo), PRESETS.filter((p) => !p.logo).map((p) => p.name).join(', ') || 'semua ada');
check('logo v1.1.28: file aset logo ada di disk untuk ke-40 preset', PRESETS.every((p) => fs.existsSync(path.join(root, 'renderer', 'assets', 'providers', p.logo))), PRESETS.filter((p) => !fs.existsSync(path.join(root, 'renderer', 'assets', 'providers', p.logo))).map((p) => p.name).join(', ') || 'semua ada');
check('logo v1.1.28: LOCAL_PROVIDER_LOGOS mencakup ke-40 nama preset', PRESETS.every((p) => sandbox.window.localProviderLogo(p.name) === p.logo), PRESETS.filter((p) => sandbox.window.localProviderLogo(p.name) !== p.logo).map((p) => p.name).join(', ') || 'semua cocok');
check('logo v1.1.28: customLogoUrl preset = aset lokal (bukan CDN)', PRESETS.every((p) => sandbox.window.customLogoUrl({ name: p.name, slug: p.slug, logo: p.logo, custom: true }) === 'assets/providers/' + p.logo));
check('logo v1.1.28: preset tanpa logo Simple Icons pun dapat aset lokal (bukan huruf awal)', noLogo.every((p) => sandbox.window.customLogoUrl({ name: p.name, slug: p.slug, logo: p.logo, custom: true }) === 'assets/providers/' + p.logo));
check('logo v1.1.28: logoForService preset = <img> aset lokal', PRESETS.every((p) => { const h = sandbox.window.logoForService({ name: p.name, slug: p.slug, logo: p.logo, custom: true }); return h.includes('<img') && h.includes('assets/providers/' + p.logo); }));
check('logo v1.1.28: nama file logo jahat ditolak (path traversal)', sandbox.window.customLogoUrl({ name: 'X', slug: 'x', logo: '../muse.png', custom: true }) === 'https://cdn.simpleicons.org/x');
check('logo v1.1.33: 35 file aset logo di renderer/assets/providers (34 v1.1.32 − claudecode.svg + claudecode.png + opencode.svg)', fs.readdirSync(path.join(root, 'renderer', 'assets', 'providers')).length === 35, String(fs.readdirSync(path.join(root, 'renderer', 'assets', 'providers')).length));
check('preset v1.1.26: id preset unik & tidak bentrok dengan id bawaan', (function(){ const ids = PRESETS.map((p) => sandbox.window.presetServiceId(p.name)); const builtin = new Set(SERVICES.map((s) => s.id)); return new Set(ids).size === ids.length && ids.every((id) => !builtin.has(id) && id.startsWith('custom-')); })());
check('preset v1.1.26: id Google AI Studio & NanoBanana beda (slug logo sama)', sandbox.window.presetServiceId('Google AI Studio') !== sandbox.window.presetServiceId('NanoBanana'));
/* KNOWN_URLS: mengetik nama preset manual harus terisi URL resminya. */
const knownUrlsSrc = renderer.match(/const KNOWN_URLS = (\{[\s\S]*?\r?\n\});/);
const knownUrls = knownUrlsSrc ? vm.runInNewContext('(' + knownUrlsSrc[1] + ')') : {};
check('preset v1.1.26: KNOWN_URLS berisi ke-40 nama preset + URL resminya', PRESETS.every((p) => knownUrls[p.name.toLowerCase()] === p.url), PRESETS.filter((p) => knownUrls[p.name.toLowerCase()] !== p.url).map((p) => p.name).join(', ') || 'semua cocok');
check('preset v1.1.26: KNOWN_SLUGS berisi ke-21 slug logo preset', withLogo.every((p) => sandbox.window.simpleIconSlug(p.name) === p.slug), withLogo.filter((p) => sandbox.window.simpleIconSlug(p.name) !== p.slug).map((p) => p.name).join(', ') || 'semua cocok');
/* v1.1.28: 2 preset yang ketinggalan dari screenshot Providers MAAM (dulu 38, kini 40). */
check('preset v1.1.28: Minimax (China) ada — konsol China platform.minimax.cn, logo minimax', (function(){ const p = PRESETS.find((x) => x.name === 'Minimax (China)'); return !!p && p.section === 'API Key' && p.url === 'https://platform.minimax.cn/' && p.slug === 'minimax'; })());
check('preset v1.1.28: Alibaba (API Key) ada — konsol Bailian, logo alibabacloud', (function(){ const p = PRESETS.find((x) => x.name === 'Alibaba'); return !!p && p.section === 'API Key' && p.url === 'https://bailian.console.aliyun.com/' && p.slug === 'alibabacloud'; })());
check('preset v1.1.28: Minimax (China) id-nya beda dari Minimax Coding (boleh berbagi slug logo)', sandbox.window.presetServiceId('Minimax (China)') !== sandbox.window.presetServiceId('Minimax Coding'));
check('preset v1.1.28: Alibaba / Alibaba Intl / Alibaba Chat id-nya masing-masing beda', (function(){ const ids = ['Alibaba', 'Alibaba Intl', 'Alibaba Chat'].map((n) => sandbox.window.presetServiceId(n)); return new Set(ids).size === 3; })());
check('preset v1.1.28: urutan sesuai screenshot — Minimax (China) setelah Minimax Coding, Alibaba sebelum Alibaba Intl', (function(){ const names = PRESETS.map((p) => p.name); return names.indexOf('Minimax (China)') === names.indexOf('Minimax Coding') + 1 && names.indexOf('Alibaba') === names.indexOf('Alibaba Intl') - 1; })());
/* UI + logika Tambah Semua (cek sumber, karena renderer butuh DOM). */
check('preset v1.1.26: modal punya kotak preset + daftar + tombol Tambah Semua', html.includes('id="presetList"') && html.includes('id="presetAddAllBtn"') && html.includes('preset-box'));
check('preset v1.1.26: presets.js dimuat sebelum renderer.js', html.indexOf('src="presets.js"') > 0 && html.indexOf('src="presets.js"') < html.indexOf('src="renderer.js"'));
check('preset v1.1.26: renderer punya renderPresetList + fillPresetForm + addAllPresets', renderer.includes('function renderPresetList()') && renderer.includes('function fillPresetForm(p)') && renderer.includes('async function addAllPresets()'));
check('preset v1.1.26: preset di-render berkelompok per section', renderer.includes('window.PRESET_SECTIONS') && renderer.includes('preset-group-title'));
check('preset v1.1.26: ketuk preset mengisi nama + kategori AI + URL + preview', renderer.includes("$('#fSvcTab').value = 'ai'") && renderer.includes('fillPresetForm(p)') && renderer.includes('updateSvcPreview()'));
check('preset v1.1.26: Tambah Semua skip yang sudah ada (cek nama + id) — idempotent', renderer.includes('presetAlreadyAdded(p)') && renderer.includes('s.name.toLowerCase() === p.name.toLowerCase()') && renderer.includes("s.id === window.presetServiceId(p.name)"));
check('preset v1.1.26: Simpan diblokir kalau nama layanan sudah ada (tanpa huruf besar/kecil)', renderer.includes('sudah ada — tidak ditambahkan lagi'));
check('preset v1.1.26: daftar preset di-render ulang saat modal dibuka', renderer.includes('renderPresetList();') && renderer.includes('function openServiceModal()'));
check('preset v1.1.26: tombol Tambah Semua nonaktif kalau semua preset sudah ada', renderer.includes("allBtn.disabled = missing === 0"));
check('preset v1.1.26: tidak ada status "Terhubung" di preset (layanan baru 0 akun)', !/Terhubung/.test(read('renderer/presets.js')) && renderer.includes('mulai dari 0 akun'));
check('preset v1.1.26: main mempertahankan slug null saat menyimpan (bukan jadi string kosong)', main.includes("s.slug === null ? null : String(s.slug"));
check('preset v1.1.26: CSS preset ada (kotak, grup, item, tombol Tambah Semua)', read('renderer/styles.css').includes('.preset-box') && read('renderer/styles.css').includes('.preset-items') && read('renderer/styles.css').includes('.preset-add-all'));

/* --- Layar Providers + menu utama (v1.1.28) --- */
/* Satu sidebar kiri = menu utama; halaman-halamannya berfungsi
 * nyata; TIDAK ADA status/angka/endpooint palsu. */
const styles = read('renderer/styles.css');
const sideItems = ['dashboard', 'endpoint', 'providers', 'proxy-pools', 'combos', 'usage', 'quota', 'mitm', 'cli', 'log', 'settings', 'shutdown'];
check('providers v1.1.28: html punya #homeView + sidebar + 10 halaman', html.includes('id="homeView"') && html.includes('id="mainSidebar"') && html.includes('id="homeContent"') && ['endpoint', 'providers', 'proxy-pools', 'combos', 'usage', 'quota', 'mitm', 'cli', 'log', 'settings'].every((p) => html.includes('id="page-' + p + '"')));
check('providers v1.1.28: sidebar punya 12 item menu (dashboard..shutdown)', sideItems.every((p) => html.includes('data-page="' + p + '"')));
check('providers v1.1.28: modal endpoint kompatibel ada (nama/base URL/key/tes/simpan)', html.includes('id="compatModalScrim"') && html.includes('id="fCompatName"') && html.includes('id="fCompatBaseUrl"') && html.includes('id="fCompatKey"') && html.includes('id="compatTestBtn"') && html.includes('id="compatSave"'));
check('providers v1.1.28: renderer punya navigasi + semua render halaman', ['function showHomePage(', 'function renderProvidersPage(', 'function renderEndpointPage(', 'function renderProxyPoolsPage(', 'function renderCombosPage(', 'function renderUsagePage(', 'function renderQuotaPage(', 'function renderMitmPage(', 'function renderCliPage(', 'function renderLogPage(', 'function renderSettingsPage('].every((f) => renderer.includes(f)));
check('providers v1.1.28: kartu provider = komponen preset + status akun jujur (N akun, bukan status koneksi palsu)', renderer.includes('function providerCardHTML(') && renderer.includes('function fmtAccounts(') && !/1 Connected/.test(stripComments(renderer)));
check('providers v1.1.28: Test All pakai ping main (tes keterjangkauan nyata)', renderer.includes('function testAllSection(') && renderer.includes('window.istana.pingProvider(') && renderer.includes('function testEndpoint('));
check('providers v1.1.28: TIDAK ada endpoint localhost (AkunHub bukan router lokal)', (function(){ const m = renderer.match(/const PROVIDER_ENDPOINTS = (\{[\s\S]*?\r?\n\});/); if (!m) return false; const obj = vm.runInNewContext('(' + m[1] + ')'); return Object.values(obj).every((v) => !/localhost|127\.0\.0\.1/.test(String(v))); })());
check('providers v1.1.28: Endpoint jujur — halaman bilang AkunHub bukan router lokal', renderer.includes('BUKAN router AI lokal') || renderer.includes('is NOT a local AI router'));
check('providers v1.1.28: MITM hanya penjelasan (tanpa tombol/kontrol)', (function(){ const m = renderer.match(/function renderMitmPage\(\) \{([\s\S]*?)\n\}/); return !!m && !m[1].includes('<button') && !m[1].includes('data-prov-act'); })());
check('providers v1.1.28: Quota Tracker jujur (tidak bisa membaca kuota, tanpa angka karangan)', renderer.includes('tidak bisa membaca kuota') && renderer.includes('common.openSite'));
check('providers v1.1.28: Usage hanya statistik akun nyata', renderer.includes('function renderUsagePage(') && renderer.includes('Statistik akun AkunHub') && !/token|Token/.test(renderer.match(/function renderUsagePage\(\) \{([\s\S]*?)\n\}/)?.[1] || ''));
check('providers v1.1.28: Proxy Pools toggle proxy akun yang sama seperti menu •••', renderer.includes('function renderProxyPoolsPage(') && renderer.includes('function togglePoolProxy(') && renderer.includes('data-prov-act="proxy-toggle"'));
check('providers v1.1.28: Combos tersimpan + buka combo membuka akun tiap layanan', renderer.includes('function renderCombosPage(') && renderer.includes('async function openCombo(') && renderer.includes('async function saveCombo('));
check('providers v1.1.28: Console Log nyata + bisa dibersihkan', renderer.includes('function logEvent(') && renderer.includes('APP_LOG') && renderer.includes('data-prov-act="log-clear"'));
check('providers v1.1.28: CLI Tools hanya info (salin perintah + buka docs, tanpa auto-install)', renderer.includes('const CLI_TOOLS') && renderer.includes('data-prov-act="cli-copy"') && renderer.includes('data-prov-act="cli-docs"') && !renderer.includes('child_process'));
check('providers v1.1.28: bahasa EN/ID untuk layar ini (kamus I18N)', renderer.includes('const I18N') && renderer.includes("'nav.dashboard': 'Dashboard'") && renderer.includes("'nav.dashboard': 'Beranda'"));
check('providers v1.1.28: status Terhubung kompatibel HANYA setelah tes berhasil', renderer.includes("status = r && r.ok ? 'connected' : 'failed'") && renderer.includes("c.status = r && r.ok ? 'connected' : 'failed'"));
check('providers v1.1.28: main punya handler ping/test-compatible/quit + DOC_URLS', main.includes("ipcMain.handle('providers:ping'") && main.includes("ipcMain.handle('providers:test-compatible'") && main.includes("ipcMain.handle('app:quit'") && main.includes('const DOC_URLS') && main.includes('function pingUrl(') && main.includes('function testCompatible('));
/* v1.1.28 perbaikan pasca smoke test (15 gagal — 12 ekspektasi tes, 3 produk). */
check('providers v1.1.28: seksi Endpoint Kompatibel disembunyikan saat kosong (halaman = 4 seksi seperti foto)', renderer.includes('if (compatConfigs.length) {') && renderer.includes("esc(t('common.compatTitle'))"));
check('providers v1.1.28: Test All ping paralel (bukan satu-satu)', renderer.includes('Promise.allSettled(items.map((p) => window.istana.pingProvider(p.url)))'));
check('providers v1.1.28: toggle provider render optimistis (render dulu, baru simpan)', /render\(\);\r?\n\s+renderProvidersPage\(\);\r?\n\s+await persist\(\);/.test(renderer));
check('providers v1.1.28: ping/tes/daftar proxy pakai net.fetch Electron (bukan global fetch yang gagal di TLS MITM)', main.includes("net } = require('electron')") && (main.match(/await net\.fetch\(/g) || []).length >= 3 && !/await fetch\(/.test(main.replace(/await tmp\.net\.fetch\(/g, '')));
/* v1.1.29: logo di tabel Endpoint + tombol + langsung ke Dashboard. */
check('endpoint v1.1.29: tiap baris tabel Endpoint menampilkan logo asli provider', (function(){ const m = renderer.match(/function renderEndpointPage\(\) \{([\s\S]*?)\n\}/); if (!m) return false; const b = m[1]; return b.includes('logoForService({ name: p.name') && b.includes('logo-tile sm') && b.includes('ep-cell') && b.includes('bindCustomLogoFallbacks'); })());
check('endpoint v1.1.29: CSS .ep-cell (logo + nama sejajar di tabel)', styles.includes('.prov-table .ep-cell'));
check('endpoint v1.1.29: README menyebut logo Endpoint + tombol + ke Dashboard', read('README.md').includes('v1.1.29') && read('README.md').includes('Endpoint'));
/* v1.1.29: tautan luar dibuka di tab baru + klik tab dari Dashboard. */
check('tautan luar v1.1.29: navigasi ke situs lain dari tab akun dibuka di tab baru (bukan hijack tab)', main.includes('function isSameSite') && main.includes('function openExternalInNewTab') && main.includes('openExternalInNewTab(tab, url)') && main.includes('notify: true'));
check('tautan luar v1.1.29: main beri tahu renderer saat tab baru dibuat dari main (tab-opened)', main.includes("'viewer:tab-opened'") && read('preload.js').includes('onTabOpened') && renderer.includes('onTabOpened'));
check('tautan luar v1.1.29: renderer tambah tab dari tab-opened + tampilkan viewer', /onTabOpened\(\(data\) => \{[\s\S]*?showViewer\(\)/.test(renderer) && renderer.includes('isBrowser: true'));
check('tab v1.1.29: klik tab dari Dashboard menampilkan viewer (switchTab panggil showViewer)', /async function switchTab\(tabId\) \{[\s\S]*?if \(!t\.isNewTab\) showViewer\(\);/.test(renderer));
/* v1.1.30: layanan kosong jadi grid rapi di Dashboard. */
check('dashboard v1.1.30: layanan tanpa akun dikumpulkan jadi grid kotak kecil (bukan panel selebar layar)', /const emptyServices = \[\];[\s\S]*?emptyServices\.push\(svc\)/.test(renderer) && renderer.includes('empty-grid') && renderer.includes('empty-tile'));
check('dashboard v1.1.30: klik kotak layanan kosong membuka tambah akun (data-add)', renderer.includes('empty-tile" data-add="'));
check('dashboard v1.1.30: CSS grid layanan kosong (.empty-grid / .empty-tile)', styles.includes('.empty-grid') && styles.includes('.empty-tile'));
check('dashboard v1.1.30: panel kosong lama (.empty-note) sudah dihapus', !renderer.includes('empty-note') && !styles.includes('.empty-note'));
check('dashboard v1.1.30: README menyebut grid layanan kosong', read('README.md').includes('v1.1.30'));
/* v1.1.31: layanan n8n. */
check('layanan v1.1.31: n8n ada di katalog layanan (tab AI, app.n8n.cloud)', SERVICES.some((s) => s.id === 'n8n' && s.tab === 'ai' && s.name === 'n8n' && s.url === 'https://app.n8n.cloud'));
check('layanan v1.1.31: logo n8n = file gambar user (coral #FF6D5A, 400x400, bukan glyph Simple Icons)', (function(){ const h = sandbox.window.logoSVG('n8n'); if (!h.includes('<img') || !h.includes('assets/n8n.png')) return false; const info = pngInfo(readBin('renderer/assets/n8n.png')); return !!info && info.w === 400 && info.h === 400 && info.colorType === 3 && readBin('renderer/assets/n8n.png').includes(Buffer.from([0xff, 0x6d, 0x5a])); })());
check('layanan v1.1.31: KNOWN_URLS menebak n8n', renderer.includes("'n8n': 'https://app.n8n.cloud'"));
check('layanan v1.1.31: README menyebut n8n', read('README.md').includes('v1.1.31'));
/* v1.1.32: logo 100% asli (file) + Tab Tidur + Endpoint rapi + grid nama terbaca. */
check('logo v1.1.32: Gemini = gambar bintang gradient user (PNG transparan, bukan glyph inline url(#gemGrad))', (function(){ const h = sandbox.window.logoSVG('gemini'); return h.includes('<img') && h.includes('assets/gemini.png') && !h.includes('url(#'); })());
check('logo v1.1.32: Gmail = file SVG resmi "M" 2020 (bukan gambar ulang rect/polygon)', (function(){ const h = sandbox.window.logoSVG('gmail'); return h.includes('<img') && h.includes('assets/gmail.svg') && !h.includes('url(#'); })());
check('logo v1.1.32: Instagram = file SVG resmi 2016 (bukan gradient inline url(#igGrad))', (function(){ const h = sandbox.window.logoSVG('instagram'); return h.includes('<img') && h.includes('assets/instagram.svg') && !h.includes('url(#'); })());
check('logo v1.1.32: Outlook = file SVG resmi 2018 (bukan gambar ulang)', (function(){ const h = sandbox.window.logoSVG('outlook'); return h.includes('<img') && h.includes('assets/outlook.svg') && !h.includes('url(#'); })());
check('logo v1.1.32: file logo Gmail berisi "M" asli 5 path warna Google', (function(){ const f = read('renderer/assets/gmail.svg'); return f.includes('#4285f4') && f.includes('#34a853') && f.includes('#fbbc04') && f.includes('#ea4335') && (f.match(/<path/g) || []).length >= 5; })());
check('logo v1.1.33: file logo Gemini = PNG RGBA transparan 256x256 (gambar user, bintang 4 sisi, kanvas persegi)', (function(){ const info = pngInfo(readBin('renderer/assets/gemini.png')); return !!info && info.w === 256 && info.h === 256 && info.colorType === 6; })());
check('logo v1.1.33: providers/googlegemini.png juga PNG RGBA transparan 256x256 yang sama', (function(){ const info = pngInfo(readBin('renderer/assets/providers/googlegemini.png')); return !!info && info.w === 256 && info.h === 256 && info.colorType === 6; })());
check('logo v1.1.32: id gradient lama yang rapuh sudah tidak ada di logos.js (gemGrad/igGrad/outlookGrad)', !/gemGrad|igGrad|outlookGrad/.test(stripComments(read('renderer/logos.js'))));
check('logo v1.1.32: OpenAI Codex memakai gambar awan ">_" biru-ungu user (codex.png, bukan Blossom) — openai.svg tetap untuk OpenAI/ChatGPT', (function(){ const p = read('renderer/presets.js'); const l = read('renderer/logos.js'); const info = pngInfo(readBin('renderer/assets/providers/codex.png')); const openai = read('renderer/assets/providers/openai.svg'); return p.includes('name: "OpenAI Codex"') && p.includes('logo: "codex.png"') && l.includes("'openai codex': 'codex.png'") && !!info && info.w === 340 && info.h === 330 && info.colorType === 6 && (openai.match(/<path/g) || []).length === 1 && openai.includes('M22.2819 9.8211'); })());
check('logo v1.1.32: Dola pakai id gradient unik per render (bukan satu id tetap)', (function(){ const a = sandbox.window.logoSVG('dola'); const b = sandbox.window.logoSVG('dola'); const ia = (a.match(/id="(dolaGrad-[0-9]+)"/) || [])[1]; const ib = (b.match(/id="(dolaGrad-[0-9]+)"/) || [])[1]; return !!ia && !!ib && ia !== ib && a.includes('url(#' + ia + ')') && b.includes('url(#' + ib + ')'); })());
check('logo v1.1.32: logoSVG tidak lagi memakai url(#...) kecuali Dola ber-id unik', (function(){ const src = stripComments(read('renderer/logos.js')); return !/url\(#(gemGrad|igGrad|outlookGrad|dolaGrad)\)/.test(src) && src.includes("gradId('dolaGrad')") && src.includes("url(#' + gid + ')"); })());
/* Halaman AI Agent (v1.1.32): n8n + Claude Code + Codex + Gemini CLI + Antigravity. */
check('agen v1.1.32: agents.js ada + 5 agen terdefinisi', fs.existsSync(path.join(root, 'renderer', 'agents.js')) && read('renderer/agents.js').includes('id: \'n8n\'') && read('renderer/agents.js').includes('id: \'claude-code\'') && read('renderer/agents.js').includes('id: \'codex\'') && read('renderer/agents.js').includes('id: \'gemini-cli\'') && read('renderer/agents.js').includes('id: \'antigravity\''));
check('agen v1.1.32: sidebar "AI Agent" + halaman index/hub + script agents.js ter-load', read('renderer/index.html').includes('data-page="agents"') && read('renderer/index.html').includes('id="page-agents"') && read('renderer/index.html').includes('id="page-agent"') && read('renderer/index.html').includes('src="agents.js"'));
check('agen v1.1.33: fungsi render + wires + robot foto ada di renderer.js', renderer.includes('function renderAgentsPage(') && renderer.includes('function renderAgentHubPage(') && renderer.includes('function drawAgentWires(') && renderer.includes('function agentRobotHTML(') && renderer.includes('assets/robot-agent.png') && renderer.includes('agentBlink'));
check('agen v1.1.32: halaman agen jujur — blok agen tidak pernah menulis "Terhubung" manual', (function(){ const b = stripComments(renderer.slice(renderer.indexOf('Halaman AI Agent'), renderer.indexOf('Halaman Settings'))); const a = stripComments(read('renderer/agents.js')); return !b.includes('Terhubung') && !a.includes('Terhubung') && b.includes('agentAccountCount'); })());
check('agen v1.1.32: file logo integrasi agen ada (Slack, Salesforce, VS Code, Claude, Figma, GitHub)', ['slack.svg', 'salesforce.svg', 'vscode.svg', 'claude.svg', 'figma.svg', 'github.svg'].every((f) => fs.existsSync(path.join(root, 'renderer', 'assets', f))));
check('agen v1.1.32: Figma 5 warna asli (bukan monokrom hitam)', (function(){ const f = read('renderer/assets/claude.svg'); const g = read('renderer/assets/figma.svg'); return g.includes('#0acf83') && g.includes('#a259ff') && g.includes('#f24e1e') && f.includes('#D97757'); })());
check('agen v1.1.32: tombol hub dari kartu Providers + tile n8n + dispatcher aksi agen', renderer.includes('data-prov-act="open-agent"') && renderer.includes('data-agent-hub="n8n"') && renderer.includes("act === 'agent-provider'") && renderer.includes("act === 'agent-integration'") && renderer.includes("act === 'agent-action'") && renderer.includes("act === 'agent-add-service'"));
check('agen v1.1.32: CSS halaman agen ada (.agent-hub gelap, .agent-ring, .agent-wires, .agent-diagram)', styles.includes('.agent-hub') && styles.includes('.agent-ring') && styles.includes('.agent-wires') && styles.includes('.agent-diagram') && styles.includes('#050514'));
/* Baris ↓ (v1.1.32): kartu lebih sempit supaya Baris benar-benar berpengaruh; label tampilkan baris efektif. */
check('baris v1.1.32: lebar kartu minimum 170px (bukan 260px) + label baris efektif', renderer.includes('CARD_MIN_W = 170') && renderer.includes('function effectiveRows(') && renderer.includes('rowsEff') && !renderer.includes('CARD_MIN_W = 260'));
/* Tab strip (v1.1.32): menutup tab TERAKHIR harus me-render ulang strip — kalau tidak tab hantu tertinggal. */
check('tab v1.1.32: closeViewer me-render ulang tab strip (tidak ada tab hantu)', (function(){ const i = renderer.indexOf('async function closeViewer('); const b = renderer.slice(i, i + 900); return b.includes('renderTabStrip()'); })());
/* Palet v1.1.32 (ditentukan user): dark #0f1115/#16181d/#1e2128/#2a2e38/
 * #e8eaed/#9aa0aa, light #f5f6f8/#ffffff/#e2e5ea/#17181c/#6b7280,
 * aksen biru #3b82f6 + gradasi biru→ungu, toggle teal #2dd4bf,
 * sukses #22c55e, peringatan #f59e0b, gagal #ef4444, tile logo putih. */
check('palet v1.1.32: skema warna baru (dark/light, aksen biru, toggle teal)', styles.includes('--bg:#0f1115') && styles.includes('--panel:#16181d') && styles.includes('--card:#1e2128') && styles.includes('--line:#2a2e38') && styles.includes('--text:#e8eaed') && styles.includes('--muted:#9aa0aa') && styles.includes('--bg:#f5f6f8') && styles.includes('--line:#e2e5ea') && styles.includes('--text:#17181c') && styles.includes('--muted:#6b7280') && styles.includes('--accent:#3b82f6') && styles.includes('linear-gradient(135deg,#3b82f6,#8b5cf6)') && styles.includes('--toggle:#2dd4bf') && styles.includes('--success:#22c55e') && styles.includes('--warning:#f59e0b') && styles.includes('--danger:#ef4444') && styles.includes('.logo-tile') && styles.includes('background:#fff'));
check('palet v1.1.32: tombol utama pakai gradasi aksen biru→ungu (bukan teal)', styles.includes('.open-btn{flex:1;background:var(--accent-grad)') && styles.includes('.btn-ok{background:var(--accent-grad)') && !styles.includes('#1fd3a5') && !styles.includes('#1fd8c3'));
/* Shutdown (v1.1.32): BUKAN halaman — item sidebar langsung memanggil shutdownApp() (dialog konfirmasi native). */
check('shutdown v1.1.32: sidebar Shutdown langsung ke shutdownApp(), bukan halaman', renderer.includes("if (page === 'shutdown') { shutdownApp(); return; }") && !renderer.includes("id=\"page-shutdown\""));
/* Cek Pembaruan (v1.1.32): batas waktu 30 detik supaya tombol tidak macet selamanya di "Mengecek…" kalau jaringan menggantung. */
check('update v1.1.32: cek update dibatasi waktu 30 detik (Promise.race) + hasil null (dev, updater nonaktif) dilaporkan jujur, bukan macet', main.includes('UPDATE_CHECK_TIMEOUT_MS = 30000') && main.includes('Promise.race([autoUpdater.checkForUpdates(), timeout])') && main.includes('if (result === null || result === undefined)') && main.includes('hanya tersedia di aplikasi yang sudah ter-install'));
/* Grid kosong: nama harus terbaca penuh, bukan terpotong satu huruf. */
check('grid v1.1.32: tile lebih lebar (minmax 240px, bukan 190px)', read('renderer/styles.css').includes('.empty-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(240px,1fr))'));
check('grid v1.1.32: nama tile boleh 2 baris (line-clamp 2, bukan 1 baris + ellipsis)', read('renderer/styles.css').includes('-webkit-line-clamp:2') && read('renderer/styles.css').includes('.empty-tile .empty-name') && !/\.empty-tile \.empty-name\{[^}]*white-space:nowrap/.test(read('renderer/styles.css')));
/* Tab Tidur (v1.1.32): tidur otomatis + manual, bangun = partition sama. */
check('tidur v1.1.32: main punya sleepTab/wakeTab/sleepBackgroundTabs/checkTabSleep/startSleepTimer', main.includes('function sleepTab(') && main.includes('function wakeTab(') && main.includes('function sleepBackgroundTabs(') && main.includes('function checkTabSleep(') && main.includes('function startSleepTimer('));
check('tidur v1.1.32: tidur = destroy view, tab + partition tetap (bukan hapus tab)', (function(){ const b = main.slice(main.indexOf('function sleepTab('), main.indexOf('function wakeTab(')); return b.includes('tab.view.webContents.destroy()') && b.includes('tab.view = null') && b.includes('tab.sleeping = true') && !b.includes('views.delete'); })());
check('tidur v1.1.32: bangun = view baru dengan partition yang sama + proxy diterapkan + halaman dimuat lagi', main.includes('await applyProxy(tab.partition, tab.proxy)') && main.includes('createViewForTab(tab)') && main.includes("tab.view.webContents.loadURL(tab.currentUrl || tab.url)"));
check('tidur v1.1.32: timer 60 detik + batas default 15 menit (0 = mati, maks 120)', main.includes('SLEEP_CHECK_MS = 60000') && main.includes('SLEEP_MINUTES_DEFAULT = 15') && main.includes('SLEEP_MINUTES_MAX = 120') && main.includes('setInterval(checkTabSleep, SLEEP_CHECK_MS)'));
check('tidur v1.1.32: tab aktif tidak pernah ditidurkan (otomatis & manual)', main.includes("if (tabId === activeTabId) return { ok: false, error: 'Tab yang sedang aktif tidak bisa ditidurkan.' }") && main.includes('if (tabId === activeTabId || tab.sleeping || !tab.view) continue'));
check('tidur v1.1.32: IPC sleep-tab + sleep-background + event tab-sleep-state', main.includes("'viewer:sleep-tab'") && main.includes("'viewer:sleep-background'") && main.includes("'viewer:tab-sleep-state'"));
check('tidur v1.1.32: preload expose sleepTab/sleepBackgroundTabs/onTabSleepState', read('preload.js').includes('sleepTab') && read('preload.js').includes('sleepBackgroundTabs') && read('preload.js').includes('onTabSleepState'));
check('tidur v1.1.32: renderer simpan menit tidur di settings + muat lagi', renderer.includes('let tabSleepMinutes = 15') && renderer.includes('tabSleepMinutes }') && renderer.includes('data.settings.tabSleepMinutes') && main.includes('tabSleepMinutes'));
check('tidur v1.1.32: renderer tandai tab tidur (☾) hanya dari event main', renderer.includes('sleepingTabs') && renderer.includes('onTabSleepState') && renderer.includes('tab-sleeping') && renderer.includes('tab-sleep-mark'));
check('tidur v1.1.32: Settings punya baris Tab Tidur (menit + tidur manual)', renderer.includes("data-prov-act=\"set-sleep-minutes\"") && renderer.includes("data-prov-act=\"sleep-background-now\"") && renderer.includes('common.sleep'));
check('tidur v1.1.32: menu ••• punya "Tidurkan tab ini"', html.includes('data-act="sleep"') && renderer.includes("act === 'sleep'"));
check('tidur v1.1.32: background throttling eksplisit di view (tab latar hemat CPU)', (main.match(/backgroundThrottling: true/g) || []).length >= 1 && main.includes('backgroundThrottling'));
check('tidur v1.1.32: CSS tab tidur redup + tanda bulan', read('renderer/styles.css').includes('.chrome-tab.tab-sleeping') && read('renderer/styles.css').includes('.tab-sleep-mark'));
check('tidur v1.1.32: tanda ☾ hanya dari event main (renderer tidak menebak sendiri)', renderer.includes('sleepingTabs.add(data.tabId)') && renderer.includes('sleepingTabs.delete(data.tabId)') && renderer.includes('onTabSleepState'));
/* Endpoint rapi (v1.1.32): kolom Provider pas isi, Base URL fleksibel, Status + Test rapat kanan. */
check('endpoint rapi v1.1.32: tabel Endpoint pakai class ep-table (bukan .prov-table biasa)', renderer.includes('<table class="prov-table ep-table">'));
check('endpoint rapi v1.1.32: CSS fixed layout + lebar kolom Provider 240px / Status 180px / Test 96px', read('renderer/styles.css').includes('.prov-table.ep-table{table-layout:fixed}') && read('renderer/styles.css').includes('td:nth-child(1){width:240px}') && read('renderer/styles.css').includes('td:nth-child(3){width:180px}') && read('renderer/styles.css').includes('td:nth-child(4){width:96px'));
check('endpoint rapi v1.1.32: tabel lain (Proxy Pools) tetap layout otomatis (class prov-table biasa)', renderer.includes("'<table class=\"prov-table\"><thead><tr><th>' + esc(t('proxyPools.colAccount'))"));
check('v1.1.32: README menyebut logo asli + Tab Tidur + Endpoint rapi', read('README.md').includes('v1.1.32'));
check('providers v1.1.28: preload mengekspos pingProvider/testCompatible/quitApp', read('preload.js').includes('pingProvider') && read('preload.js').includes('testCompatible') && read('preload.js').includes('quitApp'));
check('providers v1.1.28: saveStore menyimpan combos + compatConfigs + logo', main.includes('clean.combos') && main.includes('clean.compatConfigs') && main.includes("logo: /^[a-z0-9._-]+"));
check('providers v1.1.28: showViewer menyembunyikan #homeView (sidebar tidak ikut ke akun)', renderer.includes("function showViewer()") && renderer.includes("$('#homeView')") && renderer.includes('hv.style.display'));
check('providers v1.1.28: tampilan akun v1.1.27 utuh (pill zoom + preload tetap)', html.includes('id="zoomPill"') && html.includes('id="tabStrip"') && html.includes('id="addressBar"'));
check('providers v1.1.28: CSS menu utama ada (home, sidebar, kartu, tabel)', styles.includes('#homeView') && styles.includes('.side-item') && styles.includes('.prov-card') && styles.includes('.home-page') && styles.includes('.prov-table') && styles.includes('.side-label'));
check('providers v1.1.28: README menyebut layar Providers + logo asli ke-40', read('README.md').includes('Providers') && read('README.md').includes('40'));

/* --- Zoom di dalam akun: Ctrl+gulir + pill zoom + Ctrl +/- di view (v1.1.27) --- */
const viewerPreload = read('renderer/viewer-preload.js');
check('zoom v1.1.27: file viewer-preload.js ada', fs.existsSync(path.join(root, 'renderer', 'viewer-preload.js')));
check('zoom v1.1.27: preload viewer terpasang di view akun', /preload: path\.join\(__dirname, 'renderer', 'viewer-preload\.js'\)/.test(main) && main.includes('partition,'));
check('zoom v1.1.27: preload viewer terpasang di view browser internal', main.includes('partition: safePartition,'));
check('zoom v1.1.27: preload viewer menangkap Ctrl+gulir (wheel + ctrlKey + preventDefault)', viewerPreload.includes("addEventListener('wheel'") && viewerPreload.includes('e.ctrlKey') && viewerPreload.includes('preventDefault') && viewerPreload.includes('viewer:zoom-step'));
check('zoom v1.1.27: preload viewer meneruskan Ctrl +/- / Ctrl 0 ke main', viewerPreload.includes("addEventListener('keydown'") && viewerPreload.includes("'viewer:zoom-step'") && viewerPreload.includes("'viewer:zoom-reset'"));
check('zoom v1.1.27: preload viewer hanya pakai ipcRenderer.send (tanpa akses Node lain)', viewerPreload.includes("require('electron')") && viewerPreload.includes('ipcRenderer.send') && !/require\(['"](node:|fs|path|child_process)/.test(viewerPreload));
check('zoom v1.1.27: main punya IPC viewer:zoom-step + viewer:zoom-reset', main.includes("ipcMain.on('viewer:zoom-step'") && main.includes("ipcMain.on('viewer:zoom-reset'"));
check('zoom v1.1.27: main menghitung langkah 0.1 dengan batas 0.5–1.5', main.includes('Math.round((cur + dir * 0.1) * 10) / 10') && main.includes('Math.min(1.5, Math.max(0.5,'));
check('zoom v1.1.27: main memberitahu renderer lewat viewer:zoom-from-view', main.includes("mainWindow.webContents.send('viewer:zoom-from-view'"));
check('zoom v1.1.27: preload utama expose onZoomFromView', read('preload.js').includes('onZoomFromView') && read('preload.js').includes('viewer:zoom-from-view'));
check('zoom v1.1.27: renderer menyamakan zoomLevel saat event dari view datang', renderer.includes('onZoomFromView') && renderer.includes('zoomLevel = clampZoom(Math.round(data.factor * 100))'));
check('zoom v1.1.27: markup pill zoom ada di address bar (di samping badge proxy)', html.includes('id="zoomPill"') && html.includes('id="zoomPillOut"') && html.includes('id="zoomPillLabel"') && html.includes('id="zoomPillIn"') && html.indexOf('id="zoomPill"') > html.indexOf('id="proxyBadge"'));
check('zoom v1.1.27: pill zoom terhubung ke setZoom (− / + / klik % reset)', renderer.includes("$('#zoomPillOut')") && renderer.includes("$('#zoomPillIn')") && renderer.includes("$('#zoomPillLabel')") && renderer.includes('setZoom(100)'));
check('zoom v1.1.27: applyZoom ikut mengubah label pill (satu sumber kebenaran)', renderer.includes("$('#zoomPillLabel')") && renderer.includes("pillLbl.textContent = zoomLevel + '%'"));
check('zoom v1.1.27: Ctrl+gulir di dashboard / viewer (wheel + ctrlKey di renderer)', renderer.includes("addEventListener('wheel'") && renderer.includes('e.ctrlKey') && renderer.includes('ZOOM_STEP : -ZOOM_STEP'));
check('zoom v1.1.27: rentang/step zoom tidak berubah (50–150%, step 10%)', renderer.includes('ZOOM_MIN = 50, ZOOM_MAX = 150, ZOOM_STEP = 10'));
check('zoom v1.1.27: zoom diterapkan saat tab akun baru dibuka (openAccount)', renderer.includes('applyWebZoom();') && /async function openAccount\(acc\)[\s\S]*?applyWebZoom\(\);\r?\n\}/.test(renderer));
check('zoom v1.1.27: zoom diterapkan saat tab browser baru dibuka', /async function openBrowserTabInternal[\s\S]*?applyWebZoom\(\);\r?\n  return tab;\r?\n\}/.test(renderer) && /async function openBrowserTabFromNewTab[\s\S]*?applyWebZoom\(\);\r?\n\}/.test(renderer));
check('zoom v1.1.27: zoom tetap diterapkan saat pindah tab (switchTab)', /async function switchTab\(tabId\)[\s\S]*?applyWebZoom\(\);/.test(renderer));
check('zoom v1.1.27: view tetap tanpa nodeIntegration (hardening v1.1.5 tidak melemah)', (main.match(/nodeIntegration: false/g) || []).length >= 2 && !/nodeIntegration: true/.test(main));
check('zoom v1.1.27: view tetap webSecurity true + allowRunningInsecureContent false', (main.match(/webSecurity: true/g) || []).length >= 2 && (main.match(/allowRunningInsecureContent: false/g) || []).length >= 2);
check('zoom v1.1.27: CSS pill zoom ada (pill gelap, tombol toska, label persen)', read('renderer/styles.css').includes('.zoom-pill') && read('renderer/styles.css').includes('.zoom-pill-btn') && read('renderer/styles.css').includes('.zoom-pill-label'));

/* --- Mode gelap / mode terang (v1.1.28) --- */
const css = read('renderer/styles.css');
check('tema v1.1.28: tombol alih tema ada di toolbar dashboard (id themeToggleBtn, label Terang/gelap)', html.includes('id="themeToggleBtn"') && html.includes('Terang') && html.includes('gelap') && html.indexOf('id="themeToggleBtn"') > html.indexOf('id="zoomOutBtn"') && html.indexOf('id="themeToggleBtn"') < html.indexOf('id="checkUpdateBtn"'));
check('tema v1.1.28: renderer punya state tema + applyTheme + setTheme', renderer.includes("let theme = 'dark'") && renderer.includes('function applyTheme()') && renderer.includes('async function setTheme('));
check('tema v1.1.28: tema diterapkan lewat data-theme di <html>', renderer.includes('document.documentElement.dataset.theme'));
check('tema v1.1.28: tema tersimpan di store settings dan dimuat lagi', renderer.includes('settings: { zoom: zoomLevel, rowsPerColumn, theme, disabledServices, providersLang, tabSleepMinutes }') && renderer.includes('data.settings.theme'));
check('tema v1.1.28: tombol tema dihubungkan ke setTheme (klik = ganti tema)', renderer.includes("$('#themeToggleBtn')") && renderer.includes("setTheme(theme === 'dark' ? 'light' : 'dark')"));
check('tema v1.1.28: CSS punya override tema terang (html[data-theme="light"])', css.includes('html[data-theme="light"]'));
check('tema v1.1.28: tema terang mendefinisikan ulang warna utama (latar, teks, kartu)', /html\[data-theme="light"\][\s\S]*?--bg:#f5f6f8/.test(css) && /html\[data-theme="light"\][\s\S]*?--text:#17181c/.test(css) && /html\[data-theme="light"\][\s\S]*?--card:#ffffff/.test(css));
check('tema v1.1.28: tema gelap = palet v1.1.32 + vivid v1.1.33 (nilai :root sesuai skema baru)', css.includes('--bg:#0f1115') && css.includes('--text:#e8eaed') && css.includes('--card:#1e2128') && css.includes('--surface:#232833'));
check('tema v1.1.28: permukaan UI memakai variabel (bukan hex hardcode di luar blok tema)', !/#141b23|#122029|#0d141c|#0b1219|#111922|#0d161d/.test(css.replace(/:root\{[\s\S]*?\r?\n\}/, '').replace(/html\[data-theme="light"\]\{[\s\S]*?\r?\n\}/, '')));
check('tema v1.1.28: tidak ada suntikan tema ke view akun (tanpa insertCSS / setBackgroundColor di view)', !main.includes('insertCSS') && !/webContents\.setBackgroundColor/.test(main));
check('tema v1.1.28: warna latar jendela mengikuti tema tersimpan (tanpa kilatan gelap)', main.includes("startTheme === 'light' ? '#e9eef2' : '#070b10'") && main.includes("prev.settings.theme === 'light'"));

check('versi package.json = 1.1.33', JSON.parse(read('package.json')).version === '1.1.33');
check('APP_VERSION di main.js = 1.1.33', /APP_VERSION = '1.1.33'/.test(main));
check('main memakai Map untuk banyak view (bukan satu view global)', /const views = new Map\(\)/.test(main) && !/let accountView = null/.test(main));
check('main punya IPC activate-tab', main.includes("'viewer:activate-tab'"));
check('main punya IPC close-tab', main.includes("'viewer:close-tab'"));
check('main punya IPC navigate tab', main.includes("'viewer:navigate'"));
check('main punya IPC go-forward', main.includes("'viewer:go-forward'"));
check('main mengirim event tab-updated (URL/judul berubah)', main.includes('viewer:tab-updated') && main.includes('did-navigate') && main.includes('page-title-updated') && main.includes('did-navigate-in-page'));
check('main memakai tabId stabil per akun (tab-<service>-<akun>)', main.includes('tabIdFor') && /tab-\$\{serviceId\}-\$\{accountId\}/.test(main));
check('tab akun yang sama tidak diduplikasi (aktifkan tab lama)', main.includes('views.has(tabId)') && main.includes('existing: true'));
check('preload expose API tab + onTabUpdated', read('preload.js').includes('activateTab') && read('preload.js').includes('closeTab') && read('preload.js').includes('navigateViewer') && read('preload.js').includes('onTabUpdated'));
check('preload tidak expose Node/Electron langsung', !/require\(['"]electron['"]\)/.test(read('preload.js').replace("require('electron')", '')) || read('preload.js').includes('contextBridge'));
check('HTML punya tab strip + address bar (halaman New Tab sudah dihapus di v1.1.29)', html.includes('id="tabStrip"') && html.includes('id="addressBar"') && !html.includes('id="newTabPage"') && html.includes('id="urlInput"') && html.includes('id="newTabBtn"'));
check('renderer kelola tabs + renderTabStrip + switchTab + closeTab + newTab', renderer.includes('renderTabStrip') && renderer.includes('switchTab') && renderer.includes('closeTab') && renderer.includes('function newTab'));
check('tombol + v1.1.29: langsung ke Dashboard (bukan halaman New Tab)', /async function newTab\(\) \{[\s\S]*?showHomePage\('dashboard'\)/.test(renderer) && !renderer.includes('isNewTab: true') && !renderer.includes('function renderNewTabList(') && !renderer.includes('newTabSearch'));
check('tombol + v1.1.29: tidak ada lagi tab New Tab yang dibuat', !renderer.includes("tabId: 'newtab-'") && !renderer.includes('newTabDashboard') && !renderer.includes('data-nt-open'));
check('BUKA akun jadi tab baru, bukan menggantikan tab lama', renderer.includes('tabs.push(tab)') && renderer.includes('existing'));
check('kembali ke dashboard tidak menutup tab (tab tetap terbuka)', renderer.includes('showDashboardKeepTabs') && renderer.includes('activateTab(null)') && renderer.includes('showTabsBtn'));
/* --- 8. Tab latar belakang tetap jalan / "minimize" (v1.1) --- */
const activateFn = main.slice(main.indexOf('function activateTab'), main.indexOf('function sendTabUpdate'));
check('pindah tab tidak destroy view lain (activateTab tanpa destroy)', !/destroy/.test(activateFn));
check('pindah tab tidak reload view lain (activateTab tanpa loadURL)', !/loadURL/.test(activateFn));
const hideFn = main.slice(main.indexOf('function hideAllViews'), main.indexOf('function activateTab'));
check('pindah tab hanya sembunyikan view (hideAllViews pakai removeChildView, tanpa destroy)', /removeChildView/.test(hideFn) && !/destroy/.test(hideFn) && activateFn.includes('hideAllViews()'));
check('destroy hanya di closeTab + sleepTab (2 kali di main.js, bukan saat pindah tab)', (main.match(/\.destroy\(\)/g) || []).length === 2 && main.includes('function closeTab') && main.includes('function sleepTab(') && !/destroy/.test(activateFn));
check('tidak ada lagi closeViewer global penghancur satu view', !/function closeViewer/.test(main) && !/let accountView/.test(main));
check('kembali ke Dashboard tidak menutup tab (tab tetap terbuka, tombol Tab (N) ada)', renderer.includes('function showDashboardKeepTabs') && renderer.includes('activateTab(null)') && html.includes('id="showTabsBtn"'));
check('tidak ada tombol ← Daftar ganda di address bar (viewerBack dihapus, + buka Dashboard)', !html.includes('id="viewerBack"') && !renderer.includes("$('#viewerBack')") && html.includes('id="newTabBtn"'));
check('tidak ada tombol × Tutup tab ganda di address bar (viewerClose dihapus, × di — □ × dan di tab saja)', !html.includes('id="viewerClose"') && !renderer.includes("$('#viewerClose')") && html.includes('id="winClose"'));
check('v1.1.12: jendela frameless (frame:false) supaya tab strip jadi paling atas seperti Chrome', /frame:\s*false/.test(main) && !/minimizable:\s*false/.test(main));
/* --- 9. Tombol ikon ringkas + kontrol — □ × (v1.1) --- */
check('main punya IPC window:minimize (minimize jendela)', main.includes("'window:minimize'") && main.includes('.minimize()'));
check('main punya IPC window:maximize-toggle (isMaximized ? unmaximize : maximize)', main.includes("'window:maximize-toggle'") && main.includes('isMaximized()') && main.includes('.maximize()') && main.includes('.unmaximize()'));
check('main mengirim status maximize ke renderer', main.includes('window:maximize-changed'));
check('preload expose minimizeWindow + toggleMaximize + onMaximizeChanged', read('preload.js').includes('minimizeWindow') && read('preload.js').includes('toggleMaximize') && read('preload.js').includes('onMaximizeChanged'));
check('HTML punya kelompok — □ × (winMinimize/winMaximize/winClose)', html.includes('id="winMinimize"') && html.includes('id="winMaximize"') && html.includes('id="winClose"'));
check('v1.1.12: tombol — minimize tab dihapus, — di atas (winMinimize) tetap minimize jendela', !html.includes('id="minimizeTab"') && html.includes('id="winMinimize"'));
check('v1.1.12: logout & buka di tab baru tetap ada di menu ••• (bukan di address bar)', html.includes('data-act="logout"') && html.includes('data-act="newtab"'));
check('renderer: minimize tab sembunyikan ke Dashboard tanpa menutup (pakai newTab)', renderer.includes('async function minimizeActiveTab()') && /async function minimizeActiveTab\(\) \{[\s\S]*?await newTab\(\);/.test(renderer));
check('renderer: × kelompok — □ × menutup TAB aktif (bukan aplikasi)', renderer.includes("$('#winClose')") && renderer.includes('closeTab(activeTabId)'));
check('renderer: ikon □ berubah jadi ❐ saat maximize', renderer.includes("updateMaximizeIcon") && renderer.includes("'❐'"));
/* --- 10. Proxy per akun (v1.1) --- */
check('main memakai setProxy per partition (session.fromPartition)', main.includes('session.fromPartition') && main.includes('.setProxy('));
check('main TIDAK memakai setProxy global/default session', !/defaultSession\.setProxy/.test(main));
check('main menerapkan proxy sebelum loadURL saat buka tab', main.includes('applyProxy(partition, proxy)') && main.includes('function buildProxyRules'));
check('main punya IPC viewer:set-proxy (ubah proxy tab aktif + reload)', main.includes("'viewer:set-proxy'"));
check('main mendukung HTTP/HTTPS dan SOCKS5', main.includes('socks5://') && main.includes('http=${host}'));
check('main mode direct kalau proxy mati/tidak valid', main.includes("setProxy({ mode: 'direct' })"));
check('preload expose setProxy', read('preload.js').includes('setProxy'));
check('modal Edit punya field proxy (toggle/jenis/host/port)', html.includes('id="fProxyEnabled"') && html.includes('id="fProxyType"') && html.includes('id="fProxyHost"') && html.includes('id="fProxyPort"'));
check('renderer menyimpan field proxy per akun', renderer.includes('proxyFromForm') && renderer.includes('acc.proxy') && renderer.includes('modalCtx.account.proxy = proxy'));
check('renderer TIDAK menyimpan password proxy (tanpa field password proxy)', !/proxyPass(word)?|fProxyPass/i.test(renderer) && !/proxyPass(word)?|fProxyPass/i.test(html) && !/proxy:\s*\{[^}]*password/i.test(renderer));
check('menu ••• punya toggle cepat Proxy', html.includes('data-act="proxy"') && renderer.includes("data-act=\"proxy\""));
check('kartu akun menampilkan penanda Proxy aktif', renderer.includes('Proxy aktif'));
check('tidak ada klaim "Proxy terhubung" palsu', !/Proxy terhubung/.test(stripComments(main)) && !/Proxy terhubung/.test(renderer) && !/Proxy terhubung/.test(html));
/* --- 11. Negara + wilayah proxy (v1.1) --- */
vm.runInContext(read('renderer/countries.js'), sandbox);
const COUNTRIES = sandbox.window.COUNTRIES;
check('daftar negara lengkap (>= 190 negara)', COUNTRIES.length >= 190, `dapat ${COUNTRIES.length}`);
check('kode negara unik', new Set(COUNTRIES.map((c) => c.code)).size === COUNTRIES.length);
check('negara umum ada (ID/SG/US/JP/DE/GB/AU/NL)', ['ID', 'SG', 'US', 'JP', 'DE', 'GB', 'AU', 'NL'].every((code) => COUNTRIES.some((c) => c.code === code)));
check('negara terurut alfabetis berdasarkan nama', COUNTRIES.every((c, i, arr) => i === 0 || arr[i - 1].name.localeCompare(c.name, 'id') <= 0));
const idCountry = COUNTRIES.find((c) => c.code === 'ID');
check('wilayah Indonesia lengkap (>= 20 wilayah)', idCountry && idCountry.regions.length >= 20, idCountry ? `dapat ${idCountry.regions.length}` : 'ID tidak ada');
check('wilayah Indonesia ada Jakarta, Jawa Barat/Tengah/Timur, Bali, Sumatera Utara', idCountry && ['DKI Jakarta', 'Jawa Barat — Bandung', 'Jawa Tengah — Semarang', 'Jawa Timur — Surabaya', 'Bali', 'Sumatera Utara — Medan'].every((r) => idCountry.regions.includes(r)));
const usCountry = COUNTRIES.find((c) => c.code === 'US');
check('wilayah AS ada California, New York, Texas, Florida', usCountry && ['California', 'New York', 'Texas', 'Florida'].every((r) => usCountry.regions.includes(r)));
check('wilayah Jepang ada Tokyo, Osaka', (COUNTRIES.find((c) => c.code === 'JP') || { regions: [] }).regions.includes('Tokyo'));
check('renderer punya dropdown negara yang bisa dicari + wilayah bertingkat', renderer.includes('fillCountryOptions') && renderer.includes('fillRegionOptions') && renderer.includes('fProxyCountrySearch') && renderer.includes('__custom__'));
check('ganti negara me-reset wilayah (fillRegionOptions saat change)', /fProxyCountry.*change.*fillRegionOptions|onCountryChange/.test(renderer) && renderer.includes('Ganti negara: wilayah di-reset'));
check('proxy menyimpan country + region per akun', renderer.includes('country, countryName, region') && renderer.includes('modalCtx.account.proxy = proxy'));
check('tidak ada klaim "Terhubung ke" negara/wilayah palsu', !/Terhubung ke/.test(renderer) && !/Terhubung ke/.test(html));
/* --- 12. Nama baru AkunHub + migrasi data dari Istana Virtual (v1.1) --- */
const pkg = JSON.parse(read('package.json'));
check('package.json: name akunhub-windows, productName AkunHub', pkg.name === 'akunhub-windows' && pkg.build.productName === 'AkunHub');
check('package.json: appId id.akunhub.app, artifact AkunHub-Setup', pkg.build.appId === 'id.akunhub.app' && pkg.build.win.artifactName === 'AkunHub-Setup-${version}.${ext}' && pkg.build.nsis.shortcutName === 'AkunHub');
check('main: app.setName AkunHub + title jendela AkunHub', main.includes("app.setName('AkunHub')") && main.includes("title: 'AkunHub'"));
check('UI: header AKUNHUB + tagline "Semua Akun, Satu Tempat."', html.includes('AKUNHUB') && html.includes('Semua Akun, Satu Tempat.'));
check('UI: tidak ada lagi teks "Istana Virtual" di renderer/HTML', !/Istana Virtual/.test(html) && !/Istana Virtual/.test(renderer));
check('main: ada migrasi data dari nama lama', main.includes('migrateLegacyUserData') && main.includes("LEGACY_APP_NAME = 'Istana Virtual'"));
check('migrasi: menyalin accounts.json + folder Partitions', main.includes('copyFileSync') && main.includes('Partitions') && main.includes('cpSync'));
check('migrasi: TIDAK menghapus folder lama (tanpa rm/unlink)', !/rmSync|unlinkSync|rmdirSync/.test(main));
check('migrasi: hanya jalan kalau data baru belum ada + data lama ada', main.includes("fs.existsSync(newStore)") && main.includes("fs.existsSync(legacyStore)"));
check('migrasi: dipanggil sebelum jendela utama dibuat', main.indexOf('migrateLegacyUserData()') < main.indexOf('createMainWindow()') && main.indexOf('migrateLegacyUserData()') > 0);
check('README: menyebut nama lama + cara migrasi', (/sebelumnya bernama/i.test(read('README.md')) || /previously named/i.test(read('README.md'))) && read('README.md').includes('Istana Virtual') && read('README.md').includes('AkunHub-Setup-1.1.12.exe'));
check('renderer navigasi address bar hanya https', renderer.includes("navigateFromAddressBar") && renderer.includes('/^https:\\/\\//'));
check('CSS punya style tab strip + address bar', read('renderer/styles.css').includes('#tabStrip') && read('renderer/styles.css').includes('#addressBar') && read('renderer/styles.css').includes('.chrome-tab.active'));
check('modal Edit bisa di-scroll: max-height + #modalFields overflow-y auto (tombol Simpan tidak terpotong)', read('renderer/styles.css').includes('max-height:calc(100dvh - 36px)') && read('renderer/styles.css').includes('#modalFields') && read('renderer/styles.css').includes('overflow-y:auto'));

/* --- 7. Menu titik tiga + edit nama akun (v1.1) --- */
check('klik ••• tidak langsung menutup menu (cek closest [data-menu])', renderer.includes("closest('[data-menu]')"));
check('klik ••• memakai stopPropagation', renderer.includes('stopPropagation'));
check('menu ••• punya 8 aksi (buka, tab baru, tutup tab, tidur, edit, fav, proxy, logout, hapus)', html.includes('data-act="open"') && html.includes('data-act="newtab"') && html.includes('data-act="closetab"') && html.includes('data-act="sleep"') && html.includes('data-act="edit"') && html.includes('data-act="fav"') && html.includes('data-act="proxy"') && html.includes('data-act="logout"') && html.includes('data-act="delete"') && renderer.includes("act === 'sleep'") && renderer.includes("window.istana.sleepTab"));
check('edit modal menyimpan nama tanpa mengubah id akun', renderer.includes('modalCtx.account.name = newName') && !/modalCtx\.account\.id\s*=/.test(renderer));
check('edit nama menjalar ke tab viewer yang terbuka', renderer.includes('openTab.name = newName') && renderer.includes('renderTabStrip'));
check('main masih punya IPC viewer:refresh / viewer:back / viewer:go-forward (dipakai internal)', main.includes("ipcMain.handle('viewer:refresh'") && main.includes("ipcMain.handle('viewer:back'") && main.includes("'viewer:go-forward'") && /resolveTab\(payload\)/.test(main));
check('v1.1.12: renderer tidak lagi memanggil back/forward dari tombol address bar (tombol dihapus)', !renderer.includes("backViewer({ tabId: t.tabId })") && !renderer.includes("goForwardViewer({ tabId: t.tabId })"));
check('tab browser internal memakai partition akun yang sama / persist:browser', main.includes('openBrowserTab') && main.includes('persist:browser'));
check('New Tab bisa jadi browser internal (address bar aktif di New Tab)', renderer.includes('openBrowserTabFromNewTab') && renderer.includes("'persist:browser'"));
check('preload expose openBrowserTab', read('preload.js').includes('openBrowserTab'));
check('partition tetap dari id akun (bukan nama/email)', /partitionName\(serviceId, accountId\)/.test(renderer) || renderer.includes("partitionName(t.serviceId, t.accountId)"));

/* --- 13. Logo di semua tabel + Gemini bersih + robot foto + nama utuh (v1.1.33) --- */
const logosJs = read('renderer/logos.js');
const css133 = read('renderer/styles.css');
check('v1.1.33: tidak ada lagi path SVG inline Gemini (P.gemini dihapus)', !logosJs.includes('P.gemini') && !logosJs.includes('gemini:"M11.04'));
check('v1.1.33: Gemini memakai PNG gambar user (logoSVG gemini -> assetImg gemini.png)', logosJs.includes("if (key === \"gemini\") return assetImg('gemini.png', 'Gemini')"));
check('v1.1.33: gemini.png 256x256 RGBA (kanvas persegi, transparan)', (function(){ const i = pngInfo(readBin('renderer/assets/gemini.png')); return i && i.w === 256 && i.h === 256 && i.colorType === 6; })());
check('v1.1.33: providers/googlegemini.png sama dengan gemini.png', readBin('renderer/assets/gemini.png').equals(readBin('renderer/assets/providers/googlegemini.png')));
check('v1.1.33: Claude Code memakai sunburst PNG (bukan SVG pixel-block)', fs.existsSync(path.join(root, 'renderer/assets/providers/claudecode.png')) && !fs.existsSync(path.join(root, 'renderer/assets/providers/claudecode.svg')) && logosJs.includes("'claude code': 'claudecode.png'") && read('renderer/presets.js').includes('logo: "claudecode.png"'));
check('v1.1.33: OpenCode punya logo resmi (providers/opencode.svg)', fs.existsSync(path.join(root, 'renderer/assets/providers/opencode.svg')) && logosJs.includes("'opencode': 'opencode.svg'"));
check('v1.1.33: robot agent = foto user (assets/robot-agent.png ada + dipakai)', fs.existsSync(path.join(root, 'renderer/assets/robot-agent.png')) && renderer.includes('assets/robot-agent.png'));
check('v1.1.33: tidak ada lagi agentRobotSVG (wajah minimal digambar dihapus)', !renderer.includes('agentRobotSVG') && renderer.includes('function agentRobotHTML()'));
check('v1.1.33: mata robot berkedip via CSS keyframes (agentBlink)', css133.includes('@keyframes agentBlink') && css133.includes('.agent-blink') && renderer.includes('agent-blink'));
check('v1.1.33: tabel Usage memakai logoForService di tiap baris', renderer.includes("window.logoForService(s) + '</span><b>' + esc(s.name)"));
check('v1.1.33: tabel CLI Tools memakai logoForService di tiap baris', renderer.includes("window.logoForService({ name: c.name, custom: true })"));
check('v1.1.33: tabel Quota/Proxy Pools/Combos/Settings memakai logo layanan', renderer.includes("window.logoForService(s) + '</span>'"));
check('v1.1.33: nama kartu tidak terpotong (preset-name tanpa ellipsis + ruang toggle)', css133.includes('.prov-card .preset-text{padding-right:44px}') && !/\.preset-name\{[^}]*text-overflow:ellipsis/.test(css133));
check('v1.1.33: sel Provider Endpoint boleh membungkus (tanpa ellipsis)', !/\.prov-table\.ep-table td:nth-child\(1\)\{[^}]*text-overflow:ellipsis/.test(css133));
check('v1.1.33: toggle tabel statis di selnya (bukan absolute)', css133.includes('.prov-table .prov-toggle{position:static'));
check('v1.1.33 vivid: aksen oranye hidup ada di dark + light', css133.includes('--vivid:#f97316') && css133.includes('--vivid-grad:linear-gradient(135deg,#f97316,#ea580c)') && css133.includes('--vivid-bg:#2b1a0d') && css133.includes('--vivid-text:#fdba74') && css133.includes('--vivid:#ea580c') && css133.includes('--vivid-bg:#ffedd5') && css133.includes('--vivid-text:#c2410c'));
check('v1.1.33 vivid: sidebar aktif + toggle provider + tombol Providers oranye', css133.includes('.side-item.active{background:var(--vivid-bg);color:var(--vivid-text)') && css133.includes('.prov-toggle.on{background:var(--vivid)}') && css133.includes('background:var(--vivid-grad)') && css133.includes('.prov-test-all{') && css133.includes('color:var(--vivid-text)'));
check('v1.1.33 vivid: kartu Providers 2 kolom lebar (prov-2col)', css133.includes('.preset-items.prov-2col{grid-template-columns:repeat(2,minmax(0,1fr))') && renderer.includes('preset-items prov-2col'));
check('v1.1.33 vivid: kontras kartu lebih kuat (permukaan lebih terang dari latar)', css133.includes('--modal-bg:#242932') && css133.includes('--surface:#232833') && css133.includes('--line2:#3d4453'));
check('v1.1.33 vivid: status provider tetap jujur (tidak ada "1 Terhubung" palsu)', !renderer.includes('1 Terhubung') && !read('renderer/agents.js').includes('1 Terhubung') && !read('renderer/index.html').includes('1 Terhubung'));
check('v1.1.33 vivid: gradasi brand biru→ungu tetap untuk tombol utama', css133.includes('.open-btn{flex:1;background:var(--accent-grad)') && css133.includes('.btn-ok{background:var(--accent-grad)'));
check('v1.1.33: modul agen bisa diklik + detail jujur (agent-module)', renderer.includes('data-prov-act="agent-module"') && renderer.includes('function showAgentModule') && renderer.includes('function agentModuleDetailHTML') && renderer.includes("act === 'agent-module'"));
check('v1.1.33: versi package.json + package-lock = 1.1.33', pkg.version === '1.1.33' && (function(){ try { return JSON.parse(read('package-lock.json')).version === '1.1.33'; } catch (e) { return false; } })());
check('v1.1.33: APP_VERSION di main.js sama dengan package.json (anti-drift)', read('main.js').includes("const APP_VERSION = '1.1.33';") && read('main.js').includes("'User-Agent': 'AkunHub/1.1.33'"));
check('v1.1.33 vivid: status sidebar memakai versi 1.1.33 (bukan hardcode v1.1.32)', renderer.includes("'side.running': 'AkunHub v1.1.33 — running'") && renderer.includes("'side.running': 'AkunHub v1.1.33 — berjalan'") && !renderer.includes("'side.running': 'AkunHub v1.1.32"));
check('v1.1.33: README punya entri changelog v1.1.33 (English)', read('README.md').includes('**v1.1.33'));

console.log(failures === 0 ? '\nSemua pemeriksaan lolos.' : `\n${failures} pemeriksaan GAGAL.`);
process.exit(failures === 0 ? 0 : 1);
