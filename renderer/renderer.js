/* AkunHub — Windows (renderer).
 * Dashboard + viewer. TIDAK ada status login palsu: kartu hanya menampilkan
 * label email (penanda) dan "Terakhir dibuka". Login terjadi di WebView. */
'use strict';

/* global window, document */
let SERVICES = window.SERVICES.slice();
const MAX = window.MAX_ACCOUNTS;
const SEED = window.SEED_ACCOUNTS;
/* --- Tambah Layanan (v1.1.17): layanan tambahan user, disimpan di store. --- */
let customServices = []; // {id, name, url, tab, slug, logoUrl, custom:true}
function mergeServices() {
  SERVICES = window.SERVICES.slice().concat(customServices);
}
function bindCustomLogoFallbacks() {
  /* Logo layanan tambahan dimuat dari CDN (Simple Icons). Kalau gagal
   * (slug tidak ada / offline), ganti <img> dengan ubin huruf awal —
   * jangan biarkan kotak kosong. Inline onerror tidak dipakai (CSP). */
  document.querySelectorAll('img.custom-logo').forEach((img) => {
    if (img.dataset.bound) return;
    img.dataset.bound = '1';
    img.addEventListener('error', () => {
      const name = img.dataset.serviceName || '?';
      const span = document.createElement('span');
      span.className = 'letter-tile';
      span.textContent = String(name).trim().charAt(0).toUpperCase() || '?';
      img.replaceWith(span);
    });
    /* Gambar yang sudah gagal sebelum listener dipasang (cached error). */
    if (img.complete && img.naturalWidth === 0) img.dispatchEvent(new Event('error'));
  });
}

const $ = (s) => document.querySelector(s);
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const svcById = (id) => SERVICES.find((s) => s.id === id) || null;

/* Maskot (sama seperti prototipe web). */
$('#mascot').innerHTML = '<svg viewBox="0 0 64 64" aria-hidden="true">'
  + '<defs><linearGradient id="mascotGrad" x1="0%" y1="0%" x2="0%" y2="100%"><stop offset="0%" stop-color="#3FE8D2"/><stop offset="100%" stop-color="#0E9BB5"/></linearGradient></defs>'
  + '<rect x="6" y="10" width="52" height="46" rx="15" fill="url(#mascotGrad)"/>'
  + '<rect x="13" y="17" width="38" height="30" rx="11" fill="#EAFDFB"/>'
  + '<circle cx="25" cy="30" r="3.4" fill="#0B2B33"/><circle cx="39" cy="30" r="3.4" fill="#0B2B33"/>'
  + '<path d="M26 38c2 2.4 4 3.4 6 3.4s4-1 6-3.4" stroke="#0B2B33" stroke-width="2.4" fill="none" stroke-linecap="round"/>'
  + '<circle cx="19" cy="36" r="2.4" fill="#FFB3C7"/><circle cx="45" cy="36" r="2.4" fill="#FFB3C7"/>'
  + '<path d="M32 10V4M14 8l-2.5-3M50 8l2.5-3" stroke="#3FE8D2" stroke-width="2.6" stroke-linecap="round"/></svg>';

let accounts = []; // {id, serviceId, name, email, note, url, fav, lastOpened, createdAt}
/* --- Zoom dashboard (v1.1.9): 50-150%, langkah 10%, default 100%. --- */
let zoomLevel = 100;
const ZOOM_MIN = 50, ZOOM_MAX = 150, ZOOM_STEP = 10;
function clampZoom(z) {
  const n = Number(z);
  if (!Number.isFinite(n)) return 100;
  return Math.min(ZOOM_MAX, Math.max(ZOOM_MIN, Math.round(n / ZOOM_STEP) * ZOOM_STEP));
}
function zoomColumns(z) {
  /* Zoom out = kartu mengecil + kolom bertambah, lebih banyak akun muat.
   * Zoom in = kartu membesar + kolom berkurang. */
  if (z <= 60) return 4;
  if (z <= 80) return 3;
  if (z >= 140) return 1;
  return 2;
}
function applyZoom() {
  const g = document.getElementById('groups');
  if (g) {
    g.style.zoom = String(zoomLevel / 100);
    g.dataset.zoom = String(zoomLevel);
    g.style.setProperty('--zoom-cols', String(zoomColumns(zoomLevel)));
  }
  const lbl = $('#zoomLabel');
  if (lbl) lbl.textContent = zoomLevel + '%';
  /* v1.1.27: pill zoom di address bar ikut berubah — satu sumber
   * kebenaran tetap zoomLevel, apa pun jalur zoom-nya. */
  const pillLbl = $('#zoomPillLabel');
  if (pillLbl) pillLbl.textContent = zoomLevel + '%';
  applyWebZoom();
}
function applyWebZoom() {
  /* Zoom isi tab aktif juga (halaman Muse ikut membesar/mengecil) —
   * aman: setZoomFactor hanya per WebContents, partition/sesi akun
   * tidak disentuh. Kalau main belum siap / tab New Tab, abaikan. */
  const t = activeTab();
  if (!t || t.isNewTab || !window.istana || !window.istana.setZoomFactor) return;
  window.istana.setZoomFactor({ tabId: t.tabId, factor: zoomLevel / 100 }).catch(() => {});
}
async function setZoom(z, save = true) {
  zoomLevel = clampZoom(z);
  applyZoom();
  if (save) await persist();
}

/* --- Urutan ke bawah per kolom (v1.1.18) --- */
/* Kartu diurutkan 1,2,3,4 ke bawah kolom 1, lalu lanjut kolom 2, dst.
 * Jumlah baris per kolom diatur user (default 4, 2-12) dan tersimpan. */
let rowsPerColumn = 4;
const ROWS_MIN = 2, ROWS_MAX = 12;
function clampRows(n) {
  const v = Number(n);
  if (!Number.isFinite(v)) return 4;
  return Math.min(ROWS_MAX, Math.max(ROWS_MIN, Math.round(v)));
}
function applyRows() {
  const g = document.getElementById('groups');
  if (g) g.style.setProperty('--card-rows', String(rowsPerColumn));
  const lbl = $('#rowsLabel');
  if (lbl) lbl.textContent = String(rowsPerColumn);
}
async function setRows(n, save = true) {
  rowsPerColumn = clampRows(n);
  applyRows();
  fitLayout();
  if (save) await persist();
}

/* --- Ikut mengecil, tetap kelihatan (v1.1.19) --- */
/* Kalau jendela dikecilkan, grid kartu menyesuaikan: kolom dibatasi
 * supaya tiap kartu tetap cukup lebar (min. ~260px) dan tidak ada
 * kartu yang terpotong atau hilang. Baris efektif naik bila perlu;
 * pengaturan Baris ↓ user tetap tersimpan dan dipakai lagi begitu
 * jendela dibesarkan. */
function fitLayout() {
  const g = document.getElementById('groups');
  if (!g) return;
  const w = g.clientWidth || window.innerWidth;
  const maxCols = Math.max(1, Math.floor((w - 16) / 260));
  const total = accounts.length || 1;
  const needCols = Math.ceil(total / rowsPerColumn);
  const effRows = needCols > maxCols ? Math.ceil(total / maxCols) : rowsPerColumn;
  g.style.setProperty('--card-rows', String(effRows));
  const lbl = $('#rowsLabel');
  if (lbl) lbl.title = 'Baris per kolom — klik untuk reset ke 4' + (effRows !== rowsPerColumn ? ' (saat ini ' + effRows + ' baris supaya kartu tetap kelihatan di jendela sekecil ini)' : '');
}
let fitTimer = null;
window.addEventListener('resize', () => {
  clearTimeout(fitTimer);
  fitTimer = setTimeout(() => { fitLayout(); layoutViewer(); }, 120);
});

let state = { tab: 'ai', query: '', closed: {} };
/* --- Tab viewer (v1.1, seperti Chrome) --- */
let tabs = []; // {tabId, accountId, serviceId, name, url, currentUrl, title, isNewTab}
let activeTabId = null;
let newTabCounter = 0;
let newTabQuery = '';
function activeTab() { return tabs.find((t) => t.tabId === activeTabId) || null; }
function currentViewerAccount() {
  const t = activeTab();
  if (!t || t.isNewTab) return null;
  return accounts.find((a) => a.id === t.accountId) || null;
}

let toastTimer = null;
function toast(msg) {
  const t = $('#toast');
  t.textContent = msg;
  t.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => t.classList.remove('show'), 2600);
}

function starSVG(on) {
  return '<svg viewBox="0 0 24 24" fill="' + (on ? 'currentColor' : 'none') + '" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"><path d="M12 3.6l2.5 5.2 5.7.8-4.1 4 1 5.7-5.1-2.7-5.1 2.7 1-5.7-4.1-4 5.7-.8z"/></svg>';
}

function partitionName(serviceId, accountId) {
  return 'persist:' + String(serviceId + '-' + accountId).replace(/[^a-zA-Z0-9_-]/g, '-');
}

