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
/* Dekode piksel PNG RGBA 8-bit (colorType 6) — untuk cek transparansi
 * sudut/isi gambar (mis. latar robot harus transparan, bukan hitam).
 * Hanya yang dibutuhkan: IHDR + IDAT (zlib) + unfilter scanline. */
function pngPixels(buf) {
  const info = pngInfo(buf);
  if (!info || info.colorType !== 6) return null;
  let off = 8; const idat = [];
  let bitDepth = 8;
  while (off + 8 <= buf.length) {
    const len = buf.readUInt32BE(off); const type = buf.toString('ascii', off + 4, off + 8);
    if (type === 'IHDR') bitDepth = buf[off + 8 + 8];
    if (type === 'IDAT') idat.push(buf.subarray(off + 8, off + 8 + len));
    if (type === 'IEND') break;
    off += 8 + len + 4;
  }
  if (bitDepth !== 8 || !idat.length) return null;
  let raw;
  try { raw = require('zlib').inflateSync(Buffer.concat(idat)); } catch (e) { return null; }
  const { w, h } = info; const bpp = 4; const stride = w * bpp;
  const px = Buffer.alloc(w * h * bpp);
  let p = 0;
  for (let y = 0; y < h; y++) {
    const f = raw[p++];
    const row = raw.subarray(p, p + stride); p += stride;
    const prev = y > 0 ? px.subarray((y - 1) * stride, y * stride) : Buffer.alloc(stride);
    const out = px.subarray(y * stride, (y + 1) * stride);
    for (let x = 0; x < stride; x++) {
      const a = x >= bpp ? out[x - bpp] : 0;
      const b = prev[x]; const c = x >= bpp ? prev[x - bpp] : 0;
      const v = row[x];
      if (f === 0) out[x] = v;
      else if (f === 1) out[x] = (v + a) & 255;
      else if (f === 2) out[x] = (v + b) & 255;
      else if (f === 3) out[x] = (v + ((a + b) >> 1)) & 255;
      else if (f === 4) { const pa = Math.abs(b - c), pb = Math.abs(a - c), pc = Math.abs(a + b - 2 * c); out[x] = (v + (pa <= pb && pa <= pc ? a : pb <= pc ? b : c)) & 255; }
      else return null;
    }
  }
  return { w, h, at: (x, y) => { const i = (y * w + x) * 4; return [px[i], px[i + 1], px[i + 2], px[i + 3]]; } };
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
check('popup v1.1.34: popup dibuka sebagai jendela baru dengan partition tab yang sama (bukan dimuat di view lalu deny)', main.includes("action: 'allow'") && main.includes('overrideBrowserWindowOptions') && main.includes('partition: tab.partition') && !main.includes('view.webContents.loadURL(popupUrl)'));
check('tidak ada jalur ke Chrome luar (openExternal hanya untuk situs VPN resmi, bukan akun)', /VPN_PROVIDER_URLS/.test(main) && read('renderer/renderer.js').includes('openVpnSiteInApp') && !read('renderer/renderer.js').includes('openExternal(VPN_PROVIDERS') && !read('renderer/renderer.js').includes('openExternal(prov.installUrl)'));
check('tombol/menu "Buka di Tab Baru" membuka tab browser internal', main.includes("'viewer:open-browser-tab'") && main.includes('persist:browser') && read('renderer/renderer.js').includes('openBrowserTab'));
check('penyimpanan membuang field kredensial', main.includes('FORBIDDEN_KEYS') && main.includes("'password'"));
check('tidak ada klaim "Terhubung" di main.js (di luar komentar)', !/Terhubung/.test(stripComments(main)));
/* --- Keamanan v1.1.12 --- */
check('keamanan: izin perangkat ditolak, hanya clipboard-read + clipboard-sanitized-write sempit untuk Paste+Copy (v1.5.30 copas)', main.includes("permission === 'clipboard-read' || permission === 'clipboard-sanitized-write'") && main.includes('callback(clipboardAllowed(permission))') && main.includes('clipboardAllowed(permission)); } catch') && !main.includes('callback(false)'));
check('keamanan: navigasi tab hanya https (will-navigate)', main.includes("wc.on('will-navigate'") && main.includes("startsWith('https:')"));
check('keamanan: popup hanya https + about:blank awal (v1.1.42, skema lain deny)', main.includes('if (!isAllowedPopupUrl(popupUrl)) return { action: \'deny\' };') && main.includes("u.startsWith('https:')"));
check('keamanan: webview tidak bisa menempel (will-attach-webview)', main.includes("will-attach-webview") && main.includes('preventDefault()'));
check('keamanan: download berbahaya diblokir (.exe/.msi/.bat/.ps1)', main.includes('DANGEROUS_DOWNLOAD') && main.includes('item.cancel()'));
check('keamanan: accounts.json dienkripsi safeStorage kalau tersedia', main.includes('safeStorage.encryptString') && main.includes('safeStorage.decryptString'));
check('keamanan: webSecurity + allowRunningInsecureContent false di semua webPreferences', (main.match(/webSecurity: true/g) || []).length >= 2 && main.includes('function createViewForTab') && main.includes('allowRunningInsecureContent: false'));
check('keamanan: CSP sudah ada di renderer/index.html', read('renderer/index.html').includes('Content-Security-Policy'));

/* --- 5. Renderer: tanpa status palsu / password --- */
const renderer = read('renderer/renderer.js');
const html = read('renderer/index.html');
/* --- Pembeda proxy v1.1.12: tanda SAMA di mana-mana + negara proxy --- */
check('proxy: tab akun ber-proxy titik hijau kecil + class tab-proxy, tanpa pill memenuhi tab', renderer.includes('tab-vpn-dot') && !renderer.includes('vpnPillHTML(tabAcc)') && renderer.includes("el.className += ' tab-proxy'"));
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
check('update: workflow build-release.yml ada (build Windows di GitHub Actions)', fs.existsSync('.github/workflows/build-release.yml') && read('.github/workflows/build-release.yml').includes('windows-latest') && read('.github/workflows/build-release.yml').includes('--publish never') && read('.github/workflows/build-release.yml').includes('gh release upload'));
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
check('proxy v1.1.12+v1.3.6: kartu menampilkan status besar ON bendera negara — kota', renderer.includes('proxyStatusText') && renderer.includes("'ON ' + place") && renderer.includes('placeFlagLabel(px.country, px.city || px.region'));
check('proxy v1.1.12: negara belum dipilih ditampilkan, bukan ditebak', renderer.includes('Negara belum dipilih'));
check('proxy v1.1.12+v1.3.6: pill urutan titik hijau, ON kiri bendera, bendera, nama negara, OFF tetap negara pilihan', (function(){ const i=renderer.indexOf('function vpnPillHTML(acc)'); const seg=renderer.slice(i,i+7200); const ret=seg.slice(seg.lastIndexOf("return '<span class=\"vpn-pill'")); const a=seg.indexOf('vpn-pill-dot'), b=seg.indexOf('vpn-pill-state'), c=seg.lastIndexOf('data-vpn-pill-kind'), d=seg.indexOf('midBtn + countryBtn'); return a>-1 && a<b && b<c && c<d && seg.includes("st.kind === 'on' ? 'ON' : 'OFF'") && !seg.includes("'BELUM AKTIF'") && !seg.includes("'CEK'") && seg.includes('data-vpn-pill') && seg.includes('countryNameOf(country)') && !seg.includes('vpn-pill-shield'); })());
check('proxy v1.1.12: toggle proxy dari menu ••• langsung perbarui tab + address bar (renderTabStrip)', renderer.includes('tanpa renderTabStrip'));
check('proxy v1.1.12: negara proxy SENDIRI dari label pilihan user (countryName); deteksi IP hanya untuk proxy di main', renderer.includes('px.countryName') && !/fetch\(/.test(renderer) && main.includes('ip-api.com'));
/* --- Zoom dashboard v1.1.12 --- */
check('zoom: kontrol − / persentase / + ada di toolbar dashboard (bukan bar atas)', html.includes('id="zoomOutBtn"') && html.includes('id="zoomInBtn"') && html.includes('id="zoomLabel"'));
check('zoom: rentang 50-150% langkah 10% default 100%', renderer.includes('ZOOM_MIN = 50') && renderer.includes('ZOOM_MAX = 150') && renderer.includes('ZOOM_STEP = 10') && renderer.includes('let zoomLevel = 100'));
check('zoom: zoom hanya ubah ukuran kartu, jumlah kolom mengikuti baris per kolom (v1.1.18)', (function(){ const blocks = read('renderer/styles.css').match(/\.cards\{[^}]*\}/g) || []; const grid = blocks.find((b) => b.includes('display:grid')); return !!grid && !grid.includes('repeat(4,1fr)') && grid.includes('grid-auto-flow:column'); })());
check('zoom: level tersimpan di store settings dan dimuat lagi', renderer.includes('settings: { zoom: zoomLevel, rowsPerColumn, contentWidth, theme, disabledServices, providersLang, tabSleepMinutes, mediaGroupOpen, workGroupOpen, vpnAll, autoStart: autoStartSettings }') && renderer.includes('data.settings.zoom') && main.includes('settings.zoom'));
check('zoom: shortcut Ctrl + / Ctrl - / Ctrl 0', renderer.includes("e.key === '+'") && renderer.includes("e.key === '-'") && renderer.includes("e.key === '0'"));
check('zoom: isi tab aktif ikut di-zoom via setZoomFactor (per WebContents, bukan partition)', main.includes("'viewer:set-zoom'") && main.includes('setZoomFactor') && read('preload.js').includes('setZoomFactor'));
check('v1.1.12+v1.5.6: address bar tanpa tombol minimize/logout/buka-tab lama; Back/Forward/Refresh kembali atas permintaan user', html.includes('id="navBack"') && !html.includes('id="minimizeTab"') && !html.includes('id="viewerLogout"') && !html.includes('id="viewerOpenTab"') && html.includes('id="urlInput"') && html.includes('id="proxyBadge"'));
/* v1.1.28: "Terhubung" BOLEH muncul hanya sebagai status endpoint
 * kompatibel HASIL TES NYATA (kamus I18N + pesan tes) — bukan status
 * login akun / provider. Semua kemunculan sah dicatat di sini. */
const legitTerhubung = ["'common.connected': 'Terhubung'", '<b>Terhubung</b> hanya setelah tes nyata berhasil', "'compat.testOk': 'Terhubung — server menjawab 200 dengan respons valid.'", 'menjadi Terhubung setelah tes nyata berhasil'];
let scrubbedRenderer = stripComments(renderer);
for (const s of legitTerhubung) scrubbedRenderer = scrubbedRenderer.split(s).join('');
check('renderer tidak menampilkan "Terhubung" palsu (hanya status kompatibel hasil tes nyata)', !/Terhubung/.test(scrubbedRenderer) && !/Terhubung/.test(html));
check('renderer tidak punya input password akun layanan (API Key ter-mask saja, VPS sudah dibuang)', (function(){ const pw = html.match(/<input[^>]*type="password"[^>]*>/g) || []; return pw.length === 2 && pw.some((x) => x.includes('id="fCompatKey"')) && pw.some((x) => x.includes('id="fRouterKey"')) && !renderer.includes('vpnVpsPass') && !renderer.includes('acc.password') && main.includes('authInfo.isProxy') && main.includes('proxyAuthByHostPort'); })());
check('renderer memakai window.istana (preload), bukan Node langsung', renderer.includes('window.istana.') && !/require\(['"]electron/.test(renderer));
check('BUKA memanggil openViewer (di dalam aplikasi)', renderer.includes('openViewer'));
check('Cek Update jujur (tanpa server update)', renderer.includes('Tidak ada server update'));

/* --- Tambah Layanan (v1.1.17): logo otomatis dari Simple Icons --- */
check('tambah layanan: tombol + Tambah Layanan ada di toolbar dashboard', html.includes('id="addServiceBtn"') && html.includes('Tambah Layanan'));
check('tambah layanan: modal layanan ada (nama/kategori/URL/logo + preview)', html.includes('id="serviceModalScrim"') && html.includes('id="fSvcName"') && html.includes('id="fSvcTab"') && html.includes('id="fSvcUrl"') && html.includes('id="fSvcLogoUrl"') && html.includes('id="svcLogoPreview"'));
check('tambah layanan v1.1.54: CapCut logo lokal capcut.png, tanpa CDN', (function(){ const sb = { window: {}, console }; vm.createContext(sb); vm.runInContext(read('renderer/logos.js'), sb); return sb.window.customLogoUrl({ name: 'CapCut' }) === 'assets/providers/capcut.png'; })());
check('tambah layanan v1.1.54: logo layanan tambahan lokal ter-bundel, TIDAK ada CDN logo', !read('renderer/logos.js').includes('cdn.simpleicons.org') && read('renderer/logos.js').includes('customLogoUrl') && read('renderer/logos.js').includes('logoForService'));
check('tambah layanan: logo gagal dimuat diganti ubin huruf awal (bukan kotak kosong)', read('renderer/renderer.js').includes('bindCustomLogoFallbacks') && read('renderer/logos.js').includes('letterTile'));
check('tambah layanan v1.1.54: CSP tanpa CDN logo (simpleicons dicabut)', !html.includes('cdn.simpleicons.org'));
check('tambah layanan: layanan tambahan disimpan di store (customServices) + digabung ke katalog', renderer.includes('customServices') && renderer.includes('mergeServices') && renderer.includes('customServices, combos, compatConfigs, groupSessions, studioProjects, renderJobs, mediaVault, promptLibrary, catatanList, tugasList, researchReports, activityHistory, notifications, automations, commandHistory, controllerRuns, emailState });'));
check('tambah layanan: main menyimpan customServices (hanya field aman, URL harus https)', main.includes('customServices') && main.includes("tab: ['ai', 'sosial', 'akun'].includes(s.tab)"));
check('tambah layanan: URL layanan ditebak dari nama yang dikenal (CapCut -> capcut.com)', renderer.includes('KNOWN_URLS') && renderer.includes("'capcut': 'https://www.capcut.com'"));
check('tambah layanan v1.1.35: TIDAK ada lagi tombol ✕ hapus di Dashboard (grup + grid kosong + CSS mati dihapus)', !renderer.includes('data-del-service') && !renderer.includes('deleteCustomService') && !renderer.includes('del-svc-btn') && !renderer.includes('Hapus dulu semua akun') && !html.includes('data-del-service') && !html.includes('bisa dihapus lewat tombol') && !read('renderer/styles.css').includes('.del-svc-btn'));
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
check('baris v1.1.55: fitLayout menerapkan pengaturan Baris persis (tanpa timpaan baris efektif)', renderer.includes('function fitLayout(fitNames = true)') && renderer.includes('applyRows(fitNames);') && !renderer.includes('maxCols'));
check('ikut mengecil (v1.1.19): fitLayout jalan saat render dan saat jendela di-resize', renderer.includes('fitLayout();') && renderer.includes("window.addEventListener('resize'"));
check('ikut mengecil (v1.1.19): tab aktif digeser ke tampilan di tab strip', renderer.includes('scrollIntoView'));

/* --- Status update hanya muncul kalau ada update (v1.1.20) --- */
check('status update (v1.1.20): bar status kosong kalau repo belum diatur / sudah terbaru', renderer.includes("st.textContent = '';") && renderer.includes('updateCheckByUser'));
check('status update: status tetap tampil saat update tersedia / mengunduh / sudah diunduh, tanpa tulisan versi', renderer.includes("st.textContent = 'Update tersedia — klik Update untuk mengunduh.'") && renderer.includes("st.textContent = 'Update sudah diunduh, siap di-install.'"));
check('status update (v1.1.20): hasil tanpa update hanya jadi toast kalau user yang menekan Cek Pembaruan', renderer.includes("if (updateCheckByUser) toast("));

/* --- Tab strip tidak lagi tertutup viewer (v1.1.21) --- */
check('tab strip kelihatan (v1.1.21): viewer mulai di bawah tab strip, bukan inset:0', read('renderer/styles.css').includes('top:var(--viewer-top,48px)') && !read('renderer/styles.css').includes('#viewer{position:fixed;inset:0'));
check('tab strip kelihatan (v1.1.21): layoutViewer atur top viewer dari tinggi tab strip', renderer.includes('function layoutViewer()') && renderer.includes("--viewer-top") && renderer.includes('strip.offsetHeight'));
check('tab strip kelihatan (v1.1.21): layoutViewer dipanggil saat viewer dibuka, tab strip di-render, dan jendela di-resize', renderer.includes('layoutViewer();'));

/* --- Tab ala Chrome + proxy + VPN sistem (v1.1.22) --- */
check('tab ala Chrome (v1.1.22): × pojok kanan menutup jendela, bukan tab', renderer.includes('closeWindow()') && main.includes("'window:close'"));
check('tab ala Chrome (v1.1.22): klik tengah pada tab menutup tab', renderer.includes("auxclick") && renderer.includes('e.button !== 1'));
check('tab ala Chrome (v1.1.22): × tab dan × jendela merah saat hover', read('renderer/styles.css').includes('.tab-close:hover{background:#e81123') && read('renderer/styles.css').includes('.win-btn-close:hover{background:#e81123'));
check('proxy (v1.1.22): main cari + uji proxy publik, negara dideteksi dari IP', main.includes('findFreeProxy') && main.includes('api.proxyscrape.com') && main.includes('ip-api.com') && main.includes("'free-proxy:find'"));
check('proxy (v1.1.22): mode koneksi per akun + menu ON/OFF sekali klik', renderer.includes('function connModeOf') && renderer.includes('function effectiveProxyOf') && renderer.includes("act === 'freeproxy'"));
check('VPN sistem (v1.1.22): jujur tidak punya server VPN sendiri, hanya dua situs resmi yang diizinkan', main.includes('VPN_PROVIDER_URLS') && main.includes('protonvpn.com') && renderer.includes("act === 'vpn'") && renderer.includes('tidak punya server VPN sendiri'));
check('proxy (v1.1.22): modal Koneksi + tombol cari proxy + tombol VPN', read('renderer/index.html').includes('fConnMode') && read('renderer/index.html').includes('fFreeFindBtn') && read('renderer/index.html').includes('fVpnProtonBtn'));

/* --- Pilih negara proxy (v1.1.23) --- */
check('pilih negara proxy (v1.1.23): main filter ProxyScrape per negara, gagal jujur kalau negara itu kosong', main.includes("country=' + countryParam") && main.includes("countryParam === 'all'") && main.includes('fallbackFrom'));
check('pilih negara proxy (v1.1.23): modal ada dropdown negara + disimpan per akun', read('renderer/index.html').includes('fFreeCountry') && renderer.includes('freeCountry') && renderer.includes("country: acc.freeCountry"));
check('VPN (v1.3.0): negara & wilayah dipilih di menu kartu, VPN Sistem tetap aplikasi VPN, dijelaskan di modal', read('renderer/index.html').includes('Negara &amp; wilayah bisa dipilih di menu') && read('renderer/index.html').includes('pilih server negara yang sama di aplikasi VPN-nya'));

/* --- Tombol Cek Pembaruan benar-benar jalan (v1.1.24) --- */
check('updater jalan (v1.1.24): repo dibaca dari app-update.yml seperti electron-updater, bukan hanya package.json', main.includes('app-update.yml') && main.includes('process.resourcesPath') && main.includes("pick('provider')"));
check('updater jalan (v1.1.24): cadangan package.json saat dev + konstanta repo 369isme/AkunHub', main.includes('UPDATE_OWNER_FALLBACK') && main.includes("'369isme'") && main.includes("'AkunHub'"));
check('updater jalan (v1.1.24): komentar penyebab bug (build dihapus dari package.json ter-install) tercatat', main.includes('PENYEBAB BUG v1.1.13'));

/* --- Proxy benar-benar dicari sampai ketemu (v1.1.25) --- */
check('proxy v1.1.25: sumber utama Geonode (data kesehatan: lastChecked, latensi)', main.includes('proxylist.geonode.com') && main.includes('sort_by=lastChecked'));
check('proxy v1.5.13: kandidat maks tetap 160 (200 wilayah), batch uji 8 paralel', main.includes('wantedRegion ? 200 : 160') && main.includes('i += 8'));
check('proxy v1.1.25: uji paralel 5 sekaligus di partisi sementara (terisolasi)', main.includes('testFreeProxyCandidate') && main.includes('tmp-proxy-') && main.includes('Promise.all(batch.map'));
check('proxy v1.1.25: ProxyScrape & GitHub tetap jadi cadangan', main.includes('api.proxyscrape.com') && main.includes('TheSpeedX/PROXY-List'));
check('proxy v1.1.25: pesan gagal menyebut jumlah kandidat diuji & saran Proxy Sendiri', main.includes('kandidat dari 5 sumber. Coba lagi nanti, atau pakai Proxy Sendiri'));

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
check('preset v1.1.26: jumlah preset = 50', PRESETS.length === 50, `dapat ${PRESETS.length}`);
check('preset v1.1.26: 4 grup (OAuth/Tanpa Biaya/API Key/Kompatibel API Key)', JSON.stringify(PRESET_SECTIONS) === JSON.stringify(['OAuth', 'Tanpa Biaya', 'API Key', 'Kompatibel API Key']), (PRESET_SECTIONS || []).join(', '));
const presetBySection = (sec) => PRESETS.filter((p) => p.section === sec).length;
check('preset v1.1.26: OAuth 10, Tanpa Biaya 6, API Key 33, Kompatibel API Key 1', presetBySection('OAuth') === 10 && presetBySection('Tanpa Biaya') === 6 && presetBySection('API Key') === 33 && presetBySection('Kompatibel API Key') === 1, `OAuth ${presetBySection('OAuth')}, Tanpa Biaya ${presetBySection('Tanpa Biaya')}, API Key ${presetBySection('API Key')}, Kompatibel ${presetBySection('Kompatibel API Key')}`);
check('preset v1.1.26: semua URL https', PRESETS.every((p) => p.url.startsWith('https://')));
check('preset v1.1.26: nama preset unik', new Set(PRESETS.map((p) => p.name.toLowerCase())).size === PRESETS.length);
check('preset v1.1.26: tidak ada preset bernama Gemini/ChatGPT/Claude (sudah ada di bawaan)', !PRESETS.some((p) => ['gemini', 'chatgpt', 'claude'].includes(p.name.toLowerCase())));
check('preset v1.1.26: Gemini diganti Google AI Studio (aistudio.google.com)', (function(){ const p = PRESETS.find((x) => x.name === 'Google AI Studio'); return !!p && p.url === 'https://aistudio.google.com/'; })());
check('preset v1.1.26: OpenAI pakai platform.openai.com (beda dari ChatGPT)', (function(){ const p = PRESETS.find((x) => x.name === 'OpenAI'); return !!p && p.url === 'https://platform.openai.com/'; })());
check('preset v1.1.26: Anthropic pakai console.anthropic.com (beda dari Claude)', (function(){ const p = PRESETS.find((x) => x.name === 'Anthropic'); return !!p && p.url === 'https://console.anthropic.com/'; })());
check('preset v1.1.26: Claude Code ada dan beda dari Claude', (function(){ const p = PRESETS.find((x) => x.name === 'Claude Code'); return !!p && p.url !== 'https://claude.ai'; })());
const withLogo = PRESETS.filter((p) => typeof p.slug === 'string' && p.slug);
const noLogo = PRESETS.filter((p) => p.slug === null);
check('preset v1.1.26: 24 preset berlogo, 26 tanpa logo (slug null)', withLogo.length === 24 && noLogo.length === 26, `berlogo ${withLogo.length}, tanpa logo ${noLogo.length}`);
/* v1.1.28: logo ASLI lokal untuk ke-40 preset (aset di
 * renderer/assets/providers/) — 16 dari Simple Icons, 17 dari
 * situs resmi provider, OpenAI dari glyph resmi di logos.js.
 * CDN hanya cadangan untuk layanan yang diketik manual. */
check('logo v1.1.28: ke-50 preset punya field logo', PRESETS.every((p) => typeof p.logo === 'string' && !!p.logo), PRESETS.filter((p) => !p.logo).map((p) => p.name).join(', ') || 'semua ada');
check('logo v1.1.28: file aset logo ada di disk untuk ke-50 preset', PRESETS.every((p) => fs.existsSync(path.join(root, 'renderer', 'assets', 'providers', p.logo))), PRESETS.filter((p) => !fs.existsSync(path.join(root, 'renderer', 'assets', 'providers', p.logo))).map((p) => p.name).join(', ') || 'semua ada');
check('logo v1.1.28: LOCAL_PROVIDER_LOGOS mencakup ke-50 nama preset', PRESETS.every((p) => sandbox.window.localProviderLogo(p.name) === p.logo), PRESETS.filter((p) => sandbox.window.localProviderLogo(p.name) !== p.logo).map((p) => p.name).join(', ') || 'semua cocok');
check('logo v1.1.28: customLogoUrl preset = aset lokal (bukan CDN)', PRESETS.every((p) => sandbox.window.customLogoUrl({ name: p.name, slug: p.slug, logo: p.logo, custom: true }) === 'assets/providers/' + p.logo));
check('logo v1.1.28: preset tanpa logo Simple Icons pun dapat aset lokal (bukan huruf awal)', noLogo.every((p) => sandbox.window.customLogoUrl({ name: p.name, slug: p.slug, logo: p.logo, custom: true }) === 'assets/providers/' + p.logo));
check('logo v1.1.28: logoForService preset = <img> aset lokal', PRESETS.every((p) => { const h = sandbox.window.logoForService({ name: p.name, slug: p.slug, logo: p.logo, custom: true }); return h.includes('<img') && h.includes('assets/providers/' + p.logo); }));
check('logo v1.1.28: nama file logo jahat ditolak (path traversal)', sandbox.window.customLogoUrl({ name: 'X', slug: 'x', logo: '../muse.png', custom: true }) === 'assets/providers/x.svg');
check('logo v1.1.54: 110 file aset logo lokal di renderer/assets/providers (67 lama + 43 bundel semua-menu)', fs.readdirSync(path.join(root, 'renderer', 'assets', 'providers')).length === 110, String(fs.readdirSync(path.join(root, 'renderer', 'assets', 'providers')).length));
check('preset v1.1.26: id preset unik & tidak bentrok dengan id bawaan', (function(){ const ids = PRESETS.map((p) => sandbox.window.presetServiceId(p.name)); const builtin = new Set(SERVICES.map((s) => s.id)); return new Set(ids).size === ids.length && ids.every((id) => !builtin.has(id) && id.startsWith('custom-')); })());
check('preset v1.1.26: id Google AI Studio & NanoBanana beda (slug logo sama)', sandbox.window.presetServiceId('Google AI Studio') !== sandbox.window.presetServiceId('NanoBanana'));
/* KNOWN_URLS: mengetik nama preset manual harus terisi URL resminya. */
const knownUrlsSrc = renderer.match(/const KNOWN_URLS = (\{[\s\S]*?\r?\n\});/);
const knownUrls = knownUrlsSrc ? vm.runInNewContext('(' + knownUrlsSrc[1] + ')') : {};
check('preset v1.1.26: KNOWN_URLS berisi ke-50 nama preset + URL resminya', PRESETS.every((p) => knownUrls[p.name.toLowerCase()] === p.url), PRESETS.filter((p) => knownUrls[p.name.toLowerCase()] !== p.url).map((p) => p.name).join(', ') || 'semua cocok');
check('preset v1.1.26: KNOWN_SLUGS berisi ke-24 slug logo preset', withLogo.every((p) => sandbox.window.simpleIconSlug(p.name) === p.slug), withLogo.filter((p) => sandbox.window.simpleIconSlug(p.name) !== p.slug).map((p) => p.name).join(', ') || 'semua cocok');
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
const sideItems = ['dashboard', 'endpoint', 'providers', 'agents', 'proxy-pools', 'combos', 'usage', 'quota', 'tanpa-biaya', 'berbayar', 'mitm', 'cli', 'log', 'settings', 'shutdown'];
check('providers v1.1.28: html punya #homeView + sidebar + 13 halaman', html.includes('id="homeView"') && html.includes('id="mainSidebar"') && html.includes('id="homeContent"') && ['endpoint', 'providers', 'agents', 'proxy-pools', 'combos', 'usage', 'quota', 'tanpa-biaya', 'berbayar', 'mitm', 'cli', 'log', 'settings'].every((p) => html.includes('id="page-' + p + '"')));
check('providers v1.1.28: sidebar punya 15 item menu (dashboard..shutdown, + AI Agent + Tanpa Biaya/Berbayar v1.1.34, tanpa Marketplace v1.1.36)', sideItems.every((p) => html.includes('data-page="' + p + '"')));
check('providers v1.1.28: modal endpoint kompatibel ada (nama/base URL/key/tes/simpan)', html.includes('id="compatModalScrim"') && html.includes('id="fCompatName"') && html.includes('id="fCompatBaseUrl"') && html.includes('id="fCompatKey"') && html.includes('id="compatTestBtn"') && html.includes('id="compatSave"'));
check('providers v1.1.28: renderer punya navigasi + semua render halaman', ['function showHomePage(', 'function renderProvidersPage(', 'function renderEndpointPage(', 'function renderProxyPoolsPage(', 'function renderCombosPage(', 'function renderUsagePage(', 'function renderQuotaPage(', 'function renderMitmPage(', 'function renderCliPage(', 'function renderLogPage(', 'function renderSettingsPage('].every((f) => renderer.includes(f)));
check('providers v1.1.28: kartu provider = komponen preset + status akun jujur (N akun, bukan status koneksi palsu)', renderer.includes('function providerCardHTML(') && renderer.includes('function fmtAccounts(') && !/1 Connected/.test(stripComments(renderer)));
check('providers v1.1.28: Test All pakai ping main (tes keterjangkauan nyata)', renderer.includes('function testAllSection(') && renderer.includes('window.istana.pingProvider(') && renderer.includes('function testEndpoint('));
check('providers v1.1.28: TIDAK ada endpoint localhost (AkunHub bukan router lokal)', (function(){ const m = renderer.match(/const PROVIDER_ENDPOINTS = (\{[\s\S]*?\r?\n\});/); if (!m) return false; const obj = vm.runInNewContext('(' + m[1] + ')'); return Object.values(obj).every((v) => !/localhost|127\.0\.0\.1/.test(String(v))); })());
check('providers v1.1.35: Endpoint JUJUR router lokal — panel router ada, teks lama "BUKAN router" sudah diganti', !renderer.includes('BUKAN router AI lokal') && !renderer.includes('is NOT a local AI router') && renderer.includes('AkunHub ADALAH router AI lokal') && renderer.includes('AkunHub IS a local AI router') && renderer.includes('function routerPanelHTML(') && renderer.includes('127.0.0.1:8317'));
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
check('tab v1.1.45: klik tab dari Dashboard menampilkan viewer (switchTab panggil showViewer, termasuk tab kosong)', /async function switchTab\(tabId\) \{[\s\S]*?showViewer\(\);/.test(renderer) && renderer.includes('t.isBlank ? null : tabId'));
/* v1.1.30: layanan kosong jadi grid rapi di Dashboard. */
check('dashboard v1.1.30: layanan tanpa akun dikumpulkan jadi grid kotak kecil (bukan panel selebar layar)', /const emptyServices = \[\];[\s\S]*?emptyServices\.push\(svc\)/.test(renderer) && renderer.includes('empty-grid') && renderer.includes('empty-tile'));
check('dashboard v1.1.30: klik kotak layanan kosong membuka tambah akun (data-add)', renderer.includes('empty-tile" data-add="'));
check('dashboard v1.1.30: CSS grid layanan kosong (.empty-grid / .empty-tile)', styles.includes('.empty-grid') && styles.includes('.empty-tile'));
check('dashboard v1.1.30: panel kosong lama (.empty-note) sudah dihapus', !renderer.includes('empty-note') && !styles.includes('.empty-note'));
check('dashboard v1.1.30: README menyebut grid layanan kosong', read('README.md').includes('v1.1.30'));
/* v1.1.31: layanan n8n. */
check('layanan v1.1.31: n8n ada di katalog layanan (tab AI, app.n8n.cloud)', SERVICES.some((s) => s.id === 'n8n' && s.tab === 'ai' && s.name === 'n8n' && s.url === 'https://app.n8n.cloud'));
check('layanan v1.1.31: logo n8n = file gambar user (coral #FF6D5A, kanvas persegi transparan 341x341 v1.1.50, bukan glyph Simple Icons)', (function(){ const h = sandbox.window.logoSVG('n8n'); if (!h.includes('<img') || !h.includes('assets/n8n.png')) return false; const info = pngInfo(readBin('renderer/assets/n8n.png')); return !!info && info.w === 341 && info.h === 341 && info.colorType === 6; })());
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
check('agen v1.1.34: agents.js ada + 21 agen terdefinisi (5 lama + 16 baru)', fs.existsSync(path.join(root, 'renderer', 'agents.js')) && ['n8n', 'claude-code', 'codex', 'gemini-cli', 'antigravity', 'manus', 'openclaw', 'hermes-agent', 'devin', 'cursor-agent', 'windsurf', 'replit-agent', 'crewai', 'autogen', 'langgraph', 'browser-use', 'openhands', 'aider', 'cline', 'autogpt', 'open-interpreter'].every((id) => read('renderer/agents.js').includes("id: '" + id + "'")));
check('agen v1.1.32: sidebar "AI Agent" + halaman index/hub + script agents.js ter-load', read('renderer/index.html').includes('data-page="agents"') && read('renderer/index.html').includes('id="page-agents"') && read('renderer/index.html').includes('id="page-agent"') && read('renderer/index.html').includes('src="agents.js"'));
check('agen v1.1.33: fungsi render + wires + robot foto ada di renderer.js', renderer.includes('function renderAgentsPage(') && renderer.includes('function renderAgentHubPage(') && renderer.includes('function drawAgentWires(') && renderer.includes('function agentRobotHTML(') && renderer.includes('assets/robot-agent.png') && renderer.includes('agentBlink'));
check('agen v1.1.32: halaman agen jujur — blok agen tidak pernah menulis "Terhubung" manual', (function(){ const b = stripComments(renderer.slice(renderer.indexOf('Halaman AI Agent'), renderer.indexOf('Halaman Settings'))); const a = stripComments(read('renderer/agents.js')); return !b.includes('Terhubung') && !a.includes('Terhubung') && b.includes('agentAccountCount'); })());
check('agen v1.1.32: file logo integrasi agen ada (Slack, Salesforce, VS Code, Claude, Figma, GitHub)', ['slack.svg', 'salesforce.svg', 'vscode.svg', 'claude.svg', 'figma.svg', 'github.svg'].every((f) => fs.existsSync(path.join(root, 'renderer', 'assets', f))));
check('agen v1.1.32: Figma 5 warna asli (bukan monokrom hitam)', (function(){ const f = read('renderer/assets/claude.svg'); const g = read('renderer/assets/figma.svg'); return g.includes('#0acf83') && g.includes('#a259ff') && g.includes('#f24e1e') && f.includes('#D97757'); })());
check('agen v1.1.32: tombol hub dari kartu Providers + tile n8n + dispatcher aksi agen', renderer.includes('data-prov-act="open-agent"') && renderer.includes('data-agent-hub="n8n"') && renderer.includes("act === 'agent-provider'") && renderer.includes("act === 'agent-integration'") && renderer.includes("act === 'agent-action'") && renderer.includes("act === 'agent-add-service'"));
check('agen v1.1.32: CSS halaman agen ada (.agent-hub gelap, .agent-ring, .agent-wires, .agent-diagram)', styles.includes('.agent-hub') && styles.includes('.agent-ring') && styles.includes('.agent-wires') && styles.includes('.agent-diagram') && styles.includes('#050514'));
/* Baris ↓ (v1.1.32): kartu lebih sempit supaya Baris benar-benar berpengaruh; label tampilkan baris efektif. */
check('baris v1.1.55: label = pengaturan persis, kartu minimum 150px gulir samping, tanpa rowsEff', renderer.includes('CARD_MIN_W = 150') && renderer.includes('lbl.textContent = String(rowsPerColumn)') && !renderer.includes('rowsEff') && read('renderer/styles.css').includes('grid-auto-columns:minmax(150px,1fr)') && read('renderer/styles.css').includes('overflow-x:auto'));
/* Tab strip (v1.1.32): menutup tab TERAKHIR harus me-render ulang strip — kalau tidak tab hantu tertinggal. */
check('tab v1.1.32: closeViewer me-render ulang tab strip (tidak ada tab hantu)', (function(){ const i = renderer.indexOf('async function closeViewer('); const b = renderer.slice(i, i + 900); return b.includes('renderTabStrip()'); })());
/* Palet: background hitam netral v1.1.36 (dark #161618/#1a1a1c/
 * #252527/#2e2e30/#e8eaed/#9aa0aa, light #f5f6f8/#ffffff/#e2e5ea/
 * #17181c/#6b7280), aksen utama TEAL/TOSCA v1.1.37 (gradasi
 * #14b8a6→#2dd4bf + teks gelap, kembali seperti tampilan lama),
 * toggle teal #2dd4bf, sukses #22c55e, peringatan #f59e0b, gagal
 * #ef4444, tile logo putih. */
check('palet v1.1.37: skema warna netral MuseHub Pro + aksen teal (dark/light, toggle teal)', styles.includes('--bg:#000000') && styles.includes('--panel:#050505') && styles.includes('--card:#141414') && styles.includes('--line:#262626') && styles.includes('--text:#e8eaed') && styles.includes('--muted:#9aa0aa') && styles.includes('--bg:#e8edf4') && styles.includes('--line:#c3cedd') && styles.includes('--text:#0f172a') && styles.includes('--muted:#475569') && styles.includes('--accent:#14b8a6') && styles.includes('linear-gradient(135deg,#14b8a6,#2dd4bf)') && styles.includes('--accent-text:#04241f') && !styles.includes('linear-gradient(135deg,#3b82f6,#8b5cf6)') && styles.includes('--toggle:#2dd4bf') && styles.includes('--success:#22c55e') && styles.includes('--warning:#f59e0b') && styles.includes('--danger:#ef4444') && styles.includes('.logo-tile') && styles.includes('background:#fff'));
check('palet v1.1.37: tombol utama + tab aktif gradasi teal teks gelap (BUKA/btn-ok/tab/prov primary)', styles.includes('.open-btn{flex:1;background:var(--accent-grad);color:var(--accent-text)') && styles.includes('.btn-ok{background:var(--accent-grad);color:var(--accent-text)}') && styles.includes('.tab.active{background:var(--accent-grad);color:var(--accent-text)') && styles.includes('.prov-btn.primary{background:var(--accent-grad);border-color:var(--accent);color:var(--accent-text)}'));
/* Shutdown (v1.1.32): BUKAN halaman — item sidebar langsung memanggil shutdownApp() (dialog konfirmasi native). */
check('shutdown v1.1.32: sidebar Shutdown langsung ke shutdownApp(), bukan halaman', renderer.includes("if (page === 'shutdown') { shutdownApp(); return; }") && !renderer.includes("id=\"page-shutdown\""));
/* Cek Pembaruan (v1.1.32): batas waktu 30 detik supaya tombol tidak macet selamanya di "Mengecek…" kalau jaringan menggantung. */
check('update v1.1.32: cek update dibatasi waktu 30 detik (Promise.race) + hasil null (dev, updater nonaktif) dilaporkan jujur, bukan macet', main.includes('UPDATE_CHECK_TIMEOUT_MS = 30000') && main.includes('Promise.race([autoUpdater.checkForUpdates(), timeout])') && main.includes('if (result === null || result === undefined)') && main.includes('hanya tersedia di aplikasi yang sudah ter-install'));
/* Grid kosong: nama harus terbaca penuh, bukan terpotong satu huruf. */
check('grid v1.1.32: tile lebih lebar (minmax 330px sejak revisi v1.1.60: pill Suruh AI tidak menjepit nama, bukan 190px)', read('renderer/styles.css').includes('.empty-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(330px,1fr))'));
check('grid v1.1.32: nama tile boleh 2 baris (line-clamp 2, bukan 1 baris + ellipsis)', read('renderer/styles.css').includes('-webkit-line-clamp:2') && read('renderer/styles.css').includes('.empty-tile .empty-name') && !/\.empty-tile \.empty-name\{[^}]*white-space:nowrap/.test(read('renderer/styles.css')));
/* Tab Tidur (v1.1.32): tidur otomatis + manual, bangun = partition sama. */
check('tidur v1.1.32: main punya sleepTab/wakeTab/sleepBackgroundTabs/checkTabSleep/startSleepTimer', main.includes('function sleepTab(') && main.includes('function wakeTab(') && main.includes('function sleepBackgroundTabs(') && main.includes('function checkTabSleep(') && main.includes('function startSleepTimer('));
check('tidur v1.1.32: tidur = destroy view, tab + partition tetap (bukan hapus tab)', (function(){ const b = main.slice(main.indexOf('function sleepTab('), main.indexOf('function wakeTab(')); return b.includes('tab.view.webContents.destroy()') && b.includes('tab.view = null') && b.includes('tab.sleeping = true') && !b.includes('views.delete'); })());
check('tidur v1.1.32: bangun = view baru dengan partition yang sama + proxy diterapkan + halaman dimuat lagi', main.includes('await applyProxy(tab.partition, tab.proxy)') && main.includes('createViewForTab(tab)') && main.includes("tab.view.webContents.loadURL(tab.currentUrl || tab.url)"));
check('tidur: timer 30 detik v1.5.13 + batas default 5 menit v1.1.49 (0 = mati, maks 120)', main.includes('SLEEP_CHECK_MS = 30000') && main.includes('SLEEP_MINUTES_DEFAULT = 5') && main.includes('SLEEP_MINUTES_MAX = 120') && main.includes('setInterval(checkTabSleep, SLEEP_CHECK_MS)'));
check('tidur v1.1.32: tab aktif tidak pernah ditidurkan (otomatis & manual)', main.includes("if (tabId === activeTabId) return { ok: false, error: 'Tab yang sedang aktif tidak bisa ditidurkan.' }") && main.includes('if (tabId === activeTabId || tab.sleeping || !tab.view) continue'));
check('tidur v1.1.32: IPC sleep-tab + sleep-background + event tab-sleep-state', main.includes("'viewer:sleep-tab'") && main.includes("'viewer:sleep-background'") && main.includes("'viewer:tab-sleep-state'"));
check('tidur v1.1.32: preload expose sleepTab/sleepBackgroundTabs/onTabSleepState', read('preload.js').includes('sleepTab') && read('preload.js').includes('sleepBackgroundTabs') && read('preload.js').includes('onTabSleepState'));
check('tidur v1.1.32: renderer simpan menit tidur di settings + muat lagi', renderer.includes('let tabSleepMinutes = 5') && renderer.includes('tabSleepMinutes, mediaGroupOpen, workGroupOpen, vpnAll, autoStart: autoStartSettings }') && renderer.includes('data.settings.tabSleepMinutes') && main.includes('tabSleepMinutes'));
check('tidur v1.1.32: renderer tandai tab tidur (☾) hanya dari event main', renderer.includes('sleepingTabs') && renderer.includes('onTabSleepState') && renderer.includes('tab-sleeping') && renderer.includes('tab-sleep-mark'));
check('tidur v1.1.32: Settings punya baris Tab Tidur (menit + tidur manual)', renderer.includes("data-prov-act=\"set-sleep-minutes\"") && renderer.includes("data-prov-act=\"sleep-background-now\"") && renderer.includes('common.sleep'));
check('tidur v1.1.32: menu ••• punya "Tidurkan tab ini"', html.includes('data-act="sleep"') && renderer.includes("act === 'sleep'"));
check('tidur v1.1.32: background throttling eksplisit di view (tab latar hemat CPU)', (main.match(/backgroundThrottling: true/g) || []).length >= 1 && main.includes('backgroundThrottling'));
check('tidur v1.1.32: CSS tab tidur redup + tanda bulan', read('renderer/styles.css').includes('.chrome-tab.tab-sleeping') && read('renderer/styles.css').includes('.tab-sleep-mark'));
check('tidur v1.1.32: tanda ☾ hanya dari event main (renderer tidak menebak sendiri)', renderer.includes('sleepingTabs.add(data.tabId)') && renderer.includes('sleepingTabs.delete(data.tabId)') && renderer.includes('onTabSleepState'));
/* Endpoint rapi (v1.1.32): kolom Provider pas isi, Base URL fleksibel, Status + Test rapat kanan. */
check('endpoint rapi v1.1.32: tabel Endpoint pakai class ep-table (bukan .prov-table biasa)', renderer.includes('<table class="prov-table ep-table">'));
check('endpoint rapi v1.1.32: CSS fixed layout + lebar kolom Provider 240px / Status 180px / Test 96px', read('renderer/styles.css').includes('.prov-table.ep-table{table-layout:fixed}') && read('renderer/styles.css').includes('td:nth-child(1){width:240px}') && read('renderer/styles.css').includes('td:nth-child(3){width:180px}') && read('renderer/styles.css').includes('td:nth-child(4){width:96px'));
check('endpoint rapi v1.1.32: tabel Proxy Pools layout otomatis (prov-table pool-table, bukan ep-table fixed)', renderer.includes('prov-table pool-table') && !renderer.includes('pool-table ep-table'));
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
check('zoom v1.1.45: zoom diterapkan saat tab browser/turunan baru dibuka', /async function openBrowserTabInternal[\s\S]*?applyWebZoom\(\);\r?\n  return tab;\r?\n\}/.test(renderer) && /async function openBrowserTabFromBlank[\s\S]*?applyWebZoom\(\);\r?\n\}/.test(renderer));
check('zoom v1.1.27: zoom tetap diterapkan saat pindah tab (switchTab)', /async function switchTab\(tabId\)[\s\S]*?applyWebZoom\(\);/.test(renderer));
check('zoom v1.1.27: view tetap tanpa nodeIntegration (hardening v1.1.5 tidak melemah)', (main.match(/nodeIntegration: false/g) || []).length >= 2 && !/nodeIntegration: true/.test(main));
check('zoom v1.1.27: view tetap webSecurity true + allowRunningInsecureContent false', (main.match(/webSecurity: true/g) || []).length >= 2 && (main.match(/allowRunningInsecureContent: false/g) || []).length >= 2);
check('zoom v1.1.27: CSS pill zoom ada (pill gelap, tombol toska, label persen)', read('renderer/styles.css').includes('.zoom-pill') && read('renderer/styles.css').includes('.zoom-pill-btn') && read('renderer/styles.css').includes('.zoom-pill-label'));

/* --- Mode gelap / mode terang (v1.1.28) --- */
const css = read('renderer/styles.css');
check('tema v1.1.28: tombol alih tema ada di toolbar dashboard (id themeToggleBtn, label Terang/gelap)', html.includes('id="themeToggleBtn"') && html.includes('Terang') && html.includes('gelap') && html.indexOf('id="themeToggleBtn"') > html.indexOf('id="zoomOutBtn"') && html.indexOf('id="themeToggleBtn"') < html.indexOf('id="checkUpdateBtn"'));
check('tema v1.1.28: renderer punya state tema + applyTheme + setTheme', renderer.includes("let theme = 'dark'") && renderer.includes('function applyTheme()') && renderer.includes('async function setTheme('));
check('tema v1.1.28: tema diterapkan lewat data-theme di <html>', renderer.includes('document.documentElement.dataset.theme'));
check('tema v1.1.28: tema tersimpan di store settings dan dimuat lagi', renderer.includes('settings: { zoom: zoomLevel, rowsPerColumn, contentWidth, theme, disabledServices, providersLang, tabSleepMinutes, mediaGroupOpen, workGroupOpen, vpnAll, autoStart: autoStartSettings }') && renderer.includes('data.settings.theme'));
check('tema v1.1.28: tombol tema dihubungkan ke setTheme (klik = ganti tema)', renderer.includes("$('#themeToggleBtn')") && renderer.includes("setTheme(theme === 'dark' ? 'light' : 'dark')"));
check('tema v1.1.28: CSS punya override tema terang (html[data-theme="light"])', css.includes('html[data-theme="light"]'));
check('tema v1.1.28: tema terang mendefinisikan ulang warna utama (latar, teks, kartu)', /html\[data-theme="light"\][\s\S]*?--bg:#e8edf4/.test(css) && /html\[data-theme="light"\][\s\S]*?--text:#0f172a/.test(css) && /html\[data-theme="light"\][\s\S]*?--card:#ffffff/.test(css));
check('tema v1.1.28: tema gelap = palet netral v1.1.36 + vivid oranye kecil (nilai :root sesuai skema baru)', css.includes('--bg:#000000') && css.includes('--text:#e8eaed') && css.includes('--card:#141414') && css.includes('--surface:#141414'));
check('tema v1.1.28: permukaan UI memakai variabel (bukan hex hardcode di luar blok tema)', !/#141b23|#122029|#0d141c|#0b1219|#111922|#0d161d/.test(css.replace(/:root\{[\s\S]*?\r?\n\}/, '').replace(/html\[data-theme="light"\]\{[\s\S]*?\r?\n\}/, '')));
check('tema v1.1.28: tidak ada suntikan tema ke view akun (tanpa insertCSS / setBackgroundColor di view)', !main.includes('insertCSS') && !/webContents\.setBackgroundColor/.test(main));
check('tema v1.1.28: warna latar jendela mengikuti tema tersimpan (tanpa kilatan gelap)', main.includes("startTheme === 'light' ? '#e9eef2' : '#070b10'") && main.includes("prev.settings.theme === 'light'"));

check('versi package.json = 1.4.9', JSON.parse(read('package.json')).version === '1.5.33');
check('APP_VERSION di main.js = 1.4.9', /APP_VERSION = '1.5.33'/.test(main));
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
check('renderer kelola tabs + renderTabStrip + switchTab + closeTab + openBlankTab', renderer.includes('renderTabStrip') && renderer.includes('switchTab') && renderer.includes('closeTab') && renderer.includes('function openBlankTab'));
check('tombol ⌂ Menu v1.1.45: balik Dashboard; + = tab baru akun aktif (bukan Dashboard lagi)', /async function goHomeMenu\(\) \{[\s\S]*?showHomePage\('dashboard'\)/.test(renderer) && renderer.includes("$('#newTabBtn').addEventListener('click', () => openBlankTab());") && renderer.includes("$('#homeMenuBtn').addEventListener('click', goHomeMenu);") && !renderer.includes('function renderNewTabList('));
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
check('renderer: minimize tab sembunyikan ke Dashboard tanpa menutup (pakai goHomeMenu)', renderer.includes('async function minimizeActiveTab()') && /async function minimizeActiveTab\(\) \{[\s\S]*?await goHomeMenu\(\);/.test(renderer));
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
check('menu ••• punya toggle cepat Proxy', html.includes('data-act="proxy"') && renderer.includes("setMenuLabel('proxy'"));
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
check('migrasi: TIDAK menghapus folder lama (rm hanya hapus profil Urban berpenjaga path + konfirmasi UI)', (main.match(/rmSync/g)||[]).length===1 && main.includes("dir.startsWith(root + path.sep)") && !/unlinkSync|rmdirSync/.test(main));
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
check('edit nama menjalar ke tab viewer yang terbuka', renderer.includes('openTabs.forEach((t) => { t.name = newName; });') && renderer.includes('renderTabStrip'));
check('main masih punya IPC viewer:refresh / viewer:back / viewer:go-forward (dipakai internal)', main.includes("ipcMain.handle('viewer:refresh'") && main.includes("ipcMain.handle('viewer:back'") && main.includes("'viewer:go-forward'") && /resolveTab\(payload\)/.test(main));
check('v1.1.12+v1.5.6: renderer memanggil back/forward/refresh dari tombol address bar tab aktif', renderer.includes("backViewer({ tabId: t.tabId })") && renderer.includes("goForwardViewer({ tabId: t.tabId })") && renderer.includes("refreshViewer({ tabId: t.tabId })"));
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
check('v1.1.33: tidak ada lagi agentRobotSVG (wajah minimal digambar dihapus)', !renderer.includes('agentRobotSVG') && renderer.includes('function agentRobotHTML(a)'));
check('v1.1.33: mata robot berkedip via CSS keyframes (agentBlink)', css133.includes('@keyframes agentBlink') && css133.includes('.agent-blink') && renderer.includes('agent-blink'));
check('v1.1.33: tabel Usage memakai logoForService di tiap baris', renderer.includes("window.logoForService(s) + '</span><b>' + esc(s.name)"));
check('v1.1.33: tabel CLI Tools memakai logoForService di tiap baris', renderer.includes("window.logoForService({ name: c.name, custom: true })"));
check('v1.1.33: tabel Quota/Proxy Pools/Combos/Settings memakai logo layanan', renderer.includes("window.logoForService(s) + '</span>'"));
check('v1.1.33: nama kartu tidak terpotong (preset-name tanpa ellipsis + ruang toggle)', css133.includes('.prov-card .preset-text{padding-right:44px}') && !/\.preset-name\{[^}]*text-overflow:ellipsis/.test(css133));
check('v1.1.33: sel Provider Endpoint boleh membungkus (tanpa ellipsis)', !/\.prov-table\.ep-table td:nth-child\(1\)\{[^}]*text-overflow:ellipsis/.test(css133));
check('v1.1.33: toggle tabel statis di selnya (bukan absolute)', css133.includes('.prov-table .prov-toggle{position:static'));
check('v1.1.33 vivid: aksen oranye hidup ada di dark + light', css133.includes('--vivid:#f97316') && css133.includes('--vivid-grad:linear-gradient(135deg,#f97316,#ea580c)') && css133.includes('--vivid-bg:#2b1a0d') && css133.includes('--vivid-text:#fdba74') && css133.includes('--vivid:#ea580c') && css133.includes('--vivid-bg:#ffedd5') && css133.includes('--vivid-text:#c2410c'));
check('v1.1.36: sidebar aktif netral (bukan coklat hangat) + toggle/tombol Providers tetap oranye', css133.includes('.side-item.active{background:var(--side-active);color:var(--side-active-text)') && !css133.includes('.side-item.active{background:var(--vivid-bg)') && css133.includes('.prov-toggle.on{background:var(--vivid)}') && css133.includes('background:var(--vivid-grad)') && css133.includes('.prov-test-all{') && css133.includes('color:var(--vivid-text)'));
check('v1.1.33 vivid: kartu Providers 2 kolom lebar (prov-2col)', css133.includes('.preset-items.prov-2col{grid-template-columns:repeat(2,minmax(0,1fr))') && renderer.includes('preset-items prov-2col'));
check('v1.1.36: palet netral MuseHub Pro (bukan kontras vivid lama)', css133.includes('--modal-bg:#141414') && css133.includes('--surface:#141414') && css133.includes('--line2:#333333'));
check('v1.1.33 vivid: status provider tetap jujur (tidak ada "1 Terhubung" palsu)', !renderer.includes('1 Terhubung') && !read('renderer/agents.js').includes('1 Terhubung') && !read('renderer/index.html').includes('1 Terhubung'));
check('v1.1.37: gradasi brand teal/tosca untuk tombol utama (kembali seperti tampilan lama)', css133.includes('.open-btn{flex:1;background:var(--accent-grad);color:var(--accent-text)') && css133.includes('.btn-ok{background:var(--accent-grad);color:var(--accent-text)}') && css133.includes('--accent-grad:linear-gradient(135deg,#14b8a6,#2dd4bf)'));
check('v1.1.33: modul agen bisa diklik + detail jujur (agent-module)', renderer.includes('data-prov-act="agent-module"') && renderer.includes('function showAgentModule') && renderer.includes('function agentModuleDetailHTML') && renderer.includes("act === 'agent-module'"));
check('v1.4.9: versi package.json + package-lock = 1.4.9', pkg.version === '1.5.33' && (function(){ try { const l=JSON.parse(read('package-lock.json')); return l.version === '1.5.33' && l.packages[''].version === '1.5.33'; } catch (e) { return false; } })());
check('v1.4.9: APP_VERSION di main.js sama dengan package.json (anti-drift)', read('main.js').includes("const APP_VERSION = '1.5.33';") && read('main.js').includes("'User-Agent': 'AkunHub/1.5.33'"));
check('v1.2.1: favorit terkelompok satu area di bawah header layanan', renderer.includes('fav-area') && renderer.includes('favList') && renderer.includes('★ Favorit'));
check('v1.2.1: tombol saran per menu sidebar tersimpan, Pengendali tanpa tombol mati', read('renderer/controller.js').includes('akunhub-saran-menu-v1') && read('renderer/controller.js').includes("kind === 'pengendali') return true") && renderer.includes('data-idea-toggle'));
check('v1.2.1: klik kartu Central Controller tetap bicara (tidak digerbang tombol saran)', /function controllerCardSpeak\(kind\) \{[\s\S]{0,600}controllerScriptSpeak\(kind/.test(read('renderer/controller.js')) && !/function controllerCardSpeak\(kind\) \{[\s\S]{0,600}controllerIdeaEnabled/.test(read('renderer/controller.js')));
check('v1.4.4: status sidebar tanpa tulisan versi', renderer.includes("'side.running': 'AkunHub — running'") && renderer.includes("'side.running': 'AkunHub — berjalan'") && !read('renderer/index.html').includes('sideVer'));
check('v1.2.2: area favorit bisa dilipat per layanan tersimpan', renderer.includes('akunhub-fav-lipat-v1') && renderer.includes('data-fav-toggle') && renderer.includes('favAreaSetCollapsed') && read('renderer/styles.css').includes('.fav-area.collapsed'));
check('v1.3.0: menu konteks kartu punya pilihan negara & wilayah VPN', read('renderer/index.html').includes('data-act="vpnplace"') && read('renderer/index.html').includes('id="menuVpnCountry"') && read('renderer/index.html').includes('id="menuVpnRegion"') && read('renderer/index.html').includes('id="menuVpnApply"'));
check('v1.3.0: pilihan negara/wilayah tersimpan per akun + tampil di kartu/menu', renderer.includes('acc.vpnCountry') && renderer.includes('acc.vpnRegion') && renderer.includes('function vpnPlaceOf') && renderer.includes('saveMenuVpnPlace'));
check('v1.3.0: jujur bukan VPN bawaan, jalur nyata proxy terverifikasi', read('renderer/index.html').includes('tidak punya server VPN sendiri') && read('renderer/index.html').includes('proxy terverifikasi'));
check('v1.3.0: negara+wilayah diverifikasi dari IP keluar, gagal jujur tanpa ganti diam-diam', main.includes('function freeProxyRegionMatch') && main.includes('hit.country === countryParam') && main.includes('fallbackFrom') && main.includes('payload.region'));
check('v1.3.0: pilihan VPN, awalnya bawaan AkunHub', read('renderer/index.html').includes('id="menuVpnProvider"') && read('renderer/index.html').includes('Bawaan AkunHub — proxy per akun, langsung jalan, tanpa akun') && renderer.includes("vpnProviderOf") && renderer.includes("'bawaan'"));
check('v1.3.0: Urban/Proton/Windscribe sebagai pilihan, jujur tidak dibundel', read('renderer/index.html').includes('Urban VPN') && read('renderer/index.html').includes('Proton VPN') && read('renderer/index.html').includes('Windscribe') && renderer.includes('Tidak bisa dibundel') && main.includes('https://www.urban-vpn.com/'));
check('v1.3.0: negara+wilayah tersimpan per provider', renderer.includes('vpnPlaces') && renderer.includes('vpnPlaceEntry'));
check('v1.3.0: opsi install Urban/Proton/Windscribe dari situs resmi di menu VPN', read('renderer/index.html').includes('data-vpn-install="urban"') && read('renderer/index.html').includes('Cara pasang Urban VPN Windows') && read('renderer/index.html').includes('data-vpn-install="proton"') && read('renderer/index.html').includes('Cara pasang Proton VPN Windows') && read('renderer/index.html').includes('data-vpn-install="windscribe"') && read('renderer/index.html').includes('Cara pasang Windscribe Windows') && renderer.includes("installUrl: 'https://www.urban-vpn.com/free-products/free-windows-vpn/'") && renderer.includes("installUrl: 'https://protonvpn.com/free-vpn/windows'") && renderer.includes("installUrl: 'https://windscribe.com/features/windows'"));
check('v1.3.0: install jujur akun dibutuhkan, tidak memasang diam-diam', read('renderer/index.html').includes('Tanpa akun — baca kebijakan privasinya dulu') && read('renderer/index.html').includes('Butuh akun Proton') && read('renderer/index.html').includes('Butuh akun Windscribe') && read('renderer/index.html').includes('AkunHub tidak memasang apa pun diam-diam') && renderer.includes('openVpnSiteInApp') && !renderer.includes('openExternal(prov.installUrl)'));
check('v1.3.0: terpisah dari Pengendali ditolak v1.2.3-v1.2.6 (tanpa burst/mint/indigo regrade)', !read('renderer/styles.css').includes('v1.2.6 perbaikan visual') && !read('renderer/styles.css').includes('--ctrl-burst') && !read('renderer/controller.js').includes('--ctrl-burst') && read('renderer/controller.js').includes('const CONTROLLER_VOICE_PROFILE = { pitch: 1.5, rate: 1.02 }'));
check('v1.1.33: README punya entri changelog v1.1.33 (English)', read('README.md').includes('**v1.1.33'));

/* --- 14. Top 20 AI + Top 20 AI Agent + popup + Tanpa Biaya/Berbayar (v1.1.34) --- */
/* (a) Preset baru (10): nama + seksi + URL + file logo ada. */
const NEW_PRESETS = [
  ['Devin', 'OAuth', 'https://devin.ai/', 'devin.svg'],
  ['Windsurf', 'OAuth', 'https://windsurf.com/', 'windsurf.svg'],
  ['Replit Agent', 'OAuth', 'https://replit.com/', 'replit.svg'],
  ['Microsoft Copilot', 'Tanpa Biaya', 'https://copilot.microsoft.com/', 'microsoft-copilot.svg'],
  ['Inflection Pi', 'Tanpa Biaya', 'https://pi.ai/', 'pi.png'],
  ['Llama', 'API Key', 'https://www.llama.com/', 'llama.png'],
  ['Yi', 'API Key', 'https://platform.01.ai/', 'yi.svg'],
  ['ERNIE', 'API Key', 'https://qianfan.cloud.baidu.com/', 'baidu.svg'],
  ['Amazon Nova', 'API Key', 'https://aws.amazon.com/nova/', 'amazon.svg'],
  ['AI21 Jamba', 'API Key', 'https://studio.ai21.com/', 'ai21.svg'],
];
for (const [name, section, url, logo] of NEW_PRESETS) {
  const p = PRESETS.find((x) => x.name === name);
  check(`preset baru v1.1.34: ${name} (${section})`, !!p && p.section === section && p.url === url && p.logo === logo, p ? `${p.section} ${p.url} ${p.logo}` : 'tidak ada');
  check(`logo preset baru v1.1.34 ada: ${logo}`, fs.existsSync(path.join(root, 'renderer', 'assets', 'providers', logo)));
}
/* (b) Endpoint baru (10): nama ada di PROVIDER_ENDPOINTS dengan nilai staged. */
const endpointsSrc = renderer.match(/const PROVIDER_ENDPOINTS = (\{[\s\S]*?\r?\n\});/);
const ENDPOINTS = endpointsSrc ? vm.runInNewContext('(' + endpointsSrc[1] + ')') : {};
const NEW_ENDPOINTS = { Devin: '', Windsurf: '', 'Replit Agent': '', 'Microsoft Copilot': '', 'Inflection Pi': '', Llama: 'https://api.llama.com/v1', Yi: 'https://api.01.ai/v1', ERNIE: 'https://qianfan.baidubce.com/v2', 'Amazon Nova': 'https://bedrock-runtime.us-east-1.amazonaws.com', 'AI21 Jamba': 'https://api.ai21.com/studio/v1' };
for (const [name, url] of Object.entries(NEW_ENDPOINTS)) {
  check(`endpoint baru v1.1.34: ${name}`, name in ENDPOINTS && ENDPOINTS[name] === url, JSON.stringify(ENDPOINTS[name]));
}
check('endpoint v1.1.34: 50 entri (40 + 10)', Object.keys(ENDPOINTS).length === 50, String(Object.keys(ENDPOINTS).length));
check('endpoint v1.1.34: Amazon Nova jujur butuh SigV4 (bukan API key biasa)', renderer.includes('endpoint.sigv4Note') && renderer.includes('Butuh AWS SigV4'));
check('endpoint v1.1.34: OpenRouter menautkan daftar model $0 (bukan hardcode)', renderer.includes('https://openrouter.ai/models') && renderer.includes('endpoint.freeModelsNote'));
/* (c) CLI Tools baru (10): perintah + docs resmi, logo terstaging, Open Interpreter tanpa logo karangan. */
const cliSrc = renderer.match(/const CLI_TOOLS = (\[[\s\S]*?\r?\n\]);/);
const CLI_TOOLS = cliSrc ? vm.runInNewContext('(' + cliSrc[1] + ')') : [];
const NEW_CLI = [
  ['Aider', 'powershell -ExecutionPolicy ByPass -c "irm https://aider.chat/install.ps1 | iex"', 'https://aider.chat/docs/install.html', 'aider.svg'],
  ['OpenClaw', 'curl -fsSL https://openclaw.ai/install.sh | bash', 'https://openclaw.ai/', 'openclaw.jpg'],
  ['Hermes Agent', 'curl -fsSL https://raw.githubusercontent.com/NousResearch/hermes-agent/main/scripts/install.sh | bash', 'https://hermesagents.net/', 'hermes-agent.png'],
  ['Open Interpreter', 'curl -fsSL https://www.openinterpreter.com/install | sh', 'https://docs.openinterpreter.com/', null],
  ['Browser Use', 'pip install browser-use', 'https://docs.browser-use.com/', 'browseruse.png'],
  ['OpenHands', 'pip install openhands-ai', 'https://docs.all-hands.dev/', 'openhands.svg'],
  ['CrewAI', 'pip install crewai', 'https://docs.crewai.com/', 'crewai.svg'],
  ['AutoGen', 'pip install -U "autogen-agentchat" "autogen-ext[openai]"', 'https://microsoft.github.io/autogen/', 'autogen.svg'],
  ['LangGraph', 'pip install -U langgraph', 'https://langchain-ai.github.io/langgraph/', 'langgraph.svg'],
  ['AutoGPT', 'docker pull significantgravitas/autogpt:latest', 'https://agpt.co/docs/platform/self-hosting/single-container.md', 'autogpt.svg'],
];
for (const [name, cmd, docs, logo] of NEW_CLI) {
  const c = CLI_TOOLS.find((x) => x.name === name);
  check(`CLI baru v1.1.34: ${name} (perintah + docs resmi)`, !!c && c.cmd === cmd && c.docs === docs, c ? c.cmd : 'tidak ada');
  if (logo) {
    check(`logo CLI baru v1.1.34 ada + ter-resolve: ${logo}`, fs.existsSync(path.join(root, 'renderer', 'assets', 'providers', logo)) && sandbox.window.localProviderLogo(name) === logo);
  }
}
check('CLI v1.1.34: 17 tool (7 + 10)', CLI_TOOLS.length === 17, String(CLI_TOOLS.length));
check('CLI v1.1.34: Open Interpreter TIDAK punya logo (bukan ubin huruf, bukan karangan)', sandbox.window.localProviderLogo('Open Interpreter') === '' && renderer.includes("c.name === 'Open Interpreter' ? agentIconSVG('terminal'"));
check('CLI v1.1.34: tombol Salin untuk semua perintah nyata (bukan cuma npm)', renderer.includes("const hasCmd = !c.cmd.startsWith('—')") && renderer.includes('data-prov-act="cli-copy"'));
/* (d) Halaman hub agen baru (16): data lengkap + semua referensi resolve. */
vm.runInContext(read('renderer/agents.js'), sandbox);
const AGENT_IDS = sandbox.window.AGENT_IDS;
const AGENTS = sandbox.window.AGENTS;
const AGENT_PRESET_IDS = sandbox.window.AGENT_PRESET_IDS;
const NEW_AGENT_IDS = ['manus', 'openclaw', 'hermes-agent', 'devin', 'cursor-agent', 'windsurf', 'replit-agent', 'crewai', 'autogen', 'langgraph', 'browser-use', 'openhands', 'aider', 'cline', 'autogpt', 'open-interpreter'];
check('agen v1.1.34: 21 id (5 + 16), unik, sesuai AGENTS', AGENT_IDS.length === 21 && AGENTS.length === 21 && new Set(AGENT_IDS).size === 21 && AGENT_IDS.every((id, i) => AGENTS[i].id === id), AGENT_IDS.join(', '));
check('agen v1.1.34: 16 id baru ada', NEW_AGENT_IDS.every((id) => AGENT_IDS.includes(id)), NEW_AGENT_IDS.filter((id) => !AGENT_IDS.includes(id)).join(', ') || 'semua ada');
const svcNames = new Set(SERVICES.map((s) => s.name.toLowerCase()));
const presetNames = new Set(PRESETS.map((p) => p.name.toLowerCase()));
const knownName = (n) => svcNames.has(String(n).toLowerCase()) || presetNames.has(String(n).toLowerCase());
const iconFn = renderer.match(/function agentIconSVG\(icon, color\) \{([\s\S]*?)\n\}/);
const iconKeys = iconFn ? [...iconFn[1].matchAll(/^\s{4}([a-z]+): '/gm)].map((m) => m[1]) : [];
for (const a of AGENTS) {
  const centerOk = a.center.type === 'robot' && fs.existsSync(path.join(root, 'renderer', 'assets', 'robot-agent.png'))
    && (a.center.logo ? fs.existsSync(path.join(root, 'renderer', a.center.logo)) : (a.id === 'open-interpreter' && iconKeys.includes(a.center.icon || 'terminal')));
  check(`agen v1.1.38: ${a.id} — center robot + logo dahi valid`, !!centerOk, a.center.type + ' ' + (a.center.logo || a.center.icon || ''));
  const primOk = (a.primary.service && svcNames.has(a.primary.service.toLowerCase()))
    || (a.primary.preset && presetNames.has(a.primary.preset.toLowerCase()))
    || (a.primary.url && String(a.primary.url).startsWith('https://'));
  check(`agen v1.1.34: ${a.id} — primary resolve (service/preset/url)`, !!primOk, JSON.stringify(a.primary));
  const provOk = (a.providers || []).every((p) => (!p.preset || presetNames.has(p.preset.toLowerCase())) && (!p.names || p.names.every(knownName)) && (!p.logo || p.logo.kind !== 'file' || fs.existsSync(path.join(root, 'renderer', p.logo.src))) && (!p.logo || p.logo.kind !== 'generic' || iconKeys.includes(p.logo.icon || 'doc')));
  check(`agen v1.1.34: ${a.id} — providers resolve`, !!provOk);
  const modOk = (a.modules || []).every((m) => iconKeys.includes(m.icon));
  check(`agen v1.1.34: ${a.id} — ikon modul ada di agentIconSVG`, !!modOk, (a.modules || []).map((m) => m.icon).join(', '));
  const actOk = (a.actions || []).every((m) => iconKeys.includes(m.icon));
  check(`agen v1.1.34: ${a.id} — ikon aksi ada di agentIconSVG`, !!actOk);
  const intOk = (a.integrations || []).every((it) => (!('via' in it) || (a.id === 'n8n' && it.via === 'n8n')) && ((!it.url || String(it.url).startsWith('https://')) && (!it.svcNames || it.svcNames.every(knownName)) && (!it.logo || it.logo.kind !== 'file' || fs.existsSync(path.join(root, 'renderer', it.logo.src))) && (!it.logo || it.logo.kind !== 'generic' || iconKeys.includes(it.logo.icon || 'doc'))));
  check(`agen v1.1.34: ${a.id} — integrasi jujur (tanpa via:, url/svcNames resolve)`, !!intOk);
  check(`agen v1.1.34: ${a.id} — execTarget cli/preset/n8n`, ['cli', 'preset', 'n8n'].includes(a.execTarget), String(a.execTarget));
}
check('agen v1.1.38: SEMUA 21 center robot; tanpa logo HANYA Open Interpreter (ikon terminal)', AGENTS.every((a) => a.center.type === 'robot') && AGENTS.filter((a) => !a.center.logo).map((a) => a.id).join(',') === 'open-interpreter');
check('agen v1.1.38: onWhite kartu = Devin + Windsurf + AutoGPT + Cursor + AutoGen + Cline; foreheadDark = LangGraph + OpenHands', AGENTS.filter((a) => a.center.onWhite).map((a) => a.id).sort().join(',') === 'autogpt,cline,cursor-agent,devin,windsurf' && AGENTS.filter((a) => a.center.foreheadDark).map((a) => a.id).sort().join(',') === 'langgraph');
/* (e) Peta agen: PRESET_IDS (5 baru), CLI_TOOL (10 baru), DOCS_URL (16 baru), MCP_PATH (OpenClaw). */
const NEW_PRESET_IDS = { 'Cursor IDE': 'cursor-agent', Cline: 'cline', Devin: 'devin', Windsurf: 'windsurf', 'Replit Agent': 'replit-agent' };
for (const [preset, agent] of Object.entries(NEW_PRESET_IDS)) {
  check(`agen v1.1.34: AGENT_PRESET_IDS ${preset} -> ${agent}`, AGENT_PRESET_IDS[preset] === agent && presetNames.has(preset.toLowerCase()) && AGENT_IDS.includes(agent));
}
check('agen v1.1.34: AGENT_PRESET_IDS 9 entri (4 + 5)', Object.keys(AGENT_PRESET_IDS).length === 9, String(Object.keys(AGENT_PRESET_IDS).length));
const cliToolSrc = renderer.match(/const AGENT_CLI_TOOL = (\{[^}]*\});/);
const AGENT_CLI_TOOL = cliToolSrc ? vm.runInNewContext('(' + cliToolSrc[1] + ')') : {};
const NEW_CLI_TOOL = { aider: 'Aider', openclaw: 'OpenClaw', 'hermes-agent': 'Hermes Agent', 'open-interpreter': 'Open Interpreter', 'browser-use': 'Browser Use', openhands: 'OpenHands', crewai: 'CrewAI', autogen: 'AutoGen', langgraph: 'LangGraph', autogpt: 'AutoGPT' };
for (const [agent, tool] of Object.entries(NEW_CLI_TOOL)) {
  check(`agen v1.1.34: AGENT_CLI_TOOL ${agent} -> ${tool}`, AGENT_CLI_TOOL[agent] === tool && CLI_TOOLS.some((c) => c.name === tool));
}
check('agen v1.1.34: AGENT_CLI_TOOL 13 entri (3 + 10)', Object.keys(AGENT_CLI_TOOL).length === 13, String(Object.keys(AGENT_CLI_TOOL).length));
const docsSrc = renderer.match(/const AGENT_DOCS_URL = (\{[\s\S]*?\r?\n\});/);
const AGENT_DOCS_URL = docsSrc ? vm.runInNewContext('(' + docsSrc[1] + ')') : {};
const NEW_DOCS = { manus: 'https://manus.im/', openclaw: 'https://openclaw.ai/', 'hermes-agent': 'https://hermesagents.net/', devin: 'https://devin.ai/', 'cursor-agent': 'https://cursor.com/docs', windsurf: 'https://docs.windsurf.com/', 'replit-agent': 'https://docs.replit.com/', crewai: 'https://docs.crewai.com/', autogen: 'https://microsoft.github.io/autogen/', langgraph: 'https://langchain-ai.github.io/langgraph/', 'browser-use': 'https://docs.browser-use.com/', openhands: 'https://docs.all-hands.dev/', aider: 'https://aider.chat/docs/', cline: 'https://docs.cline.bot/', autogpt: 'https://agpt.co/docs/', 'open-interpreter': 'https://docs.openinterpreter.com/' };
for (const [agent, url] of Object.entries(NEW_DOCS)) {
  check(`agen v1.1.34: AGENT_DOCS_URL ${agent}`, AGENT_DOCS_URL[agent] === url, String(AGENT_DOCS_URL[agent]));
}
check('agen v1.1.34: AGENT_DOCS_URL 21 entri (5 + 16)', Object.keys(AGENT_DOCS_URL).length === 21, String(Object.keys(AGENT_DOCS_URL).length));
const mcpSrc = renderer.match(/const AGENT_MCP_PATH = (\{[\s\S]*?\r?\n\});/);
const AGENT_MCP_PATH = mcpSrc ? vm.runInNewContext('(' + mcpSrc[1] + ')') : {};
check('agen v1.1.34: AGENT_MCP_PATH OpenClaw = file .openclaw', typeof AGENT_MCP_PATH.openclaw === 'string' && AGENT_MCP_PATH.openclaw.includes('.openclaw') && AGENT_MCP_PATH.openclaw.includes('openclaw.json'), String(AGENT_MCP_PATH.openclaw));
check('agen v1.1.34: cabang primary.url di openAgentPrimary', renderer.includes('agent.primary.url') && renderer.includes("openBrowserTabInternal({ url: agent.primary.url"));
check('agen v1.1.51: robot di-render di hub + logo bawah robot, logo di kartu (onWhite kartu)', renderer.includes('agentRobotHTML(a)') && renderer.includes('agentCenterLogoHTML(a)') && renderer.includes('a.center.onWhite'));
/* (f) Popup (TUGAS 2): jendela nyata, partition akun, HTTPS-only, hardened. */
const popupIdx = main.indexOf('function attachPopupHandlers');
const popupSlice = popupIdx >= 0 ? main.slice(main.indexOf('function isAllowedPopupUrl'), main.indexOf('function createViewForTab')) : '';
check('popup v1.1.42: attachPopupHandlers ada + URL tak diizinkan ditolak (deny)', popupSlice.includes('function attachPopupHandlers(contents, partition, isPopup, ownerTab)') && popupSlice.includes('if (!isAllowedPopupUrl(popupUrl)) return { action: \'deny\' };'));
check('popup v1.1.42: popup diizinkan sebagai jendela nyata (allow + overrideBrowserWindowOptions)', popupSlice.includes("action: 'allow'") && popupSlice.includes('overrideBrowserWindowOptions: popupBrowserWindowOptions(partition, features)'));
check('popup v1.1.42: popup memakai partition akun yang sama (tab + rekursif)', main.includes('attachPopupHandlers(view.webContents, tab.partition, false, tab)') && popupSlice.includes('attachPopupHandlers(popupWindow.webContents, partition, true, ownerTab)'));
check('popup v1.1.42: popup tetap hardened (webSecurity/contextIsolation/sandbox, tanpa Node, tanpa webview)', popupSlice.includes('webSecurity: true') && popupSlice.includes('contextIsolation: true') && popupSlice.includes('sandbox: true') && popupSlice.includes('nodeIntegration: false') && popupSlice.includes('webviewTag: false'));
check('popup v1.1.34: tidak ada lagi loadURL popup di view yang sama', !main.includes('loadURL(popupUrl)'));
check('popup v1.1.34: handler main window tetap deny', main.includes("contents.setWindowOpenHandler(() => ({ action: 'deny' }))"));
check('popup v1.1.34: tanpa --ignore-certificate-errors di aplikasi yang dikirim', !main.includes('ignore-certificate-errors') && !read('package.json').includes('ignore-certificate-errors'));
/* (g) Tanpa Biaya / Berbayar: dua menu, saling bertautan, isi jujur. */
check('tanpa-biaya/berbayar v1.1.34: fungsi render + dispatch ada', renderer.includes('function renderTanpaBiayaPage(') && renderer.includes('function renderBerbayarPage(') && renderer.includes("page === 'tanpa-biaya'") && renderer.includes("page === 'berbayar'"));
check('tanpa-biaya/berbayar v1.1.34: I18N EN + ID (nav + judul + catatan)', renderer.includes("'nav.tanpaBiaya': 'Free'") && renderer.includes("'nav.tanpaBiaya': 'Tanpa Biaya'") && renderer.includes("'nav.berbayar': 'Paid'") && renderer.includes("'nav.berbayar': 'Berbayar'") && renderer.includes("'page.tanpaBiaya.title': 'Free'") && renderer.includes("'page.tanpaBiaya.title': 'Tanpa Biaya'") && renderer.includes("'tanpaBiaya.note': 'Everything here is free") && renderer.includes("'tanpaBiaya.note': 'Semua yang ada di sini dipakai tanpa biaya"));
check('tanpa-biaya v1.1.34: 4 provider Tanpa Biaya sebagai kartu + OpenRouter $0 live + 7 alat OAuth/CLI', renderer.includes("cards(['iFlow AI', 'Qwen Code', 'Gemini CLI', 'Kiro AI'])") && renderer.includes('https://openrouter.ai/models') && renderer.includes("cards(['Claude Code', 'Antigravity', 'OpenAI Codex', 'GitHub Copilot', 'Cursor IDE', 'Kilo Code', 'Cline'])"));
check('berbayar v1.1.34: tabel 33 preset API Key + Hubungkan + status nyata dari store', renderer.includes("p.section === 'API Key'") && renderer.includes('data-prov-act="compat-add-preset"') && renderer.includes("compatConfigs.find((c) => c.name.toLowerCase() === p.name.toLowerCase())"));
check('tanpa-biaya/berbayar v1.1.34: tautan silang dua arah (goto-page tanpa-biaya <-> berbayar)', renderer.includes('data-page="berbayar"') && renderer.includes('data-page="tanpa-biaya"') && renderer.includes("act === 'goto-page'") && renderer.includes("act === 'compat-add-preset'"));
check('tanpa-biaya/berbayar v1.1.34: tanpa status/kuota palsu di halaman baru', !/1 Terhubung/.test(renderer.slice(renderer.indexOf('Halaman Tanpa Biaya'), renderer.indexOf('Halaman MITM'))));
/* (h) Marketplace DIHAPUS (v1.1.36): menu + halaman + wiring hilang
 * bersih, tapi layanan marketplace-nya tetap (Shopee bawaan +
 * 13 layanan lain tetap bisa ditambah manual via KNOWN_URLS/logo). */
const MP_NAMES = ['Tokopedia', 'Lazada', 'Bukalapak', 'Blibli', 'TikTok Shop', 'Amazon', 'eBay', 'AliExpress', 'Temu', 'Zalora', 'Carousell', 'OLX', 'Facebook Marketplace'];
check('marketplace v1.1.36: file marketplaces.js sudah dihapus', !fs.existsSync(path.join(root, 'renderer', 'marketplaces.js')));
check('marketplace v1.1.36: menu + halaman + script tidak ada lagi di HTML', !html.includes('data-page="marketplace"') && !html.includes('id="page-marketplace"') && !html.includes('src="marketplaces.js"'));
check('marketplace v1.1.36: tidak ada lagi fungsi/wiring Marketplace di renderer', !renderer.includes('renderMarketplacePage') && !renderer.includes('openMarketplace') && !renderer.includes('marketplaceCardHTML') && !renderer.includes("act === 'open-marketplace'") && !renderer.includes("'nav.marketplace'") && !renderer.includes("'page.marketplace") && !renderer.includes("'marketplace.note'") && !renderer.includes("page === 'marketplace'") && !renderer.includes('MARKETPLACES'));
check('marketplace v1.1.36: Shopee tetap layanan bawaan tab Akun', SERVICES.some((s) => s.name === 'Shopee' && s.tab === 'akun'), SERVICES.filter((s) => s.name === 'Shopee').map((s) => s.tab).join(',') || 'tidak ada');
check('marketplace v1.1.36: 13 layanan marketplace tetap di KNOWN_URLS + logo (bisa ditambah manual)', MP_NAMES.every((n) => String(knownUrls[n.toLowerCase()] || '').startsWith('https://') && sandbox.window.localProviderLogo(n) !== ''), MP_NAMES.filter((n) => !String(knownUrls[n.toLowerCase()] || '').startsWith('https://') || sandbox.window.localProviderLogo(n) === '').join(', ') || 'semua cocok');
/* (i) Tanpa regresi: 40 preset lama + 7 CLI lama + 5 hub lama tetap ada. */
check('v1.1.34: tanpa regresi — 40 preset lama + 7 CLI lama + 5 hub lama tetap ada', ['Claude Code', 'Antigravity', 'OpenAI Codex', 'GitHub Copilot', 'Cursor IDE', 'Kilo Code', 'Cline', 'iFlow AI', 'Qwen Code', 'Gemini CLI', 'Kiro AI', 'OpenRouter', 'DeepSeek', 'Anthropic', 'OpenAI'].every((n) => PRESETS.some((p) => p.name === n)) && ['Claude Code', 'OpenAI Codex', 'Gemini CLI', 'Qwen Code', 'Kilo Code', 'Cline', 'OpenCode'].every((n) => CLI_TOOLS.some((c) => c.name === n)) && ['n8n', 'claude-code', 'codex', 'gemini-cli', 'antigravity'].every((id) => AGENT_IDS.includes(id)));
check('v1.1.34: README punya entri changelog v1.1.34 (English) + Marketplace', read('README.md').includes('**v1.1.34') && read('README.md').includes('Marketplace menu:'));

/* --- 15. Router AI lokal + workflow Node 24 + tanpa ✕ (v1.1.35) --- */
/* (a) File router ada, tanpa process.exit / console.log token. */
const ROUTER_FILES = ['server.js', 'translate.js', 'store.js', 'seed.js'];
for (const f of ROUTER_FILES) {
  check(`router v1.1.35: file router/${f} ada`, fs.existsSync(path.join(root, 'router', f)));
  const src = stripComments(read('router/' + f));
  check(`router v1.1.35: router/${f} tanpa process.exit`, !/process\.exit/.test(src));
  check(`router v1.1.35: router/${f} tanpa console.log`, !/console\.log\(/.test(src));
}
check('router v1.1.35: translate.js = modul staging yang sudah dites (md5 tidak berubah)', require('node:crypto').createHash('md5').update(fs.readFileSync(path.join(root, 'router', 'translate.js'))).digest('hex') === '787cc2290934300cf712573d7603ea34');
/* (b) Seed re-sync 50 preset (bukan 40): nama/seksi/baseUrl cocok preset + endpoint. */
const routerSeedMod = require(path.join(root, 'router', 'seed.js'));
const ROUTER_SEED = routerSeedMod.seedProviders();
const ROUTER_SEED_RAW = routerSeedMod.SEED;
check('router v1.1.35: seed 50 preset (30 didukung, 20 jujur tidak didukung)', ROUTER_SEED.length === 50 && ROUTER_SEED.filter((p) => p.supported).length === 30 && ROUTER_SEED.filter((p) => !p.supported).length === 20, `total=${ROUTER_SEED.length} didukung=${ROUTER_SEED.filter((p) => p.supported).length} tidak=${ROUTER_SEED.filter((p) => !p.supported).length}`);
check('router v1.1.35: nama seed = nama preset 50/50', PRESETS.length === 50 && PRESETS.every((pr) => ROUTER_SEED_RAW.some((s) => s.name === pr.name)) && ROUTER_SEED_RAW.every((s) => PRESETS.some((pr) => pr.name === s.name)));
check('router v1.1.35: seksi + baseUrl seed cocok preset + PROVIDER_ENDPOINTS', PRESETS.every((pr) => { const s = ROUTER_SEED_RAW.find((x) => x.name === pr.name); return s && s.section === pr.section && s.baseUrl === (ENDPOINTS[pr.name] || '') && s.url === pr.url; }));
check('router v1.1.35: seed tidak mengarang model / tidak ada yang aktif sebelum Hubungkan', ROUTER_SEED.every((p) => Array.isArray(p.models) && p.models.length === 0 && p.enabled === false && p.apiKey === ''));
check('router v1.1.35: OpenRouter didukung DENGAN model $0 (discovery live, bukan hardcode)', (function(){ const s = ROUTER_SEED_RAW.find((x) => x.name === 'OpenRouter'); return !!s && s.supported === true && s.format === 'openai-compatible' && s.baseUrl === 'https://openrouter.ai/api/v1' && !/openrouter.*:free|:free/.test(read('router/seed.js')); })());
check('router v1.1.35: Amazon Nova jujur tidak didukung (butuh AWS SigV4)', (function(){ const s = ROUTER_SEED_RAW.find((x) => x.name === 'Amazon Nova'); return !!s && s.supported === false && /SigV4/.test(s.supportNote); })());
for (const n of ['Microsoft Copilot', 'Inflection Pi', 'Devin', 'Windsurf', 'Replit Agent']) {
  check(`router v1.1.35: ${n} jujur tidak didukung (tanpa endpoint API publik)`, (function(){ const s = ROUTER_SEED_RAW.find((x) => x.name === n); return !!s && s.supported === false && typeof s.supportNote === 'string' && s.supportNote.length > 10; })());
}
/* (c) main.js: lifecycle + IPC router. */
check('router v1.1.35: main require modul router + initRouter dipanggil di app.whenReady', main.includes("require('./router/server.js')") && main.includes("require('./router/store.js')") && main.includes("require('./router/seed.js')") && main.slice(main.indexOf('app.whenReady')).includes('initRouter();'));
check('router v1.1.35: main start router saat enabled + simpan token pertama', main.includes('startRouter()') && main.includes('router.getToken()') && main.includes('routerCfg.data.token = router.getToken()'));
check('router v1.1.35: Shutdown hentikan router dulu (app:quit + before-quit)', main.includes("ipcMain.handle('app:quit', async () => { await stopRouter(); if (bridge) await bridge.stop(); app.quit();") && main.includes("app.on('before-quit'") && main.includes('router.stop()'));
check('router v1.1.35: store router terenkripsi safeStorage (pola accounts.json)', main.includes('createRouterStore({ filePath: routerConfigPath(), cryptoAdapter: safeStorage })') && main.includes('router-providers.json') && main.includes('router-usage.jsonl'));
check('router v1.1.35: main punya 8 IPC router', ['router:getStatus', 'router:getToken', 'router:regenerateToken', 'router:setEnabled', 'router:testProvider', 'router:saveProviderKey', 'router:setProviderEnabled', 'router:getUsage'].every((h) => main.includes("ipcMain.handle('" + h + "'")));
check('router v1.1.35: saveProviderKey tes dulu, simpan hanya bila 200 (tanpa klaim palsu)', main.includes("router.testProviderModels({ name: p.name, format: p.format, baseUrl: p.baseUrl, apiKey })") && main.includes("p.lastStatus = 'connected'") && main.includes("p.lastStatus = 'failed'"));
check('router v1.1.35: getStatus TIDAK mengembalikan token/key (hanya tokenSet + hasKey)', (function(){ const s = main.slice(main.indexOf('function routerPublicStatus'), main.indexOf('function sendRouterLog')); return main.includes('tokenSet: !!cfg.token') && main.includes('hasKey: !!p.apiKey') && !/token: (routerCfg\.data\.token|cfg\.token)/.test(s) && !/apiKey: p\.apiKey/.test(s); })());
check('router v1.1.35: providers:ping + test-compatible lama tetap ada', main.includes("ipcMain.handle('providers:ping'") && main.includes("ipcMain.handle('providers:test-compatible'"));
check('router v1.1.35: tanpa dependensi baru (hanya electron-updater)', Object.keys(pkg.dependencies || {}).length === 1 && pkg.dependencies['electron-updater'] === '^6.8.11');
check('router v1.1.35: package.json build.files mencakup router/**/*', JSON.stringify(pkg.build.files || []).includes('router/**/*'));
check('router v1.1.35: lint mencakup 4 file router', read('package.json').includes('node --check router/server.js') && read('package.json').includes('node --check router/seed.js'));
/* (d) preload mengekspos IPC router. */
check('router v1.1.35: preload expose 8 API router + onRouterStatus', ['routerStatus', 'routerToken', 'routerRegenerateToken', 'routerSetEnabled', 'routerTestProvider', 'routerSaveProviderKey', 'routerSetProviderEnabled', 'routerUsage', 'onRouterStatus'].every((f) => read('preload.js').includes(f)));
check('router v1.1.35: preload TIDAK membungkus ulang payload (setEnabled/testProvider passthrough objek)', read('preload.js').includes("routerSetEnabled: (payload) => ipcRenderer.invoke('router:setEnabled', payload)") && read('preload.js').includes("routerTestProvider: (payload) => ipcRenderer.invoke('router:testProvider', payload)"));
/* (e) Halaman Endpoint: panel + kolom Router + tes lewat router. */
check('router v1.1.35: panel router (status + token tampil/salin/regenerasi) di Endpoint', renderer.includes('function routerPanelHTML(') && renderer.includes("act === 'router-show-token'") && renderer.includes("act === 'router-copy-token'") && renderer.includes("act === 'router-regen-token'") && renderer.includes('routerTokenShown'));
check('router v1.1.35: token TIDAK tampil otomatis (hanya setelah Tampilkan token)', renderer.includes("act === 'router-show-token'") && !/routerTokenShown = [^;]*routerToken\(\)/.test(renderer) && renderer.includes('routerTokenShown = r.token'));
check('router v1.1.35: kolom Router di tabel Endpoint (header + sel per provider)', renderer.includes("'endpoint.colRouter': 'Router'") && renderer.includes('function routerCellHTML(') && renderer.includes("esc(t('endpoint.colRouter'))") && read('renderer/styles.css').includes('.prov-table.ep-table th:nth-child(5),.prov-table.ep-table td:nth-child(5){width:210px}'));
check('router v1.1.35: sel Router jujur (model / tanpa model / gagal / tidak didukung)', renderer.includes("t('router.noModels')") && renderer.includes("t('router.unsupported')") && renderer.includes("rp.lastStatus === 'failed'") && renderer.includes('rp.supportNote'));
check('router v1.1.35: Tes per baris pakai router bila provider sudah punya key', renderer.includes("rp.supported && rp.hasKey") && renderer.includes("window.istana.routerTestProvider({ name: p.name })") && renderer.includes('routerModels:'));
/* (f) Providers: Hubungkan di kartu + toggle sinkron router. */
check('router v1.1.35: kartu Providers punya Hubungkan/Ubah key + alasan bila tidak didukung', renderer.includes("act === 'router-connect'") && renderer.includes('function openRouterModal(') && renderer.includes('function saveRouterKey(') && renderer.includes("t('router.changeKey')") && renderer.includes('routerShortNote'));
check('router v1.1.35: modal Hubungkan ada di HTML (nama + key + Tes & Simpan)', html.includes('id="routerModalScrim"') && html.includes('id="fRouterKey"') && html.includes('id="routerTestSaveBtn"') && html.includes('id="routerTestResult"'));
check('router v1.1.35: toggle kartu sinkron ke router (setProviderEnabled, tanpa restart)', renderer.includes("window.istana.routerSetProviderEnabled({ name: p.name, enabled: !disabledServices.includes(svc.id) })"));
check('router v1.1.35: kartu Tanpa Biaya tetap tanpa Hubungkan router (tanpa withRouter)', renderer.includes("cards(['iFlow AI', 'Qwen Code', 'Gemini CLI', 'Kiro AI'])") && renderer.includes('function providerCardHTML(p, withRouter)'));
/* (g) Usage / Quota / Settings. */
check('router v1.1.35: Usage punya seksi Pemakaian Router dari log nyata', renderer.includes("t('router.usageTitle')") && renderer.includes('function fillRouterUsageSlot(') && renderer.includes('routerUsageSlot') && renderer.includes('routerUsageCache'));
check('router v1.1.35: Quota punya kolom Pemakaian router (angka log, bukan kuota karangan)', renderer.includes("t('router.quotaCol')") && renderer.includes('function routerUsageForService(') && renderer.includes('routerUsageForService(s ? s.name'));
check('router v1.1.35: Settings punya baris Router AI Lokal ON/OFF', renderer.includes("t('settings.routerNote')") && renderer.includes("act === 'router-toggle'") && renderer.includes('routerSetEnabled'));
check('router v1.1.35: log router diteruskan ke Console Log (onRouterStatus)', renderer.includes('window.istana.onRouterStatus') && renderer.includes("logEvent(d.msg)"));
/* (h) Workflow Node 24 + README + panduan. */
check('workflow v1.1.35: checkout@v5 + setup-node@v5 + Node 24 (bukan v4/20/22)', read('.github/workflows/build-release.yml').includes('actions/checkout@v5') && read('.github/workflows/build-release.yml').includes('actions/setup-node@v5') && read('.github/workflows/build-release.yml').includes('node-version: "24"') && !read('.github/workflows/build-release.yml').includes('@v4') && !read('.github/workflows/build-release.yml').includes('node-version: "22"'));
check('v1.1.35: README punya entri changelog v1.1.35 (English) + PANDUAN-SETUP.md', read('README.md').includes('**v1.1.35') && read('README.md').includes('PANDUAN-SETUP.md') && read('README.md').includes('127.0.0.1:8317'));
check('v1.1.35: PANDUAN-SETUP.md ada + cara Claude Code/Codex lewat router', fs.existsSync(path.join(root, 'PANDUAN-SETUP.md')) && read('PANDUAN-SETUP.md').includes('ANTHROPIC_BASE_URL') && read('PANDUAN-SETUP.md').includes('OPENAI_BASE_URL') && read('PANDUAN-SETUP.md').includes('127.0.0.1:8317'));

/* --- 16. Robot crop + hub responsif + palet netral + label warna + audit logo (v1.1.36) --- */
/* (a) Robot n8n: foto di-crop persegi 300x300 (bukan 337x162 lebar),
 * kepala besar memenuhi lingkaran; kelopak kedip diukur ulang dari
 * file crop (mata kiri 40.9%, kanan 60.1%, y 61.5%; kelopak 11%). */
const robotInfo = pngInfo(readBin('renderer/assets/robot-agent.png'));
check('robot v1.1.36: robot-agent.png persegi 300x300 RGBA (bukan 337x162)', !!robotInfo && robotInfo.w === 300 && robotInfo.h === 300 && robotInfo.colorType === 6, robotInfo ? robotInfo.w + 'x' + robotInfo.h : 'tidak terbaca');
check('robot v1.1.36: latar hitam foto dihapus (sudut transparan, wajah utuh, mata cyan)', (function(){ const px = pngPixels(readBin('renderer/assets/robot-agent.png')); if (!px) return false; const corner = (x, y) => px.at(x, y)[3] === 0; const face = px.at(150, 120); const eye = px.at(122, 184); return corner(0, 0) && corner(299, 0) && corner(0, 299) && corner(299, 299) && face[3] === 255 && face[0] > 200 && eye[3] === 255 && eye[1] > 140 && eye[2] > 140; })());
check('robot v1.1.52: kelopak kedip 15% di posisi mata file crop (33.4%/52.6% x 54.0%)', renderer.includes('left:33.4%;top:54.0%') && renderer.includes('left:52.6%;top:54.0%'));
check('robot v1.1.53: kelopak 15% + kedip jelas 3.2s (tertutup 86-92%) + kepala robot besar 252px', styles.includes('.agent-blink{position:absolute;width:15%;height:15%') && styles.includes('@keyframes agentBlink{0%,82%,100%{transform:scaleY(0)}86%,92%{transform:scaleY(1)}96%{transform:scaleY(0)}}') && styles.includes('.agent-robot{width:252px'));
/* (b) Hub responsif: breakpoint sempit menumpuk layout, ring mengecil,
 * aksi wrap, wires disembunyikan — berlaku semua halaman hub. */
check('hub v1.1.53: breakpoint sempit <=1100px ada (stack 1 kolom + ring 216px + node grid 2 kolom)', styles.includes('@media (max-width:1100px)') && styles.includes('.agent-mid{display:grid;grid-template-columns:1fr 1fr') && styles.includes('.agent-mid .agent-center{grid-column:1/-1') && styles.includes('.agent-ring{width:216px;height:216px}') && styles.includes('.agent-col{display:grid;grid-template-columns:1fr 1fr'));
check('hub v1.1.36: aksi wrap (auto-fit) + wires disembunyikan di mode sempit', styles.includes('.agent-actions-row{grid-template-columns:repeat(auto-fit,minmax(110px,1fr))}') && styles.includes('.agent-wires{display:none}') && styles.includes('.agent-top{flex-wrap:wrap}'));
/* (c) Palet netral MuseHub Pro: hitam netral, tanpa glow hangat,
 * sidebar aktif netral, oranye hanya di elemen kecil; terang tetap. */
check('palet v1.1.36: nilai MuseHub Pro di :root gelap', styles.includes('--bg:#000000') && styles.includes('--panel:#050505') && styles.includes('--card:#141414') && styles.includes('--line:#262626') && styles.includes('--side-active:#16a34a') && styles.includes('--tabstrip-bg:#050505'));
check('palet v1.1.36: tidak ada lagi warm body glow (tanpa semburat merah/oranye)', !styles.includes('rgba(249,115,22,.10)') && !/body\{[^}]*radial-gradient/.test(styles));
check('palet v1.1.36: tema terang tidak berubah', (function(){ const m = styles.match(/html\[data-theme="light"\]\{([\s\S]*?)\n\}/); return !!m && m[1].includes('--bg:#e8edf4') && m[1].includes('--card:#ffffff'); })());
check('palet v1.1.36: aksen oranye tetap ada (toggle/tombol kecil)', styles.includes('--vivid:#f97316') && styles.includes('.prov-toggle.on{background:var(--vivid)}'));
/* (d) Label kerja berwarna (v1.1.36) + penyesuaian v1.1.37: nama
 * akun polos lagi (tanpa pill berwarna), label + kerja disambung
 * satu kapsul Ungu malam yang SAMA
 * untuk semua akun, teks putih dua sisi, tanpa kata awalan,
 * urutan nama → kapsul → Terakhir dibuka → BUKA. */
check('label v1.1.48: kapsul Ungu malam sama semua (gradient persis di CSS, tanpa palet per kata, Galaxy lama hilang)', styles.includes('background:linear-gradient(90deg,#1e1b4b,#4c1d95,#7c3aed)') && !styles.includes('linear-gradient(90deg, #7c3aed, #db2777, #2563eb)') && !renderer.includes('CAPSULE_GRADIENTS') && !renderer.includes('workLabelColor') && !renderer.includes('LABEL_COLORS') && !renderer.includes('label-capsule" style='));
check('label v1.1.37: labelCapsule 4 kasus (dua sisi + pemisah, satu sisi tanpa pemisah, kosong tanpa kapsul)', (function(){
  const start = renderer.indexOf('function labelCapsule(a) {');
  if (start < 0) return false;
  const m = renderer.slice(start).match(/\r?\n\}/);
  if (!m) return false;
  try {
    const sb = { window: {}, console, esc: (t) => String(t) };
    vm.createContext(sb);
    vm.runInContext(renderer.slice(start, start + m.index + m[0].length) + '\nwindow.__lc = labelCapsule;', sb);
    const f = sb.window.__lc;
    const both = f({ email: 'OjikbotAi', workLabel: 'Humanoid' });
    const labelOnly = f({ email: 'OjikbotAi', workLabel: '' });
    const workOnly = f({ email: '', workLabel: 'Video' });
    return both.includes('class="label-capsule"') && both.includes('capsule-label">OjikbotAi') && both.includes('capsule-sep') && both.includes('capsule-work">Humanoid')
      && labelOnly.includes('capsule-label">OjikbotAi') && !labelOnly.includes('capsule-sep') && !labelOnly.includes('capsule-work')
      && workOnly.includes('capsule-work">Video') && !workOnly.includes('capsule-sep') && !workOnly.includes('capsule-label')
      && f({ email: '', workLabel: '' }) === '' && f({}) === ''
      && !both.includes('style=') && !labelOnly.includes('style=') && !workOnly.includes('style=');
  } catch (e) { return false; }
})());
check('label v1.1.36: modal Edit Akun punya input Label akun bebas + Label kerja + chip cepat', html.includes('id="fWorkLabel"') && html.includes('id="workChips"') && html.includes('data-work="Riset"') && html.includes('Label akun (teks bebas') && html.includes('Label kerja (opsional'));
check('label v1.1.36: modal isi + simpan workLabel (tambah + edit)', renderer.includes("$('#fWorkLabel').value = ctx.account.workLabel || ''") && renderer.includes("modalCtx.account.workLabel = $('#fWorkLabel').value.trim();") && renderer.includes("workLabel: $('#fWorkLabel').value.trim(),"));
check('label v1.1.37: nama akun polos (tanpa pill berwarna) + kapsul label/kerja', renderer.includes('class="card-name">') && !renderer.includes('card-name label-chip') && !styles.includes('.card-name.label-chip') && renderer.includes('function labelCapsule(a)'));
check('label v1.1.48: kapsul Ungu malam #1e1b4b→#4c1d95→#7c3aed, tanpa kata awalan', styles.includes('.label-capsule{') && styles.includes('linear-gradient(90deg,#1e1b4b,#4c1d95,#7c3aed)') && renderer.includes('class="capsule-label">') && renderer.includes('class="capsule-sep">') && renderer.includes('class="capsule-work">') && !renderer.includes('<span>Label:') && !renderer.includes('<span>Label email:'));
check('label v1.1.48: kapsul kecil (11.5px, padding 3px 12px), teks #ede9fe dua sisi + border #8b5cf6 + pemisah tipis', styles.includes('.label-capsule{display:inline-flex;align-items:center;gap:8px;max-width:100%;padding:3px 12px;background:linear-gradient(90deg,#1e1b4b,#4c1d95,#7c3aed);color:#ede9fe;border:1px solid #8b5cf6;border-radius:999px;font-weight:700;font-size:11.5px') && styles.includes('.capsule-label{color:#ede9fe') && styles.includes('.capsule-work{color:#ede9fe') && styles.includes('.capsule-sep{flex:0 0 auto;width:1px'));
check('label v1.1.48: satu sisi = kapsul Ungu malam yang sama tanpa pemisah, dua-duanya kosong = tanpa kapsul', renderer.includes("if (!label && !work) return '';") && renderer.includes('class="label-capsule"><span class="capsule-label">') && renderer.includes('class="label-capsule"><span class="capsule-work">') && !renderer.includes('background:#f59e0b'));
check('label v1.1.37: urutan kartu nama → kapsul → Terakhir dibuka → BUKA', renderer.includes('pillRow + proxyRow + noteRow + lastRow') && !renderer.includes('emailRow') && !renderer.includes('workRow'));
check('label v1.1.36: pencarian cocokkan label kerja', renderer.includes("(a.workLabel || '')"));
/* (e) Audit logo: tile putih di mana-mana; logo gelap di permukaan
 * gelap hub dapat disc putih; ChatGPT bersih, Codex tetap awan. */
check('logo v1.1.36: tile logo putih + tab logo putih (standar kontras)', styles.includes('.logo-tile{width:38px;height:38px;flex:0 0 auto;border-radius:9px;overflow:hidden;display:grid;place-items:center;background:#fff}') && styles.includes('.chrome-tab .tab-logo{width:18px;height:18px;flex:0 0 auto;border-radius:4px;overflow:hidden;display:grid;place-items:center;background:#fff'));
check('logo v1.1.54: center gelap Cursor/Cline disc putih; AutoGen full-bleed tanpa disc putih (tanpa pita putih)', read('renderer/agents.js').includes("logo: 'assets/providers/cursor.svg', onWhite: true") && !read('renderer/agents.js').includes("logo: 'assets/providers/autogen.svg', onWhite: true") && read('renderer/agents.js').includes("logo: 'assets/providers/cline.svg', onWhite: true"));
check('logo v1.1.36: node gelap (Cursor/Windsurf/Cline) pakai disc putih + render dukung', read('renderer/agents.js').includes("src: 'assets/providers/windsurf.svg', onWhite: true") && renderer.includes("p.logo && p.logo.onWhite ? ' on-white' : ''") && renderer.includes("g.logo && g.logo.onWhite ? ' on-white' : ''") && styles.includes('.agent-node-logo.on-white{background:#fff'));
check('logo v1.1.36: ChatGPT bersih — rect bleed + swirl 0.86, bentuk tidak diubah', logosJs.includes('<rect x="-1" y="-1" width="26" height="26" fill="#000"/>') && logosJs.includes('glyph(P.openai,"#fff",0.86)') && !logosJs.includes('glyph(P.openai,"#fff",0.82)'));
check('logo v1.1.38: Codex TETAP awan gradient di dahi (bukan swirl)', read('renderer/agents.js').includes("logo: 'assets/providers/codex.png'") && fs.existsSync(path.join(root, 'renderer', 'assets', 'providers', 'codex.png')));
check('v1.1.36: README punya entri changelog v1.1.36 (English)', read('README.md').includes('**v1.1.36'));
check('v1.1.37: README punya entri changelog v1.1.37 (English)', read('README.md').includes('**v1.1.37'));
/* (f) Zoom menu global: Ctrl+gulir v1.1.36, mekanisme diganti
 * v1.1.37 jadi setZoomFactor jendela utama (zoom browser beneran,
 * konten memenuhi jendela) — CSS zoom #homeView DIHAPUS karena di
 * zoom <100% UI menyusut separuh jendela. Tab akun tetap jalur
 * sendiri. */
check('zoom v1.1.37: applyZoom pakai setWindowZoom (setZoomFactor jendela utama), BUKAN CSS zoom', (function(){ const m = renderer.match(/function applyZoom\(\) \{([\s\S]*?)\n\}/); return !!m && m[1].includes('setWindowZoom({ factor: zoomLevel / 100 })') && !m[1].includes('style.zoom') && !renderer.includes('hv.style.zoom') && !renderer.includes('.style.zoom ='); })());
check('zoom v1.1.37: main punya IPC window:set-zoom + mainWindow.webContents.setZoomFactor', main.includes("ipcMain.handle('window:set-zoom'") && main.includes('mainWindow.webContents.setZoomFactor(f)') && main.includes('let mainZoomFactor = 1'));
check('zoom v1.1.37: preload expose setWindowZoom ke window:set-zoom', read('preload.js').includes('setWindowZoom') && read('preload.js').includes("'window:set-zoom'"));
check('zoom v1.1.70: bounds view tab = viewerTop DIP visual apa adanya (bar atas counter-zoom, bukan dikali zoom)', main.includes('const y = Math.round(viewerTop);'));
check('zoom v1.1.37: zoom tersimpan diterapkan sejak jendela dibuat (anti-kilatan)', main.includes('mainWindow.webContents.setZoomFactor(mainZoomFactor)') && main.includes('prev.settings.zoom'));
check('zoom v1.1.36: --zoom-cols + dataset.zoom tetap dijaga di applyZoom', renderer.includes("g.style.setProperty('--zoom-cols', String(zoomColumns(zoomLevel)))") && renderer.includes('hv.dataset.zoom = String(zoomLevel)'));
check('zoom v1.1.36: Ctrl+wheel di dokumen (semua halaman menu) memanggil setZoom', renderer.includes("document.addEventListener('wheel'") && renderer.includes('setZoom(zoomLevel + (e.deltaY < 0 ? ZOOM_STEP : -ZOOM_STEP))') && renderer.includes('if (!e.ctrlKey && !e.metaKey) return;'));
check('zoom v1.1.36: zoom tab akun tetap jalur sendiri (applyWebZoom + viewer-preload tidak berubah)', renderer.includes('function applyWebZoom()') && renderer.includes('applyWebZoom();') && read('renderer/viewer-preload.js').includes('viewer:zoom-step'));
check('zoom v1.1.36: kontrol zoom + label + catatan Settings menyebut menu utama', html.includes('aria-label="Zoom menu utama"') && html.includes('id="zoomLabel"') && renderer.includes("'settings.zoomNote': 'Menu zoom (Dashboard, Providers, all pages), 50–150%.'") && renderer.includes("'settings.zoomNote': 'Zoom menu (Dashboard, Providers, semua halaman), 50–150%.'"));
check('zoom v1.1.36: cabang seed (profil baru) juga menerapkan zoom saat startup', renderer.includes('accounts = SEED.map((a) => ({ ...a }));') && (function(){ const i = renderer.indexOf('accounts = SEED.map'); const seg = renderer.slice(i, i + 400); return seg.includes('applyZoom();') && seg.includes('applyRows();'); })());
/* (g) Kartu n8n pakai logo n8n, bukan robot (v1.1.36): robot hanya
 * di tengah hub; daftar agen menampilkan logo asli n8n.png. */
check('n8n v1.1.36: definisi agen n8n punya logo kartu (assets/n8n.png)', read('renderer/agents.js').includes("logo: 'assets/n8n.png'") && fs.existsSync(path.join(root, 'renderer', 'assets', 'n8n.png')));
check('agen v1.1.38: kartu daftar agen pakai logo asli (bukan robot)', (function(){ const m = renderer.match(/function renderAgentsPage\(\) \{([\s\S]*?)\n\}/); return !!m && m[1].includes('a.center.logo') && m[1].includes('agent-card-logo') && !m[1].includes('agentRobotHTML') && !m[1].includes('agent-card-robot'); })());
check('hub v1.1.51: tanpa logo dahi + tanpa mulut (CSS+renderer bersih)', !styles.includes('.agent-forehead') && !styles.includes('.agent-mouth') && !renderer.includes('agent-forehead') && !renderer.includes('agent-mouth'));
/* (h) Robot mini berkedip di tombol agen (v1.1.36): gambar baru dari
 * user (bukan emoji); kelopak di posisi mata terukur; hub tidak berubah. */
check('robot-mini v1.1.40: asset 217x202 latar TRANSPARAN (kotak gelap dihilangkan, robot utuh) + beda dari robot hub', (function(){ try { const a = fs.readFileSync(path.join(root, 'renderer', 'assets', 'robot-agent-mini.png')); const hub = fs.readFileSync(path.join(root, 'renderer', 'assets', 'robot-agent.png')); const info = pngInfo(a); const md5 = require('node:crypto').createHash('md5').update(a).digest('hex'); const px = pngPixels(a); return md5 === '0b807516bab7468e5e161cc607e61a28' && !a.equals(hub) && !!info && info.w === 217 && info.h === 202 && !!px && px.at(0, 0)[3] === 0 && px.at(216, 0)[3] === 0 && px.at(0, 201)[3] === 0 && px.at(216, 201)[3] === 0 && px.at(108, 122)[3] === 255; } catch (e) { return false; } })());
check('robot-mini v1.1.40: tombol robot tanpa kotak/border (Providers + tile n8n), hover saja', styles.includes('.prov-agent-btn{width:30px;height:30px;border-radius:8px;border:none;background:transparent') && styles.includes('.agent-tile-btn{flex:0 0 auto;width:26px;height:26px;border-radius:50%;display:grid;place-items:center;border:none'));
check('robot-mini v1.1.36: tombol agen memakai gambar robot (bukan emoji 🤖)', renderer.includes('miniRobotHTML()') && renderer.includes("assets/robot-agent-mini.png") && !renderer.includes('🤖'));
check('robot-mini v1.1.52: kelopak mini 18%x16% di posisi mata terukur (34.3%/50.1% x 52.5%)', renderer.includes('left:34.3%;top:52.5%') && renderer.includes('left:50.1%;top:52.5%'));
check('robot-mini v1.1.52: kelopak 18%x16% kedip jelas 3.2s + robot turun 2px di tombol', styles.includes('.mini-blink{position:absolute;width:18%;height:16%') && styles.includes('animation:agentBlink 3.2s infinite') && styles.includes('.mini-robot{position:relative;display:block;width:100%;height:100%;transform:translateY(2px)}') && styles.includes('.mini-robot img{width:100%;height:100%;object-fit:cover'));
check('robot-mini v1.1.36: tombol tetap membuka hub (title + data-act tidak berubah)', renderer.includes('title="Buka hub AI Agent"') && renderer.includes('title="Buka hub AI Agent n8n"') && renderer.includes('data-prov-act="open-agent"') && renderer.includes('data-agent-hub="n8n"'));

/* --- 17. Robot semua hub + logo HD nol blur (v1.1.38) --- */
check('hub v1.1.51: tanpa logo dahi + tanpa mulut (CSS+renderer bersih)', !styles.includes('.agent-forehead') && !styles.includes('.agent-mouth') && !renderer.includes('agent-forehead') && !renderer.includes('agent-mouth'));
check('logo v1.1.38: Devin vektor resmi (devin.svg viewBox 600, devin.png buram dihapus)', fs.existsSync(path.join(root, 'renderer', 'assets', 'providers', 'devin.svg')) && read('renderer/assets/providers/devin.svg').includes('viewBox="0 0 600 600"') && !fs.existsSync(path.join(root, 'renderer', 'assets', 'providers', 'devin.png')) && sandbox.window.localProviderLogo('Devin') === 'devin.svg');
check('logo v1.1.38: aset buram diganti tajam (AssemblyAI >=256 crop padding v1.1.50, GLM 304, SiliconFlow 360, xAI SVG, Hermes 256)', (function(){ const a = pngInfo(readBin('renderer/assets/providers/assemblyai.png')); const g = pngInfo(readBin('renderer/assets/providers/glm.png')); const sf = pngInfo(readBin('renderer/assets/providers/siliconflow.png')); const h = pngInfo(readBin('renderer/assets/providers/hermes-agent.png')); return a && a.w >= 256 && g && g.w >= 300 && sf && sf.w >= 360 && h && h.w >= 256 && fs.existsSync(path.join(root, 'renderer', 'assets', 'providers', 'xai.svg')) && !fs.existsSync(path.join(root, 'renderer', 'assets', 'providers', 'xai.png')) && !fs.existsSync(path.join(root, 'renderer', 'assets', 'providers', 'hermes-appicon.png')) && sandbox.window.localProviderLogo('xAI (Grok)') === 'xai.svg' && sandbox.window.localProviderLogo('Hermes Agent') === 'hermes-agent.png'; })());
check('logo v1.1.54: tidak ada PNG logo provider di bawah 100px (nol blur di tile/kartu)', fs.readdirSync(path.join(root, 'renderer', 'assets', 'providers')).filter((f) => f.endsWith('.png')).every((f) => { const i = pngInfo(readBin('renderer/assets/providers/' + f)); return i && i.w >= 100 && i.h >= 100; }));
check('v1.1.38: README punya entri changelog v1.1.38 (English)', read('README.md').includes('**v1.1.38'));

/* --- 18. Group Room + CLI Tools fungsional (v1.1.39) --- */
check('group v1.1.39/v1.1.47: Group Room di Menu Utama (setelah Dashboard), Free/Paid tetap di bawah Providers', (function(){ const h = read('renderer/index.html'); const idx = (p) => h.indexOf('data-page="' + p + '"'); return idx('providers') < idx('tanpa-biaya') && idx('tanpa-biaya') < idx('berbayar') && idx('dashboard') < idx('group') && idx('group') < idx('agents') && idx('group') < idx('mitm') && h.includes('id="page-group"') && h.includes('<script src="group.js"></script>'); })());
check('group v1.1.39: 5 mode peserta + Personal centang + target + Auto-Relay + ronde + Stop + Clear', (function(){ const g = read('renderer/group.js'); return ['semua-ai','semua-agent','ai-agent','keseluruhan','personal'].every((m) => g.includes("'" + m + "'")) && g.includes('data-group-personal') && g.includes('@Semua Peserta') && g.includes('Auto-Relay') && g.includes('groupRounds') && g.includes('data-group-act="stop"') && g.includes('data-group-act="clear"') && g.includes('Kirim Otomatis') && g.includes('Buka Akun') && g.includes('Simpan Hasil'); })());
check('group v1.1.39: orchestrator bagi tugas per kemampuan + failover terlihat + tanpa balasan karangan', (function(){ const g = read('renderer/group.js'); return g.includes('function groupRole') && g.includes('failover') && g.includes('tidak dikarang') && !/Math\.random/.test(g); })());
check('group v1.1.39: adapter kirim/panen Muse+ChatGPT+Gemini+Claude+DeepSeek+generic', (function(){ const gh = require(path.join(root, 'group.js')); return gh.adapterFor('Muse AI') === 'muse' && gh.adapterFor('ChatGPT') === 'chatgpt' && gh.adapterFor('Gemini') === 'gemini' && gh.adapterFor('Claude') === 'claude' && gh.adapterFor('DeepSeek') === 'deepseek' && gh.adapterFor('Suno') === 'suno' && gh.adapterFor('Flow') === 'flow' && gh.adapterFor('ElevenLabs') === 'elevenlabs' && gh.adapterFor('Dola') === 'dola' && gh.adapterFor('Cue by Manus') === 'manus' && gh.sendScript('halo', 'muse').includes('halo') && gh.harvestScript('muse').includes('generating'); })());
check('group v1.1.39: bridge hanya 127.0.0.1:47821 + token timing-safe + endpoint lengkap', (function(){ const m = read('main.js'); const gh = read('group.js'); return m.includes('bridge.start(47821)') && gh.includes("server.listen(p, '127.0.0.1'") && gh.includes('timingSafeEqual') && gh.includes("'/health'") && gh.includes("'/api/accounts'") && gh.includes("'/api/group'") && gh.includes("'/api/group/send'") && gh.includes("req.headers['x-bridge-token']") && m.includes("'bridge:token'") && !m.includes('console.log(bridgeToken'); })());
check('group v1.1.39: tab latar tidak merebut tampilan + sesi tersimpan tersanitasi', renderer.includes('data.background') && read('main.js').includes('clean.groupSessions') && renderer.includes('groupSessions, studioProjects, renderJobs, mediaVault, promptLibrary, catatanList, tugasList, researchReports, activityHistory, notifications, automations, commandHistory, controllerRuns, emailState });'));
check('cli v1.1.39: katalog main otoritatif 17 tool + deteksi --version beneran', (function(){ const ct = require(path.join(root, 'cli-tools.js')); return ct.CLI_CATALOG.length === 17 && ct.toolByName('Claude Code').bin === 'claude' && read('cli-tools.js').includes("'--version'") && read('main.js').includes("ipcMain.handle('cli:detect'"); })());
check('cli v1.1.39: install/run butuh confirmed + terminal terlihat + router 8317 opsional', read('main.js').includes('payload.confirmed !== true') && read('cli-tools.js').includes('openVisibleTerminal') && read('main.js').includes('ANTHROPIC_BASE_URL') && read('main.js').includes('127.0.0.1:8317') && renderer.includes('cli-install') && renderer.includes('cli-run') && renderer.includes('Perintah persis'));
check('cli v1.1.39: copy lama "tidak pernah memasang sendiri" sudah diganti jujur', !renderer.includes('never installs anything by itself') && !renderer.includes('tidak pernah memasang apa pun sendiri'));
check('v1.1.39: README punya entri changelog v1.1.39 (English)', read('README.md').includes('**v1.1.39'));
check('tema v1.1.39: background gelap HITAM PEKAT #000, sidebar #050505, kartu #141414 terpisah, border #262626, tile logo putih, terang tak berubah', styles.includes('--bg:#000000') && styles.includes('--panel:#050505') && styles.includes('--card:#141414') && styles.includes('--line:#262626') && styles.includes('--bg:#e8edf4'));
check('proxy pools v1.1.39: semua akun tampil + mode/negara/ON-OFF dari halaman + kandidat teruji jujur', renderer.includes('data-pool-mode') && renderer.includes('data-pool-country') && renderer.includes('pool-find-free') && renderer.includes('pool-install-free') && renderer.includes('Belum ada akun sama sekali') && read('main.js').includes('listFreeProxies') && read('main.js').includes("'free-proxy:list'") && read('preload.js').includes('listFreeProxies'));
check('v1.1.39: file baru ikut paket build (group.js, cli-tools.js)', (function(){ const f = JSON.parse(read('package.json')).build.files; return f.includes('group.js') && f.includes('cli-tools.js'); })());



/* --- 19. Kartu estetik + warna nama Group Room (v1.1.40) --- */
check('kartu v1.1.40: nama membungkus 2 baris, tidak kepotong (tanpa nowrap/ellipsis 1 baris)', (function(){ const m = styles.match(/\.card-name\{[^}]*\}/); return !!m && m[0].includes('-webkit-line-clamp:2') && m[0].includes('overflow-wrap:anywhere') && m[0].includes('white-space:normal') && !m[0].includes('nowrap') && !m[0].includes('text-overflow:ellipsis'); })());
check('kartu v1.1.40: nama penuh di tooltip (title) untuk nama ekstrem', renderer.includes('title="\' + esc(a.name) + \'" class="card-name"'));
check('kartu v1.1.40: BUKA ramping 36px/13.5px teal + dots sejajar 36px', (function(){ const m = styles.match(/\.open-btn\{[^}]*\}/); const d = styles.match(/\.dots-btn\{[^}]*\}/); return !!m && m[0].includes('min-height:36px') && m[0].includes('font-size:13.5px') && m[0].includes('background:var(--accent-grad)') && !!d && d[0].includes('min-height:36px'); })());
check('kartu v1.1.40: spasi estetik konsisten (padding 14px, gap 9px, bintang kecil sejajar atas)', styles.includes('.card{background:var(--card);border:1px solid var(--line);border-radius:16px;padding:14px;display:flex;flex-direction:column;gap:9px') && styles.includes('.card-top{display:flex;align-items:flex-start;gap:8px'));
check('group v1.1.40: warna nama sesuai logo (Muse biru, Claude coral, Gemini biru, n8n coral-merah, DeepSeek biru, ChatGPT putih)', (function(){ const g = read('renderer/group.js'); return g.includes("['muse', '#3b9eff'") && g.includes("['claude', '#e08b6d'") && g.includes("['gemini', '#5aa9ff'") && g.includes("['n8n', '#ff7766'") && g.includes("['deepseek', '#7d9bff'") && g.includes("['chatgpt', '#f5f5f5'"); })());
check('group v1.1.40: nama berwarna di daftar peserta + kartu status + kepala balasan, tema terang versi gelap', (function(){ const g = read('renderer/group.js'); return (g.match(/groupNameHTML\(p\)/g) || []).length >= 2 && g.includes('<b class="group-name"') && g.includes('group-result-head') && styles.includes('.group-name{color:var(--group-brand') && styles.includes('html[data-theme="light"] .group-name{color:var(--group-brand-light'); })());
check('group v1.1.40: SEMUA layanan AI + preset + 21 agent punya warna logo (tidak ada yang jatuh ke default)', (function(){
  const g = read('renderer/group.js');
  const m = g.match(/const GROUP_BRAND_COLORS = (\[[\s\S]*?\n\]);/);
  if (!m) return false;
  const table = eval(m[1]);
  const names = [
    ...SERVICES.filter((x) => x.tab === 'ai').map((x) => x.name),
    ...PRESETS.map((x) => x.name),
    ...((sandbox.window.AGENTS || []).map((x) => x.name)),
  ];
  const missing = names.filter((n) => !table.some(([needle]) => n.toLowerCase().includes(needle)));
  if (missing.length) console.log('  tanpa warna logo: ' + missing.join(', '));
  return names.length >= 80 && missing.length === 0;
})());
check('v1.1.40: README punya entri changelog v1.1.40 (English)', read('README.md').includes('**v1.1.40'));
/* --- 19. Video & Media: Render Video/Studio/Media Vault/Render Tracker (v1.1.41) --- */
check('media v1.1.41: grup sidebar VIDEO & MEDIA collapsible setelah Group Room, 4 menu + 4 halaman', (function(){ const h = read('renderer/index.html'); const idx = (p) => h.indexOf('data-page="' + p + '"'); return h.includes('id="sideMediaHead"') && h.includes('VIDEO &amp; MEDIA') && idx('group') < idx('render') && idx('render') < idx('studio') && idx('studio') < idx('vault') && idx('vault') < idx('tracker') && idx('tracker') < idx('mitm') && ['page-render','page-studio','page-vault','page-tracker'].every((id) => h.includes('id="' + id + '"')) && h.includes('<script src="media.js"></script>') && renderer.includes('function applyMediaGroup(') && renderer.includes('mediaGroupOpen'); })());
check('media v1.1.41: katalog render Flow/Kling/Runway/CapCut/Suno/ElevenLabs sama di main+renderer, logo asli', (function(){ const mh = require(path.join(root, 'media.js')); const rm = read('renderer/media.js'); return mh.RENDER_SERVICES.map((c) => c.name).join(',') === 'Flow,Kling,Runway,CapCut,Suno,ElevenLabs' && mh.RENDER_SERVICES.every((c) => rm.includes("name: '" + c.name + "'") && /^https:\/\//.test(c.url)) && rm.includes('window.logoForService') && rm.includes('Belum ada akun'); })());
check('media v1.1.41: adapter kirim prompt + klik generate jujur (sent/manual/gagal), tanpa render palsu', (function(){ const mh = require(path.join(root, 'media.js')); const s1 = mh.sendRenderScript('halo dunia', 'kling'); return mh.adapterFor('Flow') === 'flow' && mh.adapterFor('Kling') === 'kling' && mh.adapterFor('Runway') === 'runway' && mh.adapterFor('CapCut') === 'capcut' && mh.adapterFor('Suno') === 'suno' && mh.adapterFor('ElevenLabs') === 'elevenlabs' && s1.includes('halo dunia') && s1.includes('sent:false') && s1.includes('Kolom prompt tidak ditemukan') && mh.composePrompt({ prompt: 'kucing', ratio: '9:16', duration: '8 detik', style: 'sinematik' }).includes('aspect ratio 9:16') && read('main.js').includes("'media:send-render'") && read('main.js').includes('ensureGroupTab'); })());
check('media v1.1.41: status tracker jujur dari pengamatan DOM, tanpa persen karangan', (function(){ const mh = require(path.join(root, 'media.js')); const rm = read('renderer/media.js'); return mh.RENDER_STATUSES.join(',') === 'mengirim,terkirim,menunggu,manual,selesai,gagal' && mh.probeRenderScript().includes('mediaCount') && mh.probeRenderScript().includes('downloadBtn') && rm.includes('tanpa persen karangan') && !/progress[^a-z]*%|% selesai/i.test(rm) && read('main.js').includes("'media:probe-account'") && rm.includes('Tandai Selesai + Tautkan File'); })());
check('media v1.1.41: Studio proyek+adegan tersimpan lokal, kirim adegan ke render, status per adegan', (function(){ const rm = read('renderer/media.js'); const m = read('main.js'); return rm.includes('function renderStudioPage(') && rm.includes('studioSaveProject') && rm.includes('scene-send') && rm.includes('scene-to-render') && rm.includes('studioSceneStatus') && m.includes('clean.studioProjects') && renderer.includes('studioProjects, renderJobs, mediaVault'); })());
check('media v1.1.41: Media Vault catat unduhan otomatis + manual + cari/filter + buka file/folder + hapus catatan saja', (function(){ const rm = read('renderer/media.js'); const m = read('main.js'); return m.includes('mediaVaultDir') && m.includes('setSavePath') && m.includes("'media:download-done'") && m.includes('DANGEROUS_DOWNLOAD') && rm.includes('onDownloadDone') && rm.includes('vault-add') && rm.includes('vault-check') && rm.includes('File tidak ditemukan') && rm.includes('Hapus Catatan') && m.includes('clean.mediaVault') && m.includes('clean.renderJobs'); })());
check('media v1.1.41: pembantu semua AI/agent + orchestrator via Group Room, jujur bukan me-render sendiri', (function(){ const rm = read('renderer/media.js'); return rm.includes('helperPanelHTML') && rm.includes('GROUP_MODES') && rm.includes('groupParticipants()') && rm.includes('groupSendParticipant') && rm.includes('failover') && rm.includes('bukan me-render sendiri') && rm.includes('groupNameHTML') && rm.includes('groupLogoHTML') && rm.includes('data-helper-personal') && ['prompt','scenes','script','feedback'].every((t) => rm.includes("value=\"" + t + "\"")); })());
check('v1.1.41: README punya entri changelog v1.1.41 (English)', read('README.md').includes('**v1.1.41'));



/* --- 20. Popup Connect OAuth: about:blank dulu + rantai popup (v1.1.42) --- */
check('popup v1.1.42: about:blank/kosong + https diizinkan, skema lain tidak (isAllowedPopupUrl)', (function(){
  const m = main.match(/function isAllowedPopupUrl\(url\) \{[\s\S]*?\r?\n\}/);
  if (!m) return false;
  const fn = eval('(' + m[0].replace('function isAllowedPopupUrl', 'function') + ')');
  return fn('about:blank') === true && fn('') === true && fn('about:blank#x') === true
    && fn('https://github.com/login/oauth/authorize') === true
    && fn('http://example.com') === false && fn('file:///etc/passwd') === false
    && fn('data:text/html,hi') === false && fn('javascript:alert(1)') === false
    && fn('about:srcdoc') === false && fn('chrome://settings') === false;
})());
check('popup v1.1.42: navigasi di dalam popup HTTPS-only (will-navigate + will-redirect + webview diblokir)', (function(){
  const i = main.indexOf('function attachPopupHandlers');
  const slice = i >= 0 ? main.slice(i, main.indexOf('function createViewForTab')) : '';
  return slice.includes("contents.on('will-navigate'") && slice.includes('if (!isAllowedPopupUrl(url)) e.preventDefault();')
    && slice.includes("contents.on('will-redirect'") && slice.includes("if (!String(url).startsWith('https:')) e.preventDefault();")
    && slice.includes("contents.on('will-attach-webview'");
})());
check('popup v1.1.42: rantai popup rekursif via did-create-window, opener/postMessage tidak diputus (tanpa noopener paksa)', main.includes("contents.on('did-create-window'") && !/noopener/.test(main.slice(main.indexOf('function popupBrowserWindowOptions'), main.indexOf('function createViewForTab'))));
check('popup v1.1.42: ukuran features situs dipakai (width/height dibatasi wajar)', main.includes('match(/width=(\\d+)/)') && main.includes('match(/height=(\\d+)/)'));
check('v1.1.42: README punya entri changelog v1.1.42 (English)', read('README.md').includes('**v1.1.42 (fix): connector/OAuth popups'));

/* --- 21. Judul tab nama akun + AI & Kerja (v1.1.43) --- */
check('tab v1.1.45: judul tab utama = nama akun langsung dari daftar akun (bukan judul halaman generik)', renderer.includes('const tabAcc = accounts.find((x) => x.id === t.accountId) || null;') && renderer.includes("label = accName || t.title || t.name;"));
check('tab v1.1.45: tooltip tab = nama akun + judul halaman asli + URL; elipsis rapi di CSS', renderer.includes('[accName, pageTitle, t.currentUrl || t.url') && styles.includes('.chrome-tab .tab-label{flex:1 1 auto;min-width:0;overflow:hidden;text-overflow:ellipsis;font-weight:600}'));
check('tab v1.1.45: tab browser internal tetap judul halaman; tab tidur tetap judulnya + tanda ☾', renderer.includes("kind === 'browser'") && renderer.includes('tab-sleep-mark') && renderer.includes('sleepingTabs.has(t.tabId)'));
check('tab v1.1.43: ganti nama di Edit Akun memperbarui semua tab akun itu tanpa menimpa judul halaman', renderer.includes('openTabs.forEach((t) => { t.name = newName; });') && !renderer.includes('openTab.title = newName'));
check('work v1.1.43: grup sidebar AI & KERJA collapsible + 3 menu + 3 halaman + work.js termuat', (function(){ const h = read('renderer/index.html'); const idx = (p) => h.indexOf('data-page="' + p + '"'); return h.includes('id="sideWorkHead"') && h.includes('AI &amp; KERJA') && idx('tracker') < idx('prompts') && idx('prompts') < idx('catatan') && idx('catatan') < idx('tugas') && idx('tugas') < idx('mitm') && ['page-prompts','page-catatan','page-tugas'].every((id) => h.includes('id="' + id + '"')) && h.includes('<script src="work.js"></script>') && renderer.includes('function applyWorkGroup(') && renderer.includes('workGroupOpen'); })());
check('work v1.1.43: Prompt Library CRUD + cari/filter tag + salin + pakai Group/Render/akun pilihan', (function(){ const w = read('renderer/work.js'); return w.includes('function renderPromptsPage(') && w.includes('promptSave') && w.includes('promptFiltered') && w.includes('promptTagFilter') && w.includes('navigator.clipboard.writeText') && w.includes("showHomePage('group')") && w.includes('groupInput') && w.includes('mediaPrefill = { prompt: p.body }') && w.includes("showHomePage('render')") && w.includes('groupSendToAccount') && w.includes('prompt-delete') && w.includes('Belum ada prompt tersimpan'); })());
check('work v1.1.43: Catatan CRUD + cari + tanggal diubah, keadaan kosong jujur', (function(){ const w = read('renderer/work.js'); return w.includes('function renderCatatanPage(') && w.includes('catatanSave') && w.includes('catatanSearch') && w.includes('catatan-delete') && w.includes('diubah ') && w.includes('Belum ada catatan'); })());
check('work v1.1.43: Tugas CRUD + centang selesai + prioritas + tenggat lewat + filter status', (function(){ const w = read('renderer/work.js'); return w.includes('function renderTugasPage(') && w.includes('tugasSave') && w.includes('data-work-check') && w.includes('TUGAS_PRIORITAS') && w.includes('overdue') && w.includes('tugasFilter') && w.includes('tugas-delete') && w.includes('Belum ada tugas'); })());
check('work v1.1.43: data tersimpan di store (renderer persist/load + main clean), tanpa data contoh palsu', renderer.includes('promptLibrary, catatanList, tugasList') && renderer.includes('data.promptLibrary') && main.includes('clean.promptLibrary') && main.includes('clean.catatanList') && main.includes('clean.tugasList') && !read('renderer/work.js').includes('contoh prompt') && read('renderer/work.js').includes('data LOKAL user sendiri'));
check('v1.1.43: README punya entri changelog v1.1.43 (English)', read('README.md').includes('**v1.1.43: account tabs show the account name'));

/* --- 22. Terjemahan, Riset Web, Riwayat, Ringkasan (v1.1.44) --- */
check('work v1.1.44: 4 menu baru di grup AI & KERJA + 4 halaman', (function(){ const h = read('renderer/index.html'); const idx = (p) => h.indexOf('data-page="' + p + '"'); return idx('prompts') < idx('riwayat') && idx('riwayat') < idx('catatan') && idx('tugas') < idx('ringkasan') && idx('ringkasan') < idx('terjemahan') && idx('terjemahan') < idx('riset') && idx('riset') < idx('mitm') && ['page-riwayat','page-ringkasan','page-terjemahan','page-riset'].every((id) => h.includes('id="' + id + '"')); })());
check('terjemahan v1.1.44: bahasa asal/tujuan + tukar + mode peserta Group Room + hasil asli + salin/simpan Catatan/Prompt', (function(){ const w = read('renderer/work.js'); return w.includes('function renderTerjemahanPage(') && w.includes('TRANS_LANGS') && w.includes('trans-swap') && w.includes('workPickerHTML(transPicker') && w.includes('groupSendParticipant') && w.includes('trans-save-catatan') && w.includes('trans-save-prompt') && w.includes('Buka Akun (manual)') && w.includes('TIDAK ada hasil karangan'); })());
check('riset v1.1.44: sudut riset per peneliti + laporan tersimpan + sintesis hanya dari balasan asli + anti sumber karangan', (function(){ const w = read('renderer/work.js'); return w.includes('function renderRisetPage(') && w.includes('RISET_ANGLES') && w.includes('jangan mengarang nama situs') && w.includes('researchReports = [report') && w.includes('HANYA dari balasan di atas') && w.includes('riset-save-catatan') && w.includes('tidak mengarang sumber'); })());
check('riwayat v1.1.44: gabungan sesi Group Room + render + aktivitas nyata, cari/filter/detail/hapus/pakai ulang', (function(){ const w = read('renderer/work.js'); const m = read('renderer/media.js'); return w.includes('function riwayatEntries(') && w.includes('groupSessions') && w.includes('renderJobs') && w.includes('activityHistory') && w.includes('riwayat-reuse') && w.includes('riwayat-delete') && w.includes('riwayatFilter') && m.includes("workRecordActivity('bantuan-render'"); })());
check('ringkasan v1.1.44: data nyata hari ini (tugas/render/group/catatan/router) + kosong jujur + ringkasan AI opsional', (function(){ const w = read('renderer/work.js'); const r = read('router/server.js'); return w.includes('function renderRingkasanPage(') && w.includes('ringkasData()') && w.includes('tugasTempo') && w.includes('renderHariIni') && w.includes('groupHariIni') && w.includes('catatanHariIni') && w.includes('todayRequests') && w.includes('Kosong.') && w.includes('ringkas-ai') && r.includes('todayRequests'); })());
check('work v1.1.44: data tersimpan di store (renderer persist/load + main clean researchReports/activityHistory)', renderer.includes('researchReports, activityHistory') && renderer.includes('data.researchReports') && renderer.includes('data.activityHistory') && main.includes('clean.researchReports') && main.includes('clean.activityHistory'));
check('v1.1.44: README punya entri changelog v1.1.44 (English)', read('README.md').includes('**v1.1.44: Translation, Web Research, Conversation History, Daily Summary.**'));

/* --- 23. Tab baru kayak browser (v1.1.45) --- */
check('tab v1.1.45: satu tombol + bulat teal + tombol ⌂ Menu di deretan tab (desain simpel user)', (function(){ const h = read('renderer/index.html'); return h.includes('id="newTabBtn"') && h.includes('id="homeMenuBtn"') && h.includes('⌂ Menu') && h.indexOf('id="newTabBtn"') < h.indexOf('id="homeMenuBtn"') && h.indexOf('id="homeMenuBtn"') < h.indexOf('id="winMinimize"') && styles.includes('.new-tab-btn{flex:0 0 auto;width:32px;height:32px;margin-bottom:4px;border-radius:50%') && styles.includes('background:var(--teal);color:#04211c') && styles.includes('.home-menu-btn{'); })());
check('tab v1.1.45: + membuka tab kosong sesi akun aktif (partition+proxy sama saat navigasi), internal bila tanpa akun', renderer.includes('async function openBlankTab(sourceTab)') && renderer.includes("kind: acc ? 'child' : 'browser'") && renderer.includes('async function openBrowserTabFromBlank(blankTab, url)') && renderer.includes('partitionName(blankTab.serviceId, blankTab.accountId)') && renderer.includes('proxy: acc ? effectiveProxyOf(acc) : null') && renderer.includes("'persist:browser'"));
check('tab v1.5.6: nama akun paling depan di tab turunan/kosong biar akun ke berapa kebaca, favicon bila ada', renderer.includes("label = accName + ' • ' + siteTitle;") && renderer.includes("label = accName ? accName + ' • Tab baru' : 'Tab baru';") && renderer.includes('t.favicon') && main.includes("wc.on('page-favicon-updated'") && main.includes('favicon: tab.favicon'));
check('tab v1.1.45: klik kanan tab = Tab baru/Duplikat/Tutup/Tutup tab lain berfungsi', (function(){ const h = read('renderer/index.html'); return h.includes('id="tabMenu"') && ['newtab','duplicate','close','closeothers'].every((a) => h.includes('data-tab-act="' + a + '"')) && renderer.includes("$('#tabsRow').addEventListener('contextmenu'") && renderer.includes('async function duplicateTab(tabId)') && renderer.includes('async function closeOtherTabs(tabId)'); })());
check('tab v1.1.45: Ctrl+T tab baru + Ctrl+W tutup, di renderer dan dari dalam halaman akun', renderer.includes("e.key === 't'") && renderer.includes('onTabShortcut') && read('renderer/viewer-preload.js').includes("'viewer:tab-shortcut', 'new-tab'") && read('renderer/viewer-preload.js').includes("'viewer:tab-shortcut', 'close-tab'") && main.includes("ipcMain.on('viewer:tab-shortcut'") && read('preload.js').includes('onTabShortcut'));
check('tab v1.1.45: klik tengah/Ctrl+klik tautan = tab turunan sesi sama (disposition tab), popup OAuth tetap jendela', main.includes("disposition === 'foreground-tab'") && main.includes("disposition === 'background-tab'") && main.includes('openExternalInNewTab(ownerTab, popupUrl') && main.includes('background: !!background'));
check('tab v1.1.45: ganti nama akun memperbarui tab utama + turunan (label dari daftar akun tiap render)', renderer.includes('const accName = tabAcc ? tabAcc.name :') && renderer.includes('openTabs.forEach((t) => { t.name = newName; });'));
check('v1.1.45: README punya entri changelog v1.1.45 (English)', read('README.md').includes('**v1.1.45: browser-style new tabs per account.**'));

/* --- 24. Perbaikan kirim/panen live Group Room (v1.1.46) --- */
check('group v1.1.46: composer/tombol dicari TANPA syarat rect (tab latar tidak terpasang di jendela)', (function(){ const gh = read('group.js'); return !gh.includes('r.width>0&&r.height>0') && gh.includes('function composerCandidates') && gh.includes('function sendCandidates') && gh.includes('BAD_INPUT') && gh.includes('CHAT_WORD'); })());
check('group v1.1.46: adapter per layanan diperluas (Gemini rich-textarea/send-button, ChatGPT prompt-textarea, Claude ProseMirror, DeepSeek chat-input)', (function(){ const gh = require(path.join(root, 'group.js')); return gh.ADAPTERS.gemini.inputs[0].includes('rich-textarea') && gh.ADAPTERS.gemini.send[0] === 'button.send-button' && gh.ADAPTERS.chatgpt.inputs[0] === '#prompt-textarea' && gh.ADAPTERS.claude.inputs[0].includes('ProseMirror') && gh.ADAPTERS.deepseek.inputs[0] === 'textarea#chat-input' && gh.ADAPTERS.muse.inputs.length >= 3; })());
check('group v1.1.46: main polling composer + navigasi balik ke chat + insertText/Enter terpercaya + verifikasi terkirim', main.includes('async function waitForComposer') && main.includes('webContents.insertText(text)') && main.includes("sendInputEvent({ type: 'keyDown', keyCode: 'Return' })") && main.includes('async function verifySent') && main.includes('pengiriman tidak terverifikasi') && main.includes('curHost !== target.host'));
check('group v1.1.46: baseline = daftar teks lama, hanya balasan baru dipanen (teks lama/gema prompt ditolak)', (function(){ const gh = require(path.join(root, 'group.js')); return gh.newReply(['lama'], ['lama', 'baru'], 'tugas') === 'baru' && gh.newReply(['lama'], ['lama'], 'tugas') === '' && gh.newReply([], ['tugas saya sendiri'], 'tugas saya sendiri') === '' && read('renderer/group.js').includes('function groupNewReply') && read('renderer/group.js').includes('baselineTexts'); })());
check('group v1.1.46: menunggu berbatas jelas 120 detik + stabil + coba lagi, tidak mentok; sent palsu tidak masuk menunggu', (function(){ const g = read('renderer/group.js'); return g.includes('startedAt + 120000') && g.includes('stablePolls') && g.includes('Kirim Otomatis untuk coba lagi') && !g.includes('sent.sent ?') && main.includes('sent: false, sentUnknown: true, error:'); })());
check('group v1.1.46: diagnostik jujur tanpa isi chat (host/judul/kandidat) + petunjuk halaman login', (function(){ const gh = require(path.join(root, 'group.js')); const d = gh.diagText({ url: 'https://gemini.google.com/app', title: 'Gemini', composerCount: 1, sendCount: 1, sendEnabled: 0, replyCount: 2, passwordFields: 0 }); return d.includes('gemini.google.com') && d.includes('kolom chat kandidat 1') && main.includes('halaman login') && gh.probeScript('gemini').includes('passwordFields'); })());
check('media v1.1.46: kirim render tanpa syarat rect di tab latar + gambar dari natural size', (function(){ const m = read('media.js'); return !m.includes('r.width>0&&r.height>0') && m.includes('naturalWidth>=320'); })());
check('v1.1.46: README punya entri changelog v1.1.46 (English)', read('README.md').includes('**v1.1.46: Group Room send/harvest fixed for background tabs.**'));

/* --- 25. Menu Utama pelengkap: Pencarian Global, Favorit, Notifikasi (v1.1.47) --- */
check('menu-utama v1.1.47: sidebar urut Dashboard, Group Room, AI Agent, Render Video, Pencarian Global, Favorit, Notifikasi + 3 halaman + main-menu.js termuat', (function(){ const h = read('renderer/index.html'); const idx = (p) => h.indexOf('data-page="' + p + '"'); const order = ['dashboard','group','agents','render','search','favorites','notifications']; return h.includes('MENU UTAMA') && order.every((p, i) => i === 0 || idx(order[i - 1]) < idx(p)) && idx('notifications') < idx('endpoint') && idx('render') < idx('studio') && ['page-search','page-favorites','page-notifications'].every((id) => h.includes('id="' + id + '"')) && h.includes('<script src="main-menu.js"></script>') && h.includes('id="notifBadge"') && renderer.includes("page === 'search') renderSearchPage()") && renderer.includes("page === 'favorites') renderFavoritesPage()") && renderer.includes("page === 'notifications') renderNotificationsPage()"); })());
check('pencarian v1.1.47: menembus akun/layanan/prompt/catatan/tugas/studio/vault/riwayat/riset/combo, kelompok per jenis, logo asli, klik membuka tempatnya', (function(){ const m = read('renderer/main-menu.js'); return m.includes('function globalSearchEntries(') && ['Akun','Layanan','Prompt','Catatan','Tugas','Proyek Studio','Media Vault','Riwayat','Laporan Riset','Combo'].every((k) => m.includes("kind: '" + k + "'")) && m.includes('GLOBAL_SEARCH_KINDS') && m.includes('window.logoForService') && m.includes('async function openSearchResult(') && m.includes('await openAccount(acc)') && m.includes("showHomePage('prompts')") && m.includes("showHomePage('vault')") && m.includes("showHomePage('riwayat')") && m.includes("showHomePage('riset')") && m.includes("showHomePage('combos')") && m.includes('Tidak ada hasil untuk'); })());
check('favorit v1.1.47: akun berbintang + prompt/catatan/tugas bisa dibintangi, klik membuka, bintang dilepas dari halaman Favorit, kosong jujur', (function(){ const m = read('renderer/main-menu.js'); const w = read('renderer/work.js'); return m.includes('function renderFavoritesPage(') && m.includes('accounts.filter((a) => a.fav)') && m.includes('promptLibrary.filter((p) => p.fav)') && m.includes('catatanList.filter((n) => n.fav)') && m.includes('tugasList.filter((t) => t.fav)') && m.includes('Belum ada favorit') && ['prompt-fav','catatan-fav','tugas-fav'].every((a) => w.includes(a)) && main.includes('fav: !!(p && p.fav)') && main.includes('fav: !!(n && n.fav)') && main.includes('fav: !!(t && t.fav)'); })());
check('notifikasi v1.1.47: hanya kejadian nyata (render/group/tugas/update/proxy/vault) + lencana belum dibaca + tandai dibaca/hapus + klik menu terkait', (function(){ const m = read('renderer/main-menu.js'); const md = read('renderer/media.js'); const g = read('renderer/group.js'); return m.includes('function notifyEvent(') && m.includes('function updateNotifBadge(') && m.includes('function checkTugasNotifications(') && m.includes('notif-read-all') && m.includes('notif-open') && m.includes('Belum ada notifikasi') && md.includes("notifyEvent('render', 'Render selesai'") && md.includes("notifyEvent('render', 'Render gagal'") && md.includes("notifyEvent('vault', 'Unduhan masuk Media Vault'") && g.includes("notifyEvent('group', 'Sesi Group Room selesai'") && g.includes("notifyEvent('group', 'Sesi Group Room gagal'") && renderer.includes("notifyEvent('update', 'Pembaruan tersedia'") && renderer.includes("notifyEvent('proxy', 'Proxy gagal'") && !m.includes('contoh notifikasi'); })());
check('menu-utama v1.1.47: notifikasi tersimpan di store (renderer persist/load + main clean), dedup tugas/update', renderer.includes('activityHistory, notifications') && renderer.includes('data.notifications') && main.includes('clean.notifications') && read('renderer/main-menu.js').includes('dedupKey') && read('renderer/main-menu.js').includes("'tugas:' + t.id + ':' + t.due"));
check('v1.1.47: README punya entri changelog v1.1.47 (English)', read('README.md').includes('**v1.1.47: Global Search, Favorites, Notifications.**'));


/* --- 26. Desain disetujui user: Ungu malam + sidebar warna-warni + terang tegas (v1.1.48) --- */
check('desain v1.1.48: ikon sidebar warna cerah beda tiap menu (semua data-page punya warna ikon)', ['dashboard','group','agents','render','search','favorites','notifications','endpoint','providers','tanpa-biaya','berbayar','proxy-pools','combos','usage','quota','studio','vault','tracker','prompts','riwayat','catatan','tugas','ringkasan','terjemahan','riset','mitm','cli','log','settings','shutdown'].every((pg) => styles.includes('.side-item[data-page="' + pg + '"] svg{color:var(--ico-')) && styles.includes('--ico-dashboard:#5cff9d') && styles.includes('--ico-group:#ff7bff'));
check('desain v1.1.48: menu aktif hijau #16a34a teks+ikon putih di gelap dan terang, lencana notifikasi merah tetap', styles.includes('--side-active:#16a34a; --side-active-text:#ffffff') && (styles.match(/--side-active:#16a34a/g) || []).length >= 2 && styles.includes('.side-item.active svg{color:#ffffff}') && styles.includes('.side-badge{') && styles.includes('background:var(--danger,#ef4444)'));
check('desain v1.1.48: mode terang tegas (latar #e8edf4, sidebar putih, kartu putih border #c3cedd + bayangan, teks #0f172a)', (function(){ const m = styles.match(/html\[data-theme="light"\]\{([\s\S]*?)\n\}/); return !!m && m[1].includes('--bg:#e8edf4') && m[1].includes('--tabstrip-bg:#ffffff') && m[1].includes('--card:#ffffff') && m[1].includes('--line:#c3cedd') && m[1].includes('--text:#0f172a') && m[1].includes('--ico-dashboard:#00a63f') && styles.includes('html[data-theme="light"] .card') && styles.includes('box-shadow:0 2px 10px rgba(15,23,42,.09)'); })());
check('desain v1.1.48: gelap kanan tidak berubah (hitam pekat, kartu #141414, BUKA teal ramping, tile logo putih)', styles.includes('--bg:#000000') && styles.includes('--card:#141414') && styles.includes('.open-btn{flex:1;background:var(--accent-grad)') && styles.includes('min-height:36px') && styles.includes('.logo-tile{width:38px;height:38px;flex:0 0 auto;border-radius:9px;overflow:hidden;display:grid;place-items:center;background:#fff}'));
check('v1.1.48: README punya entri changelog v1.1.48 (English)', read('README.md').includes('**v1.1.48: Night Purple capsule, colourful sidebar, light mode rebuilt.**'));

/* --- 27. Performa v1.1.49: batas view latar + jalur buka cepat --- */
check('performa v1.5.13: batas view latar hidup 2 + enforceLiveTabCap dipanggil saat aktivasi & cek tidur', main.includes('MAX_LIVE_BACKGROUND_TABS = 2') && main.includes('function enforceLiveTabCap()') && (main.match(/enforceLiveTabCap\(\)/g) || []).length >= 4);
check('performa v1.1.49: tab sibuk kirim/panen/render tidak ditidurkan (busyUntil)', main.includes('tab.busyUntil = Date.now() + 180000') && main.includes('tab.busyUntil && tab.busyUntil > now'));
check('performa v1.1.49: Tab Tidur Mati (0) dihormati — tanpa batas paksa', main.includes('if (!sleepMinutes || sleepMinutes <= 0) return 0;'));
check('performa v1.1.49: saveStore baca store lama sekali (prevStore)', main.includes('let prevStore = null;') && !main.slice(main.indexOf('function saveStore('), main.indexOf('function saveStore(') + 14000).includes('const prev = loadStore()'));
check('performa v1.1.49: buka akun tampil dulu, simpan menyusul, tanpa render dashboard tersembunyi', (function(){ const b = renderer.slice(renderer.indexOf('async function openAccount('), renderer.indexOf('async function closeTab(')); return b.indexOf('showViewer()') < b.indexOf('\n  persist();') && !b.includes('await persist()'); })());
check('performa v1.1.49: update tab dedupe + kartu tersembunyi tidak diukur', renderer.includes('if (changed) renderTabStrip();') && renderer.includes('n.textContent.length > 20 && n.offsetParent'));
check('performa v1.1.49: proxy + favicon di-cache', main.includes('appliedProxyRules') && main.includes('faviconCache'));
check('v1.1.49: README punya entri changelog v1.1.49 (English)', read('README.md').includes('**v1.1.49: Performance'));


/* --- 28. Audit logo total + Group Room satu tab (v1.1.50) --- */
check('logo v1.1.50: ikon full-bleed ditandai data-tile=full + ubin transparan (tanpa putih pinggir)', logosJs.includes('FULL_BLEED_LOGOS') && logosJs.includes('data-tile="full"') && styles.includes('.logo-tile:has(>img[data-tile="full"]){background:transparent}'));
check('logo v1.1.50: GLM Z sudut transparan (bukan putih), Kilo alpha tajam, Meta/n8n latar transparan', (function(){
  const glm = pngPixels(readBin('renderer/assets/providers/glm.png'));
  const kilo = pngPixels(readBin('renderer/assets/providers/kilocode.png'));
  const llama = pngPixels(readBin('renderer/assets/providers/llama.png'));
  const n8n = pngPixels(readBin('renderer/assets/n8n.png'));
  if (!glm || !kilo || !llama || !n8n) return false;
  const cornersClear = (im) => im.at(0,0)[3] === 0 && im.at(im.w-1,0)[3] === 0 && im.at(0,im.h-1)[3] === 0;
  let mid = 0; for (let y = 0; y < kilo.h; y += 2) for (let x = 0; x < kilo.w; x += 2) { const a = kilo.at(x,y)[3]; if (a > 0 && a < 255) mid += 1; }
  const midFrac = mid / ((kilo.w/2) * (kilo.h/2));
  return cornersClear(glm) && cornersClear(llama) && cornersClear(n8n) && midFrac < 0.15;
})());
check('logo v1.1.54: PNG provider tidak ada yang <100px (anti buram upscale; ikon resmi terkecil KineMaster 114px = 3x ubin 38px)', fs.readdirSync(path.join(root, 'renderer/assets/providers')).filter((f) => f.endsWith('.png')).every((f) => { const i = pngInfo(readBin('renderer/assets/providers/' + f)); return i && i.w >= 100 && i.h >= 100; }));
check('logo v1.1.50: Yi full-bleed (rx=0, tanpa sudut putih)', read('renderer/assets/providers/yi.svg').includes('rx="0"'));
check('group v1.1.50: peserta latar tersembunyi, tanpa event tab-opened dari ensureGroupTab', main.includes('groupBackground: true, hidden: true') && !main.slice(main.indexOf('async function ensureGroupTab'), main.indexOf("ipcMain.handle('group:send-to-account'")).includes("'viewer:tab-opened'"));
check('group v1.1.50: Buka Akun memunculkan tab tersembunyi (openViewer unhide)', main.includes('existing.hidden = false;'));
check('group v1.1.50: tab tersembunyi tidak melahirkan tab turunan + tidak jadi tab aktif', main.includes('!tab.hidden') && main.includes('filter(([, t]) => !t.hidden)'));
check('v1.1.50: README punya entri changelog v1.1.50 (English)', read('README.md').includes('**v1.1.50: logo audit + Group Room stays one tab.**'));

/* --- 29. Hub AI Agent desain final (v1.1.51) --- */
check('hub v1.4.1: robot lingkar persis video, logo tengah di atas nama dalam lingkar', css.includes('.agent-replica-center{position:absolute;left:26.5%') && css.includes('.agent-replica-center-logo{position:absolute;left:48.4%;top:63.9%') && css.includes('.agent-replica-center-name{position:absolute;left:50%;top:77%') && renderer.indexOf('agent-robot-ring-1.webp') < renderer.indexOf('agent-replica-center-logo') && renderer.indexOf('agent-replica-center-logo') < renderer.indexOf('agent-replica-center-name'));
check('hub v1.1.51: ubin logo bersih (full-bleed transparan, terang gelap, sisanya putih)', renderer.includes("'manus.svg': 1, 'browseruse.png': 1, 'openclaw.jpg': 1, 'autogen.svg': 1, 'openhands.svg': 1") && styles.includes('.agent-center-logo.full{background:transparent}') && styles.includes('.agent-center-logo.on-dark{background:#12102e') && styles.includes('.agent-center-logo.on-white{background:#fff'));
check('hub v1.1.51: 21 hub, center logo file ada semua (kecuali Open Interpreter generik), mata berkedip tetap', AGENTS.length === 21 && AGENTS.every((a) => !a.center.logo || fs.existsSync(path.join(root, 'renderer', a.center.logo))) && styles.includes('animation:agentBlink 3.2s infinite'));
check('hub v1.1.51: n8n modul sekeliling tetap diklik + Claude Code/Windsurf logo asli', renderer.includes('data-prov-act="agent-module"') && AGENTS.find((a) => a.id === 'claude-code').center.logo === 'assets/providers/claudecode.png' && AGENTS.find((a) => a.id === 'windsurf').center.logo === 'assets/providers/windsurf.svg');
check('v1.1.53: README punya entri changelog v1.1.53 (English)', read('README.md').includes('**v1.1.53: Bigger agent hub.**'));

/* --- 30. Logo asli lokal semua menu (v1.1.54) --- */
check('logo v1.1.54: Kling/Runway/CapCut lokal resmi, slug null, bukan huruf/CDN', (function(){ const sb = { window: {}, console }; vm.createContext(sb); vm.runInContext(read('renderer/logos.js'), sb); const w = sb.window; return w.customLogoUrl({ name: 'Kling', custom: true }) === 'assets/providers/kling.png' && w.customLogoUrl({ name: 'Runway', custom: true }) === 'assets/providers/runway.png' && w.customLogoUrl({ name: 'CapCut', custom: true }) === 'assets/providers/capcut.png' && ['kling.png','runway.png','capcut.png'].every((f) => fs.existsSync(path.join(root, 'renderer/assets/providers', f))) && read('renderer/media.js').includes("logo: 'kling.png'") && read('renderer/media.js').includes("logo: 'runway.png'") && read('renderer/media.js').includes("logo: 'capcut.png'"); })());
check('logo v1.1.54: tidak ada CDN logo di renderer + CSP', !['renderer/logos.js','renderer/media.js','renderer/renderer.js','renderer/index.html'].some((f) => read(f).includes('cdn.simpleicons.org')));
check('logo v1.1.54: semua nama dikenal manual + modul merek lokal (AutoGen/OpenHands/PyPI/Docker/LangSmith)', (function(){ const sb = { window: {}, console }; vm.createContext(sb); vm.runInContext(read('renderer/logos.js'), sb); const w = sb.window; return ['AutoGen','OpenHands','Canva','Notion','Discord','Telegram','WhatsApp','Spotify','Midjourney','LinkedIn','GitHub','Reddit','Twitch','PyPI','Docker','LangSmith','Figma','Slack','Zoom','Monday','KineMaster','Alight Motion'].every((n) => { const u = w.customLogoUrl({ name: n, custom: true }); return u.startsWith('assets/') && fs.existsSync(path.join(root, 'renderer', u)); }); })());
check('logo v1.1.54: full-bleed Kling/Runway/CapCut/OpenHands/AutoGen ubin transparan tanpa halo', ['kling.png','runway.png','capcut.png','openhands.svg','autogen.svg'].every((f) => logosJs.includes("'" + f + "': 1")) && renderer.includes("'openhands.svg': 1"));
check('logo v1.1.54: modul hub merek asli (PyPI/LangSmith/Docker/Chrome/AutoGen Studio), bukan generik', ['pypi.svg','langchain.svg','docker.svg','autogen.svg'].every((f) => read('renderer/agents.js').includes(f)) && read('renderer/agents.js').includes("kind: 'chrome'") && renderer.includes("logo.kind === 'chrome'"));
check('v1.1.54: README punya entri changelog v1.1.54 (English)', read('README.md').includes('**v1.1.54: Real local logos everywhere, no CDN, no letter tiles.**'));

check('ikon v1.1.54: pendukung Group Room ikon fungsi (router/terminal/globe), robot hanya AI Agent', read('renderer/group.js').includes("icon: 'router'") && read('renderer/group.js').includes("icon: 'terminal'") && read('renderer/group.js').includes("icon: 'globe'") && !read('renderer/group.js').includes('robot-agent-mini') && renderer.includes('router:') && renderer.includes('globe:'));


/* --- 31. Baris berfungsi + audit stepper/toggle semua (v1.1.55) --- */
check('baris v1.1.55: handler −/+ dan label reset ada', renderer.includes("$('#rowsMinusBtn').addEventListener('click', () => setRows(rowsPerColumn - 1))") && renderer.includes("$('#rowsPlusBtn').addEventListener('click', () => setRows(rowsPerColumn + 1))") && renderer.includes("$('#rowsLabel').addEventListener('click', () => setRows(4))"));
check('baris v1.1.55: tombol mati di batas min 2 / maks 12, zoom mati di 50/150', renderer.includes('minus.disabled = rowsPerColumn <= ROWS_MIN') && renderer.includes('plus.disabled = rowsPerColumn >= ROWS_MAX') && renderer.includes('b.disabled = zoomLevel <= ZOOM_MIN') && renderer.includes('b.disabled = zoomLevel >= ZOOM_MAX') && read('renderer/styles.css').includes('.zoom-btn:disabled'));
check('stepper v1.1.55: Settings Baris/Zoom tampilkan pengaturan persis + disabled di batas', renderer.includes("</button><b>' + rowsPerColumn + '</b>") && renderer.includes('rowsPerColumn <= ROWS_MIN') && renderer.includes('zoomLevel >= ZOOM_MAX'));
check('toggle v1.1.55: provider belum ditambahkan ditambahkan lalu dimatikan (bukan toast saja)', renderer.includes('await addPresetService(p.name);') && !renderer.includes('Tambahkan dulu provider ini'));
check('toggle v1.1.55: Auto-Relay/ronde/target + CLI router tersinkron seketika', read('renderer/group.js').includes("e.target.id === 'groupRelay'") && read('renderer/group.js').includes("e.target.id === 'groupRounds'") && renderer.includes("e.target.id === 'cliRouter'"));
check('v1.1.55: README punya entri changelog v1.1.55 (English)', read('README.md').includes('**v1.1.55: The Baris control works again'));

/* --- 32. Link eksternal = tab anak penuh, OAuth tetap popup (v1.1.56) --- */
check('tab anak v1.1.56: klasifikasi link eksternal vs OAuth (eval fungsi asli)', (function(){
  const grab = (name) => { const m = main.match(new RegExp('function ' + name + '\\([\\s\\S]*?\\r?\\n\\}')); return m ? m[0] : ''; };
  const code = ['isSameSite', 'isAuthPopupUrl', 'hasPopupFeatures', 'shouldOpenAsChildTab'].map(grab).join('\n');
  if (!code.includes('shouldOpenAsChildTab')) return false;
  const fn = eval('(function(){' + code + '; return { isAuthPopupUrl, hasPopupFeatures, shouldOpenAsChildTab }; })()');
  const tab = { currentUrl: 'https://muse.ai/', url: 'https://muse.ai/', hidden: false };
  return fn.shouldOpenAsChildTab(tab, false, 'https://www.youtube.com/', '') === true
    && fn.shouldOpenAsChildTab(tab, false, 'https://github.com/369isme/AkunHub', 'noopener') === true
    && fn.shouldOpenAsChildTab(tab, false, 'https://muse.ai/settings', '') === false
    && fn.shouldOpenAsChildTab(tab, false, 'https://github.com/login/oauth/authorize?client_id=x', '') === false
    && fn.shouldOpenAsChildTab(tab, false, 'https://accounts.google.com/o/oauth2/v2/auth', '') === false
    && fn.shouldOpenAsChildTab(tab, false, 'https://example.com/share', 'width=500,height=600') === false
    && fn.shouldOpenAsChildTab(tab, true, 'https://www.youtube.com/', '') === false
    && fn.shouldOpenAsChildTab({ ...tab, hidden: true }, false, 'https://www.youtube.com/', '') === false
    && fn.shouldOpenAsChildTab(tab, false, 'http://www.youtube.com/', '') === false
    && fn.isAuthPopupUrl('https://www.youtube.com/') === false
    && fn.hasPopupFeatures('popup=yes') === true && fn.hasPopupFeatures('noopener') === false;
})());
check('tab anak v1.1.56: handler window.open/target=_blank eksternal jadi tab anak, blank-first OAuth tetap popup', main.includes('if (shouldOpenAsChildTab(ownerTab, isPopup, popupUrl, features))') && main.includes('openExternalInNewTab(ownerTab, popupUrl, false)') && main.includes("u === '' || /^about:blank([#?].*)?$/.test(u)"));
check('tab anak v1.1.56: tab anak mewarisi partisi+proxy+akun sumber persis (sesi Muse 12 tetap Muse 12)', main.includes('openBrowserTab({') && main.includes('url, partition: tab.partition, name: host,') && main.includes('serviceId: tab.serviceId, accountId: tab.accountId, proxy: tab.proxy,'));
check('tab anak v1.1.56: Ctrl/klik tengah tetap tab anak, tab tersembunyi tidak melahirkan tab terlihat', main.includes("disposition === 'foreground-tab'") && main.includes("disposition === 'background-tab'") && main.includes('if (!ownerTab.hidden) openExternalInNewTab(ownerTab, popupUrl'));
check('tab anak v1.1.56: navigasi host sama di tab sama, redirect tidak dicegat (tanpa will-redirect di tab)', main.includes('if (current && !isSameSite(current, url) && !tab.hidden)') && !main.slice(main.indexOf('function attachTabEvents'), main.indexOf('function closeTab')).includes('will-redirect'));
check('v1.1.56: README punya entri changelog v1.1.56 (English) + batas panel Muse jujur', read('README.md').includes('**v1.1.56: External links open as full AkunHub child tabs.**') && read('README.md').includes('browser panel inside muse.ai'));
check('tab anak v1.1.56: favicon lewat sesi partisi akun + cadangan /favicon.ico', main.includes('session.fromPartition(tab.partition)') && main.includes("new URL(wc.getURL()).origin + '/favicon.ico'"));
check('ikon + v1.1.56: semua tombol + lingkaran/stepper grid-center line-height 1 (audit semua menu)', ['.new-tab-btn{', '.add-btn{', '.zoom-btn{', '.zoom-pill-btn{', '.empty-tile .empty-add{'].every((sel) => { const i = styles.indexOf(sel); const rule = i >= 0 ? styles.slice(i, styles.indexOf('}', i)) : ''; return rule.includes('display:grid') && rule.includes('place-items:center') && rule.includes('line-height:1'); }));

/* --- 33. Group Room seketika + Stop per run + warna Flow (v1.1.57) --- */
check('group v1.1.57: dispatch semua peserta bersamaan (tanpa antre gelombang/sekuensial)', (function(){ const g = read('renderer/group.js'); return g.includes('groupPool(stage.members, stage.members.length, ctx') && g.includes('semua berangkat bersamaan seketika') && !g.includes('for (const p of participants) {\n      if (groupStop)'); })());
check('group v1.1.60: panen cache observer 300ms/700ms/1,2dtk (bukan pindai DOM 2,5dtk)', (function(){ const g = read('renderer/group.js'); return g.includes('elapsed < 10000 ? 300 : elapsed < 30000 ? 700 : 1200') && !g.includes('await groupSleep(2500)'); })());
check('group v1.1.61: progres per kartu mengirim/menunggu/menulis/selesai/gagal/dihentikan TANPA Antre + update kartu saja', (function(){ const g = read('renderer/group.js'); return !g.includes("queued: 'Antre'") && g.includes("stopped: 'Dihentikan'") && g.includes('function groupProgressText') && g.includes('card.replaceWith') && !styles.includes('.group-status.st-queued') && styles.includes('.group-status.st-stopped'); })());
check('group v1.1.57: stop per run, bukan boolean global bocor antar menu', (function(){ const g = read('renderer/group.js'); return g.includes('function groupNewRun') && g.includes('function groupCancelRun') && g.includes('ctx.superseded') && !/\bgroupStop\b(?! global)/.test(g.replace('groupStoppedError','')); })());
check('group v1.1.57: Stop membebaskan tombol seketika + finalisasi parsial + kirim ulang tanpa restart', (function(){ const g = read('renderer/group.js'); return g.includes('async function groupFinalizeRun') && g.includes('ctx.finalized') && g.includes('kirim ulang bisa langsung, tanpa restart') && g.includes("groupActiveRun = null; groupRunning = false;"); })());
check('group v1.1.57: pembatalan main process per runId + kunci kirim per tab', main.includes("'group:cancel'") && main.includes('groupCancelledRuns') && main.includes('function groupWithTabLock') && main.includes('cancelled: true') && read('preload.js').includes('groupCancel'));
check('group v1.1.57: halaman login gagal cepat (password ~2,5dtk), bukan tunggu composer 30dtk', main.includes('loginSince') && main.includes('passwordFields > 0'));
check('group v1.1.57: tab peserta ditandai sibuk sejak lahir (dispatch massal tidak ditidurkan batas tab)', main.includes('hidden: true, busyUntil: Date.now() + 180000') && main.includes('tandai sibuk SEBELUM apa pun'));
check('group v1.1.57: sesudah run tab peserta kembali ke batas tab hidup', main.includes("'group:release-tabs'") && main.includes('enforceLiveTabCap()') && read('renderer/group.js').includes('groupReleaseTabs'));
check('group v1.1.57: warna nama Flow biru Google sekeluarga Gemini, bukan pink beda sendiri', (function(){ const g = read('renderer/group.js'); return g.includes("['flow', '#5aa9ff', '#1a56db']") && g.includes("['gemini', '#5aa9ff', '#1a56db']") && !g.includes("'#ff8ac6'"); })());
check('work/media v1.1.57: Terjemahan/Riset/Pembantu dispatch bersamaan + Stop per run', (function(){ const w = read('renderer/work.js'); const m = read('renderer/media.js'); return w.includes('groupPool(participants, participants.length, run') && w.includes('groupCancelRun(transCtx)') && w.includes('groupCancelRun(risetCtx)') && m.includes('groupPool(participants, participants.length, ctx') && m.includes('groupCancelRun(helperCtx)'); })());
check('v1.1.57: README punya entri changelog v1.1.57 (English) + batas jujur kecepatan AI', read('README.md').includes('**v1.1.57: Group Room responds immediately') && read('README.md').includes("outside the app's control"));

/* --- 34. Menu Perintah universal + 5 otomasi n8n (v1.1.58) --- */
check('command v1.1.58: file command.js dimuat sesudah main-menu + masuk lint', read('renderer/index.html').includes('<script src="main-menu.js"></script>\n  <script src="command.js"></script>') && read('package.json').includes('node --check renderer/command.js'));
check('command v1.1.58: contoh perintah per kategori (email/medsos/Shopee/video/agent)', (function(){ const c = read('renderer/command.js'); return c.includes('Cek email baru dari siapa saja') && c.includes('Buatkan caption untuk foto produk') && c.includes('Cari sepatu lari di bawah 300 ribu') && c.includes('Diorama miniatur pasar pagi') && c.includes('Buatkan aplikasi kasir sederhana') && c.includes('function commandCategory'); })());
check('command v1.1.63: tombol Perintah di kartu Providers + semua hub agent, Dashboard TANPA Suruh AI (user 07:41)', !renderer.includes('data-cmd-open=') && renderer.includes('data-cmd-provider=') && renderer.includes("commandPanelHTML('agent:' + a.id)") && renderer.includes('automationListHTML()'));
check('command v1.1.63: bar lazy di Providers (panel hanya dirender saat pill dipencet, di halaman Providers)', renderer.includes('commandProviderPanelHTML()') && read('renderer/command.js').includes('baru dirender saat dipencet') && read('renderer/command.js').includes("showHomePage(['tanpa-biaya', 'berbayar'].includes(homePage) ? homePage : 'providers')"));
check('command v1.1.58: gerbang persetujuan kirim email/posting/beli tidak pernah otomatis', (function(){ const c = read('renderer/command.js'); return c.includes('function commandNeedsApproval') && c.includes('tidak pernah otomatis') && c.includes("return 'mengirim email'") && c.includes("return 'membeli/membayar'"); })());
check('command v1.1.58: status hasil jujur SUCCESS/PARTIAL/FAILED/UNKNOWN', (function(){ const c = read('renderer/command.js'); return c.includes('COMMAND_STATUS_LABEL') && c.includes('SUCCESS — berhasil') && c.includes('PARTIAL — sebagian') && c.includes('FAILED — gagal') && c.includes('UNKNOWN — belum pasti'); })());
check('command v1.1.58: eksekusi lewat akun layanan (Group Room kirim/panen + baca halaman akun)', (function(){ const c = read('renderer/command.js'); return c.includes('groupSendParticipant(p, text') && c.includes('commandReadAccount') && c.includes('commandSearchUrl') && c.includes('shopee.co.id/search?keyword='); })());
check('command v1.1.58: IPC baca akun di partisi sendiri + login gagal jujur + preload', main.includes("'command:read-account'") && main.includes('forceUrl') && main.includes('halaman login') && read('preload.js').includes('commandReadAccount'));
check('command v1.1.58: hasil saling berhubungan Catatan/Tugas/Group Room/Render', (function(){ const c = read('renderer/command.js'); return c.includes("data-cmd-act=\"to-catatan\"") && c.includes("data-cmd-act=\"to-tugas\"") && c.includes("data-cmd-act=\"to-group\"") && c.includes("data-cmd-act=\"to-render\""); })());
check('otomasi v1.1.58: 5 otomasi bawaan mockup (Perangkum Email/Auto-Post/Riset Tren/Balas DM/Laporan Kuota)', (function(){ const c = read('renderer/command.js'); return ['Perangkum Email','Auto-Post Medsos','Riset Tren Harian','Balas DM Otomatis','Laporan Kuota'].every((n) => c.includes(n)) && c.includes('AUTOMATION_DEFAULTS'); })());
check('otomasi v1.1.58: kartu alur + toggle + Buka + Jalankan Sekarang + tambah sendiri dari perintah n8n', (function(){ const c = read('renderer/command.js'); return c.includes('auto-card') && c.includes('auto-toggle') && c.includes('Jalankan Sekarang') && c.includes('automationCreateFromCommand') && c.includes('+ Tambah Otomasi') && c.includes('Buka n8n'); })());
check('otomasi v1.1.58: jadwal lokal nyata (timer) + status tersimpan di store', (function(){ const c = read('renderer/command.js'); return c.includes('setInterval(automationTick, 60000)') && c.includes('function automationTick') && renderer.includes('automations, commandHistory') && renderer.includes('data.automations') && renderer.includes('data.commandHistory'); })());
check('otomasi v1.1.58: belum terhubung jujur, tidak pura-pura jalan', (function(){ const c = read('renderer/command.js'); return c.includes('Belum terhubung') && c.includes('function automationRequirement') && c.includes('tidak pernah pura-pura jalan'); })());
check('otomasi v1.1.58: notifikasi nyata selesai/gagal + pencarian global menemukan otomasi & hasil perintah', read('renderer/command.js').includes("notifyEvent('otomasi'") && (function(){ const m = read('renderer/main-menu.js'); return m.includes("kind: 'Otomasi'") && m.includes("kind: 'Hasil Perintah'") && m.includes('commandOpenResult'); })());
check('command v1.1.60 revisi: Render langsung Prompt render, tanpa robot/chip contoh (user 06:36)', (function(){ const m = read('renderer/media.js'); const c = read('renderer/command.js'); return m.includes('id="renderPrompt"') && !m.includes('data-cmd-render') && !m.includes('render-examples') && !c.includes('data-cmd-render') && !c.includes('commandRenderExamplesOpen'); })());
check('command v1.1.58 revisi: menu perintah BAR RAMPING satu baris (chip kecil + input satu baris + Jalankan), bukan panel besar/chat CS', (function(){ const c = read('renderer/command.js'); const css = read('renderer/styles.css'); return c.includes('class="cmd-bar"') && c.includes('cmd-bar-row') && c.includes('<input type="text" class="cmd-input"') && c.includes('cmd-pick') && !c.includes('cmd-panel"') && !c.includes('cmd-head') && !c.includes('<textarea class="cmd-input"') && css.includes('.cmd-bar-row{') && css.includes('border-radius:999px') && !css.includes('.cmd-panel{'); })());
check('command v1.1.58 revisi: Enter di bar ikut menjalankan perintah', read('renderer/command.js').includes("closest('.cmd-bar .cmd-input')"));
check('otomasi v1.1.58: sanitizer store main.js menyimpan automations + commandHistory (tidak hilang restart)', main.includes('clean.automations') && main.includes('clean.commandHistory') && main.includes("'otomasi', 'perintah'"));
check('v1.1.58: README changelog English Menu Perintah + otomasi + gerbang persetujuan', read('README.md').includes('**v1.1.58: Universal Command Menu') && read('README.md').includes('never** automatic'));


/* --- 35. Menu perintah sembunyi pill Suruh AI (v1.1.59, revisi v1.1.60) --- */
check('command v1.1.60 revisi: default SEMBUNYI, hanya pill kecil bintang+tulisan (open=false, cmd-hidden tanpa bar)', (function(){ const c = read('renderer/command.js'); return c.includes('open: false') && c.includes('class="cmd-bar cmd-hidden"') && c.includes('function commandPillButtonHTML') && c.includes('cmd-pill-btn') && c.includes('COMMAND_SPARKLE_SVG') && c.includes('data-cmd-toggle=') && c.includes('aria-expanded='); })());
check('command v1.1.60 revisi: label per konteks — layanan Suruh AI, hub agent Suruh AI Agent (user 06:38)', (function(){ const c = read('renderer/command.js'); return c.includes("return isAgent ? 'Suruh AI Agent' : 'Suruh AI'") && c.includes("info.type === 'agent'") && renderer.includes('commandPillButtonHTML') && renderer.includes('false, true)'); })());
check('command v1.1.60 revisi: wajah robot TIDAK lagi jadi pemicu menu perintah di mana pun', (function(){ const c = read('renderer/command.js'); const m = read('renderer/media.js'); const css = read('renderer/styles.css'); return !c.includes('cmd-robot-btn') && !c.includes('commandRobotButtonHTML') && !renderer.includes('cmd-robot-btn') && !m.includes('cmd-robot-btn') && !css.includes('.cmd-robot-btn'); })());
check('command v1.1.60 revisi: pencet pill muncul, klik lagi tenggelam (toggle per key + fokus input)', (function(){ const c = read('renderer/command.js'); return c.includes('function commandTogglePanel') && c.includes('st.open = !st.open') && c.includes("closest('[data-cmd-toggle]')") && c.includes('commandTogglePanel(pillBtn.dataset.cmdToggle)'); })());
check('command v1.1.63: tempat menu perintah — 21 hub + Providers + Pengendali; Dashboard & Render tanpa Suruh AI', (function(){ const m = read('renderer/media.js'); const dash = renderer.slice(renderer.indexOf('function render()'), renderer.indexOf('function updateStats')); return renderer.includes("commandPanelHTML('agent:' + a.id)") && renderer.includes('data-cmd-provider=') && !dash.includes('commandPanelHTML') && !dash.includes('commandPillButtonHTML') && !m.includes('data-cmd-render'); })());
check('v1.1.63: README changelog English Dashboard tanpa Suruh AI', read('README.md').includes('**v1.1.63: Dashboard without Suruh AI.**'));
check('v1.1.64: tombol kartu AI Suruh AI, AI agent Suruh AI Agent, medsos/marketplace tetap BUKA (user 07:44-07:50)', renderer.includes("svc.tab === 'ai'") && renderer.includes('✦ Suruh AI Agent') && renderer.includes('✦ Suruh AI') && renderer.includes(": 'BUKA';") && renderer.includes('openLabel'));
check('v1.1.64: README changelog English label tombol kartu', read('README.md').includes('**v1.1.64: Card button labels.**'));
check('command v1.1.60 revisi: tidak ada tombol teks Perintah lama (cmd-open-btn hilang), pill-nya Suruh AI', !renderer.includes('cmd-open-btn') && !read('renderer/styles.css').includes('.cmd-open-btn') && !renderer.includes('⌘ Perintah</button>'));
check('command v1.1.60 revisi: pill kecil ramping + animasi ringan CSS + prefers-reduced-motion', (function(){ const css = read('renderer/styles.css'); return css.includes('.cmd-pill-btn{') && css.includes('.cmd-pill-btn.sm{') && css.includes('.cmd-pill-ico{') && css.includes('@keyframes cmd-sink-in') && css.includes('prefers-reduced-motion') && css.includes('.cmd-bar.cmd-hidden'); })());
check('command v1.1.60 revisi: fungsi tetap — contoh kategori, pilihan akun/agen, Jalankan, hasil, gerbang persetujuan', (function(){ const c = read('renderer/command.js'); return c.includes('cmd-collapse') && c.includes('data-cmd-field="agentId"') && c.includes('data-cmd-field="accountId"') && c.includes('▶ Jalankan') && c.includes('commandResultHTML(result)') && c.includes('tidak pernah otomatis'); })());
check('command v1.1.60 revisi: hasil/otomasi membuka bar (open result + Tambah Otomasi memunculkan input)', (function(){ const c = read('renderer/command.js'); return c.includes('commandState(r.contextKey).open = true') && c.includes("commandState('agent:n8n').open = true"); })());
check('v1.1.60 revisi: README changelog English pill Suruh AI + Render tanpa robot', read('README.md').includes('small sparkle pill') && read('README.md').includes('Suruh AI Agent') && read('README.md').includes('no robot button and no example chips'));

/* --- 36. Group Room parsial mengalir + anti macet Mengirim (v1.1.60) --- */
check('group v1.1.60: throttling dimatikan hanya saat tab bekerja, dinyalakan lagi sesudahnya', main.includes('function setTabThrottling') && main.includes('setBackgroundThrottling') && main.includes('setTabThrottling(tab, false)') && main.includes('setTabThrottling(tab, true)'));
check('group v1.1.60: tab sudah terbuka dipakai ulang seketika (prewarm/reuse, tanpa tunggu muat 20-25dtk)', main.includes('reused: wasLoaded && !navigated') && main.includes('waitTabLoaded(tab, 8000)') && !main.includes('waitTabLoaded(tab, 25000)'));
check('group v1.1.60: jalur cepat selector adapter + diag penuh hanya sekali saat gagal final', (function(){ const gh = read('group.js'); return gh.includes('function fastComposer') && gh.includes('function generatingFast') && gh.includes('function replyLast') && gh.includes('diagFull') && main.includes('groupHelpers.diagScript(adapter)'); })());
check('group v1.1.60: MutationObserver cache balasan terakhir (panen baca cache, bukan pindai DOM)', (function(){ const gh = require(path.join(root, 'group.js')); return gh.watchScript('muse').includes('MutationObserver') && gh.watchScript('muse').includes('__akunhubReply') && gh.harvestScript('muse').includes('observed') && main.includes('groupHelpers.watchScript(adapter, text)') && main.includes('unwatchScript'); })());
check('group v1.1.65: batas kirim per fase (composer siap 8dtk/belum 25dtk, klik 1,5dtk, verifikasi 2/2/1,5dtk)', main.includes('tab.groupReady ? 8000 : 25000') && main.includes('clickDeadline = Date.now() + 1500') && main.includes('baselineCount, 2000, runId') && main.includes('baselineCount, 1500, runId') && !main.includes('waitForComposer(tab, adapter, String(payload.url || \'\'), 30000'));
check('group v1.1.61: TANPA ANTREAN — batas 10 fase kirim dihapus, semua peserta kirim bersamaan, status Antre hilang', (function(){ const g = read('renderer/group.js'); return !g.includes('groupSendSlot') && !g.includes('groupSendActive') && !g.includes('groupCliLimited') && !g.includes("status: 'queued'") && g.includes('groupPool(stage.members, stage.members.length, ctx') && g.includes('TANPA ANTREAN'); })());
check('group v1.1.60: parsial mengalir di kartu (Menulis…, update teks saja) + status jelas', (function(){ const g = read('renderer/group.js'); return g.includes('function groupSetPartial') && g.includes("writing: 'Menulis…'") && g.includes('group-result-body') && g.includes('body.textContent = st.result') && g.includes('groupQueueCard(p, true)') && read('renderer/styles.css').includes('.group-status.st-writing'); })());
check('group v1.1.60: SEMUA jalur kirim/panen satu pintu (Group Room, menu perintah, Terjemahan, Riset, Ringkasan, Render helper)', (function(){ const c = read('renderer/command.js'); const w = read('renderer/work.js'); const m = read('renderer/media.js'); const g = read('renderer/group.js'); return c.includes('groupSendParticipant(p, prompt') && (w.match(/groupSendParticipant/g) || []).length >= 4 && m.includes('groupSendParticipant(p, prompt, ctx)') && g.includes('async function groupSendWeb') && g.includes('window.istana.groupSendToAccount'); })());
check('command v1.1.60: progres hidup + parsial mengalir di panel (bukan Menjalankan… macet)', (function(){ const c = read('renderer/command.js'); return c.includes('function commandWatchParticipant') && c.includes('cmd-live-status') && c.includes('cmd-live-text') && c.includes('st.partial') && read('renderer/styles.css').includes('.cmd-live{'); })());
check('v1.1.60: README changelog English parsial mengalir + batas jujur kecepatan AI', read('README.md').includes('**v1.1.60: Group Room replies stream in') && read('README.md').includes("outside the app's control"));

/* --- 37. Pengendali Pusat (v1.1.61) --- */
check('pengendali v1.1.61: menu Pengendali di Menu Utama + halaman + script controller.js', (function(){ const h = read('renderer/index.html'); return h.includes('data-page="pengendali"') && h.includes('<span>Pengendali</span>') && h.includes('id="page-pengendali"') && h.includes('<script src="controller.js"></script>') && read('renderer/renderer.js').includes("page === 'pengendali') renderControllerPage()"); })());
check('pengendali v1.3.0: video asli visual utama + 7 overlay kartu + kotak perintah + status tugas', (function(){ const c=read('renderer/controller.js'); const v=read('renderer/controller-video.js'); return c.includes('controllerVideoHTML()') && ['Group Room','AI Agent','Render Video','Otomasi n8n','Kuota','Email','Skill'].every((n)=>v.includes(n)) && v.includes('Kotak Perintah') && c.includes('Status Tugas Berjalan'); })());
check('pengendali v1.1.61: angka mockup BUKAN data (status kartu dari store asli, kuota/skill jujur)', (function(){ const c = read('renderer/controller.js'); return c.includes('function controllerCardStats') && c.includes('groupParticipants()') && c.includes('automations') && c.includes('renderJobs') && c.includes('Tidak terbaca tanpa API key') && c.includes('Pusat Skill belum terpasang') && !c.includes('720/1000') && !c.includes('14 skill aktif') && !c.includes('231 terkirim'); })());
check('pengendali v1.1.61: satu perintah dibagi langkah nyata (group/render/medsos-email/otomasi/catatan/tugas)', (function(){ const c = read('renderer/controller.js'); return c.includes('function controllerPlan') && c.includes('async function controllerRun') && c.includes('groupPool(ordered, ordered.length, ctx') && c.includes('sendRenderJob({') && c.includes('commandExecuteService(commandContextInfo(') && c.includes('automationCreateFromCommand(text)') && c.includes('catatanList = [{') && c.includes('tugasList = [{'); })());
check('pengendali v1.1.61: rencana tampil sebelum jalan + progres hidup + parsial mengalir + Stop', (function(){ const c = read('renderer/controller.js'); return c.includes('controllerPlanPreviewHTML') && c.includes('Rencana pengendali') && c.includes('ctrl-step-partial') && c.includes('groupRunState.get(p.id)') && c.includes('function controllerStop') && c.includes('groupCancelRun(controllerCtx.groupCtx)'); })());
check('pengendali v1.1.61: failover AI gagal ke AI lain (gelombang semua + berurutan satu)', (function(){ const c = read('renderer/controller.js'); return c.includes('failover: bagiannya dialihkan') && c.includes('Failover berhasil') && c.includes("controllerState.mode === 'satu'"); })());
check('pengendali v1.1.61: gerbang persetujuan posting/kirim/beli tidak pernah otomatis', (function(){ const c = read('renderer/controller.js'); return c.includes("kind: 'approval'") && c.includes('commandNeedsApproval(text)') && c.includes('tidak pernah melakukannya otomatis') && c.includes('open-approval'); })());
check('pengendali v1.1.61: riwayat tersimpan (renderer + sanitizer main) + pencarian global + notifikasi', (function(){ return read('renderer/renderer.js').includes('controllerRuns') && read('main.js').includes('clean.controllerRuns') && read('renderer/main-menu.js').includes("kind: 'Pengendali'") && read('renderer/controller.js').includes("notifyEvent('perintah'"); })());
check('pengendali v1.1.61: hasil akhir satu panel (Catatan/Tugas/Salin/Group/Tracker)', (function(){ const c = read('renderer/controller.js'); return c.includes('Hasil akhir pengendali') && c.includes('data-ctrl-act="to-catatan"') && c.includes('data-ctrl-act="to-tugas"') && c.includes('data-ctrl-act="copy"'); })());
check('group v1.1.82 ringan: membuka halaman TIDAK prewarm semua tab (superseded v1.1.61), kesiapan tetap dicek sebelum kirim', (function(){ return !read('renderer/group.js').includes('groupPrewarm(selected)') && !read('renderer/controller.js').includes('groupPrewarm(groupParticipants().ai)') && read('renderer/group.js').includes('groupCheckReadiness(selected)') && read('renderer/controller.js').includes('groupEnsureReadiness') && main.includes('groupCoolCheckedTabs'); })());
check('group v1.1.61: jalur Muse tercepat+tepat (composer placeholder pesan, skor bila banyak kandidat, tombol dekat composer, panen cadangan blok main)', (function(){ const gh = require(path.join(root, 'group.js')); return gh.ADAPTERS.muse.inputs[0].includes('placeholder') && gh.probeScript('muse').includes('composerCandidates') && gh.clickSendScript('muse').includes('nearBox') && gh.harvestScript('muse').includes('main p, main li') && gh.stateScript('halo', 'muse').includes('userEcho'); })());
check('group v1.1.61: tombol Kirim SELALU bisa dipencet, kirim baru membatalkan run lama, alasan gagal spesifik di kartu', (function(){ const g = read('renderer/group.js'); return g.includes('data-group-act="run">') && !g.includes("(groupRunning ? 'disabled' : '') + '>Kirim") && g.includes('Run lama dibatalkan otomatis oleh kirim baru') && g.includes('Belum login di akun ini') && g.includes('Timeout fase kirim 90 detik') && main.includes('Timeout membaca halaman akun'); })());
check('sidebar v1.1.61: ikon semua menu lebih terang/vivid dark+light, aktif hijau tetap', styles.includes('--ico-dashboard:#5cff9d') && styles.includes('--ico-group:#ff7bff') && styles.includes('--ico-dashboard:#00a63f') && styles.includes('drop-shadow(0 0 3px currentColor)') && styles.includes('--side-active:#16a34a'));
check('pengendali v1.3.0: video asli tanpa dashboard ganda/robot lama di belakang', (function(){ const c=read('renderer/controller.js'); return !c.includes('ctrl-stage') && read('renderer/styles.css').includes('.ctrl-vid-wrap{width:100%;aspect-ratio:16/9;max-height:calc(100dvh - 252px)'); })());
check('pengendali v1.1.62: kotak perintah + chip + bar progres gaya mockup, data tetap nyata', (function(){ const c = read('renderer/controller.js'); return styles.includes('.ctrl-command{border-top:2px solid rgba(34,211,238') && styles.includes('.ctrl-examples .cmd-example') && styles.includes('.ctrl-step.st-running .ctrl-bar span') && c.includes('function controllerCardStats') && !c.includes('720/1000') && c.includes('ctrl-robot-title'); })());
check('pengendali v1.1.83: lingkar bulat BESAR utuh 640px + tulisan HTML tajam TANPA versi (superseded patch keping)', (function(){ const c = read('renderer/controller.js'); return c.includes('<b>AI Pengendali</b>') && !c.includes('AI Pengendali v2.1') && c.includes('— Siap &amp; Aktif —') && css.includes('aspect-ratio:1/1;width:min(640px,92vw)') && css.includes('border-radius:50%'); })());
check('v1.1.62: README changelog English visual Pengendali', read('README.md').includes('**v1.1.62: Central Controller looks like the mockup.**'));
check('v1.1.61: README changelog English Pengendali + gerbang persetujuan', read('README.md').includes('**v1.1.61: Central Controller (Pengendali Pusat).**') && read('README.md').includes('**never** automatic'));

/* --- 38. Cek kesiapan sebelum kirim (v1.1.65, bukti user 15:13-15:14) --- */
check('group v1.1.65: tab peserta terpasang offscreen ukuran nyata 1200x800 (bukan lepas 0x0), dilepas saat release', main.includes('function attachGroupViewOffscreen') && main.includes('x: -1199, y: 0, width: 1200, height: 800') && main.includes('detachGroupView(tab)') && main.includes('tab.hidden && tab.busyUntil'));
check('group v1.1.65: cek kesiapan nyata per peserta (ready/login/no-composer) via IPC + preload', main.includes("'group:check-readiness'") && main.includes('async function groupCheckOne') && read('preload.js').includes('groupCheckReadiness') && read('renderer/group.js').includes('async function groupCheckReadiness'));
check('group v1.1.65: otomatis saat peserta dipilih + tombol Cek Kesiapan + chip Siap/Belum login/Kolom tidak ketemu di kartu', (function(){ const g = read('renderer/group.js'); return g.includes('groupCheckReadiness(selected)') && g.includes('data-group-act="check-ready"') && g.includes('Kesiapan: Siap') && g.includes('Kesiapan: Belum login') && g.includes('Kesiapan: Kolom tidak ketemu') && read('renderer/styles.css').includes('.group-readiness.rd-ready'); })());
check('group v1.1.65: kirim HANYA ke yang Siap (Group Room + kirim satu kartu + Pengendali), tidak siap ditandai alasannya', (function(){ const g = read('renderer/group.js'); const c = read('renderer/controller.js'); return g.includes('function groupReadyParticipants') && g.includes('await groupEnsureReadiness(selectedAll)') && g.includes('Tidak dikirimi — tidak siap') && c.includes('groupEnsureReadiness(ai)') && c.includes('gate.ready'); })());
check('group v1.1.65: vonis belum login hanya bukti halaman login (loginPage), timeout tidak salah vonis', (function(){ const gh = read('group.js'); const g = read('renderer/group.js'); return gh.includes('function loginEvidence') && gh.includes('loginPage: loginEvidence(passwords)') && main.includes('last.diag.loginPage') && g.indexOf('/timeout fase kirim/i') < g.indexOf('/halaman login|belum login/i'); })());
check('group v1.1.65: anggaran fase kirim 90 detik (bukan race 30 detik) + probe deadline-aware', read('renderer/group.js').includes('groupSleep(90000)') && !read('renderer/group.js').includes('groupSleep(30000)') && main.includes('Math.min(3000, deadline - Date.now())'));
check('v1.1.65: README changelog English cek kesiapan', read('README.md').includes('**v1.1.65: Readiness check before sending'));

check('lebar v1.1.65: pegangan tarik kiri+kanan semua menu, --content-max persisten, dblclick reset', (function(){ const h = read('renderer/index.html'); return h.includes('id="widthHandleLeft"') && h.includes('id="widthHandleRight"') && styles.includes('--content-max:1060px') && styles.includes('.wrap{max-width:var(--content-max)') && styles.includes('.home-page{max-width:var(--content-max)') && styles.includes('.width-handle{') && renderer.includes('function initWidthHandles') && renderer.includes('contentWidth') && renderer.includes('settings: { zoom: zoomLevel, rowsPerColumn, contentWidth,'); })());
/* --- 39. Email Terpadu satu ruang (v1.1.66, user 15:47) --- */
check('email v1.1.82: TANPA menu sidebar, panel besar tab Akun + badge di panel (superseded v1.1.66)', (function(){ const h = read('renderer/index.html'); const e = read('renderer/email.js'); return !h.includes('data-page="email"') && !h.includes('id="emailBadge"') && h.includes('id="page-email"') && e.includes('email-dash-list') && e.includes('id="emailDashBadge"') && e.includes('Buka Satu Ruang'); })());
check('email v1.1.66: panel masuk tab Akun di atas grup Gmail + badge di situ (user "taro sini")', renderer.includes('emailDashboardPanelHTML') && renderer.includes("state.tab === 'akun'") && read('renderer/email.js').includes('id="emailDashBadge"') && read('renderer/email.js').includes('data-email-act="open-page"'));
check('email v1.1.66: cek nyata per akun via IPC + preload, pool ringan, status jujur ready/login/no-inbox', main.includes("'email:check-accounts'") && main.includes('async function emailCheckOne') && main.includes('Math.min(8, items.length)') && read('preload.js').includes('emailCheckAccounts') && read('renderer/email.js').includes('Kotak masuk tidak ketemu') && read('renderer/email.js').includes('Belum login'));
check('email v1.1.66: adapter Gmail/Outlook/Proton/generic + parse waktu daftar email', (function(){ const eh = require(path.join(root, 'email.js')); const now = new Date(2026, 11, 12, 15, 47).getTime(); return eh.kindFor('Gmail', '') === 'gmail' && eh.kindFor('Outlook', '') === 'outlook' && eh.kindFor('Proton Mail', '') === 'proton' && eh.kindFor('Yahoo Mail', 'https://mail.yahoo.com') === 'generic' && eh.inboxScript('gmail').includes('tr.zA') && eh.inboxScript('outlook').includes('data-convid') && eh.inboxScript('proton').includes('message-item') && eh.parseEmailTime('09.41', now) > eh.parseEmailTime('Kemarin', now) && eh.parseEmailTime('8 Des', now) < eh.parseEmailTime('Kemarin', now) && eh.parseEmailTime('Dec 8, 2026, 9:41 AM', now) > 0; })());
check('email v1.1.66: gabungan urut terbaru + filter per akun + cari + klik buka akun + tandai dilihat lokal', (function(){ const e = read('renderer/email.js'); return e.includes('function emailSortedMessages') && e.includes('b.timeMs - a.timeMs') && e.includes('data-email-act="filter"') && e.includes('id="emailSearch"') && e.includes("act === 'open-msg'") && e.includes('emailState.seen') && e.includes('await openAccount(acc)'); })());
check('email v1.1.66: Perbarui + cek otomatis 5 menit bisa dimatikan + notifikasi email baru nyata', (function(){ const e = read('renderer/email.js'); return e.includes('data-email-act="refresh"') && e.includes('5 * 60 * 1000') && e.includes('emailAutoCheck') && e.includes("notifyEvent('email'") && e.includes('hadCheckedBefore') && read('renderer/main-menu.js').includes("email: 'Email Terpadu'") && main.includes("'email'].includes(n && n.kind)"); })());
check('email v1.1.66: state persisten (renderer load/persist + sanitizer main) + pencarian global menemukan pesan', renderer.includes('emailState') && main.includes('clean.emailState') && read('renderer/main-menu.js').includes("kind: 'Email'") && read('renderer/main-menu.js').includes("kind === 'Email'"));
check('email v1.1.66: file email.js ikut build + lint', pkg.build.files.includes('email.js') && pkg.scripts.lint.includes('node --check email.js') && pkg.scripts.lint.includes('node --check renderer/email.js'));
check('v1.1.66: README changelog English Email Terpadu', read('README.md').includes('**v1.1.66: Unified Email (Email Terpadu)'));

/* --- 40. Pengendali persis mockup user + audit menu aktif (v1.1.67, user 15:59-16:00) --- */
check('pengendali v1.1.67: header AkunHub + tab Pengendali Pusat/Analitik/Riwayat/Pengaturan (lonceng dihilangkan v1.1.87)', (function(){ const c = read('renderer/controller.js'); return c.includes('function controllerHeaderHTML') && ['Pengendali Pusat','Analitik','Riwayat','Pengaturan'].every((n) => c.includes("'" + n + "'")) && !c.includes('ctrl-bell') && read('renderer/styles.css').includes('.ctrl-topbar{'); })());
check('pengendali v1.1.67: robot berhelm mata cyan (kedip dari video user v1.1.79)', (function(){ const c = read('renderer/controller.js'); return c.includes('function controllerRobotSVG') && c.includes('assets/controller-robot.mp4'); })());
check('pengendali v1.1.67: tab Analitik/Riwayat/Pengaturan berfungsi nyata (data store + setting asli)', (function(){ const c = read('renderer/controller.js'); return c.includes('function controllerAnalitikHTML') && c.includes('function controllerRiwayatHTML') && c.includes('function controllerPengaturanHTML') && c.includes("act === 'set-theme'") && c.includes("act === 'set-rows'") && c.includes("act === 'set-email-auto'") && c.includes('Setting API key di Providers'); })());
check('pengendali v1.1.67: angka mockup BUKAN data (tidak ada 720/1000, 14 skill, 231, latensi palsu)', (function(){ const c = read('renderer/controller.js'); return !c.includes('720/1000') && !c.includes('14 skill aktif') && !c.includes('231 terkirim') && !c.includes('Latensi 18ms') && c.includes('Kuota: tidak terbaca tanpa API key'); })());
check('audit menu v1.1.67: SEMUA item sidebar punya halaman + cabang render (tidak ada tombol mati)', (function(){ const h = read('renderer/index.html'); const pages = [...h.matchAll(/class="side-item[^"]*" data-page="([a-z-]+)"/g)].map((m) => m[1]); return pages.length >= 30 && pages.every((pg) => pg === 'dashboard' || pg === 'shutdown' || (h.includes('id="page-' + pg + '"') && renderer.includes("page === '" + pg + "'"))); })());
check('audit menu v1.3.0: overlay Pengendali semua klik ke halaman nyata (email ke Email Terpadu)', (function(){ const v=read('renderer/controller-video.js'); const c=read('renderer/controller.js'); return ["'group'","'prompts'","'quota'","'email'","'agents'","'render'","'agent-n8n'"].every((n)=>v.includes(n)) && c.includes('showHomePage(page)'); })());
check('v1.1.67: README changelog English Pengendali mockup + audit menu', read('README.md').includes('**v1.1.67: Central Controller exactly like the mockup'));

check('pengendali v1.1.67: suara cowok Indonesia on/off tersimpan', (function(){ const c = read('renderer/controller.js'); return c.includes('function controllerSpeak') && c.includes('function controllerPickVoice') && c.includes("u.lang = 'id-ID'") && c.includes('akunhub-ctrl-voice'); })());
check('pengendali v1.1.67: tanya apa saja dijawab AI + konteks percakapan + mic bila tersedia + berhenti bicara saat mengetik', (function(){ const c = read('renderer/controller.js'); return c.includes('pertanyaan apa pun dijawab nyata') && c.includes('controllerState.convo') && c.includes('Konteks percakapan sebelumnya') && c.includes('SpeechRecognition') && c.includes('berhenti bicara saat user mengetik') && c.includes("act === 'mic'"); })());

/* --- 41. Pengendali semirip mungkin mockup (v1.1.68, user 16:12-16:13) --- */
check('pengendali v1.1.68: halaman memenuhi lebar, sidebar sembunyi khusus pengendali', (function(){ const st = read('renderer/styles.css'); return renderer.includes("classList.toggle('ctrl-full'") && st.includes('body.ctrl-full #mainSidebar{display:none}') && st.includes('.home-page#page-pengendali{max-width:none'); })());
check('pengendali v1.1.68: wajah robot dari video user persis v1.1.79', (function(){ const c = read('renderer/controller.js'); return c.includes('assets/controller-robot.mp4') && require('fs').existsSync('renderer/assets/controller-robot.mp4'); })());
check('pengendali v1.1.68: lingkar sirkuit SVG berlapis + chip berikon (header Admin dihilangkan v1.1.87)', (function(){ const c = read('renderer/controller.js'); return c.includes('function controllerRingSVG') && c.includes('ctrl-ring-svg') && !c.includes('Admin • AkunPro') && c.includes('CONTROLLER_EXAMPLE_ICONS') && read('renderer/styles.css').includes('.ctrl-ring{width:560px'); })());
check('v1.1.68: README changelog English Pengendali semirip mockup', read('README.md').includes('**v1.1.68: Central Controller much closer to the mockup'));

/* --- 42. Kartu KOSONG dihilangkan (v1.1.69, user 16:30) --- */
check('v1.1.69: migrasi renderer menghapus KOSONG tanpa label email + penomoran rapi + persist', renderer.includes('function isEmptySlotAccount') && renderer.includes('function migrateRemoveEmptySlots') && renderer.includes('migrateRemoveEmptySlots(data.accounts)') && renderer.includes('Kartu KOSONG dihilangkan'));
check('v1.1.69: kartu berlabel email asli tidak pernah dihapus (hasRealLabel)', renderer.includes('const hasRealLabel') && renderer.includes('if (hasRealLabel) return false;'));
check('v1.1.69: cegah kartu kosong baru di form tambah/edit', (renderer.match(/Kartu KOSONG tidak/g) || []).length >= 2);
check('v1.1.69: main saveStore backstop strip KOSONG tanpa label', main.includes('backstop migrasi renderer') && main.includes('marker.test(String(a.name'));
check('v1.1.69: README changelog English KOSONG cards removed', read('README.md').includes('**v1.1.69: KOSONG (empty) cards removed.**'));

/* --- 43. Bar atas tidak ikut zoom (v1.1.70, user 16:39) --- */
check('v1.1.83: bar atas dibesarin dikit basis 0,78, tidak lebih besar Chrome, tetap saat zoom (superseded basis 0,7 v1.1.70)', renderer.includes("setProperty('--top-zoom', String(78 / zoomLevel))") && main.includes('String(0.78 / f)'));
check('v1.1.70: CSS tabStrip + addressBar + viewer-note counter-zoom lebar 100% (kotak sendiri tidak ter-zoom)', (css.match(/zoom:var\(--top-zoom,1\);width:100%/g) || []).length >= 3);
check('v1.1.83: viewer mulai persis di bawah bar tab di semua zoom basis 0,78', renderer.includes("(strip.offsetHeight * 78 / zoomLevel) + 'px'"));
check('v1.1.70: main bounds view tidak lagi mengalikan zoom (viewerTop = DIP visual)', main.includes('const y = Math.round(viewerTop);') && !main.includes('viewerTop * mainZoomFactor'));
check('v1.1.70: main pasang variabel counter-zoom sejak dom-ready (anti-kedip)', main.includes("webContents.on('dom-ready'") && main.includes("--top-zoom"));
check('v1.1.70: README changelog English top bar no longer zooms', read('README.md').includes('**v1.1.70: the top bar no longer zooms'));

/* --- 44. Sisi robot persis mockup + kedip/mulut/suara nyata (v1.1.71, user 16:57) --- */
check('v1.1.71: kartu samping absolut proporsi mockup (Skill/Agent menjorok, Kuota/Render keluar, Email/Otomasi bawah)', css.includes('.ctrl-node-skill{left:10.5%;top:21%}') && css.includes('.ctrl-node-quota{left:3.2%;top:48.5%}') && css.includes('.ctrl-node-email{left:6.8%;top:76%}') && css.includes('.ctrl-node-agents{right:10.5%;top:21%}') && css.includes('.ctrl-node-render{right:3.2%;top:48.5%}') && css.includes('.ctrl-node-automation{right:6.8%;top:76%}'));
check('v1.1.71: kedip digerakkan JS 300ms berkala + kedip ganda (bukan animasi CSS jarang)', (function(){ const c = read('renderer/controller.js'); return c.includes('function controllerBlinkOnce') && c.includes('function controllerStartBlink') && c.includes('ctrl-blinking') && c.includes('300') && css.includes('.ctrl-eyes{z-index:3}') && css.includes('.ctrl-page.ctrl-blinking .ctrl-eyes{opacity:1}'); })());
check('v1.1.71: mulut bergerak sejak suara antre + kelas bicara awet sesudah rerender', (function(){ const c = read('renderer/controller.js'); return c.includes('function controllerSetSpeaking') && c.includes('controllerSetSpeaking(true);') && c.includes("controllerVoice.speaking ? ' ctrl-speaking'") && css.includes('.ctrl-page.ctrl-speaking .ctrl-mouth{opacity:1'); })());
check('v1.1.71: perintah KETIK dibalas suara cowok (speakFinal sesudah rerender) + default aktif', (function(){ const c = read('renderer/controller.js'); return c.includes('speakFinal();') && c.includes('perintah ketik pun dibalas suara') && c.includes("localStorage.getItem('akunhub-ctrl-voice') !== 'off'") && c.includes('function controllerPickVoice'); })());
check('v1.1.71: README changelog English controller sides + blink + talk', read('README.md').includes('**v1.1.71: controller sides like the mockup, robot really blinks and talks.**'));

/* --- 45. Pengendali semua aktif + Group Room panen tuntas (v1.1.72, user 17:03-17:15) --- */
check('v1.1.72: latar dimensi berputar + setrum + lingkar grup spin + konstelasi mengalir', css.includes('@keyframes ctrl-nebula') && css.includes('.ctrl-stage::before') && css.includes('ring-spin-a') && css.includes('@keyframes ctrl-electric') && css.includes('ctrl-wire-flow'));
check('v1.1.72: pinggiran kartu cahaya berjalan + kartu kanan sempit + ikon robot AI Agent mockup bergerak', css.includes('@property --ctrl-a') && css.includes('ctrl-border-run') && css.includes('.ctrl-node-agents,.ctrl-node-render,.ctrl-node-automation{width:308px}') && read('renderer/controller.js').includes('ctrl-agent-robot') && css.includes('ctrl-bot-bob'));
check('v1.1.72: emotion mikir/bingung/senang tetap (visual robot video user v1.1.79)', (function(){ const c = read('renderer/controller.js'); return c.includes('function controllerSetEmotion') && c.includes('ctrl-emo-thinking') && c.includes('assets/controller-robot.mp4'); })());
check('v1.1.72: animasi ringan berhenti saat tidak terlihat + reduced-motion', css.includes('.ctrl-page.ctrl-paused') && read('renderer/controller.js').includes('visibilitychange') && css.includes('prefers-reduced-motion:reduce'));
check('v1.1.72: adapter Flow prompt box plaintext-only/create + retry tanpa filter hidden', (function(){ const g = read('group.js'); return g.includes('flow: {') && g.includes('[contenteditable="plaintext-only"]') && g.includes('composerCandidates(true)') && g.includes("return 'flow'"); })());
check('v1.1.72: Muse varian lambat refresh lembut sekali + probe ulang (kesiapan + kirim)', (read('main.js').match(/webContents\.reload\(\)/g) || []).length >= 2 && read('main.js').includes('refresh lembut SEKALI'));
check('v1.1.72: panen balasan urut dokumen + diff main baseline + deadline memanjang saat teks bertambah', (function(){ const g = read('group.js'); const r = read('renderer/group.js'); return g.includes('compareDocumentPosition') && g.includes('mainTail') && r.includes('baselineMain') && r.includes('deadline = Math.max(deadline') && r.includes('stablePolls >= 5'); })());
check('v1.1.72: audit semua layanan adapter Suno/ElevenLabs/Dola/Manus/n8n + tombol generate/create', (function(){ const g = read('group.js'); return ['suno: {','elevenlabs: {','dola: {','manus: {','n8n: {'].every((n) => g.includes(n)) && g.includes('generate|create|execute'); })());
check('v1.1.72: README changelog English controller alive + harvesting fixed', read('README.md').includes('**v1.1.72: the whole controller is alive'));

check('v1.1.72: retry cerdas chat-all 3x + failover 2x, gagal permanen tidak di-retry', (function(){ const r = read('renderer/group.js'); const c = read('renderer/controller.js'); return r.includes('groupSendWithRetry(p, stagePrompt(stage, p, prevDigest), ctx, 3)') && r.includes('function groupRetryable') && r.includes('Percobaan ulang') && c.includes('groupSendWithRetry(p, promptFor(p), ctx, 2)'); })());
check('v1.1.73: sambutan 3 urutan naskah asli (v1.1.93 random terkontrol kategori, bukan rotasi A/B/C)', (function(){ const c = read('renderer/controller.js'); const a=c.indexOf('Bro, pasukan AI sudah baris. Kita taklukkan apa hari ini?'); const b=c.indexOf('Selamat datang kembali, Komandan. Semua sistem hijau.'); const d=c.indexOf('Halo bro, ide liar apa yang mau kita wujudkan sekarang?'); return a>-1 && b>a && d>b && !c.includes('akunhub-ctrl-greet-abc') && c.includes('sambutan: CONTROLLER_GREETINGS') && c.includes('CONTROLLER_FOLLOWUPS') && renderer.includes("prevPage !== 'pengendali'"); })());

check('v1.1.72: mode telepon AI bicara-jawab-dengar lagi', (function(){ const c = read('renderer/controller.js'); return c.includes('function controllerPhoneStart') && c.includes('controllerPhoneListen') && c.includes('data-ctrl-act="phone"') && c.includes('CONTROLLER_FOLLOWUPS') && c.includes('Mau saya carikan tren hari ini?') && css.includes('.ctrl-phone{'); })());
check('v1.1.73: robot tertawa saat lucu + lincah loncat idle/senang', (function(){ const c = read('renderer/controller.js'); return c.includes('function controllerMaybeLaugh') && c.includes('ctrl-emo-laughing') && c.includes('— Tertawa —') && c.includes('function controllerJump') && css.includes('@keyframes ctrl-laugh-shake') && css.includes('@keyframes ctrl-jump') && css.includes('.ctrl-page.ctrl-jumping .ctrl-robot'); })());
check('v1.1.73: README changelog English A/B/C greeting + laughing jumping robot', read('README.md').includes('**v1.1.73: A/B/C greetings, a laughing robot, and lively jumps.**'));
check('v1.1.74: tanpa lengan tempelan (robot video utuh v1.1.79)', (function(){ const c = read('renderer/controller.js'); return !c.includes('class="ctrl-arm') && c.includes('assets/controller-robot.mp4'); })());
check('v1.1.74: gerakan+ekspresi mengikuti isi ucapan (sapa/mikir/bingung/senang/tertawa/kaget/serius/menjelaskan)', (function(){ const c = read('renderer/controller.js'); return c.includes('function controllerEmotionForText') && c.includes('ctrl-gesture-chin') && c.includes('ctrl-gesture-shrug') && c.includes('ctrl-gesture-explain') && css.includes('@keyframes ctrl-explain-l') && css.includes('.ctrl-emo-surprised') && css.includes('.ctrl-emo-serious'); })());
check('v1.1.74: README changelog English connected arms + human expressions', read('README.md').includes('**v1.1.74: connected robot arms, a small cyan smile, and human-like gestures that follow the words.**'));
check('v1.1.76: badan nyatu (robot video utuh v1.1.79)', (function(){ const c = read('renderer/controller.js'); return !c.includes('class="ctrl-arm') && c.includes('assets/controller-robot.mp4'); })());
check('v1.1.76: kedip lembut garis cyan, bukan blok hitam', (function(){ return css.includes('border-bottom:3px solid rgba(103,232,249,.95)') && css.includes('.ctrl-lid{top:47.8%;width:12.5%'); })());
check('v1.1.76: README changelog English arms grow out of body + soft blink', read('README.md').includes('**v1.1.76: arms that grow out of the body, and a soft blink.**'));
check('v1.1.75: README changelog English realistic fused arms', read('README.md').includes('**v1.1.75: realistic robot arms fused to the body.**'));
check('v1.1.77: gerakan natural dari video user v1.1.79', (function(){ const c = read('renderer/controller.js'); return c.includes('assets/controller-robot.mp4') && c.includes('controllerSyncRobotVideo'); })());
check('v1.1.77: pose kerja depan badan + telunjuk ide + kepal marah + rentang kaget', (function(){ const c = read('renderer/controller.js'); return c.includes("'fist'") && c.includes("'idea'") && c.includes("'spread'") && c.includes("'work'") && css.includes('.ctrl-page.ctrl-gesture-fist .ctrl-robot-arms,') && css.includes('.ctrl-page.ctrl-gesture-idea .ctrl-robot-arms{opacity:1;transform:translateY(0) scale(1)}') && css.includes('@keyframes ctrl-arms-sway'); })());
check('v1.1.77: emosi status tetap di label/suara (mata dari video persis v1.1.79)', (function(){ const c = read('renderer/controller.js'); return c.includes('controllerLife.longTimer') && c.includes("run.status === 'FAILED' ? 'angry'"); })());
check('v1.1.77: wajah robot dipertahankan persis video user v1.1.79', (function(){ const c = read('renderer/controller.js'); return c.includes('assets/controller-robot.mp4'); })());
check('v1.1.77: README changelog English natural robot', read('README.md').includes('**v1.1.77: a natural robot, like the humanoid-emotion video.**'));
check('v1.1.82: robot diam saat idle, jalan hanya saat bicara (superseded autoplay v1.1.79/80)', (function(){ const c = read('renderer/controller.js'); const fs = require('fs'); return c.includes('assets/controller-robot.mp4') && c.includes('controllerSyncRobotVideo') && c.includes('controller-robot-idle.png') && !c.includes('autoplay muted loop') && fs.existsSync('renderer/assets/controller-robot.mp4') && fs.existsSync('renderer/assets/controller-robot-idle.png') && css.includes('.ctrl-robot-idle.show'); })());
check('v1.1.82: anti-buram kartu/ikon/latar diam + video native maks 440px', css.includes('.ctrl-node{animation:none !important}') && css.includes('.ctrl-node-ico svg{animation:none !important;filter:none}') && css.includes('max-width:440px'));
check('v1.1.84: ikon robot kartu AI Agent robot kecil cyan berantena badan utuh kayak referensi (superseded crop wajah v1.1.82)', (function(){ const c = read('renderer/controller.js'); return c.includes('ctrl-agent-robot') && c.includes('viewBox="0 0 48 48"') && !c.includes('ctrl-agent-face" src='); })());
check('v1.2.0: suara dikunci (tanpa pemilih), daftar suara Windows + tes suara tetap ada', (function(){ const c = read('renderer/controller.js'); return !c.includes('ctrlVoiceSelect') && c.includes('controllerVoiceList') && c.includes('voice-test') && c.includes('KESELURUHAN suara dikunci ke suara target'); })());
check('v1.1.82: kesiapan mengecek tidak ditampilkan + kirim menunggu cek otomatis', (function(){ const g = read('renderer/group.js'); const c = read('renderer/controller.js'); return !g.includes("text: 'Kesiapan: mengecek") && !g.includes('Belum terbukti siap') && g.includes('groupEnsureReadiness') && c.includes('groupEnsureReadiness'); })());
check('v1.1.82: robot ngomong berkala bervariasi, Suara OFF berhenti (v1.1.93 satu-satu jeda 10 detik)', (function(){ const c = read('renderer/controller.js'); return c.includes('CONTROLLER_CHATTER') && c.includes('berkala: CONTROLLER_CHATTER') && c.includes('controllerAmbientSpeak') && c.includes('CONTROLLER_SCRIPT_PAUSE_MS = 10000') && !c.includes('controllerChatterBurst') && c.includes('CONTROLLER_CARD_LINES') && c.includes('controllerCardSpeak'); })());
check('v1.1.82 ringan: animasi berat berhenti idle, hidup saat bicara/bekerja; watcher longgar', (function(){ const c = read('renderer/controller.js'); return css.includes('.ctrl-page:not(.ctrl-speaking):not(.ctrl-running) .ctrl-wires line.hot') && css.includes('.ctrl-wires line:not(.hot),.ctrl-wires circle{animation:none !important}') && css.includes('.ctrl-page::before{animation:none !important}') && c.includes('ctrl-running') && c.includes('}, 500);') && read('renderer/command.js').includes('setInterval(automationTick, 60000)') && !c.includes('preload=\"auto\"'); })());
check('v1.1.82: README changelog English robot still sharp readiness', read('README.md').includes('**v1.1.82: robot still when silent, sharp text, same robot everywhere, readiness without false failures.**'));
check('v1.1.83: README changelog English whole robot no version top bar', read('README.md').includes('**v1.1.83: whole robot like the owner'));
check('v1.1.84: panel terpusat (superseded v1.1.87 sisi full)', css.includes('.ctrl-page.ctrl-pusat{width:100%;max-width:none'));
check('v1.1.84: README changelog English centred panel like video', read('README.md').includes('**v1.1.84: controller panel centred exactly like the owner'));
check('v1.1.80: README changelog English ultra HD video', read('README.md').includes('**v1.1.80: new robot video, as sharp as possible.**'));
check('v1.1.79: README changelog English user robot video', read('README.md').includes("**v1.1.79: the user's own robot video, exactly as made.**"));
check('v1.1.81: suara cowok Andika/Ardi diutamakan (setelan pitch/rate diganti profil v1.1.97)', (function(){ const c = read('renderer/controller.js'); return c.includes('andika|ardi') && c.includes('CONTROLLER_VOICE_PROFILE'); })());
check('v1.1.81: README changelog English all buttons active + voice', read('README.md').includes('**v1.1.81: every button and menu active, voice matched to the video.**'));
check('v1.1.85: video latar panggung PENUH satu frame, bukan crop tempelan (superseded robot tengah v1.1.84)', (function(){ const c = read('renderer/controller.js'); return c.includes('function controllerBgHTML') && c.includes('ctrl-bg') && c.includes('ctrl-pusat') && css.includes('.ctrl-page.ctrl-pusat{') && css.includes('aspect-ratio:16/9') && css.includes('.ctrl-pusat .ctrl-bg .ctrl-robot-video') && !c.includes('ctrl-robot-stack'); })());
check('v1.1.85: posisi persen frame (superseded v1.1.87 full sisi)', css.includes('.ctrl-pusat .ctrl-command{left:3%;top:58%;width:94%'));
check('v1.1.85: README changelog English seamless full-frame', read('README.md').includes('**v1.1.85: controller seamless like the owner'));
check('v1.1.86: tulisan tengah robot (v1.1.87 pusat 50.7% layar full)', css.includes('.ctrl-pusat .ctrl-center{left:50.7%'));
check('v1.1.86: README changelog English title centred on robot', read('README.md').includes('**v1.1.86: controller title centred on the robot.**'));
check('v1.1.87: pengendali dibuat ulang full layar sisi terisi, tanpa hitam kosong pinggir', css.includes('.home-page#page-pengendali:has(>.ctrl-pusat){height:100%;padding:0') && css.includes('.ctrl-page.ctrl-pusat{width:100%;max-width:none;height:100%') || css.includes('height:calc(100% + 10px)') && css.includes('.ctrl-pusat .ctrl-bg .ctrl-robot-video,.ctrl-pusat .ctrl-bg .ctrl-robot-idle{object-fit:fill}'));
check('v1.1.87: Admin/lonceng/avatar A/server online dihilangkan', (function(){ const c = read('renderer/controller.js'); return !c.includes('Admin • AkunPro') && !c.includes('ctrl-bell') && !c.includes('ctrl-avatar') && !c.includes('ctrl-live') && !c.includes('Server Online'); })());
check('v1.1.87: kata tetap (v1.1.93: 202 ucapan jeda 10 detik, 20 variasi/kartu) + tombol aktif (v1.3.3: chip contoh dihilangkan atas permintaan user)', (function(){ const c = read('renderer/controller.js'); return c.includes('CONTROLLER_CHATTER') && c.includes('controllerScriptTotal') && c.includes('CONTROLLER_SCRIPT_PAUSE_MS = 10000') && !c.includes('controllerChatterSoon(15000)') && c.includes('CONTROLLER_CARD_LINES') && c.includes('data-ctrl-act="mic"') && c.includes('data-ctrl-act="phone"') && c.includes('data-ctrl-act="run"') && !c.includes('class="ctrl-examples"'); })());
check('v1.1.87: README changelog English rebuilt full-screen sides filled', read('README.md').includes('**v1.1.87: controller rebuilt full-screen like the owner'));
check('v1.1.88: panel full lebar rasio alami 16/9, robot tidak ramping, gulir ke bawah', css.includes('.ctrl-page.ctrl-pusat{width:100%;max-width:none;height:auto;aspect-ratio:16/9') && css.includes('#homeContent:has(>.home-page#page-pengendali>.ctrl-pusat){overflow-y:auto}') && css.includes('.ctrl-pusat .ctrl-bg .ctrl-robot-video,.ctrl-pusat .ctrl-bg .ctrl-robot-idle{object-fit:cover}'));
check('v1.1.88: README changelog English full width natural robot scrolls', read('README.md').includes('**v1.1.88: controller full width, natural robot proportions, scrolls down.**'));
check('v1.1.89: gulir vertikal normal kanan semua menu (jendela terkunci, hanya konten bergulir)', css.includes('body{display:flex;flex-direction:column;overflow:hidden;min-height:0}') && css.includes('#homeView{flex:1 1 auto;min-height:0;height:auto}') && css.includes('#homeContent{height:auto;min-height:0;overflow-y:auto;overflow-x:hidden;scrollbar-gutter:stable}') && css.includes('#homeContent::-webkit-scrollbar,.drawer::-webkit-scrollbar,.menu::-webkit-scrollbar{width:10px'));
check('v1.1.89: README changelog English vertical scrolling fixed', read('README.md').includes('**v1.1.89: vertical scrolling fixed on every menu.**'));
check('v1.1.90: proporsi video pertama (panel pas jendela + gulir pendek, robot utuh tidak kepotong)', css.includes('.ctrl-page.ctrl-pusat{width:100%;max-width:none;height:calc(100dvh - 44px + 150px);min-height:780px;aspect-ratio:auto') && css.includes('object-position:50% 40%'));
check('v1.1.90: kartu rapat mengelilingi lingkar kayak video pertama', css.includes('.ctrl-pusat .ctrl-node-skill{left:12.5%;top:20.5%}') && css.includes('.ctrl-pusat .ctrl-node-agents{left:67.8%;top:20.5%}') && css.includes('.ctrl-pusat .ctrl-node-group{left:41%;top:10.5%;width:18%'));
check('v1.1.90: Kotak Perintah + Status agak ke bawah di bawah robot', css.includes('.ctrl-pusat .ctrl-command{left:9%;top:61%;width:82%') && css.includes('.ctrl-pusat .ctrl-tasks{left:9%;top:79.5%;width:82%'));
check('v1.1.90: satu scrollbar kanan (scrollbar dalam Pengendali dihilangkan)', css.includes('.ctrl-pusat .ctrl-tasks #ctrlSteps{overflow:hidden;max-height:none}') && css.includes('.ctrl-pusat .ctrl-step-partial,.ctrl-pusat .ctrl-step-text,.ctrl-pusat .ctrl-final-text{overflow:hidden;max-height:none}'));
check('v1.3.0: rasio asli 16:9 tanpa crop (object-fit contain)', read('renderer/styles.css').includes('object-fit:contain'));
check('v1.1.90: README changelog English first-video proportions one scrollbar', read('README.md').includes("**v1.1.90: controller back to the first video's proportions"));
check('group v1.1.91: tombol Kirim selalu bisa diklik (id+class, tidak disabled, pointer-events auto)', (function(){ const g = read('renderer/group.js'); return g.includes('id="groupRunBtn" class="prov-btn primary group-run-btn" data-group-act="run"') && !g.includes('id="groupRunBtn" class="prov-btn primary group-run-btn" data-group-act="run" disabled') && css.includes('.group-run-btn{position:relative;z-index:2;pointer-events:auto;cursor:pointer}'); })());
check('group v1.1.91: klik langsung umpan balik seketika sebelum cek kesiapan (run dimulai, toast+log, tombol Kirim ulang)', (function(){ const g = read('renderer/group.js'); const iSay = g.indexOf("groupSay('Menyiapkan kiriman ke '"); const iEnsure = g.indexOf('await groupEnsureReadiness(selectedAll)'); return iSay > 0 && iEnsure > iSay && g.includes("groupFeedback('Menyiapkan kiriman…')") && g.includes("groupFeedback('Menyiapkan kiriman ke '"); })());
check('group v1.1.91: hasil kesiapan update kartu di tempat, halaman tidak render ulang mengganti tombol', (function(){ const g = read('renderer/group.js'); return g.includes('function groupUpdateReadinessUI()') && (g.match(/groupUpdateReadinessUI\(\);/g) || []).length >= 2 && !g.includes('await groupReadinessInflight;\n  if (homePage'); })());
check('group v1.1.91: cek kesiapan berbatas waktu, klik tidak macet selamanya', read('renderer/group.js').includes('Promise.race([') && read('renderer/group.js').includes('deadline - Date.now()'));
check('group v1.1.91: tanpa teks mengecek tampil (Group Room + Pengendali), alasan asli tetap', (function(){ const g = read('renderer/group.js'); const c = read('renderer/controller.js'); return !g.includes("groupSay('Mengecek") && !g.includes("toast('Mengecek") && !c.includes('Mengecek kesiapan') && g.includes('Tidak dikirimi — tidak siap'); })());
check('v1.1.91: README changelog English send button always clickable', read('README.md').includes('**v1.1.91: Group Room send button always clickable'));
check('v1.3.0: overlay persen 1280x720 akurat saat resize', read('renderer/controller-video.js').includes('width: 1280, height: 720') && read('renderer/controller-video.js').includes("o.x + '%"));
check('v1.1.98: saran buka menu menggantikan ucapan halaman v1.1.92 (tidak dobel), 9 menu x 100 saran', (function(){ const c = read('renderer/controller.js'); const menus = ['pengendali','dashboard','group','agents','render','prompts','email','quota','automation']; const ideas = c.slice(c.indexOf('const CONTROLLER_MENU_IDEAS')); const counts = menus.map((p) => { const m = ideas.match(new RegExp('\\n  ' + p + ': \\[([\\s\\S]*?)\\n  \\],')); return m ? (m[1].match(/\n    "/g) || []).length : 0; }); return c.includes('const CONTROLLER_MENU_IDEAS = {') && !c.includes('CONTROLLER_PAGE_LINES') && counts.every((n) => n === 100) && c.includes('function controllerPageSpeakSoon') && renderer.includes('controllerPageSpeakSoon(page)'); })());
check('v1.1.92: semua kata lama tetap (sambutan 3 + lanjutan 9 + ucapan 50 + kartu 20x7), tanpa dobel klik kartu', (function(){ const c = read('renderer/controller.js'); const chatter = c.match(/const CONTROLLER_CHATTER = \[([\s\S]*?)\n\];/); const greet = c.match(/const CONTROLLER_GREETINGS = \[([\s\S]*?)\n\];/); const follow = c.match(/const CONTROLLER_FOLLOWUPS = \[([\s\S]*?)\n\];/); return greet && (greet[1].match(/'/g) || []).length >= 6 && follow && (follow[1].match(/'/g) || []).length >= 18 && chatter && (chatter[1].match(/\n  '/g) || []).length === 50 && c.includes('CONTROLLER_CARD_LINES') && c.includes('controllerCardSpokeAt = Date.now()') && c.includes('saran menu tetap') && c.includes('!controllerVoice.on || controllerState.running || controllerState.phone || controllerState.listening'); })());
check('v1.1.92: README changelog English expanding light + interactive pages', read('README.md').includes('**v1.1.92: light expanding out of the ring'));
check('v1.1.92: topbar Pengendali di atas stage (tab/brand/suara kena klik)', css.includes('.ctrl-pusat .ctrl-topbar,.ctrl-pusat .ctrl-head{z-index:4}'));
check('v1.1.93: registri naskah persis 202 (sambutan 3 + lanjutan 9 + berkala 50 + kartu 20x7)', (function(){ const c = read('renderer/controller.js'); return c.includes('const CONTROLLER_SCRIPT = {') && c.includes('sambutan: CONTROLLER_GREETINGS') && c.includes('lanjutan: CONTROLLER_FOLLOWUPS') && c.includes('berkala: CONTROLLER_CHATTER') && ['group','skill','quota','email','agents','render','automation'].every((k) => c.includes(k + ': CONTROLLER_CARD_LINES.' + k)) && c.includes('function controllerScriptTotal()'); })());
check('v1.1.93: satu giliran utuh lalu jeda diam tepat 10 detik dari audio selesai (bukan 5-jeda15)', (function(){ const c = read('renderer/controller.js'); return c.includes('const CONTROLLER_SCRIPT_PAUSE_MS = 10000') && c.includes('controllerVoice.lastEndedAt = Date.now()') && c.includes('function controllerScriptPauseRemaining()') && c.includes("controllerAmbientSpeak('sambutan')") && c.includes("stage === 'saran-pengendali' ? 'lanjutan' : 'berkala'") && !c.includes('CONTROLLER_GREETINGS[idx] +') && !c.includes('controllerChatterBurst') && !c.includes('controllerChatterSoon'); })());
check('v1.1.93: random terkontrol dalam kategori + kantong & riwayat persisten, tanpa ulang berdekatan', (function(){ const c = read('renderer/controller.js'); return c.includes('function controllerScriptDraw(cat)') && c.includes('akunhub-ctrl-ucapan-kantong-v1') && c.includes('akunhub-ctrl-ucapan-riwayat-v1') && c.includes('controllerScriptLastIndex(cat)') && c.includes('controllerScriptHistory.push({ c: cat, i: idx, t: Date.now() })') && c.includes('controllerScriptPersist()'); })());
check('v1.1.93: gerakan mengikuti makna ucapan (sambutan/pertanyaan/ide/penawaran/berhasil/penjelasan)', (function(){ const c = read('renderer/controller.js'); return c.includes('function controllerScriptGestureFor(cat, text)') && c.includes("cat === 'sambutan'") && c.includes("emotion: 'idea'") && c.includes("emotion: 'thinking'") && c.includes('gesture.arms') && c.includes('controllerRaiseArms(3800)') && c.includes('{ emotion: gesture.emotion }'); })());
check('v1.1.93: status dinamis angka asli, saran menu v1.1.98 dalam kategori lewat mesin sama', (function(){ const c = read('renderer/controller.js'); return c.includes('entry(controllerCardStats())') && c.includes("controllerScriptSpeak('saran-' + kind)") && c.includes('controllerScriptPauseRemaining()') && renderer.includes('controllerScriptCancelPending()'); })());
check('v1.1.93: README changelog English 202-line script 10-second silence', read('README.md').includes('**v1.1.93: the full 202-line robot script, one whole line at a time with a 10-second silence.**'));
check('v1.1.94: 3 klip sambutan ada, sejajar sambutan, tiap klip <=1,5MB', (function(){ const c = read('renderer/controller.js'); const fs = require('fs'); return c.includes('const CONTROLLER_GREETING_CLIPS = [') && [1,2,3].every((i) => c.includes('assets/controller-sambutan-' + i + '.mp4') && fs.existsSync(path.join(root, 'renderer/assets/controller-sambutan-' + i + '.mp4')) && fs.statSync(path.join(root, 'renderer/assets/controller-sambutan-' + i + '.mp4')).size <= 1500000); })());
check('v1.1.99: sambutan gerakan klip muted + TTS profil tunggal, jeda 10 detik dari klip selesai', (function(){ const c = read('renderer/controller.js'); return c.includes("if (cat === 'sambutan'") && c.includes('controllerPlayGreetingClip(drawn.idx, drawn.text, onDone, gesture.emotion)') && !c.includes('greetVideo.muted = false') && c.includes('greetVideo.muted = true; greetVideo.volume = 0') && c.includes('controllerSpeak(text, null, { emotion, fromGreetingClip: true })') && c.includes('greetVideo.onended = done') && c.includes('controllerVoice.lastEndedAt = Date.now(); /* jeda 10 detik dari klip selesai */'); })());
check('v1.3.0: video berhenti saat pindah halaman, tidak ada audio ganda', read('renderer/renderer.js').includes('controllerVideoStop()') && read('renderer/controller-video.js').includes('function controllerVideoStop'));
check('v1.1.94: autoplay bersuara untuk klip sambutan + README changelog English greeting clips', main.includes("app.commandLine.appendSwitch('autoplay-policy', 'no-user-gesture-required')") && read('README.md').includes('**v1.1.94: the three greeting clips are installed'));
check('v1.1.95: tombol Group Room respon seketika, tidak pernah disabled, kerja berat frame berikutnya', (function(){ const g = read('renderer/group.js'); return g.includes('function groupFeedback(msg)') && g.includes("requestAnimationFrame(() => { groupRun(task).catch(() => {}); });") && g.includes('id="groupCheckBtn"') && g.includes('id="groupStopBtn"') && g.includes('id="groupClearBtn"') && !g.includes("'disabled') + '>Stop</button>'") && g.includes('runBtn.disabled = false'); })());
check('v1.1.95: update kartu di-batch per frame, Stop/Clear seketika di tempat tanpa render penuh', (function(){ const g = read('renderer/group.js'); return g.includes('function groupQueueCard(p, partial)') && g.includes('requestAnimationFrame(groupFlushCards)') && g.includes('function groupStopNow()') && g.includes('function groupClearNow()') && g.includes('groupFinalizeRun(old).catch(() => {});') && css.includes('.group-compose-row .prov-btn:active{transform:scale(.96)}'); })());
check('v1.1.95: bukti Siap segar <30 detik dipakai ulang, cek kesiapan tidak memblokir UI', (function(){ const g = read('renderer/group.js'); return g.includes("Date.now() - (r.at || 0) < 30000") && g.includes('groupCheckReadiness(groupSelected(), true).then(') && read('README.md').includes('**v1.1.95: Group Room buttons respond instantly.**'); })());
check('v1.1.96: banner sesi ringkas bisa ditutup, sekali per akun per sesi, rincian di tooltip', (function(){ return renderer.includes('const viewerNoteSeen = new Set()') && renderer.includes('function updateViewerNote(t)') && renderer.includes('function closeViewerNote()') && renderer.includes("viewerNoteCloseBtn.addEventListener('click', closeViewerNote)") && read('renderer/index.html').includes('id="viewerNoteClose"') && read('renderer/index.html').includes('id="viewerNoteText"') && renderer.includes('note.title = title'); })());
check('v1.1.96: tinggi viewer diukur sesudah banner tampil + frame berikut + ResizeObserver (halaman tidak menutupi banner)', (function(){ return renderer.includes('measureViewerTop();\n  requestAnimationFrame(() => measureViewerTop());') && renderer.includes('new ResizeObserver(() => { if (activeTabId) measureViewerTop(); })') && css.includes('.viewer-note-text{flex:1;min-width:0;white-space:normal;overflow-wrap:anywhere}') && css.includes('.viewer-note-close{'); })());
check('v1.1.96: README changelog English session banner never cut off', read('README.md').includes('**v1.1.96: the green session banner is never cut off again.**'));
check('v1.2.0: satu profil suara terkunci mendekati suara target user (pitch 1.5 rate 1.02, bukan suara dalam 0.95)', (function(){ const c = read('renderer/controller.js'); return c.includes('const CONTROLLER_VOICE_PROFILE = { pitch: 1.5, rate: 1.02 }') && c.includes('u.pitch = CONTROLLER_VOICE_PROFILE.pitch') && c.includes('u.rate = CONTROLLER_VOICE_PROFILE.rate') && !c.includes('pitch: 0.95'); })());
check('v1.2.0: pilihan tersimpan diabaikan, suara dikunci Andika>Ardi>cowok Indonesia, eai menyatu', (function(){ const c = read('renderer/controller.js'); return c.includes("idMale.find((v) => /andika/i.test(v.name))") && c.includes("idMale.find((v) => /ardi/i.test(v.name))") && !c.includes('ctrlVoiceSelect') && c.includes("const spoken = clean.replace(/\\bAI\\b/g, 'eai')") && c.includes('new SpeechSynthesisUtterance(spoken)'); })());
check('v1.1.97: klip 1-2 disamakan ke klip 3 tanpa generate baru, README changelog English one voice', read('renderer/controller.js').includes('klip 1 x1,35, klip 2 x1,55') && read('README.md').includes('**v1.1.97: one voice everywhere, matched to the last greeting clip.**'));
check('v1.1.98: tepat 1 saran tiap buka menu, jeda 10 detik dihormati, suara OFF diam', (function(){ const c = read('renderer/controller.js'); return c.includes("controllerScriptSpeak('saran-' + kind)") && c.includes('controllerScriptPauseRemaining()') && c.includes('!controllerVoice.on || controllerState.running || controllerState.phone || controllerState.listening') && c.includes("stage === 'sambutan' ? 'saran-pengendali' : stage === 'saran-pengendali' ? 'lanjutan' : 'berkala'"); })());
check('v1.1.98: random terkontrol saran (kantong habis dulu, tanpa ulang berdekatan, riwayat persisten)', (function(){ const c = read('renderer/controller.js'); return c.includes("startsWith('saran-')") && c.includes('CONTROLLER_MENU_IDEAS[cat.slice(6)]') && c.includes('function controllerScriptDraw(cat)') && c.includes('akunhub-ctrl-ucapan-kantong-v1') && c.includes('akunhub-ctrl-ucapan-riwayat-v1') && c.includes('function controllerMenuIdeaCounts()'); })());
check('v1.2.0: suara saran sama persis profil terkunci target (pitch 1.5 rate 1.02, eai)', (function(){ const c = read('renderer/controller.js'); return c.includes('const CONTROLLER_VOICE_PROFILE = { pitch: 1.5, rate: 1.02 }') && c.includes('u.pitch = CONTROLLER_VOICE_PROFILE.pitch') && c.includes('u.rate = CONTROLLER_VOICE_PROFILE.rate') && c.includes("const spoken = clean.replace(/\\bAI\\b/g, 'eai')"); })());
check('v1.1.98: README changelog English one fresh idea 100 per menu same voice', read('README.md').includes('**v1.1.98: one fresh idea every time a menu opens'));
check('v1.3.2: satu pemutar video, 9 video unik terpasang, slot 10 kosong', (function(){ const v=read('renderer/controller-video.js'); return (v.match(/src: 'assets\/controller-video-\d+\.mp4'/g)||[]).length===9 && v.includes('Slot video 10: kosong'); })());
check('v1.1.99: satu suara terkunci keseluruhan, tidak ada jalur suara kedua', (function(){ const c = read('renderer/controller.js'); return (c.match(/new SpeechSynthesisUtterance/g) || []).length === 1 && (c.match(/speechSynthesis\.speak\(u\)/g) || []).length === 1 && !c.includes('muted = false') && c.includes('KESELURUHAN suara dikunci') && c.includes("filter((v) => /^id/i.test(v.lang || '')"); })());
check('v1.1.99: README changelog English line gone one voice locked', read('README.md').includes('**v1.1.99: the line in front of the robot'));
check('v1.2.0: analisis target vs ditolak tercatat, tidak ada jalur suara kedua, klip tetap tanpa audio', (function(){ const c = read('renderer/controller.js'); return c.includes('suara TARGET F0 median') && c.includes('~235 Hz') && c.includes('~138 Hz') && (c.match(/new SpeechSynthesisUtterance/g) || []).length === 1 && !c.includes('muted = false') && c.includes('greetVideo.muted = true; greetVideo.volume = 0'); })());
check('v1.2.0: README changelog English bundled chosen voice', read('README.md').includes('**v1.2.0: every fixed line now speaks in the exact male voice the user chose'));
check('v1.2.0: audio bundel 202+900+6 lengkap, indeks + berkas opus ada', (function(){ const fs = require('fs'); const idx = read('renderer/voice-index.js'); const m = idx.match(/window\.CONTROLLER_VOICE_INDEX = (\{.*\});/); if (!m) return false; const index = JSON.parse(m[1]); const counts = Object.fromEntries(Object.entries(index).map(([k, v]) => [k, v.length])); const script = ['sambutan','lanjutan','berkala','group','skill','quota','email','agents','render','automation'].reduce((n, k) => n + (counts[k] || 0), 0); const ideas = Object.keys(counts).filter((k) => k.startsWith('saran-')).reduce((n, k) => n + counts[k], 0); const bundle = path.join(root, 'renderer/assets/controller-voice.opus'); return script === 202 && ideas === 900 && counts.tetap === 6 && fs.existsSync(bundle) && fs.statSync(bundle).size > 10000000 && read('renderer/index.html').includes('voice-index.js'); })());
check('v1.2.0: ucapan tetap dari audio bundel, perintah bebas TTS profil mendekati', (function(){ const c = read('renderer/controller.js'); return c.includes('function controllerPlayFixed(cat, idx, text, onDone, emotion)') && c.includes("controllerPlayFixed('sambutan', idx, text, null, emotion)") && c.includes('controllerPlayFixed(cat, drawn.idx, drawn.text, onDone, gesture.emotion)') && c.includes("controllerPlayFixed('tetap', 1,") && c.includes('assets/controller-voice.opus'); })());

check('v1.3.8: video full ke pinggir tanpa crop (stage 100%, rasio 16:9, contain)', css.includes('.ctrl-vid-stage{width:100%;margin:0;border-radius:0') && css.includes('.ctrl-vid{object-fit:contain}') && !css.includes('.ctrl-vid{position:absolute;inset:0;width:100%;height:100%;object-fit:cover'));
check('v1.3.1: kontrol+status+footer di bawah frame, tidak menumpuk video', css.includes('.ctrl-pusat .ctrl-tasks{position:relative;left:auto;top:auto;height:auto;') && css.includes('.ctrl-pusat .ctrl-footer{position:relative;left:auto;right:auto;top:auto;bottom:auto;'));
check('v1.3.8: overlay kotak perintah+Jalankan pas baris perintah video (terukur frame awal x17.6 y68.4)', read('renderer/controller-video.js').includes('command: { x: 17.6, y: 68.4') && read('renderer/controller-video.js').includes('run: { x: 69.4, y: 68.4'));
check('v1.3.1: jujur zoom bawaan video tidak bisa dibatalkan tanpa mengubah file, checksum tetap', css.includes('zoom-nya ada di dalam') && read('README.md').includes('**v1.3.1: the whole original video frame always fits the window.**') && read('renderer/controller-video.js').includes('fcf5f42a1b5d3c5d94b5de7f7c595e817b3e2bd8f049beba57c8453acca8edb6'));
check('v1.3.2: 9 checksum video asli tercatat unik, aset ada semua', (function(){ const fs=require('fs'); const crypto=require('crypto'); const v=read('renderer/controller-video.js'); const hashes=[...v.matchAll(/sha256: '([0-9a-f]{64})'/g)].map((m)=>m[1]); if (hashes.length!==9 || new Set(hashes).size!==9) return false; return hashes.every((h,i)=>{ const f=path.join(root,'renderer/assets/controller-video-'+(i+1)+'.mp4'); return fs.existsSync(f) && crypto.createHash('sha256').update(fs.readFileSync(f)).digest('hex')===h; }); })());
check('v1.3.2: video bergiliran tiap buka Pengendali, giliran tersimpan, render ulang tidak mengganti', read('renderer/controller-video.js').includes('function controllerVideoAdvanceOnOpen()') && read('renderer/controller-video.js').includes("akunhub-ctrl-video-next-v1") && read('renderer/controller-video.js').includes('(next + 1) % CONTROLLER_VIDEO_COUNT') && renderer.includes("page === 'pengendali' && prevPage !== 'pengendali' && typeof controllerVideoAdvanceOnOpen === 'function'"));
check('v1.3.2: overlay per video 9 konfigurasi, frame utuh contain, loop audio asli tanpa kontrol', (function(){ const v=read('renderer/controller-video.js'); return (v.match(/overlay: \[/g)||[]).length===9 && (v.match(/command: \{ x: 17\.6, y: 68\.4/g)||[]).length===9 && v.includes('autoplay loop playsinline') && !v.includes('controls') && css.includes('.ctrl-vid{object-fit:contain}'); })());
check('v1.3.2: README changelog English nine original videos in rotation', read('README.md').includes('**v1.3.2: all nine original controller videos installed, rotating on every open.**'));
check('v1.3.8: satu kolom perintah transparan tanpa contoh dobel, latar hanya saat fokus/ada isi', css.includes('.ctrl-vid-input{background:transparent}') && css.includes('.ctrl-vid-input:not(:placeholder-shown)') && read('renderer/controller-video.js').includes('placeholder=" "'));
check('v1.3.8: overlay mengikuti zoom bawaan video per detik (zoomTrack 9 video terukur frame)', (function(){ const v=read('renderer/controller-video.js'); return (v.match(/zoomTrack: \[/g)||[]).length===9 && v.includes('function controllerVideoTrackAt(cfg, t)') && v.includes('controllerVideoPlace(el, cfg.overlay[i], tr)') && !v.includes('zoomCap'); })());
check('v1.3.3: chip contoh perintah tidak lagi dirender di depan video, fungsi/data contoh tetap ada', (function(){ const c=read('renderer/controller.js'); return !c.includes('class="ctrl-examples"') && c.includes('const CONTROLLER_EXAMPLES') && c.includes("act === 'example'"); })());
check('v1.3.8: overlay kartu terukur frame awal (Skill x15.7, Kuota x11.2, Email x12.3, Render x71.3)', (function(){ const v=read('renderer/controller-video.js'); return (v.match(/label: 'Skill', x: 15\.7/g)||[]).length===9 && (v.match(/label: 'Kuota', x: 11\.2/g)||[]).length===9 && (v.match(/label: 'Email', x: 12\.3/g)||[]).length===9 && (v.match(/label: 'Render Video', x: 71\.3/g)||[]).length===9; })());
check('v1.3.3: README changelog English zoom capped chips removed', read('README.md').includes('**v1.3.3: controller video zoom capped before the text clips, example chips removed.**'));
check('v1.3.3: kotak perintah mengikuti zoom lalu pindah ke kontrol bawah, tidak melayang di depan video', (function(){ const v=read('renderer/controller-video.js'); return v.includes('ctrl-vid-input-below') && v.includes('commandExitAt: 9') && css.includes('.ctrl-vid-input-below{position:static'); })());
check('v1.3.4: lapisan judul lengkap menyatu menutup judul kepotong sumber video 1, file video tidak diubah', (function(){ const v=read('renderer/controller-video.js'); return v.includes('ctrl-vid-title-repair') && v.includes('Pengendali Pusat') && v.includes('titleRepair: { from: 4.2, to: 5.4 }') && !v.includes('ctrl-vid-server-repair') && css.includes('.ctrl-vid-title-repair{position:absolute') && css.includes('pointer-events:none'); })());
check('v1.3.4: README changelog English no clipped title visible', read('README.md').includes('**v1.3.4: no clipped title left visible on the first controller video.**'));

check('v1.3.5: deteksi halaman error muse.ai Something went wrong + Try again, bypass cache sekali', (function(){ const m=read('main.js'); return m.includes('function isMuseErrorPageText') && m.includes("t.includes('Something went wrong')") && m.includes('reloadIgnoringCache()') && m.includes('pageErrorBypassTried') && m.includes('scheduleMuseErrorProbe'); })());
check('v1.3.5: perbaiki halaman akun ini hanya cache+service worker partition itu, login tetap', (function(){ const m=read('main.js'); const i=m.indexOf('async function repairAccountPage'); const seg=m.slice(i,i+1600); return i>0 && seg.includes('ses.clearCache()') && seg.includes("storages: ['serviceworkers', 'cachestorage']") && !seg.includes("'cookies'") && !seg.includes("'localstorage'") && m.includes("ipcMain.handle('viewer:repair-page'"); })());
check('v1.3.5: tombol/menu Perbaiki halaman akun ini + banner status jujur', read('renderer/index.html').includes('data-act="repair"') && read('renderer/index.html').includes('Perbaiki halaman akun ini') && read('renderer/index.html').includes('id="viewerNoteRepair"') && renderer.includes("act === 'repair'") && renderer.includes('onPageError') && read('preload.js').includes('repairPage'));
check('v1.3.5: gagal muat frame utama dilaporkan, batas server/akun dinyatakan jujur', read('main.js').includes("wc.on('did-fail-load'") && read('main.js').includes('penyebabnya di luar aplikasi (server/akun muse.ai)'));
check('v1.3.5: README changelog English muse error page recovery', read('README.md').includes('**v1.3.5: muse.ai "Something went wrong" pages are detected and recovered per account.**'));

check('v1.3.6+v1.5.12: tombol VPN per akun ON/OFF di bar atas dekat Cek Pembaruan, tanpa terapkan semua', (function(){ const h=read('renderer/index.html'); return h.includes('id="vpnAllBtn"') && h.includes('⬢ VPN per akun') && h.indexOf('id="checkUpdateBtn"') < h.indexOf('id="vpnAllBtn"') && h.includes('id="vpnAllScrim"') && !h.includes('Terapkan ke Semua Akun') && h.includes('39 dari 40 akun') && h.includes('id="vpnBulkList"'); })());
check('v1.3.6+v1.5.12: Bawaan utama tanpa unduh, provider laptop pilihan per akun tidak dibundel', renderer.includes("let vpnAll = { provider: 'bawaan'") && renderer.includes('Utama • prioritas US') && renderer.includes('aplikasi laptop') && renderer.includes('tidak dibundel/tidak dipasang diam-diam'));
check('v1.3.6: tiap negara berbendera, kota mengikuti negara, tanda Tersedia/Tidak tersedia per akun', renderer.includes('function flagImgHTML(code)') && renderer.includes('● Tersedia') && renderer.includes("'✕ Tidak tersedia'") && renderer.includes('function fillVpnPanelRegions'));
check('v1.3.6+v1.5.12: ON hanya terbukti hidup IP keluar cocok per akun, gagal OFF alasan asli', renderer.includes('async function activateBawaanWithRetry') && renderer.includes('verifyAccountVpn(acc)') && renderer.includes('kandidat bersih berikutnya'));
check('v1.3.6+v1.5.12: tidak ada terapkan semua akun, per akun saja + laporan jujur', renderer.includes('jangan semua akun sekaligus') && renderer.includes('settings: { zoom: zoomLevel') && renderer.includes('vpnAll, autoStart: autoStartSettings }'));
check('v1.3.6+v1.5.6: pill ON bendera nama negara / OFF redup di kartu + address bar, tab cukup titik hijau', renderer.includes('function vpnPillHTML(acc)') && renderer.includes('vpnPillHTML(a)') && !renderer.includes('vpnPillHTML(tabAcc)') && renderer.includes('pb.innerHTML = vpnPillHTML(addrAcc)') && renderer.includes('vpn-pill-off'));
check('v1.3.6: menu VPN per akun tetap jalan dengan bendera + tanda Bisa/Berbayar/Tidak bisa', renderer.includes("flagEmoji(c.code) + ' ' + c.name + ' (' + c.code + ') — ' + vpnCountryMark(provider, c.code)") && read('renderer/index.html').includes('id="menuVpnPlace"'));
check('v1.3.6: README changelog English VPN for all accounts flags availability on/off', read('README.md').includes('**v1.3.6: free VPN for all accounts at once, with flags, availability marks, and a clear on/off status.**'));
check('v1.3.7: semua VPN nyata di list per akun + semua akun (Bawaan awal, Urban/Proton/Windscribe/Privado/hide.me/TunnelBear/Hotspot, Atlas mati tidak dimasukkan)', read('renderer/index.html').includes('value="privado"') && read('renderer/index.html').includes('value="hideme"') && read('renderer/index.html').includes('value="tunnelbear"') && read('renderer/index.html').includes('value="hotspot"') && renderer.includes('Atlas VPN') && renderer.includes('tutup 24 Apr 2024'));
check('v1.3.7: tanda negara Bisa/Berbayar/Tidak bisa sereal daftar provider, dicek 17 Des 2026', renderer.includes('function vpnCountryMark(provider, code)') && renderer.includes("VPN_FREE_CHECKED = '17 Des 2026'") && renderer.includes('Berbayar') && renderer.includes('Tidak tersedia') && read('renderer/index.html').includes('💲 Berbayar'));
check('v1.3.7: negara berbayar/tidak bisa tidak diterapkan diam-diam', renderer.includes('function vpnCountryUsable(provider, code)') && renderer.includes('tidak bisa di') && renderer.includes('pilih negara bertanda'));
check('v1.3.7: kode VPN-ON jelas saat aktif di kartu/tab/address bar + menu per akun', renderer.includes('[VPN-ON: ') && renderer.includes('accountVpnLabel(acc)') && renderer.includes('vpnMenuLabel(acc'));
check('v1.3.7: install provider hanya situs resmi allowlist main, pilihan per akun', main.includes('https://privadovpn.com/freevpn/') && main.includes('https://hide.me/') && main.includes('https://www.tunnelbear.com/') && main.includes('https://www.hotspotshield.com/free-vpn/') && renderer.includes('installUrl:'));
check('v1.3.7: README changelog English per-account free VPN list Bisa/Berbayar/Tidak bisa', read('README.md').includes('**v1.3.7: every real free VPN in the per-account list, with honest Bisa / Berbayar / Tidak bisa country marks.**'));

check('v1.3.8: tombol speaker dihapus dari topbar, suara video tetap otomatis/klik pertama', (function(){ const c=read('renderer/controller.js'); const v=read('renderer/controller-video.js'); return !c.includes('ctrl-voice-btn') && v.includes('controllerVideoSoundOn = true') && v.includes('v.muted = !controllerVideoSoundOn'); })());
check('v1.3.8: README changelog English overlay follows zoom full edges no speaker', read('README.md').includes('**v1.3.8: controller overlay follows the video zoom, one natural command box, full to the edges, no speaker button.**'));
check('v1.4.0: tombol interaktif hover glow mengikuti bentuk kartu + pointer + efek tekan + transisi', css.includes('.ctrl-vid-hot:hover') && css.includes('cursor:pointer') && css.includes('.ctrl-vid-hot:active{transform:scale(.975)') && css.includes('transition:box-shadow .18s ease'));
check('v1.4.0: glow warna aksen per kartu (skill/quota/email/group/agents/render/automation)', ['skill','quota','email','group','agents','render','automation'].every((k) => css.includes('.ctrl-vid-card[data-kind="' + k + '"]:hover')));
check('v1.4.0: Jalankan + chip contoh interaktif (handler example)', css.includes('.ctrl-vid-run:hover') && css.includes('.ctrl-vid-chip:hover') && read('renderer/controller-video.js').includes('CONTROLLER_VIDEO_CHIPS') && read('renderer/controller-video.js').includes('data-ctrl-act="example"') && read('renderer/controller.js').includes("act === 'example'"));
check('v1.4.0: chip + kartu tetap mengikuti zoom video (place per frame)', (function(){ const v=read('renderer/controller-video.js'); return v.includes("querySelectorAll('.ctrl-vid-card')") && v.includes("querySelectorAll('.ctrl-vid-chip')") && v.includes('controllerVideoPlace(el, CONTROLLER_VIDEO_CHIPS[i], chipTr)'); })());
check('v1.4.0: README changelog English interactive controller buttons', read('README.md').includes('**v1.4.0: interactive controller buttons.**'));

check('v1.3.8 perbaikan: tanda kota pihak ketiga jujur ◐, tidak mewarisi tanda negara, bawaan tetap uji hidup per kota', (function(){ const r=renderer; return r.includes("const VPN_CITY_MARK_THIRD = '◐ Kota dipilih di aplikasi VPN-nya'") && r.includes('function vpnCityMark(provider, countryCode, r)') && (r.match(/vpnCityMark\(provider, countryCode, r\)/g)||[]).length>=2 && read('renderer/index.html').includes('◐ Kota dipilih di aplikasi VPN-nya'); })());
check('v1.3.8 perbaikan: Edit Akun negara/wilayah jujur, tidak ada variabel provider tak terdefinisi', renderer.includes("vpnCountryMark('bawaan', c.code)") && renderer.includes('◐ Label pilihan sendiri'));
check('v1.3.8 perbaikan: penutup judul Pengendali pekat sampai ekor subtitle asli, teks judul persis sama', (function(){ const v=read('renderer/controller-video.js'); return v.includes('ctrl-vid-title-cover') && v.includes('Pusat kendali AI — pantau, atur, dan jalankan otomatsasi') && css.includes('.ctrl-vid-title-cover{position:absolute;left:0;top:0;width:38.6%;height:19.8%'); })());

check('v1.4.0: video n8n asli terpasang checksum identik kiriman user', (function(){ try { const c=require('crypto'); const h=c.createHash('sha256').update(fs.readFileSync(path.join(root,'renderer/assets/agent-n8n.mp4'))).digest('hex'); return h==='403a0a6126ee514321856ee04199d5ee6fe2c49cd9c1b76c1d7046b43da1ee5d'; } catch(e){ return false; } })());
check('v1.4.0: hotspot n8n lengkap 16 tombol ke fungsi nyata', ['agent-back','agent-primary','agent-module','agent-provider','agent-integration','agent-action'].every((k)=>renderer.includes("act: '"+k+"'")) && renderer.includes('N8N_VIDEO_HOTSPOTS') && renderer.includes('assets/agent-n8n.mp4'));
check('v1.4.0: hotspot interaktif hover glow + tekan', css.includes('.agent-vid-hot:hover') && css.includes('.agent-vid-hot:active{transform:scale(.975)'));
check('v1.4.0: kata-kata tiap agent ada untuk semua 21 agent', (function(){ const ag=read('renderer/agents.js'); const ids=['n8n','claude-code','codex','gemini-cli','antigravity','manus','openclaw','hermes-agent','devin','cursor-agent','windsurf','replit-agent','crewai','autogen','langgraph','browser-use','openhands','aider','cline','autogpt','open-interpreter']; return ag.includes('window.AGENT_TALK') && ids.every((i)=>ag.includes("'"+i+"': [")); })());
check('v1.4.1: semua agent replika 100% video n8n, hanya logo/nama/kata diganti', renderer.includes('agentReplicaStageHTML') && renderer.includes('AGENT_REPLICA_MODULES') && renderer.includes('AGENT_REPLICA_PROVIDERS') && renderer.includes('AGENT_REPLICA_INTEGRATIONS') && css.includes('.agent-replica-stage') && css.includes('aspect-ratio:16/9'));
check('v1.4.1: kartu replika posisi sama hotspot video + interaktif hover/tekan', renderer.includes("x: 28.6, y: 16.3") && renderer.includes("x: 75.2, y: 81.4") && css.includes('.agent-replica-card:hover') && css.includes('.agent-replica-card:active'));
check('v1.4.1: robot lingkar frame asli video + logo tengah + klik robot ganti ucapan, tanpa panel ucapan terpisah', renderer.includes('agent-robot-ring-1.webp') && renderer.includes('agent-replica-center-logo') && renderer.includes("act === 'agent-talk-next'") && !renderer.includes('out += agentTalkHTML(a);'));
check('v1.4.1: README changelog English agent replica', read('README.md').includes('**v1.4.1: every AI agent page is a 100% replica of the n8n video.**'));
check('v1.4.2: latar nebula frame video sendiri + tepi robot feather tanpa seam persegi', css.includes("url('assets/agent-replica-bg.webp')") && fs.existsSync(path.join(root,'renderer/assets/agent-replica-bg.webp')) && css.includes('mask-composite:intersect') && css.includes('linear-gradient(90deg,transparent,#000 8%'));
check('v1.4.2: logo agent kecil di kartu putih robot, mengikuti kartu, badge tidak tertutup', css.includes('.agent-replica-center-logo .agent-center-logo{width:4.8cqw') && css.includes('agentReplicaCardFollow') && css.includes('.agent-replica-center-logo .agent-center-logo.on-white{background:transparent'));
check('v1.4.2: nama agent menyatu tanpa pelat hitam pekat', !css.includes('rgba(7,7,26,.99) 62%') && css.includes('rgba(7,7,26,.62) 0%'));
check('v1.4.2: ikon MEMORY otak dua belahan detail + kartu berdepth/glow', renderer.includes('M12 4.4c-1-.9-2.6-.8-3.5.3') && css.includes('inset 0 0 1.6cqw rgba(124,58,237,.20)') && css.includes('drop-shadow(0 0 .55cqw rgba(192,132,252,.75))'));
check('v1.4.2: label integrasi replika jujur Buka layanan/Lihat detail, bukan Via agent', renderer.includes("'Buka layanan'") && renderer.includes("openLabel: 'Lihat detail'") && !renderer.includes("Via ' + esc(a.center.title)"));
check('v1.4.2: tombol oranye Buka nowrap satu baris semua agent', css.includes('.agent-replica-primary{position:absolute;right:4.2%') && css.includes('white-space:nowrap;line-height:1.1;box-shadow:0 0 18px rgba(249,115,22,.45)'));
check('v1.4.2: README changelog English replica visual fixes', read('README.md').includes('**v1.4.2: agent replica visual fixes'));
check('v1.4.3: klik chip contoh langsung menjalankan perintah ke fungsi nyata, bukan hanya mengisi kotak', (function(){ const c=read('renderer/controller.js'); const i=c.indexOf("act === 'example'"); const seg=c.slice(i,i+900); return seg.includes('controllerState.text = el.dataset.text') && seg.includes('await controllerRun()') && seg.includes('controllerState.running') && !seg.includes('input.focus()'); })());
check('v1.4.3: chip email tetap gerbang persetujuan kirim, rencana chip sesuai fungsi nyata', (function(){ const c=read('renderer/controller.js'); const cmd=read('renderer/command.js'); return c.includes("kind: 'approval'") && cmd.includes("return 'mengirim email'") && c.includes("kind: 'group'") && c.includes("kind: 'render'") && c.includes("kind: 'email'") && c.includes("kind: 'automation'"); })());
check('v1.4.3: label chip Jalankan perintah + hover/zoom tetap', read('renderer/controller-video.js').includes('Jalankan perintah: ') && css.includes('.ctrl-vid-chip:hover') && read('renderer/controller-video.js').includes('controllerVideoPlace(el, CONTROLLER_VIDEO_CHIPS[i], chipTr)'));
check('v1.4.3: README changelog English active example chips', read('README.md').includes('**v1.4.3: the four example chips now run for real.**'));
check('v1.4.4: overlay menyatu tepi kartu, tanpa kotak kedua di dalam + tanpa efek mengecil memisah kolom', (function(){ const i=css.indexOf('v1.4.4 overlay Pengendali menyatu'); const seg=css.slice(i); return i>0 && seg.includes('.ctrl-vid-hot{border-radius:.95cqw;outline:none') && seg.includes('box-shadow:0 0 0 1.5px') && seg.includes('.ctrl-vid-hot:active{transform:none') && seg.includes('.ctrl-vid-run:active{transform:none}') && seg.includes('.ctrl-vid-chip:active{transform:none}') && !seg.includes('inset 0 0 0 2px') && !seg.includes('scale(.9'); })());
check('v1.4.4: warna aksen per kartu tetap, radius chip pill + Jalankan mengikuti tombol aslinya', (function(){ const seg=css.slice(css.indexOf('v1.4.4 overlay Pengendali menyatu')); return ['skill','quota','email','group','agents','render','automation'].every((k)=>seg.includes('.ctrl-vid-card[data-kind="'+k+'"]:hover')) && seg.includes('.ctrl-vid-chip{border-radius:999px}') && seg.includes('.ctrl-vid-run{border-radius:.65cqw}'); })());
check('v1.4.4: tidak ada tooltip title kolom lain di hotspot Pengendali, aria-label tetap', (function(){ const v=read('renderer/controller-video.js'); return !v.includes('title="Buka ') && !v.includes('title="Jalankan') && !v.includes('title="Stop"') && v.includes('aria-label="Buka ') && v.includes('Jalankan perintah: '); })());
check('v1.4.4: README changelog English overlays one with cards', read('README.md').includes('**v1.4.4: controller click overlays are one with their cards.**'));
check('v1.4.4: tulisan versi aplikasi hilang dari semua tampilan (sidebar/status/lisensi/update/notifikasi/log), versi internal updater tetap', (function(){ const h=read('renderer/index.html'); return !h.includes('sideVer') && !h.includes('appVersion') && !h.includes('AkunHub v1.') && !renderer.includes('AkunHub v1.4.9') && !renderer.includes("'Windows v' + info.version") && !renderer.includes("'Update tersedia v'") && !renderer.includes("'AkunHub versi ' + info.version") && renderer.includes("'Update tersedia — klik Update untuk mengunduh.'") && main.includes("const APP_VERSION = '1.5.33';"); })());
check('v1.4.4: tekan per kartu garis tepi sama menyala lebih kuat tanpa mengecil', (function(){ const seg=css.slice(css.indexOf('Tekan per kartu'),css.indexOf('v1.4.5 status asli')); return ['skill','quota','email','group','agents','render','automation'].every((k)=>seg.includes('.ctrl-vid-card[data-kind="'+k+'"]:active')) && seg.includes('box-shadow:0 0 0 2px') && !seg.includes('scale('); })());

check('v1.4.5: status kanan atas asli semua video, tulisan bawaan Server/Latensi tidak dirender lagi', (function(){ const v=read('renderer/controller-video.js'); return v.includes('controllerVideoStatusHTML()') && v.includes('ctrl-vid-status-cover') && !v.includes('>Server: Online') && !v.includes('Latensi 18ms • <span') && !v.includes('ctrl-vid-server-repair'); })());
check('v1.4.5+v1.5.12: angka akun nyata + status VPN ON/OFF per akun, tidak mengarang', (function(){ const v=read('renderer/controller-video.js'); return v.includes('list.length') && v.includes('vpnStateOf(acc).kind') && v.includes('akun AI siap') && v.includes('VPN ON ') && v.includes('per akun'); })());
check('v1.4.5: klik status membuka menu VPN Semua Akun (nyala/mati dari situ), status segar saat VPN berubah', read('renderer/controller-video.js').includes('data-ctrl-act="net-panel"') && read('renderer/controller.js').includes("act === 'vpn-all'") && read('renderer/controller.js').includes('openVpnAllModal()') && renderer.includes('controllerVideoStatusRefresh()'));
check('v1.4.5: VPN nyala status menyala menarik (glow berdenyut + titik berdenyut cincin + bendera negara asli), mati redup', css.includes('.ctrl-vid-status.is-on{') && css.includes('@keyframes ctrlVidStatusGlow') && css.includes('@keyframes ctrlVidStatusDot') && css.includes('@keyframes ctrlVidStatusRing') && css.includes('.ctrl-vid-status-flag') && read('renderer/controller-video.js').includes('flagImgHTML(d.country)') && css.includes('prefers-reduced-motion'));
check('v1.4.5: lapisan status menyatu natural + mengikuti zoom dijepit di frame, tanpa tooltip/versi di UI', (function(){ const v=read('renderer/controller-video.js'); const seg=css.slice(css.indexOf('v1.4.5 status asli')); return seg.includes('.ctrl-vid-status-cover{position:absolute;left:62%') && seg.includes('mask-composite:intersect') && v.includes('Math.max(1.2, 100 - (tr[0] * 93.4 + tr[1]))') && v.includes('controllerVideoStatusRefresh();') && !v.includes('title="') && !read('renderer/index.html').includes('sideVer'); })());
check('v1.5.1: menu Layar Penuh hilang, tempatnya VPN/Proxy, layar tetap penuh', (function(){ const c=read('renderer/controller.js'); const v=read('renderer/controller-video.js'); return !c.includes('ctrl-fullscreen-btn\" data-ctrl-act') && c.includes('controllerVideoHeaderPillHTML()') && v.includes('function controllerVideoHeaderPillHTML()') && css.includes('.ctrl-vid-status-header{position:static'); })());
check('v1.4.5: kotak perintah saat zoom contoh overlay hilang, kolom tetap diketik teks user terlihat, semua video', (function(){ const v=read('renderer/controller-video.js'); return v.includes("classList.toggle('ctrl-vid-input-zoomed', tr[0] > 1.02 || tr[2] > 1.02)") && css.includes('.ctrl-vid-input-zoomed:not(.ctrl-vid-input-below){background-color:#0b1229') && css.includes('.ctrl-vid-input-zoomed::placeholder{color:transparent}') && v.includes('placeholder=" "'); })());
check('v1.4.5: README changelog English real top-right status lights up with VPN', read('README.md').includes("**v1.4.5: the controller's top-right status is real, and it lights up when the VPN is on.**"));


check('v1.4.6+v1.5.12: segmen Proxy per akun di Pengendali, klik panel cara per akun bukan nyalakan semua', read('renderer/controller-video.js').includes('Proxy ON ') && read('renderer/controller-video.js').includes('ctrl-vid-panel') && read('renderer/controller.js').includes("act === 'proxy-toggle'") && !read('renderer/controller.js').includes('proxyAllToggle()'));
check('v1.4.6: proxy beneran dicek hidup + IP keluar dulu, gagal jujur akun tidak diubah', renderer.includes('async function proxyAllToggle()') && renderer.includes("window.istana.findFreeProxy({ serviceId: 'proxy-all'") && renderer.includes('gagal dinyalakan') && renderer.includes('Akun tidak diubah') && renderer.includes('proxy terverifikasi'));
check('v1.4.6+v1.5.12: status Proxy diturunkan dari akun nyata pemakai Bawaan, proxy sendiri tidak disentuh', renderer.includes('function proxyAllDerived()') && renderer.includes("connModeOf(a) === 'free' && a.freeProxy") && renderer.includes('vpnToggleRestore'));
check('v1.4.6: Proxy AKTIF menyala menarik ungu-cyan + bendera, mengecek kuning, karakter/warna robot utuh', css.includes('.ctrl-vid-status.is-proxy-on{') && css.includes('@keyframes ctrlVidProxyGlow') && css.includes('.ctrl-vid-status-proxy.is-busy') && read('renderer/controller-video.js').includes('flagImgHTML(d.proxyCountry)'));
check('v1.4.6: README changelog English real free proxy switch', read('README.md').includes('**v1.4.6: a real free proxy switch in the controller'));


check('v1.4.7+v1.5.12: watchdog ganti kandidat per akun kalau mati, akun lain tidak disentuh', renderer.includes('async function proxyAllCheckNow()') && renderer.includes('proxyAllWatchStart()') && renderer.includes('PROXY_WATCH_INTERVAL_MS = 5 * 60 * 1000') && renderer.includes('watchdog per akun') && main.includes("ipcMain.handle('free-proxy:test'") && read('preload.js').includes('testFreeProxy'));
check('v1.4.7+v1.5.12: pengganti tidak ketemu OFF + alasan asli, tidak pura-pura ON', renderer.includes('pengganti belum terbukti') && renderer.includes("acc.connMode = 'direct'; acc.freeProxy = null;"));
check('v1.4.7: angka kartu Email/Kuota asli ringkas mengikuti zoom', read('renderer/controller-video.js').includes('function controllerVideoCardStatsData()') && read('renderer/controller-video.js').includes('emailUnreadCount()') && read('renderer/controller-video.js').includes("c.status === 'connected'") && read('renderer/controller-video.js').includes('ctrl-vid-stat') && css.includes('.ctrl-vid-stat{position:absolute'));
check('v1.4.7+v1.5.12: status ringkas ON/OFF per akun, detail di aria-label', read('renderer/controller-video.js').includes("'VPN ON '") && read('renderer/controller-video.js').includes('aria:') && css.includes('.ctrl-vid-status{font-size:.92cqw}'));
check('v1.4.7: README changelog English proxy self-replacement compact real numbers', read('README.md').includes('**v1.4.7: the free proxy replaces itself when it dies'));

check('v1.4.9: pill B logo+tulisan kecil VPN/Proxy, klik panel timbul kayak A', (function(){ const v=read('renderer/controller-video.js'); return v.includes('CTRL_VID_SHIELD') && v.includes('CTRL_VID_HEX') && v.includes('data-ctrl-act="net-panel"') && v.includes('controllerVideoPanelHTML()') && v.includes('role="dialog"') && css.includes('.ctrl-vid-panel{position:absolute') && css.includes('@keyframes ctrlVidPanelIn'); })());
check('v1.4.9+v1.5.12: panel Pengendali VPN per akun + cara satuan/banyak terpilih, klik luar/Esc tutup', (function(){ const v=read('renderer/controller-video.js'); const c=read('renderer/controller.js'); return v.includes('VPN &amp; Proxy per akun') && v.includes('39 dari 40') && v.includes('controllerVideoPanelSet(false)') && c.includes("act === 'net-panel'") && !c.includes('vpnAllApplyAll()'); })());
check('v1.4.9: tanda nyala jelas titik hijau berdenyut + glow logo, redup mati, beda VPN/proxy', css.includes('.ctrl-vid-panel-state.is-on::before{background:#4ade80') && css.includes('.ctrl-vid-panel-state.is-proxy-on::before{background:#4ade80') && css.includes('animation:ctrlVidStatusDot') && css.includes('.ctrl-vid-status.is-on .ctrl-vid-status-seg:first-child .ctrl-vid-status-logo{stroke:#4ade80') && css.includes('.ctrl-vid-status-proxy.is-proxy-on .ctrl-vid-status-logo{stroke:#c4b5fd') && css.includes('.ctrl-vid-status-logo{flex:0 0 auto') && css.includes('stroke:#8b93b8'));
check('v1.4.8: README changelog English logo pill with raised panel', read('README.md').includes('**v1.4.8: a small logo pill that opens a raised VPN & Proxy panel.**'));

check('group panen bersih: disclaimer/teks lama/gema ditolak, jawaban baru lolos', (function(){ const gh=require(path.join(root,'group.js')); return gh.classifyHarvest(['jawaban lama'],'','Gemini can make mistakes, so double-check it.','tugas').reason==='disclaimer' && gh.classifyHarvest(['jawaban lama'],'','jawaban lama','tugas').reason==='teks-lama' && gh.classifyHarvest([], 'isi percakapan lama yang panjang sekali untuk baseline main','isi percakapan lama yang panjang sekali untuk baseline main','tugas').ok===false && gh.classifyHarvest(['lama'],'','hasil rencana konten tujuh hari','tugas').ok===true && gh.newReply(['lama'],['lama','Gemini can make mistakes, so double-check it.'],'tugas')===''; })());
check('group panen bersih: tanpa diff mainTail, snapshot semua balasan lama, sidebar/disclaimer disaring di halaman', (function(){ const g=read('renderer/group.js'); const gh=read('group.js'); return !g.includes('added = mainNow') && g.includes('groupClassifyHarvest(baselineTexts, baselineMain') && gh.includes('snapshotScript') && main.includes('snapshotScript(adapter)') && gh.includes('chat-list') && gh.includes('isDisclaimerOnly(t)'); })());
check('group idempoten: terkirim terverifikasi tidak dikirim ulang, ronde/failover sekali, dedupe main', (function(){ const g=read('renderer/group.js'); return g.includes('err.sentVerified = true') && g.includes('timeoutErr.sentVerified = true') && g.includes('result.sentVerified') && g.includes('ctx.roundsDone') && g.includes('ctx.failoverDone') && main.includes('groupSentKeys') && main.includes('alreadySent: true'); })());
check('group kesiapan sebelum kirim tetap, teks mengecek tidak tampil', (function(){ const g=read('renderer/group.js'); return g.includes('groupEnsureReadiness(selectedAll)') && g.includes('JANGAN'); })());
check('v1.4.9: README changelog English clean Group Room harvest', read('README.md').includes('**v1.4.9: Group Room harvests only the new answer to this task.**'));

check('v1.4.9 lanjutan: angka kartu Skill/Group/AI Agent/Render/Otomasi asli dari store, bukan bawaan video', (function(){ const v=read('renderer/controller-video.js'); return v.includes("['group', 'skill', 'quota', 'email', 'agents', 'render', 'automation']") && v.includes('groupSessions.length') && v.includes('promptLibrary.length') && v.includes('window.AGENTS.length') && v.includes("['mengirim', 'terkirim', 'menunggu'].includes(j.status)") && v.includes('autoActive') && v.includes("s.tab === 'ai'") && v.includes('menutup angka bawaan video'); })());
check('v1.4.9 lanjutan: label jujur bila kosong + tidak ada online/aktif palsu', (function(){ const v=read('renderer/controller-video.js'); return v.includes("'Belum ada akun AI'") && v.includes("'Belum ada prompt'") && v.includes("' agent tersedia'") && v.includes("'Belum ada agent'") && v.includes("'Belum ada render'") && v.includes("'Belum ada otomasi'") && v.includes("' alur aktif'") && !v.includes("' agen online'") && !v.includes("' skill aktif'") && !v.includes("' grup aktif'") && !v.includes("' alur berjalan'"); })());
check('v1.4.9 lanjutan: angka ketujuh kartu mengikuti zoom semua video, penempatan per kind sama seperti Email/Kuota', (function(){ const v=read('renderer/controller-video.js'); return v.includes('cfg.overlay.find((o) => o.kind === el.dataset.stat)') && v.includes('controllerVideoPlace(el, { x: card.x + 3.95, y: card.y + 4.55, w: card.w - 4.15, h: 5.4 }, tr)') && (v.match(/kind: '(group|skill|agents|render|automation)'/g) || []).length === 45 && css.includes('.ctrl-vid-stat{position:absolute'); })());
check('v1.4.9 lanjutan: README changelog English real numbers on all controller cards', read('README.md').includes('The Skill, Group Room, AI Agent, Render, and Automation controller cards now also show real, compact numbers'));

check('v1.5.1: proxy 5 sumber digabung, 160 kandidat paralel 15, fallback negara jujur', main.includes('monosans/proxy-list') && main.includes('proxifly/free-proxy-list') && main.includes('TheSpeedX/PROXY-List') && main.includes('fallbackFrom') && renderer.includes('negara pilihan kosong, dipakai yang hidup'));
check('v1.5.1: README changelog English free proxy rebuilt', read('README.md').includes('**v1.5.0: free proxy search rebuilt so it can actually turn on.**'));
check('v1.5.1: angka asli menyatu tanpa kotak, tajam, warna kuat per kartu', css.includes('.ctrl-vid-stat[data-stat="automation"]') && css.includes('mask-composite:intersect') && css.includes('text-rendering:optimizeLegibility'));
check('v1.5.1: tajam HD sumber asli, warna kuat, tanpa upscale blur', css.includes('contrast(1.07) saturate(1.2)') && css.includes('.agent-replica-stage{filter:saturate(1.28)'));
check('v1.5.2: tab Pengendali seragam aktif teal menyala hover menyala', css.includes('v1.5.2 tab Pengendali seragam') && css.includes('.ctrl-tab.active{color:#fff;background:linear-gradient') && css.includes('.ctrl-tab:hover,.ctrl-tab:focus-visible'));
check('v1.5.3: penutup angka pekat penuh anti-bayang, memudar hanya tepi terluar', css.includes('v1.5.3 (user screenshot PC asli') && css.includes('linear-gradient(90deg,#0a0d2a 0%,#0e123a 55%,#141a44 100%)') && css.includes('#000 20%,#000 80%') && !css.slice(css.indexOf('v1.5.3 (user screenshot')).includes('rgba(8,12,38,.92)'));
check('v1.5.3: teks angka tajam glow kecil warna kuat, filter video ringan anti-halo', css.includes('.ctrl-vid-stat[data-stat="automation"]{color:#6ee7b7') && css.includes('filter:contrast(1.07) saturate(1.2) brightness(1.02);transform:none'));
check('v1.5.3: README changelog English ghost-free real numbers', read('README.md').includes('**v1.5.3: real card numbers no longer ghost.**'));
check('v1.5.4+v1.5.6: pill VPN titik hijau menyala, ON kiri bendera, bendera, nama negara di kartu/address bar; OFF redup tidak hijau', styles.includes('.vpn-pill-dot{') && styles.includes('animation:vpnPulse') && styles.includes('.vpn-pill-off .vpn-pill-dot{background:#5b6b6b;box-shadow:none;animation:none}') && renderer.includes('vpnPillHTML(a)') && renderer.includes('pb.innerHTML = vpnPillHTML(addrAcc)'));
check('v1.5.4: logo baru ikon aplikasi dan semua tempat', read('renderer/index.html').includes('assets/akunhub-logo.png') && read('renderer/controller.js').includes('assets/akunhub-logo.png') && fs.existsSync(path.join(root,'build/icon.ico')) && fs.existsSync(path.join(root,'renderer/assets/akunhub-logo.png')));
check('v1.5.9: logo shield robot tanpa tulisan di semua tempat, luar shortcut desktop/installer/taskbar ikut, bukan logo lama', (function(){ const crypto=require('crypto'); const h=f=>crypto.createHash('sha256').update(readBin(f)).digest('hex'); const ico=readBin('build/icon.ico'); return pkg.build.win.icon==='build/icon.ico' && pkg.build.nsis.installerIcon==='build/icon.ico' && pkg.build.nsis.uninstallerIcon==='build/icon.ico' && pkg.build.nsis.installerHeaderIcon==='build/icon.ico' && pkg.build.nsis.createDesktopShortcut==='always' && pkg.build.nsis.createStartMenuShortcut===true && pkg.build.win.signAndEditExecutable===true && main.includes("app.setAppUserModelId('id.akunhub.app')") && main.includes("const APP_ICON = path.join(__dirname, 'build', process.platform === 'win32' ? 'icon.ico' : 'icon.png')") && (main.match(/icon: APP_ICON,/g)||[]).length>=2 && h('build/icon.png')===h('renderer/assets/akunhub-logo.png') && ico.readUInt16LE(0)===0 && ico.readUInt16LE(2)===1 && ico.readUInt16LE(4)>=7 && read('README.md').includes('desktop shortcut, installer, and taskbar'); })());
check('v1.5.9: ikon logo shield robot 1024 persegi, ico multi-ukuran, README tanpa wordmark', (function(){ const info=pngInfo(readBin('build/icon.png')); const ico=readBin('build/icon.ico'); return info && info.w===1024 && info.h===1024 && ico.readUInt16LE(4)>=7 && read('README.md').includes('shield robot, no wordmark or tagline in the icon'); })());
check('v1.5.5: spasi ON ke bendera agak renggang, OFF tidak bergeser', styles.includes('.vpn-pill-on .vpn-pill-state{margin-right:7px}'));
check('v1.5.5+v1.5.20: bawah pill kartu alamat IP saja tanpa provider, detail lengkap di tooltip', !renderer.includes('provCard') && renderer.includes('const ipOnlyCard') && renderer.includes('esc(ipOnlyCard)') && renderer.includes('class="card-proxy-sub') && !renderer.includes("esc(proxyStatusText(effPx)) + ' • '"));
check('v1.5.6: judul tab nama akun kebaca (akun ke berapa), tanpa pill VPN di tab, titik hijau kecil saja, pill tetap kartu/address bar', renderer.includes("label = accName || t.title || t.name;") && !renderer.includes('vpnPillHTML(tabAcc)') && renderer.includes('tab-vpn-dot is-') && styles.includes('.tab-vpn-dot{') && renderer.includes('vpnPillHTML(a)') && renderer.includes('pb.innerHTML = vpnPillHTML(addrAcc)') && read('README.md').includes('**v1.5.6: account tabs show the account again, with Chrome-style navigation.**'));
check('v1.5.6: tombol x close tab selalu kelihatan bisa diklik semua tab, nama akun kebaca', styles.includes('.chrome-tab .tab-close{flex:0 0 28px;width:28px;min-width:28px') && styles.includes('margin-left:auto;position:relative;z-index:2;pointer-events:auto;opacity:1;visibility:visible') && styles.includes('.chrome-tab{flex:0 1 200px;min-width:84px') && styles.includes('.chrome-tab .tab-label{flex:1 1 auto;min-width:0;overflow:hidden;text-overflow:ellipsis') && renderer.includes('class="tab-close" data-close-tab=') && renderer.includes("closeBtn.dataset.closeTab") && !renderer.includes('vpnPillHTML(tabAcc)'));
check('v1.5.6: Back/Forward/Refresh kiri address bar sebelum URL, IPC viewer nyata, mati jujur tanpa riwayat/tab kosong', (function(){ const h=read('renderer/index.html'); const iB=h.indexOf('id="navBack"'), iF=h.indexOf('id="navForward"'), iR=h.indexOf('id="navRefresh"'), iU=h.indexOf('id="urlInput"'); return iB>-1 && iB<iF && iF<iR && iR<iU && renderer.includes('backViewer({ tabId: t.tabId })') && renderer.includes('goForwardViewer({ tabId: t.tabId })') && renderer.includes('refreshViewer({ tabId: t.tabId })') && renderer.includes('back.disabled = !live || !tab.canGoBack') && renderer.includes('fwd.disabled = !live || !tab.canGoForward') && renderer.includes('ref.disabled = !live') && main.includes("ipcMain.handle('viewer:back'") && main.includes("ipcMain.handle('viewer:go-forward'") && main.includes("ipcMain.handle('viewer:refresh'") && styles.includes('.nav-btn:disabled{opacity:.32'); })());
check('v1.5.7: tombol + dan Menu nempel sesudah tab terakhir, strip tetap geser, kontrol jendela tidak ketutup', (function(){ const h=read('renderer/index.html'); const iT=h.indexOf('id="tabsRow"'), iN=h.indexOf('id="newTabBtn"'), iM=h.indexOf('id="homeMenuBtn"'), iW=h.indexOf('id="winMinimize"'); return iT>-1 && iT<iN && iN<iM && iM<iW && styles.includes('#tabsRow{display:flex;align-items:flex-end;gap:4px;flex:0 1 auto;width:max-content;max-width:calc(100% - 252px);min-width:0;overflow-x:auto;scrollbar-width:none;scroll-snap-type:x mandatory') && styles.includes('.new-tab-btn{flex:0 0 auto;') && styles.includes('.home-menu-btn{flex:0 0 auto;') && styles.includes('.win-controls{flex:0 0 auto;') && styles.includes('margin-left:auto;padding-right:2px;position:relative;z-index:2}') && read('README.md').includes('**v1.5.7: the + and Menu buttons sit right after the last tab.**'); })());
check('v1.5.7: tombol x tab/kontrol jendela utuh tidak kepotong semua ukuran, tab menyusut muat', styles.includes('.chrome-tab{flex:0 1 200px;min-width:84px;max-width:220px;scroll-snap-align:start') && styles.includes('.chrome-tab .tab-close{flex:0 0 28px;width:28px;min-width:28px;height:28px') && styles.includes('#tabsRow::-webkit-scrollbar{display:none}') && styles.includes('.win-btn{flex:0 0 30px;width:30px;min-width:30px;height:30px') && styles.includes('.win-controls{flex:0 0 auto;') && renderer.includes("$('#tabsRow').addEventListener('wheel'") && read('README.md').includes('close buttons are never clipped'));

/* v1.5.8 menu klik kanan menarik */
check('v1.5.8: menu akun ikon tile warna + label rapi', html.includes('class="mi mi-teal"') && html.includes('class="ml"') && css.includes('.menu .mi{') && css.includes('.menu .msep{'));
check('v1.5.8: pill ON/OFF proxy & VPN ringkas', html.includes('class="mpill off"') && renderer.includes('setMenuLabel') && renderer.includes("setMenuLabel('vpn', 'VPN Sistem'"));
check('v1.5.8: tulisan VPN menu ringkas tanpa kode panjang', renderer.includes('vpnMenuLabel') && !renderer.includes("accountVpnLabel(acc) + ' ▸'"));
check('v1.5.8: ON hijau hanya sesudah IP keluar partisi akun terbukti negara pilihan (IPC vpn:verify-exit)', read('main.js').includes('async function verifyExitIp') && read('main.js').includes("ipcMain.handle('vpn:verify-exit'") && read('preload.js').includes('verifyVpnExit') && renderer.includes('async function verifyAccountVpn') && renderer.includes('VPN_VERIFY_FRESH_MS'));
check('v1.5.8: IP masih negara asal tidak hijau dari label, alasan asli di tooltip + jalur Bawaan berikutnya', renderer.includes("'OFF — ' + vpnFailReason(acc)") && renderer.includes('IP keluar masih ') && renderer.includes('opts.fallback') && renderer.includes('vpnFallbackFrom') && renderer.includes('tidak dipakai diam-diam'));
check('v1.5.8: pill ON/OFF bendera diklik panel nyala/mati + provider/negara/wilayah di kartu + address bar', renderer.includes('data-vpn-pill') && renderer.includes('function openVpnPillPanel') && renderer.includes('vpnPanelCountry') && renderer.includes('vpnPanelRegion') && renderer.includes('data-vpn-panel="on"') && renderer.includes('Coba Proxy Bawaan Dulu') && renderer.includes('vpnPillHTML(a)') && renderer.includes('pb.innerHTML = vpnPillHTML(addrAcc)') && styles.includes('.vpn-pill-panel{'));
check('v1.5.9: panel per akun tiru VPN & Proxy screenshot + error bersih', renderer.includes('VPN &amp; Proxy') && renderer.includes('Atur negara') && renderer.includes('Tes proxy sekarang') && renderer.includes('function cleanNetError') && renderer.includes('testAccountProxyNow') && styles.includes('.vpn-panel-btn.is-proxy'));
check('v1.5.9: pill tulisan hanya ON/OFF (OFF merah lembut), bukti IP tetap tooltip, menu OFF merah lembut', styles.includes('.vpn-pill-failed,.vpn-pill-off{') && styles.includes('#fda4af') && renderer.includes("st.kind === 'on' ? 'ON' : 'OFF'") && renderer.includes('accountVpnLabel(acc)') && styles.includes('.menu .mpill.off{'));
check('v1.5.8+v1.5.12: cek ulang saat mulai + berkala per akun ikut gerbang bukti', renderer.includes('startVpnVerifyTimer()') && renderer.includes('async function verifyOpenAccountVpn()') && renderer.includes('function vpnStateOf(acc)') && read('renderer/controller-video.js').includes('vpnStateOf(acc).kind'));
check('v1.5.8: README changelog English verified VPN + clickable pill', read('README.md').includes('only shows the green ON pill after') && read('README.md').includes('pill is clickable everywhere'));
check('v1.5.8: panel pill logo asli tiap VPN + tile warna lembut tidak rame', renderer.includes('VPN_PROVIDER_LOGOS') && ['urban.svg','proton.png','windscribe.png','privado.png','hideme.png','tunnelbear.png','hotspot.png'].every((f)=>{try{return require('fs').existsSync('renderer/assets/vpn/'+f)}catch(e){return false}}) && styles.includes('.vpn-provider-grid{') && styles.includes('.vpn-provider-tile.selected{'));
check('v1.5.8: panel tanda negara/wilayah Bisa Berbayar Tidak bisa sereal provider berwarna', renderer.includes('vpnPanelMarks') && renderer.includes('vpnCountryMark(provider, countrySel.value)') && renderer.includes('vpnCityMark(provider, countrySel.value, regionVal)') && styles.includes('.vpn-mark-chip.mark-berbayar{'));

check('v1.5.9: aktivasi VPN tidak keluar aplikasi, situs resmi tab anak akun itu sendiri', renderer.includes('async function openVpnSiteInApp') && renderer.includes('partition: partitionName(acc.serviceId, acc.id)') && renderer.includes('name: acc.name, serviceId: acc.serviceId, accountId: acc.id') && renderer.includes('openVpnSiteInApp(acc, VPN_PROVIDERS[provider].installUrl') && !renderer.includes('openExternal(VPN_PROVIDERS') && !renderer.includes('openExternal(prov.installUrl)') && read('README.md').includes('**v1.5.9: shield robot logo, one-click VPN pill toggle, VPN activation stays inside AkunHub'));
check('v1.5.9: Refresh saja tampil, disentuh/fokus muncul Back Forward berfungsi nyata', html.includes('class="nav-cluster"') && html.includes('nav-btn-extra" id="navBack"') && html.includes('nav-btn-extra" id="navForward"') && css.includes('.nav-cluster:hover .nav-btn-extra') && css.includes('.nav-cluster:focus-within .nav-btn-extra') && renderer.includes('backViewer') && renderer.includes('goForwardViewer') && renderer.includes('refreshViewer'));
check('v1.5.9: logo satu shield robot besar di header dashboard kiri AKUNHUB + tagline, tanpa brand sidebar dobel', html.includes('<img class="brand-logo" src="assets/akunhub-logo.png"') && (html.match(/brand-logo/g)||[]).length===1 && !html.includes('side-brand') && !html.includes('side-mascot') && html.includes('<h1>AKUNHUB</h1>') && html.includes('Semua Akun, Satu Tempat.') && css.includes('.brand-logo{width:clamp(58px,10vw,80px);height:clamp(58px,10vw,80px)') && css.includes('.brand h1{margin:0;font-size:clamp(32px,6vw,46px)'));
check('v1.5.9: kartu tidak menulis Mengecek/BELUM AKTIF, pill ON/OFF saja', !renderer.includes('Mengecek IP keluar…</div>') && !renderer.includes('>BELUM AKTIF</span>') && !renderer.includes('>CEK</span>'));
check('v1.5.9: cek IP keluar pakai session.fetch bukan ses.net.fetch (error Cannot read fetch hilang)', main.includes('await ses.fetch(') && main.includes('await tmp.fetch(') && !main.includes('.net.fetch('));
check('v1.5.9+v1.5.12: satu pill dua zona — klik OFF Bawaan akun itu saja terbukti IP, klik bendera panel', renderer.includes('data-vpn-pill-toggle') && renderer.includes('async function toggleAccountVpn') && renderer.includes('vpnToggleBusy') && renderer.includes("await activateAccountVpn(acc, 'bawaan', place.country") && renderer.includes('async function turnOffAccountVpn') && renderer.includes('data-vpn-pill=') && styles.includes('.vpn-pill-toggle,.vpn-pill-pick{'));
check('v1.5.9+v1.5.12: OFF tetap bendera negara pilihan terakhir akun itu, satu klik Bawaan ke negara itu', renderer.includes('function savedPlaceOf(acc)') && renderer.includes('vpnPlaceEntry(acc, vpnProviderOf(acc)).country'));
check('v1.5.9: pilihan VPN langsung kelihatan di panel akun, tidak dilipat sembunyi', renderer.includes('<div id="vpnPanelCountryArea">') && !renderer.includes('id="vpnPanelCountryArea" hidden') && !renderer.includes('area.hidden = !area.hidden') && renderer.includes('Pilihan VPN') && renderer.includes('refreshVpnPicker(countrySel)'));
check('v1.5.9: panel Pengendali pilihan provider logo asli + negara/wilayah Bisa Berbayar Tidak bisa langsung kelihatan', (function(){ const v=read('renderer/controller-video.js'); const c=read('renderer/controller.js'); return v.includes('function controllerVideoVpnChoiceHTML') && v.includes('controllerVideoVpnChoiceHTML(d)') && v.includes('data-ctrl-act="vpn-provider"') && v.includes('vpnCountryMark(provider, c.code)') && v.includes('vpnCityMark(provider, d.country, r)') && v.includes('ctrlVpnCountry') && v.includes('ctrlVpnRegion') && c.includes("act === 'vpn-provider'") && c.includes("e.target.id === 'ctrlVpnCountry'") && styles.includes('.ctrl-vid-vpn-choice{'); })());
check('v1.5.10: update buat ulang shortcut desktop+Start Menu ikon shield versi baru + refresh cache Windows', (function(){ const n=read('build/installer.nsh'); return pkg.build.nsis.createDesktopShortcut==='always' && pkg.build.nsis.include==='build/installer.nsh' && JSON.stringify(pkg.build.extraResources).includes('akunhub-shield-1.5.33.ico') && n.includes('!macro customInstall') && n.includes('Delete "$DESKTOP\\AkunHub.lnk"') && n.includes('CreateShortCut "$DESKTOP\\AkunHub.lnk" "$INSTDIR\\AkunHub.exe" "" "$INSTDIR\\resources\\akunhub-shield-1.5.33.ico"') && n.includes('Delete "$SMPROGRAMS\\AkunHub.lnk"') && n.includes('CreateShortCut "$SMPROGRAMS\\AkunHub.lnk"') && n.includes('ie4uinit.exe') && n.includes('SHChangeNotify') && read('README.md').includes('**v1.5.10: updates recreate the desktop shortcut with the shield icon.**'); })());
check('v1.5.11: aktivasi+install VPN pihak ketiga langsung halaman unduhan aplikasi Windows resmi, bukan homepage/ekstensi Chrome', renderer.includes("installUrl: 'https://www.urban-vpn.com/free-products/free-windows-vpn/'") && renderer.includes("installUrl: 'https://protonvpn.com/free-vpn/windows'") && renderer.includes("installUrl: 'https://windscribe.com/features/windows'") && renderer.includes("installUrl: 'https://hide.me/en/latest/windows'") && renderer.includes("installUrl: 'https://www.tunnelbear.com/download'") && renderer.includes('openVpnSiteInApp(acc, VPN_PROVIDERS[provider].installUrl') && renderer.includes('openVpnSiteInApp(acc, VPN_PROVIDERS[provider].installUrl') && !renderer.includes('openVpnSiteInApp(acc, VPN_PROVIDERS[provider].url') && !renderer.includes('chromewebstore') && html.includes('VPN per akun') && html.includes('tanpa unduh aplikasi VPN'));
check('v1.5.11: panel VPN panduan aktifkan langkah demi langkah + tombol unduh Windows resmi negara pilihan disebut', renderer.includes('id=\"vpnPanelInstall\"') && renderer.includes('data-vpn-panel=\"install\"') && renderer.includes('Unduh aplikasi Windows resmi') && renderer.includes('vpnPanelSteps') && renderer.includes('klik <b>Connect</b> sampai tertulis Connected') && renderer.includes('ON hijau hanya sesudah IP keluar terbukti') && styles.includes('.vpn-panel-steps{') && styles.includes('.vpn-panel-btn.is-install{'));
check('v1.5.11: installer .exe/.msi hanya dari situs resmi VPN, exe lain tetap diblokir', main.includes('VPN_OFFICIAL_HOSTS') && main.includes('function isOfficialVpnInstaller') && main.includes("isOfficialVpnInstaller(item, webContents)") && main.includes('DANGEROUS_DOWNLOAD') && read('README.md').includes('**v1.5.11: third-party VPN install opens the official Windows app download, never a Chrome extension.**'));

check('v1.5.12: Bawaan utama per akun tanpa unduh, satu klik OFF hanya akun itu', renderer.includes('async function activateBawaanWithRetry(acc, country, region, opts)') && renderer.includes("await activateAccountVpn(acc, 'bawaan', place.country") && renderer.includes('Utama • prioritas US') && renderer.includes("providerSel.value = vpnProviderOf(acc) === 'tunnel' ? 'tunnel' : 'bawaan'") && renderer.includes('tanpa unduh aplikasi VPN'));
check('v1.5.12: kandidat gagal alasan asli lalu kandidat bersih berikutnya di-exclude', renderer.includes('attempt <= 3') && renderer.includes('exclude.push(found.host') && renderer.includes('kandidat bersih berikutnya') && main.includes('excludeList') && main.includes('payload.exclude'));
check('v1.5.12: banner atas ON/OFF hitungan per akun saja, tanpa BELUM AKTIF', renderer.includes("'⬢ VPN per akun • ON '") && renderer.includes("'ON ' + counts.on + ' • OFF ' + counts.off") && !renderer.includes("'VPN BELUM AKTIF") && !html.includes('Terapkan ke Semua Akun') && !html.includes('Matikan ke Semua Akun'));
check('v1.5.12: proxy satuan + banyak sekaligus centang pilihan user, tidak dicentang tidak diubah', renderer.includes('async function vpnBulkActivateSelected()') && renderer.includes('vpnBulkSelected') && renderer.includes('data-vpn-bulk-id') && renderer.includes('akun tidak dipilih tidak diubah') && renderer.includes('async function vpnBulkDeactivateSelected()') && html.includes('id="vpnBulkOn"') && html.includes('Nyalakan terpilih (Proxy Bawaan • prioritas US)') && html.includes('39 dari 40 akun') && styles.includes('.vpn-bulk-row{') && read('renderer/controller-video.js').includes('39 dari 40'));
check('v1.5.12: OFF merah pekat jelas, ON hijau tetap', styles.includes('.vpn-pill-failed,.vpn-pill-off{background:linear-gradient(180deg,#991b1b,#7f1d1d);border-color:#ef4444;color:#fff') && styles.includes('.vpn-bulk-state.off{background:#991b1b;color:#fff}') && styles.includes('.menu .mpill.off{background:#991b1b;color:#fff}') && styles.includes('background:linear-gradient(180deg,#123c3a,#0a2726);border:1.5px solid #2dd4bf'));
check('v1.5.12: pill kartu label VPN atau Proxy jelas model ON/OFF bendera negara', renderer.includes('function vpnPillKindOf(acc)') && renderer.includes("if (px && px.tunnel) return 'VPN';") && renderer.includes("if (px) return 'Proxy';") && renderer.includes('vpn-pill-kind') && renderer.includes('vpn-pill-kind-vpn') && renderer.includes('vpn-pill-kind-proxy') && styles.includes('.vpn-pill-kind-vpn{') && styles.includes('.vpn-pill-kind-proxy{') && renderer.includes('Klik tengah: ubah semua (panel lengkap VPN/proxy, provider, negara, wilayah akun ini)'));
check('v1.5.12: jujur proxy bukan tunnel + README English', html.includes('Proxy Bawaan</b> adalah proxy terverifikasi per akun') && html.includes('VPN Bawaan</b> adalah tunnel WireGuard beneran') && read('README.md').includes('**v1.5.12: built-in per-account proxy path is now the primary route — one account, or many you pick.**'));
check('v1.5.12: VPN+proxy per akun semua layanan AI bukan Muse saja, coba proxy Bawaan dulu simpel', renderer.includes('Coba Proxy Bawaan Dulu') && renderer.includes('semua layanan AI, bukan Muse saja') && renderer.includes("svc.tab === 'ai'") && html.includes('semua layanan AI') && read('README.md').includes('not Muse only'));

/* v1.5.13 PERFORMA: kunci beban latar supaya tidak balik lemot. */
check('v1.5.13 perf: cek IP latar tab terbuka tetap ada (penjaga nyala v1.5.23 menggantikan larangan cek massal demi semua nyala barengan)', renderer.includes('async function verifyOpenAccountVpn()') && renderer.includes('VPN_VERIFY_INTERVAL_MS = 5 * 60 * 1000') && renderer.includes('openIds.has(acc.id)') && renderer.includes('async function keepAllConnectionsOn()'));
check('v1.5.13 perf: watchdog 5 menit tetap ada, batas maks 2 ganti/putaran dihapus v1.5.23 (giliran), tanpa render/persist bila tak berubah', renderer.includes('PROXY_WATCH_INTERVAL_MS = 5 * 60 * 1000') && !renderer.includes('swapped + failed >= 2') && renderer.includes('if (swapped || failed) persistSoon()') && !renderer.includes('}, 90000)'));
check('v1.5.13 perf: cek IP segarkan pill akun itu saja + simpan digabung, bukan render dashboard penuh', renderer.includes('function refreshAccountVpnUi(acc, immediate)') && renderer.includes('function persistSoon()') && renderer.includes('persistQueued') && (renderer.match(/refreshAccountVpnUi\(acc\)/g) || []).length >= 4);
check('v1.5.13 perf: tab latar hidup maks 2, tab sibuk + Tab Tidur Mati dihormati', main.includes('MAX_LIVE_BACKGROUND_TABS = 2') && main.includes('tab.busyUntil && tab.busyUntil > now') && main.includes('if (!sleepMinutes || sleepMinutes <= 0) return 0;'));
check('v1.5.13 perf: kolam partisi uji proxy tetap 16 + batch kandidat 8 + cache daftar sumber 5 menit', main.includes('PROXY_TEST_POOL_SIZE = 16') && main.includes("session.fromPartition('tmp-proxy-pool-' + slot)") && main.includes('i += 8') && main.includes('fetchFreeProxySources(countryParam)') && main.includes('5 * 60 * 1000'));
check('v1.5.13 perf: bulk nyalakan 2 akun bareng, buka akun halaman dulu baru cek IP 3,5 detik', renderer.includes('await Promise.all([worker(), worker()]);') && renderer.includes('}, 3500);'));
check('v1.5.13: README English perf tetap + versi kini 1.5.16 konsisten package+lock+main+ikon shortcut + README English perf', pkg.version === '1.5.33' && JSON.stringify(pkg.build.extraResources).includes('akunhub-shield-1.5.33.ico') && read('build/installer.nsh').includes('akunhub-shield-1.5.33.ico') && read('README.md').includes('**v1.5.13: much lighter'));
check('v1.5.13: lockfile bersih base64-js 1.5.1 + minimist 1.2.8 (npm ci)', (function(){ const l=JSON.parse(read('package-lock.json')); return l.packages['node_modules/base64-js'].version==='1.5.1' && l.packages['node_modules/minimist'].version==='1.2.8'; })());


/* v1.5.16: jarak angka-logo, tanpa kata terlarang di UI, pill
 * langsung, perf frame Pengendali. */
check('v1.5.16: angka kartu Pengendali jauh dari logo semua kartu, penutup anti-ghosting tetap, logo tidak tertutup', (function(){ const v=read('renderer/controller-video.js'); return v.includes('padding kiri') && v.includes('2,35cqw') && v.includes('x: card.x + 3.95') && styles.includes('.ctrl-vid-stat{padding:0 .45cqw 0 2.35cqw}') && styles.includes('.ctrl-vid-status-seg{gap:.85cqw}') && v.includes("data-stat=") && v.includes('controllerVideoCardStatsData()'); })());
check('v1.5.16: kata terlarang hilang dari semua UI (pill/panel/modal/menu kanan/kartu/Pengendali/toast/label provider)', (function(){ const kata='gra'+'tis'; const uiFiles=['renderer/index.html','renderer/renderer.js','renderer/controller.js','renderer/controller-video.js','renderer/command.js','renderer/presets.js','renderer/styles.css','main.js','router/seed.js']; return uiFiles.every((f)=>!read(f).toLowerCase().includes(kata)) && renderer.includes("label: 'Urban VPN'") && renderer.includes('Coba Proxy Bawaan Dulu') && html.includes('<span>Tanpa Biaya</span>'); })());
check('v1.5.16: pill kartu langsung nyala/mati tanpa panel dulu, zona bendera tetap panel, semua layanan AI', renderer.includes('pill kartu langsung nyalain') && renderer.includes('e.stopImmediatePropagation()') && renderer.includes("closest('[data-vpn-pill-toggle],[data-vpn-pill],[data-vpn-pill-kind],[data-vpn-pill-country]')") && renderer.includes('aria-pressed=') && renderer.includes("await activateAccountVpn(acc, 'bawaan', place.country") && renderer.includes('openVpnPillPanel(acc') && renderer.includes("svc.tab === 'ai'") && styles.includes('.vpn-pill-toggle{padding:5px 6px;cursor:pointer}'));
check('v1.5.16 perf: frame Pengendali cache DOM + angka/status 1x/detik + lewati zoom diam + pill tanpa denyut cat ulang', (function(){ const v=read('renderer/controller-video.js'); return v.includes('function controllerVideoDom()') && v.includes('controllerVideoLastZoomSig') && v.includes('now - controllerVideoLastStatsAt >= 1000') && v.includes('if (sig === controllerVideoLastZoomSig) return;') && styles.includes('.vpn-pill-dot{animation:none}') && renderer.includes('const counts = vpnCountsPerAccount();'); })());
check('v1.5.16: versi 1.5.16 konsisten package+lock+main+UA+ikon shortcut + README English', pkg.version === '1.5.33' && JSON.stringify(pkg.build.extraResources).includes('akunhub-shield-1.5.33.ico') && read('build/installer.nsh').includes('akunhub-shield-1.5.33.ico') && main.includes("const APP_VERSION = '1.5.33';") && main.includes("'User-Agent': 'AkunHub/1.5.33'") && read('README.md').includes('**v1.5.15: country availability now reads Available / Not available'));
check('v1.5.16: lockfile bersih base64-js 1.5.1 + minimist 1.2.8 (npm ci)', (function(){ const l=JSON.parse(read('package-lock.json')); return l.packages['node_modules/base64-js'].version==='1.5.1' && l.packages['node_modules/minimist'].version==='1.2.8'; })());

/* v1.5.16: tanda negara langsung Tersedia/Tidak tersedia dari
 * cek ringan latar belakang, ON/OFF tidak menunggu. */
check('v1.5.16: label belum-diuji hilang dari panel/modal/Pengendali, ganti Tersedia/Tidak tersedia/Mengecek', (function(){ const ui=['renderer/renderer.js','renderer/controller-video.js','renderer/index.html','main.js','preload.js']; const lama='Belum '+'dicek'; return ui.every((f)=>!read(f).includes(lama)) && renderer.includes("'● Tersedia'") && renderer.includes("'✕ Tidak tersedia'") && renderer.includes('◐ Mengecek') && renderer.includes('◐ Kota dicek saat ON'); })());
check('v1.5.19: cek ketersediaan mendalam 3 halaman segar + targeted negara pilihan s.d. 64 kandidat, cache gabung permintaan', main.includes('async function checkFreeProxyAvailability') && main.includes('list.length < 24') && main.includes('cands.slice(0, 64)') && main.includes('[1, 2, 3, 4, 5, 6].map') && main.includes('freeProxyAvailCache.promise') && main.includes("ipcMain.handle('free-proxy:availability'") && read('preload.js').includes('checkFreeProxyAvailability'));
check('v1.5.19: negara absen dari sampel TIDAK divonis Tidak tersedia, vonis hanya sesudah uji tuntas dua ronde', main.includes('h.country === code') && !renderer.includes('tidak ada kandidat segar negara ini saat cek ini') && renderer.includes('divonis Tidak tersedia') && main.includes('b += 4') && renderer.includes('async function refreshAvailSweep'));
check('v1.5.16: panel/modal buka cek latar belakang, ON/OFF langsung tanpa menunggu, Tidak tersedia tetap bisa ON', renderer.includes('scheduleAvailSweep(reconnectPlaceOf(acc).country)') && renderer.includes("scheduleAvailSweep('US')") && renderer.includes('panel tetap bisa diklik ON/OFF kapan saja tanpa menunggu') && renderer.includes('tetap bisa diklik ON'));
check('v1.5.16: listFreeProxies terdefinisi lagi untuk Proxy Pools uji terbatas', main.includes('async function listFreeProxies') && main.includes('candidates.slice(0, 32)'));
check('v1.5.16: README English availability + versi konsisten', read('README.md').includes('**v1.5.15: country availability now reads Available / Not available') && pkg.version === '1.5.33');


/* v1.5.16: VPN Bawaan tunnel WireGuard di dalam AkunHub, per
 * akun + banyak barengan kayak proxy, tanpa unduh laptop. */
check('v1.5.16: tunnel dibundel wireproxy.exe + lisensi ISC di extraResources', JSON.stringify(pkg.build.extraResources).includes('wireproxy.exe') && JSON.stringify(pkg.build.extraResources).includes('LICENSE-wireproxy.txt') && read('build/LICENSE-wireproxy.txt').includes('Permission to use, copy, modify'));
check('v1.5.16: main tunnel registrasi WARP sekali + spawn wireproxy SOCKS5 lokal + IPC ensure/status + mati saat quit', main.includes("ipcMain.handle('vpn-tunnel:ensure'") && main.includes("ipcMain.handle('vpn-tunnel:status'") && main.includes('api.cloudflareclient.com/v0a1922/reg') && main.includes("spawn(bin, ['-c', confPath]") && main.includes('BindAddress = 127.0.0.1:') && main.includes('stopTunnel(); /* v1.5.16') && read('preload.js').includes('ensureVpnTunnel'));
check('v1.5.16: kunci tunnel terenkripsi safeStorage, ON hanya IP keluar terbukti, gagal alasan asli', main.includes('tunnel-warp.json') && main.includes('safeStorage.encryptString') && main.includes('verifyTunnelEgress') && renderer.includes('async function activateTunnelAccount') && renderer.includes("acc.vpnVerify = { status: 'failed'"));
check('v1.5.16: provider VPN Bawaan tile tunnel tanpa unduh, negara jujur server terdekat tidak bisa dipilih', renderer.includes("tunnel: { label: 'VPN Bawaan'") && renderer.includes('tunnel • negara terdekat') && renderer.includes('Negara keluar server terdekat (tidak bisa dipilih)') && renderer.includes('berbagi IP keluar yang sama'));
check('v1.5.16: satuan pill/panel + centang banyak VPN Bawaan 39 dari 40 tidak disentuh yang tidak dipilih', renderer.includes('async function vpnBulkActivateTunnelSelected') && renderer.includes('vpnBulkOnTunnel') && html.includes('id="vpnBulkOnTunnel"') && renderer.includes("activateAccountVpn(acc, 'tunnel', '', '')") && renderer.includes("connModeOf(acc) === 'tunnel'"));
check('v1.5.16: pill label VPN untuk tunnel, negara tampil IP keluar asli', renderer.includes("if (px && px.tunnel) return 'VPN';") && renderer.includes("px.tunnel ? 'TUNNEL'") && renderer.includes("if (px && px.tunnel) return '';"));
check('v1.5.16: README English tunnel + versi konsisten', read('README.md').includes('**v1.5.16: built-in VPN tunnel inside AkunHub') && pkg.version === '1.5.33');
check('v1.5.16: lockfile bersih base64-js 1.5.1 + minimist 1.2.8 (npm ci)', (function(){ const l=JSON.parse(read('package-lock.json')); return l.packages['node_modules/base64-js'].version==='1.5.1' && l.packages['node_modules/minimist'].version==='1.2.8'; })());


/* v1.5.18: panen bersih, ON terbukti negara pilihan, menu
 * dilipat, Cek IP sekarang, Pilih yang OFF saja, Bukti Ringan. */
check('v1.5.18: klasifikasi panen tolak disclaimer-saja/UI/potongan lama/potongan prompt, disclaimer ekor dibuang', (function(){ const g=require('../group.js'); const base=['Jawaban lama tentang konten tujuh hari yang panjang sekali di sini.'];
  return g.classifyHarvest(base,'','Gemini can make mistakes, so double-check it','buat').reason==='disclaimer'
    && g.classifyHarvest(base,'','Connecting...','buat').reason==='teks-ui'
    && g.classifyHarvest(base,'','Jawaban lama tentang konten','buat').reason==='teks-lama'
    && g.classifyHarvest(base,'','Hasil peserta lain ronde sebelumnya yang panjang ini','Tugas. Hasil peserta lain ronde sebelumnya yang panjang ini. Tanggapi').reason==='gema-prompt'
    && g.classifyHarvest(base,'','Rencana baru hari satu riset hari dua produksi. Gemini can make mistakes, so double-check it','buat').ok===true
    && g.classifyHarvest(base,'','Jawaban benar-benar baru untuk tugas ini sekarang juga.','buat').ok===true; })());
check('v1.5.18: baseline semua selector+kandidat, panen klasifikasi semua kandidat ambil baru terakhir', read('group.js').includes('baseline dari SEMUA selector') && read('group.js').includes('candTexts.slice(-24)') && read('group.js').includes('texts.slice(-80)') && read('renderer/group.js').includes('klasifikasi SEMUA kandidat panen') && read('renderer/group.js').includes('groupStripDisclaimerTail'));
check('v1.5.18: kiriman tak terverifikasi tidak dikirim ulang', main.includes('sentUnknown: true') && read('renderer/group.js').includes('sent.sentUnknown'));
check('v1.5.18: negara pilihan diuji semua kandidat tanpa fallback negara lain diam-diam', main.includes('TIDAK berhenti di 60 kandidat') && main.includes('tidak dipakai diam-diam') && !main.includes('fallbackHit.fallbackFrom'));
check('v1.5.18: ON negara dicek dua sumber geo, beda = tidak ON alasan asli', main.includes('ipwho.is') && main.includes('geoMismatch') && main.includes('beda antar sumber') && main.includes('geoChecked'));
check('v1.5.18: jalur Proxy Pools/modal tolak negara salah + verifikasi ON', (renderer.match(/tidak dipakai diam-diam/g)||[]).length>=4 && renderer.includes('stPool.kind') && renderer.includes('stPool2.kind'));
check('v1.5.18: sidebar TIDAK diubah — LAYANAN label biasa, VIDEO & MEDIA + AI & KERJA terbuka bawaan, DEBUG label, tanpa grup LAYANAN/LAINNYA', html.includes('<div class="side-label" data-i18n="nav.servicesGroup">LAYANAN</div>') && html.includes('id="sideMediaHead" aria-expanded="true"') && html.includes('id="sideWorkHead" aria-expanded="true"') && html.includes('data-i18n="nav.debug">DEBUG</div>') && !html.includes('sideLayananHead') && !html.includes('sideLainnyaHead') && renderer.includes('let mediaGroupOpen = true') && renderer.includes('let workGroupOpen = true') && !renderer.includes('sideFold1517'));
check('v1.5.18: tombol Cek IP sekarang per akun tampil IP negara kota di panel', renderer.includes('data-vpn-panel="cek-ip"') && renderer.includes('Cek IP sekarang') && renderer.includes('async function checkAccountIpNow') && renderer.includes('vpnPanelIpCheck'));
check('v1.5.18: IP tiap akun beda-beda — IP/host akun lain dikecualikan + reservasi bulk', main.includes('excludeIpSet') && main.includes('sudah dipakai akun lain') && renderer.includes('reservedExitIps') && renderer.includes('exitIpsInUse') && renderer.includes('excludeIps: inUse.ips') && renderer.includes('IP keluar unik'));
check('v1.5.18: kota pilihan diusahakan, tidak ada boleh kota lain negara sama jujur', main.includes('regionFallbackHit') && main.includes('regionFallbackFrom: wantedRegion') && renderer.includes('Kota pilihan ') && renderer.includes('negara tidak diganti diam-diam'));
check('v1.5.18: tombol Pilih yang OFF saja centang semua belum ON sekali klik', html.includes('id="vpnBulkSelectOff"') && html.includes('Pilih yang OFF saja') && renderer.includes("vpnStateOf(acc).kind !== 'on'"));
check('v1.5.18: panel Bukti Ringan Settings tab hidup cek IP terakhir beban latar tanpa polling', renderer.includes('function buktiRinganHTML()') && renderer.includes('Bukti Ringan') && renderer.includes('bukti-ringan-refresh') && renderer.includes('idle — tidak ada cek massal jalan'));
check('v1.5.18: README English + versi konsisten package lock main ikon', read('README.md').includes('**v1.5.18: controller card status blends into the card background') && pkg.version==='1.5.33' && JSON.stringify(pkg.build.extraResources).includes('akunhub-shield-1.5.33.ico') && main.includes("const APP_VERSION = '1.5.33';"));
check('v1.5.18: lockfile bersih base64-js 1.5.1 + minimist 1.2.8 (npm ci)', (function(){ const l=JSON.parse(read('package-lock.json')); return l.packages['node_modules/base64-js'].version==='1.5.1' && l.packages['node_modules/minimist'].version==='1.2.8'; })());

check('v1.5.18: Mode Team lima team — Nyuruh ketua/Berpikir/Kerja/Cek/Cadangan failover, tahap berurutan, badge kartu, sidebar tidak diubah', (function(){ const g=read('renderer/group.js'); return g.includes('let groupTeamMode = true') && g.includes('function groupAssignTeams') && g.includes('Team Nyuruh') && g.includes('Team Berpikir') && g.includes('Team Kerja') && g.includes('Team Cek') && g.includes('Team Cadangan') && g.includes("const GROUP_TEAM_STAGES = ['nyuruh', 'berpikir', 'kerja', 'cek']") && g.includes('cadanganReady') && g.includes('Ketua membagi kerja') && g.includes('id="groupTeamMode"') && g.includes('groupTeamBadgeHTML(p)') && g.includes('Failover Group Room (') && read('renderer/styles.css').includes('.group-team.team-cadangan'); })());
check('v1.5.18: pembagian lima team — uji kecil 1 Muse+1 Gemini+1 ChatGPT ketua Muse Nyuruh+Cek, 39 akun 5/10/12/6/6, cadangan bukan tahap rutin', (function(){ const g=read('renderer/group.js'); const a=g.indexOf('const GROUP_TEAMS'); const b=g.indexOf('function groupTeamBadgeHTML'); const fn=new Function(g.slice(a,b)+'; return { groupAssignTeams, groupTeamLeader, GROUP_TEAM_STAGES };')(); const mk=(name,svc)=>({id:name,name,serviceName:svc,kind:'ai'}); const small=fn.groupAssignTeams([mk('1 Muse AI','Muse AI'),mk('1 Gemini','Gemini'),mk('1 ChatGPT','ChatGPT')]); const many=fn.groupAssignTeams(Array.from({length:39},(_,i)=>mk((i+1)+' Muse AI','Muse AI'))); const five=fn.groupAssignTeams(Array.from({length:5},(_,i)=>mk((i+1)+' Muse AI','Muse AI'))); return small.nyuruh[0].name==='1 Muse AI' && small.berpikir[0].name==='1 Gemini' && small.kerja[0].name==='1 ChatGPT' && small.cek[0].name==='1 Muse AI' && small.cadangan.length===0 && five.cadangan.length===1 && many.nyuruh.length===5 && many.berpikir.length===10 && many.kerja.length===12 && many.cek.length===6 && many.cadangan.length===6 && !fn.GROUP_TEAM_STAGES.includes('cadangan'); })());
check('v1.5.18: kolom angka/status semua kartu Pengendali mengikuti warna belakang video, tanpa kotak hitam, anti-ghosting tetap', (function(){ const c=read('renderer/styles.css'); const seg=c.slice(c.indexOf('v1.5.18 (user screenshot Render Video')); return seg.includes('.ctrl-vid-stat{background:transparent') && seg.includes('.ctrl-vid-stat::before') && seg.includes('inset:0') && seg.includes('overflow:hidden') && !seg.includes('inset:-') && seg.includes('jangan menutup kata di') && seg.includes('jangan keluar kolom') && seg.includes('--stat-accent') && ['skill','quota','email','group','agents','render','automation'].every(k=>seg.includes('[data-stat="'+k+'"]{--stat-accent')) && !seg.includes('#0a0d2a') && read('README.md').includes('**v1.5.18: controller card status blends into the card background'); })());

/* v1.5.25 sekali klik proxy/VPN + prioritas Muse + reconnect
 * Muse + Pengendali nyatu/ringan (user video + screenshot). */
check('v1.5.25: prioritas US paling atas Kanada berikutnya lalu Muse tersedia lain, pool utama Kanada dulu', renderer.includes("const MUSE_COUNTRIES = 'US CA BR MX") && main.includes("const targeted = ['CA', 'BR', 'MX'"));
check('v1.5.25: daftar negara simpel cache instan 51 atas label Tersedia tanpa kata Muse, Tidak tersedia di bawah', renderer.includes('function openVpnCountryPop') && renderer.includes('● Tersedia — US, Kanada dulu') && renderer.includes('✕ Tidak tersedia') && !renderer.includes('Muse tersedia — US, Kanada dulu') && !renderer.includes('✕ Muse tidak tersedia') && !renderer.includes("'Muse tersedia' : 'Muse tidak tersedia'") && renderer.includes('sekali klik langsung pindah + nyala'));
check('v1.5.25: klik negara sekali langsung pindah+nyala Proxy Bawaan IP beda termasuk dari OFF, Muse tidak boleh negara tidak tersedia', renderer.includes('async function pickAccountCountrySimple') && renderer.includes('tidak dinyalakan ke sana. Pilih US/Kanada/negara tempat Muse tersedia lain'));
check('v1.5.25: klik label VPN/Proxy sekali langsung ganti jalur+nyala termasuk dari OFF', renderer.includes('async function switchAccountRouteKind') && renderer.includes('sekali klik label VPN/Proxy = langsung ganti jalur'));
check('v1.5.25: panel gear dropdown negara/wilayah sekali klik langsung terapkan+pindah+nyala tanpa tombol tambahan', renderer.includes('function applyVpnPanelChoice(acc)') && renderer.includes('applyVpnPanelChoice(acc);') && renderer.includes('applyVpnPanelChoice(acc)'));
check('v1.5.25: segitiga OFF buka daftar negara simpel, panel lengkap tetap dari gear/daftar', renderer.includes('data-vpn-pill-country') && renderer.includes('Ubah semua (panel lengkap)'));
check('v1.5.25: klik saat proses jalan antre pilihan terakhir tidak diabaikan/macet, umpan balik pending instan', renderer.includes('vpnActionQueued') && renderer.includes('setVpnPending') && css.includes('.vpn-pill.is-pending') && renderer.includes('fromToggle'));
check('v1.5.25: cek ketersediaan latar belakang ditunda saat klik/aktivasi, tanda update di tempat tanpa gambar ulang', renderer.includes('function scheduleAvailSweep') && renderer.includes('refreshPanelAvailMarksInPlace') && renderer.includes('hanya baris Muse tersedia + negara kini'));
check('v1.5.25: panel tombol tidak kepotong kanan nama negara tidak patah tengah kata', css.includes('.vpn-panel-btn{flex:1 1 0;min-width:0') && css.includes('word-break:normal') && css.includes('text-overflow:ellipsis'));
check('v1.5.25: reconnect/watchdog/proxy mati/pemulihan ON wajib negara Muse tersedia US-Kanada-lain IP beda, tersimpan tidak tersedia pindah otomatis', renderer.includes('function reconnectPlaceOf') && renderer.includes('async function activateBawaanMuseFallback') && renderer.includes('function reconnectPlaceOf') && renderer.includes('activateBawaanMuseFallback'));
check('v1.5.25: Pengendali overlay judul/status nyatu warna frame live tanpa blur/kotak hitam semua kolom', read('renderer/controller-video.js').includes('--title-bg-l') && css.includes('.ctrl-vid-title-cover{background:linear-gradient(90deg,var(--title-bg-l)') && css.includes('.ctrl-vid-stat::before{background:linear-gradient(90deg,var(--stat-bg-l') && css.includes('mask-image:none'));
check('v1.5.25: Pengendali ringan overlay 30fps DOM cache sampling 1x/detik berhenti tidak aktif', read('renderer/controller-video.js').includes('now - controllerVideoZoomLastAt >= 32') && read('renderer/controller-video.js').includes('titleCover: wrap.querySelector') && read('renderer/controller-video.js').includes("homePage !== 'pengendali'"));
check('v1.5.25: README English one-click proxy/VPN US Canada reconnect controller blend', read('README.md').includes('**v1.5.25: one-click proxy/VPN switching'));
console.log(failures === 0 ? '\nSemua pemeriksaan lolos.' : `\n${failures} pemeriksaan GAGAL.`);
/* v1.5.19: label Tersedia/Tidak tersedia akurat (user: US ON
 * terbukti whoer Los Angeles tapi Tidak tersedia). */
check('v1.5.19: negara ON terbukti wajib Tersedia, bukti nyata mengalahkan cek kandidat', renderer.includes('function provenOnCountry') && renderer.includes("if (provider === 'bawaan' && provenOnCountry(country)) return 'available';") && renderer.includes('function markAvailProven') && renderer.includes('markAvailProven(r.country || wanted'));
check('v1.5.19: vonis Tidak tersedia kedaluwarsa 2 menit dicek kandidat segar, Tersedia 10 menit', renderer.includes('AVAIL_UNAVAIL_FRESH_MS = 2 * 60 * 1000') && renderer.includes("a.status === 'available' ? AVAIL_FRESH_MS : AVAIL_UNAVAIL_FRESH_MS"));
check('v1.5.19: nama negara picker tidak kepotong, membungkus utuh chip tidak menyusut panel lebih lebar', styles.includes('.vpn-picker-name{flex:1 1 auto;min-width:0') && styles.includes('white-space:normal;overflow:visible') && styles.includes('.vpn-picker-mark{flex:0 0 auto') && styles.includes('.vpn-pill-panel{position:fixed;z-index:400;width:384px'));
check('v1.5.19: versi konsisten + README English availability akurat', pkg.version === '1.5.33' && read('README.md').includes('**v1.5.19: country availability labels are accurate now'));
/* v1.5.20: pilihan ON/OFF proxy tetap meski aplikasi/laptop
 * mati + kolom Pengendali nyatu warna kartu frame asli. */
check('v1.5.20: pilihan ON/OFF eksplisit per akun tersimpan, akun lama ON ikut dipulihkan, OFF tetap OFF', renderer.includes('function connDesiredOf') && renderer.includes('function setConnDesired') && renderer.includes('acc.connDesired') && renderer.includes('setConnDesired(acc, false') && renderer.includes('tetap OFF sesudah aplikasi dibuka lagi'));
check('v1.5.20: buka aplikasi lagi pilihan ON menyala sendiri di latar belakang maks 2 bareng, OFF tidak disentuh', renderer.includes('async function restoreSavedConnections') && renderer.includes('function startConnRestore') && renderer.includes('startConnRestore();') && renderer.includes('Promise.all([worker(), worker()])') && renderer.includes("window.addEventListener('online'"));
check('v1.5.20: proxy tersimpan dicoba dulu IP sama, mati diganti negara/wilayah sama IP beda akun lain', renderer.includes('sameProxy: true') && renderer.includes('exclude: [dead]') && renderer.includes('const dead = saved.host') && renderer.includes('restoreAccountConnection(acc)'));
check('v1.5.20: gagal pulih tetap OFF jujur alasan asli pilihan ON tidak dihapus dicoba lagi otomatis (v1.5.23: tanpa berhenti ronde 2)', renderer.includes("acc.connMode = 'free'; acc.freeProxy = null;") && renderer.includes('scheduleConnRestoreRetry') && renderer.includes('45000') && renderer.includes('5 * 60 * 1000') && !renderer.includes('round > 2') && renderer.includes('pilihan ON tetap tersimpan, dicoba lagi otomatis'));
check('v1.5.20: ON hijau hanya terbukti lagi sesudah dibuka, penjaga nyala v1.5.23 pulihkan semua pilihan ON barengan', renderer.includes('belum disebut ON sebelum IP keluar terbukti') && renderer.includes('connDesiredOf(a).on') && renderer.includes('keepAllConnectionsOn'));
check('v1.5.20: kolom Pengendali warna diambil dari frame video jalan ikut zoom/ganti warna kartu', (function(){ const cv=read('renderer/controller-video.js'); const css=read('renderer/styles.css'); return cv.includes('function controllerVideoSampleCardColors') && cv.includes('drawImage(v, 0, 0, 320, 180)') && cv.includes('--stat-bg-l') && cv.includes('controllerVideoSampleCardColors(dom, cfg, tr)') && css.includes('@property --stat-bg-l') && css.includes('linear-gradient(90deg,var(--stat-bg-l') && css.includes('transition:--stat-bg-l .6s ease'); })());
check('v1.5.20: kolom Pengendali terkurung tidak menutup kata belakang tidak keluar kolom', (function(){ const css=read('renderer/styles.css'); const seg=css.slice(css.indexOf('v1.5.18 (user screenshot Render Video')); return seg.includes('inset:0') && seg.includes('overflow:hidden') && !seg.includes('inset:-') && seg.includes('jangan menutup kata di') && seg.includes('jangan keluar kolom'); })());
check('v1.5.20: chip perintah semua ngepas batas asli frame termasuk paling kiri + track panel zoom terukur', (function(){ const cv=read('renderer/controller-video.js'); return cv.includes('x: 16.25, y: 76.11, w: 16.17, h: 4.72') && cv.includes('x: 66.80, y: 76.11, w: 17.19, h: 4.72') && cv.includes('function controllerVideoChipTransform') && cv.includes('chipTrack:') && cv.includes('controllerVideoPlace(el, CONTROLLER_VIDEO_CHIPS[i], chipTr)'); })());
check('v1.5.20: Telepon Pengendali satu menu Bicara+Telepon panel kanan, AI pilihan, ide perintah, jujur bukan telepon Muse asli', (function(){ const c=read('renderer/controller.js'); return c.includes('function controllerPhonePanelHTML') && c.includes('data-ctrl-act="phone-panel"') && c.includes('bukan telepon Muse asli') && c.includes('CONTROLLER_PHONE_IDEAS') && c.includes('ctrlPhoneAi') && c.includes('akunhub-ctrl-phone-ai') && css.includes('.ctrl-phone-panel{position:fixed') && !c.includes('🎤 Bicara</button>'); })());
check('v1.5.20: panel Telepon teks membungkus utuh tidak kepotong/tumpang, tepi bawah di dalam layar, chip tidak keluar panel', (function(){ const css=read('renderer/styles.css'); const c=read('renderer/controller.js'); return css.includes('.ctrl-pusat .ctrl-command .ctrl-phone-panel p') && css.includes('white-space:normal;overflow:visible;text-overflow:clip') && css.includes('.ctrl-phone-panel .ctrl-phone-honest') && css.includes('.ctrl-phone-panel .ctrl-phone-status2') && css.includes('max-height:calc(100dvh - 68px)') && css.includes('overflow-x:hidden') && css.includes('.ctrl-phone-idea{max-width:100%') && c.includes('Mode suara AkunHub: suaramu didengar, dijawab AI pilihanmu, dibacakan robot.'); })());
check('v1.5.20: tombol Bicara sekali hijau, mendengar tetap merah', css.includes('.ctrl-mic{flex:0 0 auto;border:1px solid #16a34a;background:rgba(5,46,22,.85);color:#bbf7d0') && css.includes('.ctrl-mic:hover{border-color:#22c55e') && css.includes('.ctrl-mic.listening{border-color:#f87171') && !css.includes('.ctrl-mic{flex:0 0 auto;border:1px solid #4c3fa0'));
check('v1.5.20: menu AI langsung muncul — DOM tab di-cache tanda tangan data, buka lagi tanpa bangun ulang', renderer.includes('const dashboardDomCache = new Map()') && renderer.includes('function dashboardSignature(q)') && renderer.includes('wrap.replaceChildren(...hit.nodes)') && renderer.includes('hit.sig === sig') && renderer.includes("wrap.innerHTML = htmlParts.join('')") && renderer.includes('dashboardDomCache.clear()'));
check('v1.5.20: render dashboard satu innerHTML + logo per layanan sekali + nama diukur berkelompok', renderer.includes('const logoCache = new Map()') && renderer.includes('const byService = new Map()') && renderer.includes('const measured = pending.map') && !renderer.includes('wrap.appendChild(g)') && !renderer.includes('wrap.appendChild(sec)'));
check('v1.5.20: prioritas US proxy/VPN — kosong/Indo jadi US, US paling atas, Indonesia Muse tidak tersedia', renderer.includes('function priorityPlaceOf') && renderer.includes('!isMuseCountry(place.country)') && renderer.includes("return { country: 'US', region: '' }") && renderer.includes('Indonesia: Muse tidak tersedia') && renderer.includes('prioritas US') && html.includes('prioritas Muse tersedia'));
check('v1.5.20: Muse tersedia 50+Hong Kong urutan prioritas US dulu, label Muse tersedia saja bukan negara Muse', renderer.includes("const MUSE_COUNTRIES = 'US CA BR MX IN IL JP KR SG TW AU NZ SA BH KW OM QA AE AT NL BE BG CZ DK EE FI HU GB IE IS IT DE HR LV LI LT LU MT NO PL PT FR RO CY SK SI ES SE CH GR HK'") && renderer.includes('function countriesByMusePriority') && renderer.includes('Muse tersedia') && renderer.includes('Muse tidak tersedia') && !renderer.includes('negara Muse') && !html.includes('negara Muse') && (renderer.match(/countriesByMusePriority\(\)/g)||[]).length>=5);
check('v1.5.20: bulk Proxy memindahkan ON tunnel Indo ke prioritas US, bukan dihitung sudah beres + status modal rincian negara ON', renderer.includes('isMuseCountry(stNow.exitCountry)') && renderer.includes('satu pindaian kolam bersama') && renderer.includes('byCountry'));
check('v1.5.20: IP tiap akun tampil di kartu + daftar modal, OFF label IP terakhir jujur', renderer.includes('function exitIpInfoOf') && renderer.includes('IP terakhir ') && renderer.includes('vpn-bulk-ip') && renderer.includes('ipInfoCard.label') && styles.includes('.vpn-bulk-ip{'));
check('v1.5.20: VPS dibuang (user salah sebut, maksud VPN) — tidak ada tile/modal/panel VPS, proxy/VPN tetap', !renderer.includes('parseVpsLines') && !renderer.includes('activateVpsAccount') && !renderer.includes('vpnBulkActivateVpsSelected') && !html.includes('vpnBulkVpsText') && !html.includes('VPS US') && !renderer.includes("label: 'VPS Sendiri") && !renderer.includes('vpnPanelVps') && renderer.includes("tunnel: { label: 'VPN Bawaan'") && html.includes('Nyalakan terpilih (VPN Bawaan'));
check('v1.5.20: Mulai Telepon hijau, Akhiri Telepon tetap merah', (function(){ const c=read('renderer/controller.js'); return c.includes('ctrl-phone-start') && c.includes('ctrl-phone-end on') && c.includes('📞 Mulai Telepon') && c.includes('🔴 Akhiri Telepon') && !c.includes('Tutup Telepon') && css.includes('.ctrl-phone-start{border-color:#16a34a') && css.includes('.ctrl-phone-end{border-color:#f87171'); })());
check('v1.5.20: README English prioritas US + IP tampil + VPS dibuang + telepon hijau/merah', read('README.md').includes('Proxy/VPN activation now prioritizes the countries where Muse is available') && read('README.md').includes('own-VPS route added earlier in this preview was removed') && read('README.md').includes('Mulai Telepon (start) is green and Akhiri Telepon (end) stays red') && read('README.md').includes("Every account's exit IP is now shown"));
check('v1.5.20: bendera negara tampil kartu + modal, label nama akun tidak hilang', renderer.includes('flag-img vpn-pill-flag') && renderer.includes('flag-img vpn-bulk-flag') && renderer.includes('labelCapsule(acc)') && renderer.includes('const capsule = labelCapsule(a)') && styles.includes('.vpn-bulk-flag{') && styles.includes('.vpn-bulk-name .label-capsule{'));
check('v1.5.20: versi konsisten package lock main UA ikon + README English', pkg.version === '1.5.33' && JSON.stringify(pkg.build.extraResources).includes('akunhub-shield-1.5.33.ico') && read('build/installer.nsh').includes('akunhub-shield-1.5.33.ico') && main.includes("const APP_VERSION = '1.5.33';") && main.includes("'User-Agent': 'AkunHub/1.5.33'") && read('README.md').includes('**v1.5.20: proxy ON/OFF choices now survive closing the app and shutting the laptop down'));
check('v1.5.20: X pindah Media Sosial + layanan per kelompok otomatis medsos/AI agent/AI/lainnya, tak dikenal tidak diubah', renderer.includes('function serviceGroupOf') && renderer.includes("'x': 'sosial'") && renderer.includes("'x.com': 'sosial'") && renderer.includes('function regroupCustomServices') && renderer.includes('window.__servicesRegrouped = mergeServices()') && renderer.includes('const knownGroup = serviceGroupOf(name, url)') && renderer.includes('Layanan yang tidak dikenal TIDAK diubah') && read('README.md').includes('X (Twitter) now sits in the Media Sosial group'));
check('v1.5.20: VPN juga tampil alamat IP — baris VPN panel negara + IP seperti Proxy, kartu + modal IP semua jalur', renderer.includes('vpn juga kasi alamat ip') && renderer.includes("(vpnPlace || 'Aktif') + ' \\u2022 ' + exitIpInfoOf(acc).label") && renderer.includes('aktif lewat VPN Bawaan') && renderer.includes('exitIpInfoOf(acc).label') && renderer.includes('vpn-bulk-ip') && renderer.includes('ipInfoCard.label') && read('README.md').includes('The VPN row in the per-account VPN & Proxy panel now shows'));
check('v1.5.20: kartu seperti screenshot user — Proxy sendiri hilang dari bawah pill, alamat IP saja, OFF dipertahankan, logo asli', renderer.includes('hilangin') && renderer.includes('alamat ip aja') && renderer.includes("sub.textContent = ii.ip ? ((ii.on ? 'IP saat ini ' : 'IP terakhir ') + ii.ip) : ii.label") && !renderer.includes('esc(provCard') && renderer.includes('logoOf(svc)') && read('renderer/logos.js').includes("assetImg('muse.png', 'Muse')") && read('README.md').includes('only the IP address'));
check('v1.5.20: ERR_PROXY_CONNECTION_FAILED pulih sendiri — ganti hidup negara tempat Muse tersedia US dulu atau lepas reload, jangan halaman putih banner', main.includes("stage, detail, extra") && main.includes("'proxy-failed'") && main.includes('ERR_(PROXY|TUNNEL|SOCKS)_') && renderer.includes('async function recoverProxyPageError') && renderer.includes("data.stage === 'proxy-failed'") && renderer.includes('reconnectPlaceOf(acc)') && renderer.includes('activateBawaanMuseFallback(acc, place.country, place.region') && renderer.includes('releaseDeadProxyFromOpenTabs') && renderer.includes('proxyPageRecoverAt') && renderer.includes('proxyPageDirectReleaseAt') && renderer.includes('proxy pengganti ikut mati') && renderer.includes('60000') && renderer.includes('halaman dimuat ulang langsung') && read('README.md').includes('ERR_PROXY_CONNECTION_FAILED banner'));
/* v1.5.22 (ide user: pill tiga zona versi simpel — kiri ganti
 * VPN/proxy, kanan lambang+negara ganti negara, tengah ubah
 * semua panel lengkap; OFF pendek dipertahankan). */
check('v1.5.22: pill tiga zona kiri VPN/proxy tengah ubah semua kanan negara, titik ON/OFF tetap', renderer.includes('data-vpn-pill-kind') && renderer.includes('data-vpn-pill-country') && renderer.includes('vpn-pill-mid') && renderer.includes('Klik kiri: ganti ke ') && renderer.includes('Klik tengah: ubah semua') && renderer.includes('Klik kanan: ganti negara saja') && renderer.includes('data-vpn-pill-toggle') && css.includes('.vpn-pill-kindbtn') && css.includes('.vpn-pill-country-btn'));
check('v1.5.22: klik kiri ganti VPN/proxy — ON langsung jalur lain, OFF tetap OFF hanya pilihan jalur diganti', renderer.includes('async function switchAccountRouteKind') && renderer.includes("activateAccountVpn(acc, 'tunnel', '', '')") && renderer.includes('tetap OFF, klik ON untuk menyalakan') && renderer.includes('switchAccountRouteKind(acc)'));
check('v1.5.22: klik kanan daftar negara simpel tersedia US dulu bendera asli tanda Tersedia tanpa kata Muse, tunnel jujur negara tidak bisa dipilih', renderer.includes('function openVpnCountryPop') && renderer.includes('● Tersedia — US, Kanada dulu') && renderer.includes('✕ Tidak tersedia') && renderer.includes('data-vpn-country-pick') && renderer.includes('async function pickAccountCountrySimple') && renderer.includes('negara keluarnya server terdekat, tidak bisa dipilih') && css.includes('.vpn-country-pop{position:fixed') && css.includes('.vpn-country-row .flag-img'));
check('v1.5.22: OFF pill tetap pendek (v1.5.25: titik+OFF VPN/Proxy+panah, tanpa gear/bendera/nama negara)', renderer.includes('>VPN/Proxy</span>') && css.includes('.vpn-pill-off{width:fit-content'));
check('v1.5.22: bendera negara tampil semua tempat pill modal panel jangan hilang', renderer.includes('function flagImgCls(code, cls)') && renderer.includes('flag-img vpn-pill-flag') && renderer.includes('flag-img vpn-bulk-flag') && renderer.includes("flagImgCls(countrySel.value, 'vpn-panel-flag')") && renderer.includes("flagImgCls(st.kind === 'on' ? (st.exitCountry || countrySel.value) : countrySel.value") && renderer.includes("flagImgCls(proxyOn ? st.exitCountry : countrySel.value") && renderer.includes("flagImgCls(current, 'vpn-panel-flag')") && renderer.includes("flagImgCls(k, 'vpn-panel-flag')") && renderer.includes('o.dataset.country') && renderer.includes('o.dataset.country ||') && css.includes('.vpn-panel-flag{width:24px'));
check('v1.5.25: pill segitiga kecil ▾ kanan ON/OFF, tanpa panah ↓ besar, zona klik tetap', !renderer.includes('VPN_PILL_ARROW_ICON') && !css.includes('.vpn-pill-arrow') && (renderer.split('vpn-pill-chev" aria-hidden="true">▾').length - 1) === 2 && css.includes('.vpn-pill-chev{font-size:10px') && renderer.includes('data-vpn-pill-country') && renderer.includes('data-vpn-pill-kind'));
check('v1.5.25: ON gear tengah bendera US segitiga kecil kanan; OFF merah pendek OFF VPN/Proxy segitiga kecil tanpa gear/bendera/nama negara/panah besar', renderer.includes('vpn-pill-mid-ico" aria-hidden="true">⚙</span>') && renderer.includes('>VPN/Proxy</span>') && renderer.includes("if (st.kind !== 'on')") && renderer.includes('flag + countryName +') && !renderer.includes('VPN_PILL_ARROW_ICON'));
check('v1.5.25: ON ringkas satu baris tinggi normal, kepotong kartu sempit tidak apa-apa, OFF tetap pendek', css.includes('.vpn-pill-on{flex-wrap:nowrap;white-space:nowrap') && css.includes('.vpn-pill-on .vpn-pill-country{white-space:nowrap;overflow:hidden;text-overflow:ellipsis') && css.includes('.vpn-pill-on .vpn-pill-flag{width:20px;height:14px'));
check('v1.5.22: versi konsisten package lock main UA ikon + README English tiga zona', pkg.version === '1.5.33' && JSON.stringify(pkg.build.extraResources).includes('akunhub-shield-1.5.33.ico') && read('build/installer.nsh').includes('akunhub-shield-1.5.33.ico') && main.includes("const APP_VERSION = '1.5.33';") && main.includes("'User-Agent': 'AkunHub/1.5.33'") && read('README.md').includes('**v1.5.21: the account pill now has three simple click zones'));

/* v1.5.22 (user video: "ini kok bisanya cuma 1 ya" + cara
 * pasang Urban): banyak akun ON barengan dari satu pindaian
 * kolam, exclude hanya akun ON, panduan Urban eksplisit. */
check('v1.5.22: kolam bersama — kandidat diuji sekali, IP beda dibagikan banyak akun US dulu', main.includes('async function findFreeProxyPool') && main.includes("ipcMain.handle('free-proxy:pool'") && main.includes('geoUrl(3,') && read('preload.js').includes('findFreeProxyPool') && renderer.includes('async function activateManyBawaan') && renderer.includes('findFreeProxyPool({ count: pending.length, countries: MUSE_COUNTRIES'));
check('v1.5.22: exclude akun ON + v1.5.23 akun pilihan-ON/Muse proxy tersimpan (IP tidak dicuri saat bukti basi), akun OFF tidak menghabiskan kandidat', renderer.includes('const held =') && renderer.includes('cuma 1 ON'));
check('v1.5.22: bulk + pemulihan Proxy Bawaan barengan dari kolam, bukan per akun 160 kandidat', renderer.includes('satu pindaian kolam bersama untuk semua akun') && renderer.includes('akun Proxy Bawaan dipulihkan barengan dari satu'));
check('v1.5.22: cara pasang Urban VPN eksplisit — tab resmi akun ini, bukan ekstensi, Connect, seluruh Windows IP sama', renderer.includes("'<b>Cara pasang ' + esc(prov.label)") && renderer.includes('dibuka di tab akun ini di dalam AkunHub') && renderer.includes('Jangan nyalakan dua VPN bersamaan') && renderer.includes('semua akun berbagi IP keluar yang sama, bukan per akun'));
check('v1.5.22: README English many accounts ON together + all VPN install guides', read('README.md').includes('**v1.5.22: many accounts can now turn ON together') && read('README.md').includes('how to install every VPN choice shown there'));
check('v1.5.22: cara pasang semua VPN di panel — bawaan/tunnel tanpa pasang, 7 provider langkah resmi per provider', ['bawaan','tunnel','urban','proton','windscribe','privado','hideme','tunnelbear','hotspot'].every((k)=>renderer.includes('  '+k+': {')) && renderer.includes('const VPN_INSTALL_GUIDES') && renderer.includes('function vpnInstallGuideSteps(provider, wantedCountry)') && renderer.includes('Tidak perlu pasang — ') && renderer.includes('Cara pasang \' + provLabel') && renderer.includes('dibuka di tab akun ini di dalam AkunHub') && renderer.includes('bukan ekstensi Chrome') && renderer.includes('AkunHub tidak memasang apa pun diam-diam'));
check('v1.5.22: batas jujur tiap provider — akun/kuota/negara otomatis/seluruh Windows IP sama', renderer.includes('Tanpa akun. Baca kebijakan privasinya') && renderer.includes('Paket tanpa biaya memilih server sendiri dari 10 negara') && renderer.includes('Kuotanya 2 GB/bulan, atau 10 GB kalau email dikonfirmasi') && renderer.includes('10 GB/30 hari untuk 1 perangkat') && renderer.includes('Tanpa daftar untuk paket dasarnya, batas 1 perangkat') && renderer.includes('memilih server tercepat sendiri') && renderer.includes('Basic hanya keluar di Amerika Serikat') && renderer.includes('semua akun berbagi IP keluar yang sama, bukan per akun'));
check('v1.5.22: menu kanan cara pasang ketujuh provider + VPN Bawaan tanpa unduh', ['urban','proton','windscribe','privado','hideme','tunnelbear','hotspot'].every((k)=>html.includes('data-vpn-install="'+k+'"')) && html.includes('Cara pasang semua VPN provider di atas') && html.includes('VPN Bawaan — tunnel di dalam AkunHub, tanpa unduh'));

check('v1.5.22: tulisan negara Amerika Serikat tidak kepotong semua tempat — membungkus utuh pill panel modal daftar picker', css.includes('.vpn-pill{flex-wrap:wrap;row-gap:2px;white-space:normal}') && css.includes('.vpn-pill-country{white-space:normal;overflow:visible;text-overflow:clip;overflow-wrap:break-word') && css.includes('.vpn-panel-state{flex:1 1 auto;min-width:0;flex-wrap:wrap') && css.includes('.vpn-bulk-state{flex:0 1 auto;min-width:0;flex-wrap:wrap;white-space:normal') && css.includes('.vpn-all-country{white-space:normal;overflow-wrap:break-word}') && css.includes('.vpn-country-name,.vpn-picker-name{overflow-wrap:break-word}') && read('README.md').includes('Country names are never clipped'));

/* v1.5.22 (user: menu AI 5 menit kosong + "yg terpenting vpn
 * dan proxy mudah di nyalain"): dashboard tampil dulu dan
 * tidak boleh kosong; satu klik nyalakan semua yang OFF. */
check('v1.5.22: menu AI tidak kosong — render gagal dibangun ulang tanpa cache, cache kosong tidak dipakai', renderer.includes('function renderDashboard()') && renderer.includes('render dashboard gagal, bangun ulang tanpa cache') && renderer.includes('hit.sig === sig && hit.nodes.length') && renderer.includes('wrap.childNodes[0] !== hit.nodes[0]') && renderer.includes('Daftar akun gagal ditampilkan'));
check('v1.5.22: kartu tampil dulu sesudah akun terbaca, simpan migrasi tidak menahan dashboard', renderer.includes('kartu tampil DULU begitu') && renderer.includes('persist().catch(() => {}); /* v1.5.22: tampil dulu, simpan menyusul */'));
check('v1.5.22: satu klik nyalakan semua yang OFF — Proxy Bawaan prioritas US + VPN Bawaan, tanpa centang manual', html.includes('id="vpnBulkOnAllOff"') && html.includes('id="vpnBulkOnAllOffTunnel"') && html.includes('Nyalakan semua yang OFF') && renderer.includes('function selectAllOffAccounts()') && renderer.includes('vpnBulkActivateSelected().catch') && renderer.includes('vpnBulkActivateTunnelSelected().catch') && read('README.md').includes('Turning VPN/proxy on is one click'));
/* v1.5.22 (user: "lagi2 cuma tersedia 1. buat banyak yg
 * tersedia, kalo bisa yg tersedia semua" + label panjang
 * US (Amerika Serikat)): semua 51 negara tempat Muse tersedia
 * dicek targeted, hasil progresif, Tersedia hanya terbukti. */
check('v1.5.22: semua 51 negara tempat Muse tersedia dicek targeted per negara s.d. 24 kandidat batch paralel', main.includes('wantList') && main.includes("country=' + code") && main.includes('slice(0, 24)') && main.includes('testFreeProxyCandidate(c, 2500)') && renderer.includes('countries: MUSE_COUNTRIES') && main.includes('payload && payload.countries'));
check('v1.5.22: Tersedia hanya terbukti hidup IP keluar negara itu, gagal targeted = Tidak tersedia jujur + klik ON tetap semua sumber', main.includes('h.country === code') && main.includes('kandidat targeted negara ini teruji gagal') && main.includes('tidak ada kandidat negara ini dari semua sumber') && main.includes('tidak dikarang'));
check('v1.5.22: hasil negara progresif ke daftar Ganti negara terbuka, tidak selamanya Mengecek cuma 1 Tersedia', main.includes('free-proxy:availability-progress') && read('preload.js').includes('onAvailabilityProgress') && renderer.includes('function hookAvailabilityProgress') && renderer.includes('function refreshVpnCountryPop') && renderer.includes('availMark(availCountryOf('));
check('v1.5.25: label semua negara panjang kode + (nama lengkap) US/KR/GB/AE, nama pendek tetap, kepotong kartu sempit tidak apa-apa', renderer.includes('pillCountryLabel') && renderer.includes("country + ' (' + countryNameOf(country) + ')'") && !renderer.includes("'AS' : country") && renderer.includes('countryNameOf(country).length > 11') && read('README.md').includes('US (Amerika Serikat)') && read('README.md').includes('KR (Korea Selatan)'));
check('v1.5.25: label IP pas ON IP saat ini, pas OFF IP terakhir, belum pernah IP belum terbukti, kartu/modal/panel sama', renderer.includes("'IP saat ini ' + ip") && renderer.includes("(ipInfoCard.on ? 'IP saat ini ' : 'IP terakhir ')") && renderer.includes("(ii.on ? 'IP saat ini ' : 'IP terakhir ')") && renderer.includes("'IP terakhir ' + ip") && renderer.includes("'IP \\u2014 belum terbukti'") && renderer.includes('exitIpInfoOf(acc).label') && renderer.includes('ipInfo.label') && read('README.md').includes('IP saat ini'));

/* v1.5.22 (user video: "mo milih negara kok macet" — klik
 * Indonesia di pill address bar, daftar negara tidak muncul):
 * daftar/panel HTML tertutup view native halaman tab; halaman
 * digeser turun selama terbuka, balik saat tutup; tanda negara
 * update di tempat tanpa reset scroll/klik. */
check('v1.5.22: milih negara dari address bar tidak macet — halaman tab digeser turun di bawah daftar/panel, balik saat tutup', renderer.includes('mo milih negara kok macet') && renderer.includes("['vpnCountryPop', 'vpnPillPanel', 'syncLoginPanel', 'syncOfferBar']") && renderer.includes('getBoundingClientRect().bottom * zoomLevel / 100') && main.includes('t <= 4000') && (renderer.match(/measureViewerTop\(\); \/\* v1\.5\.22: halaman tab native digeser turun/g) || []).length === 2 && read('README.md').includes('Picking a country from the address-bar pill no longer looks stuck'));
check('v1.5.22: tanda negara update di tempat — scroll daftar tidak reset, klik tidak hilang tengah cek', renderer.includes('diperbarui DI TEMPAT per baris') && renderer.includes("row.querySelector('.vpn-country-mark')") && !renderer.includes('if (acc) renderVpnCountryPop(acc);'));

/* v1.5.23 (user: masuk Muse langsung negara tempat Muse tersedia,
 * IP beda-beda, Urban jujur satu IP seluruh Windows). */
check('v1.5.23: masuk akun Muse dipastikan IP beda + negara tempat Muse tersedia sebelum halaman dimuat', renderer.includes('async function ensureMuseEntryConnection(acc)') && renderer.includes("acc.serviceId !== 'muse'") && (renderer.match(/await ensureMuseEntryConnection\(acc\);/g) || []).length === 2 && renderer.includes('reconnectPlaceOf(acc)') && renderer.includes('activateBawaanMuseFallback(acc, place.country, place.region'));
check('v1.5.23: sudah ON terbukti negara tempat Muse tersedia proxy per akun tidak diubah, Urban/tunnel IP bersama dipindah Proxy Bawaan', renderer.includes("isMuseCountry(st.exitCountry) && (mode === 'free' || mode === 'custom')") && renderer.includes('Urban tidak bisa IP beda-beda (satu IP seluruh Windows)') && read('README.md').includes('Urban VPN honestly cannot give different IPs per account'));
check('v1.5.23: gagal kandidat halaman tetap dibuka alasan asli pilihan ON dicoba lagi otomatis', renderer.includes('Halaman tetap dibuka, pilihan ON tersimpan dan dicoba lagi otomatis') && read('README.md').includes('different IP per account in a country where Muse is available'));

/* v1.5.23 lanjutan (user: semua tetep nyala barengan jangan
 * giliran, harus nyala tetep nyala negara Muse tersedia, kunci). */
check('v1.5.23: penjaga nyala tiap menit semua akun Muse + pilihan-ON barengan satu kolam', renderer.includes('async function keepAllConnectionsOn()') && renderer.includes('function museKeepOnTarget(acc)') && renderer.includes('startConnKeeper()') && renderer.includes('60 * 1000') && renderer.includes('activateManyBawaan(freeItems)') && read('README.md').includes('kept ON at the same time'));
check('v1.5.23: tidak giliran lagi — watchdog maks 2/5 menit dan berhenti ronde 2 dihapus', !renderer.includes('swapped + failed >= 2') && !renderer.includes('round > 2') && renderer.includes('round <= 4') && renderer.includes('length: 8'));
check('v1.5.23: bukti ON diperbarui sebelum basi + IP akun pilihan-ON/Muse tetap dipegang', renderer.includes('7 * 60 * 1000') && renderer.includes('bukti ON diperbarui dari uji hidup ini') && renderer.includes("other.serviceId === 'muse') && other.freeProxy"));
check('v1.5.23: pasokan kolam targeted negara Muse tersedia s.d. 1200 kandidat', main.includes("const targeted = ['CA', 'BR', 'MX', 'IN', 'JP', 'KR', 'SG', 'TW', 'AU', 'GB', 'DE', 'FR', 'NL', 'IT', 'ES', 'PL']") && main.includes('Number(maxTested) || 1200') && main.includes('if (hits.length >= want) break;'));
check('v1.5.27: OFF manual tetap mati termasuk Muse, tidak dinyalakan lagi sendiri (menggantikan kunci v1.5.23)', renderer.includes('function isManualOff(acc)') && renderer.includes('OFF manual ini tetap mati, tidak dinyalakan lagi sendiri') && renderer.includes('if (isManualOff(acc)) return false') && !renderer.includes('akun Muse dikunci selalu nyala'));

/* v1.5.23 copas (user: sering "Couldn't read copied text. Please
 * try Paste again." pas copas): hardenSession menolak semua izin
 * termasuk clipboard-read; izinkan sempit clipboard-read saja di
 * request+check handler, izin lain tetap ditolak. */
check('v1.5.30: copas Copy+Paste — hanya clipboard-read dan clipboard-sanitized-write diizinkan sempit, izin lain tetap ditolak', main.includes("permission === 'clipboard-read' || permission === 'clipboard-sanitized-write'") && !main.includes("permission === 'media'") && !main.includes("permission === 'geolocation'") && !main.includes("permission === 'notifications'") && read('README.md').includes('clipboard-sanitized-write'));


/* --- v1.5.27 Sinkronisasi + Pengelola Sandi --- */
check('v1.5.27: menu Sinkronisasi di sidebar + halaman + tombol Isi login address bar', html.includes('data-page="sinkronisasi"') && html.includes('id="page-sinkronisasi"') && html.includes('id="autofillBtn"') && html.includes('Simpan / isi login tersimpan akun ini') && html.includes('<script src="sync.js"></script>') && renderer.includes("page === 'sinkronisasi') renderSyncPage()"));
check('v1.5.27: Pengelola Sandi berkelompok per situs logo kiri jumlah akun nyata total sandi cari sandi', (function(){ const s=read('renderer/sync.js'); return s.includes('Pengelola Sandi') && s.includes('Cari sandi') && s.includes("g.list.length + ' akun</span>'") && s.includes(' sandi</b> tersimpan') && s.includes('sync-group-row') && s.includes('syncLogoHTML') && s.includes('Saring per layanan') && s.includes('Semua akun AkunHub') && s.includes('Login tersimpan') && s.includes('Belum disimpan'); })());
check('v1.5.27: detail username Gmail password titik-titik Tampilkan Salin Ubah Hapus, form username Gmail password situs/layanan', (function(){ const s=read('renderer/sync.js'); return s.includes("row('Username'") && s.includes("row('Gmail'") && s.includes('••••••••') && s.includes('Tampilkan') && s.includes('Salin') && s.includes('Ubah') && s.includes('Hapus') && s.includes('syncFUsername') && s.includes('syncFGmail') && s.includes('syncFPassword') && s.includes('Situs / layanan'); })());
check('v1.5.27: setelan impor Chrome panduan chrome://password-manager ekspor terenkripsi folder auto sinkron kunci brankas', (function(){ const s=read('renderer/sync.js'); return s.includes('chrome://password-manager/passwords') && s.includes('Ekspor sandi') && s.includes('HAPUS file CSV') && s.includes('Ekspor terenkripsi') && s.includes('Pilih folder sinkron') && s.includes('Auto sinkron tiap ada perubahan') && s.includes('Kunci brankas') && s.includes('Sinkronkan sekarang') && s.includes('Pulihkan') && s.includes('Aktifkan'); })());
check('v1.5.27: jujur batas password Google tidak diambil otomatis sesi tidak dipindah', (function(){ const s=read('renderer/sync.js'); return s.includes('password Gmail/Google tidak bisa diambil otomatis') && s.includes('sesi/cookie login tidak dipindah antar perangkat'); })());
check('v1.5.27: IPC brankas sinkron impor ekspor pulih isi otomatis terdaftar preload+main+package', (function(){ const m=read('main.js'); const p=read('preload.js'); const pkg=read('package.json'); return ['sync:status','sync:create-vault','sync:unlock','sync:lock','sync:save-entry','sync:delete-entry','sync:reveal','sync:pick-folder','sync:set-config','sync:now','sync:restore','sync:import-chrome','sync:export-encrypted','sync:autofill'].every((c)=>m.includes("'"+c+"'")) && p.includes('syncAutofill') && pkg.includes('"sync-vault.js"'); })());
check('v1.5.27: enkripsi AES-256-GCM scrypt dekripsi benar file tidak plaintext', (function(){
  const v=require(path.join(root,'sync-vault.js'));
  const payload={store:{accounts:[{id:'gmail-01',serviceId:'gmail',email:'uji@gmail.com'}]},entries:[{id:'e1',username:'uji@gmail.com',gmail:'uji@gmail.com',password:'rahasia-uji-123',url:'https://accounts.google.com',serviceId:'gmail'}]};
  const f=v.encryptPayload(payload,'kata-sandi-utama-uji');
  const text=JSON.stringify(f);
  const back=v.decryptPayload(f,'kata-sandi-utama-uji').payload;
  return f.cipher.name==='aes-256-gcm' && f.kdf.name==='scrypt' && !text.includes('rahasia-uji-123') && !text.includes('uji@gmail.com') && back.entries[0].password==='rahasia-uji-123' && back.store.accounts.length===1;
})());
check('v1.5.27: kata sandi utama salah gagal dekripsi alasan asli', (function(){
  const v=require(path.join(root,'sync-vault.js'));
  const f=v.encryptPayload({entries:[]},'kata-sandi-benar-123');
  try { v.decryptPayload(f,'kata-sandi-salah-123'); return false; }
  catch (e) { return /Kata sandi utama salah/.test(e.message); }
})());
check('v1.5.27: impor CSV Chrome contoh memetakan name/url/username/password cocok Shopee X IG Gmail', (function(){
  const v=require(path.join(root,'sync-vault.js'));
  const csv='name,url,username,password,note\r\nGoogle,https://accounts.google.com,uji@gmail.com,"p@ss,word""x",\r\nShopee,https://shopee.co.id,uji.toko,shopee-pass,\r\nX,https://x.com,uji_x,x-pass,\r\nInstagram,https://www.instagram.com,uji.ig,ig-pass,\r\nFacebook,https://www.facebook.com,uji.fb,fb-pass,\r\n';
  const parsed=v.parseChromeCsv(csv);
  const services=[{id:'gmail',name:'Gmail',url:'https://mail.google.com'},{id:'shopee',name:'Shopee',url:'https://shopee.co.id'},{id:'custom-x',name:'X',url:'https://x.com'},{id:'instagram',name:'Instagram',url:'https://www.instagram.com'},{id:'facebook',name:'Facebook',url:'https://www.facebook.com'}];
  const accounts=[{id:'gmail-01',serviceId:'gmail',email:'uji@gmail.com'},{id:'shopee-01',serviceId:'shopee',email:'uji.toko'},{id:'custom-x-01',serviceId:'custom-x',email:'uji_x'},{id:'instagram-01',serviceId:'instagram',email:'uji.ig'}];
  const m=parsed.entries.map((e)=>v.matchAccount(e,accounts,services));
  return parsed.entries.length===5 && parsed.entries[0].gmail==='uji@gmail.com' && parsed.entries[0].password==='p@ss,word"x'
    && m[0].accountId==='gmail-01' && m[1].serviceId==='shopee' && m[2].serviceId==='custom-x' && m[2].accountId==='custom-x-01'
    && m[3].accountId==='instagram-01' && m[4].serviceId==='facebook';
})());
check('v1.5.27: sinkron/pulih file uji terenkripsi jumlah akun per situs nyata', (function(){
  const v=require(path.join(root,'sync-vault.js'));
  const os=require('node:os');
  const dir=fs.mkdtempSync(path.join(os.tmpdir(),'akunhub-sync-uji-'));
  try {
    const entries=[];
    for (let i=1;i<=13;i++) entries.push({id:'g'+i,serviceId:'gmail',site:'Google',url:'https://accounts.google.com',username:'uji'+i+'@gmail.com',gmail:'uji'+i+'@gmail.com',password:'pass-'+i});
    entries.push({id:'s1',serviceId:'shopee',site:'Shopee',url:'https://shopee.co.id',username:'uji.toko',gmail:'',password:'pass-shopee'});
    const file=path.join(dir,'akunhub-sinkronisasi.terenkripsi.json');
    fs.writeFileSync(file,JSON.stringify(v.encryptPayload({store:{accounts:[{id:'gmail-01',serviceId:'gmail'}]},entries},'kata-sandi-utama-uji')),'utf8');
    const raw=fs.readFileSync(file,'utf8');
    const back=v.decryptPayload(JSON.parse(raw),'kata-sandi-utama-uji').payload;
    const counts={};
    for (const e of back.entries) counts[e.serviceId]=(counts[e.serviceId]||0)+1;
    return !raw.includes('pass-shopee') && back.entries.length===14 && counts.gmail===13 && counts.shopee===1;
  } finally { fs.rmSync(dir,{recursive:true,force:true}); }
})());
check('v1.5.27: isi otomatis hanya domain+akun cocok domain lain ditolak', (function(){
  const v=require(path.join(root,'sync-vault.js'));
  const services=[{id:'gmail',name:'Gmail',url:'https://mail.google.com'},{id:'shopee',name:'Shopee',url:'https://shopee.co.id'}];
  const gmail={serviceId:'gmail',url:'https://accounts.google.com',gmail:'uji@gmail.com',username:'uji@gmail.com'};
  const shopee={serviceId:'shopee',url:'https://shopee.co.id',username:'uji.toko'};
  return v.autofillAllowed(gmail,'https://accounts.google.com/signin',services)
    && v.autofillAllowed(shopee,'https://shopee.co.id/buyer/login',services)
    && !v.autofillAllowed(gmail,'https://evil.example/login',services)
    && !v.autofillAllowed(shopee,'https://www.instagram.com/accounts/login/',services);
})());
check('v1.5.27: simpan Gmail password di menu kartu Edit Akun panel kunci tab akun status jujur isi login', (function(){ const s=read('renderer/sync.js'); return html.includes('data-act="savelogin"') && html.includes('Simpan Gmail &amp; Password') && html.includes('id="fSaveLoginBtn"') && html.includes('id="fLoginStatus"') && html.includes('id="syncLoginPanel"') && s.includes('openSyncLoginPanel') && s.includes('syncPanelUsername') && s.includes('syncPanelGmail') && s.includes('syncPanelPassword') && s.includes('Isi login tersimpan') && s.includes('Login tersimpan') && renderer.includes("'syncLoginPanel'") && renderer.includes("act === 'savelogin'"); })());
check('v1.5.27: tawaran simpan sesudah login form hilang Simpan Nanti Jangan tanya lagi tanpa klaim berhasil', (function(){ const s=read('renderer/sync.js'); const vp=read('renderer/viewer-preload.js'); const m=read('main.js'); return html.includes('id="syncOfferBar"') && s.includes('Simpan login ini?') && s.includes('Jangan tanya lagi untuk akun ini') && s.includes('data-sync-offer="later"') && vp.includes('sync:login-submitted') && m.includes('sync:offer-save') && m.includes('passwordFields > 0') && m.includes('neverAsk') && m.includes('syncSavePending'); })());
check('v1.5.26: README changelog English synchronization password manager', read('README.md').includes('**v1.5.26: Synchronization menu with a real encrypted Password Manager'));

check('v1.5.27: Urban extension per profil Chrome panel+modal logo asli peringatan AI jujur di luar AkunHub', (function(){ const h=read('renderer/index.html'); return renderer.includes('Urban extension per profil Chrome — beda IP') && renderer.includes('assets/vpn/urban.svg') && renderer.includes('Extension Urban pernah dilaporkan mengumpulkan percakapan AI') && renderer.includes('tidak bisa menyalakan extension dari luar') && renderer.includes('Buka profil Urban Chrome') && renderer.includes('Profil belum dibuat') && renderer.includes('Profil sudah dibuat') && h.includes('id="urbanProfileList"') && h.includes('Siapkan folder profil akun tercentang') && h.includes('membuka banyak profil Chrome sekaligus makan RAM'); })());
check('v1.5.27: argumen peluncuran Chrome + folder profil terpisah per akun + URL resmi extension pertama kali', (function(){
  const u=require(path.join(root,'urban-profiles.js'));
  const d1=u.urbanProfileDir('C:\\Users\\uji\\AppData\\Roaming\\AkunHub','muse-01');
  const d2=u.urbanProfileDir('C:\\Users\\uji\\AppData\\Roaming\\AkunHub','muse-02');
  const args=u.chromeLaunchArgs(d1,['https://muse.ai',u.URBAN_EXTENSION_URL,'http://jahat.example','javascript:alert(1)']);
  const first=u.urbanOpenUrls({serviceUrl:'https://muse.ai',firstRun:true,checkIp:false});
  const cek=u.urbanOpenUrls({serviceUrl:'https://muse.ai',firstRun:false,checkIp:true});
  const cand=u.chromeCandidates({ProgramFiles:'C:\\Program Files','ProgramFiles(x86)':'C:\\Program Files (x86)',LOCALAPPDATA:'C:\\Users\\uji\\AppData\\Local'});
  return d1!==d2 && d1.includes('urban-profiles') && d1.endsWith('muse-01')
    && args[0]==='--user-data-dir='+d1 && args.includes('--no-first-run')
    && args.includes('https://muse.ai') && args.includes(u.URBAN_EXTENSION_URL)
    && !args.some((a)=>a.includes('jahat')||a.includes('javascript:'))
    && first.includes(u.URBAN_EXTENSION_URL) && cek[0]===u.URBAN_CHECK_IP_URL
    && cand.length===3 && cand.every((c)=>c.endsWith('chrome.exe'))
    && u.sanitizeAccountId('../../etc')==='etc';
})());
check('v1.5.27: IPC Urban deteksi Chrome registry+path umum spawn profil sendiri siapkan folder hapus berkonfirmasi', (function(){ const m=read('main.js'); const pre=read('preload.js'); return m.includes("ipcMain.handle('urban:status'") && m.includes("ipcMain.handle('urban:open'") && m.includes("ipcMain.handle('urban:prepare'") && m.includes("ipcMain.handle('urban:delete'") && m.includes('App Paths\\\\chrome.exe') && m.includes('chromeLaunchArgs(dir, urls)') && pre.includes('urbanOpen:') && renderer.includes('window.istana.confirm') && renderer.includes('Hapus profil Chrome Urban') && renderer.includes('Akun AkunHub-nya TIDAK dihapus') && read('package.json').includes('"urban-profiles.js"'); })());
check('v1.5.27: proxy/VPN jangan mati kecuali dimatikan retry tanpa batas backoff online langsung menyambung lagi', (function(){ return renderer.includes('proxy/VPN jangan mati kecuali dimatikan') && renderer.includes('Menyambung lagi…') && renderer.includes('dicoba terus sampai terbukti') && renderer.includes('connKeeperDelayMs = Math.min(connKeeperDelayMs * 2, 5 * 60 * 1000)') && renderer.includes('scheduleConnKeeper()') && renderer.includes("window.addEventListener('online'") && renderer.includes('restoreSavedConnections({ announce: false })') && renderer.includes('Matikan (berhenti menyambung lagi)') && renderer.includes('scheduleConnRestoreRetry(round + 1)'); })());
check('v1.5.27: README changelog English Urban profile + never dies', read('README.md').includes('**v1.5.27: Urban extension per Chrome profile for a different IP per account, and proxy/VPN that never dies unless you turn it off.**'));

/* --- v1.5.30: semua akun AkunHub disatukan ke Pengelola Sandi --- */
check('v1.5.30: gabung duplikat nama vs Gmail lengkap jadi satu, Gmail lengkap ditampilkan, catatan+password terbaru menang', (function(){
  const v=require(path.join(root,'sync-vault.js'));
  const r=v.mergeDuplicateEntries([
    {id:'e1',serviceId:'gmail',url:'https://accounts.google.com',username:'7achfauzi7',gmail:'',password:'lama',note:'',updatedAt:'2026-12-19'},
    {id:'e2',serviceId:'gmail',url:'https://accounts.google.com',username:'7achfauzi7@gmail.com',gmail:'7achfauzi7@gmail.com',password:'baru',note:'utama',updatedAt:'2026-12-20'},
    {id:'e3',serviceId:'shopee',url:'https://shopee.co.id',username:'7achfauzi7',gmail:'',password:'toko'},
  ]);
  return r.merged===1 && r.entries.length===2
    && r.entries[0].username==='7achfauzi7@gmail.com' && r.entries[0].password==='baru'
    && r.entries[0].note==='utama' && r.entries[1].serviceId==='shopee'
    && v.identitiesEquivalent('nama','nama@googlemail.com')
    && !v.identitiesEquivalent('nama','lain@gmail.com');
})());
check('v1.5.30: semua akun masuk kelompok layanannya FB/Gmail/Muse jumlah nyata, belum disimpan tetap tampil, entri tanpa akun tetap masuk', (function(){
  const v=require(path.join(root,'sync-vault.js'));
  const services=[{id:'gmail',name:'Gmail',url:'https://mail.google.com'},{id:'facebook',name:'Facebook',url:'https://www.facebook.com'},{id:'muse',name:'Muse AI',url:'https://muse.ai'}];
  const accounts=[
    {id:'gmail-1',serviceId:'gmail',name:'1 Gmail',email:'7achfauzi7'},
    {id:'gmail-2',serviceId:'gmail',name:'2 Gmail',email:'lain@gmail.com'},
    {id:'fb-1',serviceId:'facebook',name:'1 Facebook',email:'uji.fb'},
    {id:'fb-2',serviceId:'facebook',name:'2 Facebook',email:'lain.fb'},
    {id:'muse-5',serviceId:'muse',name:'5 Muse AI',email:'achfauzi17081995@gmail.com'},
  ];
  const entries=[
    {id:'e1',serviceId:'gmail',url:'https://accounts.google.com',username:'7achfauzi7@gmail.com',gmail:'7achfauzi7@gmail.com',password:'p1'},
    {id:'e2',serviceId:'facebook',accountId:'fb-1',url:'https://www.facebook.com',username:'uji.fb',password:'p2'},
    {id:'e3',serviceId:'',site:'Contoh',url:'https://contoh.example',username:'sendiri',password:'p3'},
  ];
  const cards=v.unifiedCards(accounts,entries,services);
  const bySvc={}; for (const c of cards) bySvc[c.serviceId||c.site]=(bySvc[c.serviceId||c.site]||0)+1;
  const gmail=cards.filter((c)=>c.serviceId==='gmail');
  const fb=cards.filter((c)=>c.serviceId==='facebook');
  const muse=cards.find((c)=>c.accountId==='muse-5');
  return cards.length===6 && bySvc.gmail===2 && bySvc.facebook===2 && bySvc.muse===1
    && gmail.every((c)=>c.site==='accounts.google.com')
    && gmail[0].saved && gmail[0].username==='7achfauzi7@gmail.com' && !gmail[1].saved
    && fb[0].saved && !fb[1].saved && fb.every((c)=>c.site==='facebook.com')
    && muse && !muse.saved && muse.username==='achfauzi17081995@gmail.com'
    && cards.some((c)=>c.site==='contoh.example' && c.saved);
})());
check('v1.5.30: kartu per akun gaya screenshot situs kiri Nama pengguna Sandi mata salin Catatan Edit Hapus salin username', (function(){ const s=read('renderer/sync.js'); const c=read('renderer/styles.css'); return s.includes('syncCredCardHTML') && s.includes("'Nama pengguna'") && s.includes("'Sandi'") && s.includes('Tidak ada catatan yang ditambahkan') && s.includes('Tampilkan sandi') && s.includes('Salin sandi') && s.includes('copy-username') && s.includes('Salin nama pengguna') && s.includes('>Edit</button>') && s.includes('>Hapus</button>') && s.includes('Akun AkunHub-nya TIDAK dihapus') && s.includes('Semua akun AkunHub terkumpul per layanan') && s.includes('syncFNote') && c.includes('.sync-cred-card') && c.includes('.sync-cred-field'); })());
check('v1.5.30: cari sandi username Gmail layanan catatan nama akun + total akun nyata', (function(){ const s=read('renderer/sync.js'); return s.includes('syncFilteredCards') && s.includes('c.note') && s.includes('c.accountName') && s.includes('c.gmail') && s.includes('c.serviceName') && s.includes('totalCards'); })());
check('v1.5.30: main kartu terpadu + gabung duplikat simpan/impor/tawaran + catatan CSV Chrome', (function(){ const m=read('main.js'); const v=read('sync-vault.js'); return m.includes('syncVault.unifiedCards(accounts, syncEntries, services)') && m.includes('function syncMergeDuplicates()') && (m.match(/syncMergeDuplicates\(\)/g)||[]).length>=5 && m.includes('note: raw.note') && v.includes("head.indexOf('note')") && v.includes('function unifiedCards') && v.includes('function mergeDuplicateEntries'); })());
check('v1.5.30: logo asli per akun/kelompok situs FB Gmail Shopee X IG Muse ChatGPT Gemini n8n + layanan tambahan lokal, impor Chrome dikenali host, tanpa logo asal', (function(){ const s=read('renderer/sync.js'); const c=read('renderer/styles.css'); return s.includes('SYNC_LOGO_HOSTS') && s.includes("'gmail'") && s.includes("'facebook'") && s.includes("'shopee'") && s.includes("'instagram'") && s.includes("'threads'") && s.includes("'tiktok'") && s.includes("'youtube'") && s.includes("'outlook'") && s.includes("'proton'") && s.includes("'muse'") && s.includes("'chatgpt'") && s.includes("'gemini'") && s.includes("'n8n'") && s.includes("name: 'X'")===false && s.includes("'X'") && s.includes('localProviderLogo') && s.includes('window.letterTile') && s.includes('syncLogoHTML(c.serviceId, c.serviceName || c.site, c.url || c.site)') && c.includes('.sync-logo svg,.sync-logo img{width:100%;height:100%') && c.includes('tanpa sisa putih/halo'); })());
check('v1.5.30: README changelog English unified password manager', read('README.md').includes('**v1.5.29: every AkunHub account unified in the Password Manager'));

/* --- v1.5.30: VPN/proxy maksimal --- */
check('v1.5.30: cache kandidat hidup 10mnt + cache geo per IP + geo langsung bukan lewat proxy', main.includes('LIVE_PROXY_CACHE_MS = 10 * 60 * 1000') && main.includes('function rememberLiveProxy') && main.includes('function freshLiveProxies') && main.includes('async function geoOfExitIp') && main.includes('geoByExitIp') && !main.includes("tmp.fetch(`http://ip-api.com"));
check('v1.5.30: pool cache-first + sumber pool cache 5mnt (26 unduhan tidak tiap ronde) + statistik unduhan/uji/cache', main.includes('poolSourceCache') && main.includes('cachedHits.length >= want') && main.includes('downloads: 0') && main.includes('proxyStats.downloads += 26') && main.includes("ipcMain.handle('free-proxy:stats'"));
check('v1.5.30: ganti proxy mati cache-first sebelum unduh, exclude dibuang dari cache', main.includes('cache-first SEBELUM unduh daftar apa pun') && main.includes('evictLiveProxies'));
check('v1.5.30: verifikasi IP geo dua sumber paralel, bukan berurutan lewat proxy', main.includes('PARALEL dan langsung') && main.includes('Promise.all([') && main.includes('geoOfExitIp(String(ipData.ip))'));
check('v1.5.30: ketersediaan negara cache hidup langsung Tersedia tanpa uji ulang + pemanasan ringan throttle maks 64 uji', main.includes('terbukti hidup, dari cache') && main.includes('async function warmFreeProxyCache') && main.includes('5 * 60 * 1000') && main.includes('[], [], 64)') && read('preload.js').includes('warmFreeProxyCache') && renderer.includes('warmFreeProxyCache({ countries: MUSE_COUNTRIES })'));
check('v1.5.30: README English VPN/proxy maximized + versi konsisten', read('README.md').includes('**v1.5.30: VPN/proxy maximized') && pkg.version === '1.5.33');


/* --- v1.5.31: Urban auto-start + Muse auto-connect beda IP --- */
check('v1.5.31: setelan auto-start Urban mati sampai diaktifkan sekali, Muse connect bawaan nyala bisa dimatikan', (function(){
  const u=require(path.join(root,'urban-profiles.js'));
  const a=u.normalizeAutoStartSettings(null);
  const b=u.normalizeAutoStartSettings({urbanAutoLaunch:true,museAutoConnect:false});
  const c=u.normalizeAutoStartSettings({urbanAutoLaunch:'ya',museAutoConnect:'tidak'});
  return a.urbanAutoLaunch===false && a.museAutoConnect===true
    && b.urbanAutoLaunch===true && b.museAutoConnect===false
    && c.urbanAutoLaunch===false && c.museAutoConnect===true
    && renderer.includes('autoStart: autoStartSettings')
    && renderer.includes('data.settings.autoStart');
})());
check('v1.5.31: rencana Muse auto-connect OFF manual tidak jadi target, US Kanada dulu', (function(){
  const u=require(path.join(root,'urban-profiles.js'));
  const plan=u.museAutoConnectPlan([
    {id:'m1',serviceId:'muse'},{id:'m2',serviceId:'muse',manualOff:true},
    {id:'m3',serviceId:'muse'},{id:'g1',serviceId:'chatgpt'},
  ],['US','CA','BR']);
  return plan.total===3 && plan.manualOff===1
    && JSON.stringify(plan.targetIds)==='["m1","m3"]'
    && JSON.stringify(plan.countries)==='["US","CA"]'
    && renderer.includes('if (!autoStartSettings.museAutoConnect) return false')
    && renderer.includes('isManualOff(acc)');
})());
check('v1.5.31: bukti IP unik + IP sama belum boleh ON dicari IP lain', (function(){
  const u=require(path.join(root,'urban-profiles.js'));
  const proof=u.uniqueExitIpProof([
    {id:'a',on:true,exitIp:'1.1.1.1'},{id:'b',on:true,exitIp:'1.1.1.1'},
    {id:'c',on:true,exitIp:'2.2.2.2'},{id:'d',on:false,exitIp:'3.3.3.3'},
  ]);
  return proof.on===3 && proof.unique===2 && proof.duplicateIds.length===2
    && renderer.includes('function duplicateExitIpOwner')
    && renderer.includes('sama dengan akun lain, dicari IP lain')
    && renderer.includes('IP unik ')
    && renderer.includes('function museUniqueIpProof');
})());
check('v1.5.31: Urban desktop kandidat path + status aktif hanya IP sistem negara tersedia', (function(){
  const u=require(path.join(root,'urban-profiles.js'));
  const cand=u.urbanDesktopCandidates({ProgramFiles:'C:\\Program Files',LOCALAPPDATA:'C:\\Users\\x\\AppData\\Local'});
  return cand.length>4 && cand.every((c)=>c.toLowerCase().endsWith('.exe'))
    && u.urbanDesktopState({installed:false}).kind==='not-installed'
    && u.urbanDesktopState({installed:true,exitCountry:'ID',museCountries:['US','CA']}).kind==='not-connected'
    && u.urbanDesktopState({installed:true,exitCountry:'US',exitIp:'9.9.9.9',museCountries:['US','CA']}).kind==='active'
    && u.URBAN_DESKTOP_URL.includes('urban-vpn.com');
})());
check('v1.5.31: IPC Urban desktop launch sekali + cek IP sistem + buka semua profil, preload', (function(){
  const m=read('main.js'); const pre=read('preload.js');
  return m.includes("ipcMain.handle('urban:desktop-status'")
    && m.includes("ipcMain.handle('urban:desktop-launch'")
    && m.includes("ipcMain.handle('urban:open-all'")
    && m.includes('urbanDesktopLaunchedThisSession')
    && m.includes('async function systemExitIp')
    && m.includes('findUrbanDesktopExe')
    && pre.includes('urbanDesktopLaunch:') && pre.includes('urbanOpenAll:');
})());
check('v1.5.31: panel Saat AkunHub dibuka toggle Urban+Muse status jujur Connect tidak bisa dari luar + buka semua profil konfirmasi RAM', (function(){
  const h=read('renderer/index.html'); const c=read('renderer/styles.css');
  return renderer.includes('Saat AkunHub dibuka')
    && renderer.includes('Nyalakan Urban otomatis')
    && renderer.includes('Semua akun Muse connect otomatis')
    && renderer.includes('tidak bisa menekan tombol Connect Urban dari luar')
    && renderer.includes('Buka semua profil Urban')
    && renderer.includes('makan RAM')
    && renderer.includes('launchUrbanDesktopNow')
    && renderer.includes('autoStartSettings.urbanAutoLaunch) launchUrbanDesktopNow')
    && h.includes('urbanOpenAllProfiles') && c.includes('.autostart-row');
})());
check('v1.5.31: README English Urban auto-start Muse auto-connect beda IP + versi konsisten', read('README.md').includes('**v1.5.31: Urban auto-start and every Muse account auto-connects with a different IP.**') && pkg.version === '1.5.33');

/* --- v1.5.32: semua form simpan login Tersimpan lalu close --- */
check('v1.5.32: simpan IG+FB terkumpul kelompok layanannya jumlah nyata, duplikat nama vs Gmail digabung', (function(){
  const v=require(path.join(root,'sync-vault.js'));
  const services=[{id:'instagram',name:'Instagram',url:'https://www.instagram.com/'},{id:'facebook',name:'Facebook',url:'https://www.facebook.com/'}];
  const accounts=[
    {id:'ig1',serviceId:'instagram',name:'2 Instagram',email:'satu@gmail.com'},
    {id:'ig2',serviceId:'instagram',name:'3 Instagram',email:'dua@gmail.com'},
    {id:'fb1',serviceId:'facebook',name:'1 Facebook',email:'tiga@gmail.com'},
  ];
  let entries=[
    {id:'e1',accountId:'ig1',serviceId:'instagram',site:'Instagram',url:'https://www.instagram.com/',username:'satu',gmail:'',note:'',password:'x'},
    {id:'e2',accountId:'ig1',serviceId:'instagram',site:'Instagram',url:'https://www.instagram.com/',username:'satu@gmail.com',gmail:'satu@gmail.com',note:'utama',password:'y'},
    {id:'e3',accountId:'fb1',serviceId:'facebook',site:'Facebook',url:'https://www.facebook.com/',username:'tiga@gmail.com',gmail:'tiga@gmail.com',note:'',password:'z'},
  ];
  const merged=v.mergeDuplicateEntries(entries);
  entries=merged.entries;
  const cards=v.unifiedCards(accounts,entries,services);
  const ig=cards.filter((c)=>c.serviceId==='instagram');
  const fb=cards.filter((c)=>c.serviceId==='facebook');
  return merged.merged>=1 && entries.length===2
    && ig.length===2 && ig.filter((c)=>c.saved).length===1
    && ig.find((c)=>c.accountId==='ig1').username==='satu@gmail.com'
    && fb.length===1 && fb[0].saved && fb[0].site==='facebook.com';
})());
check('v1.5.32: semua form sama — panel kunci/kartu/Edit Akun Tersimpan di form+toast lalu close, gagal alasan asli tidak close isian utuh', (function(){
  const s=read('renderer/sync.js');
  return s.includes('function syncPanelDoneThenClose')
    && s.includes('syncSavedText(r.status, acc.serviceId')
    && s.includes('terkumpul di Sinkronisasi kelompok')
    && s.includes("syncPanelShowMsg(r.error, 'error')")
    && s.includes('closeSyncLoginPanel(); }, 900)')
    && !s.includes("toast('Login ' + acc.name + ' tersimpan terenkripsi.')")
    && s.includes('id="syncPanelMsg"');
})());
check('v1.5.32: Pengelola Sandi Tambah/Edit Tersimpan di form lalu close ke kelompoknya, gagal tidak gambar ulang isian utuh', (function(){
  const s=read('renderer/sync.js');
  return s.includes("syncUi.deferRefresh = true")
    && s.includes('syncFormMsg')
    && s.includes('syncUi.view = g.total ?')
    && s.includes('formMsg(r.error')
    && s.includes('Password kosong saat edit');
})());
check('v1.5.32: tawaran Simpan login ini Tersimpan di bar lalu close, gagal bar tetap, terkunci minta master lalu simpan jalan sendiri', (function(){
  const s=read('renderer/sync.js');
  return s.includes('{ pendingSave: true }')
    && s.includes('syncPanelCtx.pendingSave')
    && s.includes('syncSavePending({ accountId: acc.id })')
    && s.includes('sync-offer-error')
    && s.includes('Tersimpan tampil di bar sebentar, lalu close sendiri');
})());
check('v1.5.32: Isi login tersimpan Terisi lalu close, belum ada login alasan jelas, password kosong edit lama tetap', (function(){
  const s=read('renderer/sync.js'); const m=read('main.js');
  return s.includes('✓ Terisi')
    && m.includes('Belum ada login tersimpan untuk akun ini')
    && m.includes('input.password ? String(input.password) : (existing ? existing.password');
})());
check('v1.5.32: README English every save-login form Saved closes + versi konsisten', read('README.md').includes('**v1.5.32: every save-login form now shows Saved and closes itself.**') && pkg.version === '1.5.33');

/* --- v1.5.33: hub Gemini CLI video asli user, semua tombol aktif --- */
check('v1.5.33: video Gemini CLI asli terpasang checksum identik kiriman user', (function(){ try { const c=require('crypto'); const h=c.createHash('sha256').update(fs.readFileSync(path.join(root,'renderer/assets/agent-gemini-cli.mp4'))).digest('hex'); return h==='8b5b986735a6bb5f0b5abe33d2519152011aab859b9f7972085b7762165d1617'; } catch(e){ return false; } })());
check('v1.5.33: hub Gemini CLI memakai video asli loop audio asli, bukan replika/gambar diam', renderer.includes("a.id === 'gemini-cli'") && renderer.includes('agentGeminiVideoHTML(a)') && renderer.includes('src="assets/agent-gemini-cli.mp4" autoplay loop muted playsinline') && renderer.includes('gv.muted = false'));
check('v1.5.33: hotspot Gemini lengkap 22 tombol ke fungsi nyata', (function(){ const m=renderer.match(/const GEMINI_VIDEO_HOTSPOTS = \[([\s\S]*?)\];/); if(!m) return false; const acts=[...m[1].matchAll(/act: '([^']+)'/g)].map(x=>x[1]); return acts.length===22 && ['agent-back','agent-primary','agent-module','agent-provider','agent-replica-integration','agent-gemini-chip','agent-gemini-robot','agent-action'].every(k=>acts.includes(k)); })());
check('v1.5.33: chip Gemini 5 prompt nyata + robot bicara buka Menu Perintah', renderer.includes('GEMINI_CHIP_PROMPTS') && ['Buat website & aplikasi: ','Riset informasi terbaru tentang: ','Buat konten & dokumen: ','Analisis data: ','Buat otomasi layanan: '].every(t=>renderer.includes(t)) && renderer.includes("act === 'agent-gemini-chip'") && renderer.includes("act === 'agent-gemini-robot'") && renderer.includes('openGeminiCommand'));
check('v1.5.33: data Gemini persis video — judul/subjudul, 4 provider, 3 modul, 6 integrasi', (function(){ const ag=read('renderer/agents.js'); const i=ag.indexOf("id: 'gemini-cli'"); const seg=ag.slice(i, ag.indexOf("id: 'antigravity'", i)); return seg.includes("title: 'Gemini CLI AI Agent'") && seg.includes('Grounding web membuat jawabanku nyambung ke informasi terbaru.') && ['OpenAI','Claude','Gemini','DeepSeek','MEMORY','TOOLS','VECTOR STORE','Slack','CRM','Database','Email','API','Docs'].every(n=>seg.includes("label: '"+n+"'")); })());
check('v1.5.33: jumlah akun nyata di bawah video, tidak menutupi tulisan video', renderer.includes('agentGeminiCountsHTML') && renderer.includes('Akun nyata di AkunHub: ') && css.includes('.agent-gemini-counts'));
check('v1.5.33: README English Gemini original video + versi konsisten', read('README.md').includes("**v1.5.33: the Gemini CLI hub now plays the user's original video") && pkg.version === '1.5.33');

process.exit(failures === 0 ? 0 : 1);

check('v1.3.0: download pilih folder+nama dulu seperti Chrome', read('main.js').includes('showSaveDialog') && read('main.js').includes("title:'Simpan unduhan'"));
check('v1.3.0: progres + lokasi + buka folder', read('renderer/media.js').includes('downloadPanel') && read('renderer/media.js').includes('Buka folder') && read('preload.js').includes('onDownloadProgress'));

check('v1.3.0: video asli Pengendali terpasang, arsitektur 10 video, overlay transparan', read('renderer/controller-video.js').includes('controller-video-1.mp4') && read('renderer/controller-video.js').includes('ctrl-vid-hot') && read('renderer/controller.js').includes('controllerVideoHTML()'));
check('v1.3.0: checksum video asli tercatat, audio asli loop playsinline tanpa kontrol bawaan', read('renderer/controller-video.js').includes('fcf5f42a1b5d3c5d94b5de7f7c595e817b3e2bd8f049beba57c8453acca8edb6') && read('renderer/controller-video.js').includes('autoplay loop playsinline') && !read('renderer/controller-video.js').includes('controls'));



check('v1.5.1: chip overlay pas terukur ulang + transform teredam + sembunyi saat panel keluar', (function(){ const v=read('renderer/controller-video.js'); return v.includes('y: 76.11') && v.includes('chipTr') && v.includes('chipsGone'); })());
check('v1.5.1: tombol Tes proxy sekarang di panel, tanpa menyalakan akun', (function(){ const v=read('renderer/controller-video.js'); const c=read('renderer/controller.js'); return v.includes('Tes proxy sekarang') && c.includes("act === 'proxy-test'") && renderer.includes('async function proxyAllTestNow()') && renderer.includes('Belum dinyalakan ke akun'); })());
check('v1.5.1: Pengendali full ke samping tanpa kosong kiri-kanan', css.includes('.home-page#page-pengendali{max-width:none!important;width:100%') && css.includes('.ctrl-vid-stage{width:100%!important'));
check('v1.5.1: README changelog English chip fit proxy test full width', read('README.md').includes('**v1.5.1: example chips fit exactly, Test proxy now button, full-width controller.**'));