function accountUrl(acc) {
  const svc = svcById(acc.serviceId);
  if (acc.url && /^https:\/\//i.test(acc.url)) return acc.url;
  return svc ? svc.url : 'https://muse.ai';
}

function fmtLast(iso) {
  if (!iso) return '';
  try {
    return new Date(iso).toLocaleString('id-ID', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
  } catch (e) { return ''; }
}

/* ---------------- Penyimpanan ---------------- */
async function loadAccounts() {
  try {
    const data = await window.istana.loadStore();
    if (data && Array.isArray(data.accounts) && data.accounts.length > 0) {
      accounts = data.accounts;
      if (data.settings) {
        zoomLevel = clampZoom(data.settings.zoom);
        if (data.settings.rowsPerColumn != null) rowsPerColumn = clampRows(data.settings.rowsPerColumn);
      }
      /* v1.1.17: layanan tambahan ikut dimuat dan digabung ke katalog. */
      if (Array.isArray(data.customServices)) {
        customServices = data.customServices.filter((s) => s && s.id && s.name && /^https:\/\//i.test(s.url || ''));
        mergeServices();
      }
      applyZoom();
      applyRows();
      return;
    }
  } catch (e) { console.error('gagal memuat penyimpanan:', e); }
  accounts = SEED.map((a) => ({ ...a }));
  await persist();
}

async function persist() {
  try { await window.istana.saveStore({ version: 1, accounts, settings: { zoom: zoomLevel, rowsPerColumn }, customServices }); }
  catch (e) { console.error('gagal menyimpan:', e); toast('Gagal menyimpan daftar akun'); }
}

function nextId(serviceId) {
  let n = 1;
  let id;
  do { id = serviceId + '-' + String(n).padStart(2, '0'); n += 1; } while (accounts.some((a) => a.id === id));
  return id;
}
function nextName(svc) {
  const list = accounts.filter((a) => a.serviceId === svc.id);
  let n = list.length + 1;
  let name;
  do { name = n + ' ' + svc.name; n += 1; } while (list.some((a) => a.name === name));
  return name;
}

/* ---------------- Render dashboard ---------------- */
function render() {
  const wrap = $('#groups');
  wrap.innerHTML = '';
  const q = state.query.trim().toLowerCase();
  let anyVisible = false;
  SERVICES.forEach((svc) => {
    if (svc.tab !== state.tab) return;
    const list = accounts
      .filter((a) => a.serviceId === svc.id)
      .filter((a) => !q || (a.name + ' ' + (a.email || '') + ' ' + (a.note || '') + ' ' + svc.name).toLowerCase().includes(q));
    if (q && list.length === 0) return;
    anyVisible = true;
    const g = document.createElement('section');
    g.className = 'group' + (state.closed[svc.id] ? ' closed' : '');
    const head = '<div class="group-head">'
      + '<span class="logo-tile">' + window.logoForService(svc) + '</span>'
      + '<span class="gname">' + esc(svc.name) + '</span>'
      + '<span class="gcount">' + list.length + '/' + MAX + '</span>'
      + '<span class="spacer"></span>'
      + (svc.custom ? '<button class="del-svc-btn" data-del-service="' + svc.id + '" title="Hapus layanan ' + esc(svc.name) + ' (hanya bisa kalau belum ada akun)">✕</button>' : '')
      + '<button class="add-btn" data-add="' + svc.id + '" aria-label="Tambah akun ' + esc(svc.name) + '">+</button>'
      + '<button class="chev" data-toggle="' + svc.id + '" aria-label="Ciutkan / bentangkan">▲</button>'
      + '</div>';
    let body = '';
    if (list.length === 0) {
      body = '<div class="empty-note">Belum ada akun. Ketuk tombol + untuk menambah akun ' + esc(svc.name) + '.</div>';
    } else {
      body = '<div class="cards">' + list.map((a) => {
        const emailRow = a.email ? '<div class="card-email"><span>Label email: ' + esc(a.email) + '</span></div>' : '';
        const effPx = effectiveProxyOf(a);
        const proxyRow = effPx ? '<div class="card-proxy">' + esc(proxyStatusText(effPx)) + '</div>'
          + '<div class="card-proxy-sub">' + esc(effPx.type || 'http') + '://' + esc(effPx.host) + ':' + esc(String(effPx.port || '')) + (effPx.exitIp ? ' • IP keluar: ' + esc(effPx.exitIp) : '') + '</div>'
          : (connModeOf(a) === 'vpn' ? '<div class="card-vpn">⬢ VPN sistem — aktifkan di aplikasi VPN kamu</div>' : '');
        const noteRow = a.note ? '<div class="card-note">' + esc(a.note) + '</div>' : '';
        const lastRow = a.lastOpened ? '<div class="card-last">Terakhir dibuka: ' + esc(fmtLast(a.lastOpened)) + '</div>' : '';
        const pxOn = !!effPx;
        return '<article class="card' + (pxOn ? ' card-proxy-on' : '') + '">' + '<div class="card-top"><span class="logo-tile sm">' + window.logoForService(svc) + '</span>'
          + '<span class="card-name">' + esc(a.name) + '</span>'
          + '<button class="star' + (a.fav ? ' on' : '') + '" data-fav="' + a.id + '" aria-label="Favorit">' + starSVG(a.fav) + '</button></div>'
          + emailRow + proxyRow + noteRow + lastRow
          + '<div class="card-actions">'
          + '<button class="open-btn" data-open="' + a.id + '">BUKA</button>'
          + '<button class="dots-btn" data-menu="' + a.id + '" aria-label="Menu akun">•••</button>'
          + '</div></article>';
      }).join('') + '</div>';
    }
    g.innerHTML = head + body;
    wrap.appendChild(g);
  });
  $('#noResult').style.display = anyVisible ? 'none' : 'block';
  updateStats();
  bindCustomLogoFallbacks();
  /* v1.1.19: sesuaikan grid kartu dengan lebar jendela saat ini. */
  fitLayout();
}

function updateStats() {
  $('#statServices').textContent = SERVICES.length;
  $('#statAccounts').textContent = accounts.length;
  $('#statFavs').textContent = accounts.filter((a) => a.fav).length;
}

/* ---------------- Viewer tab (v1.1, seperti Chrome) ---------------- */
function tabIdForAccount(svcId, accId) { return 'tab-' + svcId + '-' + accId; }

function measureViewerTop() {
  const strip = document.querySelector('#tabStrip');
  const bar = document.querySelector('#addressBar');
  const note = $('#viewerNote');
  const top = (strip ? strip.offsetHeight : 40) + (bar ? bar.offsetHeight : 48) + (note ? note.offsetHeight : 0);
  if (window.istana && window.istana.setBounds) window.istana.setBounds(top);
}

/* Koneksi akun (v1.1.22): tiap akun punya SATU mode koneksi.
 * 'direct' = langsung, 'custom' = proxy sendiri (host/port),
 * 'free' = proxy gratis (dicari + diuji saat dinyalakan),
 * 'vpn' = VPN sistem (aplikasi VPN di Windows; AkunHub tidak punya
 * server VPN sendiri, jadi mode ini = koneksi langsung).
 * Akun lama tanpa connMode: yang proxy-nya nyala dianggap 'custom'. */
function connModeOf(acc) {
  if (!acc) return 'direct';
  if (acc.connMode === 'free' || acc.connMode === 'custom' || acc.connMode === 'vpn' || acc.connMode === 'direct') return acc.connMode;
  return (acc.proxy && acc.proxy.enabled && acc.proxy.host) ? 'custom' : 'direct';
}
/* Proxy efektif akun: proxy gratis / proxy sendiri, atau null kalau
 * akun itu langsung / VPN sistem. Dipakai kartu / tab / address bar
 * dan saat membuka tab (openViewer). */
function effectiveProxyOf(acc) {
  if (!acc) return null;
  const mode = connModeOf(acc);
  if (mode === 'free' && acc.freeProxy && acc.freeProxy.host) {
    return { enabled: true, type: acc.freeProxy.type || 'http', host: acc.freeProxy.host, port: acc.freeProxy.port, country: acc.freeProxy.country || '', countryName: acc.freeProxy.countryName || '', region: acc.freeProxy.region || '', exitIp: acc.freeProxy.exitIp || '', free: true };
  }
  if (mode === 'custom' && acc.proxy && acc.proxy.enabled && acc.proxy.host) return acc.proxy;
  return null;
}
/* Proxy akun: kembalikan objek proxy kalau proxy akun ini NYALA
 * (proxy gratis atau proxy sendiri), kalau tidak kembalikan null.
 * Dipakai untuk membedakan tampilan kartu / tab / address bar
 * akun ber-proxy. */
function proxyOfAccount(accId) {
  const a = accounts.find((x) => x.id === accId);
  return effectiveProxyOf(a);
}
function proxyLabel(px) {
  /* Proxy GRATIS: negara DIDETEKSI dari IP keluar saat proxy diuji
   * (ip-api.com), jadi labelnya hasil cek nyata. Proxy SENDIRI:
   * negara = label yang dipilih user (AkunHub tidak mengecek IP
   * server proxy sendiri). Kalau belum ada, "Negara belum dipilih". */
  if (!px) return '';
  const place = px.countryName ? px.countryName + (px.region ? ' — ' + px.region : '') : 'Negara belum dipilih';
  return (px.free ? 'Proxy gratis • ' : 'Proxy • ') + place;
}
function proxyStatusText(px) {
  /* Baris status besar di kartu akun: "⬢ Proxy gratis aktif → Indonesia — Jakarta". */
  if (!px) return '';
  const place = px.countryName ? px.countryName + (px.region ? ' — ' + px.region : '') : 'Negara belum dipilih';
  return '⬢ ' + (px.free ? 'Proxy gratis aktif' : 'Proxy aktif') + ' → ' + place;
}

function renderTabStrip() {
  const row = $('#tabsRow');
  row.innerHTML = '';
  tabs.forEach((t) => {
    const el = document.createElement('div');
    el.className = 'chrome-tab' + (t.tabId === activeTabId ? ' active' : '');
    el.setAttribute('role', 'tab');
    el.dataset.tab = t.tabId;
    const label = t.isNewTab ? 'New Tab' : (t.title || t.name);
    const logo = t.isNewTab ? '<span class="tab-logo">＋</span>' : '<span class="tab-logo">' + window.logoForService(svcById(t.serviceId)) + '</span>';
    const px = t.isNewTab ? null : proxyOfAccount(t.accountId);
    if (px) el.className += ' tab-proxy';
    const pxBadge = px ? '<span class="tab-proxy-badge" title="' + esc(proxyStatusText(px)) + '">⬢ PROXY' + (px.country ? ' • ' + esc(px.country) : '') + '</span>' : '';
    const vpnBadge = (!t.isNewTab && !px && connModeOf(accounts.find((x) => x.id === t.accountId)) === 'vpn') ? '<span class="tab-vpn-badge" title="VPN sistem — aktifkan di aplikasi VPN kamu (AkunHub tidak punya server VPN sendiri)">⬢ VPN</span>' : '';
    el.innerHTML = logo + '<span class="tab-label">' + esc(label) + '</span>' + pxBadge + vpnBadge
      + '<button class="tab-close" data-close-tab="' + t.tabId + '" aria-label="Tutup tab">×</button>';
    row.appendChild(el);
  });
  const nt = $('#newTabPage');
  if (nt) nt.style.display = (activeTab() && activeTab().isNewTab) ? 'block' : 'none';
  updateTabsButton();
  updateAddressBar();
  bindCustomLogoFallbacks();
  /* v1.1.19: tab aktif selalu digeser ke tampilan (tidak hilang saat
   * jendela dikecilkan dan tab strip bergeser). */
  const activeEl = row.querySelector('.chrome-tab.active');
  if (activeEl) activeEl.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  /* v1.1.21: jaga viewer tetap di bawah tab strip. */
  layoutViewer();
}

function updateAddressBar() {
  const t = activeTab();
  const input = $('#urlInput');
  if (input) {
    // Address bar tetap bisa diketik di New Tab: mengetik URL di sana
    // mengubah New Tab menjadi tab browser internal (persist:browser).
    input.value = t && !t.isNewTab ? (t.currentUrl || t.url || '') : '';
    input.disabled = !t;
  }
  const note = $('#viewerNote');
  if (note) {
    if (!t) { note.textContent = ''; }
    else if (t.isNewTab) {
      note.textContent = 'New Tab — pilih akun di bawah untuk dibuka sebagai tab baru. Sesi tiap akun tetap terpisah.';
    } else {
      const acc = accounts.find((a) => a.id === t.accountId);
      note.textContent = 'Sesi terpisah: ' + partitionName(t.serviceId, t.accountId)
        + ' — login di halaman ini tersimpan untuk akun ini saja. '
        + (acc && acc.proxy && acc.proxy.enabled && acc.proxy.host ? 'Proxy aktif'
          + (acc.proxy.countryName ? ' • ' + acc.proxy.countryName : '')
          + (acc.proxy.region ? ' — ' + acc.proxy.region : '')
          + ' (' + acc.proxy.type + '://' + acc.proxy.host + ':' + acc.proxy.port + '). Kalau proxy salah, halaman tidak akan terbuka. ' : '')
        + (acc && acc.email ? 'Label email: ' + acc.email + '. ' : '')
        + 'Jika halaman meminta login, login di sini dengan akun yang sesuai.';
    }
  }
  // Lencana proxy di address bar: hanya tampil kalau tab aktif memakai proxy.
  const pb = $('#proxyBadge');
  if (pb) {
    const px = t && !t.isNewTab ? proxyOfAccount(t.accountId) : null;
    if (px) { pb.style.display = 'inline-flex'; pb.textContent = '⬢ ' + proxyLabel(px); pb.title = 'Proxy aktif untuk akun ini (' + (px.type || 'http') + '://' + px.host + ':' + (px.port || '') + ')'; }
    else { pb.style.display = 'none'; pb.textContent = ''; }
  }
  /* v1.1.8: semua tombol address bar dihapus (← → ⟳, —, ⏻, ↗) —
   * address bar tinggal kotak URL + lencana proxy. Fungsinya tetap ada:
   * minimize tab = klik tab lain / tombol + (tab lama tetap jalan),
   * logout & buka di tab baru = lewat menu ••• tiap akun. */
  void t;
}

function showViewer() {
  $('#dashboard').style.display = 'none';
  $('#viewer').style.display = 'flex';
  updateTabsButton();
  // Kalau kembali dari dashboard, tampilkan lagi view tab aktif.
  if (activeTabId) window.istana.activateTab(activeTabId);
  layoutViewer();
}

/* v1.1.21: viewer (address bar + halaman tab) mulai DI BAWAH tab strip,
 * bukan menutupinya. Dulu #viewer fixed inset:0 sehingga menutupi
 * tab strip — begitu masuk ke akun Muse, tombol + — □ × di pojok
 * kanan atas hilang dan tab tidak bisa ditutup. Sekarang top viewer
 * mengikuti tinggi tab strip, jadi strip selalu kelihatan. */
function layoutViewer() {
  const strip = document.querySelector('#tabStrip');
  const v = $('#viewer');
  if (!strip || !v) return;
  v.style.setProperty('--viewer-top', strip.offsetHeight + 'px');
  measureViewerTop();
}

async function switchTab(tabId) {
  const t = tabs.find((x) => x.tabId === tabId);
  if (!t) return;
  activeTabId = tabId;
  await window.istana.activateTab(t.isNewTab ? null : tabId);
  renderTabStrip();
  applyWebZoom();
  measureViewerTop();
}

async function newTab() {
  /* Seperti Chrome: kalau sudah ada New Tab yang kosong, aktifkan itu
   * saja — jangan buat New Tab baru terus sampai tab strip penuh
   * dengan tab "New Tab" yang sama (foto 1 user: 3x New Tab). */
  const existing = tabs.find((t) => t.isNewTab);
  if (existing) {
    await switchTab(existing.tabId);
    const s = $('#newTabSearch');
    if (s) s.focus();
    return;
  }
  newTabCounter += 1;
  const tab = { tabId: 'newtab-' + newTabCounter, isNewTab: true, name: 'New Tab', url: '', currentUrl: '', title: 'New Tab' };
  tabs.push(tab);
  activeTabId = tab.tabId;
  await window.istana.activateTab(null);
  renderNewTabList();
  showViewer();
  renderTabStrip();
  measureViewerTop();
  const s = $('#newTabSearch');
  if (s) s.focus();
}

function renderNewTabList() {
  const list = $('#newTabList');
  if (!list) return;
  const q = newTabQuery.trim().toLowerCase();
  const filtered = accounts.filter((a) => {
    const svc = svcById(a.serviceId);
    return !q || (a.name + ' ' + (a.email || '') + ' ' + (a.note || '') + ' ' + (svc ? svc.name : '')).toLowerCase().includes(q);
  });
  if (filtered.length === 0) {
    list.innerHTML = '<div class="empty-note">Tidak ada akun yang cocok dengan pencarian.</div>';
    return;
  }
  list.innerHTML = filtered.map((a) => {
    const svc = svcById(a.serviceId);
    return '<button class="nt-item" data-nt-open="' + a.id + '">'
      + '<span class="logo-tile sm">' + window.logoForService(svcById(a.serviceId)) + '</span>'
      + '<span class="nt-name">' + esc(a.name) + '</span>'
      + '<span class="nt-svc">' + esc(svc ? svc.name : '') + '</span>'
      + (a.email ? '<span class="nt-email">' + esc(a.email) + '</span>' : '')
      + (proxyOfAccount(a.id) ? '<span class="tab-proxy-badge" title="' + esc(proxyLabel(proxyOfAccount(a.id))) + '">⬢ PROXY</span>' : '')
      + '</button>';
  }).join('');
  bindCustomLogoFallbacks();
}

async function openAccount(acc) {
  const svc = svcById(acc.serviceId);
  if (!svc) return;
  const url = accountUrl(acc);
  const tabId = tabIdForAccount(svc.id, acc.id);
  // Akun yang sama sudah terbuka: aktifkan tab lamanya, jangan duplikat.
  const existing = tabs.find((t) => t.tabId === tabId);
  if (existing) {
    await switchTab(tabId);
    return;
  }
  const res = await window.istana.openViewer({ serviceId: svc.id, accountId: acc.id, name: acc.name, url, proxy: effectiveProxyOf(acc) });
  if (!res || !res.ok) { toast('Gagal membuka akun: ' + (res && res.error ? res.error : 'kesalahan tidak diketahui')); return; }
  const tab = {
    tabId: res.tabId || tabId, accountId: acc.id, serviceId: svc.id,
    name: acc.name, url, currentUrl: url, title: acc.name, isNewTab: false,
  };
  /* Seperti Chrome: kalau akun dipilih dari New Tab yang sedang aktif,
   * tab New Tab itu BERUBAH jadi tab akun — bukan ditambah tab baru di
   * sampingnya, jadi tidak ada New Tab kosong yang tertinggal (foto 2
   * user: New Tab di antara tab Muse). Kalau dibuka dari dashboard /
   * tab akun lain, tetap tambah tab baru seperti biasa. */
  const active = activeTab();
  if (active && active.isNewTab) {
    const idx = tabs.findIndex((x) => x.tabId === active.tabId);
    if (idx !== -1) tabs[idx] = tab; else tabs.push(tab);
  } else {
    tabs.push(tab);
  }
  activeTabId = tab.tabId;
  acc.lastOpened = new Date().toISOString();
  await persist();
  showViewer();
  renderTabStrip();
  render();
  /* v1.1.27: tab akun baru ikut level zoom yang sedang aktif —
   * sebelumnya faktor zoom tidak diterapkan saat tab pertama dibuka. */
  applyWebZoom();
}

async function closeTab(tabId) {
  const idx = tabs.findIndex((t) => t.tabId === tabId);
  if (idx === -1) return;
  const wasActive = tabs[idx].tabId === activeTabId;
  const isAccountTab = !tabs[idx].isNewTab;
  tabs.splice(idx, 1);
  if (isAccountTab) await window.istana.closeTab(tabId);
  if (tabs.length === 0) {
    activeTabId = null;
    await closeViewer();
    return;
  }
  if (wasActive) {
    const next = tabs[Math.min(idx, tabs.length - 1)];
    await switchTab(next.tabId);
  } else {
    renderTabStrip();
  }
}

async function closeViewer() {
  // Tutup semua tab akun di main process, kosongkan daftar tab.
  // Dipanggil hanya kalau memang tidak ada tab tersisa (tutup tab
  // terakhir) — kembali ke dashboard biasa TIDAK memakai ini.
  for (const t of [...tabs]) {
    if (!t.isNewTab) { try { await window.istana.closeTab(t.tabId); } catch (e) { /* abaikan */ } }
  }
  tabs = [];
  activeTabId = null;
  $('#viewer').style.display = 'none';
  $('#dashboard').style.display = '';
  updateTabsButton();
  render();
}

/* Kembali ke dashboard TANPA menutup tab: tab tetap terbuka di
 * belakang, view-nya disembunyikan saja. Sesi tidak hilang, dan
 * user bisa kembali ke tab lewat tombol "Tab" di toolbar dashboard. */
async function showDashboardKeepTabs() {
  await window.istana.activateTab(null);
  $('#viewer').style.display = 'none';
  $('#dashboard').style.display = '';
  updateTabsButton();
  render();
}

function updateTabsButton() {
  const b = $('#showTabsBtn');
  if (!b) return;
  b.style.display = tabs.length > 0 ? '' : 'none';
  b.textContent = 'Tab (' + tabs.length + ')';
}

/* Update URL/judul tab dari main process (navigasi, klik link, redirect login). */
if (window.istana && window.istana.onTabUpdated) {
  window.istana.onTabUpdated((data) => {
    if (!data || !data.tabId) return;
    const t = tabs.find((x) => x.tabId === data.tabId);
    if (!t) return;
    if (data.url) t.currentUrl = data.url;
    if (data.title) t.title = data.title;
    if (t.tabId === activeTabId) {
      renderTabStrip();
    } else {
      renderTabStrip();
    }
  });
}

/* v1.1.27: zoom diubah dari dalam akun (Ctrl+gulir / Ctrl +/- di
 * viewer preload, dihitung main dari getZoomFactor view). Samakan
 * zoomLevel + label pill, lalu simpan. applyZoom() memanggil
 * applyWebZoom() dengan faktor yang SAMA — idempotent, tidak looping
 * kembali ke main. */
if (window.istana && window.istana.onZoomFromView) {
  window.istana.onZoomFromView((data) => {
    if (!data || !Number.isFinite(data.factor)) return;
    zoomLevel = clampZoom(Math.round(data.factor * 100));
    applyZoom();
    persist();
  });
}

function navigateFromAddressBar() {
  const t = activeTab();
  if (!t) return;
  let v = $('#urlInput').value.trim();
  if (!v) return;
  let target;
  if (/^https:\/\//i.test(v)) target = v;
  else if (/^[a-z0-9.-]+\.[a-z]{2,}(\/\S*)?$/i.test(v)) target = 'https://' + v;
  else target = 'https://www.google.com/search?q=' + encodeURIComponent(v);
  // Di New Tab, mengetik URL mengubah tab ini menjadi tab browser
  // internal dengan partition umum persist:browser (terpisah dari
  // partition akun Muse/Gmail mana pun).
  if (t.isNewTab) { openBrowserTabFromNewTab(target); return; }
  window.istana.navigateViewer({ tabId: t.tabId, url: target });
}

/* Tab browser internal (v1.1, pengganti "Buka di Chrome" luar).
 * Membuka URL sebagai tab baru DI DALAM aplikasi, memakai partition
 * yang diberikan. Kalau dari akun, partition akun yang sama dipakai
 * supaya sesi login tetap sama. Tidak pernah ke Chrome luar. */
async function openBrowserTabInternal({ url, partition, name, serviceId, accountId, proxy }) {
  const res = await window.istana.openBrowserTab({ url, partition, name, serviceId, accountId, proxy: proxy || null });
  if (!res || !res.ok) { toast('Gagal membuka tab baru: ' + (res && res.error ? res.error : 'kesalahan tidak diketahui')); return null; }
  let host = name || url;
  try { host = new URL(url).hostname; } catch (e) { /* pakai nama */ }
  const tab = {
    tabId: res.tabId, accountId: accountId || 'browser', serviceId: serviceId || 'browser',
    name: name || host, url, currentUrl: url, title: name || host, isNewTab: false, isBrowser: true,
  };
  tabs.push(tab);
  activeTabId = tab.tabId;
  showViewer();
  renderTabStrip();
  measureViewerTop();
  /* v1.1.27: tab browser baru ikut level zoom yang sedang aktif. */
  applyWebZoom();
  return tab;
}

async function openBrowserTabFromNewTab(url) {
  const res = await window.istana.openBrowserTab({ url, partition: 'persist:browser', name: 'Browser', serviceId: 'browser', accountId: 'browser' });
  if (!res || !res.ok) { toast('Gagal membuka halaman: ' + (res && res.error ? res.error : 'kesalahan tidak diketahui')); return; }
  let host = url;
  try { host = new URL(url).hostname; } catch (e) { /* abaikan */ }
  const tab = {
    tabId: res.tabId, accountId: 'browser', serviceId: 'browser',
    name: 'Browser', url, currentUrl: url, title: host, isNewTab: false, isBrowser: true,
  };
  // Ganti tab New Tab yang aktif dengan tab browser ini (bukan tambah tab).
  const idx = tabs.findIndex((x) => x.tabId === activeTabId);
  if (idx !== -1) tabs[idx] = tab; else tabs.push(tab);
  activeTabId = tab.tabId;
  showViewer();
  renderTabStrip();
  measureViewerTop();
  /* v1.1.27: tab browser baru ikut level zoom yang sedang aktif. */
  applyWebZoom();
}

async function openCurrentPageInNewTab() {
  const t = activeTab();
  if (!t || t.isNewTab) return;
  const url = t.currentUrl || t.url;
  const acc = accounts.find((a) => a.id === t.accountId);
  await openBrowserTabInternal({
    url, partition: partitionName(t.serviceId, t.accountId),
    name: t.name, serviceId: t.serviceId, accountId: t.accountId,
    proxy: acc ? effectiveProxyOf(acc) : null,
  });
}

async function openAccountInNewTab(acc) {
  const svc = svcById(acc.serviceId);
  if (!svc) return;
  await openBrowserTabInternal({
    url: accountUrl(acc), partition: partitionName(svc.id, acc.id),
    name: acc.name, serviceId: svc.id, accountId: acc.id,
    proxy: acc.proxy || null,
  });
}

/* v1.1.22: klik tengah pada tab menutup tab itu (seperti Chrome). */
$('#tabsRow').addEventListener('auxclick', async (e) => {
  if (e.button !== 1) return;
  const tabEl = e.target.closest('.chrome-tab');
  if (!tabEl || !tabEl.dataset.tab) return;
  e.preventDefault();
  await closeTab(tabEl.dataset.tab);
});
$('#tabsRow').addEventListener('click', async (e) => {
  const closeBtn = e.target.closest('[data-close-tab]');
  if (closeBtn) { e.stopPropagation(); await closeTab(closeBtn.dataset.closeTab); return; }
  const tabEl = e.target.closest('[data-tab]');
  if (tabEl) await switchTab(tabEl.dataset.tab);
});
$('#newTabBtn').addEventListener('click', newTab);
$('#newTabSearch').addEventListener('input', function onNtSearch() { newTabQuery = this.value; renderNewTabList(); });
$('#newTabList').addEventListener('click', (e) => {
  const b = e.target.closest('[data-nt-open]');
  if (!b) return;
  const a = accounts.find((x) => x.id === b.dataset.ntOpen);
  if (a) openAccount(a);
});
$('#newTabDashboard').addEventListener('click', showDashboardKeepTabs);
$('#showTabsBtn').addEventListener('click', showViewer);
$('#urlInput').addEventListener('keydown', (e) => { if (e.key === 'Enter') navigateFromAddressBar(); });
/* Kontrol zoom dashboard: tombol − / + / label (klik = reset 100%). */
$('#zoomOutBtn').addEventListener('click', () => setZoom(zoomLevel - ZOOM_STEP));
$('#zoomInBtn').addEventListener('click', () => setZoom(zoomLevel + ZOOM_STEP));
/* v1.1.27: pill zoom di address bar — klik − / + / klik % (reset). */
$('#zoomPillOut').addEventListener('click', () => setZoom(zoomLevel - ZOOM_STEP));
$('#zoomPillIn').addEventListener('click', () => setZoom(zoomLevel + ZOOM_STEP));
$('#zoomPillLabel').addEventListener('click', () => setZoom(100));
/* v1.1.27: Ctrl+gulir di dashboard / New Tab (seperti Chrome):
 * gulir ke atas membesar, ke bawah mengecil. */
document.addEventListener('wheel', (e) => {
  if (!e.ctrlKey && !e.metaKey) return;
  e.preventDefault();
  setZoom(zoomLevel + (e.deltaY < 0 ? ZOOM_STEP : -ZOOM_STEP));
}, { passive: false });
/* Kontrol baris per kolom (v1.1.18): − / + / label (klik = reset 4). */
$('#rowsMinusBtn').addEventListener('click', () => setRows(rowsPerColumn - 1));
$('#rowsPlusBtn').addEventListener('click', () => setRows(rowsPerColumn + 1));
$('#rowsLabel').addEventListener('click', () => setRows(4));

/* ---------------- Update otomatis via GitHub (v1.1.13) ---------------- */
/* Tombol di toolbar dashboard (bukan di bar atas + — □ ×).
 * Alur seperti Play Store: Cek Pembaruan → kalau ada update, tombol
 * berubah jadi "Update" (download + progress %) → setelah selesai
 * tombol berubah jadi "Restart & Install" → aplikasi restart dan
 * update terpasang. Data akun & sesi login di %APPDATA%\AkunHub
 * tidak disentuh proses ini. */
let appVersion = '';
let updateAction = 'check';
/* v1.1.20: status update HANYA muncul kalau memang ada update
 * (mengecek / tersedia / mengunduh / sudah diunduh). Kalau tidak ada
 * update, tidak ada repo, atau sudah versi terbaru — bar status
 * dibiarkan kosong dan hasilnya hanya muncul sebentar sebagai toast
 * (dan hanya kalau user yang menekan Cek Pembaruan, bukan dari
 * pengecekan otomatis saat aplikasi dibuka). */
let updateCheckByUser = false;
function setUpdateUI(state, data) {
  const btn = $('#checkUpdateBtn');
  const st = $('#updateStatus');
  if (!btn || !st) return;
  data = data || {};
  btn.disabled = false;
  if (state === 'not-configured') {
    /* Repo belum diatur (mis. build lama berisi placeholder): jangan
     * penuhi toolbar dengan pesan ini. Pesan jujurnya tetap sampai
     * kalau user menekan Cek Pembaruan (lewat state 'error'). */
    st.textContent = '';
    btn.textContent = 'Cek Pembaruan'; updateAction = 'check';
  } else if (state === 'unavailable') {
    st.textContent = '';
    if (updateCheckByUser) toast(data.message || 'Auto-update tidak tersedia di build ini.');
    btn.textContent = 'Cek Pembaruan'; updateAction = 'check';
  } else if (state === 'checking') {
    st.textContent = 'Mengecek pembaruan…';
    btn.textContent = 'Mengecek…'; btn.disabled = true; updateAction = 'check';
  } else if (state === 'available') {
    st.textContent = 'Update tersedia v' + (data.version || '') + ' — klik Update untuk mengunduh.';
    btn.textContent = 'Update'; updateAction = 'download';
  } else if (state === 'downloading') {
    st.textContent = 'Mengunduh update… ' + (data.percent || 0) + '%';
    btn.textContent = 'Mengunduh…'; btn.disabled = true; updateAction = 'download';
  } else if (state === 'downloaded') {
    st.textContent = 'Update v' + (data.version || '') + ' sudah diunduh, siap di-install.';
    btn.textContent = 'Restart & Install'; updateAction = 'install';
  } else if (state === 'up-to-date') {
    st.textContent = '';
    if (updateCheckByUser) toast('AkunHub sudah versi terbaru (v' + (data.version || appVersion) + ').');
    btn.textContent = 'Cek Pembaruan'; updateAction = 'check';
  } else if (state === 'error') {
    st.textContent = '';
    if (updateCheckByUser) toast(data.message || 'Gagal cek update.');
    btn.textContent = 'Cek Pembaruan'; updateAction = 'check';
  }
  if (state !== 'checking') updateCheckByUser = false;
}
$('#checkUpdateBtn').addEventListener('click', async () => {
  updateCheckByUser = true;
  if (updateAction === 'download') {
    setUpdateUI('downloading', { percent: 0 });
    const r = await window.istana.downloadUpdate();
    if (r && !r.ok) setUpdateUI('error', { message: r.error || 'Gagal mengunduh update.' });
  } else if (updateAction === 'install') {
    const r = await window.istana.installUpdate();
    if (r && !r.ok) setUpdateUI('error', { message: r.error || 'Belum ada update yang sudah diunduh.' });
  } else {
    setUpdateUI('checking');
    const r = await window.istana.checkUpdate();
    if (r && !r.ok) setUpdateUI('error', { message: r.error || 'Gagal cek update.' });
  }
});
if (window.istana && window.istana.onUpdateStatus) {
  window.istana.onUpdateStatus((data) => { if (data) setUpdateUI(data.state, data); });
}
$('#zoomLabel').addEventListener('click', () => setZoom(100));
/* Shortcut keyboard: Ctrl + zoom in, Ctrl - zoom out, Ctrl 0 reset. */
document.addEventListener('keydown', (e) => {
  if (!e.ctrlKey && !e.metaKey) return;
  if (e.key === '+' || e.key === '=') { e.preventDefault(); setZoom(zoomLevel + ZOOM_STEP); }
  else if (e.key === '-' || e.key === '_') { e.preventDefault(); setZoom(zoomLevel - ZOOM_STEP); }
  else if (e.key === '0') { e.preventDefault(); setZoom(100); }
  /* v1.1.18: Ctrl+W menutup tab aktif (cara ketiga nutup tab Muse). */
  else if ((e.ctrlKey || e.metaKey) && (e.key === 'w' || e.key === 'W')) { e.preventDefault(); if (activeTabId) closeTab(activeTabId); }
});
/* v1.1.8: tombol ← → ⟳ dihapus — tidak perlu dipasang. */
/* (Tombol ← Daftar di address bar dihapus di v1.1.2 — fungsinya sama
 * persis dengan tombol + Tab baru di tab strip, jadi membingungkan.
 * Daftar akun tetap bisa dibuka lewat + Tab baru, lalu tombol
 * "← Kembali ke Daftar Akun" di halaman New Tab.) */
/* Minimize TAB (bukan minimize jendela): sembunyikan tab aktif ke
 * tab strip / New Tab, tugasnya tetap jalan di latar belakang.
 * Beda dengan tombol "—" jendela di kelompok — □ × (winMinimize)
 * yang minimize JENDELA aplikasi ke taskbar. */
async function minimizeActiveTab() {
  const t = activeTab();
  if (!t || t.isNewTab) return;
  const nt = tabs.find((x) => x.isNewTab);
  if (nt) await switchTab(nt.tabId);
  else await newTab();
}

function updateMaximizeIcon(maximized) {
  const b = $('#winMaximize');
  if (!b) return;
  b.textContent = maximized ? '❐' : '□';
  /* Ikon restore (dua kotak bertumpuk ❐) jelas berbeda dari □, dan
   * tooltip-nya menyebut fungsinya: penuh sampai tepi / kembali semula. */
  b.title = maximized ? 'Pulihkan ukuran jendela (kembali seperti semula)' : 'Maksimalkan (jendela penuh sampai tepi layar)';
}

/* (Tombol × Tutup tab di address bar dihapus di v1.1.4 — fungsinya sama
 * persis dengan × di kelompok — □ × dan × di tiap tab, jadi cukup itu
 * saja yang menutup tab aktif.) */
/* v1.1.8: tombol — minimize tab dihapus — fungsinya diganti klik tab lain / tombol +. */
$('#winMinimize').addEventListener('click', () => window.istana.minimizeWindow());
/* Klik ganda pada tab strip (seperti klik ganda bar judul) =
 * maximize / restore jendela. Klik pada tombol diabaikan supaya
 * tidak bentrok dengan tombol + / × di strip itu. */
$('#tabStrip').addEventListener('dblclick', async (e) => {
  if (e.target.closest('button')) return;
  const r = await window.istana.toggleMaximize();
  if (r) updateMaximizeIcon(!!r.maximized);
});
$('#winMaximize').addEventListener('click', async () => {
  const r = await window.istana.toggleMaximize();
  if (r) updateMaximizeIcon(!!r.maximized);
});
$('#winClose').addEventListener('click', async () => {
  /* v1.1.22: × di pojok kanan atas menutup JENDELA (seperti Chrome),
   * bukan tab. Tab ditutup lewat × di tab itu sendiri, Ctrl+W,
   * klik tengah pada tab, atau menu ••• akun. */
  await window.istana.closeWindow();
});
if (window.istana && window.istana.onMaximizeChanged) {
  window.istana.onMaximizeChanged((data) => {
    if (data) { updateMaximizeIcon(!!data.maximized); document.body.classList.toggle('maximized', !!data.maximized); }
  });
}
/* v1.1.8: tombol ⏻ logout di address bar dihapus — logout lewat menu ••• tiap akun. */
/* v1.1.8: tombol ↗ buka di tab baru di address bar dihapus — lewat menu ••• tiap akun. */

window.addEventListener('resize', () => { if (activeTabId) measureViewerTop(); });

/* ---------------- Tambah Layanan (v1.1.17) ---------------- */
/* Ketik nama layanan (mis. CapCut) → URL ditebak dari daftar yang
 * dikenal, logo dicari otomatis dari Simple Icons dan langsung
 * di-preview. Berlaku untuk SEMUA layanan yang ditambah, bukan
 * cuma CapCut. Kalau nama tidak dikenal: URL wajib diisi sendiri,
 * logo akan tampil huruf awal kalau CDN tidak punya logonya. */
const KNOWN_URLS = {
  'capcut': 'https://www.capcut.com', 'canva': 'https://www.canva.com',
  'notion': 'https://www.notion.so', 'figma': 'https://www.figma.com',
  'discord': 'https://discord.com', 'telegram': 'https://web.telegram.org',
  'whatsapp': 'https://web.whatsapp.com', 'spotify': 'https://open.spotify.com',
  'netflix': 'https://www.netflix.com', 'zoom': 'https://zoom.us',
  'slack': 'https://slack.com', 'trello': 'https://trello.com',
  'dropbox': 'https://www.dropbox.com', 'google drive': 'https://drive.google.com',
  'drive': 'https://drive.google.com', 'pinterest': 'https://www.pinterest.com',
  'linkedin': 'https://www.linkedin.com', 'github': 'https://github.com',
  'gitlab': 'https://gitlab.com', 'reddit': 'https://www.reddit.com',
  'twitch': 'https://www.twitch.tv', 'vimeo': 'https://vimeo.com',
  'soundcloud': 'https://soundcloud.com', 'evernote': 'https://evernote.com',
  'asana': 'https://asana.com', 'airtable': 'https://airtable.com',
  'midjourney': 'https://www.midjourney.com', 'runway': 'https://runwayml.com',
  'kling': 'https://kling.ai', 'x': 'https://x.com', 'twitter': 'https://x.com',
  /* v1.1.26: 38 preset dari video MAAM — mengetik nama ini manual pun
   * langsung terisi URL resminya. "Gemini" sengaja TIDAK ada di sini:
   * preset-nya bernama "Google AI Studio" (aistudio.google.com) karena
   * Gemini sudah ada di layanan bawaan. */
  'claude code': 'https://claude.com/product/claude-code',
  'antigravity': 'https://antigravity.google/',
  'openai codex': 'https://openai.com/codex/',
  'github copilot': 'https://github.com/features/copilot',
  'cursor ide': 'https://cursor.com/', 'kilo code': 'https://kilocode.ai/',
  'cline': 'https://cline.bot/', 'iflow ai': 'https://www.iflow.cn/',
  'qwen code': 'https://qwen.ai/',
  'gemini cli': 'https://github.com/google-gemini/gemini-cli',
  'kiro ai': 'https://kiro.dev/', 'openrouter': 'https://openrouter.ai/',
  'glm coding': 'https://www.bigmodel.cn/',
  'glm (china)': 'https://open.bigmodel.cn/',
  'kimi': 'https://www.kimi.com/', 'minimax coding': 'https://www.minimax.io/',
  'deepseek': 'https://platform.deepseek.com/',
  'alibaba intl': 'https://modelstudio.console.alibabacloud.com/',
  'anthropic': 'https://console.anthropic.com/',
  'openai': 'https://platform.openai.com/',
  'google ai studio': 'https://aistudio.google.com/',
  'groq': 'https://console.groq.com/', 'xai (grok)': 'https://console.x.ai/',
  'mistral': 'https://console.mistral.ai/',
  'perplexity': 'https://www.perplexity.ai/',
  'together ai': 'https://api.together.ai/',
  'fireworks ai': 'https://fireworks.ai/',
  'cerebras': 'https://cloud.cerebras.ai/',
  'cohere': 'https://dashboard.cohere.com/',
  'nvidia nim': 'https://build.nvidia.com/', 'nebius ai': 'https://nebius.com/',
  'siliconflow': 'https://www.siliconflow.cn/',
  'hyperbolic': 'https://hyperbolic.xyz/',
  'deepgram': 'https://console.deepgram.com/',
  'assemblyai': 'https://www.assemblyai.com/',
  'nanobanana': 'https://aistudio.google.com/',
  'chutes ai': 'https://chutes.ai/',
  'alibaba chat': 'https://www.alibabacloud.com/',
};
function svcPreviewUrl() {
  const logoUrl = $('#fSvcLogoUrl').value.trim();
  if (/^https:\/\//i.test(logoUrl)) return logoUrl;
  const name = $('#fSvcName').value.trim();
  if (!name) return '';
  return window.customLogoUrl({ name, slug: window.simpleIconSlug(name) });
}
function updateSvcPreview() {
  const prev = $('#svcLogoPreview');
  const note = $('#svcLogoNote');
  const name = $('#fSvcName').value.trim();
  if (!name) { prev.innerHTML = '<span class="letter-tile">?</span>'; note.textContent = 'Ketik nama layanan untuk melihat preview logonya.'; return; }
  const url = svcPreviewUrl();
  prev.innerHTML = '<img class="custom-logo" data-service-name="' + esc(name) + '" src="' + esc(url) + '" alt="" />';
  const img = prev.querySelector('img');
  img.addEventListener('load', () => { note.textContent = 'Logo ditemukan otomatis untuk "' + name + '".'; });
  img.addEventListener('error', () => {
    prev.innerHTML = window.letterTile(name);
    note.textContent = 'Logo "' + name + '" tidak ditemukan otomatis — akan tampil huruf awal, atau isi URL logo sendiri di bawah.';
  });
  if (img.complete && img.naturalWidth === 0) img.dispatchEvent(new Event('error'));
  if (img.complete && img.naturalWidth > 0) note.textContent = 'Logo ditemukan otomatis untuk "' + name + '".';
}
function openServiceModal() {
  $('#fSvcName').value = '';
  $('#fSvcTab').value = 'akun';
  $('#fSvcUrl').value = '';
  $('#fSvcLogoUrl').value = '';
  updateSvcPreview();
  renderPresetList();
  $('#serviceModalScrim').classList.add('show');
  setTimeout(() => $('#fSvcName').focus(), 60);
}
function closeServiceModal() { $('#serviceModalScrim').classList.remove('show'); }
$('#fSvcName').addEventListener('input', function onSvcName() {
  const name = this.value.trim();
  const urlInput = $('#fSvcUrl');
  /* URL ditebak dari nama — hanya kalau kolom URL masih kosong,
   * supaya URL yang sudah diketik user tidak tertimpa. */
  if (!urlInput.value.trim() && name) {
    const guess = KNOWN_URLS[name.toLowerCase()];
    if (guess) urlInput.value = guess;
  }
  updateSvcPreview();
});
$('#fSvcLogoUrl').addEventListener('input', updateSvcPreview);
$('#serviceModalCancel').addEventListener('click', closeServiceModal);
$('#serviceModalScrim').addEventListener('click', (e) => { if (e.target === e.currentTarget) closeServiceModal(); });
$('#serviceModalOk').addEventListener('click', async () => {
  const name = $('#fSvcName').value.trim();
  if (!name) { toast('Isi nama layanan dulu (cth. CapCut).'); return; }
  const url = $('#fSvcUrl').value.trim();
  if (!/^https:\/\//i.test(url)) { toast('Isi URL layanan diawali https:// (cth. https://www.capcut.com).'); return; }
  const logoUrl = $('#fSvcLogoUrl').value.trim();
  if (logoUrl && !/^https:\/\//i.test(logoUrl)) { toast('URL logo harus diawali https:// (atau kosongkan).'); return; }
  /* v1.1.26: nama layanan tidak boleh duplikat (bandingkan tanpa huruf
   * besar/kecil) — menekan preset yang sudah ada lalu Simpan tidak
   * membuat layanan kedua dengan nama sama. */
  if (SERVICES.some((s) => s.name.toLowerCase() === name.toLowerCase())) { toast('Layanan "' + name + '" sudah ada — tidak ditambahkan lagi.'); return; }
  const tab = $('#fSvcTab').value || 'akun';
  const slug = window.simpleIconSlug(name);
  let base = 'custom-' + (slug || name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, ''));
  let id = base, n = 2;
  while (SERVICES.some((s) => s.id === id)) { id = base + '-' + n; n += 1; }
  customServices.push({ id, name, url, tab, slug, logoUrl, custom: true });
  mergeServices();
  await persist();
  closeServiceModal();
  render();
  toast('Layanan "' + name + '" ditambahkan — logonya mengikuti nama yang kamu isi.');
});
/* ---------------- Preset Tambah Layanan (v1.1.26) ---------------- */
/* 38 provider dari video MAAM (renderer/presets.js = satu sumber data).
 * Ketuk preset → form terisi otomatis (nama, kategori AI, URL, preview
 * logo). "Tambah Semua" menambahkan yang belum ada saja — yang sudah
 * ada di-skip, jadi menekannya dua kali tidak membuat duplikat.
 * Layanan baru mulai dari 0 akun, tanpa status apa pun. */
function presetAlreadyAdded(p) {
  return SERVICES.some((s) => s.name.toLowerCase() === p.name.toLowerCase())
    || SERVICES.some((s) => s.id === window.presetServiceId(p.name));
}
function renderPresetList() {
  const box = $('#presetList');
  if (!box || !window.PRESET_PROVIDERS) return;
  let out = '';
  for (const section of window.PRESET_SECTIONS) {
    const items = window.PRESET_PROVIDERS.filter((p) => p.section === section);
    if (!items.length) continue;
    out += '<div class="preset-group"><div class="preset-group-title">' + esc(section) + ' <span>(' + items.length + ')</span></div><div class="preset-items">';
    for (const p of items) {
      const added = presetAlreadyAdded(p);
      const logo = window.logoForService({ name: p.name, slug: p.slug, custom: true });
      out += '<button type="button" class="preset-item' + (added ? ' preset-added' : '') + '" data-preset-name="' + esc(p.name) + '" title="' + esc(p.name + ' — ' + p.url) + '">'
        + '<span class="logo-tile sm preset-logo">' + logo + '</span>'
        + '<span class="preset-name">' + esc(p.name) + '</span>'
        + (added ? '<span class="preset-check" title="Sudah ada di daftar layanan">✓</span>' : '')
        + '</button>';
    }
    out += '</div></div>';
  }
  box.innerHTML = out;
  bindCustomLogoFallbacks();
  const missing = window.PRESET_PROVIDERS.filter((p) => !presetAlreadyAdded(p)).length;
  const allBtn = $('#presetAddAllBtn');
  if (allBtn) {
    allBtn.textContent = missing > 0 ? '+ Tambah Semua (' + missing + ' belum ada)' : '✓ Semua preset sudah ada';
    allBtn.disabled = missing === 0;
  }
}
function fillPresetForm(p) {
  $('#fSvcName').value = p.name;
  $('#fSvcTab').value = 'ai';
  $('#fSvcUrl').value = p.url;
  $('#fSvcLogoUrl').value = '';
  updateSvcPreview();
}
$('#presetList').addEventListener('click', (e) => {
  const btn = e.target.closest('[data-preset-name]');
  if (!btn) return;
  const p = window.PRESET_PROVIDERS.find((x) => x.name === btn.dataset.presetName);
  if (p) fillPresetForm(p);
});
async function addAllPresets() {
  let added = 0, skipped = 0;
  for (const p of window.PRESET_PROVIDERS) {
    if (presetAlreadyAdded(p)) { skipped += 1; continue; }
    customServices.push({ id: window.presetServiceId(p.name), name: p.name, url: p.url, tab: 'ai', slug: p.slug, logoUrl: '', custom: true });
    added += 1;
  }
  if (!added) { toast('Semua preset sudah ada — tidak ada yang ditambahkan.'); return; }
  mergeServices();
  await persist();
  render();
  renderPresetList();
  toast(added + ' layanan ditambahkan dari preset' + (skipped ? ' (' + skipped + ' sudah ada, dilewati)' : '') + ' — masing-masing mulai dari 0 akun.');
}
$('#presetAddAllBtn').addEventListener('click', addAllPresets);
async function deleteCustomService(svcId) {
  const svc = customServices.find((s) => s.id === svcId);
  if (!svc) return;
  if (accounts.some((a) => a.serviceId === svcId)) {
    toast('Hapus dulu semua akun "' + svc.name + '" sebelum menghapus layanannya.');
    return;
  }
  const c = await window.istana.confirm('Hapus layanan "' + svc.name + '" dari daftar?');
  if (!c || !c.confirmed) return;
  customServices = customServices.filter((s) => s.id !== svcId);
  mergeServices();
  await persist();
  render();
  toast('Layanan "' + svc.name + '" dihapus.');
}
$('#addServiceBtn').addEventListener('click', openServiceModal);

/* ---------------- Modal tambah / edit / hapus ---------------- */
/* Proxy per akun (v1.1): hanya enabled/type/host/port yang disimpan.
 * TIDAK ADA password proxy di form ini — proxy ber-auth belum didukung. */
/* Koneksi akun di modal (v1.1.22): 4 mode — langsung / proxy gratis /
 * proxy sendiri / VPN sistem. pendingFreeProxy = hasil "Cari proxy
 * gratis" di modal ini, baru disimpan saat Simpan ditekan. */
let pendingFreeProxy = null;
function connModeFromForm() {
  const sel = document.querySelector('input[name="fConnMode"]:checked');
  return sel ? sel.value : 'direct';
}
function fillConnForm(acc) {
  const mode = connModeOf(acc);
  document.querySelectorAll('input[name="fConnMode"]').forEach((r) => { r.checked = r.value === mode; });
  pendingFreeProxy = acc && acc.freeProxy ? acc.freeProxy : null;
  /* v1.1.23: negara proxy gratis bisa dipilih (daftar negara yang sama
   * dengan proxy sendiri). "Semua negara" = biarkan yang ketemu saja. */
  const sel = $('#fFreeCountry');
  if (sel) {
    const cur = (acc && acc.freeCountry) || '';
    sel.innerHTML = '';
    const all = document.createElement('option');
    all.value = ''; all.textContent = '— Semua negara (yang ketemu saja) —';
    sel.appendChild(all);
    (window.COUNTRIES || []).forEach((c) => {
      const o = document.createElement('option');
      o.value = c.code; o.textContent = c.name + ' (' + c.code + ')';
      sel.appendChild(o);
    });
    sel.value = cur;
  }
  updateFreeStatus();
}
function updateFreeStatus() {
  const el = $('#fFreeStatus');
  if (!el) return;
  if (pendingFreeProxy && pendingFreeProxy.host) {
    const place = pendingFreeProxy.countryName ? pendingFreeProxy.countryName + (pendingFreeProxy.region ? ' — ' + pendingFreeProxy.region : '') : 'Negara tidak diketahui';
    el.textContent = 'Proxy gratis siap: ' + pendingFreeProxy.host + ':' + pendingFreeProxy.port + ' → ' + place + (pendingFreeProxy.exitIp ? ' (IP keluar ' + pendingFreeProxy.exitIp + ')' : '');
  } else {
    el.textContent = 'Belum ada proxy gratis — tekan "Cari proxy gratis".';
  }
}
async function findFreeProxyForModal() {
  if (!modalCtx || !modalCtx.account) { toast('Buka dulu Edit akun untuk akun ini.'); return; }
  const btn = $('#fFreeFindBtn');
  if (btn) btn.disabled = true;
  const countrySel = $('#fFreeCountry');
  const country = countrySel ? countrySel.value : '';
  const countryName = country ? ((window.COUNTRIES || []).find((c) => c.code === country) || {}).name || country : 'semua negara';
  toast('Mencari proxy gratis ' + (country ? 'di ' + countryName : '') + ' yang masih hidup…');
  try {
    const found = await window.istana.findFreeProxy({ serviceId: modalCtx.account.serviceId, accountId: modalCtx.account.id, country });
    pendingFreeProxy = found;
    document.querySelectorAll('input[name="fConnMode"]').forEach((r) => { r.checked = r.value === 'free'; });
    updateFreeStatus();
    toast('Proxy gratis ketemu: ' + (found.countryName || 'negara tidak diketahui') + ' — tekan Simpan untuk memakai.');
  } catch (err) {
    toast('Proxy gratis gagal: ' + (err && err.message ? err.message : 'tidak ada yang merespons'));
  } finally {
    if (btn) btn.disabled = false;
  }
}
function proxyFromForm() {
  const enabled = $('#fProxyEnabled').checked;
  const type = $('#fProxyType').value || 'http';
  const host = $('#fProxyHost').value.trim();
  const portRaw = $('#fProxyPort').value.trim();
  const country = $('#fProxyCountry').value || '';
  const countryObj = countryByCode(country);
  const countryName = countryObj ? countryObj.name : '';
  const regionSel = $('#fProxyRegion').value || '';
  const region = regionSel === '__custom__' ? $('#fProxyRegionCustom').value.trim() : regionSel;
  if (!enabled) return { enabled: false, type, host: '', port: '', country: '', countryName: '', region: '' };
  const port = Number(portRaw);
  if (!host || /[\s/:]/.test(host)) { toast('Isi host proxy yang benar (tanpa http://).'); return null; }
  if (!Number.isInteger(port) || port < 1 || port > 65535) { toast('Isi port proxy 1-65535.'); return null; }
  return { enabled: true, type, host, port, country, countryName, region };
}
function fillProxyForm(proxy) {
  const p = proxy || {};
  $('#fProxyEnabled').checked = !!p.enabled;
  $('#fProxyType').value = p.type || 'http';
  $('#fProxyHost').value = p.host || '';
  $('#fProxyPort').value = p.port ? String(p.port) : '';
  $('#fProxyCountrySearch').value = '';
  fillCountryOptions('');
  $('#fProxyCountry').value = p.country || '';
  const c = countryByCode(p.country || '');
  const regions = c ? c.regions || [] : [];
  if (p.region && regions.includes(p.region)) {
    fillRegionOptions(p.country || '', p.region);
  } else if (p.region) {
    fillRegionOptions(p.country || '');
    $('#fProxyRegion').value = '__custom__';
    $('#fProxyRegionCustom').value = p.region;
    updateRegionCustomVisibility();
  } else {
    fillRegionOptions(p.country || '');
  }
}
/* Negara -> Wilayah bertingkat (v1.1). Ganti negara = reset wilayah. */
function countryByCode(code) {
  return (window.COUNTRIES || []).find((c) => c.code === code) || null;
}
function fillCountryOptions(filter) {
  const sel = $('#fProxyCountry');
  const cur = sel.value;
  const q = (filter || '').trim().toLowerCase();
  sel.innerHTML = '';
  const list = (window.COUNTRIES || []).filter((c) => !q || c.name.toLowerCase().includes(q) || c.code.toLowerCase().includes(q));
  const ph = document.createElement('option');
  ph.value = ''; ph.textContent = '— Tanpa negara (proxy umum) —';
  sel.appendChild(ph);
  list.forEach((c) => {
    const o = document.createElement('option');
    o.value = c.code; o.textContent = c.name + ' (' + c.code + ')';
    sel.appendChild(o);
  });
  if (cur && [...sel.options].some((o) => o.value === cur)) sel.value = cur;
}
function fillRegionOptions(countryCode, keepValue) {
  const sel = $('#fProxyRegion');
  const c = countryByCode(countryCode);
  const regions = c ? c.regions || [] : [];
  sel.innerHTML = '';
  const ph = document.createElement('option');
  ph.value = ''; ph.textContent = '— Pilih wilayah —';
  sel.appendChild(ph);
  regions.forEach((r) => {
    const o = document.createElement('option');
    o.value = r; o.textContent = r;
    sel.appendChild(o);
  });
  const custom = document.createElement('option');
  custom.value = '__custom__'; custom.textContent = 'Wilayah lain / isi sendiri…';
  sel.appendChild(custom);
  if (keepValue && [...sel.options].some((o) => o.value === keepValue)) sel.value = keepValue;
  updateRegionCustomVisibility();
}
function updateRegionCustomVisibility() {
  const custom = $('#fProxyRegionCustom');
  if (custom) custom.style.display = $('#fProxyRegion').value === '__custom__' ? 'block' : 'none';
}
$('#fProxyCountrySearch').addEventListener('input', function onCountrySearch() { fillCountryOptions(this.value); });
$('#fProxyCountry').addEventListener('change', function onCountryChange() {
  // Ganti negara: wilayah di-reset dan diisi ulang dengan wilayah
  // negara baru — wilayah lama tidak boleh tertinggal.
  fillRegionOptions(this.value);
});
$('#fProxyRegion').addEventListener('change', updateRegionCustomVisibility);
let modalCtx = null;
function openModal(ctx) {
  modalCtx = ctx;
  const title = $('#modalTitle'), desc = $('#modalDesc'), ok = $('#modalOk'), fields = $('#modalFields');
  if (ctx.mode === 'delete') {
    title.textContent = 'Hapus Akun';
    desc.textContent = 'Hapus "' + ctx.account.name + '" dari ' + ctx.service.name + '? Sesi login akun ini juga ikut terhapus. Tindakan ini tidak bisa dibatalkan.';
    fields.style.display = 'none';
    ok.textContent = 'Hapus'; ok.className = 'btn-danger';
  } else {
    fields.style.display = 'block';
    ok.textContent = 'Simpan'; ok.className = 'btn-ok';
    if (ctx.mode === 'add') {
      title.textContent = 'Tambah Akun ' + ctx.service.name;
      desc.textContent = 'Maksimal ' + MAX + ' akun per layanan.';
      $('#fName').value = nextName(ctx.service);
      $('#fEmail').value = ''; $('#fUrl').value = ''; $('#fNote').value = '';
      fillProxyForm(null);
      fillConnForm(null);
    } else {
      title.textContent = 'Edit Akun';
      desc.textContent = ctx.service.name;
      $('#fName').value = ctx.account.name;
      $('#fEmail').value = ctx.account.email || '';
      $('#fUrl').value = ctx.account.url || '';
      $('#fNote').value = ctx.account.note || '';
      fillProxyForm(ctx.account.proxy);
      fillConnForm(ctx.account);
    }
  }
  $('#modalScrim').classList.add('show');
  if (ctx.mode !== 'delete') setTimeout(() => { $('#fName').focus(); $('#fName').select(); }, 60);
}
function closeModal() { $('#modalScrim').classList.remove('show'); modalCtx = null; }
$('#modalCancel').addEventListener('click', closeModal);
$('#fFreeFindBtn').addEventListener('click', findFreeProxyForModal);
$('#fVpnProtonBtn').addEventListener('click', () => window.istana.openExternal('https://protonvpn.com/free-vpn'));
$('#fVpnWindBtn').addEventListener('click', () => window.istana.openExternal('https://windscribe.com/'));
$('#modalScrim').addEventListener('click', (e) => { if (e.target === e.currentTarget) closeModal(); });
$('#modalOk').addEventListener('click', async () => {
  if (!modalCtx) return;
  const svc = modalCtx.service;
  if (modalCtx.mode === 'delete') {
    const deletedId = modalCtx.account.id;
    accounts = accounts.filter((a) => a.id !== deletedId);
    await persist();
    // Kalau akun yang dihapus sedang terbuka di tab, tutup tab itu.
    const openTab = tabs.find((t) => !t.isNewTab && t.accountId === deletedId);
    if (openTab) await closeTab(openTab.tabId);
    toast('Akun dihapus dari ' + svc.name);
  } else if (modalCtx.mode === 'add') {
    const list = accounts.filter((a) => a.serviceId === svc.id);
    if (list.length >= MAX) { toast(svc.name + ' sudah penuh (' + MAX + ' akun)'); closeModal(); return; }
    const urlVal = $('#fUrl').value.trim();
    if (urlVal && !/^https:\/\//i.test(urlVal)) { toast('URL harus diawali https://'); return; }
    const proxy = proxyFromForm();
    if (!proxy) return;
    const connMode = connModeFromForm();
    accounts.push({
      id: nextId(svc.id), serviceId: svc.id,
      name: $('#fName').value.trim() || nextName(svc),
      email: $('#fEmail').value.trim(), note: $('#fNote').value.trim(),
      url: urlVal, fav: false, lastOpened: '', createdAt: new Date().toISOString(),
      proxy, connMode, freeProxy: connMode === 'free' ? pendingFreeProxy : null,
      freeCountry: ($('#fFreeCountry') ? $('#fFreeCountry').value : '') || '',
    });
    await persist();
    toast('Akun ditambahkan ke ' + svc.name);
  } else {
    const urlVal = $('#fUrl').value.trim();
    if (urlVal && !/^https:\/\//i.test(urlVal)) { toast('URL harus diawali https://'); return; }
    // EDIT NAMA (v1.1): hanya nama/email/url/catatan yang diubah.
    // id akun TIDAK PERNAH diubah di sini — id menentukan partition
    // (persist:<serviceId>-<accountId>), jadi mengubah id akan
    // menghilangkan / menukar sesi login akun itu. Jangan sentuh .id.
    const oldName = modalCtx.account.name;
    const newName = $('#fName').value.trim() || oldName;
    const proxy = proxyFromForm();
    if (!proxy) return;
    modalCtx.account.name = newName;
    modalCtx.account.email = $('#fEmail').value.trim();
    modalCtx.account.url = urlVal;
    modalCtx.account.note = $('#fNote').value.trim();
    modalCtx.account.proxy = proxy;
    modalCtx.account.connMode = connModeFromForm();
    if (modalCtx.account.connMode === 'free') modalCtx.account.freeProxy = pendingFreeProxy;
    modalCtx.account.freeCountry = ($('#fFreeCountry') ? $('#fFreeCountry').value : '') || '';
    await persist();
    // Nama baru langsung menjalar ke tab viewer yang sedang terbuka
    // (tanpa membuat tab baru) dan ke daftar New Tab.
    const openTab = tabs.find((t) => !t.isNewTab && t.accountId === modalCtx.account.id);
    if (openTab) {
      openTab.name = newName;
      if (!openTab.title || openTab.title === oldName) openTab.title = newName;
      renderTabStrip();
      // Koneksi baru langsung dipakai: terapkan ke partition tab itu
      // saja, lalu tab dimuat ulang oleh main process.
      await window.istana.setProxy({ tabId: openTab.tabId, proxy: effectiveProxyOf(modalCtx.account) });
    }
    if (activeTab() && activeTab().isNewTab) renderNewTabList();
    toast('Akun diperbarui');
  }
  closeModal(); render();
});

/* ---------------- Menu konteks ---------------- */
let menuCtx = null;
const menuEl = $('#menu');
function hideMenu() { menuEl.classList.remove('show'); menuCtx = null; }
function showMenu(x, y, acc) {
  menuCtx = acc;
  menuEl.querySelector('[data-act="fav"]').textContent = acc.fav ? 'Hapus dari favorit' : 'Tandai favorit';
  menuEl.querySelector('[data-act="proxy"]').textContent = (acc.proxy && acc.proxy.enabled) ? 'Matikan proxy' : 'Nyalakan proxy';
  menuEl.querySelector('[data-act="freeproxy"]').textContent = connModeOf(acc) === 'free' ? 'Proxy Gratis: ON — matikan' : 'Proxy Gratis: OFF — nyalakan';
  menuEl.querySelector('[data-act="vpn"]').textContent = connModeOf(acc) === 'vpn' ? 'VPN Sistem: ON — matikan' : 'VPN Sistem: OFF — nyalakan';
  menuEl.classList.add('show');
  /* v1.1.25: menu ••• TIDAK BISA digulir & mentok (dilaporkan user).
   * Penyebab: posisi menu dihitung dengan asumsi tinggi tetap 260px,
   * padahal menu kini berisi 10 tombol (~450px) — bawahnya lewat
   * layar dan opsi VPN/Logout/Hapus tidak terjangkau. Perbaikan:
   * ukur tinggi & lebar ASLI menu setelah ditampilkan, lalu jepit
   * supaya seluruh menu muat di layar; kalau tetap tidak muat,
   * CSS max-height + overflow-y:auto membuatnya bisa digulir. */
  const menuH = menuEl.offsetHeight || 260;
  const menuW = menuEl.offsetWidth || 240;
  menuEl.style.left = Math.max(8, Math.min(x, window.innerWidth - menuW - 8)) + 'px';
  menuEl.style.top = Math.max(8, Math.min(y, window.innerHeight - menuH - 8)) + 'px';
}
menuEl.addEventListener('click', async (e) => {
  const b = e.target.closest('button');
  if (!b || !menuCtx) return;
  const acc = menuCtx; const svc = svcById(acc.serviceId); const act = b.dataset.act;
  hideMenu();
  if (act === 'open') openAccount(acc);
  else if (act === 'newtab') openAccountInNewTab(acc);
  else if (act === 'closetab') {
    /* v1.1.18: cara nutup tab Muse yang jelas — dari menu ••• akun.
     * Kalau akun ini sedang dibuka, tutup tabnya; kalau tidak dibuka,
     * beri tahu (tidak ada yang perlu ditutup). */
    const openTab = tabs.find((t) => !t.isNewTab && t.accountId === acc.id);
    if (openTab) await closeTab(openTab.tabId);
    else toast('Akun ini sedang tidak dibuka di tab mana pun.');
  }
  else if (act === 'edit') openModal({ mode: 'edit', service: svc, account: acc });
  else if (act === 'fav') { acc.fav = !acc.fav; await persist(); render(); }
  else if (act === 'freeproxy') {
    /* v1.1.22: Proxy Gratis ON/OFF sekali klik. ON = cari proxy
     * publik yang masih hidup, uji, lalu pakai untuk akun ini saja.
     * OFF = kembali langsung (tanpa proxy). */
    if (connModeOf(acc) === 'free') {
      acc.connMode = 'direct'; acc.freeProxy = null;
      await persist(); render(); renderTabStrip();
      const openTab = tabs.find((t) => !t.isNewTab && t.accountId === acc.id);
      if (openTab) await window.istana.setProxy({ tabId: openTab.tabId, proxy: null });
      toast('Proxy gratis dimatikan untuk akun ini.');
    } else {
      toast('Mencari proxy gratis yang masih hidup…');
      try {
        const found = await window.istana.findFreeProxy({ serviceId: acc.serviceId, accountId: acc.id, country: acc.freeCountry || '' });
        acc.connMode = 'free'; acc.freeProxy = found;
        await persist(); render(); renderTabStrip();
        const openTab = tabs.find((t) => !t.isNewTab && t.accountId === acc.id);
        if (openTab) await window.istana.setProxy({ tabId: openTab.tabId, proxy: effectiveProxyOf(acc) });
        toast('Proxy gratis aktif → ' + (found.countryName || 'negara tidak diketahui') + (found.region ? ' — ' + found.region : '') + '.');
      } catch (err) {
        toast('Proxy gratis gagal: ' + (err && err.message ? err.message : 'tidak ada yang merespons'));
      }
    }
  }
  else if (act === 'vpn') {
    /* v1.1.22: VPN Sistem ON/OFF. ON = koneksi langsung (tanpa
     * proxy) supaya aplikasi VPN di Windows yang bekerja; AkunHub
     * tidak punya server VPN sendiri dan tidak berpura-pura aktif. */
    if (connModeOf(acc) === 'vpn') {
      acc.connMode = 'direct';
      toast('VPN Sistem dimatikan untuk akun ini (kembali langsung).');
    } else {
      acc.connMode = 'vpn';
      toast('VPN Sistem dipilih. Jalankan aplikasi VPN gratis di Windows (mis. Proton VPN / Windscribe) — akun ini ikut lewat VPN itu. Atur di Edit akun untuk membuka situsnya.');
    }
    await persist(); render(); renderTabStrip();
    const openTab = tabs.find((t) => !t.isNewTab && t.accountId === acc.id);
    if (openTab) await window.istana.setProxy({ tabId: openTab.tabId, proxy: null });
  }
  else if (act === 'proxy') {
    // Toggle cepat proxy akun ini (tanpa buka modal panjang).
    const p = acc.proxy || { enabled: false, type: 'http', host: '', port: '' };
    if (!p.enabled && !p.host) {
      toast('Atur dulu host & port proxy di Edit akun.');
      openModal({ mode: 'edit', service: svc, account: acc });
      return;
    }
    p.enabled = !p.enabled;
    acc.proxy = p;
    await persist();
    render();
    /* v1.1.10: tanpa renderTabStrip, lencana PROXY di tab & address bar
     * tidak langsung berubah saat proxy dinyalakan/dimatikan dari menu. */
    renderTabStrip();
    const openTab = tabs.find((t) => !t.isNewTab && t.accountId === acc.id);
    if (openTab) {
      await window.istana.setProxy({ tabId: openTab.tabId, proxy: p });
      toast(p.enabled ? 'Proxy dinyalakan untuk akun ini, tab dimuat ulang.' : 'Proxy dimatikan untuk akun ini, tab dimuat ulang.');
    } else {
      toast(p.enabled ? 'Proxy dinyalakan untuk akun ini.' : 'Proxy dimatikan untuk akun ini.');
    }
  }
  else if (act === 'logout') {
    const c = await window.istana.confirm('Logout sesi "' + acc.name + '"? Sesi login akun ini saja yang dihapus.');
    if (!c || !c.confirmed) return;
    // Logout lewat viewer hanya bisa untuk akun yang sedang dibuka.
    // Jika akun ini sedang dibuka, hapus sesinya; jika tidak, beri tahu cara.
    const openAcc = currentViewerAccount();
    const openTab = activeTab();
    if (openAcc && openAcc.id === acc.id && openTab) {
      await window.istana.logoutViewer({ tabId: openTab.tabId });
      toast('Sesi akun ini dihapus.');
    } else {
      toast('Buka dulu akun ini, lalu tekan "Logout akun ini" di bar atas viewer.');
    }
  } else if (act === 'delete') openModal({ mode: 'delete', service: svc, account: acc });
});
/* PERBAIKAN BUG v1.1: klik tombol ••• BUKAN di dalam #menu, jadi
 * document click handler di bawah ini sempat menutup menu di event
 * yang sama sebelum menu sempat dipakai. Karena itu klik pemicu
 * [data-menu] dikecualikan di sini, dan delegasi #groups memakai
 * stopPropagation() supaya event klik ••• tidak sampai ke document. */
document.addEventListener('click', (e) => {
  if (menuEl.contains(e.target)) return;
  if (e.target.closest('[data-menu]')) return;
  hideMenu();
});

/* ---------------- Delegasi dashboard ---------------- */
$('#groups').addEventListener('click', (e) => {
  const delSvc = e.target.closest('[data-del-service]');
  if (delSvc) { e.stopPropagation(); deleteCustomService(delSvc.dataset.delService); return; }
  const add = e.target.closest('[data-add]');
  if (add) { openModal({ mode: 'add', service: svcById(add.dataset.add) }); return; }
  const tog = e.target.closest('[data-toggle]');
  if (tog) { const id = tog.dataset.toggle; state.closed[id] = !state.closed[id]; render(); return; }
  const fav = e.target.closest('[data-fav]');
  if (fav) { const a = accounts.find((x) => x.id === fav.dataset.fav); if (a) { a.fav = !a.fav; persist(); render(); } return; }
  const op = e.target.closest('[data-open]');
  if (op) { const a = accounts.find((x) => x.id === op.dataset.open); if (a) openAccount(a); return; }
  const mn = e.target.closest('[data-menu]');
  if (mn) {
    // Jangan biarkan klik ini sampai ke document click handler,
    // kalau tidak menu langsung tertutup lagi di event yang sama.
    e.stopPropagation();
    const a = accounts.find((x) => x.id === mn.dataset.menu);
    if (a) { const r = mn.getBoundingClientRect(); showMenu(r.left, r.bottom + 6, a); }
  }
});

$('#tabs').addEventListener('click', (e) => {
  const t = e.target.closest('.tab');
  if (!t) return;
  state.tab = t.dataset.tab;
  document.querySelectorAll('.tab').forEach((el) => el.classList.toggle('active', el === t));
  render();
});
$('#search').addEventListener('input', function onSearch() { state.query = this.value; render(); });
$('#refresh').addEventListener('click', () => { render(); toast('Daftar dimuat ulang'); });

/* Drawer */
const drawer = $('#drawer'), scrim = $('#scrim');
function openDrawer() { drawer.classList.add('show'); scrim.classList.add('show'); }
function closeDrawerFn() { drawer.classList.remove('show'); scrim.classList.remove('show'); }
$('#hamburger').addEventListener('click', openDrawer);
$('#closeDrawer').addEventListener('click', closeDrawerFn);
scrim.addEventListener('click', closeDrawerFn);
$('#checkUpdate').addEventListener('click', async () => {
  const info = await window.istana.appInfo();
  toast('AkunHub versi ' + info.version + ' (Windows). Tidak ada server update — periksa manual bila ada rilis baru.');
});

document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') { hideMenu(); closeModal(); closeDrawerFn(); }
});

/* ---------------- Init ---------------- */
(async function init() {
  const info = await window.istana.appInfo();
  appVersion = info.version || '';
  $('#appVersion').textContent = 'Windows v' + info.version;
  const pathEl = $('#statPath');
  if (info.userDataPath) { pathEl.textContent = info.userDataPath; pathEl.title = info.userDataPath; }
  await loadAccounts();
  render();
})();
