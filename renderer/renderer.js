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
/* v1.5.20 (user: "x pindah ksini, nanti gak perlu saya suruh
 * pindahkan lagi, per kelompok langsung pindah ke tempatnya"):
 * layanan yang dikenal otomatis masuk kelompoknya sendiri —
 * media sosial sesama media sosial (X/Twitter ke Media Sosial),
 * AI agent sesama AI agent, AI sesama AI, lainnya ke Akun.
 * Berlaku layanan lama yang salah kelompok (dipindah saat data
 * dimuat, akun + sesi loginnya ikut utuh karena id layanan tidak
 * berubah) dan layanan yang baru ditambah dari jalan mana pun.
 * Layanan yang tidak dikenal TIDAK diubah — tetap kategori
 * pilihan user sendiri, jangan mengubah yang tidak disuruh. */
const SERVICE_GROUP_BY_NAME = {
  /* Media Sosial */
  'x': 'sosial', 'twitter': 'sosial', 'x twitter': 'sosial', 'twitter x': 'sosial',
  'youtube': 'sosial', 'instagram': 'sosial', 'threads': 'sosial', 'facebook': 'sosial',
  'tiktok': 'sosial', 'pinterest': 'sosial', 'linkedin': 'sosial', 'reddit': 'sosial',
  'twitch': 'sosial', 'snapchat': 'sosial', 'discord': 'sosial', 'telegram': 'sosial',
  'whatsapp': 'sosial', 'vimeo': 'sosial', 'soundcloud': 'sosial', 'tumblr': 'sosial',
  'mastodon': 'sosial', 'bluesky': 'sosial',
  /* AI Agent */
  'n8n': 'agent', 'claude code': 'agent', 'codex': 'agent', 'openai codex': 'agent',
  'gemini cli': 'agent', 'antigravity': 'agent', 'cursor': 'agent', 'cursor ide': 'agent',
  'cursor agent': 'agent', 'windsurf': 'agent', 'devin': 'agent', 'cline': 'agent',
  'aider': 'agent', 'openhands': 'agent', 'crewai': 'agent', 'autogen': 'agent',
  'langgraph': 'agent', 'browser use': 'agent', 'autogpt': 'agent',
  'open interpreter': 'agent', 'openclaw': 'agent', 'hermes': 'agent',
  'hermes agent': 'agent', 'manus': 'agent', 'cue by manus': 'agent',
  'replit agent': 'agent', 'kilo code': 'agent', 'kiro': 'agent', 'kiro ai': 'agent',
  'github copilot': 'agent', 'opencode': 'agent',
  'qwen code': 'agent', 'glm coding': 'agent', 'minimax coding': 'agent',
  /* AI */
  'muse': 'ai', 'muse ai': 'ai', 'flow': 'ai', 'suno': 'ai', 'elevenlabs': 'ai',
  'claude': 'ai', 'chatgpt': 'ai', 'gemini': 'ai', 'dola': 'ai', 'midjourney': 'ai',
  'runway': 'ai', 'kling': 'ai', 'perplexity': 'ai', 'deepseek': 'ai', 'kimi': 'ai',
  'grok': 'ai', 'xai': 'ai', 'xai grok': 'ai', 'copilot': 'ai',
  'microsoft copilot': 'ai', 'openrouter': 'ai', 'groq': 'ai', 'mistral': 'ai',
  'cohere': 'ai', 'together ai': 'ai', 'fireworks ai': 'ai', 'cerebras': 'ai',
  'google ai studio': 'ai', 'anthropic': 'ai', 'openai': 'ai', 'deepgram': 'ai',
  'assemblyai': 'ai', 'nanobanana': 'ai', 'chutes ai': 'ai', 'yi': 'ai',
  'ernie': 'ai', 'llama': 'ai', 'inflection pi': 'ai', 'amazon nova': 'ai',
  'ai21 jamba': 'ai', 'siliconflow': 'ai', 'hyperbolic': 'ai', 'nebius ai': 'ai',
  'nvidia nim': 'ai', 'iflow ai': 'ai', 'alibaba chat': 'ai',
  'glm china': 'ai', 'minimax china': 'ai', 'alibaba': 'ai', 'alibaba intl': 'ai',
  /* Lainnya / Akun */
  'gmail': 'akun', 'outlook': 'akun', 'proton': 'akun', 'proton mail': 'akun',
  'shopee': 'akun', 'chrome': 'akun', 'tokopedia': 'akun', 'lazada': 'akun',
  'bukalapak': 'akun', 'blibli': 'akun', 'tiktok shop': 'akun', 'amazon': 'akun',
  'ebay': 'akun', 'aliexpress': 'akun', 'temu': 'akun', 'zalora': 'akun',
  'carousell': 'akun', 'olx': 'akun', 'facebook marketplace': 'akun',
  'canva': 'akun', 'capcut': 'akun', 'notion': 'akun', 'figma': 'akun',
  'spotify': 'akun', 'netflix': 'akun', 'zoom': 'akun', 'slack': 'akun',
  'trello': 'akun', 'dropbox': 'akun', 'google drive': 'akun', 'drive': 'akun',
  'github': 'akun', 'gitlab': 'akun', 'evernote': 'akun', 'asana': 'akun',
  'airtable': 'akun',
};
const SERVICE_GROUP_BY_HOST = {
  'x.com': 'sosial', 'twitter.com': 'sosial', 'youtube.com': 'sosial',
  'youtu.be': 'sosial', 'instagram.com': 'sosial', 'threads.net': 'sosial',
  'threads.com': 'sosial', 'facebook.com': 'sosial', 'fb.com': 'sosial',
  'tiktok.com': 'sosial', 'pinterest.com': 'sosial', 'linkedin.com': 'sosial',
  'reddit.com': 'sosial', 'twitch.tv': 'sosial', 'snapchat.com': 'sosial',
  'discord.com': 'sosial', 'telegram.org': 'sosial', 't.me': 'sosial',
  'whatsapp.com': 'sosial', 'vimeo.com': 'sosial',
  'soundcloud.com': 'sosial', 'tumblr.com': 'sosial', 'bsky.app': 'sosial',
  'shop.tiktok.com': 'akun', 'mail.google.com': 'akun',
  'outlook.live.com': 'akun', 'mail.proton.me': 'akun',
  'shopee.co.id': 'akun', 'tokopedia.com': 'akun', 'lazada.co.id': 'akun',
  'bukalapak.com': 'akun', 'blibli.com': 'akun', 'amazon.com': 'akun',
  'ebay.com': 'akun', 'aliexpress.com': 'akun', 'temu.com': 'akun',
  'zalora.co.id': 'akun', 'carousell.com': 'akun', 'olx.co.id': 'akun',
  'canva.com': 'akun', 'capcut.com': 'akun', 'notion.so': 'akun',
  'figma.com': 'akun', 'spotify.com': 'akun', 'netflix.com': 'akun',
  'zoom.us': 'akun', 'slack.com': 'akun', 'trello.com': 'akun',
  'dropbox.com': 'akun', 'drive.google.com': 'akun', 'github.com': 'akun',
  'gitlab.com': 'akun',
  'claude.com': 'ai', 'chatgpt.com': 'ai', 'gemini.google.com': 'ai',
  'muse.ai': 'ai', 'suno.com': 'ai', 'elevenlabs.io': 'ai',
  'midjourney.com': 'ai', 'runwayml.com': 'ai', 'kling.ai': 'ai',
  'perplexity.ai': 'ai', 'openrouter.ai': 'ai', 'manus.im': 'agent',
  'app.n8n.cloud': 'agent', 'cursor.com': 'agent', 'windsurf.com': 'agent',
  'devin.ai': 'agent', 'cline.bot': 'agent',
};
function serviceGroupOf(name, url) {
  const key = String(name || '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
  if (SERVICE_GROUP_BY_NAME[key]) return SERVICE_GROUP_BY_NAME[key];
  let host = '';
  try { host = new URL(String(url || '')).hostname.toLowerCase().replace(/^www\./, ''); } catch (e) { host = ''; }
  if (host && SERVICE_GROUP_BY_HOST[host]) return SERVICE_GROUP_BY_HOST[host];
  if (host) {
    for (const h of Object.keys(SERVICE_GROUP_BY_HOST)) {
      if (host.endsWith('.' + h)) return SERVICE_GROUP_BY_HOST[h];
    }
  }
  if (/(^| )agent$/.test(key)) return 'agent';
  if (/(^| )ai$/.test(key)) return 'ai';
  return null;
}
function tabForServiceGroup(group) {
  /* Tab dashboard tetap AI / Media Sosial / Akun seperti semula:
   * AI agent tinggal di tab AI (hub-nya sendiri tidak berubah),
   * media sosial di Media Sosial, lainnya di Akun. */
  return group === 'sosial' ? 'sosial' : (group === 'akun' ? 'akun' : 'ai');
}
function regroupCustomServices() {
  let moved = 0;
  for (const svc of customServices) {
    const group = serviceGroupOf(svc.name, svc.url);
    if (!group) continue;
    const tab = tabForServiceGroup(group);
    if (svc.group !== group) svc.group = group;
    if (svc.tab !== tab) { svc.tab = tab; moved += 1; }
  }
  return moved;
}
function mergeServices() {
  const moved = regroupCustomServices();
  SERVICES = window.SERVICES.slice().concat(customServices);
  return moved;
}
function bindCustomLogoFallbacks() {
  /* Logo layanan tambahan lokal ter-bundel (v1.1.54, tanpa CDN). Kalau gagal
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
/* v1.5.41 (user: proxy/VPN HANYA untuk layanan AI dan AI agent;
 * medsos/marketplace/email/layanan lain tidak usah proxy/VPN):
 * SATU gerbang kategori untuk semua jalur proxy/VPN. Kelompok
 * dikenal (nama/host, termasuk GitHub Copilot = agent walau
 * host-nya github.com) menang; layanan tak dikenal mengikuti
 * tab pilihan user (tab AI = AI, Media Sosial/Akun = bukan).
 * Non-AI: pill ON/OFF tidak tampil sama sekali (kartu, address
 * bar, tab, menu, Edit Akun, Proxy Pools), koneksi langsung
 * (proxy sesi dilepas/tidak dipasang), auto-connect/keeper/
 * reconnect/watchdog tidak jalan, pilihan ON lama tersimpan
 * dimatikan saat data dimuat tanpa menghapus akun/sesinya.
 * AI + AI agent: aturan lama persis (US dulu, Kanada
 * berikutnya, IP unik, ON hanya bukti IP, OFF manual tetap
 * OFF, reconnect otomatis, cert-error ganti proxy). */
function serviceProxyGroup(svc) {
  if (!svc) return null;
  const known = svc.group || serviceGroupOf(svc.name, svc.url);
  if (known) return known;
  return svc.tab === 'ai' ? 'ai' : (svc.tab === 'sosial' ? 'sosial' : 'akun');
}
function proxyAllowedForService(svc) {
  const group = serviceProxyGroup(svc);
  return group === 'ai' || group === 'agent';
}
function proxyAllowedForAccount(acc) {
  return !!(acc && proxyAllowedForService(svcById(acc.serviceId)));
}
function disableStoredProxyForNonAiAccounts() {
  let changed = 0;
  for (const acc of accounts) {
    if (!svcById(acc.serviceId) || proxyAllowedForAccount(acc)) continue;
    const had = (acc.connMode && acc.connMode !== 'direct')
      || (acc.connDesired && acc.connDesired.on)
      || acc.freeProxy || acc.tunnelProxy || acc.vpnVerify
      || (acc.proxy && acc.proxy.enabled);
    if (!had) continue;
    acc.connMode = 'direct'; acc.freeProxy = null;
    delete acc.tunnelProxy; delete acc.vpnVerify; delete acc.vpnFallbackFrom; delete acc.vpnToggleRestore;
    if (acc.proxy) acc.proxy.enabled = false; /* host/port sendiri disimpan, hanya dimatikan */
    setConnDesired(acc, false, 'direct', 'bawaan', '', '');
    changed += 1;
  }
  return changed;
}

/* v1.5.9: maskot header dashboard dibuang (logo dobel); satu logo robot teal di sidebar saja. */

let accounts = []; // {id, serviceId, name, email, note, url, fav, lastOpened, createdAt}
/* v1.5.48: label email terisi persis email yang diloginkan, tetap
 * bisa diedit; edit manual ditandai emailManual dan tidak ditimpa
 * otomatis lagi. */
function applyLoginEmailLabel(acc, loginEmail) {
  const email = String(loginEmail || '').trim();
  if (!acc || acc.emailManual || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return false;
  if (acc.email === email) return false;
  acc.email = email;
  if (typeof persistSoon === 'function') persistSoon();
  if (typeof renderDashboard === 'function') renderDashboard();
  return true;
}
/* --- Zoom dashboard (v1.1.9): 50-150%, langkah 10%, default 100%. --- */
let zoomLevel = 100;
/* v1.5.31 setelan "Saat AkunHub dibuka": Urban otomatis bawaan
 * mati sampai user mengaktifkan sekali (sesudah itu tersimpan,
 * Urban dibuka tiap AkunHub dibuka); Muse connect otomatis
 * bawaan nyala, bisa dimatikan. OFF manual per akun tetap
 * dihormati apa pun setelan ini. */
let autoStartSettings = { urbanAutoLaunch: false, museAutoConnect: false }; /* v1.5.58: tidak ada connect otomatis */
/* v1.5.57 Mode Buka Cepat (saklar ON/OFF global, tersimpan):
 * ON = halaman akun AI/agent langsung tampil tanpa menunggu
 * bukti proxy, proxy menyambung di latar, sesudah IP terbukti
 * negara pilihan tab dimuat ulang sekali lewat IP itu, pill
 * Menyambung… lalu ON hijau hanya sesudah IP terbukti.
 * OFF = proxy dibuktikan dulu sebelum halaman jalan.
 * Bawaan ON supaya buka Muse tidak loading parah; user bisa
 * matikan kapan saja di panel VPN & Proxy. OFF manual proxy
 * per akun tetap dihormati di kedua mode. */
let fastOpenMode = true;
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
  /* v1.1.37: zoom global UI menu = zoom browser beneran di jendela
   * utama (IPC window:set-zoom → webContents.setZoomFactor di main):
   * layout reflow, konten memenuhi jendela di semua level — di 70%
   * lebih banyak baris akun kelihatan, di 150% membesar dengan
   * scroll normal. Menggantikan CSS zoom di #homeView (v1.1.36)
   * yang membuat seluruh UI menyusut jadi 70% ukuran dan sisa
   * jendela kosong hitam. Satu nilai zoomLevel yang sama (50-150%,
   * langkah 10%, persisten) untuk UI menu, tab strip, dan tab akun.
   * --zoom-cols tetap diatur (jumlah kolom kartu mengikuti zoom)
   * dan dataset.zoom tetap di #homeView. Tab akun (WebContentsView)
   * BUKAN bagian DOM — zoom-nya tetap lewat applyWebZoom(). */
  const hv = document.getElementById('homeView');
  if (hv) hv.dataset.zoom = String(zoomLevel);
  /* v1.1.70: bar atas TIDAK ikut zoom, seperti Chrome (user 16:39
   * "ketika di zoom kecil besar bagian atas gk keikut zoom").
   * Zoom isi tetap zoom jendela utama (reflow penuh), tapi bar tab
   * + address bar di-counter-zoom persis kebalikannya lewat
   * variabel CSS --top-zoom (1/faktor) dan lebar kompensasi
   * --top-width (faktor): ukuran visualnya tetap sama di 50-150%,
   * tombol +/Menu/kontrol jendela tidak membesar/mengecil. */
  /* Ukuran tetapnya = ukuran di screenshot user 16:41 (bar tab
   * 48px pada zoom 70%, tinggi tab normal Chrome — tidak
   * kekecilan, tidak kebesaran): basis 0,7 dari ukuran layout,
   * di semua zoom. Lebar kompensasi menyesuaikan basis itu. */
  document.documentElement.style.setProperty('--top-zoom', String(78 / zoomLevel));
  if (window.istana && window.istana.setWindowZoom) {
    window.istana.setWindowZoom({ factor: zoomLevel / 100 }).catch(() => {});
  }
  const g = document.getElementById('groups');
  if (g) {
    g.style.setProperty('--zoom-cols', String(zoomColumns(zoomLevel)));
  }
  const lbl = $('#zoomLabel');
  if (lbl) lbl.textContent = zoomLevel + '%';
  /* v1.1.27: pill zoom di address bar ikut berubah — satu sumber
   * kebenaran tetap zoomLevel, apa pun jalur zoom-nya. */
  const pillLbl = $('#zoomPillLabel');
  if (pillLbl) pillLbl.textContent = zoomLevel + '%';
  /* v1.1.55: tombol zoom mati di batas 50%/150% (batas jujur). */
  ['#zoomOutBtn', '#zoomPillOut'].forEach((s) => { const b = $(s); if (b) b.disabled = zoomLevel <= ZOOM_MIN; });
  ['#zoomInBtn', '#zoomPillIn'].forEach((s) => { const b = $(s); if (b) b.disabled = zoomLevel >= ZOOM_MAX; });
  applyWebZoom();
  /* v1.1.70: bar atas di-counter-zoom, jadi tinggi visualnya =
   * offsetHeight apa adanya (px DIP) di semua zoom — ukur ulang
   * supaya bounds view tab aktif tetap persis di bawah address
   * bar dan posisi viewer ikut. */
  layoutViewer();
  measureViewerTop();
  /* v1.1.40: lebar kartu berubah karena zoom — pas-kan lagi huruf
   * nama panjang supaya tetap muat penuh 2 baris. */
  requestAnimationFrame(fitCardNames);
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

/* --- Tema gelap / terang (v1.1.28): hanya UI AkunHub sendiri.
 * Gelap = tampilan sekarang (bawaan). Terang = seluruh permukaan
 * UI AkunHub (dashboard, kartu, tab strip, address bar, modal,
 * drawer, menu, toast, New Tab) jadi terang lewat variabel CSS
 * di html[data-theme="light"]. Halaman akun di dalam view TIDAK
 * ikut — itu halaman layanan pihak ketiga. Pilihan tersimpan di
 * store settings seperti zoom dan rowsPerColumn. */
let theme = 'dark';
function applyTheme() {
  const t = theme === 'light' ? 'light' : 'dark';
  document.documentElement.dataset.theme = t;
  const btn = $('#themeToggleBtn');
  if (btn) {
    btn.textContent = t === 'dark' ? '☀ Terang' : '☾ Gelap';
    btn.title = t === 'dark'
      ? 'Ganti ke mode terang — tema saat ini: gelap'
      : 'Ganti ke mode gelap — tema saat ini: terang';
  }
}
async function setTheme(t, save = true) {
  theme = t === 'light' ? 'light' : 'dark';
  applyTheme();
  if (save) await persist();
}

/* --- Urutan ke bawah per kolom (v1.1.18) --- */
/* Kartu diurutkan 1,2,3,4 ke bawah kolom 1, lalu lanjut kolom 2, dst.
 * Jumlah baris per kolom diatur user (default 4, 2-12) dan tersimpan. */
let rowsPerColumn = 4;
const ROWS_MIN = 2, ROWS_MAX = 12;
/* v1.1.32: Tab Tidur — menit tidak aktif sebelum tab latar tidur
 * otomatis (0 = tidak pernah tidur otomatis). Default 15 menit. */
let tabSleepMinutes = 5; /* v1.1.49: default profil baru lebih cepat tidur */
const SLEEP_MINUTES_OPTIONS = [0, 5, 10, 15, 30, 60];
function clampRows(n) {
  const v = Number(n);
  if (!Number.isFinite(v)) return 4;
  return Math.min(ROWS_MAX, Math.max(ROWS_MIN, Math.round(v)));
}
function applyRows(fitNames = true) {
  const g = document.getElementById('groups');
  if (g) g.style.setProperty('--card-rows', String(rowsPerColumn));
  const lbl = $('#rowsLabel');
  if (lbl) {
    /* v1.1.55: label = pengaturan persis. Dulu label menampilkan
     * "baris efektif" dari total SEMUA akun, jadi klik −/+ mengubah
     * pengaturan tapi label + grid macet (user: Baris 11 gak fungsi). */
    lbl.textContent = String(rowsPerColumn);
    lbl.title = 'Baris per kolom: ' + rowsPerColumn + ' — klik untuk reset ke 4';
  }
  const minus = $('#rowsMinusBtn'); if (minus) minus.disabled = rowsPerColumn <= ROWS_MIN;
  const plus = $('#rowsPlusBtn'); if (plus) plus.disabled = rowsPerColumn >= ROWS_MAX;
  /* v1.1.40: lebar kartu berubah — nama panjang dipas-kan lagi.
   * v1.5.20: cache DOM menu AI yang lebarnya sama tidak perlu
   * ukur ulang nama (fitNames=false) supaya langsung muncul. */
  if (fitNames) requestAnimationFrame(fitCardNames);
}
async function setRows(n, save = true) {
  rowsPerColumn = clampRows(n);
  applyRows();
  fitLayout();
  if (save) await persist();
}

/* --- Lebar konten bisa ditarik (v1.1.65, user 15:18-15:19) ---
 * Dashboard terasa sempit di tengah: pegangan di tepi kiri+kanan
 * area konten, seret untuk melebarkan/menyempitkan, berlaku
 * SEMUA menu (satu variabel --content-max), tersimpan persisten.
 * Klik dua kali pegangan = reset 1060px. */
let contentWidth = 1060;
const CONTENT_WIDTH_MIN = 640, CONTENT_WIDTH_MAX = 2400, CONTENT_WIDTH_DEFAULT = 1060;
function clampContentWidth(n) {
  const v = Number(n);
  if (!Number.isFinite(v)) return CONTENT_WIDTH_DEFAULT;
  return Math.min(CONTENT_WIDTH_MAX, Math.max(CONTENT_WIDTH_MIN, Math.round(v)));
}
function visibleContentEl() {
  const dash = document.getElementById('dashboard');
  if (dash && dash.style.display !== 'none' && dash.offsetParent !== null) return dash;
  return [...document.querySelectorAll('.home-page')].find((s) => s.style.display !== 'none') || null;
}
function positionWidthHandles() {
  const left = document.getElementById('widthHandleLeft');
  const right = document.getElementById('widthHandleRight');
  if (!left || !right) return;
  const hv = document.getElementById('homeView');
  const el = visibleContentEl();
  if (!el || (hv && hv.style.display === 'none')) { left.style.display = 'none'; right.style.display = 'none'; return; }
  const r = el.getBoundingClientRect();
  left.style.display = 'block'; right.style.display = 'block';
  left.style.left = Math.max(2, r.left - 16) + 'px';
  right.style.left = Math.min(window.innerWidth - 16, r.right + 2) + 'px';
}
function applyContentWidth() {
  document.documentElement.style.setProperty('--content-max', contentWidth + 'px');
  requestAnimationFrame(() => { positionWidthHandles(); fitCardNames(); });
}
async function setContentWidth(n, save = true) {
  contentWidth = clampContentWidth(n);
  applyContentWidth();
  if (save) await persist();
}
function initWidthHandles() {
  for (const [id, dir] of [['widthHandleLeft', -1], ['widthHandleRight', 1]]) {
    const h = document.getElementById(id);
    if (!h || h.dataset.bound) continue;
    h.dataset.bound = '1';
    h.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      const startX = e.clientX; const startW = contentWidth;
      h.classList.add('dragging');
      try { h.setPointerCapture(e.pointerId); } catch (err) { /* abaikan */ }
      const move = (ev) => {
        const hc = document.getElementById('homeContent');
        const maxW = hc ? Math.max(CONTENT_WIDTH_MIN, hc.clientWidth - 24) : CONTENT_WIDTH_MAX;
        contentWidth = Math.min(maxW, clampContentWidth(startW + dir * (ev.clientX - startX) * 2));
        applyContentWidth();
      };
      const up = async () => {
        h.classList.remove('dragging');
        h.removeEventListener('pointermove', move);
        h.removeEventListener('pointerup', up);
        await persist();
      };
      h.addEventListener('pointermove', move);
      h.addEventListener('pointerup', up);
    });
    h.addEventListener('dblclick', () => setContentWidth(CONTENT_WIDTH_DEFAULT));
  }
  window.addEventListener('resize', positionWidthHandles);
}

/* --- Baris persis seperti diatur user (v1.1.55) ---
 * Akar masalah "Baris 11 gak fungsi": effectiveRows() lama
 * menghitung dari total SEMUA akun (mis. 58) dibagi kolom yang
 * muat, lalu menimpa pengaturan user — klik −/+ mengubah nilai
 * tersimpan tapi label + grid tetap (macet di 15 pada uji 58 akun).
 * Sekarang pengaturan user selalu terpakai persis: grid memakai
 * --card-rows = rowsPerColumn, label menampilkan nilai itu, dan
 * bila kolomnya banyak kartu tetap minimum 150px dengan gulir
 * samping (CSS .cards) supaya nama tidak kepotong. */
const CARD_MIN_W = 150;
function effectiveRows() {
  return { rows: rowsPerColumn };
}
function fitLayout(fitNames = true) {
  applyRows(fitNames);
}
let fitTimer = null;
window.addEventListener('resize', () => {
  clearTimeout(fitTimer);
  fitTimer = setTimeout(() => { fitLayout(); layoutViewer(); layoutHome(); if (homePage === 'agent') drawAgentWires(); }, 120);
});

let state = { tab: 'ai', query: '', closed: {} };
/* --- Tab viewer (v1.1, seperti Chrome) --- */
let tabs = []; // {tabId, accountId, serviceId, name, url, currentUrl, title, kind, isBlank, isNewTab, favicon}
/* v1.1.45: kind tab — 'main' tab utama akun (judul nama akun),
 * 'child' tab turunan/riset akun (judul "Situs • Nama Akun"),
 * 'browser' tab internal tanpa akun (judul halaman biasa).
 * isBlank = tab baru kosong ber-address bar (belum ada view di
 * main; isNewTab tetap true supaya jalur tutup/zoom lama aman). */
let activeTabId = null;
/* v1.1.32: tab yang sedang tidur (view di-destroy, partition tetap).
 * Diisi dari event main 'viewer:tab-sleep-state'; dipakai renderTabStrip
 * untuk tanda ☾ — hanya tab yang benar-benar tidur yang bertanda. */
const sleepingTabs = new Set();
function activeTab() { return tabs.find((t) => t.tabId === activeTabId) || null; }
function currentViewerAccount() {
  const t = activeTab();
  if (!t || t.accountId === 'browser') return null;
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
/* v1.1.69: kartu KOSONG dihilangkan (user 16:30 "yg tertulis kosong
 * hilangin"). Bekas slot dobel bertanda KOSONG tanpa label email asli
 * dihapus dari daftar SEKALI saat data dimuat, lalu tersimpan bersih.
 * Kartu terisi (label email unik) TIDAK PERNAH dihapus; id akun tidak
 * diubah, jadi partisi/sesi login kartu terisi utuh. Partisi slot
 * kosong tidak disentuh/dihapus dari disk. */
function isEmptySlotAccount(a) {
  if (!a || typeof a !== 'object') return false;
  const email = String(a.email || '').trim();
  const hasRealLabel = email !== '' && !/^kosong$/i.test(email);
  if (hasRealLabel) return false;
  const marker = /(^|[^A-Za-z])KOSONG([^A-Za-z]|$)/i;
  return marker.test(String(a.name || '')) || marker.test(email);
}
function migrateRemoveEmptySlots(list) {
  const before = Array.isArray(list) ? list : [];
  const kept = before.filter((a) => !isEmptySlotAccount(a));
  const removed = before.length - kept.length;
  if (removed > 0) {
    /* Penomoran tampil dirapikan per layanan+suffix ("19 Muse AI"
     * sesudah slot kosong hilang jadi urut 1..N). Hanya nama pola
     * "<angka> <suffix>" yang dirapikan; nama bebas tidak diubah,
     * id/partisi tidak disentuh. */
    const counters = {};
    for (const a of kept) {
      const m = /^\s*\d+\s+(.+?)\s*$/.exec(String(a.name || ''));
      if (!m) continue;
      const key = String(a.serviceId || '') + '|' + m[1];
      counters[key] = (counters[key] || 0) + 1;
      a.name = counters[key] + ' ' + m[1];
    }
  }
  return { accounts: kept, removed };
}
async function loadAccounts() {
  try {
    const data = await window.istana.loadStore();
    if (data && Array.isArray(data.accounts) && data.accounts.length > 0) {
      const migration = migrateRemoveEmptySlots(data.accounts);
      accounts = migration.accounts;
      window.__emptySlotsRemoved = migration.removed;
      if (data.settings) {
        zoomLevel = clampZoom(data.settings.zoom);
        if (data.settings.rowsPerColumn != null) rowsPerColumn = clampRows(data.settings.rowsPerColumn);
        if (data.settings.theme === 'light' || data.settings.theme === 'dark') theme = data.settings.theme;
        /* v1.1.32: Tab Tidur — menit tidak aktif sebelum tab latar
         * tidur otomatis (0 = mati). */
        if (data.settings.tabSleepMinutes != null) {
          const m = Math.round(Number(data.settings.tabSleepMinutes));
          tabSleepMinutes = Number.isFinite(m) ? Math.min(120, Math.max(0, m)) : 5;
        }
        /* v1.1.28: menu utama Providers — provider yang dimatikan,
         * bahasa layar Providers, combo, dan endpoint kompatibel. */
        if (Array.isArray(data.settings.disabledServices)) disabledServices = data.settings.disabledServices.filter((x) => typeof x === 'string');
        if (data.settings.providersLang === 'id' || data.settings.providersLang === 'en') providersLang = data.settings.providersLang;
        if (data.settings.contentWidth != null) contentWidth = clampContentWidth(data.settings.contentWidth);
        if (data.settings.vpnAll) vpnAll = vpnAllNormalize(data.settings.vpnAll);
        if (typeof data.settings.fastOpenMode === 'boolean') fastOpenMode = data.settings.fastOpenMode;
        if (data.settings.autoStart && typeof data.settings.autoStart === 'object') {
          autoStartSettings = {
            urbanAutoLaunch: data.settings.autoStart.urbanAutoLaunch === true,
            museAutoConnect: false, /* v1.5.58: setelan lama connect otomatis diabaikan — proxy hanya nyala kalau user klik ON */
          };
        }
      }
      if (Array.isArray(data.combos)) combos = data.combos.filter((c) => c && c.id && c.name && Array.isArray(c.serviceIds));
      if (Array.isArray(data.compatConfigs)) compatConfigs = data.compatConfigs.filter((c) => c && c.id && c.name && c.baseUrl);
      if (Array.isArray(data.groupSessions)) groupSessions = data.groupSessions;
      /* v1.1.41: Video & Media — proyek Studio, pekerjaan render, Media Vault. */
      if (Array.isArray(data.studioProjects)) studioProjects = data.studioProjects;
      if (Array.isArray(data.renderJobs)) renderJobs = data.renderJobs;
      if (Array.isArray(data.mediaVault)) mediaVault = data.mediaVault;
      if (data.settings && data.settings.mediaGroupOpen === false) mediaGroupOpen = false;
      if (data.settings && data.settings.workGroupOpen === false) workGroupOpen = false;
      /* v1.1.43: AI & Kerja — Prompt Library, Catatan, Tugas. */
      if (Array.isArray(data.promptLibrary)) promptLibrary = data.promptLibrary;
      if (Array.isArray(data.catatanList)) catatanList = data.catatanList;
      if (Array.isArray(data.tugasList)) tugasList = data.tugasList;
      /* v1.1.44: laporan Riset Web + riwayat aktivitas AI. */
      if (Array.isArray(data.researchReports)) researchReports = data.researchReports;
      if (Array.isArray(data.activityHistory)) activityHistory = data.activityHistory;
      /* v1.1.47: notifikasi kejadian nyata. */
      if (Array.isArray(data.notifications)) notifications = data.notifications;
      /* v1.1.58: otomasi + hasil menu perintah. */
      if (Array.isArray(data.automations)) automations = data.automations;
      if (Array.isArray(data.commandHistory)) commandHistory = data.commandHistory;
      /* v1.1.61: riwayat Pengendali Pusat. */
      if (Array.isArray(data.controllerRuns)) controllerRuns = data.controllerRuns;
      /* v1.1.66: Email Terpadu (cache pesan + status + seen). */
      if (data.emailState && typeof data.emailState === 'object') {
        emailState = {
          messages: Array.isArray(data.emailState.messages) ? data.emailState.messages : [],
          accountStatus: (data.emailState.accountStatus && typeof data.emailState.accountStatus === 'object') ? data.emailState.accountStatus : {},
          seen: Array.isArray(data.emailState.seen) ? data.emailState.seen : [],
          autoCheck: data.emailState.autoCheck !== false,
          lastCheckAt: String(data.emailState.lastCheckAt || ''),
        };
      }
      /* v1.1.17: layanan tambahan ikut dimuat dan digabung ke katalog. */
      if (Array.isArray(data.customServices)) {
        customServices = data.customServices.filter((s) => s && s.id && s.name && /^https:\/\//i.test(s.url || ''));
        /* v1.5.20: layanan dikenal yang salah kelompok (mis. X di
         * luar Media Sosial) langsung pindah ke kelompoknya saat
         * dimuat — user tidak perlu menyuruh memindahkan lagi. */
        window.__servicesRegrouped = mergeServices();
      }
      /* v1.5.41: pilihan ON lama akun non-AI dimatikan di sini
       * (sesudah layanan custom digabung, jadi kategorinya
       * pasti) — akun + sesi loginnya tetap utuh. */
      window.__nonAiProxyDisabled = disableStoredProxyForNonAiAccounts();
      applyZoom();
      applyRows();
      applyTheme();
      applyContentWidth();
      if (window.__emptySlotsRemoved > 0 || window.__servicesRegrouped > 0 || window.__nonAiProxyDisabled > 0) {
        /* v1.5.22 (user: menu AI 5 menit kosong): simpan hasil
         * migrasi di latar belakang — dashboard TIDAK menunggu
         * simpan selesai untuk tampil. */
        persist().catch(() => {});
        if (window.__emptySlotsRemoved > 0) logEvent('Kartu KOSONG dihilangkan: ' + window.__emptySlotsRemoved + ' slot kosong dihapus dari daftar, kartu terisi utuh.');
        if (window.__servicesRegrouped > 0) logEvent('Layanan dipindah ke kelompoknya: ' + window.__servicesRegrouped + ' layanan (media sosial/AI agent/AI/lainnya), akun dan sesi login utuh.');
        if (window.__nonAiProxyDisabled > 0) logEvent('Proxy/VPN hanya untuk AI dan AI agent: pilihan ON lama ' + window.__nonAiProxyDisabled + ' akun non-AI dimatikan, koneksinya langsung, akun dan sesi login utuh.');
      }
      return;
    }
  } catch (e) { console.error('gagal memuat penyimpanan:', e); }
  accounts = SEED.map((a) => ({ ...a }));
  /* v1.1.36: cabang seed (profil baru) juga menerapkan zoom + baris —
   * sebelumnya hanya cabang store-berisi, jadi zoom UI tidak pernah
   * ter-set di profil baru (label kebetulan benar karena default
   * 100%). v1.1.37: zoom-nya kini setZoomFactor jendela utama. */
  applyZoom();
  applyRows();
  applyTheme();
  applyContentWidth();
  persist().catch(() => {}); /* v1.5.22: tampil dulu, simpan menyusul */
}

/* v1.5.13 PERFORMA: persist() menyimpan SELURUH store (enkripsi
 * + tulis disk). Dulu tiap cek IP latar memanggilnya sendiri —
 * 40 akun gagal = 40 simpan penuh per menit. Sekarang panggilan
 * bersamaan digabung: yang datang selagi simpan jalan cukup
 * menandai satu simpan ulang dengan data terbaru. persistSoon()
 * untuk kerja latar (cek IP/watchdog): simpan digabung 1,5 detik,
 * aksi user langsung tetap persist() seketika. Bukti ON yang
 * belum sempat tersimpan tidak pernah jadi ON palsu — sesudah
 * restart akun itu dicek lagi sebelum disebut ON. */
let persistInFlight = null;
let persistQueued = false;
let persistSoonTimer = null;
async function persist() {
  if (persistInFlight) { persistQueued = true; return persistInFlight; }
  persistInFlight = (async () => {
    do {
      persistQueued = false;
      try { await window.istana.saveStore({ version: 1, accounts, settings: { zoom: zoomLevel, rowsPerColumn, contentWidth, theme, disabledServices, providersLang, tabSleepMinutes, mediaGroupOpen, workGroupOpen, vpnAll, autoStart: autoStartSettings, fastOpenMode }, customServices, combos, compatConfigs, groupSessions, studioProjects, renderJobs, mediaVault, promptLibrary, catatanList, tugasList, researchReports, activityHistory, notifications, automations, commandHistory, controllerRuns, emailState }); }
      catch (e) { console.error('gagal menyimpan:', e); toast('Gagal menyimpan daftar akun'); }
    } while (persistQueued);
  })();
  try { await persistInFlight; } finally { persistInFlight = null; }
}
function persistSoon() {
  if (persistSoonTimer) return;
  persistSoonTimer = setTimeout(() => { persistSoonTimer = null; persist(); }, 1500);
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
/* v1.1.37: nama akun polos lagi (tanpa pill berwarna — fungsi
 * label bebas tetap). Label + label kerja disambung jadi SATU
 * kapsul pill kecil Ungu malam yang SAMA untuk semua akun
 * (gradasi #1e1b4b → #4c1d95 → #7c3aed + border #8b5cf6, di styles.css
 * .label-capsule): teks label + teks kerja sama-sama putih,
 * pemisah tipis di tengah, tanpa kata awalan. Satu sisi saja:
 * kapsul Ungu malam yang sama tanpa pemisah; dua-duanya kosong:
 * tidak ada kapsul. */
function labelCapsule(a) {
  const label = String(a.email || '').trim();
  const work = String(a.workLabel || '').trim();
  if (!label && !work) return '';
  const title = [label, work].filter(Boolean).join(' • ');
  if (label && work) {
    return '<span title="' + esc(title) + '" class="label-capsule">'
      + '<span class="capsule-label">' + esc(label) + '</span>'
      + '<span class="capsule-sep"></span>'
      + '<span class="capsule-work">' + esc(work) + '</span></span>';
  }
  if (label) return '<span title="' + esc(title) + '" class="label-capsule"><span class="capsule-label">' + esc(label) + '</span></span>';
  return '<span title="' + esc(title) + '" class="label-capsule"><span class="capsule-work">' + esc(work) + '</span></span>';
}
/* v1.1.40: nama akun panjang TIDAK BOLEH kepotong. CSS membungkus
 * nama sampai 2 baris; kalau di lebar kartu saat ini (zoom/jendela
 * berapa pun, akun sebanyak apa pun) nama masih butuh >2 baris,
 * hurufnya dikecilkan bertahap sampai muat penuh 2 baris (batas
 * bawah 9px — hanya nama benar-benar ekstrem yang sesudah itu
 * berakhir elipsis, nama penuhnya tetap di tooltip title). */
function fitCardNames() {
  /* v1.5.20 sangat ringan: ukur semua dulu, baru tulis semua
   * (dulu baca-tulis bergantian per nama = reflow berulang tiap
   * menu AI dibuka). Hasil ukuran huruf sama persis seperti dulu. */
  const names = [...document.querySelectorAll('.card-name')]
    .filter((n) => n.textContent.length > 20 && n.offsetParent); /* v1.1.49: kartu tersembunyi tidak diukur */
  if (!names.length) return;
  names.forEach((n) => { n.style.fontSize = ''; });
  let pending = names.map((n) => ({ n, size: 15.5 }));
  for (let pass = 0; pass < 14 && pending.length; pass++) {
    const measured = pending.map((p) => ({ p, overflow: p.n.scrollHeight > p.n.clientHeight + 1 }));
    const next = [];
    measured.forEach(({ p, overflow }) => {
      if (overflow && p.size > 9) { p.size -= 0.5; p.n.style.fontSize = p.size + 'px'; next.push(p); }
    });
    pending = next;
  }
}
/* v1.2.2: keadaan lipat area favorit per layanan (persisten). */
const FAV_LIPAT_KEY = 'akunhub-fav-lipat-v1';
function favAreaCollapsed(svcId) {
  try { return !!(JSON.parse(localStorage.getItem(FAV_LIPAT_KEY) || '{}')[svcId]); }
  catch (e) { return false; }
}
function favAreaSetCollapsed(svcId, collapsed) {
  let map = {};
  try { map = JSON.parse(localStorage.getItem(FAV_LIPAT_KEY) || '{}'); } catch (e) { map = {}; }
  if (collapsed) map[svcId] = true; else delete map[svcId];
  try { localStorage.setItem(FAV_LIPAT_KEY, JSON.stringify(map)); } catch (e) { /* abaikan */ }
}

/* v1.5.20 (user: "menu AI tiap buka lambat muncul kartu,
 * perbaiki sangat ringan langsung muncul"): dulu tiap buka menu
 * AI (klik tab AI / balik ke Dashboard) SEMUA kartu dibangun
 * ulang dari nol — innerHTML dikosongkan, puluhan kartu + logo
 * + pill dibuat lagi, nama diukur lagi — padahal datanya sama
 * persis. Sekarang DOM tiap tab (AI/Sosial/Akun) disimpan apa
 * adanya beserta tanda tangan datanya; buka lagi dengan data
 * sama = DOM lama dipasang kembali seketika, tanpa bangun
 * ulang, tanpa ukur nama, logo tidak dimuat ulang. Data berubah
 * (akun/pill VPN/favorit/lipat/layanan/baris/email) = tanda
 * tangan beda = dibangun ulang seperti biasa, jadi tidak pernah
 * menampilkan data basi. Pencarian tidak di-cache. */
const dashboardDomCache = new Map(); /* tab -> {sig, nodes, noResult, width, scrollTop} */
let dashboardDomKey = '';
function dashboardSignature(q) {
  const parts = [state.tab, q, JSON.stringify(state.closed), disabledServices.join(','), String(rowsPerColumn)];
  try { parts.push(localStorage.getItem(FAV_LIPAT_KEY) || ''); } catch (e) { parts.push(''); }
  parts.push(SERVICES.map((s) => [s.id, s.name, s.tab, s.custom ? 1 : 0, s.logo || '', s.slug || ''].join(':')).join('|'));
  for (const a of accounts) {
    /* v1.5.56 ENTENG: tanda tangan hanya STRUKTUR kartu. Status
     * proxy/IP yang berubah tiap cek tidak lagi membangun ulang
     * semua kartu — kartu yang berubah saja diperbarui di tempat
     * oleh updateDashboardVolatile(). Panel email juga begitu. */
    parts.push([a.id, a.serviceId, a.name, a.email || '', a.note || '', a.workLabel || '',
      a.fav ? 1 : 0, a.lastOpened || '',
    ].join('\x1f'));
  }
  return parts.join('\x1e');
}
/* v1.5.22 (user: "udah 5 menit masih gini" — menu AI kosong):
 * render TIDAK BOLEH meninggalkan dashboard kosong. Kalau
 * pembangunan kartu gagal sekali (data akun aneh/cache DOM
 * basi), cache dibuang dan dibangun ulang dari nol; kalau
 * masih gagal, alasannya ditampilkan jujur, bukan layar
 * kosong diam. Tampilan kartu tidak diubah sama sekali. */
/* v1.5.56: perbarui HANYA kartu yang status proxy/IP-nya berubah
 * (pill + baris IP + kelas kartu) dan panel Email Terpadu bila
 * isinya berubah. Kartu lain tidak disentuh sama sekali. */
function dashboardCardVolatileSig(a) {
  const st = vpnStateOf(a);
  const ii = exitIpInfoOf(a);
  return [st.kind, st.wanted || '', st.exitCountry || '', ii.ip || '', ii.on ? 1 : 0,
    effectiveProxyOf(a) ? 1 : 0].join(':');
}
function updateDashboardVolatile() {
  const wrap = $('#groups');
  if (!wrap || !wrap.childNodes.length) return;
  wrap.querySelectorAll('.card[data-account-id]').forEach((card) => {
    const a = accounts.find((x) => x.id === card.dataset.accountId);
    if (!a) return;
    const sig = dashboardCardVolatileSig(a);
    if (card.dataset.vpnSig === sig) return;
    card.dataset.vpnSig = sig;
    card.classList.toggle('card-proxy-on', !!effectiveProxyOf(a));
    const row = card.querySelector('.card-vpn-row');
    if (row) row.innerHTML = vpnPillHTML(a);
    const sub = card.querySelector('.card-proxy-sub');
    if (sub) {
      const ii = exitIpInfoOf(a);
      sub.textContent = ii.ip ? ((ii.on ? 'IP saat ini ' : 'IP terakhir ') + ii.ip) : ii.label;
      sub.classList.toggle('is-ip-off', !ii.on);
      sub.title = accountVpnLabel(a);
    }
  });
  const panel = wrap.querySelector('.email-dash-panel');
  if (panel && typeof emailDashboardPanelHTML === 'function') {
    const html = emailDashboardPanelHTML();
    if (panel.dataset.emailSig !== html) { panel.dataset.emailSig = html; panel.innerHTML = html; }
  }
}
function render() {
  try { renderDashboard(); return; }
  catch (e) {
    console.error('render dashboard gagal, bangun ulang tanpa cache:', e);
    dashboardDomCache.clear(); dashboardDomKey = '';
  }
  try { renderDashboard(); }
  catch (e2) {
    console.error('render dashboard gagal lagi:', e2);
    const nr = $('#noResult');
    if (nr) { nr.style.display = 'block'; nr.textContent = 'Daftar akun gagal ditampilkan: ' + cleanNetError(e2) + ' — klik tombol muat ulang (⟳) di atas.'; }
  }
  /* Jaga-jaga terakhir: kartu seharusnya ada tapi area kosong
   * (cache DOM tidak terpasang) = bangun ulang paksa sekali. */
  const wrap = $('#groups');
  if (wrap && !wrap.childNodes.length && !state.query.trim()) {
    dashboardDomCache.clear(); dashboardDomKey = '';
    try { renderDashboard(); } catch (e3) { console.error('render paksa gagal:', e3); }
  }
}
function renderDashboard() {
  const wrap = $('#groups');
  const q = state.query.trim().toLowerCase();
  const cacheable = !q;
  const sig = cacheable ? dashboardSignature(q) : '';
  if (cacheable) {
    const hit = dashboardDomCache.get(state.tab);
    if (hit && hit.sig === sig && hit.nodes.length) {
      /* v1.5.22: cache hanya dipakai kalau node-nya benar-benar
       * terpasang; kunci sama tapi area kosong (node terlepas)
       * tetap dipasang kembali, bukan dibiarkan kosong. */
      if (dashboardDomKey !== state.tab || !wrap.childNodes.length || wrap.childNodes[0] !== hit.nodes[0]) {
        const scroller = $('#homeContent');
        const prev = dashboardDomCache.get(dashboardDomKey);
        if (prev && scroller) prev.scrollTop = scroller.scrollTop;
        wrap.replaceChildren(...hit.nodes);
        dashboardDomKey = state.tab;
        $('#noResult').style.display = hit.noResult;
        if (scroller) scroller.scrollTop = hit.scrollTop || 0;
      }
      updateDashboardVolatile(); /* v1.5.56: hanya kartu berubah */
      const widthChanged = hit.width !== wrap.clientWidth;
      hit.width = wrap.clientWidth;
      fitLayout(widthChanged);
      updateVpnAllButton();
      updateStats();
      return;
    }
  }
  const htmlParts = [];
  const logoCache = new Map();
  const logoOf = (svc) => {
    if (!logoCache.has(svc.id)) logoCache.set(svc.id, window.logoForService(svc));
    return logoCache.get(svc.id);
  };
  const byService = new Map();
  accounts.forEach((a) => {
    if (!byService.has(a.serviceId)) byService.set(a.serviceId, []);
    byService.get(a.serviceId).push(a);
  });
  /* v1.1.66 Email Terpadu (user 15:47 "taro sini"): panel masuk
   * di tab Akun, di atas grup Gmail, badge belum dibaca tampil
   * di situ juga — selain menu sidebar. */
  if (state.tab === 'akun' && !q && typeof emailDashboardPanelHTML === 'function') {
    htmlParts.push('<section class="group email-dash-panel">' + emailDashboardPanelHTML() + '</section>');
  }
  let anyVisible = false;
  const emptyServices = [];
  SERVICES.forEach((svc) => {
    if (svc.tab !== state.tab) return;
    /* v1.1.28: layanan yang dimatikan dari Providers tidak tampil
     * di dashboard (bisa diaktifkan lagi dari Providers/Settings). */
    if (disabledServices.includes(svc.id)) return;
    const list = (byService.get(svc.id) || [])
      .filter((a) => !q || (a.name + ' ' + (a.email || '') + ' ' + (a.note || '') + ' ' + (a.workLabel || '') + ' ' + svc.name).toLowerCase().includes(q));
    if (q && list.length === 0) return;
    /* v1.1.30: layanan yang belum ada akun tidak dibuatkan panel
     * selebar layar — dikumpulkan ke grid kotak kecil di bawah. */
    if (list.length === 0) { emptyServices.push(svc); anyVisible = true; return; }
    anyVisible = true;
    const head = '<div class="group-head">'
      + '<span class="logo-tile">' + logoOf(svc) + '</span>'
      + '<span class="gname">' + esc(svc.name) + '</span>'
      + '<span class="gcount">' + list.length + '/' + MAX + '</span>'
      + '<span class="spacer"></span>'
      + '<button class="add-btn" data-add="' + svc.id + '" aria-label="Tambah akun ' + esc(svc.name) + '">+</button>'
      + '<button class="chev" data-toggle="' + svc.id + '" aria-label="Ciutkan / bentangkan">▲</button>'
      + '</div>';
    /* v1.2.1: favorit layanan ini tampil terkelompok dalam SATU
     * area favorit tepat di bawah header layanannya (user
     * 2026-12-14: "muse yg di favorit taro sini semua tp dalam 1
     * favorit, begitu juga email dn lainnya taro di halaman
     * masing2"), akun lain di bawahnya. Berlaku semua layanan. */
    const favList = list.filter((a) => a.fav);
    const restList = list.filter((a) => !a.fav);
    const cardHTML = (a) => {
        const effPx = effectiveProxyOf(a);
        /* v1.5.5 (user: kotak detail VPN terlalu rame): kartu cukup
         * nama provider ringkas, detail lengkap (kode VPN-ON, kota,
         * host/IP keluar) hanya di tooltip pill + baris ini. */
        /* v1.5.20 (user: kartu seperti screenshot-nya, "hilangin
         * proxy sendiri, bagusnya di bawahnya alamat ip aja"):
         * baris di bawah pill HANYA alamat IP — tanpa nama
         * provider ("Proxy sendiri"/"Bawaan AkunHub"/dst) dan
         * tanpa kota. IP terbukti saat ON, IP terakhir berlabel
         * jujur saat OFF (tampilan OFF pill merah dipertahankan
         * apa adanya), belum terbukti disebut apa adanya. Detail
         * provider/negara/kota tetap di tooltip baris ini. Logo,
         * label akun, pill, dan isi kartu lain tidak diubah. */
        const ipInfoCard = exitIpInfoOf(a);
        const ipOnlyCard = ipInfoCard.ip ? ((ipInfoCard.on ? 'IP saat ini ' : 'IP terakhir ') + ipInfoCard.ip) : ipInfoCard.label;
        /* v1.5.41: non-AI tanpa pill ON/OFF dan tanpa baris IP
         * proxy sama sekali di kartu. */
        const proxyRow = proxyAllowedForAccount(a)
          ? '<div class="card-vpn-row">' + vpnPillHTML(a) + '</div>'
            + '<div class="card-proxy-sub' + (ipInfoCard.on ? '' : ' is-ip-off') + '" title="' + esc(accountVpnLabel(a)) + '">' + esc(ipOnlyCard) + '</div>'
          : '';
        const noteRow = a.note ? '<div title="' + esc(a.note) + '" class="card-note">' + esc(a.note) + '</div>' : '';
        const lastRow = a.lastOpened ? '<div class="card-last">Terakhir dibuka: ' + esc(fmtLast(a.lastOpened)) + '</div>' : '';
        /* v1.1.37: nama akun polos seperti semula (tanpa pill
         * berwarna). Label + label kerja disambung satu kapsul
         * gradient kecil (lihat labelCapsule). Urutan kartu: nama
         * → kapsul → Terakhir dibuka → BUKA. Satu sisi kosong:
         * kapsul Ungu malam tanpa pemisah; dua-duanya kosong: tidak
         * ada kapsul. */
        const capsule = labelCapsule(a);
        const pillRow = capsule ? '<div class="card-pills">' + capsule + '</div>' : '';
        const pxOn = !!effPx;
        /* v1.1.40: nama membungkus 2 baris (tidak kepotong berapa
         * pun jumlah akunnya); title = nama penuh untuk tooltip
         * bila nama benar-benar ekstrem sampai elipsis. <wbr>
         * sesudah pemisah (/ . _ -) supaya nama handle panjang
         * membungkus efisien mengisi baris pertama, bukan mulai
         * baris baru lalu terpotong. */
        /* v1.1.65: tulisan tombol kartu (user 07:44-07:50) — AI
         * "✦ Suruh AI", AI agent "✦ Suruh AI Agent", medsos &
         * marketplace/akun tetap BUKA. Warna teal + fungsi membuka
         * akun tidak berubah; hub AI agent tidak disentuh. */
        const openLabel = svc.tab === 'ai'
          ? ((window.AGENT_IDS || []).includes(svc.id) ? '✦ Suruh AI Agent' : '✦ Suruh AI')
          : 'BUKA';
        /* v1.5.59: kartu Muse AI berwarna selaras biru logo Muse
         * (class card-muse, gaya di styles.css); layanan lain tetap. */
        return '<article class="card' + (svc.id === 'muse' ? ' card-muse' : '') + (pxOn ? ' card-proxy-on' : '') + '" data-account-id="' + a.id + '" data-vpn-sig="' + esc(dashboardCardVolatileSig(a)) + '">' + '<div class="card-top"><span class="logo-tile sm">' + logoOf(svc) + '</span>'
          + '<span title="' + esc(a.name) + '" class="card-name">' + esc(a.name).replace(/([/._-])/g, '$1<wbr>') + '</span>'
          + '<button class="star' + (a.fav ? ' on' : '') + '" data-fav="' + a.id + '" aria-label="Favorit">' + starSVG(a.fav) + '</button></div>'
          + pillRow + proxyRow + noteRow + lastRow
          + '<div class="card-actions">'
          + '<button class="open-btn" data-open="' + a.id + '">' + openLabel + '</button>'
          + '<button class="dots-btn" data-menu="' + a.id + '" aria-label="Menu akun">•••</button>'
          + '</div></article>';
      };
    /* v1.2.2: area favorit bisa dilipat (user: "bisa ditutup jd
     * nanti bisa cuma nama Favorit aja yg tampil"). Klik header
     * "★ Favorit N akun" melipat/membuka kartu favorit; keadaan
     * tersimpan per layanan, berlaku semua layanan + email. */
    const favCollapsed = favAreaCollapsed(svc.id);
    const favArea = favList.length
      ? '<div class="fav-area' + (favCollapsed ? ' collapsed' : '') + '">'
        + '<button type="button" class="fav-area-head" data-fav-toggle="' + svc.id + '" aria-expanded="' + (favCollapsed ? 'false' : 'true') + '" title="' + (favCollapsed ? 'Buka favorit' : 'Lipat favorit') + '">'
        + '<span>★ Favorit <span class="fav-area-count">' + favList.length + ' akun</span></span>'
        + '<span class="fav-area-chev" aria-hidden="true">▲</span></button>'
        + (favCollapsed ? '' : '<div class="cards">' + favList.map(cardHTML).join('') + '</div>')
        + '</div>'
      : '';
    const restArea = restList.length
      ? (favList.length ? '<div class="fav-area-head rest">Semua akun <span class="fav-area-count">' + restList.length + ' akun</span></div>' : '')
        + '<div class="cards">' + restList.map(cardHTML).join('') + '</div>'
      : '';
    const body = favArea + restArea;
    /* v1.1.63: Dashboard TANPA Suruh AI (user 07:41: "di
     * tampilan ini sampe bawah gk perlu ada suruh AI") — pill +
     * bar perintah dihapus dari semua grup layanan Dashboard.
     * Menu perintah tetap di hub AI Agent, Providers, Pengendali. */
    htmlParts.push('<section class="group' + (svc.id === 'muse' ? ' group-muse' : '') + (state.closed[svc.id] ? ' closed' : '') + '">' + head + body + '</section>');
  });
  /* v1.1.30: layanan yang belum ada akun dikumpulkan jadi satu grid
   * kotak kecil yang rapi (gaya kartu Providers, tapi lebih padat:
   * logo + nama + 0/100 + tombol +). Klik kotak = tambah akun.
   * Saat mencari, grid ini disembunyikan (layanan kosong memang
   * tidak ikut hasil pencarian). */
  if (!q && emptyServices.length) {
    htmlParts.push('<section class="group empty-group">'
      + '<div class="group-head"><span class="gname">Layanan lain — belum ada akun</span><span class="gcount">' + emptyServices.length + ' layanan</span></div>'
      + '<div class="empty-grid">' + emptyServices.map((svc) => {
        return '<div class="empty-tile" data-add="' + svc.id + '" title="Tambah akun ' + esc(svc.name) + '">'
          + '<span class="logo-tile sm">' + logoOf(svc) + '</span>'
          + '<span class="empty-name">' + esc(svc.name) + '</span>'
          + '<span class="empty-count">0/' + MAX + '</span>'
          + (svc.id === 'n8n' ? '<button class="agent-tile-btn" data-agent-hub="n8n" title="Buka hub AI Agent n8n">' + miniRobotHTML() + '</button>' : '')
          + '<span class="empty-add" aria-hidden="true">+</span>'
          + '</div>';
      }).join('') + '</div></section>');
  }
  /* v1.5.20: satu kali innerHTML untuk semua grup (dulu append
   * per grup), lalu DOM-nya disimpan untuk buka berikutnya. */
  wrap.innerHTML = htmlParts.join('');
  dashboardDomKey = cacheable ? state.tab : '';
  $('#noResult').style.display = anyVisible ? 'none' : 'block';
  if (cacheable) {
    const prev = dashboardDomCache.get(state.tab);
    dashboardDomCache.set(state.tab, {
      sig, nodes: [...wrap.childNodes],
      noResult: $('#noResult').style.display,
      width: wrap.clientWidth,
      scrollTop: prev ? (prev.scrollTop || 0) : 0,
    });
  }
  updateVpnAllButton();
  updateStats();
  bindCustomLogoFallbacks();
  /* v1.1.19: sesuaikan grid kartu dengan lebar jendela saat ini. */
  fitLayout();
  requestAnimationFrame(fitCardNames);
}

function updateStats() {
  $('#statServices').textContent = SERVICES.length;
  $('#statAccounts').textContent = accounts.length;
  $('#statFavs').textContent = accounts.filter((a) => a.fav).length;
  updateSideStatus();
}

/* ---------------- Viewer tab (v1.1, seperti Chrome) ---------------- */
function tabIdForAccount(svcId, accId) { return 'tab-' + svcId + '-' + accId; }

/* v1.1.70: offsetHeight bar atas (counter-zoom) = tinggi visual
 * DIP apa adanya; main TIDAK lagi mengalikan faktor zoom. */
function measureViewerTop() {
  const strip = document.querySelector('#tabStrip');
  const bar = document.querySelector('#addressBar');
  const note = $('#viewerNote');
  /* Basis ukuran bar atas 0,7 (screenshot user): tinggi visual
   * DIP = offsetHeight layout x 0,7. */
  let top = Math.round(((strip ? strip.offsetHeight : 53) + (bar ? bar.offsetHeight : 62) + (note ? note.offsetHeight : 0)) * 0.7);
  /* v1.5.22 (user: mo milih negara kok macet): daftar Ganti
   * negara / panel VPN dari pill address bar adalah HTML,
   * sedangkan halaman tab adalah view native yang SELALU
   * menutupi HTML di bawah address bar — daftarnya terbuka
   * tapi tertutup halaman, kelihatan macet/tidak muncul.
   * Selama daftar/panel itu terbuka di viewer, halaman tab
   * digeser turun sampai di bawah daftar/panel (tetap kelihatan
   * di bawahnya); tutup = measureViewerTop() lagi, halaman
   * balik persis ke bawah address bar. Di dashboard tidak ada
   * view native, tidak digeser apa pun. */
  const viewer = $('#viewer');
  const t = activeTab();
  if (viewer && viewer.style.display !== 'none' && t && !t.isBlank) {
    ['vpnCountryPop', 'vpnPillPanel', 'syncLoginPanel', 'syncOfferBar'].forEach((id) => {
      const el = document.getElementById(id);
      if (el && !el.hidden) {
        const bottomDip = Math.round(el.getBoundingClientRect().bottom * zoomLevel / 100) + 8;
        if (bottomDip > top) top = bottomDip;
      }
    });
  }
  if (window.istana && window.istana.setBounds) window.istana.setBounds(top);
}

/* Koneksi akun (v1.1.22): tiap akun punya SATU mode koneksi.
 * 'direct' = langsung, 'custom' = proxy sendiri (host/port),
 * 'free' = proxy (dicari + diuji saat dinyalakan),
 * 'vpn' = VPN sistem (aplikasi VPN di Windows; AkunHub tidak punya
 * server VPN sendiri, jadi mode ini = koneksi langsung).
 * Akun lama tanpa connMode: yang proxy-nya nyala dianggap 'custom'. */
function connModeOf(acc) {
  if (!acc) return 'direct';
  if (!proxyAllowedForAccount(acc)) return 'direct'; /* v1.5.41: non-AI selalu langsung */
  if (acc.connMode === 'free' || acc.connMode === 'custom' || acc.connMode === 'vpn' || acc.connMode === 'tunnel' || acc.connMode === 'direct') return acc.connMode;
  return (acc.proxy && acc.proxy.enabled && acc.proxy.host) ? 'custom' : 'direct';
}
/* Proxy efektif akun: proxy / proxy sendiri, atau null kalau
 * akun itu langsung / VPN sistem. Dipakai kartu / tab / address bar
 * dan saat membuka tab (openViewer). */
function effectiveProxyOf(acc) {
  if (!acc) return null;
  if (!proxyAllowedForAccount(acc)) return null; /* v1.5.41: proxy sesi non-AI tidak pernah dipasang */
  if (!isUserOn(acc)) return null; /* v1.5.58: proxy tersimpan tidak dipasang sebelum user klik ON sendiri */
  const mode = connModeOf(acc);
  if (mode === 'free' && acc.freeProxy && acc.freeProxy.host) {
    return { enabled: true, type: acc.freeProxy.type || 'http', host: acc.freeProxy.host, port: acc.freeProxy.port, country: acc.freeProxy.country || '', countryName: acc.freeProxy.countryName || '', region: acc.freeProxy.region || '', city: acc.freeProxy.city || '', exitIp: acc.freeProxy.exitIp || '', free: true };
  }
  if (mode === 'tunnel' && acc.tunnelProxy && acc.tunnelProxy.host) {
    return { enabled: true, type: 'socks5', host: acc.tunnelProxy.host, port: acc.tunnelProxy.port, country: acc.tunnelProxy.country || '', countryName: acc.tunnelProxy.countryName || '', region: acc.tunnelProxy.region || '', city: acc.tunnelProxy.city || '', exitIp: acc.tunnelProxy.exitIp || '', tunnel: true };
  }
  if (mode === 'custom' && acc.proxy && acc.proxy.enabled && acc.proxy.host) return acc.proxy;
  return null;
}
/* Proxy akun: kembalikan objek proxy kalau proxy akun ini NYALA
 * (proxy atau proxy sendiri), kalau tidak kembalikan null.
 * Dipakai untuk membedakan tampilan kartu / tab / address bar
 * akun ber-proxy. */
/* v1.5.20 (user: proxy yang dinyalakan/dimatikan harus tetap
 * meski AkunHub ditutup dan laptop dimatikan; pas dibuka lagi
 * proxy tetap jalan ON, tidak berubah kecuali user sendiri
 * ganti/matiin): pilihan ON/OFF user disimpan EKSPLISIT per
 * akun di acc.connDesired {on, mode, provider, country,
 * region} di accounts.json terenkripsi yang sama — jadi
 * selamat dari tutup aplikasi, restart, dan laptop mati.
 * Keadaan TERBUKTI (pill ON hijau) tetap terpisah di
 * acc.vpnVerify: pilihan ON tersimpan tidak pernah disebut ON
 * sebelum IP keluar terbukti lagi sesudah aplikasi dibuka.
 * Gagal memulihkan TIDAK menghapus pilihan ON (dulu kegagalan
 * mengubah connMode jadi 'direct' sehingga pilihan user hilang
 * diam-diam); akun tetap OFF jujur + alasan asli dan dicoba
 * lagi otomatis. Hanya user yang mematikan (pill/panel/menu/
 * centang banyak/modal Edit) yang mengubah pilihan jadi OFF.
 * Akun lama tanpa connDesired: mode koneksi tersimpannya
 * dianggap pilihan terakhirnya (free/custom/tunnel/vpn = ON,
 * direct = OFF), jadi akun yang sedang ON sebelum update ini
 * ikut dipulihkan sendiri. */
function connDesiredOf(acc) {
  if (!acc) return { on: false, mode: 'direct', provider: 'bawaan', country: '', region: '' };
  if (!proxyAllowedForAccount(acc)) return { on: false, mode: 'direct', provider: 'bawaan', country: '', region: '' }; /* v1.5.41: ON lama non-AI diabaikan */
  const d = (acc.connDesired && typeof acc.connDesired === 'object') ? acc.connDesired : null;
  if (d && typeof d.on === 'boolean') {
    /* v1.5.58: ON warisan/auto-connect lama (tanpa tanda user klik
     * sendiri) bukan pilihan user — dianggap OFF, klik ON untuk nyala. */
    if (d.on && d.manual !== true) return { on: false, mode: 'direct', provider: d.provider || 'bawaan', country: d.country || '', region: d.region || '' };
    return {
      on: d.on,
      mode: ['free', 'custom', 'tunnel', 'vpn'].includes(d.mode) ? d.mode : (d.on ? 'free' : 'direct'),
      provider: d.provider || (d.mode === 'tunnel' ? 'tunnel' : 'bawaan'),
      country: d.country || '', region: d.region || '',
    };
  }
  const mode = connModeOf(acc);
  /* v1.5.58: akun lama tanpa pilihan eksplisit user = OFF walau
   * mode tersimpannya free/custom/tunnel/vpn. */
  if (mode === 'direct' || true) return { on: false, mode: 'direct', provider: 'bawaan', country: (acc.freeProxy && acc.freeProxy.country) || acc.freeCountry || '', region: '' };
  const place = (typeof savedPlaceOf === 'function') ? savedPlaceOf(acc) : { country: '', region: '' };
  return {
    on: true, mode,
    provider: mode === 'tunnel' ? 'tunnel' : (mode === 'vpn' ? vpnProviderOf(acc) : 'bawaan'),
    country: place.country || (acc.freeProxy && acc.freeProxy.country) || acc.freeCountry || '',
    region: place.region || '',
  };
}
function setConnDesired(acc, on, mode, provider, country, region, opts) {
  if (!acc) return;
  if (!proxyAllowedForAccount(acc)) { on = false; mode = 'direct'; } /* v1.5.41: non-AI tidak bisa dinyalakan lagi dari jalur mana pun */
  acc.connDesired = {
    on: !!on,
    mode: on ? (mode || 'free') : 'direct',
    provider: provider || (mode === 'tunnel' ? 'tunnel' : 'bawaan'),
    country: country || '', region: region || '',
    /* v1.5.49 AKAR OFF membingungkan: dulu OFF warisan (akun baru
     * dibuat / edit nama disimpan dengan mode direct bawaan form)
     * tertulis persis seperti OFF yang user tekan sendiri, lalu
     * dianggap OFF manual selamanya — akun Muse/AI tidak pernah
     * auto-ON saat dibuka, pill merah OFF, halaman putih. Sekarang
     * hanya OFF yang benar-benar user tekan (pill/panel/menu/pool/
     * ganti mode di Edit) yang ditandai manual:true. OFF lama tanpa
     * tanda ini = belum pernah memilih, wajib auto-ON saat dibuka. */
    manual: !!((opts && opts.manual) || (on && acc.connDesired && acc.connDesired.on === true && acc.connDesired.manual === true)), /* v1.5.58: tanda user klik ON tidak hilang oleh aktivasi internal */
    at: Date.now(),
  };
}
/* v1.5.27 (user: "proxy/VPN jangan mati kecuali dimatikan"):
 * pilihan ON tersimpan permanen — putus/proxy mati/restart
 * aplikasi/laptop nyala lagi wajib nyambung lagi otomatis ke
 * negara tersedia (US/Kanada dulu) IP beda, dicoba terus tanpa
 * batas berhenti (jeda ringan membesar, langsung coba lagi
 * saat jaringan kembali), tidak boleh menyerah jadi OFF
 * sendiri. Satu-satunya yang mematikan: user menekan OFF —
 * dan OFF manual itu TETAP mati, tidak dinyalakan lagi sendiri
 * oleh penjaga/watchdog/gerbang masuk/pemulihan proxy mati,
 * termasuk akun Muse (menggantikan kunci lama Muse selalu
 * dinyalakan lagi). Akun Muse yang belum pernah memilih
 * tetap dijaga nyala seperti sebelumnya. */
function hasExplicitConnChoice(acc) {
  return !!(acc && acc.connDesired && typeof acc.connDesired === 'object' && typeof acc.connDesired.on === 'boolean');
}
/* v1.5.58: ON hanya sah kalau user sendiri yang klik ON
 * (manual:true). Pilihan itu tersimpan per akun; akun yang belum
 * pernah di-ON user tetap OFF dan tidak dinyalakan sendiri. */
function isUserOn(acc) {
  return hasExplicitConnChoice(acc) && acc.connDesired.on === true && acc.connDesired.manual === true;
}
function isManualOff(acc) {
  /* v1.5.49: hanya OFF bertanda manual (user sendiri menekan OFF
   * di v1.5.49+) yang dihormati selamanya. OFF warisan tanpa tanda
   * (akun baru/edit nama versi lama) bukan pilihan user. */
  return hasExplicitConnChoice(acc) && acc.connDesired.on === false && acc.connDesired.manual === true;
}
function proxyOfAccount(accId) {
  const a = accounts.find((x) => x.id === accId);
  return effectiveProxyOf(a);
}
function proxyLabel(px) {
  /* Proxy: negara DIDETEKSI dari IP keluar saat proxy diuji
   * (ip-api.com), jadi labelnya hasil cek nyata. Proxy SENDIRI:
   * negara = label yang dipilih user (AkunHub tidak mengecek IP
   * server proxy sendiri). Kalau belum ada, "Negara belum dipilih". */
  if (!px) return '';
  const place = px.countryName ? px.countryName + (px.region ? ' — ' + px.region : '') : 'Negara belum dipilih';
  return (px.free ? 'Proxy • ' : 'Proxy • ') + place;
}
/* v1.3.0: negara & wilayah VPN pilihan per akun (menu konteks kartu).
 * Tersimpan di acc.vpnCountry (kode ISO) + acc.vpnRegion; jalur
 * nyatanya proxy terverifikasi per negara/wilayah, VPN Sistem
 * tetap aplikasi VPN Windows (bukan VPN bawaan AkunHub). */
/* Pilihan VPN (v1.3.0): awalnya BAWAAN AkunHub.
 * - bawaan: jalur bawaan aplikasi yang benar-benar jalan tanpa akun
 *   = proxy terverifikasi kesehatan per negara/wilayah.
 *   Jujur: ini proxy terverifikasi, bukan tunnel VPN bawaan dan
 *   AkunHub tidak punya server VPN sendiri.
 * - urban/proton/windscribe: VPN pihak ketiga. Tidak bisa
 *   dibundel/dijalankan dari dalam AkunHub (tidak ada API/config
 *   publik), jadi jalur bersihnya: mode VPN Sistem + aplikasi resmi
 *   user; negara/wilayah pilihan disimpan per provider di sini dan
 *   dipilih sama di aplikasi itu. Urban tanpa akun di
 *   Windows/ekstensi; Proton/Windscribe butuh akun + aplikasi. */
/* v1.3.8: daftar negara bisa vs berbayar per provider, dicek
 * 17 Des 2026 dari halaman resmi/dokumentasi provider (Urban FAQ +
 * halaman produk, Proton support/plans, Windscribe pricing, Privado
 * freevpn, hide.me help, TunnelBear pricing, Hotspot Shield plans).
 * free = negara yang memang bisa (Bisa), paid = negara di
 * jaringan berbayarnya (Berbayar), di luar itu Tidak bisa. Atlas VPN
 * TIDAK dimasukkan: layanannya tutup 24 Apr 2024. Ketersediaan akhir
 * tetap mengikuti aplikasi resmi provider. */
const VPN_FREE_CHECKED = '17 Des 2026';
const VPN_PROVIDERS = {
  bawaan: { label: 'Bawaan AkunHub', url: '', note: 'Bawaan AkunHub: langsung jalan tanpa akun lewat <b>proxy terverifikasi</b> (diuji hidup, negara/wilayah dicek dari IP keluar) untuk akun ini saja. Jujur: ini jalur bawaan aplikasi, bukan tunnel VPN dan AkunHub tidak punya server VPN sendiri. Tanda negara: \u25cf Tersedia = terbukti hidup saat dicek, \u2715 Tidak tersedia = teruji gagal/tidak ada kandidat, \u25d0 Mengecek\u2026 = belum diuji.', apply: 'Pakai negara ini (bawaan, proxy terverifikasi)' },
  tunnel: { label: 'VPN Bawaan', url: '', note: 'VPN Bawaan: <b>tunnel WireGuard beneran di dalam AkunHub</b> (komponen tunnel dibundel di aplikasi, terhubung ke Cloudflare WARP, registrasi perangkat otomatis sekali) — <b>tanpa unduh aplikasi VPN ke laptop</b>. Sama kayak proxy: nyalakan <b>satuan per akun</b> atau <b>banyak sekaligus</b> (centang 39 dari 40, yang tidak dicentang tidak diubah), semua layanan AI. Batas jujur: <b>negara keluar tidak bisa dipilih</b> — keluar di server terdekat dari lokasimu dan pill menampilkan negara aslinya sesudah IP terbukti; semua akun VPN Bawaan <b>berbagi IP keluar yang sama</b> (satu tunnel melayani semua, jadi ringan). Mau negara/IP beda tiap akun: pakai Proxy Bawaan. Klien tunnel ini tidak resmi Cloudflare.', apply: 'Nyalakan VPN Bawaan (tunnel di dalam AkunHub, tanpa unduh)' },
  urban: { label: 'Urban VPN', url: 'https://www.urban-vpn.com/', installUrl: 'https://www.urban-vpn.com/free-products/free-windows-vpn/', installHint: 'tanpa akun — baca kebijakan privasinya dulu', free: 'DZ AR AU AT BY BE BO BR BG CA CL CN CO CR HR CY CZ DK EC EG EE FI FR DE GR GT HN HK HU IS IN ID IE IL IT JP JO KZ KG LV LT LU MY MT MX MN MA NL NZ NI NO PK PA PY PE PH PL PT PR QA RO RU SA RS SG SK SI ZA KR ES SE CH TW TH TR AE UA GB US UY VE VN'.split(' '), paid: [], note: 'Urban VPN (aplikasi Windows, bukan ekstensi Chrome): tanpa akun, negara bertanda \u25cf Tersedia di daftar ini memang bisa di Urban (82 negara, dicek ' + VPN_FREE_CHECKED + '); di luar daftar itu \u2715 Tidak tersedia di Urban. Tidak bisa dibundel ke AkunHub: akun ini mode VPN Sistem, negara yang sama dipilih di aplikasi Urban. Baca kebijakan privasinya — modelnya terkait pengumpulan data/peer.', apply: 'Pakai Urban VPN (mode VPN Sistem + situs resmi di tab akun ini)' },
  proton: { label: 'Proton VPN', url: 'https://protonvpn.com/free-vpn', installUrl: 'https://protonvpn.com/free-vpn/windows', installHint: 'butuh akun Proton', autoPick: true, free: 'US CA MX NL PL RO NO CH JP SG'.split(' '), paid: 'AF AL DZ AD AO AR AU AT AZ BH BD BY BE BZ BO BA BR BG KH CM CL CO CR HR CY CZ DK DO EC EG EE FI FR GE DE GH GR GT HK HU IS IN ID IQ IE IL IT JM JO KZ KE LV LB LT LU MY MT MU MD ME MA MM NP NZ NG MK OM PK PA PY PE PH PT QA RS SK SI ZA ES LK SE TW TH TN TR AE GB UY UZ VE VN'.split(' '), note: 'Proton VPN: butuh akun + aplikasi Proton. Negara pilihannya 10 (\u25cf Tersedia) tapi <b>negara tidak bisa dipilih sendiri</b> — aplikasi Proton yang memilih servernya; negara lain di jaringannya \u{1F4B2} Berbayar (Plus). Dicek ' + VPN_FREE_CHECKED + '. Tidak bisa dibundel: akun ini mode VPN Sistem.', apply: 'Pakai Proton VPN (mode VPN Sistem + situs resmi di tab akun ini)' },
  windscribe: { label: 'Windscribe', url: 'https://windscribe.com/', installUrl: 'https://windscribe.com/features/windows', installHint: 'butuh akun Windscribe', free: 'US CA GB HK FR DE NL CH NO RO'.split(' '), paid: 'IE JP KR SG AU NZ IN BR ZA AL MD MK TN AZ VN DK IT ES PT BE AT CZ SK HU PL FI SE IS EE LV LT HR SI RS BG GR TR IL AE MX AR CL CO PE'.split(' '), note: 'Windscribe: butuh akun (2 GB/bulan, 10 GB kalau email dikonfirmasi) + aplikasi Windscribe. Negara \u25cf Tersedia = 10 negara yang bisa dipilih; negara lain di jaringannya \u{1F4B2} Berbayar. Dicek ' + VPN_FREE_CHECKED + '. Tidak bisa dibundel: akun ini mode VPN Sistem, negara/kota yang sama dipilih di aplikasi Windscribe.', apply: 'Pakai Windscribe (mode VPN Sistem + situs resmi di tab akun ini)' },
  privado: { label: 'PrivadoVPN', url: 'https://privadovpn.com/freevpn/', installUrl: 'https://privadovpn.com/freevpn/', installHint: 'butuh akun (10 GB/30 hari)', free: 'AR BR CA FR DE MX NL CH GB US'.split(' '), paid: 'AL AT AU BE BG CZ DK ES FI GR HK HU ID IE IL IN IS IT JP KR LV MY NO NZ PH PL PT RO RS RU SE SG SI SK TH TR TW UA ZA'.split(' '), note: 'PrivadoVPN: butuh akun, 10 GB/30 hari, 1 perangkat. Negara \u25cf Tersedia = 10 negara pilihannya (13 lokasi); negara lain di jaringannya \u{1F4B2} Berbayar. Dicek ' + VPN_FREE_CHECKED + ' dari privadovpn.com/freevpn. Tidak bisa dibundel: akun ini mode VPN Sistem, negara yang sama dipilih di aplikasi PrivadoVPN.', apply: 'Pakai PrivadoVPN (mode VPN Sistem + situs resmi di tab akun ini)' },
  hideme: { label: 'hide.me', url: 'https://hide.me/', installUrl: 'https://hide.me/en/latest/windows', installHint: 'tanpa daftar, 1 perangkat', free: 'FI CH US GB FR NL DE'.split(' '), paid: 'AL AR AT BE BR BG CA HR CY CZ DK EE GR HU IS IE IT LV LT LU MD NO PL PT RO RS SK SI ES SE TR UA AU NZ HK JP MY PH SG KR TW TH AE VN ZA MA BD KH ID'.split(' '), note: 'hide.me: tanpa daftar, data tidak dibatasi, 1 perangkat. Negara \u25cf Tersedia = lokasinya; negara lain di jaringannya \u{1F4B2} Berbayar. Dicek ' + VPN_FREE_CHECKED + ' dari dokumentasi hide.me. Tidak bisa dibundel: akun ini mode VPN Sistem, negara yang sama dipilih di aplikasi hide.me.', apply: 'Pakai hide.me (mode VPN Sistem + situs resmi di tab akun ini)' },
  tunnelbear: { label: 'TunnelBear', url: 'https://www.tunnelbear.com/', installUrl: 'https://www.tunnelbear.com/download', installHint: 'butuh akun (2 GB/bulan)', autoPick: true, free: [], paid: 'AR AU AT BE BG BR CA CL CO CR HR CZ DK FI FR DE GR HK HU ID IE IT JP KR LV LT LU MY MX NL NZ NO PH PL PT RO SG SK ES SE CH TW TH GB US VN KE NG ZA'.split(' '), note: 'TunnelBear: 2 GB/bulan, tapi <b>negara tidak bisa dipilih</b> di paketnya — aplikasi memilih server tercepat; memilih negara/kota \u{1F4B2} Berbayar (Unlimited). Jadi semua negara di daftar bertanda Berbayar untuk dipilih. Dicek ' + VPN_FREE_CHECKED + '. Tidak bisa dibundel: akun ini mode VPN Sistem.', apply: 'Pakai TunnelBear (mode VPN Sistem + situs resmi di tab akun ini)' },
  hotspot: { label: 'Hotspot Shield Basic', url: 'https://www.hotspotshield.com/free-vpn/', installUrl: 'https://www.hotspotshield.com/free-vpn/', installHint: 'beriklan, 1 perangkat', autoPick: true, free: ['US'], paid: 'GB SG DE HK AE ES FR BR CA AU JP NL CH IT MX IN KR TW'.split(' '), note: 'Hotspot Shield Basic: beriklan, 1 perangkat, hanya lokasi Amerika Serikat dan <b>tidak bisa memilih lokasi</b>; negara lain \u{1F4B2} Berbayar (Premium). Dicek ' + VPN_FREE_CHECKED + '. Tidak bisa dibundel: akun ini mode VPN Sistem.', apply: 'Pakai Hotspot Shield Basic (mode VPN Sistem + situs resmi di tab akun ini)' },
};
/* v1.5.22 (user: "semua vpn yg ada dsitu"): cara pasang
 * SEMUA pilihan di panel, bukan Urban saja. Bawaan/VPN Bawaan
 * tidak perlu dipasang; tujuh provider lain aplikasi Windows
 * resmi yang dibuka di tab akun ini. Langkahnya jujur per
 * provider: akun/quota/batas negara otomatis tidak disamakan,
 * dan provider laptop tetap VPN seluruh Windows (IP sama). */
const VPN_INSTALL_GUIDES = {
  bawaan: { noInstall: true, account: 'Tidak perlu akun dan tidak ada yang diunduh.', connect: 'Klik negara tersedia di panel ini (US, Kanada dulu) — sekali klik langsung pindah + nyala, tanpa tombol tambahan.', limit: 'Ini proxy terverifikasi per akun, bukan tunnel VPN; IP keluar tiap akun diusahakan beda-beda.' },
  tunnel: { noInstall: true, account: 'Tidak perlu akun dan tidak ada yang diunduh; komponen tunnel sudah di dalam AkunHub.', connect: 'Klik <b>Nyalakan VPN Bawaan</b> di panel ini.', limit: 'Negara keluar server terdekat dan tidak bisa dipilih; semua akun VPN Bawaan berbagi IP keluar yang sama. Klien tunnel ini tidak resmi Cloudflare.' },
  urban: { domain: 'urban-vpn.com', account: 'Tanpa akun. Baca kebijakan privasinya dulu sebelum memasang.', connect: 'Buka Urban VPN, pilih <b>{country}</b>, lalu klik <b>Connect</b> sampai tertulis Connected.', limit: 'Negara di luar daftar ● Tersedia tidak tersedia di Urban.' },
  proton: { domain: 'protonvpn.com', account: 'Butuh akun Proton; daftar/masuk hanya di halaman atau aplikasi resminya. AkunHub tidak menyimpan passwordmu.', connect: 'Masuk di aplikasi Proton VPN lalu klik <b>Quick Connect</b>. Paket tanpa biaya memilih server sendiri dari 10 negara; <b>{country}</b> tidak bisa dipaksa tepat.', limit: 'Memilih negara/kota sendiri adalah fitur Berbayar. AkunHub hanya hijau kalau IP keluar benar-benar negara pilihan; kalau tidak cocok tetap OFF/alasan aslinya tampil.' },
  windscribe: { domain: 'windscribe.com', account: 'Butuh akun Windscribe; daftar/masuk hanya di halaman atau aplikasi resminya. Kuotanya 2 GB/bulan, atau 10 GB kalau email dikonfirmasi.', connect: 'Masuk di aplikasi Windscribe, pilih <b>{country}</b> dan kota yang tersedia, lalu klik tombol <b>Connect</b> sampai Connected.', limit: 'Negara di luar daftar ● Tersedia adalah Berbayar. Kalau firewall Windscribe menyala dan internet terblokir saat VPN mati, matikan firewall itu di aplikasi Windscribe.' },
  privado: { domain: 'privadovpn.com', account: 'Butuh akun PrivadoVPN; daftar/masuk hanya di halaman atau aplikasi resminya. Batasnya 10 GB/30 hari untuk 1 perangkat.', connect: 'Masuk di aplikasi PrivadoVPN, pilih <b>{country}</b>, lalu klik <b>Connect</b> sampai Connected.', limit: 'Negara di luar daftar ● Tersedia adalah Berbayar.' },
  hideme: { domain: 'hide.me', account: 'Tanpa daftar untuk paket dasarnya, batas 1 perangkat.', connect: 'Buka hide.me, pilih <b>{country}</b> dari lokasi yang tersedia, lalu klik <b>Connect</b> sampai Connected.', limit: 'Negara di luar daftar ● Tersedia adalah Berbayar.' },
  tunnelbear: { domain: 'tunnelbear.com', account: 'Butuh akun TunnelBear; daftar/masuk hanya di halaman atau aplikasi resminya. Kuotanya 2 GB/bulan.', connect: 'Masuk di aplikasi TunnelBear lalu klik <b>Connect</b>. Paket tanpa biaya memilih server tercepat sendiri; <b>{country}</b> tidak bisa dipaksa tepat.', limit: 'Memilih negara/kota sendiri adalah fitur Berbayar. AkunHub hanya hijau kalau IP keluar benar-benar negara pilihan; kalau tidak cocok tetap OFF/alasan aslinya tampil.' },
  hotspot: { domain: 'hotspotshield.com', account: 'Hotspot Shield Basic beriklan dan batas 1 perangkat; masuk/daftar hanya bila aplikasi resminya memintanya.', connect: 'Buka Hotspot Shield lalu klik <b>Connect</b>. Basic hanya keluar di Amerika Serikat dan lokasinya tidak bisa dipilih; <b>{country}</b> selain Amerika Serikat tidak bisa dipaksa.', limit: 'Negara lain adalah Berbayar (Premium). AkunHub hanya hijau kalau IP keluar benar-benar negara pilihan; kalau tidak cocok tetap OFF/alasan aslinya tampil.' },
};
function vpnInstallGuideSteps(provider, wantedCountry) {
  const prov = VPN_PROVIDERS[provider];
  const guide = VPN_INSTALL_GUIDES[provider];
  if (!prov || !guide) return [];
  const country = esc(wantedCountry || 'negara pilihanmu');
  const connect = guide.connect.replace('{country}', country);
  if (guide.noInstall) return [
    '<b>Cara pakai ' + esc(prov.label) + ':</b> ' + guide.account,
    connect,
    'Pill jadi <b>ON</b> hijau hanya sesudah IP keluar akun ini terbukti. ' + guide.limit,
  ];
  return [
    '<b>Cara pasang ' + esc(prov.label) + ':</b> klik tombol di atas — halaman resmi <b>' + esc(guide.domain) + '</b> dibuka di tab akun ini di dalam AkunHub, <b>bukan ekstensi Chrome</b> (ekstensi tidak bisa dipasang di AkunHub).',
    'Di halaman resmi itu klik <b>Download</b> untuk <b>aplikasi Windows</b>, pilih folder simpan, lalu jalankan file installer <b>.exe/.msi yang baru terunduh</b> dan pasang seperti aplikasi Windows biasa. Setujui permintaan izin Windows hanya kalau nama aplikasinya memang ' + esc(prov.label) + '. Sudah terpasang? Lewati langkah ini. AkunHub tidak memasang apa pun diam-diam.',
    guide.account,
    connect + ' Jangan nyalakan dua VPN bersamaan (mis. Urban + Windscribe) — matikan/disconnect yang lain dulu.',
    'Balik ke AkunHub, klik <b>Nyalakan VPN</b> di panel ini — pill jadi ON hijau hanya sesudah IP keluar terbukti negara pilihan.',
    'Jujur: ' + esc(prov.label) + ' adalah VPN <b>seluruh Windows</b> — semua akun berbagi IP keluar yang sama, bukan per akun. ' + guide.limit + ' Mau banyak akun ON barengan dengan IP beda-beda, pakai <b>Proxy Bawaan</b> (centang banyak di modal VPN per akun).',
  ];
}
/* Tanda negara per provider (v1.3.8): Tersedia / Berbayar / Tidak tersedia,
 * sereal daftar provider itu — tidak dikarang. Bawaan memakai
 * hasil uji hidup (Tersedia/Tidak tersedia/Mengecek). */
/* v1.5.20 (daftar user 20 Des 2026): Muse tersedia di 50
 * negara + Hong Kong. Urutan prioritas proxy/VPN: US pertama,
 * lalu daftar ini, negara lain sesudahnya bertanda Muse tidak
 * tersedia. Labelnya "Muse tersedia" saja (user 20 Des:
 * "muse tersedia aja , jgn negara muse"). */
const MUSE_COUNTRIES = 'US CA BR MX IN IL JP KR SG TW AU NZ SA BH KW OM QA AE AT NL BE BG CZ DK EE FI HU GB IE IS IT DE HR LV LI LT LU MT NO PL PT FR RO CY SK SI ES SE CH GR HK'.split(' '); /* v1.5.25 user: US paling atas, Kanada prioritas tinggi berikutnya, lalu Muse tersedia lain */
const MUSE_COUNTRY_SET = new Set(MUSE_COUNTRIES);
function isMuseCountry(code) { return MUSE_COUNTRY_SET.has(code); }
function museCountryTag(code) {
  if (code === 'US') return ' \u2605 Tersedia \u2022 prioritas';
  if (code === 'CA') return ' \u25cf Tersedia \u2022 prioritas berikutnya';
  return isMuseCountry(code) ? ' \u25cf Tersedia' : ' \u2715 Tidak tersedia';
}
function countriesByMusePriority() {
  return [...(window.COUNTRIES || [])].sort((a, b) => {
    const ia = MUSE_COUNTRIES.indexOf(a.code); const ib = MUSE_COUNTRIES.indexOf(b.code);
    if (ia !== -1 || ib !== -1) return (ia === -1 ? 999 : ia) - (ib === -1 ? 999 : ib);
    return a.name.localeCompare(b.name, 'id');
  });
}
function vpnCountryMark(provider, code) {
  if (provider === 'tunnel') return '◐ Negara keluar server terdekat (tidak bisa dipilih)';
  if (!code) return provider === 'bawaan' ? availMark(availOf(provider, '', '')) : '\u25cf Tersedia (negara mana saja)';
  if (provider === 'bawaan') {
    const s = availCountryOf(provider, code);
    return s === 'available' ? '\u25cf Tersedia' : (s === 'unavailable' ? '\u2715 Tidak tersedia' : '\u25d0 Mengecek\u2026');
  }
  const p = VPN_PROVIDERS[provider];
  if (!p) return '\u2715 Tidak tersedia';
  if ((p.free || []).includes(code)) return '\u25cf Tersedia' + (p.autoPick ? ' (dipilih aplikasi)' : '');
  if ((p.paid || []).includes(code)) return '\u{1F4B2} Berbayar';
  return '\u2715 Tidak tersedia';
}
function vpnCountryUsable(provider, code) {
  if (provider === 'bawaan' || provider === 'tunnel' || !code) return true;
  const p = VPN_PROVIDERS[provider];
  if (!p) return false;
  if (p.autoPick) return true; /* aplikasi yang memilih; pilihan di sini hanya catatan */
  return (p.free || []).includes(code);
}
/* Tanda KOTA (perbaikan pratinjau v1.3.8): tanda Bisa/Berbayar/Tidak
 * bisa pihak ketiga adalah tanda NEGARA dari daftar provider,
 * TIDAK boleh diwariskan ke tiap kota (Urban+Indonesia bukan berarti
 * Aceh/Bali/dst tanpa biaya). Kota pihak ketiga hanya label keinginan
 * user; kota akhir dipilih di aplikasi resmi provider, jadi tandanya
 * netral ◐. "Kota mana saja" tetap tanda negara. Bawaan tidak berubah:
 * tanda kota dari uji hidup per kota. */
const VPN_CITY_MARK_THIRD = '◐ Kota dipilih di aplikasi VPN-nya';
function vpnCityMark(provider, countryCode, r) {
  if (provider === 'tunnel') return '◐ Kota keluar server terdekat (tidak bisa dipilih)';
  if (provider !== 'bawaan') return VPN_CITY_MARK_THIRD;
  const exact = availOf(provider, countryCode, r);
  return exact === 'unchecked' ? '◐ Kota dicek saat ON' : availMark(exact);
}
function vpnProviderOf(acc) {
  return (acc && VPN_PROVIDERS[acc.vpnProvider]) ? acc.vpnProvider : 'bawaan';
}
function vpnPlaceEntry(acc, provider) {
  if (!acc) return { country: '', region: '' };
  if (!acc.vpnPlaces || typeof acc.vpnPlaces !== 'object') acc.vpnPlaces = {};
  if (!acc.vpnPlaces.bawaan && (acc.vpnCountry || acc.vpnRegion)) {
    acc.vpnPlaces.bawaan = { country: acc.vpnCountry || '', region: acc.vpnRegion || '' };
  }
  if (!acc.vpnPlaces[provider]) acc.vpnPlaces[provider] = { country: '', region: '' };
  return acc.vpnPlaces[provider];
}
function vpnPlaceOf(acc, provider) {
  const entry = vpnPlaceEntry(acc, provider || vpnProviderOf(acc));
  if (!entry.country) return '';
  const c = (window.COUNTRIES || []).find((x) => x.code === entry.country);
  const name = c ? c.name : entry.country;
  return name + (entry.region ? ' — ' + entry.region : '');
}
/* ---------------- VPN Semua Akun (v1.3.8) ----------------
 * User: VPN untuk KESELURUHAN akun, versi tanpa biaya, bisa memilih VPN
 * apa yang dipakai + negara dan kota/wilayah mana. Tiap negara
 * berbendera, ada tanda bisa/tidak: ● Tersedia hanya yang terbukti
 * bisa/hidup dan IP keluar cocok negara/kota saat dicek, ✕ Tidak
 * bisa yang teruji gagal/tidak ada kandidat, ◐ Mengecek… yang
 * belum diuji (sama untuk kota). Status aktif/mati jelas di tombol
 * atas dan semua tempat akun ditampilkan: "VPN AKTIF 🇮🇩 Indonesia —
 * Jakarta" atau "VPN MATI • Tanpa VPN".
 * - Bawaan AkunHub (awal/default): proxy terverifikasi
 *   diterapkan ke semua akun, IP keluar diverifikasi negara+kota.
 *   Jujur: bukan tunnel VPN, AkunHub tidak punya server VPN sendiri.
 * - Urban/Proton/Windscribe: VPN Sistem seluruh Windows,
 *   tidak dibundel/tidak dipasang diam-diam; opsi Install dari situs
 *   resmi, negara+kota yang sama dipilih di aplikasi itu. Ketersediaan
 *   negara di aplikasi pihak ketiga tidak bisa diuji dari AkunHub,
 *   jadi tandanya tetap ◐ Mengecek… — tidak dikarang Tersedia. */
let vpnAll = { provider: 'bawaan', places: {}, active: false, availability: {}, lastReport: '', appliedAt: '', proxy: { active: false, busy: false, swapping: false, country: '', region: '', city: '', exitIp: '', lastReport: '', lastCheckAt: 0 } };
function vpnAllNormalize(raw) {
  const out = { provider: 'bawaan', places: {}, active: false, availability: {}, lastReport: '', appliedAt: '', proxy: { active: false, busy: false, swapping: false, country: '', region: '', city: '', exitIp: '', lastReport: '', lastCheckAt: 0 } };
  if (!raw || typeof raw !== 'object') return out;
  if (VPN_PROVIDERS[raw.provider]) out.provider = raw.provider;
  if (raw.places && typeof raw.places === 'object') {
    Object.keys(VPN_PROVIDERS).forEach((k) => {
      const e = raw.places[k];
      if (e && typeof e === 'object') out.places[k] = { country: String(e.country || '').slice(0, 2).toUpperCase(), region: String(e.region || '').slice(0, 80) };
    });
  }
  out.active = raw.active === true;
  if (raw.verified && typeof raw.verified === 'object') out.verified = { at: Number(raw.verified.at) || 0, exitIp: String(raw.verified.exitIp || '').slice(0, 60), exitCountry: String(raw.verified.exitCountry || '').slice(0, 2).toUpperCase() };
  if (raw.availability && typeof raw.availability === 'object') out.availability = raw.availability;
  out.lastReport = String(raw.lastReport || '').slice(0, 500);
  out.appliedAt = String(raw.appliedAt || '');
  /* v1.5.20 koreksi user: VPS dibuang (salah sebut, maksudnya VPN) — daftar VPS lama tidak dibawa lagi. */
  if (raw.proxy && typeof raw.proxy === 'object') {
    out.proxy.active = raw.proxy.active === true;
    out.proxy.country = String(raw.proxy.country || '').slice(0, 2).toUpperCase();
    out.proxy.region = String(raw.proxy.region || '').slice(0, 80);
    out.proxy.city = String(raw.proxy.city || '').slice(0, 80);
    out.proxy.exitIp = String(raw.proxy.exitIp || '').slice(0, 60);
    out.proxy.lastReport = String(raw.proxy.lastReport || '').slice(0, 500);
  }
  return out;
}
function flagEmoji(code) {
  const c = String(code || '').trim().toUpperCase();
  if (!/^[A-Z]{2}$/.test(c)) return '🌐';
  return String.fromCodePoint(...[...c].map((ch) => 0x1F1E6 + ch.charCodeAt(0) - 65));
}
function countryNameOf(code) {
  const c = (window.COUNTRIES || []).find((x) => x.code === code);
  return c ? c.name : (code || '');
}
function placeFlagLabel(country, region) {
  if (!country) return 'Semua negara' + (region ? ' — ' + region : '');
  return countryNameOf(country) + ' (' + country + ')' + (region ? ' — ' + region : '');
}

/* v1.3.8 daftar negara/kota VPN custom berwarna: bendera emoji
 * tidak render di Windows (keluar huruf AF/ZA), jadi bendera
 * asli gambar lokal (assets/flags, flag-icons MIT) + nama +
 * kode + tanda berwarna + pencarian. Select asli disembunyikan
 * sebagai penyimpan nilai, semua handler lama tetap jalan. */
function flagImgHTML(code) {
  const c = String(code || '').trim().toLowerCase();
  if (!/^[a-z]{2}$/.test(c)) return '<span class="flag-globe" aria-hidden="true">🌐</span>';
  return '<img class="flag-img" src="assets/flags/' + c + '.svg" alt="" loading="lazy" decoding="async" />'; /* v1.5.40: logo lokal lazy+async */
}
/* v1.5.22 (user: "benderanya woy"): bendera negara asli tampil
 * di SEMUA tempat pill/modal/panel, jangan hilang — helper ini
 * dipakai baris panel, chip, status, Cek IP, ringkasan modal. */
function flagImgCls(code, cls) {
  return code ? flagImgHTML(code).replace('class="flag-img"', 'class="flag-img ' + cls + '"') : '';
}
function vpnMarkClass(mark) {
  if (/● Tersedia|● Available/.test(mark)) return 'mark-bisa';
  if (/Berbayar/.test(mark)) return 'mark-berbayar';
  if (/Tidak tersedia/.test(mark)) return 'mark-tidak';
  return 'mark-belum';
}
function pickerParseOption(o) {
  const text = o.textContent || '';
  const parts = text.split(' — ');
  const mark = parts.length > 1 ? parts.slice(1).join(' — ') : '';
  let name = parts[0].replace(/^[^A-Za-zÀ-ÿ]+/, '').trim();
  const codeMatch = name.match(/\(([A-Z]{2})\)\s*$/);
  const code = /^[A-Z]{2}$/.test(o.value) ? o.value : ((o.dataset && /^[A-Z]{2}$/.test(o.dataset.country || '')) ? o.dataset.country : (codeMatch ? codeMatch[1] : '')); /* wilayah/kota ikut bendera negaranya */
  if (codeMatch) name = name.replace(/\s*\([A-Z]{2}\)\s*$/, '');
  return { value: o.value, name: name || text, code, mark };
}
function refreshVpnPicker(sel) {
  if (!sel) return;
  let wrap = sel.parentElement.querySelector(':scope > .vpn-picker[data-for="' + sel.id + '"]');
  if (!wrap) {
    wrap = document.createElement('div');
    wrap.className = 'vpn-picker';
    wrap.dataset.for = sel.id;
    wrap.innerHTML = '<button type="button" class="vpn-picker-btn" aria-haspopup="listbox" aria-expanded="false"></button>'
      + '<div class="vpn-picker-panel" hidden><input type="text" class="vpn-picker-search" placeholder="🔎 Cari negara / kota…" aria-label="Cari" />'
      + '<div class="vpn-picker-list" role="listbox"></div></div>';
    sel.after(wrap);
    sel.classList.add('vpn-picker-native');
    const btn = wrap.querySelector('.vpn-picker-btn');
    const panel = wrap.querySelector('.vpn-picker-panel');
    const search = wrap.querySelector('.vpn-picker-search');
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      const open = panel.hidden;
      document.querySelectorAll('.vpn-picker-panel').forEach((p) => { p.hidden = true; });
      panel.hidden = !open;
      btn.setAttribute('aria-expanded', String(open));
      if (open) { search.value = ''; renderPickerList(); search.focus(); }
    });
    panel.addEventListener('click', (e) => e.stopPropagation());
    search.addEventListener('input', () => renderPickerList());
    document.addEventListener('click', () => { panel.hidden = true; btn.setAttribute('aria-expanded', 'false'); });
    /* v1.5.25 ringan: daftar picker dibangun sekali sebagai
     * string + satu delegasi klik (dulu createElement + listener
     * per baris, dibangun ulang tiap tanda ketersediaan berubah
     * = panel macet/scroll lompat). Negara Muse tersedia paling
     * atas (US, Kanada, lalu urutan prioritas), negara tempat Muse
     * tidak tersedia di bawahnya dengan kepala kelompok jelas. */
    wrap.querySelector('.vpn-picker-list').addEventListener('click', (e) => {
      const row = e.target.closest('[data-picker-value]');
      if (!row) return;
      sel.value = row.dataset.pickerValue;
      panel.hidden = true;
      btn.setAttribute('aria-expanded', 'false');
      sel.dispatchEvent(new Event('change', { bubbles: true }));
      refreshVpnPicker(sel);
    });
    function renderPickerList() {
      const q = search.value.trim().toLowerCase();
      const list = wrap.querySelector('.vpn-picker-list');
      const sig = sel.id + '|' + sel.value + '|' + q + '|' + [...sel.options].map((o) => o.value + ':' + o.textContent).join('|');
      if (wrap._listSig === sig && list.children.length) return; /* tidak gambar ulang kalau tidak berubah */
      wrap._listSig = sig;
      let html = ''; let group = '';
      [...sel.options].forEach((o) => {
        const it = pickerParseOption(o);
        if (q && !(it.name.toLowerCase().includes(q) || it.code.toLowerCase().includes(q))) return;
        if (sel.id === 'vpnPanelCountry' && /^[A-Z]{2}$/.test(o.value)) {
          const g = isMuseCountry(o.value) ? 'muse' : 'nonmuse';
          if (g !== group) {
            group = g;
            html += '<div class="vpn-picker-group ' + (g === 'muse' ? 'is-muse' : 'is-nonmuse') + '">'
              + (g === 'muse' ? '● Tersedia — US, Kanada dulu' : '✕ Tidak tersedia') + '</div>';
          }
        }
        html += '<button type="button" data-picker-value="' + esc(o.value) + '" class="vpn-picker-row ' + vpnMarkClass(it.mark) + (o.value === sel.value ? ' selected' : '') + '" title="' + esc(it.name + (it.code ? ' (' + it.code + ')' : '') + (it.mark ? ' — ' + it.mark : '')) + '">'
          + (it.code ? flagImgHTML(it.code) : '<span class="flag-city" aria-hidden="true">🏙️</span>')
          + '<span class="vpn-picker-name">' + esc(it.name) + '</span>'
          + (it.code ? '<span class="vpn-picker-code">' + esc(it.code) + '</span>' : '')
          + (it.mark ? '<span class="vpn-picker-mark ' + vpnMarkClass(it.mark) + '">' + esc(it.mark) + '</span>' : '')
          + '</button>';
      });
      list.innerHTML = html || '<div class="vpn-picker-empty">Tidak ketemu — coba kata lain.</div>';
    }
    wrap._renderPickerList = renderPickerList;
  }
  const cur = [...sel.options].find((o) => o.value === sel.value) || sel.options[0];
  const btn = wrap.querySelector('.vpn-picker-btn');
  if (cur) {
    const it = pickerParseOption(cur);
    btn.innerHTML = (it.code ? flagImgHTML(it.code) : '<span class="flag-city" aria-hidden="true">🏙️</span>')
      + '<span class="vpn-picker-name">' + esc(it.name) + '</span>'
      + (it.code ? '<span class="vpn-picker-code">' + esc(it.code) + '</span>' : '')
      + (it.mark ? '<span class="vpn-picker-mark ' + vpnMarkClass(it.mark) + '">' + esc(it.mark) + '</span>' : '')
      + '<span class="vpn-picker-chev" aria-hidden="true">▾</span>';
  }
  if (wrap._renderPickerList && !wrap.querySelector('.vpn-picker-panel').hidden) wrap._renderPickerList();
}
function refreshVpnPickers() {
  ['vpnAllCountry', 'vpnAllRegion', 'menuVpnCountry', 'menuVpnRegion', 'fFreeCountry', 'fProxyCountry', 'fProxyRegion']
    .forEach((id) => refreshVpnPicker(document.getElementById(id)));
}

function vpnAllEntry(provider) {
  const k = VPN_PROVIDERS[provider] ? provider : 'bawaan';
  if (!vpnAll.places[k]) vpnAll.places[k] = { country: '', region: '' };
  return vpnAll.places[k];
}
function availKey(provider, country, region) {
  return provider + '|' + (country || 'ALL') + '|' + (region || '');
}
const AVAIL_FRESH_MS = 15 * 60 * 1000; /* v1.5.40 ringan: bukti Tersedia segar 15 menit tidak dites ulang */
/* v1.5.19 AKURAT: vonis Tidak tersedia cepat kedaluwarsa (2
 * menit) supaya dicek ulang dengan kandidat segar, tidak
 * menempel 10 menit sesudah kegagalan sesaat. Tersedia tetap
 * 10 menit. */
const AVAIL_UNAVAIL_FRESH_MS = 5 * 60 * 1000; /* v1.5.40: vonis Tidak tersedia dicek ulang sesudah 5 menit, bukan 2 */
function availOf(provider, country, region) {
  const a = vpnAll.availability[availKey(provider, country, region)];
  if (!a || (a.status !== 'available' && a.status !== 'unavailable')) return 'unchecked';
  const at = Date.parse(a.at || '');
  const ttl = a.status === 'available' ? AVAIL_FRESH_MS : AVAIL_UNAVAIL_FRESH_MS;
  return (at && (Date.now() - at) < ttl) ? a.status : 'unchecked';
}
/* v1.5.19 (user: US ON proxy terbukti whoer Los Angeles tapi
 * label Tidak tersedia — tidak akurat): negara yang SEDANG ON
 * terbukti di akun mana pun (IP keluar terverifikasi negara
 * itu) WAJIB Tersedia. Bukti nyata mengalahkan hasil cek
 * kandidat mana pun. */
function provenOnCountry(code) {
  if (!code || typeof accounts === 'undefined' || !Array.isArray(accounts)) return false;
  return accounts.some((acc) => {
    const st = vpnStateOf(acc);
    return st.kind === 'on' && (st.exitCountry || '') === code;
  });
}
function markAvailProven(country, city, exitIp) {
  if (!country) return;
  setAvail('bawaan', country, '', 'available',
    (city || '') + (exitIp ? ' IP keluar ' + exitIp : '') + ' (terbukti ON di akun)');
}
/* Tanda negara: kunci negara persis, atau ikut ● Tersedia kalau
 * salah satu kotanya terbukti bisa (kota bisa = negara itu bisa). */
function availCountryOf(provider, country) {
  if (provider === 'bawaan' && provenOnCountry(country)) return 'available';
  const exact = availOf(provider, country, '');
  if (exact !== 'unchecked' || !country) return exact;
  const prefix = provider + '|' + country + '|';
  const hit = Object.keys(vpnAll.availability).some((k) => k.startsWith(prefix) && vpnAll.availability[k].status === 'available');
  return hit ? 'available' : 'unchecked';
}
function availMark(status) {
  if (status === 'available') return '● Tersedia';
  if (status === 'unavailable') return '✕ Tidak tersedia';
  return '◐ Mengecek…';
}
function setAvail(provider, country, region, status, detail) {
  vpnAll.availability[availKey(provider, country, region)] = { status, at: new Date().toISOString(), detail: String(detail || '').slice(0, 200) };
}
/* Label status keseluruhan: aktif/mati + bendera negara + kota. */
function vpnAllVerified() {
  const entry = vpnAllEntry(vpnAll.provider);
  const v = vpnAll.verified;
  return !!(vpnAll.active && v && v.at && (Date.now() - v.at) < VPN_VERIFY_FRESH_MS && (!entry.country || v.exitCountry === entry.country));
}
function vpnCountsPerAccount() {
  /* Semua layanan AI (Muse, ChatGPT, Gemini, Claude, Flow,
   * Suno, ElevenLabs, Dola, Manus, n8n, layanan AI custom),
   * bukan Muse saja. */
  const list = ((typeof accounts !== 'undefined' && Array.isArray(accounts)) ? accounts : [])
    .filter((acc) => proxyAllowedForAccount(acc));
  let on = 0;
  list.forEach((acc) => { if (vpnStateOf(acc).kind === 'on') on += 1; });
  return { on, off: list.length - on, total: list.length };
}
function vpnAllStatusLabel() {
  /* v1.5.12 (user: hilangkan BELUM AKTIF di banner atas, ON/OFF
   * saja; koreksi: sekali nyala hanya satu akun, tiap akun VPN
   * sendiri-sendiri): banner hanya hitungan ON/OFF per akun.
   * ON dihitung dari akun yang IP keluarnya terbukti negara
   * pilihannya sendiri; alasan gagal ada di pill/panel akun itu. */
  const c = vpnCountsPerAccount();
  return 'ON ' + c.on + ' • OFF ' + c.off;
}
function updateVpnAllButton() {
  const btn = $('#vpnAllBtn');
  if (!btn) return;
  const counts = vpnCountsPerAccount(); /* v1.5.14 ringan: hitung sekali, dulu 3x filter+cek status tiap segar */
  btn.textContent = '⬢ VPN per akun • ON ' + counts.on + ' • OFF ' + counts.off;
  btn.classList.toggle('vpn-on', counts.on > 0);
  btn.title = 'VPN tiap akun sendiri-sendiri di latar belakang AkunHub. Klik pill OFF di kartu akun untuk menyalakan akun itu saja lewat Bawaan (tanpa unduh aplikasi VPN); klik benderanya untuk memilih provider/negara/wilayah akun itu — boleh beda-beda tiap akun.';
  const st = $('#vpnAllStatus');
  if (st) {
    st.textContent = 'ON ' + counts.on + ' • OFF ' + counts.off;
    st.classList.toggle('on', counts.on > 0);
  }
  /* v1.4.5 status kanan atas Pengendali ikut berubah seketika. */
  if (typeof controllerVideoStatusRefresh === 'function') controllerVideoStatusRefresh();
}
/* v1.5.8 (user: "kan udah gw bilang suruh beneran aktif" — pill
 * ON Filipina tapi whoer masih Surabaya/Indonesia): ON hijau
 * HANYA sesudah IP keluar partisi akun itu terbukti negara
 * pilihan (cek nyata lewat IPC vpn:verify-exit). Belum terbukti
 * = CEK (amber) / BELUM AKTIF (merah lembut) + alasan asli,
 * tidak pernah hijau dari label saja. Bukti basi >10 menit
 * tidak dihitung; dicek ulang otomatis. */
const VPN_VERIFY_FRESH_MS = 20 * 60 * 1000; /* v1.5.40 ringan: bukti IP ON segar 20 menit; keeper baru tes jaringan lagi saat bukti stale >15 menit/gagal, ON tetap hanya sesudah IP terbukti */
const vpnVerifyInFlight = new Map();
function vpnWantedCountry(acc) {
  if (!acc) return '';
  const px = effectiveProxyOf(acc);
  if (px && px.tunnel) return ''; /* tunnel: negara tidak dipilih, ON = IP keluar terbukti apa adanya */
  if (px && px.free) return vpnPlaceEntry(acc, 'bawaan').country || px.country || '';
  if (px) return px.country || '';
  if (connModeOf(acc) === 'vpn') return vpnPlaceEntry(acc, vpnProviderOf(acc)).country || '';
  return '';
}
function vpnStateOf(acc) {
  if (!acc) return { kind: 'off' };
  if (!isUserOn(acc)) return { kind: 'off' }; /* v1.5.58: belum klik ON = OFF jelas, bukan Menyambung… */
  const mode = connModeOf(acc);
  const px = effectiveProxyOf(acc);
  const desired = connDesiredOf(acc);
  /* v1.5.20: pilihan ON tersimpan tapi jalur belum terbukti
   * (baru dibuka lagi / pemulihan gagal) = OFF jujur dengan
   * alasan aslinya, bukan OFF polos seolah user mematikan. */
  if (!px && mode !== 'vpn' && !desired.on) {
    /* v1.5.54 (user: semua kartu Muse OFF): akun Muse yang
     * connect-otomatisnya nyala dan tidak dimatikan manual
     * sedang dijaga penjaga nyala — statusnya Menyambung…,
     * bukan OFF merah polos seolah mati permanen. OFF merah
     * hanya OFF manual user / connect otomatis dimatikan. */
    return { kind: 'off' };
  }
  const wanted = vpnWantedCountry(acc) || (desired.on ? desired.country : '');
  const v = (acc.vpnVerify && typeof acc.vpnVerify === 'object') ? acc.vpnVerify : null;
  if (v && v.status === 'checking') return { kind: 'checking', wanted, verify: v };
  const fresh = !!(v && v.at && (Date.now() - v.at) < VPN_VERIFY_FRESH_MS);
  if (v && v.status === 'verified' && fresh && (!wanted || v.exitCountry === wanted)) {
    return { kind: 'on', wanted, verify: v, exitCountry: v.exitCountry || wanted };
  }
  if (v && v.status === 'failed' && fresh) return { kind: 'failed', wanted, verify: v };
  return { kind: 'checking', wanted, verify: v, stale: true };
}
function vpnFailReason(acc) {
  const st = vpnStateOf(acc);
  const v = st.verify || {};
  if (v.reason) return v.reason;
  if (v.exitCountry) return 'IP keluar masih ' + (v.exitCountryName || countryNameOf(v.exitCountry)) + (v.city ? ' (' + v.city + ')' : '') + ', pilihan ' + (st.wanted ? countryNameOf(st.wanted) : 'negara mana saja');
  return 'IP keluar belum terbukti negara pilihan';
}
/* Status VPN satu akun untuk kartu/tab/address bar: AKTIF hanya
 * yang terbukti; belum terbukti disebut apa adanya + alasannya. */
function accountVpnLabel(acc) {
  if (!acc) return 'OFF • Tanpa VPN';
  const st = vpnStateOf(acc);
  if (st.kind === 'off') return 'OFF • Tanpa VPN';
  const px = effectiveProxyOf(acc);
  const desiredLbl = connDesiredOf(acc);
  const providerLabel = px ? (px.tunnel ? 'VPN Bawaan (tunnel WireGuard di dalam AkunHub)' : (px.free ? 'Bawaan AkunHub (proxy terverifikasi)' : 'Proxy sendiri'))
    : (desiredLbl.on && desiredLbl.mode === 'tunnel' ? 'VPN Bawaan (tunnel WireGuard di dalam AkunHub)'
      : (desiredLbl.on && desiredLbl.mode === 'free' ? 'Bawaan AkunHub (proxy terverifikasi)'
        : (desiredLbl.on && desiredLbl.mode === 'custom' ? 'Proxy sendiri'
          : (VPN_PROVIDERS[vpnProviderOf(acc)].label + ' (VPN Sistem)'))));
  if (st.kind === 'on') {
    const v = st.verify || {};
    const code = px ? (px.tunnel ? 'TUNNEL' : (px.free ? 'BAWAAN' : 'PROXY')) : vpnProviderOf(acc).toUpperCase();
    return 'ON [VPN-ON: ' + code + '-' + (v.exitCountry || st.wanted || 'ALL') + '] '
      + placeFlagLabel(v.exitCountry || st.wanted, v.city || v.region || '')
      + ' • ' + providerLabel + (v.exitIp ? ' • IP keluar terverifikasi ' + v.exitIp : '')
      + (acc.vpnFallbackFrom ? ' • pengganti karena ' + VPN_PROVIDERS[acc.vpnFallbackFrom].label + ' belum terhubung' : '');
  }
  if (st.kind === 'checking') {
    return 'Menyambung lagi… mengecek IP keluar, pilihan ' + (st.wanted ? placeFlagLabel(st.wanted, '') : 'negara mana saja') + ' • ' + providerLabel + ' — pilihan ON tersimpan permanen, dicoba terus sampai terbukti; belum disebut ON sebelum IP keluar terbukti';
  }
  return 'Menyambung lagi… ' + vpnFailReason(acc) + ' • ' + providerLabel + ' — pilihan ON tidak dimatikan, dicoba lagi otomatis terus sampai nyala (matikan hanya lewat tombol OFF/Matikan)'
    + (connModeOf(acc) === 'vpn' ? ' • hubungkan aplikasi VPN-nya ke negara pilihan, AkunHub mengecek ulang otomatis' : '');
}
/* Cek IP keluar akun ini sekarang. fallback=true (jalur aktivasi):
 * VPN pihak ketiga yang IP-nya masih negara asal dicoba jalur
 * bersih berikutnya — Bawaan AkunHub negara pilihan yang sama,
 * diterapkan per akun dan diverifikasi lagi; gagal = tetap
 * BELUM AKTIF dengan alasan asli, tidak pura-pura ON. */
/* v1.5.13 PERFORMA: segarkan pill VPN akun INI saja (kartu +
 * address bar + banner hitungan), digabung per 200ms. Dulu tiap
 * cek IP me-render ulang SELURUH dashboard (semua kartu akun) +
 * tab strip dua kali — dengan 40 akun itu beban terbesar di
 * renderer. Klik pill hasil segar tetap jalan karena listener
 * kliknya di document (delegasi), bukan di elemen pill. */
const vpnUiRefreshQueue = new Set();
let vpnUiRefreshTimer = null;
/* v1.5.25 (user: sekali klik ganti, jangan macet): umpan balik
 * klik INSTAN — pill akun langsung berubah status pending
 * (titik amber berdenyut) begitu diklik, walau pencarian/
 * verifikasi IP jalan di belakang. ON hijau tetap hanya
 * sesudah IP keluar terbukti; gagal = OFF + alasan asli. */
const vpnPending = new Map(); /* accId -> label proses */
function setVpnPending(acc, label) {
  if (!acc) return;
  if (label) vpnPending.set(acc.id, label); else vpnPending.delete(acc.id);
  refreshAccountVpnUi(acc, true);
}
function refreshAccountVpnUi(acc, immediate) {
  if (!acc) return;
  vpnUiRefreshQueue.add(acc.id);
  if (immediate) {
    if (vpnUiRefreshTimer) { clearTimeout(vpnUiRefreshTimer); vpnUiRefreshTimer = null; }
  } else if (vpnUiRefreshTimer) return;
  const runRefresh = () => {
    vpnUiRefreshTimer = null;
    const ids = [...vpnUiRefreshQueue];
    vpnUiRefreshQueue.clear();
    ids.forEach((id) => {
      const a = accounts.find((x) => x.id === id);
      if (!a) return;
      document.querySelectorAll('[data-vpn-pill-toggle="' + id + '"]').forEach((btn) => {
        const pill = btn.closest('.vpn-pill');
        if (pill && !pill.closest('#proxyBadge')) {
          pill.outerHTML = vpnPillHTML(a);
          const card = btn.closest('.card');
          const sub = card ? card.querySelector('.card-proxy-sub') : null;
          if (sub) { const ii = exitIpInfoOf(a); sub.textContent = ii.ip ? ((ii.on ? 'IP saat ini ' : 'IP terakhir ') + ii.ip) : ii.label; sub.classList.toggle('is-ip-off', !ii.on); }
        }
      });
    });
    updateVpnAllButton();
    updateAddressBar();
  };
  if (immediate) runRefresh();
  else vpnUiRefreshTimer = setTimeout(runRefresh, 200);
}
async function verifyAccountVpn(acc, opts) {
  if (!acc || !proxyAllowedForAccount(acc)) return { kind: 'off' }; /* v1.5.41: non-AI tidak dicek IP/proxy */
  if (vpnVerifyInFlight.has(acc.id)) return vpnVerifyInFlight.get(acc.id);
  const run = (async () => {
    const wanted = vpnWantedCountry(acc);
    acc.vpnVerify = { status: 'checking', at: Date.now(), wanted };
    refreshAccountVpnUi(acc);
    let r = null;
    try {
      r = await window.istana.verifyVpnExit({ serviceId: acc.serviceId, accountId: acc.id, proxy: effectiveProxyOf(acc) });
    } catch (err) { r = { ok: false, error: String((err && err.message) || err) }; }
    if (r && r.ok && (!wanted || r.country === wanted)) {
      acc.vpnVerify = { status: 'verified', at: Date.now(), wanted, exitIp: r.exitIp || '', exitCountry: r.country || '', exitCountryName: r.countryName || '', region: r.region || '', city: r.city || '' };
      markAvailProven(r.country || wanted, r.city || r.region || '', r.exitIp || '');
      persistSoon(); refreshAccountVpnUi(acc);
      return vpnStateOf(acc);
    }
    let reason = (r && r.ok)
      ? 'IP keluar masih ' + (r.countryName || countryNameOf(r.country)) + (r.city ? ' (' + r.city + ')' : '') + (r.exitIp ? ' ' + r.exitIp : '') + ', pilihan ' + (wanted ? countryNameOf(wanted) : 'negara mana saja')
      : ((r && r.error) || 'IP keluar tidak terbaca');
    if (opts && opts.fallback && connModeOf(acc) === 'vpn' && wanted) {
      const fromProvider = vpnProviderOf(acc);
      const fbCountry = isMuseCountry(wanted) ? wanted : 'US'; /* reconnect tidak pernah ke negara tempat Muse tidak tersedia */
      toast(VPN_PROVIDERS[fromProvider].label + ' belum terhubung (' + reason + '). Mencoba jalur Bawaan AkunHub ' + countryNameOf(fbCountry) + ' untuk akun ini saja, tanpa unduh aplikasi…');
      const entry = vpnPlaceEntry(acc, fromProvider);
      const r = await activateBawaanMuseFallback(acc, fbCountry, entry.region || '');
      if (r.ok) {
        acc.vpnFallbackFrom = fromProvider;
        await persist(); render(); renderTabStrip(); updateAddressBar();
        toast('ON — ' + acc.name + ' aktif lewat Bawaan AkunHub → ' + countryNameOf(vpnStateOf(acc).exitCountry || fbCountry) + ' (IP keluar terverifikasi), karena ' + VPN_PROVIDERS[fromProvider].label + ' belum terhubung.');
        return vpnStateOf(acc);
      }
      acc.connMode = 'vpn'; acc.freeProxy = null; delete acc.vpnFallbackFrom;
      setConnDesired(acc, true, 'vpn', fromProvider, wanted || '', entry.region || '');
      reason += '; jalur Bawaan juga belum terbukti (' + r.reason + ')';
    }
    acc.vpnVerify = { status: 'failed', at: Date.now(), wanted, exitIp: (r && r.exitIp) || '', exitCountry: (r && r.country) || '', exitCountryName: (r && r.countryName) || '', region: (r && r.region) || '', city: (r && r.city) || '', reason };
    persistSoon(); refreshAccountVpnUi(acc);
    return vpnStateOf(acc);
  })();
  vpnVerifyInFlight.set(acc.id, run);
  try { return await run; } finally { vpnVerifyInFlight.delete(acc.id); }
}
/* v1.5.13 PERFORMA (akar lemot + Muse 2 Connecting): dulu saat
 * aplikasi mulai SEMUA akun ber-VPN/proxy dicek IP-nya 4 paralel
 * (40 akun = 80 request lewat proxy yang mungkin mati +
 * 80 render dashboard penuh + 40 simpan store), lalu TIAP 60
 * detik semua akun GAGAL dicek ulang selamanya walau tabnya
 * tidak terbuka — jaringan/CPU/disk tidak pernah idle.
 * Sekarang hanya akun yang TABNYA TERBUKA yang dicek latar,
 * satu per satu dengan jeda, tiap 5 menit, dan dilewati saat
 * jendela tersembunyi. Akun tertutup tidak perlu dicek: bukti
 * ON kedaluwarsa sendiri sesudah 10 menit (vpnStateOf) sehingga
 * pill-nya kembali OFF jujur, dan membuka akunnya memicu cek
 * akun itu saja (openAccount). ON hijau tetap hanya sesudah IP
 * keluar terbukti negara pilihan — tidak ada ON palsu. */
const VPN_VERIFY_INTERVAL_MS = 10 * 60 * 1000; /* v1.5.40: verify latar tiap 10 menit, skip document.hidden, bukti segar tidak dites ulang */
let vpnVerifyTimerStarted = false;
let vpnVerifySweepBusy = false;
async function verifyOpenAccountVpn() {
  if (vpnVerifySweepBusy || document.hidden) return;
  const activeId = activeAccountId(); /* v1.5.56: hanya akun aktif */
  const list = accounts.filter((acc) => {
    if (!proxyAllowedForAccount(acc)) return false;
    if (acc.id !== activeId) return false;
    const st = vpnStateOf(acc);
    return st.kind === 'failed' || (st.kind === 'checking' && st.stale);
  });
  if (!list.length) return;
  vpnVerifySweepBusy = true;
  try {
    for (const acc of list) {
      if (document.hidden) break;
      await verifyAccountVpn(acc);
      await new Promise((r) => setTimeout(r, 800)); /* jeda antar akun: tab aktif tidak berebut jaringan */
    }
  } finally { vpnVerifySweepBusy = false; }
}
function startVpnVerifyTimer() {
  if (vpnVerifyTimerStarted) return;
  vpnVerifyTimerStarted = true;
  setInterval(() => { verifyOpenAccountVpn().catch(() => {}); }, VPN_VERIFY_INTERVAL_MS);
}

/* Pill VPN tiap akun, urutan terkunci user: titik menyala, ON di
 * kiri bendera, bendera negara asli, nama negara. Hijau HANYA
 * terbukti aktif; CEK amber; BELUM AKTIF + OFF merah lembut.
 * Nama akun tetap di posisi kartu semula, tidak masuk pill. */
/* Pesan error bersih untuk user: buang bungkus teknis IPC
 * Electron ("Error invoking remote method 'free-proxy:find':
 * Error: ...") — yang tampil alasan aslinya saja, jujur. */
function cleanNetError(err) {
  let m = String((err && err.message) || err || '').trim();
  m = m.replace(/^Error invoking remote method '[^']+':\s*(Error:\s*)?/i, '');
  return m;
}
/* v1.5.12 (user: "tampilin jg itu vpn apa proxy", patokan model
 * screenshot kartu user): pill selalu menulis jalurnya jelas —
 * "VPN" hanya untuk VPN Sistem pihak ketiga (Urban dll, aplikasi
 * laptop), "Proxy" untuk Bawaan AkunHub/proxy sendiri yang jalan
 * di latar belakang AkunHub. OFF yang mati menulis jalur klik
 * berikutnya: satu klik OFF menyalakan Proxy Bawaan akun itu
 * saja, jadi labelnya Proxy — tidak pura-pura VPN. */
function vpnPillKindOf(acc) {
  if (!acc) return 'Proxy';
  const px = effectiveProxyOf(acc);
  if (px && px.tunnel) return 'VPN';
  if (px) return 'Proxy';
  if (connModeOf(acc) === 'vpn' || vpnProviderOf(acc) === 'tunnel') return 'VPN';
  return 'Proxy';
}
function vpnPillHTML(acc) {
  if (!proxyAllowedForAccount(acc)) return ''; /* v1.5.41: pill non-AI tidak tampil sama sekali */
  const st = vpnStateOf(acc);
  /* OFF yang benar-benar mati tetap menampilkan negara pilihan
   * terakhir, supaya jelas satu klik OFF akan menyala ke mana. */
  const saved = acc ? priorityPlaceOf(acc).country : ''; /* v1.5.20: OFF menampilkan prioritas US, bukan Indo */
  const country = st.kind === 'on' ? (st.exitCountry || st.wanted || saved) : (st.wanted || saved || '');
  const flag = country ? flagImgHTML(country).replace('class="flag-img"', 'class="flag-img vpn-pill-flag"') : '';
  /* v1.5.22 (user: "kalo panjang pake nama singkatan aja misal
   * US (amerika serikat)"), v1.5.23 (user: "karna amerika
   * serikat ke panjangan jadi make singkatan di awal AS
   * (amerika serikat) jadinya"): nama negara panjang di pill
   * ditulis singkatan + nama utuh dalam kurung — Amerika
   * Serikat jadi US (Amerika Serikat), berlaku semua negara
   * panjang (KR (Korea Selatan), GB (Inggris Raya), AE (Uni
   * Emirat Arab)); kepotong di kartu sempit tidak apa-apa;
   * nama pendek tetap seperti sebelumnya. */
  const pillCountryLabel = country ? (countryNameOf(country).length > 11 ? country + ' (' + countryNameOf(country) + ')' : countryNameOf(country)) : '';
  const countryName = country ? '<span class="vpn-pill-country">' + esc(pillCountryLabel) + '</span>' : '';
  /* v1.5.9 (user: tampilan tetap sebelumnya, tulisan hanya
   * ON/OFF; pas diklik saat OFF jadi ON): SATU pill, dua zona
   * klik — titik+ON/OFF = nyalakan/matikan langsung (ON hijau
   * hanya terbukti IP keluar negara pilihan, belum terbukti
   * tetap OFF merah lembut), bendera+negara+▾ = panel pilih
   * provider/negara/wilayah. Bukti IP + alasan asli di tooltip. */
  const kindText = vpnPillKindOf(acc);
  const kindCls = kindText === 'VPN' ? ' vpn-pill-kind-vpn' : ' vpn-pill-kind-proxy';
  const pendingLbl = (typeof vpnPending !== 'undefined' && acc) ? vpnPending.get(acc.id) : '';
  const desiredPill = connDesiredOf(acc);
  /* v1.5.49: saat auto-connect/reconnect jalan (checking/failed
   * pilihan ON, atau proses pending) pill menulis Menyambung…
   * amber — BUKAN OFF merah membingungkan seolah mati permanen.
   * OFF merah hanya OFF manual / belum memilih yang memang mati.
   * ON hijau tetap hanya sesudah IP keluar terbukti. */
  const connecting = st.kind !== 'on' && !isManualOff(acc)
    && (st.kind === 'checking' || st.kind === 'failed' || !!pendingLbl);
  const stateText = st.kind === 'on' ? 'ON' : (connecting ? 'Menyambung…' : 'OFF');
  const cls = (st.kind === 'on' ? ' vpn-pill-on' : (connecting ? ' vpn-pill-connecting' : ' vpn-pill-off')) + (pendingLbl ? ' is-pending' : '');
  const id = esc(acc ? acc.id : '');
  const toggleTitle = st.kind === 'on'
    ? 'Klik untuk matikan ' + kindText + ' akun ini (tetap OFF sesudah aplikasi/laptop dibuka lagi)'
    : (desiredPill.on
      ? 'Pilihan ON tersimpan permanen' + (country ? ' ke ' + countryNameOf(country) : '') + ' — lagi menyambung lagi, dicoba terus sampai terbukti, tidak mati sendiri. Klik untuk coba sekarang; matikan manual lewat gear panel kalau mau berhenti'
      : 'Klik untuk nyalakan Proxy Bawaan akun ini saja' + (country ? ' ke ' + countryNameOf(country) : '') + ' di latar belakang AkunHub — tetap ON sesudah aplikasi/laptop dibuka lagi, ON hijau hanya sesudah IP keluar terbukti');
  /* v1.5.21 (ide user: pill tiga zona versi simpel) — kiri
   * label VPN/Proxy = ganti VPN/proxy langsung, tengah =
   * ubah semua (panel lengkap), kanan lambang+negara = ganti
   * negara saja (daftar simpel Muse tersedia, US dulu).
   * Titik+ON/OFF tetap nyala/mati langsung seperti sebelumnya.
   * OFF tetap pendek (koreksi user v1.5.24): titik+OFF
   * VPN/Proxy+panah saja, tanpa gear/bendera/nama negara. */
  const otherKind = kindText === 'VPN' ? 'Proxy' : 'VPN';
  const kindTitle = 'Klik kiri: ganti ke ' + otherKind + (st.kind === 'on' || desiredPill.on
    ? ' sekarang untuk akun ini saja' + (otherKind === 'VPN' ? ' (VPN Bawaan tunnel di dalam AkunHub, negara keluar server terdekat)' : ' (Proxy Bawaan, negara bisa dipilih, IP beda tiap akun)')
    : ' — tetap OFF, klik ON untuk menyalakan jalur itu');
  const midTitle = 'Klik tengah: ubah semua (panel lengkap VPN/proxy, provider, negara, wilayah akun ini)';
  const countryTitle = 'Klik kanan: ganti negara saja' + (country ? ' (sekarang ' + countryNameOf(country) + ')' : '') + ' — daftar simpel negara tersedia, US dulu';
  /* v1.5.24 (user: "kok di ganti?", koreksi terakhir menang):
   * ON persis tampilan yang user nilai bagus — titik + ON +
   * Proxy/VPN + gear ⚙ tengah + bendera + US (Amerika
   * Serikat), segitiga kecil ▾ di kanan.
   * OFF persis pill merah pendek v1.5.20 — titik + OFF
   * VPN/Proxy (kedua kata tampil), segitiga kecil ▾ di kanan;
   * tanpa gear, tanpa bendera, tanpa nama negara, tanpa
   * panah ↓ besar. Segitiga kecil ▾ OFF membuka panel lengkap (ubah
   * semua: provider/negara/wilayah), label VPN/Proxy tetap
   * zona ganti jalur, titik+OFF tetap nyala langsung. */
  /* v1.5.61 (user: menu kebalikannya harus tetap ada): pill
   * selalu menampilkan tombol aksi kebalikannya dengan jelas —
   * saat OFF ada tombol ON (klik langsung menyambung menuju ON),
   * saat ON / Menyambung ada tombol OFF (klik langsung mati).
   * Menu toggle tidak hilang di kedua keadaan. */
  const actionText = (st.kind === 'on' || connecting || desiredPill.on) ? 'OFF' : 'ON';
  /* v1.5.61 (user: dibuat kayak sakelar): sakelar geser beneran —
   * OFF abu-ungu knob kiri, klik knob geser kanan menyambung
   * (Menyambung singkat, ON hijau sesudah IP terbukti), ON klik
   * knob geser balik kiri OFF. Menu negara tetap terpisah. */
  const switchOn = st.kind === 'on' || connecting || desiredPill.on;
  const toggleBtn = '<button type="button" role="switch" class="vpn-pill-toggle vpn-switch' + (switchOn ? ' is-on' : ' is-off') + '" data-vpn-pill-toggle="' + id + '" aria-checked="' + (switchOn ? 'true' : 'false') + '" aria-pressed="' + (st.kind === 'on' ? 'true' : 'false') + '" title="' + esc(toggleTitle) + '" aria-label="' + esc(toggleTitle) + '"><span class="vpn-switch-track"><span class="vpn-switch-knob"></span></span><span class="vpn-pill-state">' + stateText + '</span></button>';
  if (st.kind !== 'on') {
    return '<span class="vpn-pill' + cls + '" title="' + esc(kindText + ' • ' + accountVpnLabel(acc)) + '">'
      + toggleBtn
      + '<button type="button" class="vpn-pill-kindbtn" data-vpn-pill-kind="' + id + '" title="' + esc(kindTitle) + '" aria-label="' + esc(kindTitle) + '"><span class="vpn-pill-kind' + kindCls + '">VPN/Proxy</span></button>'
      + '<button type="button" class="vpn-pill-mid" data-vpn-pill-country="' + id + '" title="' + esc(countryTitle) + '" aria-label="' + esc(countryTitle) + '"><span class="vpn-pill-chev" aria-hidden="true">▾</span></button>'
      + '</span>';
  }
  const midBtn = '<button type="button" class="vpn-pill-mid" data-vpn-pill="' + id + '" title="' + esc(midTitle) + '" aria-label="' + esc(midTitle) + '"><span class="vpn-pill-mid-ico" aria-hidden="true">⚙</span></button>';
  const countryBtn = country
    ? '<button type="button" class="vpn-pill-country-btn" data-vpn-pill-country="' + id + '" title="' + esc(countryTitle) + '" aria-label="' + esc(countryTitle) + '">' + flag + countryName + '<span class="vpn-pill-chev" aria-hidden="true">▾</span></button>'
    : '';
  return '<span class="vpn-pill' + cls + '" title="' + esc(kindText + ' • ' + accountVpnLabel(acc)) + '">'
    + toggleBtn
    + '<button type="button" class="vpn-pill-kindbtn" data-vpn-pill-kind="' + id + '" title="' + esc(kindTitle) + '" aria-label="' + esc(kindTitle) + '"><span class="vpn-pill-kind' + kindCls + '">' + kindText + '</span></button>'
    + midBtn + countryBtn + '</span>';
}

/* v1.5.8: pill ON/OFF + bendera negara bisa diklik di SEMUA
 * tempat pill tampil (kartu akun + address bar) — panel timbul
 * untuk nyalakan/matikan VPN akun itu dan memilih provider,
 * negara, wilayah/kota. Nyalakan = diverifikasi IP keluarnya;
 * hijau hanya kalau terbukti negara pilihan. */
let vpnPanelAccId = null;
/* Logo asli tiap VPN (favicon resmi provider, lokal di
 * assets/vpn; Bawaan = logo AkunHub sendiri), tile warna lembut
 * seperti menu klik kanan v1.5.8. */
const VPN_PROVIDER_LOGOS = {
  bawaan: { src: 'assets/akunhub-logo.png', tile: 'mi-cyan' },
  tunnel: { src: 'assets/akunhub-logo.png', tile: 'mi-violet' },
  urban: { src: 'assets/vpn/urban.svg', tile: 'mi-rose' },
  proton: { src: 'assets/vpn/proton.png', tile: 'mi-violet' },
  windscribe: { src: 'assets/vpn/windscribe.png', tile: 'mi-blue' },
  privado: { src: 'assets/vpn/privado.png', tile: 'mi-amber' },
  hideme: { src: 'assets/vpn/hideme.png', tile: 'mi-cyan' },
  tunnelbear: { src: 'assets/vpn/tunnelbear.png', tile: 'mi-orange' },
  hotspot: { src: 'assets/vpn/hotspot.png', tile: 'mi-green' },
};
/* v1.5.27 (user memilih: Urban extension per profil Chrome,
 * beda IP): satu akun = satu profil Chrome sendiri, extension
 * Urban di profil itu pilih negara US/Kanada, IP tiap profil
 * bisa beda. Ini DI LUAR tab AkunHub: login sekali per profil,
 * negara/extension tersimpan di profilnya. AkunHub tidak bisa
 * dan tidak mengklaim bisa menyalakan extension dari luar —
 * Connect tetap user klik di profil itu. Peringatan jujur:
 * extension Urban pernah dilaporkan mengumpulkan percakapan
 * AI, hati-hati untuk akun AI. Status jujur saja: Profil
 * belum dibuat / Profil sudah dibuat (folder Default ada);
 * tidak ada klaim Urban aktif/IP beda sebelum user Cek IP di
 * profilnya. Ringan: hanya profil yang diklik yang dibuka. */
let urbanStatusCache = null;
function urbanCountryOf(acc) {
  const c = acc && acc.urbanCountry;
  return MUSE_COUNTRIES.includes(c) ? c : 'US';
}
function urbanCountryOptions(selected) {
  return MUSE_COUNTRIES.map((code) =>
    '<option value="' + code + '"' + (code === selected ? ' selected' : '') + '>'
    + esc(countryNameOf(code)) + ' (' + code + ')' + (code === 'US' ? ' — prioritas' : (code === 'CA' ? ' — prioritas berikutnya' : '')) + '</option>'
  ).join('');
}
async function refreshUrbanStatus() {
  try {
    urbanStatusCache = await window.istana.urbanStatus({ accountIds: accounts.map((a) => a.id) });
  } catch (e) { urbanStatusCache = null; }
  return urbanStatusCache;
}
function urbanProfileCreated(acc) {
  return !!(urbanStatusCache && urbanStatusCache.profiles && urbanStatusCache.profiles[acc.id] && urbanStatusCache.profiles[acc.id].created);
}
function urbanGuideSteps(country) {
  return '<ol class="vpn-panel-steps urban-steps">'
    + '<li>Profil pertama kali: halaman resmi <b>Urban VPN Proxy</b> di Chrome Web Store ikut terbuka — pasang extension-nya sendiri di profil itu (AkunHub tidak memasang diam-diam).</li>'
    + '<li>Klik ikon <b>Urban</b> di profil Chrome itu, pilih <b>' + esc(countryNameOf(country)) + '</b>, klik <b>Connect</b>.</li>'
    + '<li>Login layanan akun ini sekali di profil itu; negara + extension tersimpan di profilnya.</li>'
    + '<li>Klik <b>Cek IP</b> untuk melihat IP + negara profil itu sendiri — beda profil, IP-nya bisa beda.</li></ol>';
}
function urbanWarningHTML() {
  return '<div class="urban-warning">⚠ Extension Urban pernah dilaporkan mengumpulkan percakapan AI — hati-hati untuk akun AI. Ini di luar tab AkunHub dan AkunHub tidak bisa menyalakan extension dari luar; Connect tetap kamu klik di profil itu.</div>';
}
async function openUrbanProfile(acc, checkIp) {
  if (!proxyAllowedForAccount(acc)) return; /* v1.5.41: Urban hanya akun AI/AI agent */
  if (!acc) return;
  const r = await window.istana.urbanOpen({ accountId: acc.id, url: accountUrl(acc), checkIp: !!checkIp }).catch((e) => ({ ok: false, error: cleanNetError(e) }));
  if (!r || !r.ok) {
    toast('Urban profil ' + acc.name + ': ' + ((r && r.error) || 'gagal dibuka'));
    return;
  }
  toast(r.firstRun
    ? 'Profil Chrome baru untuk ' + acc.name + ' dibuka + halaman resmi Urban VPN Proxy — pasang extension-nya, pilih ' + countryNameOf(urbanCountryOf(acc)) + ', Connect, lalu Cek IP.'
    : 'Profil Chrome ' + acc.name + ' dibuka' + (checkIp ? ' + halaman Cek IP — lihat IP + negara profil itu di sana' : ' — klik ikon Urban, pilih ' + countryNameOf(urbanCountryOf(acc)) + ', Connect') + '.');
  setTimeout(async () => { await refreshUrbanStatus(); fillUrbanPanel(); renderUrbanModalList(); }, 2500);
}
async function deleteUrbanProfile(acc) {
  if (!acc) return;
  const c = await window.istana.confirm('Hapus profil Chrome Urban untuk "' + acc.name + '"?\n\nFolder profilnya (login + extension di profil itu) dihapus. Akun AkunHub-nya TIDAK dihapus. Tutup dulu Chrome profil itu kalau masih terbuka.');
  if (!c || !c.confirmed) return;
  const r = await window.istana.urbanDelete({ accountId: acc.id }).catch((e) => ({ ok: false, error: cleanNetError(e) }));
  toast(r && r.ok ? 'Profil Urban ' + acc.name + ' dihapus. Akun AkunHub tetap ada.' : ('Gagal hapus profil: ' + ((r && r.error) || 'tidak diketahui')));
  await refreshUrbanStatus(); fillUrbanPanel(); renderUrbanModalList();
}
function fillUrbanPanel() {
  const box = document.getElementById('vpnPanelUrban');
  const acc = accounts.find((a) => a.id === vpnPanelAccId);
  if (!box || !acc) return;
  const created = urbanProfileCreated(acc);
  const chromeFound = urbanStatusCache ? urbanStatusCache.chromeFound : null;
  const country = urbanCountryOf(acc);
  box.innerHTML = '<div class="urban-head"><span class="vpn-provider-logo mi-rose"><img src="assets/vpn/urban.svg" alt="" /></span>'
    + '<b>Urban extension per profil Chrome — beda IP</b></div>'
    + '<div class="urban-note">Satu akun = satu profil Chrome sendiri. Extension Urban di profil itu pilih negara US/Kanada, jadi IP tiap profil bisa beda. Di luar tab AkunHub, login sekali per profil.</div>'
    + urbanWarningHTML()
    + '<div class="urban-state">' + (chromeFound === false
      ? 'Chrome tidak ditemukan di PC ini — pasang Chrome dulu dari google.com/chrome.'
      : (created ? '● Profil sudah dibuat untuk akun ini' : '○ Profil belum dibuat untuk akun ini'))
    + ' • negara pilihan: ' + flagImgCls(country, 'vpn-panel-flag') + esc(countryNameOf(country)) + '</div>'
    + '<label class="vpn-panel-label">Negara Urban profil ini</label>'
    + '<select id="vpnPanelUrbanCountry" class="vpn-panel-select">' + urbanCountryOptions(country) + '</select>'
    + '<div class="vpn-panel-btns"><button type="button" class="vpn-panel-btn is-urban" data-urban-panel="open">Buka profil Urban Chrome</button>'
    + '<button type="button" class="vpn-panel-btn" data-urban-panel="cek-ip">Cek IP</button>'
    + (created ? '<button type="button" class="vpn-panel-btn" data-urban-panel="delete">Hapus profil</button>' : '') + '</div>'
    + urbanGuideSteps(country);
  const sel = box.querySelector('#vpnPanelUrbanCountry');
  sel.addEventListener('change', async () => {
    acc.urbanCountry = sel.value;
    await persist();
    fillUrbanPanel();
    toast('Negara Urban profil ' + acc.name + ' disimpan: ' + countryNameOf(sel.value) + ' — pilih negara yang sama di extension Urban profil itu, lalu Connect.');
  });
  refreshVpnPicker(sel);
}

/* v1.5.31 (user: ketika buka AkunHub langsung nyala semua VPN
 * pakai Urban, semua akun Muse langsung connect ke negara
 * tersedia Muse — tapi tetap beda IP): setelan "Saat AkunHub
 * dibuka" di panel ini.
 * - Urban otomatis: sesudah user mengaktifkan sekali, tiap
 *   AkunHub dibuka aplikasi Urban desktop diluncurkan sekali
 *   di latar belakang. AkunHub TIDAK bisa menekan tombol
 *   Connect Urban dari luar — status aktif hanya dari IP
 *   sistem nyata terbukti negara tersedia; belum tersambung =
 *   panduan pilih US/Kanada lalu Connect di aplikasi Urban.
 *   Belum terpasang = Cara pasang resmi di dalam AkunHub,
 *   tidak memasang diam-diam.
 * - Muse connect otomatis: semua akun Muse (kecuali OFF
 *   manual, tetap mati) connect barengan negara tersedia
 *   US dulu Kanada berikutnya, IP keluar BEDA tiap akun
 *   terverifikasi sendiri — IP sama dengan akun lain belum
 *   boleh ON hijau, dicari IP lain. Bukti tampil: progres
 *   ON dari total + jumlah IP unik.
 * - Ringan: dashboard tampil dulu, Urban + Muse jalan latar
 *   belakang, progres jujur. Profil Urban Chrome tidak dibuka
 *   otomatis; tombol Buka semua hanya sesudah user menekan +
 *   konfirmasi RAM. */
let urbanDesktopCache = null;
let autoStartProgress = '';
async function refreshUrbanDesktop() {
  try { urbanDesktopCache = await window.istana.urbanDesktopStatus(); }
  catch (e) { urbanDesktopCache = null; }
  return urbanDesktopCache;
}
function urbanDesktopStatusText() {
  const d = urbanDesktopCache;
  if (!d) return 'Status Urban desktop belum dicek.';
  if (!d.installed) return 'Urban VPN desktop belum terpasang di PC ini — klik Cara pasang Urban, pasang dari halaman resminya, lalu aktifkan lagi.';
  if (d.country && isMuseCountry(d.country)) {
    return '● Urban aktif — IP sistem terbukti ' + countryNameOf(d.country) + (d.exitIp ? ' • ' + d.exitIp : '') + ' (negara tersedia).';
  }
  return '○ Urban belum tersambung ke negara tersedia — IP sistem sekarang ' + (d.country ? countryNameOf(d.country) : 'belum terbaca') + (d.exitIp ? ' • ' + d.exitIp : '')
    + '. Buka aplikasi Urban, pilih US/Kanada, klik Connect. AkunHub tidak bisa menekan tombol Connect Urban dari luar.';
}
function museAutoStatusText() {
  const proof = museUniqueIpProof();
  return 'Akun Muse ON ' + proof.on + ' dari ' + proof.total + ' • IP unik ' + proof.unique
    + (proof.manualOff ? ' • ' + proof.manualOff + ' OFF manual tetap mati' : '')
    + (autoStartProgress ? ' • ' + autoStartProgress : '');
}
/* v1.5.57: saklar Mode Buka Cepat — global semua akun AI/agent,
 * jelas ON/OFF, tersimpan. Panel ini hanya tampil untuk akun
 * AI/agent, jadi non-AI tetap tanpa proxy/pill/saklar. */
function fillFastOpenPanel() {
  const box = document.getElementById('vpnPanelFastOpen');
  if (!box) return;
  box.innerHTML = '<div class="fastopen-row"><span class="fastopen-text"><b>Mode Buka Cepat</b>'
    + '<small>' + (fastOpenMode
      ? 'ON — halaman langsung tampil, proxy menyambung di latar, sesudah IP terbukti negara pilihan halaman dimuat ulang sekali lewat IP itu.'
      : 'OFF — proxy dibuktikan dulu sebelum halaman jalan (lebih lama, IP negara pilihan sejak awal).')
    + ' Berlaku semua akun AI/agent.</small></span>'
    + '<button type="button" class="fastopen-switch' + (fastOpenMode ? ' is-on' : '') + '" id="fastOpenSwitch" role="switch" aria-checked="' + fastOpenMode + '" aria-label="Mode Buka Cepat">'
    + '<span class="fastopen-knob"></span><span class="fastopen-state">' + (fastOpenMode ? 'ON' : 'OFF') + '</span></button></div>';
  box.querySelector('#fastOpenSwitch').addEventListener('click', async () => {
    fastOpenMode = !fastOpenMode;
    await persist();
    fillFastOpenPanel();
    toast(fastOpenMode
      ? 'Mode Buka Cepat ON — buka akun AI/agent halaman langsung tampil, proxy menyusul di latar.'
      : 'Mode Buka Cepat OFF — proxy dibuktikan dulu sebelum halaman jalan.');
  });
}
function fillAutoStartPanel() {
  const box = document.getElementById('vpnPanelAutoStart');
  if (!box) return;
  box.innerHTML = '<div class="urban-head"><span class="vpn-provider-logo mi-rose"><img src="assets/vpn/urban.svg" alt="" /></span>'
    + '<b>Saat AkunHub dibuka</b></div>'
    + '<label class="autostart-row"><input type="checkbox" id="autoStartUrban"' + (autoStartSettings.urbanAutoLaunch ? ' checked' : '') + ' />'
    + '<span><b>Nyalakan Urban otomatis</b><small>Sesudah diaktifkan sekali, aplikasi Urban dibuka tiap AkunHub dibuka. Connect tetap kamu klik di aplikasi Urban — AkunHub tidak bisa menekan tombol Connect dari luar.</small></span></label>'
    + '<div class="autostart-row"><span><b>Proxy/VPN hanya nyala kalau kamu klik ON</b><small>Buka akun Muse/AI tanpa VPN/proxy secara bawaan. Klik ON di pill akun untuk menyalakan, klik OFF untuk mematikan dan tetap mati.</small></span></div>'
    + '<div class="urban-state">' + esc(urbanDesktopStatusText()) + '</div>'
    + '<div class="urban-state">' + esc(museAutoStatusText()) + '</div>'
    + '<div class="vpn-panel-btns"><button type="button" class="vpn-panel-btn is-urban" data-autostart="urban-now">Buka Urban sekarang</button>'
    + '<button type="button" class="vpn-panel-btn" data-autostart="urban-install">Cara pasang Urban</button>'
    + '<button type="button" class="vpn-panel-btn" data-autostart="cek-sistem">Cek IP sistem</button>'
    + '<button type="button" class="vpn-panel-btn" data-autostart="open-all-profiles">Buka semua profil Urban</button></div>';
  box.querySelector('#autoStartUrban').addEventListener('change', async (e) => {
    autoStartSettings.urbanAutoLaunch = !!e.target.checked;
    await persist();
    toast(autoStartSettings.urbanAutoLaunch
      ? 'Urban otomatis aktif — tiap AkunHub dibuka, aplikasi Urban dibuka sekali. Connect tetap kamu klik di aplikasi Urban.'
      : 'Urban otomatis mati — AkunHub tidak membuka aplikasi Urban saat dibuka.');
    if (autoStartSettings.urbanAutoLaunch) launchUrbanDesktopNow();
    fillAutoStartPanel();
  });
}
async function launchUrbanDesktopNow() {
  const r = await window.istana.urbanDesktopLaunch().catch((e) => ({ ok: false, error: cleanNetError(e) }));
  if (!r || !r.ok) {
    toast((r && r.error) || 'Urban desktop gagal dibuka.');
    await refreshUrbanDesktop(); fillAutoStartPanel();
    return r;
  }
  toast(r.alreadyLaunched ? 'Aplikasi Urban sudah dibuka sesi ini — pilih US/Kanada lalu Connect di aplikasi Urban.' : 'Aplikasi Urban dibuka — pilih US/Kanada lalu klik Connect di aplikasi Urban.');
  /* Cek IP sistem berkala singkat di latar belakang sampai
   * terbukti negara tersedia atau berhenti sendiri. */
  let tries = 0;
  const check = async () => {
    tries += 1;
    await refreshUrbanDesktop(); fillAutoStartPanel();
    const d = urbanDesktopCache;
    if (d && d.country && isMuseCountry(d.country)) { toast('Urban aktif — IP sistem terbukti ' + countryNameOf(d.country) + '.'); return; }
    if (tries < 6) setTimeout(check, 10000);
  };
  setTimeout(check, 4000);
  return r;
}
async function openAllUrbanProfiles() {
  if (!urbanStatusCache) await refreshUrbanStatus();
  const list = aiAccountsForVpn().filter((acc) => urbanProfileCreated(acc));
  if (!list.length) { toast('Belum ada profil Urban Chrome yang dibuat. Buat dulu lewat tombol Buka di akunnya.'); return; }
  const c = await window.istana.confirm('Buka semua ' + list.length + ' profil Urban Chrome sekaligus?\n\nMembuka banyak profil Chrome sekaligus makan RAM dan PC bisa lambat. Extension + negara tersimpan di tiap profil; Connect tetap kamu klik di tiap profil.');
  if (!c || !c.confirmed) return;
  const r = await window.istana.urbanOpenAll({ items: list.map((acc) => ({ accountId: acc.id, url: accountUrl(acc) })) }).catch((e) => ({ ok: false, error: cleanNetError(e) }));
  toast(r && r.ok ? ('Membuka ' + r.opened + ' profil Urban Chrome bergantian — Connect di tiap profil, IP tiap profil bisa beda.') : ('Gagal membuka profil Urban: ' + ((r && r.error) || 'tidak diketahui')));
}

function renderUrbanModalList() {
  const box = $('#urbanProfileList');
  if (!box) return;
  const list = aiAccountsForVpn();
  const createdCount = urbanStatusCache ? urbanStatusCache.createdCount : list.filter((a) => urbanProfileCreated(a)).length;
  const head = $('#urbanProfileSummary');
  if (head) {
    head.textContent = 'Profil Urban sudah dibuat: ' + createdCount + ' dari ' + list.length + ' akun'
      + (urbanStatusCache && !urbanStatusCache.chromeFound ? ' • Chrome tidak ditemukan di PC ini' : '');
  }
  box.innerHTML = list.length ? list.map((acc) => {
    const svc = svcById(acc.serviceId);
    const created = urbanProfileCreated(acc);
    const country = urbanCountryOf(acc);
    return '<div class="urban-row">'
      + '<span class="vpn-bulk-name"><b>' + esc(acc.name) + '</b><small>' + esc(svc ? svc.name : acc.serviceId) + '</small>' + labelCapsule(acc) + '</span>'
      + '<span class="urban-row-state' + (created ? ' is-created' : '') + '">' + (created ? '● Profil sudah dibuat' : '○ Profil belum dibuat') + '</span>'
      + '<select class="urban-row-country" data-urban-country="' + esc(acc.id) + '" aria-label="Negara Urban ' + esc(acc.name) + '">' + urbanCountryOptions(country) + '</select>'
      + '<button type="button" class="btn-ghost urban-row-btn" data-urban-open="' + esc(acc.id) + '">Buka</button>'
      + '<button type="button" class="btn-ghost urban-row-btn" data-urban-cekip="' + esc(acc.id) + '">Cek IP</button>'
      + (created ? '<button type="button" class="btn-ghost urban-row-btn" data-urban-delete="' + esc(acc.id) + '">Hapus profil</button>' : '')
      + '</div>';
  }).join('') : '<p class="field-note">Tidak ada akun AI.</p>';
}
async function prepareUrbanSelected() {
  const selected = aiAccountsForVpn().filter((acc) => vpnBulkSelected.has(acc.id));
  if (!selected.length) { toast('Centang dulu akun yang mau disiapkan folder profil Urban-nya.'); return; }
  const r = await window.istana.urbanPrepare({ accountIds: selected.map((a) => a.id) }).catch((e) => ({ ok: false, prepared: 0, error: cleanNetError(e) }));
  toast('Folder profil Urban disiapkan untuk ' + ((r && r.prepared) || 0) + ' akun terpilih. Chrome tetap dibuka satu-satu lewat tombol Buka — membuka banyak profil Chrome sekaligus makan RAM.');
  await refreshUrbanStatus(); renderUrbanModalList();
}

function vpnPanelEl() {
  let el = document.getElementById('vpnPillPanel');
  if (el) return el;
  el = document.createElement('div');
  el.id = 'vpnPillPanel';
  el.className = 'vpn-pill-panel';
  el.hidden = true;
  /* v1.5.9 (user: tiru panel VPN & Proxy di screenshot, bagus):
   * panel per akun gaya sama persis — kepala VPN & Proxy, baris
   * VPN + keadaan Mati/negara, tombol Nyalakan VPN + Atur
   * negara, baris Proxy + Mati/negara, tombol Nyalakan
   * Proxy + Tes proxy sekarang. Pilihan VPN (provider berlogo
   * asli + negara/wilayah Tersedia/Berbayar/Tidak tersedia) langsung
   * kelihatan di panel, tidak dilipat di balik Atur negara
   * (user: tambahin pilihan vpn, langsung kelihatan).
   * ON hijau hanya terbukti IP keluar. */
  el.innerHTML = '<div class="vpn-panel-head"><b>VPN &amp; Proxy</b><span id="vpnPanelTitle">VPN akun</span>'
    + '<button type="button" class="vpn-panel-x" data-vpn-panel="close" aria-label="Tutup">\u00d7</button></div>'
    + '<button type="button" class="vpn-panel-toggle-big" data-vpn-panel="toggle" id="vpnPanelToggleBig">ON \u2014 Nyalakan VPN/Proxy</button>'
    + '<div class="vpn-panel-fastopen" id="vpnPanelFastOpen"></div>'
    + '<div class="vpn-panel-row"><span class="vpn-panel-name"><svg class="vpn-panel-ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3l7 3v5c0 5-3.5 8.5-7 10-3.5-1.5-7-5-7-10V6z"/></svg>VPN</span>'
    + '<span class="vpn-panel-state" id="vpnPanelVpnState">Mati</span></div>'
    + '<div class="vpn-panel-btns"><button type="button" class="vpn-panel-btn is-vpn" data-vpn-panel="on">Nyalakan VPN</button>'
    + '<button type="button" class="vpn-panel-btn" data-vpn-panel="country">Atur negara</button></div>'
    + '<div id="vpnPanelCountryArea">'
    + '<label class="vpn-panel-label">VPN &amp; proxy per akun ini — semua layanan AI</label><div class="vpn-provider-grid" id="vpnPanelProviders"></div><select id="vpnPanelProvider" class="vpn-panel-select" hidden></select>'
    + '<label class="vpn-panel-label">Negara</label><select id="vpnPanelCountry" class="vpn-panel-select"></select>'
    + '<label class="vpn-panel-label">Wilayah / kota</label><select id="vpnPanelRegion" class="vpn-panel-select"></select>'
    + '<div class="vpn-panel-marks" id="vpnPanelMarks"></div></div>'
    + '<div class="vpn-panel-row"><span class="vpn-panel-name"><svg class="vpn-panel-ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3l7.8 4.5v9L12 21l-7.8-4.5v-9z"/><circle cx="12" cy="12" r="2.6"/></svg>Proxy</span>'
    + '<span class="vpn-panel-state" id="vpnPanelProxyState">Mati</span></div>'
    + '<div class="vpn-panel-btns"><button type="button" class="vpn-panel-btn is-proxy" data-vpn-panel="proxy">Nyalakan Proxy</button>'
    + '<button type="button" class="vpn-panel-btn" data-vpn-panel="proxy-test">Tes proxy sekarang</button>'
    + '<button type="button" class="vpn-panel-btn" data-vpn-panel="cek-ip">Cek IP sekarang</button></div>'
    + '<div class="vpn-panel-ipcheck" id="vpnPanelIpCheck" aria-live="polite"></div>'
    + '<div class="vpn-panel-install" id="vpnPanelInstall" hidden><button type="button" class="vpn-panel-btn is-install" data-vpn-panel="install" id="vpnPanelInstallBtn">Unduh aplikasi Windows resmi</button>'
    + '<ol class="vpn-panel-steps" id="vpnPanelSteps"></ol></div>'
    + '<div class="vpn-panel-urban" id="vpnPanelAutoStart"></div>'
    + '<div class="vpn-panel-urban" id="vpnPanelUrban"></div>'
    + '<div class="vpn-panel-status" id="vpnPanelStatus"></div>'
    + '<div class="vpn-panel-note" id="vpnPanelNote"></div>'
    + '<div class="vpn-panel-note">Proxy terverifikasi, bukan tunnel VPN.</div>';
  document.body.appendChild(el);
  const providerSel = el.querySelector('#vpnPanelProvider');
  Object.keys(VPN_PROVIDERS).forEach((k) => {
    const o = document.createElement('option'); o.value = k; o.textContent = VPN_PROVIDERS[k].label; providerSel.appendChild(o);
  });
  providerSel.addEventListener('change', () => fillVpnPanel(true));
  el.querySelector('#vpnPanelProviders').addEventListener('click', (e) => {
    const b = e.target.closest('[data-vpn-provider]');
    if (!b) return;
    providerSel.value = b.dataset.vpnProvider;
    /* v1.5.25 sekali klik ganti: tile Bawaan/tunnel langsung
     * menyalakan jalur itu untuk akun ini (negara panel untuk
     * Bawaan). Tile aplikasi laptop hanya memilih + panduan
     * tampil — Connect tetap di aplikasi resminya, jujur. */
    const acc = accounts.find((a) => a.id === vpnPanelAccId);
    fillVpnPanel(true);
    if (!acc) return;
    if (b.dataset.vpnProvider === 'bawaan' || b.dataset.vpnProvider === 'tunnel') {
      applyVpnPanelChoice(acc);
    } else {
      toast(VPN_PROVIDERS[b.dataset.vpnProvider].label + ' dipilih — ikuti cara pasang di panel, Connect di aplikasi resminya, lalu klik negara/Nyalakan VPN. Mau langsung nyala per akun IP beda-beda: klik tile Bawaan AkunHub.');
    }
  });
  /* v1.5.25 (video user: klik negara berkali-kali tidak bisa
   * ganti, pilihan berubah di panel tapi pill tetap Indonesia
   * dan VPN/Proxy Mati): dropdown negara/wilayah SEKALI klik
   * langsung terapkan + pindah + nyalakan akun itu — tidak ada
   * langkah tombol Nyalakan tambahan di bawah scroll lagi. */
  el.querySelector('#vpnPanelCountry').addEventListener('change', (e) => {
    fillVpnPanelRegions('');
    const acc = accounts.find((a) => a.id === vpnPanelAccId);
    if (acc) applyVpnPanelChoice(acc);
    else fillVpnPanel(true);
    scheduleAvailSweep(e.target.value || '');
  });
  el.querySelector('#vpnPanelRegion').addEventListener('change', () => {
    const acc = accounts.find((a) => a.id === vpnPanelAccId);
    if (acc) applyVpnPanelChoice(acc);
    else fillVpnPanel(true);
  });
  el.addEventListener('click', async (e) => {
    const ab = e.target.closest('[data-autostart]');
    if (ab) {
      const aacc = accounts.find((a) => a.id === vpnPanelAccId);
      if (ab.dataset.autostart === 'urban-now') await launchUrbanDesktopNow();
      else if (ab.dataset.autostart === 'cek-sistem') { await refreshUrbanDesktop(); fillAutoStartPanel(); toast(urbanDesktopStatusText()); }
      else if (ab.dataset.autostart === 'open-all-profiles') await openAllUrbanProfiles();
      else if (ab.dataset.autostart === 'urban-install' && aacc) {
        await openVpnSiteInApp(aacc, VPN_PROVIDERS.urban.installUrl, VPN_PROVIDERS.urban.label);
        toast('Halaman resmi Urban VPN dibuka di tab ' + aacc.name + ' — unduh aplikasi Windows-nya, pasang, lalu aktifkan Nyalakan Urban otomatis.');
      }
      return;
    }
    const ub = e.target.closest('[data-urban-panel]');
    if (ub) {
      const uacc = accounts.find((a) => a.id === vpnPanelAccId);
      if (!uacc) return;
      if (ub.dataset.urbanPanel === 'open') await openUrbanProfile(uacc, false);
      else if (ub.dataset.urbanPanel === 'cek-ip') await openUrbanProfile(uacc, true);
      else if (ub.dataset.urbanPanel === 'delete') await deleteUrbanProfile(uacc);
      return;
    }
    const b = e.target.closest('[data-vpn-panel]');
    if (!b) return;
    const acc = accounts.find((a) => a.id === vpnPanelAccId);
    if (b.dataset.vpnPanel === 'close' || !acc) { el.hidden = true; vpnPanelAccId = null; measureViewerTop(); return; }
    if (b.dataset.vpnPanel === 'country') {
      /* Pilihan sudah langsung kelihatan; Atur negara hanya
       * menggulir + memfokuskan pilihan negara, tidak melipat. */
      const sel = el.querySelector('#vpnPanelCountry');
      sel.scrollIntoView({ block: 'nearest' });
      sel.focus();
      return;
    }
    if (b.dataset.vpnPanel === 'toggle') {
      /* v1.5.61: menu kebalikannya selalu ada di panel — OFF ada
       * tombol ON (klik langsung menyambung menuju ON), ON /
       * Menyambung ada tombol OFF (klik langsung mati). Panel
       * tetap terbuka, tombolnya berganti kebalikannya. */
      if (vpnStateOf(acc).kind === 'on' || connDesiredOf(acc).on) await turnOffAccountVpn(acc);
      else await activateAccountVpnFromPanel(acc);
      fillVpnPanel(false);
      return;
    }
    if (b.dataset.vpnPanel === 'off' || (b.dataset.vpnPanel === 'on' && (vpnStateOf(acc).kind === 'on' || connDesiredOf(acc).on))) {
      /* v1.5.27: pilihan ON yang lagi menyambung lagi juga bisa
       * dimatikan manual dari sini — sesudah itu tetap mati. */
      await turnOffAccountVpn(acc);
      fillVpnPanel(false);
      return;
    }
    if (b.dataset.vpnPanel === 'proxy') {
      if (connModeOf(acc) === 'free') { await turnOffAccountVpn(acc); fillVpnPanel(false); return; }
      const panelCountry = el.querySelector('#vpnPanelCountry').value || priorityPlaceOf(acc).country;
      const panelRegion = el.querySelector('#vpnPanelRegion').value || '';
      await activateAccountVpn(acc, 'bawaan', panelCountry, panelRegion, { fromPanelPick: true });
      fillVpnPanel(false);
      return;
    }
    if (b.dataset.vpnPanel === 'proxy-test') { await testAccountProxyNow(acc); return; }
    if (b.dataset.vpnPanel === 'cek-ip') { await checkAccountIpNow(acc); return; }
    if (b.dataset.vpnPanel === 'install') {
      const provKey = el.querySelector('#vpnPanelProvider').value || 'bawaan';
      const prov = VPN_PROVIDERS[provKey];
      if (!prov || !prov.installUrl) return;
      await openVpnSiteInApp(acc, prov.installUrl, prov.label);
      toast('Halaman resmi ' + prov.label + ' dibuka di tab ' + acc.name + ' — bukan ekstensi Chrome. Unduh aplikasi Windows-nya, pasang, ikuti langkah provider itu di panel, Connect, lalu balik ke sini klik Nyalakan VPN.');
      return;
    }
    await activateAccountVpnFromPanel(acc);
  });
  document.addEventListener('click', (e) => {
    if (!el.hidden && !el.contains(e.target) && !e.target.closest('[data-vpn-pill]') && !e.target.closest('[data-vpn-pill-toggle]') && !e.target.closest('[data-vpn-pill-kind]') && !e.target.closest('[data-vpn-pill-country]')) { el.hidden = true; vpnPanelAccId = null; measureViewerTop(); }
  });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') { el.hidden = true; vpnPanelAccId = null; measureViewerTop(); } });
  return el;
}
function fillVpnPanelRegions(keepValue) {
  const el = vpnPanelEl();
  const provider = el.querySelector('#vpnPanelProvider').value || 'bawaan';
  const country = el.querySelector('#vpnPanelCountry').value || '';
  const sel = el.querySelector('#vpnPanelRegion');
  const regionSig = provider + '|' + country + '|' + (keepValue || '');
  if (sel.dataset.sig === regionSig && sel.options.length) { sel.value = keepValue || ''; return; }
  sel.dataset.sig = regionSig;
  const c = (window.COUNTRIES || []).find((x) => x.code === country);
  sel.innerHTML = '';
  const any = document.createElement('option');
  any.value = ''; any.dataset.country = country; any.textContent = 'Kota mana saja — ' + (provider === 'bawaan' ? availMark(availOf(provider, country, '')) : vpnCountryMark(provider, country));
  sel.appendChild(any);
  ((c && c.regions) || []).forEach((r) => {
    const o = document.createElement('option'); o.value = r; o.dataset.country = country;
    o.textContent = r + ' — ' + vpnCityMark(provider, country, r); sel.appendChild(o);
  });
  if (keepValue && ![...sel.options].some((o) => o.value === keepValue)) {
    const o = document.createElement('option'); o.value = keepValue; o.dataset.country = country;
    o.textContent = keepValue + ' — ' + vpnCityMark(provider, country, keepValue); sel.appendChild(o);
  }
  sel.value = keepValue || '';
}
function fillVpnPanel(keepChoice) {
  const el = vpnPanelEl();
  const acc = accounts.find((a) => a.id === vpnPanelAccId);
  if (!acc) return;
  const providerSel = el.querySelector('#vpnPanelProvider');
  if (!keepChoice) {
    /* Panel dibuka = Bawaan utama dulu (tanpa unduh), negara
     * pilihan terakhir akun ini ikut; provider laptop hanya
     * kalau user sendiri mengklik tile-nya. */
    providerSel.value = vpnProviderOf(acc) === 'tunnel' ? 'tunnel' : 'bawaan';
    const saved = savedPlaceOf(acc);
    const bEntry = vpnPlaceEntry(acc, 'bawaan');
    if (!bEntry.country && saved.country) { bEntry.country = saved.country; bEntry.region = saved.region || ''; }
  }
  const provider = providerSel.value || 'bawaan';
  const entry = vpnPlaceEntry(acc, provider);
  const countrySel = el.querySelector('#vpnPanelCountry');
  /* Awal panel = negara tempat Muse tersedia prioritas akun ini
   * (US, Kanada, lalu lainnya); tersimpan bukan Muse tersedia
   * tidak ditampilkan sebagai tujuan. US paling atas daftar. */
  const prevCountry = keepChoice ? countrySel.value : reconnectPlaceOf(acc).country;
  const availSig = provider + '|' + MUSE_COUNTRIES.map((c) => availCountryOf('bawaan', c)).join(',');
  if (countrySel.dataset.sig !== availSig) {
  countrySel.dataset.sig = availSig;
  countrySel.innerHTML = '';
  /* v1.5.20 (user: "prioritaskan ke us", "indonesia Muse
   * tidak tersedia"): Amerika Serikat paling atas + tanda
   * prioritas, Indonesia ditandai Muse tidak tersedia, dan
   * pilihan awal panel US — bukan negara terdekat/Indo. */
  const countriesSorted = countriesByMusePriority();
  countriesSorted.forEach((c) => {
    const o = document.createElement('option'); o.value = c.code;
    o.textContent = c.name + ' (' + c.code + ') — ' + vpnCountryMark(provider, c.code)
      + museCountryTag(c.code);
    countrySel.appendChild(o);
  });
  }
  countrySel.value = prevCountry || 'US';
  fillVpnPanelRegions(keepChoice ? (el.querySelector('#vpnPanelRegion').value || '') : (entry.region || ''));
  const provGrid = el.querySelector('#vpnPanelProviders');
  if (provGrid.dataset.provider !== provider) {
  provGrid.dataset.provider = provider;
  provGrid.innerHTML = Object.keys(VPN_PROVIDERS).map((k) => {
    const logo = VPN_PROVIDER_LOGOS[k] || VPN_PROVIDER_LOGOS.bawaan;
    return '<button type="button" class="vpn-provider-tile' + (k === provider ? ' selected' : '') + '" data-vpn-provider="' + k + '" title="' + esc(VPN_PROVIDERS[k].label) + '">'
      + '<span class="vpn-provider-logo ' + logo.tile + '"><img src="' + logo.src + '" alt="" /></span>'
      + '<span class="vpn-provider-name">' + esc(VPN_PROVIDERS[k].label.replace(/ Basic$/, '')) + '</span>'
      + (k === 'bawaan' ? '<span class="vpn-provider-badge">Utama • prioritas US, Kanada</span>' : (k === 'tunnel' ? '<span class="vpn-provider-badge">tunnel • negara terdekat</span>' : '<span class="vpn-provider-badge is-laptop">aplikasi laptop</span>')) + '</button>';
  }).join('');
  }
  const countryMark = countrySel.value ? vpnCountryMark(provider, countrySel.value) : '◐ Mengecek…';
  const regionVal = el.querySelector('#vpnPanelRegion').value || '';
  const regionMark = regionVal ? vpnCityMark(provider, countrySel.value, regionVal) : countryMark;
  el.querySelector('#vpnPanelMarks').innerHTML =
    '<span class="vpn-mark-chip ' + vpnMarkClass(countryMark) + '">' + flagImgCls(countrySel.value, 'vpn-panel-flag') + 'Negara: ' + esc(countryMark) + '</span>'
    + '<span class="vpn-mark-chip ' + vpnMarkClass(regionMark) + '">' + flagImgCls(countrySel.value, 'vpn-panel-flag') + 'Wilayah: ' + esc(regionVal ? regionMark : 'kota mana saja') + '</span>';
  el.querySelector('#vpnPanelTitle').textContent = acc.name;
  const st = vpnStateOf(acc);
  const statusEl = el.querySelector('#vpnPanelStatus');
  statusEl.innerHTML = flagImgCls(st.exitCountry || countrySel.value, 'vpn-panel-flag') + '<span>' + esc(accountVpnLabel(acc)) + '</span>';
  statusEl.className = 'vpn-panel-status is-' + st.kind;
  el.querySelector('#vpnPanelNote').textContent = provider === 'tunnel'
    ? 'VPN Bawaan: tunnel WireGuard beneran jalan di latar belakang AkunHub, tanpa unduh aplikasi VPN ke laptop. Sama kayak proxy — nyalakan satuan akun ini saja, atau centang banyak akun sekaligus di modal VPN per akun (mis. 39 dari 40). Negara keluar tidak bisa dipilih: keluar di server terdekat (dari Indonesia biasanya tetap Indonesia — dan Indonesia: Muse tidak tersedia), pill menampilkan negara aslinya sesudah IP keluar terbukti. Semua akun VPN Bawaan berbagi IP keluar yang sama (satu tunnel, ringan); prioritas US / negara beda tiap akun pakai Proxy Bawaan.'
    : provider === 'bawaan'
    ? 'Coba proxy dulu, simpel: Bawaan AkunHub jalan di latar belakang untuk akun ini saja (semua layanan AI, bukan Muse saja), tanpa unduh aplikasi VPN. VPN provider lain tetap ada di pilihan atas. Negara/provider akun lain tidak berubah. ON hijau hanya sesudah IP keluar terbukti negara pilihan. Tanda negara langsung ● Tersedia / ✕ Tidak tersedia dari cek ringan di latar belakang (maks 4 uji bersamaan, hasil disimpan 10 menit, panel tetap bisa diklik ON/OFF kapan saja tanpa menunggu). Negara ✕ Tidak tersedia tetap bisa diklik ON — dicari kandidat lain dari semua sumber, ON hanya kalau IP keluarnya terbukti negara itu. Kota/wilayah pilihan diusahakan dulu; kalau tidak ketemu yang hidup, dipakai kota lain di negara yang sama dan kota aslinya ditampilkan (negara tidak diganti diam-diam). IP keluar tiap akun wajib beda-beda: IP yang sudah dipakai akun lain tidak diberikan ke akun ini. Pilihan ON/OFF tersimpan: sesudah AkunHub ditutup atau laptop dimatikan lalu dibuka lagi, akun ON menyala sendiri ke negara yang sama (proxy tersimpan dicoba dulu, pengganti negara sama kalau mati) dan akun OFF tetap OFF, sampai kamu sendiri mengubahnya. Jujur: proxy terverifikasi, bukan tunnel VPN. Tunnel beneran tanpa aplikasi laptop butuh server + config (mis. WireGuard dari akun Proton) atau WARP yang tidak bisa pilih negara — belum dibundel, jadi jalur ini tidak disebut tunnel.'
    : VPN_PROVIDERS[provider].label + ' adalah VPN seluruh Windows dari aplikasi resminya. AkunHub mengecek IP keluar akun ini; kalau masih negara asal, dicoba jalur Bawaan negara yang sama, kalau tetap gagal tetap OFF dengan alasannya di sini.';
  const toggleBig = el.querySelector('#vpnPanelToggleBig');
  if (toggleBig) {
    const wantOff = st.kind === 'on' || connDesiredOf(acc).on;
    toggleBig.innerHTML = '<span class="vpn-switch-track big"><span class="vpn-switch-knob"></span></span><span>' + (wantOff ? 'ON \u2014 klik sakelar untuk OFF' : 'OFF \u2014 klik sakelar untuk ON') + '</span>'; toggleBig.setAttribute('role','switch'); toggleBig.setAttribute('aria-checked', wantOff ? 'true' : 'false');
    toggleBig.className = 'vpn-panel-toggle-big ' + (wantOff ? 'is-off-action' : 'is-on-action');
    toggleBig.setAttribute('aria-pressed', st.kind === 'on' ? 'true' : 'false');
  }
  el.querySelector('[data-vpn-panel="on"]').textContent = st.kind === 'on' ? 'Matikan' : (connDesiredOf(acc).on ? 'Matikan (berhenti menyambung lagi)' : (provider === 'bawaan' ? 'Coba Proxy Bawaan Dulu (US)' : (provider === 'tunnel' ? 'Nyalakan VPN Bawaan' : 'Nyalakan VPN')));
  /* v1.5.11 (user nyasar ke ekstensi Chrome yang tidak bisa
   * dipasang di AkunHub): panel pihak ketiga menampilkan tombol
   * unduh aplikasi Windows resmi + panduan aktifkan langkah demi
   * langkah, negara pilihan disebut namanya. */
  const installBox = el.querySelector('#vpnPanelInstall');
  installBox.hidden = false;
  const provLabel = VPN_PROVIDERS[provider].label;
  const wantedCountry = countrySel.value ? countryNameOf(countrySel.value) : 'negara pilihanmu';
  const installBtn = el.querySelector('#vpnPanelInstallBtn');
  const noInstall = !!(VPN_INSTALL_GUIDES[provider] && VPN_INSTALL_GUIDES[provider].noInstall);
  installBtn.disabled = noInstall;
  installBtn.textContent = noInstall
    ? 'Tidak perlu pasang — ' + provLabel + ' sudah di dalam AkunHub'
    : '\u2B07 Cara pasang ' + provLabel + ' — buka halaman resmi Windows';
  const stepsEl = el.querySelector('#vpnPanelSteps');
  const stepsSig = provider + '|' + wantedCountry;
  if (stepsEl.dataset.sig !== stepsSig) {
    stepsEl.dataset.sig = stepsSig;
    stepsEl.innerHTML = vpnInstallGuideSteps(provider, wantedCountry)
      .map((step) => '<li>' + step + '</li>').join('');
  }
  const vpnPlace = st.kind === 'on' ? countryNameOf(st.exitCountry || countrySel.value || '') : '';
  const vpnStateEl = el.querySelector('#vpnPanelVpnState');
  /* v1.5.20 (user: "vpn juga kasi alamat ip"): baris VPN panel
   * sama seperti baris Proxy — negara + alamat IP keluar akun
   * ini (VPN Bawaan tunnel maupun VPN provider), bukan negara
   * saja. Kartu + daftar modal sudah menampilkan IP yang sama
   * lewat exitIpInfoOf untuk semua jalur, VPN termasuk. */
  vpnStateEl.innerHTML = flagImgCls(st.kind === 'on' ? (st.exitCountry || countrySel.value) : countrySel.value, 'vpn-panel-flag')
    + '<span>' + esc(st.kind === 'on' ? ((vpnPlace || 'Aktif') + ' \u2022 ' + exitIpInfoOf(acc).label) : ('Mati \u2022 pilihan ' + (countryNameOf(countrySel.value) || 'US'))) + '</span>';
  vpnStateEl.className = 'vpn-panel-state' + (st.kind === 'on' ? ' is-on' : '');
  const proxyOn = connModeOf(acc) === 'free' && st.kind === 'on';
  const proxyStateEl = el.querySelector('#vpnPanelProxyState');
  proxyStateEl.innerHTML = flagImgCls(proxyOn ? st.exitCountry : countrySel.value, 'vpn-panel-flag')
    + '<span>' + esc(vpnPanelProxyBusy ? 'Mengecek\u2026' : (proxyOn ? ((countryNameOf(st.exitCountry || '') || 'Aktif') + ' \u2022 ' + exitIpInfoOf(acc).label) : ('Mati \u2022 pilihan ' + (countryNameOf(countrySel.value) || 'US')))) + '</span>';
  proxyStateEl.className = 'vpn-panel-state' + (proxyOn ? ' is-proxy-on' : '');
  el.querySelector('[data-vpn-panel="proxy"]').textContent = connModeOf(acc) === 'free' ? 'Matikan Proxy' : 'Nyalakan Proxy Bawaan';
  const ipBox = el.querySelector('#vpnPanelIpCheck');
  if (ipBox && lastIpCheckByAcc.has(acc.id)) ipBox.innerHTML = lastIpCheckByAcc.get(acc.id);
  /* Negara/wilayah tampil bendera asli + tanda berwarna
   * Tersedia/Berbayar/Tidak tersedia, sama seperti menu VPN lain. */
  refreshVpnPicker(countrySel);
  refreshVpnPicker(el.querySelector('#vpnPanelRegion'));
  fillFastOpenPanel();
  fillAutoStartPanel();
  if (!urbanDesktopCache) refreshUrbanDesktop().then(() => fillAutoStartPanel());
  fillUrbanPanel();
  if (!urbanStatusCache) refreshUrbanStatus().then(() => fillUrbanPanel());
  if (!el.hidden) measureViewerTop(); /* tinggi panel berubah: halaman tab tetap di bawah panel */
}

/* v1.5.15 (user: jangan label belum-diuji, langsung Tersedia/Tidak
 * tersedia, langsung ON/OFF bisa): cek ketersediaan RINGAN di
 * latar belakang saat panel/modal dibuka — main menguji maks
 * 1-2 kandidat segar per negara, 4 bersamaan, hasil di-cache
 * 10 menit. Panel tidak menunggu: klik ON/OFF jalan seketika
 * walau cek belum selesai. ● Tersedia hanya kandidat yang
 * terbukti hidup + IP keluarnya negara itu; negara lain
 * ✕ Tidak tersedia (tidak ketemu kandidat hidup saat cek ini,
 * klik ON tetap mencoba semua sumber). */
/* v1.5.25: cek ketersediaan jalan latar belakang saja sesudah
 * daftar/panel tampil dan tidak ada aktivasi jalan — tidak
 * memblokir klik/buka daftar, tidak berebut jaringan dengan
 * pencarian proxy akun yang baru diklik. */
let availSweepScheduleTimer = null;
function scheduleAvailSweep(country) {
  if (availSweepScheduleTimer) return;
  availSweepScheduleTimer = setTimeout(() => {
    availSweepScheduleTimer = null;
    if ((typeof vpnActionBusy !== 'undefined' && vpnActionBusy.size) || (typeof vpnToggleBusy !== 'undefined' && vpnToggleBusy.size)) {
      scheduleAvailSweep(country); return;
    }
    refreshAvailSweep(country);
  }, 1200);
}
let availSweepBusy = false;
let availSweepAt = 0;
let availSweepPriority = '';
let availSweepPriorityStatus = '';
/* Tanda ketersediaan panel diperbarui di tempat: chip negara/
 * wilayah + tombol picker saja, panel tidak digambar ulang
 * (scroll tidak lompat, dropdown yang terbuka tidak tertutup). */
function refreshPanelAvailMarksInPlace() {
  const panel = document.getElementById('vpnPillPanel');
  if (!panel || panel.hidden || !vpnPanelAccId) return;
  const provider = panel.querySelector('#vpnPanelProvider').value || 'bawaan';
  const country = panel.querySelector('#vpnPanelCountry').value || '';
  const regionVal = panel.querySelector('#vpnPanelRegion').value || '';
  const countryMark = country ? vpnCountryMark(provider, country) : '◐ Mengecek…';
  const regionMark = regionVal ? vpnCityMark(provider, country, regionVal) : countryMark;
  const marks = panel.querySelector('#vpnPanelMarks');
  if (marks) marks.innerHTML =
    '<span class="vpn-mark-chip ' + vpnMarkClass(countryMark) + '">' + flagImgCls(country, 'vpn-panel-flag') + 'Negara: ' + esc(countryMark) + '</span>'
    + '<span class="vpn-mark-chip ' + vpnMarkClass(regionMark) + '">' + flagImgCls(country, 'vpn-panel-flag') + 'Wilayah: ' + esc(regionVal ? regionMark : 'kota mana saja') + '</span>';
  /* Picker button mark only; list rows update next open (cache sig). */
  const wrap = panel.querySelector('.vpn-picker[data-for="vpnPanelCountry"]');
  const markEl = wrap ? wrap.querySelector('.vpn-picker-btn .vpn-picker-mark') : null;
  if (markEl && provider === 'bawaan') {
    const m = countryMark + museCountryTag(country);
    if (markEl.textContent !== m) { markEl.textContent = m; markEl.className = 'vpn-picker-mark ' + vpnMarkClass(countryMark); }
  }
}
async function refreshAvailSweep(priorityCountry) {
  const prio = String(priorityCountry || '').toUpperCase();
  /* Negara pilihan beda / vonis Tidak tersedia: cek lagi lebih
   * cepat (2 menit) dengan kandidat segar, jangan ditahan
   * cache 10 menit. */
  const uncheckedMuse = MUSE_COUNTRIES.some((c) => availCountryOf('bawaan', c) === 'unchecked');
  if (document.hidden) return; /* v1.5.40: cek ketersediaan latar skip saat tersembunyi */
  const guardMs = (prio && prio !== availSweepPriority) ? 0
    : (uncheckedMuse ? 10 * 60 * 1000 /* v1.5.40: negara belum tercek tidak dipinda jaringan tiap menit */
      : (availSweepPriorityStatus === 'unavailable' ? AVAIL_UNAVAIL_FRESH_MS : AVAIL_FRESH_MS));
  if (availSweepBusy || (Date.now() - availSweepAt) < guardMs) return;
  if (!window.istana || !window.istana.checkFreeProxyAvailability) return;
  availSweepBusy = true;
  hookAvailabilityProgress();
  try {
    const res = await window.istana.checkFreeProxyAvailability({ country: priorityCountry || '', countries: MUSE_COUNTRIES });
    if (res && res.countries) {
      Object.keys(res.countries).forEach((code) => {
        const e = res.countries[code] || {};
        setAvail('bawaan', code, '', e.status === 'available' ? 'available' : 'unavailable', e.detail || '');
      });
      /* v1.5.19: negara yang TIDAK teruji di cek ini TIDAK
       * divonis Tidak tersedia (dulu semua negara di luar
       * sampel 100 kandidat dunia langsung Tidak tersedia —
       * itu akar label tidak akurat). Labelnya tetap
       * Mengecek… sampai negara itu dipilih (cek targeted
       * mendalam) atau masuk daftar segar berikutnya. Negara
       * yang sedang ON terbukti selalu Tersedia (provenOnCountry). */
      availSweepPriority = prio;
      availSweepPriorityStatus = (prio && res.countries[prio]) ? res.countries[prio].status : '';
      const anyAvail = Object.keys(res.countries).some((c) => res.countries[c].status === 'available');
      setAvail('bawaan', '', '', anyAvail ? 'available' : 'unavailable', '');
      availSweepAt = Date.now();
      await persist();
      refreshPanelAvailMarksInPlace();
      const modal = document.getElementById('vpnAllModal');
      if (modal && !modal.hidden && !vpnBulkBusy) fillVpnAllModal();
      /* v1.5.22: daftar Ganti negara yang sedang terbuka ikut
       * diperbarui — dulu tidak, jadi tandanya selamanya
       * Mengecek… walau ceknya sudah selesai (cuma 1 Tersedia). */
      refreshVpnCountryPop();
    }
  } catch (err) { /* cek gagal: tanda tetap Mengecek, ON/OFF tetap jalan */ }
  finally { availSweepBusy = false; }
}
let vpnPanelProxyBusy = false;
/* v1.5.17 Cek IP sekarang per akun: IP + negara/kota keluar
 * akun INI ditampilkan di panel, tanpa buka whoer. Dicek lewat
 * partisi akun itu sendiri (jalur yang sama dengan tabnya),
 * negara dicek dua sumber di main; hasil jujur apa adanya. */
const lastIpCheckByAcc = new Map();
async function checkAccountIpNow(acc) {
  if (!proxyAllowedForAccount(acc)) return;
  const el = vpnPanelEl();
  const box = el.querySelector('#vpnPanelIpCheck');
  if (box) box.textContent = 'Mengecek IP keluar ' + acc.name + '…';
  let r = null;
  try { r = await window.istana.verifyVpnExit({ serviceId: acc.serviceId, accountId: acc.id, proxy: effectiveProxyOf(acc) }); }
  catch (err) { r = { ok: false, error: cleanNetError(err) }; }
  const wanted = vpnWantedCountry(acc);
  let msg;
  if (r && r.ok) {
    msg = 'IP keluar ' + acc.name + ': ' + (r.exitIp || '-') + ' • ' + (r.countryName || countryNameOf(r.country) || r.country || '-')
      + (r.city ? ' (' + r.city + (r.region && r.region !== r.city ? ', ' + r.region : '') + ')' : '')
      + (wanted ? (r.country === wanted ? ' • cocok negara pilihan ' + countryNameOf(wanted) : ' • BUKAN negara pilihan ' + countryNameOf(wanted)) : '')
      + ' • dicek ' + (r.geoChecked || 1) + ' sumber geo.';
    if (!wanted || r.country === wanted) markAvailProven(r.country || wanted, r.city || r.region || '', r.exitIp || '');
    acc.vpnVerify = { status: (!wanted || r.country === wanted) ? 'verified' : 'failed', at: Date.now(), wanted,
      exitIp: r.exitIp || '', exitCountry: r.country || '', exitCountryName: r.countryName || '', region: r.region || '', city: r.city || '',
      reason: (!wanted || r.country === wanted) ? '' : msg };
    persistSoon(); refreshAccountVpnUi(acc);
  } else {
    msg = 'IP keluar ' + acc.name + ' belum terbaca: ' + ((r && r.error) || 'tidak diketahui') + '.';
  }
  const msgHtml = flagImgCls(r && r.ok ? r.country : wanted, 'vpn-panel-flag') + '<span>' + esc(msg) + '</span>';
  lastIpCheckByAcc.set(acc.id, msgHtml);
  toast(msg);
  fillVpnPanel(true);
  const box2 = el.querySelector('#vpnPanelIpCheck');
  if (box2) box2.innerHTML = msgHtml;
}
async function testAccountProxyNow(acc) {
  if (!proxyAllowedForAccount(acc)) return;
  if (vpnPanelProxyBusy) { toast('Proxy lagi dicek \u2014 tunggu sebentar ya.'); return; }
  vpnPanelProxyBusy = true; fillVpnPanel(true);
  const entry = vpnPlaceEntry(acc, 'bawaan');
  try {
    const inUse1596 = exitIpsInUse(acc.id); const found = await window.istana.findFreeProxy({ serviceId: acc.serviceId, accountId: acc.id, country: entry.country || '', region: entry.region || '', exclude: inUse1596.hosts, excludeIps: inUse1596.ips });
    toast('Tes proxy: HIDUP ' + (found.countryName || found.country || '') + (found.exitIp ? ' \u2022 IP keluar ' + found.exitIp : '') + '. Belum dinyalakan ke akun.');
  } catch (err) {
    toast('Tes proxy: tidak ketemu yang hidup \u2014 ' + cleanNetError(err));
  } finally { vpnPanelProxyBusy = false; fillVpnPanel(true); }
}
function openVpnPillPanel(acc, anchorEl) {
  if (!proxyAllowedForAccount(acc)) return;
  const el = vpnPanelEl();
  vpnPanelAccId = acc.id;
  fillVpnPanel(false);
  scheduleAvailSweep(reconnectPlaceOf(acc).country); /* latar belakang sesudah panel tampil, klik tidak menunggu */
  if (window.istana.warmFreeProxyCache) window.istana.warmFreeProxyCache({ countries: MUSE_COUNTRIES }).catch(() => {}); /* v1.5.30 panaskan kandidat cadangan ringan */
  el.hidden = false;
  if (searchInput) searchInput.focus({ preventScroll: true });
  const r = anchorEl && anchorEl.getBoundingClientRect ? anchorEl.getBoundingClientRect() : { left: 16, bottom: 16 };
  const w = el.offsetWidth || 320; const h = el.offsetHeight || 380;
  el.style.left = Math.max(8, Math.min(r.left, window.innerWidth - w - 8)) + 'px';
  el.style.top = Math.max(8, Math.min(r.bottom + 8, window.innerHeight - h - 8)) + 'px';
  measureViewerTop(); /* v1.5.22: halaman tab native digeser turun, panel tidak tertutup */
}

/* v1.5.9 (user: pas VPN diaktifkan malah keluar aplikasi ke
 * Chrome luar; harusnya ke Chrome di dalam AkunHub, membuka tab
 * akun itu sendiri — Muse 1 membuka Muse 1, semua akun ke akun
 * masing-masing): situs resmi VPN TIDAK PERNAH dibuka lewat
 * shell.openExternal. Halaman provider dibuka sebagai tab anak
 * DI DALAM AkunHub memakai partition + proxy akun itu sendiri,
 * judul tab nama akunnya. Tanpa akun tertentu (VPN Semua Akun /
 * tambah akun baru) tab browser internal AkunHub yang dipakai —
 * tetap di dalam aplikasi, tidak pernah keluar. */
async function openVpnSiteInApp(acc, url, label) {
  if (acc) {
    const openTab = tabs.find((t) => !t.isNewTab && t.accountId === acc.id);
    return openBrowserTabInternal({
      url, partition: partitionName(acc.serviceId, acc.id),
      name: acc.name, serviceId: acc.serviceId, accountId: acc.id,
      proxy: effectiveProxyOf(acc), kind: 'child',
      insertAfter: openTab ? openTab.tabId : undefined,
    });
  }
  return openBrowserTabInternal({
    url, partition: 'persist:browser', name: label || 'VPN',
    serviceId: 'browser', accountId: 'browser',
  });
}
async function turnOffAccountVpn(acc, opts) {
  /* Ingat mode yang dimatikan supaya satu klik OFF berikutnya
   * menyalakan jalur yang sama (proxy sendiri tetap proxy sendiri). */
  if (connModeOf(acc) === 'custom') acc.vpnToggleRestore = 'custom';
  else if (connModeOf(acc) === 'tunnel') acc.vpnToggleRestore = 'tunnel';
  else delete acc.vpnToggleRestore;
  acc.connMode = 'direct'; acc.freeProxy = null; delete acc.tunnelProxy; delete acc.vpnVerify; delete acc.vpnFallbackFrom;
  /* v1.5.20: OFF pilihan user ikut tersimpan — sesudah aplikasi/
   * laptop mati lalu dibuka lagi akun ini tetap OFF, tidak
   * menyala sendiri. */
  setConnDesired(acc, false, 'direct', vpnProviderOf(acc), '', '', { manual: true });
  await persist(); render(); renderTabStrip(); updateAddressBar();
  const openTab = tabs.find((t) => !t.isNewTab && t.accountId === acc.id);
  if (openTab) await window.istana.setProxy({ tabId: openTab.tabId, proxy: null, forceReload: true });
  if (!(opts && opts.quiet)) toast('VPN/Proxy dimatikan untuk ' + acc.name + ' — OFF manual ini tetap mati, tidak dinyalakan lagi sendiri, termasuk sesudah aplikasi/laptop dibuka lagi. Klik ON kalau mau menyalakan lagi.');
}
function refreshVpnPanelIfOpen(acc) { if (vpnPanelAccId === acc.id) fillVpnPanel(false); }
/* v1.5.20 (ERR_PROXY_CONNECTION_FAILED sering mengganggu):
 * proxy mati tidak boleh tetap nempel di partition akun —
 * halaman akun jadi putih walau pill sudah OFF. Sesudah
 * aktivasi gagal, proxy tab terbuka akun ini dilepas
 * (direct) dan halamannya dimuat ulang sendiri oleh
 * setProxy, jadi tidak ada halaman putih menunggu user.
 * Pilihan ON tersimpan tidak dihapus: watchdog tetap
 * mencoba pengganti hidup tempat Muse tersedia (US dulu). */
async function releaseDeadProxyFromOpenTabs(acc) {
  for (const t of tabs.filter((x) => !x.isNewTab && x.accountId === acc.id)) {
    try { await window.istana.setProxy({ tabId: t.tabId, proxy: null, forceReload: true }); } catch (e) { /* tab tidur/tutup */ }
  }
}

/* v1.5.12 (user: tidak mau VPN aplikasi laptop; koreksi: sekali
 * nyala HANYA satu akun, tiap akun VPN sendiri-sendiri di latar
 * belakang AkunHub, negara/provider per akun boleh beda-beda):
 * jalur utama = Bawaan AkunHub per akun, tanpa unduh provider.
 * Kandidat diuji hidup + IP keluar diverifikasi; gagal/wrong
 * negara = alasan asli dicatat lalu kandidat bersih BERIKUTNYA
 * dicoba (yang gagal di-exclude), sampai 3 kandidat. ON hanya
 * sesudah IP keluar terbukti negara pilihan akun itu. Jujur:
 * proxy terverifikasi, bukan tunnel VPN. Akun lain tidak
 * disentuh sama sekali. */
/* v1.5.17 (user: IP tiap akun harus beda-beda): kumpulkan IP
 * keluar + host proxy yang sedang dipakai akun LAIN (proxy
 * bawaan, tunnel, atau bukti verifikasi terakhir), lalu
 * kecualikan dari pencarian akun ini. Reservasi mencegah dua
 * akun yang dinyalakan bareng (bulk 39) kebagian IP yang sama
 * sebelum salah satunya sempat tersimpan. */
const reservedExitIps = new Map(); /* ip -> accountId */
function exitIpsInUse(exceptId) {
  const ips = new Set(); const hosts = new Set();
  for (const other of (Array.isArray(accounts) ? accounts : [])) {
    if (!other || other.id === exceptId || !proxyAllowedForAccount(other)) continue;
    /* v1.5.22: hanya akun yang benar-benar ON yang IP/host-nya
     * dikecualikan. Dulu host/IP lama akun OFF (36 akun berbagi
     * IP terakhir yang sama) ikut di-exclude, jadi pencarian
     * akun berikutnya kehabisan kandidat hidup — cuma 1 ON. */
    /* v1.5.23 (user: semua tetep nyala barengan jangan giliran):
     * akun pilihan-ON / akun Muse yang proxy-nya tersimpan tetap
     * memegang IP/host-nya walau bukti ON-nya sedang basi (>10
     * menit) — dulu IP-nya dianggap bebas, diambil akun lain,
     * lalu akun ini harus cari IP baru: nyalanya giliran. Akun
     * pilihan-OFF tetap tidak meng-exclude apa pun (v1.5.22). */
    const held = vpnStateOf(other).kind === 'on' || ((connDesiredOf(other).on || other.serviceId === 'muse') && other.freeProxy && other.freeProxy.host);
    if (!held) continue;
    for (const p of [other.freeProxy, other.tunnelProxy]) {
      if (p && p.exitIp) ips.add(String(p.exitIp));
      if (p && p.host && p.port) hosts.add(String(p.host) + ':' + String(p.port));
    }
    if (other.vpnVerify && other.vpnVerify.status === 'verified' && other.vpnVerify.exitIp) ips.add(String(other.vpnVerify.exitIp));
  }
  for (const [ip, owner] of reservedExitIps) if (owner !== exceptId) ips.add(ip);
  return { ips: [...ips], hosts: [...hosts] };
}
/* v1.5.31 (user: tapi tetap beda IP): IP keluar hasil
 * verifikasi akun ini TIDAK BOLEH sama dengan akun lain yang
 * sudah ON terbukti / sedang direservasi. Sama = akun ini
 * belum boleh ON hijau, kandidat itu dibuang dan dicari IP
 * lain. Ini penjaga sesudah verifikasi, melengkapi exclude +
 * reservasi sebelum verifikasi. */
function duplicateExitIpOwner(acc, exitIp) {
  if (!acc || !exitIp) return null;
  const ip = String(exitIp);
  const owner = reservedExitIps.get(ip);
  if (owner && owner !== acc.id) return owner;
  for (const other of accounts) {
    if (!other || other.id === acc.id) continue;
    const st = vpnStateOf(other);
    if (st.kind === 'on' && st.verify && String(st.verify.exitIp || '') === ip) return other.id;
  }
  return null;
}
/* v1.5.31 bukti IP unik akun Muse yang ON terbukti:
 * "ON N • IP unik N" — N unik harus sama dengan N ON. */
function museUniqueIpProof() {
  const muse = accounts.filter((a) => a.serviceId === 'muse');
  const onEntries = muse.filter((a) => vpnStateOf(a).kind === 'on')
    .map((a) => ({ id: a.id, ip: String((vpnStateOf(a).verify || {}).exitIp || '') }))
    .filter((e) => e.ip);
  const unique = new Set(onEntries.map((e) => e.ip)).size;
  return { total: muse.length, on: onEntries.length, unique, manualOff: muse.filter((a) => isManualOff(a)).length };
}
async function activateBawaanWithRetry(acc, country, region, opts) {
  if (!proxyAllowedForAccount(acc)) return { ok: false, skipped: true, reason: 'proxy/VPN hanya untuk AI dan AI agent' };
  /* v1.5.20: pilihan ON user dicatat dulu sebelum mencari, jadi
   * walau pencarian ini gagal / aplikasi ditutup di tengah,
   * pilihan ON-nya tetap tersimpan dan dipulihkan sendiri. */
  setConnDesired(acc, true, 'free', 'bawaan', country || '', region || '');
  const exclude = [...((opts && opts.exclude) || [])];
  const reasons = [];
  for (let attempt = 1; attempt <= 3; attempt += 1) {
    let found = null;
    const inUse = exitIpsInUse(acc.id);
    try {
      found = await window.istana.findFreeProxy({ serviceId: acc.serviceId, accountId: acc.id, country, region, exclude: [...exclude, ...inUse.hosts], excludeIps: inUse.ips });
    } catch (err) {
      reasons.push(cleanNetError(err));
      break;
    }
    /* Cek + reservasi IP tanpa jeda await: akun lain yang jalan
     * bareng tidak bisa mengambil IP yang sama. */
    if (found.exitIp && exitIpsInUse(acc.id).ips.includes(String(found.exitIp))) {
      reasons.push('IP keluar ' + found.exitIp + ' sudah dipakai akun lain, dicari yang beda');
      exclude.push(found.host + ':' + found.port);
      continue;
    }
    if (found.exitIp) reservedExitIps.set(String(found.exitIp), acc.id);
    if (country && found.country !== country) {
      reasons.push('tidak ada kandidat ' + countryNameOf(country) + ' yang hidup (yang hidup ' + (found.countryName || found.country) + ', tidak dipakai diam-diam)');
      break;
    }
    acc.connMode = 'free'; acc.freeProxy = found; acc.vpnProvider = 'bawaan';
    const entry = vpnPlaceEntry(acc, 'bawaan');
    entry.country = country || found.country || ''; entry.region = region || '';
    acc.vpnCountry = entry.country; acc.vpnRegion = entry.region; acc.freeCountry = entry.country;
    await persist();
    const st = await verifyAccountVpn(acc);
    if (st.kind === 'on' && duplicateExitIpOwner(acc, (st.verify || {}).exitIp || found.exitIp)) {
      /* IP sama dengan akun lain: belum boleh ON hijau. */
      if (found.exitIp) reservedExitIps.delete(String(found.exitIp));
      reasons.push('IP keluar ' + ((st.verify || {}).exitIp || found.exitIp) + ' sama dengan akun lain, dicari IP lain supaya tiap akun beda');
      exclude.push(found.host + ':' + found.port);
      acc.freeProxy = null;
      acc.vpnVerify = { status: 'failed', at: Date.now(), wanted: country || '', reason: reasons[reasons.length - 1] };
      continue;
    }
    if (st.kind === 'on') { if (found.exitIp) reservedExitIps.delete(String(found.exitIp)); return { ok: true, found, attempt, state: st }; }
    if (found.exitIp) reservedExitIps.delete(String(found.exitIp));
    reasons.push(vpnFailReason(acc));
    exclude.push(found.host + ':' + found.port);
    if (attempt < 3 && !(opts && opts.quiet)) toast('Kandidat Bawaan ' + attempt + ' belum terbukti (' + reasons[reasons.length - 1] + '). Mencoba kandidat bersih berikutnya untuk ' + acc.name + ' saja…');
  }
  /* v1.5.20: gagal BUKAN mematikan pilihan user — mode tetap
   * 'free' tanpa proxy (pill OFF jujur + alasan asli di bawah),
   * pilihan ON tersimpan tetap, dicoba lagi otomatis oleh
   * pemulihan/watchdog sampai terbukti atau user mematikan. */
  acc.connMode = 'free'; acc.freeProxy = null;
  acc.vpnVerify = { status: 'failed', at: Date.now(), wanted: country || '', reason: reasons.join('; ') || 'IP keluar belum terbukti negara pilihan' };
  await persist(); render(); renderTabStrip(); updateAddressBar();
  await releaseDeadProxyFromOpenTabs(acc);
  return { ok: false, reason: acc.vpnVerify.reason };
}

/* v1.5.22 (user: "ini kok bisanya cuma 1 ya"): nyalakan
 * BANYAK akun barengan dari satu pindaian kolam bersama —
 * kandidat diuji sekali di main, IP keluar beda-beda
 * dibagikan satu per akun (negara pilihan akun dulu, lalu
 * prioritas Muse tersedia US dulu), tiap akun diverifikasi
 * IP keluarnya sendiri. Gagal verifikasi / belum kebagian
 * dicoba ronde kedua dengan kandidat segar. ON hijau hanya
 * sesudah IP keluar akun itu terbukti negara yang tampil. */
async function activateManyBawaan(items, opts) {
  const results = new Map();
  let pending = items.filter((item) => proxyAllowedForAccount(item.acc)); /* v1.5.41: non-AI tidak ikut kolam */
  /* v1.5.54 (user: semua kartu Muse OFF): tandai SEMUA akun
   * target Menyambung… + pilihan ON tersimpan SEBELUM pindaian
   * kolam dimulai — dulu tanda itu baru dipasang sesudah dapat
   * kandidat/gagal, jadi selama pindaian lama semua pill
   * tampil OFF merah seolah tidak ada yang dikerjakan. */
  for (const item of pending) {
    const acc = item.acc;
    setConnDesired(acc, true, 'free', 'bawaan', item.country || 'US', '');
    const prevVerify = (acc.vpnVerify && typeof acc.vpnVerify === 'object') ? acc.vpnVerify : {};
    acc.vpnVerify = { ...prevVerify, status: 'checking', at: Date.now(), wanted: item.country || 'US' };
    setVpnPending(acc, 'menyambung otomatis');
  }
  const deadHosts = [];
  /* v1.5.23: ronde ditambah 2 -> 4 dengan kandidat segar tiap
   * ronde — yang belum kebagian tidak berhenti OFF, dicoba lagi
   * sampai kebagian (penjaga nyala di bawah mengulang terus). */
  for (let round = 1; round <= 4 && pending.length; round += 1) {
    const inUse = exitIpsInUse(null);
    let pool = { hits: [] };
    try {
      pool = await window.istana.findFreeProxyPool({ count: pending.length, countries: MUSE_COUNTRIES, exclude: [...deadHosts, ...inUse.hosts], excludeIps: inUse.ips });
    } catch (err) { pool = { hits: [], error: cleanNetError(err) }; }
    const hits = (pool.hits || []).slice();
    const assigned = [];
    const stillPending = [];
    for (const item of pending) {
      let idx = hits.findIndex((h) => h.country === item.country);
      if (idx === -1 && hits.length) idx = 0; /* tempat Muse tersedia berikutnya, label aslinya tampil */
      if (idx === -1) { stillPending.push(item); continue; }
      const hit = hits.splice(idx, 1)[0];
      assigned.push({ item, hit });
    }
    let next = 0;
    async function verifyWorker() {
      while (next < assigned.length) {
        const { item, hit } = assigned[next]; next += 1;
        const acc = item.acc;
        if (hit.exitIp) reservedExitIps.set(String(hit.exitIp), acc.id);
        acc.connMode = 'free'; acc.freeProxy = hit; acc.vpnProvider = 'bawaan';
        const entry = vpnPlaceEntry(acc, 'bawaan');
        entry.country = hit.country; entry.region = '';
        acc.vpnCountry = hit.country; acc.vpnRegion = ''; acc.freeCountry = hit.country;
        setConnDesired(acc, true, 'free', 'bawaan', hit.country, '');
        const st = await verifyAccountVpn(acc);
        const dupOwner = st.kind === 'on' ? duplicateExitIpOwner(acc, (st.verify || {}).exitIp || hit.exitIp) : null;
        if (hit.exitIp) reservedExitIps.delete(String(hit.exitIp));
        if (st.kind === 'on' && dupOwner) {
          /* IP sama dengan akun lain: belum ON, cari IP lain ronde berikutnya. */
          acc.freeProxy = null;
          acc.vpnVerify = { status: 'failed', at: Date.now(), wanted: hit.country || '', reason: 'IP keluar ' + ((st.verify || {}).exitIp || hit.exitIp) + ' sama dengan akun lain, dicari IP lain supaya tiap akun beda' };
          deadHosts.push(hit.host + ':' + hit.port); stillPending.push(item);
        }
        else if (st.kind === 'on') results.set(acc.id, { ok: true, found: hit, state: st });
        else { deadHosts.push(hit.host + ':' + hit.port); stillPending.push(item); }
        refreshAccountVpnUi(acc);
        if (opts && opts.onProgress) opts.onProgress(results.size, items.length);
      }
    }
    await Promise.all(Array.from({ length: 8 }, () => verifyWorker())); /* v1.5.23: verifikasi 8 bareng, bukan giliran */
    pending = stillPending;
    await persist();
  }
  for (const item of pending) {
    const acc = item.acc;
    acc.connMode = 'free'; acc.freeProxy = null;
    acc.vpnVerify = { status: 'failed', at: Date.now(), wanted: item.country || 'US', reason: 'belum ketemu kandidat hidup tempat Muse tersedia (US dulu) dengan IP beda dari akun lain — pilihan ON tersimpan, dicoba lagi otomatis' };
    setConnDesired(acc, true, 'free', 'bawaan', item.country || 'US', '');
    results.set(acc.id, { ok: false, reason: acc.vpnVerify.reason });
    refreshAccountVpnUi(acc);
  }
  /* v1.5.54: proses selesai — pending dibersihkan; yang gagal
   * tetap Menyambung… dari status failed + pilihan ON, yang
   * berhasil ON hijau terbukti. */
  for (const item of items) if (item && item.acc) setVpnPending(item.acc, '');
  await persist();
  return results;
}

/* Negara/wilayah pilihan terakhir akun ini dari provider mana pun,
 * supaya satu klik OFF langsung menyala Bawaan ke negara itu tanpa
 * unduh aplikasi laptop. Pilihan per akun tetap milik akun itu. */
function savedPlaceOf(acc) {
  const provider = vpnProviderOf(acc);
  const entry = vpnPlaceEntry(acc, provider);
  if (entry.country) return { country: entry.country, region: entry.region || '' };
  const b = vpnPlaceEntry(acc, 'bawaan');
  /* v1.5.20 (user: "prioritaskan ke us", "itu kan ke indo",
   * "indonesia Muse tidak tersedia"): belum ada negara pilihan =
   * Amerika Serikat. Dulu kosong = negara mana saja yang ketemu
   * / tunnel server terdekat, jadinya Indonesia. */
  return { country: b.country || acc.freeCountry || acc.vpnCountry || 'US', region: b.region || '' };
}
/* Tempat prioritas untuk nyalakan satuan/banyak: negara tempat
 * Muse tersedia pilihan user tetap dihormati; kosong atau
 * negara tempat Muse tidak tersedia (termasuk Indonesia)
 * diganti US, prioritas pertama daftar 50 + Hong Kong.
 * Pilihan di luar daftar yang disengaja lewat
 * panel tetap bisa dinyalakan dari panel, tidak diblokir. */
function priorityPlaceOf(acc) {
  const place = savedPlaceOf(acc);
  if (!place.country || !isMuseCountry(place.country)) return { country: 'US', region: '' };
  return place;
}
/* v1.5.25 RECONNECT WAJIB Muse tersedia (user: ketika putus
 * dan harus nyambung lagi otomatis, nyambungnya ke negara
 * Muse available): SEMUA jalur reconnect/watchdog/proxy
 * mati/pemulihan pilihan ON memakai tempat ini — negara
 * pilihan tersimpan yang Muse tersedia dihormati; kosong /
 * Indonesia / bukan Muse tersedia = US dulu, lalu Kanada,
 * lalu Muse tersedia lain yang hidup. Tidak pernah reconnect
 * ke Indonesia/negara tidak tersedia. */
function reconnectPlaceOf(acc) {
  const desired = connDesiredOf(acc);
  const saved = savedPlaceOf(acc);
  const country = [desired.country, saved.country, acc.freeCountry, acc.vpnCountry]
    .find((c) => c && isMuseCountry(c)) || 'US';
  return { country, region: country === saved.country ? (saved.region || '') : '' };
}
async function activateBawaanMuseFallback(acc, country, region, opts) {
  const first = (country && isMuseCountry(country)) ? country : 'US';
  const tried = [];
  for (const c of [first, 'US', 'CA']) {
    if (tried.includes(c)) continue;
    tried.push(c);
    const r = await activateBawaanWithRetry(acc, c, c === first ? (region || '') : '', opts);
    if (r.ok) return r;
  }
  /* US + Kanada belum ketemu: kolam bersama negara tempat Muse
   * tersedia lain yang hidup (urutan prioritas), IP beda. */
  const results = await activateManyBawaan([{ acc, country: 'US' }]);
  const pooled = results.get(acc.id);
  if (pooled && pooled.ok) return pooled;
  return { ok: false, reason: (pooled && pooled.reason) || 'belum ketemu kandidat hidup negara tempat Muse tersedia (US, Kanada, lalu lainnya) — pilihan ON tersimpan, dicoba lagi otomatis' };
}
/* IP keluar akun untuk ditampilkan di kartu + daftar modal:
 * ON terbukti = "IP saat ini" (IP yang sedang dipakai),
 * OFF = "IP terakhir" berlabel jujur,
 * belum pernah terbukti = disebut belum terbukti. */
function exitIpInfoOf(acc) {
  if (!acc) return { ip: '', city: '', on: false, label: 'IP \u2014 belum terbukti' };
  if (!proxyAllowedForAccount(acc)) return { ip: '', city: '', on: false, label: '' };
  const st = vpnStateOf(acc);
  const v = st.verify || {};
  const px = effectiveProxyOf(acc);
  const ip = (st.kind === 'on' && v.exitIp) || (px && px.exitIp) || v.exitIp || '';
  const city = v.city || (px && (px.city || px.region)) || '';
  if (st.kind === 'on' && ip) return { ip, city, on: true, label: 'IP saat ini ' + ip + (city ? ' \u2022 ' + city : '') };
  if (ip) return { ip, city, on: false, label: 'IP terakhir ' + ip + (city ? ' \u2022 ' + city : '') };
  return { ip: '', city: '', on: false, label: 'IP \u2014 belum terbukti' };
}
/* v1.5.16 (user: "vpn cuma bisa ke 1 akun? buat sama kayak
 * proxy"): VPN Bawaan = tunnel WireGuard di dalam AkunHub.
 * Satu tunnel melayani semua akun; menyalakan akun ini hanya
 * mengarahkan partition akun ini ke SOCKS5 tunnel lokal, akun
 * lain tidak disentuh. ON hijau hanya sesudah IP keluar akun
 * ini terbukti lewat tunnel; negara yang tampil negara keluar
 * aslinya (tidak bisa dipilih, dinyatakan jujur). */
async function activateTunnelAccount(acc, opts) {
  if (!proxyAllowedForAccount(acc)) return { ok: false, skipped: true, reason: 'proxy/VPN hanya untuk AI dan AI agent' };
  setConnDesired(acc, true, 'tunnel', 'tunnel', '', '');
  let r = null;
  try { r = await window.istana.ensureVpnTunnel(); }
  catch (err) { r = { ok: false, error: cleanNetError(err) }; }
  if (!r || !r.ok) {
    acc.connMode = 'tunnel'; delete acc.tunnelProxy; /* v1.5.20: pilihan ON tetap tersimpan, OFF jujur + alasan */
    acc.vpnVerify = { status: 'failed', at: Date.now(), wanted: '', reason: (r && r.error) || 'tunnel belum terhubung' };
    await persist(); render(); renderTabStrip(); updateAddressBar();
    await releaseDeadProxyFromOpenTabs(acc);
    return { ok: false, reason: acc.vpnVerify.reason };
  }
  acc.connMode = 'tunnel'; acc.freeProxy = null; acc.vpnProvider = 'tunnel';
  acc.tunnelProxy = { host: r.host, port: r.port, country: r.country || '', countryName: r.countryName || '', region: r.region || '', city: r.city || '', exitIp: r.exitIp || '' };
  delete acc.vpnFallbackFrom;
  await persist();
  const st = await verifyAccountVpn(acc);
  if (st.kind === 'on') return { ok: true, state: st };
  const reason = vpnFailReason(acc);
  acc.connMode = 'tunnel'; delete acc.tunnelProxy; /* v1.5.20: pilihan ON tetap tersimpan */
  await persist(); render(); renderTabStrip(); updateAddressBar();
  await releaseDeadProxyFromOpenTabs(acc);
  return { ok: false, reason };
}
/* Terapkan pilihan panel SEKARANG (sekali klik): provider +
 * negara + wilayah yang sedang tampil langsung dinyalakan
 * untuk akun ini. Tunnel negara tidak bisa dipilih: memilih
 * negara = pindah Proxy Bawaan negara itu (dinyatakan jujur).
 * Akun Muse + negara tempat Muse tidak tersedia: ditolak, tidak
 * pernah dinyalakan ke Indonesia/negara tidak tersedia. */
function applyVpnPanelChoice(acc) {
  if (!proxyAllowedForAccount(acc)) return;
  const el = vpnPanelEl();
  let provider = el.querySelector('#vpnPanelProvider').value || 'bawaan';
  const country = el.querySelector('#vpnPanelCountry').value || 'US';
  const region = el.querySelector('#vpnPanelRegion').value || '';
  if (acc.serviceId === 'muse' && country && !isMuseCountry(country)) {
    toast(countryNameOf(country) + ': Muse tidak tersedia di negara itu — ' + acc.name + ' tidak dinyalakan ke sana. Pilih negara tempat Muse tersedia (US, Kanada dulu), sekali klik langsung pindah + nyala.');
    fillVpnPanel(false);
    return;
  }
  if (provider === 'tunnel' && country) {
    provider = 'bawaan';
    el.querySelector('#vpnPanelProvider').value = 'bawaan';
    toast('VPN Bawaan tunnel negara keluarnya server terdekat, tidak bisa dipilih — pindah ke Proxy Bawaan ' + countryNameOf(country) + ' untuk ' + acc.name + ' (IP beda tiap akun).');
  }
  activateAccountVpn(acc, provider, provider === 'tunnel' ? '' : country, provider === 'tunnel' ? '' : region, { fromPanelPick: true });
}
async function activateAccountVpnFromPanel(acc) {
  if (!proxyAllowedForAccount(acc)) return;
  const el = vpnPanelEl();
  const provider = el.querySelector('#vpnPanelProvider').value || 'bawaan';
  const country = el.querySelector('#vpnPanelCountry').value || 'US';
  const region = country ? (el.querySelector('#vpnPanelRegion').value || '') : '';
  await activateAccountVpn(acc, provider, country, region);
}
/* Nyalakan VPN satu akun (panel + satu klik pill memakai jalur
 * yang sama persis): ON hijau hanya sesudah IP keluar terbukti
 * negara pilihan; gagal = tetap OFF + alasan asli. */
/* v1.5.25 antrean aksi per akun, pilihan TERAKHIR menang:
 * klik berkali-kali ganti negara/jalur saat proses sebelumnya
 * jalan tidak lagi diabaikan (itu yang terasa macet) — pilihan
 * terakhir disimpan dan diterapkan begitu proses ini selesai.
 * Umpan balik pending tampil instan di pill. */
const vpnActionBusy = new Set();
const vpnActionQueued = new Map(); /* accId -> {type, provider, country, region, opts} */
async function activateAccountVpn(acc, provider, country, region, opts) {
  if (!acc || !proxyAllowedForAccount(acc)) return;
  if (vpnActionBusy.has(acc.id) || (vpnToggleBusy.has(acc.id) && !(opts && opts.fromToggle))) {
    vpnActionQueued.set(acc.id, { type: 'activate', provider, country, region, opts });
    setVpnPending(acc, 'antre pilihan terakhir');
    toast('Pilihan terakhir ' + acc.name + ' disimpan — diterapkan begitu proses ini selesai, tidak perlu klik berkali-kali.');
    return;
  }
  vpnActionBusy.add(acc.id);
  setVpnPending(acc, 'menyalakan');
  try {
    await activateAccountVpnNow(acc, provider, country, region, opts);
    while (vpnActionQueued.has(acc.id)) {
      const next = vpnActionQueued.get(acc.id);
      vpnActionQueued.delete(acc.id);
      if (next.type === 'off') await turnOffAccountVpn(acc);
      else await activateAccountVpnNow(acc, next.provider, next.country, next.region, next.opts);
    }
  } finally {
    vpnActionBusy.delete(acc.id);
    setVpnPending(acc, '');
    refreshVpnPanelIfOpen(acc);
  }
}
async function activateAccountVpnNow(acc, provider, country, region, opts) {
  /* Akun Muse tidak pernah dinyalakan ke negara tempat Muse tidak
   * tersedia (termasuk Indonesia) dari jalur mana pun. */
  if (acc.serviceId === 'muse' && provider !== 'tunnel' && country && !isMuseCountry(country)) {
    toast(countryNameOf(country) + ': Muse tidak tersedia di negara itu — ' + acc.name + ' tidak dinyalakan ke sana. Pilih US/Kanada/negara tempat Muse tersedia lain.');
    return;
  }
  if (!vpnCountryUsable(provider, country)) {
    toast(vpnCountryMark(provider, country) + ': negara itu tidak tersedia di ' + VPN_PROVIDERS[provider].label + ' — pilih negara bertanda ● Tersedia. Akun tidak diubah.');
    return;
  }
  if (!country && provider !== 'tunnel') country = 'US'; /* prioritas US, bukan negara terdekat/Indo */
  /* v1.5.58: jalur ini hanya dari klik user (pill/panel/negara/
   * ganti jalur) — catat pilihan ON user supaya tersimpan. */
  setConnDesired(acc, true, provider === 'bawaan' ? 'free' : provider, provider, country || '', region || '', { manual: true });
  acc.vpnProvider = provider;
  const entry = vpnPlaceEntry(acc, provider);
  entry.country = country; entry.region = region;
  delete acc.vpnFallbackFrom;
  if (provider === 'tunnel') {
    toast('Menyalakan VPN Bawaan (tunnel di dalam AkunHub, tanpa unduh aplikasi) untuk ' + acc.name + ' saja, lalu mengecek IP keluarnya…');
    const r = await activateTunnelAccount(acc);
    if (r.ok && acc.serviceId === 'muse' && !isMuseCountry(r.state.exitCountry)) {
      /* Tunnel keluar negara tempat Muse tidak tersedia (biasanya
       * Indonesia): akun Muse tidak boleh ON di sana — pindah
       * Proxy Bawaan negara tempat Muse tersedia, US lalu Kanada. */
      toast('VPN Bawaan keluar di ' + countryNameOf(r.state.exitCountry) + ' — Muse tidak tersedia di sana, jadi ' + acc.name + ' dipindah Proxy Bawaan negara tempat Muse tersedia (US, Kanada dulu), IP beda tiap akun.');
      const place = priorityPlaceOf(acc);
      const fb = await activateBawaanMuseFallback(acc, place.country, place.region || '');
      refreshVpnPanelIfOpen(acc);
      toast(fb.ok ? 'ON — ' + acc.name + ' aktif lewat Proxy Bawaan → ' + countryNameOf(vpnStateOf(acc).exitCountry) + ' • ' + exitIpInfoOf(acc).label + '.' : 'OFF — ' + fb.reason + '.');
      return;
    }
    refreshVpnPanelIfOpen(acc);
    toast(r.ok ? 'ON — ' + acc.name + ' aktif lewat VPN Bawaan → ' + countryNameOf(r.state.exitCountry) + ' • ' + exitIpInfoOf(acc).label + ' (tunnel WireGuard di dalam AkunHub, IP keluar terverifikasi; negara keluar server terdekat, tidak bisa dipilih).' : 'OFF — ' + r.reason + '.');
    return;
  }
  if (provider === 'bawaan') {
    acc.vpnCountry = country; acc.vpnRegion = region; acc.freeCountry = country;
    toast('Mencari jalur Bawaan ' + countryNameOf(country) + (country === 'US' ? ' (prioritas US)' : (country === 'ID' ? ' — catatan: Indonesia: Muse tidak tersedia' : '')) + ' untuk ' + acc.name + ' saja di latar belakang AkunHub (tanpa unduh aplikasi VPN), lalu mengecek IP keluarnya…');
    const r = await activateBawaanWithRetry(acc, country, region);
    refreshVpnPanelIfOpen(acc);
    toast(r.ok ? 'ON — ' + acc.name + ' aktif lewat Bawaan AkunHub → ' + countryNameOf(r.state.exitCountry) + ((r.found && (r.found.city || r.found.regionName)) ? ', ' + (r.found.city || r.found.regionName) : '') + ((r.found && r.found.exitIp) ? ' • IP ' + r.found.exitIp + ' (beda dari akun lain)' : '') + ((r.found && r.found.regionFallbackFrom) ? '. Kota pilihan ' + r.found.regionFallbackFrom + ' tidak ketemu yang hidup, dipakai kota ini di negara yang sama.' : '') + ' (IP keluar terverifikasi, proxy terverifikasi bukan tunnel VPN).' : 'OFF — ' + r.reason + '.');
    return;
  }
  acc.connMode = 'vpn'; acc.freeProxy = null;
  setConnDesired(acc, true, 'vpn', provider, country || '', region || '');
  await persist(); render(); renderTabStrip();
  toast('Mengecek IP keluar ' + acc.name + ' — ON hijau hanya kalau terbukti ' + (country ? countryNameOf(country) : 'negara pilihan') + '…');
  const st = await verifyAccountVpn(acc, { fallback: true });
  refreshVpnPanelIfOpen(acc);
  if (st.kind !== 'on') {
    if (!(opts && opts.fromPanelPick)) await openVpnSiteInApp(acc, VPN_PROVIDERS[provider].installUrl || VPN_PROVIDERS[provider].url, VPN_PROVIDERS[provider].label);
    toast('OFF — ' + vpnFailReason(acc) + '. Hubungkan ' + VPN_PROVIDERS[provider].label + ' ke ' + (country ? countryNameOf(country) : 'negara pilihan') + '; AkunHub mengecek ulang otomatis. Mau langsung nyala per akun: klik tile Bawaan AkunHub.');
  }
}
/* v1.5.20 PEMULIHAN OTOMATIS (user: hidupin proxy tetap hidup
 * meski laptop dimatikan, pas laptop dinyalakan + buka AkunHub
 * proxy tetap jalan ON, tidak mati dan tidak berubah kecuali
 * user ganti/matiin):
 * - Saat AkunHub dibuka, akun pilihan-ON dipulihkan sendiri di
 *   latar belakang (dashboard langsung bisa dipakai, tidak
 *   menunggu). Akun pilihan-OFF tidak disentuh sama sekali.
 * - Proxy Bawaan: proxy tersimpan dicoba DULU persis apa adanya
 *   (host/port sama -> IP keluar sama kalau masih hidup). Kalau
 *   sudah mati/negara berubah, dicari pengganti bersih negara +
 *   wilayah pilihan yang sama, IP beda dari akun lain; negara
 *   tidak pernah diganti diam-diam.
 * - VPN Bawaan: tunnel dijalankan lagi di dalam AkunHub
 *   (registrasi tersimpan terenkripsi, tanpa unduh laptop).
 * - Proxy sendiri / VPN Sistem: diverifikasi apa adanya, tidak
 *   diganti jalur lain diam-diam.
 * - ON hijau hanya sesudah IP keluar terbukti lagi. Gagal =
 *   tetap OFF jujur + alasan asli di pill/panel, pilihan ON
 *   tersimpan TIDAK dihapus, dicoba lagi otomatis (45 detik +
 *   3 menit sesudah mulai — jaringan laptop baru nyala sering
 *   belum siap — lalu watchdog ringan 5 menit maks 2 akun, dan
 *   saat jaringan kembali online).
 * - Ringan: maks 2 akun jalan bareng, jeda antar akun, daftar
 *   sumber proxy di-cache main 5 menit, tidak ada render penuh
 *   per akun (pill saja). */
let connRestoreBusy = false;
let connRestoreLastReport = '';
let connRestoreRetryTimer = null;
async function restoreAccountConnection(acc) {
  if (!proxyAllowedForAccount(acc)) return { ok: false, skipped: true, reason: 'proxy/VPN hanya untuk AI dan AI agent' };
  const desired = connDesiredOf(acc);
  if (!desired.on) return { ok: false, skipped: true, reason: 'pilihan OFF tersimpan' };
  if (vpnStateOf(acc).kind === 'on') return { ok: true, already: true };
  if (vpnToggleBusy.has(acc.id)) return { ok: false, skipped: true, reason: 'lagi diproses' };
  vpnToggleBusy.add(acc.id);
  try {
    /* v1.5.25: reconnect SEMUA jalur wajib negara tempat Muse
     * tersedia (US, Kanada, lalu lainnya), IP beda tiap akun.
     * Tunnel/custom/VPN yang keluar negara tempat Muse tidak
     * tersedia atau gagal = pindah Proxy Bawaan Muse tersedia,
     * tidak pernah reconnect ke Indonesia/negara tidak tersedia. */
    const reconnectMuse = async (exclude) => {
      const place = reconnectPlaceOf(acc);
      const r = await activateBawaanMuseFallback(acc, place.country, place.region || '', { exclude: exclude || [], quiet: true });
      return r.ok ? { ok: true, replaced: true } : { ok: false, reason: r.reason };
    };
    if (desired.mode === 'tunnel') {
      const r = await activateTunnelAccount(acc, { quiet: true });
      if (r.ok && isMuseCountry(r.state.exitCountry)) return { ok: true };
      return reconnectMuse([]);
    }
    if (desired.mode === 'custom') {
      if (acc.proxy && acc.proxy.host) {
        acc.connMode = 'custom'; acc.proxy.enabled = true;
        const st = await verifyAccountVpn(acc);
        if (st.kind === 'on' && isMuseCountry(st.exitCountry)) return { ok: true };
      }
      return reconnectMuse([]);
    }
    if (desired.mode === 'vpn') {
      acc.connMode = 'vpn';
      const st = await verifyAccountVpn(acc);
      if (st.kind === 'on' && isMuseCountry(st.exitCountry)) return { ok: true };
      return reconnectMuse([]);
    }
    /* Proxy Bawaan (free): negara tempat Muse tersedia pilihan
     * tersimpan; bukan Muse tersedia = US/Kanada/lainnya. */
    const place = reconnectPlaceOf(acc);
    const country = place.country;
    const region = desired.region || place.region || '';
    const saved = (acc.freeProxy && acc.freeProxy.host && isMuseCountry(acc.freeProxy.country)) ? acc.freeProxy : null;
    if (saved) {
      acc.connMode = 'free';
      const st = await verifyAccountVpn(acc);
      if (st.kind === 'on' && isMuseCountry(st.exitCountry)) return { ok: true, sameProxy: true, exitIp: (st.verify && st.verify.exitIp) || saved.exitIp || '' };
      const dead = saved.host + ':' + saved.port;
      const r = await activateBawaanMuseFallback(acc, country, region, { exclude: [dead], quiet: true });
      return r.ok ? { ok: true, replaced: true } : { ok: false, reason: r.reason };
    }
    const r = await activateBawaanMuseFallback(acc, country, region, { quiet: true });
    return r.ok ? { ok: true } : { ok: false, reason: r.reason };
  } catch (err) {
    return { ok: false, reason: cleanNetError(err) };
  } finally {
    vpnToggleBusy.delete(acc.id);
    refreshAccountVpnUi(acc);
  }
}
async function restoreSavedConnections(opts) {
  if (connRestoreBusy || vpnBulkBusy) return { total: 0, on: 0, failed: 0, busy: true };
  const list = accounts.filter((acc) => proxyAllowedForAccount(acc) && connDesiredOf(acc).on && vpnStateOf(acc).kind !== 'on');
  if (!list.length) { connRestoreLastReport = ''; return { total: 0, on: 0, failed: 0 }; }
  connRestoreBusy = true;
  let on = 0; const failures = [];
  try {
    /* v1.5.22: akun Proxy Bawaan dipulihkan barengan dari satu
     * pindaian kolam (IP beda-beda, US dulu) — dulu per akun
     * 2 pekerja menguji ulang kandidat yang sama, hasilnya
     * cuma 1 yang ON. Jalur lain (tunnel/custom/VPN) tetap
     * satu-satu seperti sebelumnya. */
    const freeItems = [];
    const others = [];
    for (const acc of list) {
      const d = connDesiredOf(acc);
      if ((d.mode === 'free' || !d.mode) && !vpnToggleBusy.has(acc.id)) { vpnToggleBusy.add(acc.id); freeItems.push({ acc, country: reconnectPlaceOf(acc).country }); }
      else others.push(acc);
    }
    if (freeItems.length) {
      const results = await activateManyBawaan(freeItems);
      for (const item of freeItems) {
        const r = results.get(item.acc.id);
        if (r && r.ok) on += 1; else failures.push(item.acc.name + ': ' + ((r && r.reason) || 'belum terbukti'));
        vpnToggleBusy.delete(item.acc.id);
      }
    }
    let next = 0;
    async function worker() {
      while (next < others.length) {
        const acc = others[next]; next += 1;
        const r = await restoreAccountConnection(acc);
        if (r.ok) on += 1;
        else if (!r.skipped) failures.push(acc.name + ': ' + (r.reason || 'belum terbukti'));
        await new Promise((res) => setTimeout(res, 400));
      }
    }
    await Promise.all([worker(), worker(), worker(), worker()]);
    await applyProxyToOpenTabs(list.map((a) => a.id));
  } finally { connRestoreBusy = false; }
  const failed = failures.length;
  connRestoreLastReport = 'Pemulihan pilihan ON tersimpan: ON ' + on + ' dari ' + list.length + ' akun'
    + (failed ? ' • OFF ' + failed + ' (alasan asli di pill/panel akunnya, dicoba lagi otomatis)' : '') + '.';
  if (typeof logEvent === 'function') logEvent(connRestoreLastReport);
  persistSoon(); updateVpnAllButton(); updateAddressBar();
  if (opts && opts.announce) toast(connRestoreLastReport);
  return { total: list.length, on, failed, failures };
}
function scheduleConnRestoreRetry(round) {
  /* v1.5.23: percobaan ulang TIDAK berhenti di ronde 2 — jeda
   * membesar sampai maks 5 menit, terus dicoba sampai semua
   * nyala (penjaga nyala tiap menit juga jalan). */
  if (connRestoreRetryTimer) return;
  const delay = Math.min(45000 * Math.pow(2, round - 1), 5 * 60 * 1000);
  connRestoreRetryTimer = setTimeout(async () => {
    connRestoreRetryTimer = null;
    const r = await restoreSavedConnections({ announce: false }).catch(() => null);
    if (r && r.failed > 0) scheduleConnRestoreRetry(round + 1);
  }, delay);
}
/* v1.5.23 (user: "buat semua tetep nyala dong jangan giliran,
 * harus nyala dan tetep nyala ke negara available muse.
 * kunci !!!"): PENJAGA NYALA — tiap menit memastikan SEMUA
 * akun Muse + semua akun pilihan-ON nyala BARENGAN, bukan
 * giliran:
 * - Akun Muse SELALU dijaga nyala lewat Proxy Bawaan per akun
 *   (IP beda tiap akun) ke negara tempat Muse tersedia (US
 *   dulu); yang OFF / lewat tunnel-Urban IP bersama / negara
 *   bukan tempat Muse tersedia dipindah ke jalur itu sendiri.
 *   Proxy sendiri yang sudah terbukti tempat Muse tersedia
 *   tidak diubah. Mematikan akun Muse manual akan dinyalakan
 *   lagi otomatis oleh penjaga ini (kunci user).
 * - Akun lain pilihan-ON dijaga nyala di jalurnya sendiri;
 *   pilihan-OFF akun bukan Muse tidak disentuh.
 * - Yang belum nyala dinyalakan SEMUA SEKALIGUS dari satu
 *   pindaian kolam bersama (bukan maks 2 per 5 menit seperti
 *   watchdog lama — itu yang bikin giliran), dan diulang tiap
 *   menit sampai semua terbukti ON. Gagal = OFF jujur + alasan
 *   asli, tidak pernah ON palsu, dicoba lagi ronde berikutnya.
 * - Bukti ON diperbarui sebelum kedaluwarsa (umur >7 menit
 *   dicek ulang paralel, semua akun bukan cuma tab terbuka),
 *   jadi pill tidak jatuh OFF cuma karena bukti basi.
 * Ringan: penjaga hanya bekerja kalau ada yang belum nyala /
 * buktinya mau basi; semua nyala + bukti segar = tidak ada
 * request sama sekali. */
let connKeeperBusy = false;
let connKeeperCursor = 0; /* v1.5.56: giliran cek latar satu akun */
/* v1.5.56 ENTENG: cek proxy berkala hanya untuk akun yang sedang
 * aktif dibuka, ditambah SATU akun latar bergiliran per ronde
 * (5 menit) supaya pilihan ON tetap dijaga tanpa memindai kolam
 * semua akun tiap menit. Akun lain dibuktikan saat dibuka, atau
 * saat user menekan ON massal manual (jalur itu tidak diubah). */
function activeAccountId() {
  const t = (typeof activeTab === 'function') ? activeTab() : null;
  return (t && t.accountId) || '';
}
function keeperScopeIds(candidates) {
  const activeId = activeAccountId();
  const ids = new Set();
  if (activeId && candidates.some((a) => a.id === activeId)) ids.add(activeId);
  const rest = candidates.filter((a) => a.id !== activeId);
  if (rest.length) {
    ids.add(rest[connKeeperCursor % rest.length].id);
    connKeeperCursor += 1;
  }
  return ids;
}
const openingAccountIds = new Set(); /* v1.5.52: akun yang sedang dibuka didahulukan; penjaga latar akun lain menunggu sampai halamannya tampil */
let connKeeperTimer = null;
function museKeepOnTarget(acc) {
  if (!acc || acc.serviceId !== 'muse') return false;
  if (!isUserOn(acc)) return false; /* v1.5.58: keeper tidak menyalakan Muse yang belum di-ON user */
  const st = vpnStateOf(acc);
  const mode = connModeOf(acc);
  if (st.kind === 'on' && isMuseCountry(st.exitCountry) && (mode === 'free' || mode === 'custom')) return false;
  return true;
}
async function keepAllConnectionsOn() {
  if (document.hidden) return { skipped: true, hidden: true }; /* v1.5.40: keeper lokal 60 detik tetap jalan, tes jaringan dilewati saat jendela tersembunyi; manual OFF tetap OFF, reconnect otomatis saat terlihat lagi */
  if (openingAccountIds.size) return { skipped: true, opening: true }; /* v1.5.52: jangan berebut jaringan dengan akun yang sedang dibuka */
  if (connKeeperBusy || vpnBulkBusy || connRestoreBusy) return { skipped: true };
  connKeeperBusy = true;
  try {
    const expiring = accounts.filter((acc) => {
      const v = acc.vpnVerify;
      return proxyAllowedForAccount(acc) && connDesiredOf(acc).on /* v1.5.58: hanya pilihan ON user */
        && v && v.status === 'verified' && v.at && (Date.now() - v.at) > 15 * 60 * 1000 /* v1.5.40: network hanya bukti stale >15 menit */
        && !vpnToggleBusy.has(acc.id);
    });
    let ei = 0;
    async function refreshWorker() {
      while (ei < expiring.length) { const acc = expiring[ei]; ei += 1; await verifyAccountVpn(acc).catch(() => {}); }
    }
    const expiringScope = keeperScopeIds(expiring);
    const expiringScoped = expiring.filter((a) => expiringScope.has(a.id));
    ei = 0;
    async function refreshWorkerScoped() {
      while (ei < expiringScoped.length) { const acc = expiringScoped[ei]; ei += 1; await verifyAccountVpn(acc).catch(() => {}); }
    }
    if (expiringScoped.length) await refreshWorkerScoped();
    const freeItems = [];
    const others = [];
    for (const acc of accounts) {
      if (!proxyAllowedForAccount(acc)) continue; /* v1.5.41: keeper tidak menyentuh non-AI */
      if (vpnToggleBusy.has(acc.id)) continue;
      if (acc.serviceId === 'muse') {
        if (!museKeepOnTarget(acc)) continue;
        vpnToggleBusy.add(acc.id);
        freeItems.push({ acc, country: reconnectPlaceOf(acc).country });
        continue;
      }
      const d = connDesiredOf(acc);
      if (!d.on || vpnStateOf(acc).kind === 'on') continue;
      if (d.mode === 'free' || !d.mode) { vpnToggleBusy.add(acc.id); freeItems.push({ acc, country: reconnectPlaceOf(acc).country }); }
      else others.push(acc);
    }
    /* v1.5.56: hanya akun aktif + satu giliran latar per ronde;
     * kandidat lain dilepas kuncinya dan menunggu giliran/dibuka. */
    const scopeIds = keeperScopeIds([...freeItems.map((i) => i.acc), ...others]);
    for (let i = freeItems.length - 1; i >= 0; i -= 1) {
      if (!scopeIds.has(freeItems[i].acc.id)) { vpnToggleBusy.delete(freeItems[i].acc.id); freeItems.splice(i, 1); }
    }
    for (let i = others.length - 1; i >= 0; i -= 1) {
      if (!scopeIds.has(others[i].id)) others.splice(i, 1);
    }
    let on = 0; let failed = 0; const newlyOnIds = [];
    if (freeItems.length) {
      const results = await activateManyBawaan(freeItems);
      for (const item of freeItems) {
        const r = results.get(item.acc.id);
        if (r && r.ok) { on += 1; newlyOnIds.push(item.acc.id); } else failed += 1;
        vpnToggleBusy.delete(item.acc.id);
        refreshAccountVpnUi(item.acc);
      }
    }
    let oi = 0;
    async function otherWorker() {
      while (oi < others.length) {
        const acc = others[oi]; oi += 1;
        const r = await restoreAccountConnection(acc).catch(() => ({ ok: false }));
        if (r && r.ok) { on += 1; newlyOnIds.push(acc.id); } else if (!r || !r.skipped) failed += 1;
        refreshAccountVpnUi(acc);
      }
    }
    if (others.length) await otherWorker(); /* v1.5.56: satu-satu, sangat ringan */
    if (freeItems.length || others.length) {
      await applyProxyToOpenTabs(newlyOnIds);
      persistSoon(); updateVpnAllButton(); updateAddressBar();
      if (typeof logEvent === 'function') logEvent('Penjaga nyala: ' + on + ' akun terbukti ON barengan' + (failed ? ', ' + failed + ' belum kebagian kandidat hidup (dicoba lagi otomatis tiap menit sampai nyala)' : '') + '.');
    }
    return { on, failed, total: freeItems.length + others.length };
  } finally { connKeeperBusy = false; }
}
/* v1.5.27: penjaga tidak pernah menyerah — selama masih ada
 * akun pilihan-ON yang belum terbukti, ronde berikutnya selalu
 * dijadwalkan; jeda ringan membesar 1→2→5 menit (maks) supaya
 * tidak lemot, dan kembali 1 menit begitu semua nyala. Jaringan
 * kembali online = langsung coba lagi (lihat startConnRestore). */
let connKeeperDelayMs = 5 * 60 * 1000; /* v1.5.56: ronde latar 5 menit, bukan tiap menit */
function scheduleConnKeeper() {
  if (connKeeperTimer) return;
  connKeeperTimer = setTimeout(async () => {
    connKeeperTimer = null;
    const r = await keepAllConnectionsOn().catch(() => null);
    if (r && r.failed > 0) connKeeperDelayMs = Math.min(connKeeperDelayMs * 2, 15 * 60 * 1000);
    else connKeeperDelayMs = 5 * 60 * 1000;
    scheduleConnKeeper();
  }, connKeeperDelayMs);
}
function startConnKeeper() {
  scheduleConnKeeper();
}
let connRestoreStarted = false;
function startConnRestore() {
  if (connRestoreStarted) return;
  connRestoreStarted = true;
  /* Jeda sebentar sesudah dashboard tampil: UI tidak tertahan,
   * jaringan laptop yang baru nyala diberi waktu siap. */
  setTimeout(async () => {
    /* v1.5.31: Urban otomatis (sesudah user aktifkan sekali)
     * diluncurkan sekali di latar belakang; dashboard sudah
     * tampil duluan, start tidak macet. Connect tetap user
     * klik di aplikasi Urban. */
    if (autoStartSettings.urbanAutoLaunch) launchUrbanDesktopNow().catch(() => {});
    else refreshUrbanDesktop().catch(() => {});
    /* v1.5.23: langsung penjaga nyala — semua akun Muse +
     * pilihan-ON dinyalakan barengan dari satu kolam, bukan
     * pemulihan giliran maks 2. v1.5.31: progres jujur +
     * bukti IP unik tampil; OFF manual tidak dinyalakan. */
    autoStartProgress = 'proxy/VPN hanya nyala kalau kamu klik ON'; /* v1.5.58 */
    fillAutoStartPanel();
    const r = await keepAllConnectionsOn().catch(() => null);
    autoStartProgress = '';
    fillAutoStartPanel();
    if (r && r.total) {
      const proof = museUniqueIpProof();
      toast('Proxy ringan: akun aktif + giliran latar dijaga, ' + r.on + ' terbukti ON' + (r.failed ? ', ' + r.failed + ' dicoba lagi otomatis' : '')
        + ' • Akun Muse ON ' + proof.on + ' dari ' + proof.total + ' • IP unik ' + proof.unique
        + (proof.manualOff ? ' • ' + proof.manualOff + ' OFF manual tetap mati' : '') + '.');
    }
    /* v1.5.56: gagal latar menunggu ronde keeper berikutnya,
     * tidak ada pindaian ulang semua akun. */
  }, 1500);
  startConnKeeper();
  window.addEventListener('online', () => {
    /* Jaringan kembali: langsung coba lagi, jeda direset. */
    connKeeperDelayMs = 5 * 60 * 1000;
    keepAllConnectionsOn().catch(() => {}); /* v1.5.56: online = akun aktif + satu giliran, bukan pindai semua */
  });
}

/* v1.5.9 (user: pas diklik saat OFF jadi ON): satu klik titik+
 * ON/OFF pada pill langsung menyalakan VPN pilihan tersimpan
 * akun itu (provider + negara + wilayah terakhir) dan ON hijau
 * hanya sesudah IP keluar terbukti; klik saat ON langsung
 * mematikan. Bendera+negara+▾ tetap membuka panel pilihan.
 * Klik beruntun saat proses jalan diabaikan, tidak dobel. */
const vpnToggleBusy = new Set();
async function toggleAccountVpn(acc, anchorEl) {
  if (!acc || !proxyAllowedForAccount(acc)) return;
  if (vpnToggleBusy.has(acc.id) || vpnActionBusy.has(acc.id)) {
    /* Klik saat proses jalan: pilihan terakhir antre, tidak diabaikan. */
    const wantOff = vpnStateOf(acc).kind === 'on' || connDesiredOf(acc).on;
    vpnActionQueued.set(acc.id, wantOff ? { type: 'off' } : { type: 'activate', provider: 'bawaan', country: reconnectPlaceOf(acc).country, region: reconnectPlaceOf(acc).region || '', opts: {} });
    setVpnPending(acc, wantOff ? 'antre matikan' : 'antre nyalakan');
    toast('Pilihan terakhir ' + acc.name + ' disimpan — diterapkan begitu proses ini selesai.');
    return;
  }
  setVpnPending(acc, 'proses');
  vpnToggleBusy.add(acc.id);
  try {
    const panel = document.getElementById('vpnPillPanel');
    if (panel && !panel.hidden && vpnPanelAccId === acc.id) { panel.hidden = true; vpnPanelAccId = null; measureViewerTop(); }
    if (vpnStateOf(acc).kind === 'on' || connDesiredOf(acc).on) { await turnOffAccountVpn(acc); return; } /* v1.5.61: tombol OFF saat Menyambung langsung mematikan */
    if (acc.vpnToggleRestore === 'custom' && acc.proxy && acc.proxy.enabled && acc.proxy.host) {
      delete acc.vpnToggleRestore;
      acc.connMode = 'custom'; acc.freeProxy = null;
      setConnDesired(acc, true, 'custom', 'bawaan', (acc.proxy && acc.proxy.country) || '', '', { manual: true });
      await persist(); render(); renderTabStrip(); updateAddressBar();
      const st = await verifyAccountVpn(acc);
      toast(st.kind === 'on' ? 'Proxy sendiri aktif lagi → ' + countryNameOf(st.exitCountry) + ' (IP keluar terverifikasi).' : 'Proxy sendiri belum terbukti — ' + vpnFailReason(acc) + '.');
      return;
    }
    /* v1.5.12: satu klik OFF = Bawaan AkunHub akun ini saja di
     * latar belakang, tanpa unduh aplikasi laptop, ke negara
     * pilihan terakhir akun ini. Provider lain hanya kalau user
     * sendiri memilihnya di panel bendera. */
    if (acc.vpnToggleRestore === 'tunnel' || vpnProviderOf(acc) === 'tunnel') {
      delete acc.vpnToggleRestore;
      await activateAccountVpn(acc, 'tunnel', '', '', { fromToggle: true });
      return;
    }
    const place = reconnectPlaceOf(acc);
    await activateAccountVpn(acc, 'bawaan', place.country, place.region || '', { fromToggle: true });
  } finally {
    vpnToggleBusy.delete(acc.id);
    setVpnPending(acc, '');
    if (vpnActionQueued.has(acc.id) && !vpnActionBusy.has(acc.id)) {
      const next = vpnActionQueued.get(acc.id); vpnActionQueued.delete(acc.id);
      if (next.type === 'off') turnOffAccountVpn(acc).catch(() => {});
      else activateAccountVpn(acc, next.provider, next.country, next.region, next.opts).catch(() => {});
    }
  }
}
document.addEventListener('click', (e) => {
  const toggle = e.target.closest('[data-vpn-pill-toggle]');
  if (toggle) {
    const acc = accounts.find((a) => a.id === toggle.dataset.vpnPillToggle);
    if (!acc) return;
    e.preventDefault(); e.stopPropagation(); e.stopImmediatePropagation();
    /* v1.5.14 (user: pill kartu langsung nyalain): zona titik+
     * ON/OFF langsung menyalakan akun ini saja lewat Proxy
     * Bawaan di latar belakang / langsung mematikan — panel
     * TIDAK dibuka dulu. Zona bendera+negara di bawah tetap
     * membuka panel pilihan. */
    toggleAccountVpn(acc, toggle.closest('.vpn-pill') || toggle);
    return;
  }
  const kindBtn = e.target.closest('[data-vpn-pill-kind]');
  if (kindBtn) {
    const acc = accounts.find((a) => a.id === kindBtn.dataset.vpnPillKind);
    if (!acc) return;
    e.preventDefault(); e.stopPropagation(); e.stopImmediatePropagation();
    switchAccountRouteKind(acc);
    return;
  }
  const countryBtn = e.target.closest('[data-vpn-pill-country]');
  if (countryBtn) {
    const acc = accounts.find((a) => a.id === countryBtn.dataset.vpnPillCountry);
    if (!acc) return;
    e.preventDefault(); e.stopPropagation(); e.stopImmediatePropagation();
    openVpnCountryPop(acc, countryBtn.closest('.vpn-pill') || countryBtn);
    return;
  }
  const pill = e.target.closest('[data-vpn-pill]');
  if (!pill) return;
  const acc = accounts.find((a) => a.id === pill.dataset.vpnPill);
  if (!acc) return;
  e.preventDefault(); e.stopPropagation(); e.stopImmediatePropagation();
  openVpnPillPanel(acc, pill.closest('.vpn-pill') || pill);
});

/* v1.5.21 pill tiga zona (ide user, versi simpel):
 * - KIRI label VPN/Proxy: ganti jalur VPN <-> Proxy akun ini
 *   saja. Sedang ON / pilihan ON tersimpan = jalur lain langsung
 *   dinyalakan (VPN = VPN Bawaan tunnel negara terdekat, Proxy
 *   = Proxy Bawaan prioritas Muse tersedia US dulu). Sedang OFF
 *   = hanya pilihan jalurnya diganti, tetap OFF.
 * - TENGAH ⚙/▾: ubah semua, panel lengkap seperti sebelumnya.
 * - KANAN lambang+negara: daftar negara simpel (Muse tersedia
 *   50 + Hong Kong, US dulu, bendera asli + tanda Tersedia);
 *   klik negara = pindah ke negara itu lewat Proxy Bawaan
 *   (tunnel VPN negara keluarnya tidak bisa dipilih, dinyatakan
 *   jujur di daftar), provider laptop tetap providernya.
 * Titik+ON/OFF tidak berubah: nyala/mati langsung. */
async function switchAccountRouteKind(acc) {
  if (!acc || !proxyAllowedForAccount(acc)) return;
  /* v1.5.25 sekali klik label VPN/Proxy = langsung ganti jalur
   * + nyalakan akun itu (termasuk dari OFF). Antrean pilihan
   * terakhir di activateAccountVpn menangani klik beruntun. */
  const kind = vpnPillKindOf(acc);
  setVpnPending(acc, 'ganti jalur');
  if (kind === 'VPN') {
    const place = reconnectPlaceOf(acc);
    await activateAccountVpn(acc, 'bawaan', place.country, place.region || '');
  } else {
    await activateAccountVpn(acc, 'tunnel', '', '');
  }
  setVpnPending(acc, '');
}
let vpnCountryPopAccId = null;
/* v1.5.22: hasil cek negara tampil progresif — tiap negara
 * yang selesai langsung mengubah tandanya di daftar Ganti
 * negara/panel/modal yang terbuka, tanpa menunggu 51 negara. */
let availProgressHooked = false;
function hookAvailabilityProgress() {
  if (availProgressHooked || !window.istana || !window.istana.onAvailabilityProgress) return;
  availProgressHooked = true;
  let lastPaint = 0;
  window.istana.onAvailabilityProgress((data) => {
    if (!data || !data.code) return;
    setAvail('bawaan', data.code, '', data.status === 'available' ? 'available' : 'unavailable', data.detail || '');
    const now = Date.now();
    if (now - lastPaint < 400) return;
    lastPaint = now;
    refreshVpnCountryPop();
    refreshPanelAvailMarksInPlace();
  });
}
function refreshVpnCountryPop() {
  const el = document.getElementById('vpnCountryPop');
  if (!el || el.hidden || !vpnCountryPopAccId) return;
  /* v1.5.22 (milih negara macet): tanda Tersedia/Mengecek
   * diperbarui DI TEMPAT per baris — daftar tidak digambar
   * ulang, jadi scroll tidak balik ke atas dan klik yang
   * sedang ditekan tidak hilang di tengah cek negara. */
  /* v1.5.25 ringan: hanya baris Muse tersedia + negara kini
   * yang tandanya disegarkan (baris lain tetap), jadi sapuan
   * latar tidak pernah membuat klik terasa berat. */
  const accNow = accounts.find((a) => a.id === vpnCountryPopAccId);
  const curNow = accNow ? vpnCurrentCountry(accNow) : '';
  el.querySelectorAll('[data-vpn-country-pick]').forEach((row) => {
    const code = row.dataset.vpnCountryPick;
    if (!isMuseCountry(code) && code !== curNow) return;
    const markEl = row.querySelector('.vpn-country-mark');
    if (!markEl) return;
    const mark = availMark(availCountryOf('bawaan', code));
    if (markEl.textContent !== mark) {
      markEl.textContent = mark;
      markEl.className = 'vpn-country-mark ' + vpnMarkClass(mark);
    }
  });
}

/* v1.5.36 kolom pencarian negara: ketik nama/kode, daftar
 * tersaring langsung di tempat (tanpa gambar ulang, ringan);
 * bendera + Tersedia/Tidak tersedia + Mengecek tetap; klik
 * hasil sekali = pilih + nyala seperti sebelumnya; Enter =
 * pilih hasil pertama yang terlihat. */
function filterVpnCountryPop(query) {
  const el = document.getElementById('vpnCountryPop');
  if (!el) return;
  const q = String(query || '').trim().toLowerCase();
  let visible = 0; const groupVisible = { muse: 0, nonmuse: 0 };
  el.querySelectorAll('[data-vpn-country-pick]').forEach((row) => {
    const hay = row.dataset.vpnCountrySearch || '';
    const show = !q || hay.includes(q);
    row.hidden = !show;
    if (show) { visible++; groupVisible[isMuseCountry(row.dataset.vpnCountryPick) ? 'muse' : 'nonmuse']++; }
  });
  el.querySelectorAll('[data-vpn-country-group]').forEach((g) => { g.hidden = groupVisible[g.dataset.vpnCountryGroup] === 0; });
  const empty = el.querySelector('[data-vpn-country-empty]');
  if (empty) empty.hidden = visible !== 0;
}
function vpnCountryPopEl() {
  let el = document.getElementById('vpnCountryPop');
  if (el) return el;
  el = document.createElement('div');
  el.id = 'vpnCountryPop';
  el.className = 'vpn-country-pop';
  el.hidden = true;
  document.body.appendChild(el);
  el.addEventListener('click', async (e) => {
    const full = e.target.closest('[data-vpn-country-full]');
    const acc = accounts.find((a) => a.id === vpnCountryPopAccId);
    if (full) {
      el.hidden = true; vpnCountryPopAccId = null; measureViewerTop();
      if (acc) openVpnPillPanel(acc, full);
      return;
    }
    const b = e.target.closest('[data-vpn-country-pick]');
    if (!b || !acc) return;
    el.hidden = true; vpnCountryPopAccId = null; measureViewerTop();
    await pickAccountCountrySimple(acc, b.dataset.vpnCountryPick);
  });
  el.addEventListener('input', (e) => {
    if (e.target.closest('[data-vpn-country-search-input]')) filterVpnCountryPop(e.target.value);
  });
  el.addEventListener('keydown', (e) => {
    if (!e.target.closest('[data-vpn-country-search-input]')) return;
    if (e.key === 'Enter') {
      e.preventDefault();
      const first = el.querySelector('[data-vpn-country-pick]:not([hidden])');
      if (first) first.click();
    }
  });
  document.addEventListener('click', (e) => {
    if (!el.hidden && !el.contains(e.target) && !e.target.closest('[data-vpn-pill-country]')) { el.hidden = true; vpnCountryPopAccId = null; measureViewerTop(); }
  });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') { el.hidden = true; vpnCountryPopAccId = null; measureViewerTop(); } });
  return el;
}
function renderVpnCountryPop(acc) {
  const el = vpnCountryPopEl();
  const st = vpnStateOf(acc);
  const current = st.exitCountry || reconnectPlaceOf(acc).country;
  /* v1.5.25 instan dari cache: daftar dibangun SEKALI, buka
   * berikutnya hanya memperbarui kepala + tanda sekarang +
   * tanda ketersediaan di tempat (tidak gambar ulang, scroll
   * tidak lompat, klik tidak hilang). Negara Muse tersedia
   * 50+Hong Kong paling atas urutan prioritas US, Kanada,
   * lalu lainnya berlabel Muse tersedia; negara tempat Muse tidak
   * tersedia di bawahnya, tidak pernah dipilih otomatis. */
  if (!el.dataset.built) {
    el.dataset.built = '1';
    const rowFor = (c) => '<button type="button" class="vpn-country-row" data-vpn-country-pick="' + c.code + '" data-vpn-country-search="' + esc((c.name + ' ' + c.code).toLowerCase()) + '" title="Sekali klik pindah + nyalakan ke ' + esc(c.name) + '">'
      + flagImgHTML(c.code)
      + '<span class="vpn-country-name">' + esc(c.name) + (c.code === 'US' ? ' ★' : '') + '</span>'
      + '<span class="vpn-country-tag ' + (isMuseCountry(c.code) ? 'is-muse' : 'is-nonmuse') + '">' + (isMuseCountry(c.code) ? 'Tersedia' : 'Tidak tersedia') + '</span>'
      + '<span class="vpn-country-mark mark-belum">◐ Mengecek…</span>'
      + '<span class="vpn-country-now" hidden>sekarang</span>'
      + '</button>';
    const sorted = countriesByMusePriority();
    const museRows = sorted.filter((c) => isMuseCountry(c.code)).map(rowFor).join('');
    const otherRows = sorted.filter((c) => !isMuseCountry(c.code)).map(rowFor).join('');
    el.innerHTML = '<div class="vpn-country-head"><b></b><span></span></div>'
      + '<input type="search" class="vpn-country-search" data-vpn-country-search-input="1" placeholder="Cari negara… nama atau kode (mis. Kanada / CA)" aria-label="Cari negara" autocomplete="off" spellcheck="false">'
      + '<div class="vpn-country-list">'
      + '<div class="vpn-country-group is-muse" data-vpn-country-group="muse">● Tersedia — US, Kanada dulu</div>' + museRows
      + '<div class="vpn-country-group is-nonmuse" data-vpn-country-group="nonmuse">✕ Tidak tersedia</div>' + otherRows
      + '<div class="vpn-country-empty" data-vpn-country-empty="1" hidden>Tidak ditemukan — coba nama atau kode negara lain.</div>'
      + '</div>'
      + '<div class="vpn-country-note">Sekali klik negara tersedia = langsung pindah + nyala lewat Proxy Bawaan (IP beda tiap akun). VPN Bawaan tunnel negara keluarnya server terdekat, tidak bisa dipilih.</div>'
      + '<button type="button" class="vpn-country-full" data-vpn-country-full="1">Ubah semua (panel lengkap)…</button>';
  }
  const head = el.querySelector('.vpn-country-head');
  head.querySelector('b').innerHTML = flagImgCls(current, 'vpn-panel-flag') + 'Ganti negara';
  head.querySelector('span').textContent = acc.name + ' • sekarang ' + countryNameOf(current) + ' • Tersedia, US lalu Kanada dulu';
  el.querySelectorAll('[data-vpn-country-pick]').forEach((row) => {
    const isCur = row.dataset.vpnCountryPick === current;
    row.classList.toggle('is-current', isCur);
    const now = row.querySelector('.vpn-country-now');
    if (now) now.hidden = !isCur;
  });
  refreshVpnCountryPop();
}
function openVpnCountryPop(acc, anchorEl) {
  if (!proxyAllowedForAccount(acc)) return;
  const el = vpnCountryPopEl();
  vpnCountryPopAccId = acc.id;
  const panel = document.getElementById('vpnPillPanel');
  if (panel && !panel.hidden) { panel.hidden = true; vpnPanelAccId = null; measureViewerTop(); }
  renderVpnCountryPop(acc);
  const searchInput = el.querySelector('[data-vpn-country-search-input]');
  if (searchInput) { searchInput.value = ''; filterVpnCountryPop(''); }
  hookAvailabilityProgress();
  scheduleAvailSweep(reconnectPlaceOf(acc).country);
  if (window.istana.warmFreeProxyCache) window.istana.warmFreeProxyCache({ countries: MUSE_COUNTRIES }).catch(() => {});
  el.hidden = false;
  const r = anchorEl && anchorEl.getBoundingClientRect ? anchorEl.getBoundingClientRect() : { left: 16, bottom: 16 };
  const w = el.offsetWidth || 300; const h = el.offsetHeight || 420;
  el.style.left = Math.max(8, Math.min(r.left, window.innerWidth - w - 8)) + 'px';
  el.style.top = Math.max(8, Math.min(r.bottom + 8, window.innerHeight - h - 8)) + 'px';
  measureViewerTop(); /* v1.5.22: halaman tab native digeser turun, daftar negara tidak tertutup */
}
async function pickAccountCountrySimple(acc, country) {
  if (!acc || !country || !proxyAllowedForAccount(acc)) return;
  /* v1.5.25 sekali klik negara = langsung pindah + nyalakan
   * akun itu (termasuk dari OFF), tanpa langkah tambahan.
   * Akun Muse + negara tempat Muse tidak tersedia ditolak. */
  if (acc.serviceId === 'muse' && !isMuseCountry(country)) {
    toast(countryNameOf(country) + ': Muse tidak tersedia di negara itu — ' + acc.name + ' tidak dinyalakan ke sana. Pilih US/Kanada/negara tempat Muse tersedia lain, sekali klik langsung pindah + nyala.');
    return;
  }
  setVpnPending(acc, 'pindah negara');
  const provider = vpnProviderOf(acc);
  if (provider !== 'bawaan' && provider !== 'tunnel' && connModeOf(acc) === 'vpn') {
    await activateAccountVpn(acc, provider, country, '', { fromPanelPick: true });
  } else {
    await activateAccountVpn(acc, 'bawaan', country, '');
  }
  setVpnPending(acc, '');
}

/* v1.5.12 (user: "proxy bisa nyalain satuan dan semua kan?
 * misal ada 40 akun, yg di nyalain 39 akun"): satuan tetap dari
 * pill kartu; banyak sekaligus = centang pilihan user di modal
 * ini (mis. 39 dari 40), yang tidak dicentang TIDAK disentuh
 * sama sekali. Tiap akun terpilih dinyalakan Proxy Bawaan di
 * latar belakang ke negara pilihan terakhir akun itu, dicek IP
 * keluarnya sendiri-sendiri; laporan ON/OFF jujur per akun. */
const vpnBulkSelected = new Set();
let vpnBulkBusy = false;
let vpnBulkQuery = '';
function aiAccountsForVpn() {
  /* v1.5.41: hanya akun AI + AI agent (kategori layanan),
   * bukan medsos/marketplace/email/lainnya. */
  return ((typeof accounts !== 'undefined' && Array.isArray(accounts)) ? accounts : [])
    .filter((acc) => proxyAllowedForAccount(acc));
}
function vpnBulkVisible() {
  const q = vpnBulkQuery.trim().toLowerCase();
  const list = aiAccountsForVpn();
  if (!q) return list;
  return list.filter((acc) => {
    const svc = svcById(acc.serviceId);
    return (acc.name + ' ' + (acc.email || '') + ' ' + (acc.workLabel || '') + ' ' + (svc ? svc.name : acc.serviceId) + ' ' + exitIpInfoOf(acc).ip).toLowerCase().includes(q);
  });
}
function renderVpnBulkList() {
  const box = $('#vpnBulkList');
  if (!box) return;
  const all = aiAccountsForVpn();
  /* Buang pilihan akun yang sudah tidak ada. */
  const ids = new Set(all.map((a) => a.id));
  [...vpnBulkSelected].forEach((id) => { if (!ids.has(id)) vpnBulkSelected.delete(id); });
  const visible = vpnBulkVisible();
  box.innerHTML = visible.length ? visible.map((acc) => {
    const svc = svcById(acc.serviceId);
    const st = vpnStateOf(acc);
    const on = st.kind === 'on';
    const place = priorityPlaceOf(acc);
    const country = on ? (st.exitCountry || place.country) : place.country;
    const ipInfo = exitIpInfoOf(acc);
    return '<label class="vpn-bulk-row' + (on ? ' is-on' : '') + '">'
      + '<input type="checkbox" data-vpn-bulk-id="' + esc(acc.id) + '"' + (vpnBulkSelected.has(acc.id) ? ' checked' : '') + (vpnBulkBusy ? ' disabled' : '') + '>'
      /* v1.5.20 (user: "lambang negara mana ? label nama akun
       * jgn di hilangin"): baris modal sama seperti kartu —
       * label akun (kapsul email + kerja) tetap tampil di bawah
       * nama, dan lambang/bendera negara asli tampil di pill
       * ON/OFF sebelum nama negaranya. */
      + '<span class="vpn-bulk-name"><b>' + esc(acc.name) + '</b><small>' + esc(svc ? svc.name : acc.serviceId) + '</small>' + labelCapsule(acc) + '</span>'
      + '<span class="vpn-bulk-state ' + (on ? 'on' : 'off') + '">' + (on ? '● ON' : '● OFF') + ' ' + esc(vpnPillKindOf(acc)) + (country ? ' ' + flagImgHTML(country).replace('class="flag-img"', 'class="flag-img vpn-bulk-flag"') + '<span>' + esc(countryNameOf(country)) + '</span>' : '') + '</span>'
      + '<span class="vpn-bulk-ip' + (ipInfo.on ? ' is-on' : '') + '">' + esc(ipInfo.label) + (on && country && !isMuseCountry(country) ? ' \u2022 Muse tidak tersedia di negara ini \u2014 nyalakan Proxy/VPN prioritas Muse tersedia (US dulu)' : '') + '</span>'
      + '</label>';
  }).join('') : '<p class="field-note">Tidak ada akun AI yang cocok.</p>';
  const sum = $('#vpnBulkSummary');
  if (sum) {
    const sel = vpnBulkSelected.size;
    sum.textContent = 'Terpilih ' + sel + ' dari ' + all.length + ' akun'
      + (sel && sel < all.length ? ' • ' + (all.length - sel) + ' tidak dipilih tetap OFF/tidak diubah' : '');
  }
  const onBtn = $('#vpnBulkOn'); const offBtn = $('#vpnBulkOff'); const tunnelBtn = $('#vpnBulkOnTunnel');
  if (tunnelBtn) { tunnelBtn.disabled = vpnBulkBusy || !vpnBulkSelected.size; tunnelBtn.textContent = vpnBulkBusy ? 'Menyalakan terpilih…' : 'Nyalakan terpilih (VPN Bawaan • negara terdekat)'; }
  if (onBtn) { onBtn.disabled = vpnBulkBusy || !vpnBulkSelected.size; onBtn.textContent = vpnBulkBusy ? 'Menyalakan terpilih…' : 'Nyalakan terpilih (Proxy Bawaan • prioritas US)'; }
  if (offBtn) offBtn.disabled = vpnBulkBusy || !vpnBulkSelected.size;
  const allBtn = $('#vpnBulkSelectAll'); const clearBtn = $('#vpnBulkClear'); const offBtn2 = $('#vpnBulkSelectOff');
  const allOffProxyBtn = $('#vpnBulkOnAllOff'); const allOffTunnelBtn = $('#vpnBulkOnAllOffTunnel');
  const offTotal = all.filter((acc) => vpnStateOf(acc).kind !== 'on').length;
  if (allOffProxyBtn) { allOffProxyBtn.disabled = vpnBulkBusy || !offTotal; allOffProxyBtn.textContent = vpnBulkBusy ? 'Menyalakan…' : '▶ Nyalakan semua yang OFF (' + offTotal + ') — Proxy Bawaan • prioritas US'; }
  if (allOffTunnelBtn) { allOffTunnelBtn.disabled = vpnBulkBusy || !offTotal; allOffTunnelBtn.textContent = vpnBulkBusy ? 'Menyalakan…' : '▶ Nyalakan semua yang OFF (' + offTotal + ') — VPN Bawaan • negara terdekat'; }
  if (allBtn) allBtn.disabled = vpnBulkBusy;
  if (clearBtn) clearBtn.disabled = vpnBulkBusy;
  if (offBtn2) offBtn2.disabled = vpnBulkBusy;
}
function fillVpnAllModal() {
  const c = vpnCountsPerAccount();
  const st = $('#vpnAllStatus');
  if (st) {
    const byCountry = {};
    aiAccountsForVpn().forEach((acc) => { const s2 = vpnStateOf(acc); if (s2.kind === 'on') { const k = s2.exitCountry || '?'; byCountry[k] = (byCountry[k] || 0) + 1; } });
    const breakdown = Object.keys(byCountry).sort((a, b) => byCountry[b] - byCountry[a]).map((k) => '<span class="vpn-all-country">' + flagImgCls(k, 'vpn-panel-flag') + esc(countryNameOf(k)) + ' ' + byCountry[k] + '</span>').join(' \u2022 ');
    const proof = museUniqueIpProof();
    st.innerHTML = 'ON ' + c.on + ' • OFF ' + c.off + ' dari ' + c.total + ' akun' + (breakdown ? ' — ON: ' + breakdown : '')
      + ' • Akun Muse ON ' + proof.on + ' dari ' + proof.total + ' • IP unik ' + proof.unique;
    st.classList.toggle('on', c.on > 0);
  }
  const rep = $('#vpnAllReport');
  if (rep && !vpnBulkBusy) rep.textContent = vpnAll.lastReport || '';
  renderVpnBulkList();
  renderUrbanModalList();
  if (!urbanStatusCache) refreshUrbanStatus().then(() => renderUrbanModalList());
  updateVpnAllButton();
}
async function vpnBulkActivateSelected() {
  if (vpnBulkBusy) return;
  const all = aiAccountsForVpn();
  const selected = all.filter((acc) => vpnBulkSelected.has(acc.id));
  if (!selected.length) { toast('Centang dulu akun yang mau dinyalakan proxy-nya.'); return; }
  const untouched = all.length - selected.length;
  vpnBulkBusy = true;
  let done = 0; let onCount = 0; let alreadyOn = 0;
  const failures = [];
  const rep = $('#vpnAllReport');
  const progress = () => {
    const text = 'Menyalakan Proxy Bawaan prioritas US terpilih di latar belakang: ' + done + '/' + selected.length
      + ' selesai • ON ' + onCount + ' • OFF/gagal ' + failures.length
      + (untouched ? ' • ' + untouched + ' akun tidak dipilih tidak diubah' : '') + '…';
    if (rep) rep.textContent = text;
  };
  renderVpnBulkList(); progress();
  /* v1.5.13 PERFORMA: 2 akun jalan bareng (dulu 4, tiap akun
   * menguji sampai 8 kandidat paralel = maks 16 uji bersamaan,
   * dulu 60) supaya aplikasi tetap ringan selagi 39 akun
   * dinyalakan; tiap akun tetap partition + negara pilihannya
   * sendiri, akun lain tidak disentuh. */
  /* v1.5.22: satu pindaian kolam bersama untuk semua akun
   * terpilih (bukan 160 kandidat diuji ulang per akun) —
   * banyak akun ON barengan, IP beda-beda, US dulu. */
  const needItems = [];
  for (const acc of selected) {
    const wantPlace = priorityPlaceOf(acc);
    const stNow = vpnStateOf(acc);
    if (stNow.kind === 'on' && connModeOf(acc) === 'free' && isMuseCountry(stNow.exitCountry)) { setConnDesired(acc, true, 'free', 'bawaan', stNow.exitCountry, '', { manual: true }); alreadyOn += 1; onCount += 1; done += 1; }
    else if (vpnToggleBusy.has(acc.id)) { failures.push(acc.name + ': lagi diproses dari pill kartunya'); done += 1; }
    else { setConnDesired(acc, true, 'free', 'bawaan', wantPlace.country, '', { manual: true }); vpnToggleBusy.add(acc.id); needItems.push({ acc, country: wantPlace.country }); } /* v1.5.58: centang banyak = klik ON user */
  }
  progress();
  try {
    if (needItems.length) {
      let verified = 0;
      const results = await activateManyBawaan(needItems, { onProgress: () => { verified += 1; done = selected.length - needItems.length + verified; progress(); renderVpnBulkList(); } });
      for (const item of needItems) {
        const r = results.get(item.acc.id);
        if (r && r.ok) onCount += 1; else failures.push(item.acc.name + ': ' + ((r && r.reason) || 'belum terbukti'));
        vpnToggleBusy.delete(item.acc.id);
      }
      done = selected.length;
    }
    await applyProxyToOpenTabs();
  } finally { vpnBulkBusy = false; }
  const offCount = selected.length - onCount;
  let text = 'Selesai: ON ' + onCount + ' • OFF ' + offCount + ' dari ' + selected.length + ' akun terpilih'
    + (alreadyOn ? ' (' + alreadyOn + ' sudah ON sebelumnya)' : '')
    + (untouched ? '. ' + untouched + ' akun tidak dipilih tidak diubah.' : '.');
  if (failures.length) text += ' Gagal: ' + failures.slice(0, 5).join('; ') + (failures.length > 5 ? '; dan ' + (failures.length - 5) + ' lagi (alasan di pill/panel akunnya)' : '') + '.';
  vpnAll.lastReport = text;
  await persist();
  fillVpnAllModal(); render(); renderTabStrip(); updateAddressBar();
  toast(text);
}
/* v1.5.16: centang banyak sekaligus juga untuk VPN Bawaan —
 * satu tunnel di dalam AkunHub melayani semua akun terpilih
 * (mis. 39 dari 40), tiap akun dicek IP keluarnya sendiri-
 * sendiri, yang tidak dicentang tidak disentuh. */
async function vpnBulkActivateTunnelSelected() {
  if (vpnBulkBusy) return;
  const all = aiAccountsForVpn();
  const selected = all.filter((acc) => vpnBulkSelected.has(acc.id));
  if (!selected.length) { toast('Centang dulu akun yang mau dinyalakan VPN Bawaan-nya.'); return; }
  const untouched = all.length - selected.length;
  vpnBulkBusy = true;
  let done = 0; let onCount = 0; let alreadyOn = 0;
  const failures = [];
  const rep = $('#vpnAllReport');
  const progress = () => {
    const text = 'Menyalakan VPN Bawaan terpilih (satu tunnel di dalam AkunHub): ' + done + '/' + selected.length
      + ' selesai • ON ' + onCount + ' • OFF/gagal ' + failures.length
      + (untouched ? ' • ' + untouched + ' akun tidak dipilih tidak diubah' : '') + '…';
    if (rep) rep.textContent = text;
  };
  renderVpnBulkList(); progress();
  let next = 0;
  async function worker() {
    while (next < selected.length) {
      const acc = selected[next]; next += 1;
      if (vpnStateOf(acc).kind === 'on' && connModeOf(acc) === 'tunnel') { setConnDesired(acc, true, 'tunnel', 'tunnel', '', '', { manual: true }); alreadyOn += 1; onCount += 1; }
      else if (vpnToggleBusy.has(acc.id)) { failures.push(acc.name + ': lagi diproses dari pill kartunya'); }
      else {
        setConnDesired(acc, true, 'tunnel', 'tunnel', '', '', { manual: true }); /* v1.5.58: klik ON user */
        vpnToggleBusy.add(acc.id);
        try {
          const r = await activateTunnelAccount(acc, { quiet: true });
          if (r.ok) onCount += 1; else failures.push(acc.name + ': ' + r.reason);
        } catch (err) { failures.push(acc.name + ': ' + cleanNetError(err)); }
        finally { vpnToggleBusy.delete(acc.id); }
      }
      done += 1; progress(); renderVpnBulkList();
    }
  }
  try {
    await Promise.all([worker(), worker()]);
    await applyProxyToOpenTabs();
  } finally { vpnBulkBusy = false; }
  const offCount = selected.length - onCount;
  let text = 'Selesai VPN Bawaan: ON ' + onCount + ' • OFF ' + offCount + ' dari ' + selected.length + ' akun terpilih'
    + (alreadyOn ? ' (' + alreadyOn + ' sudah ON sebelumnya)' : '')
    + (untouched ? '. ' + untouched + ' akun tidak dipilih tidak diubah.' : '.');
  if (failures.length) text += ' Gagal: ' + failures.slice(0, 5).join('; ') + (failures.length > 5 ? '; dan ' + (failures.length - 5) + ' lagi (alasan di pill/panel akunnya)' : '') + '.';
  vpnAll.lastReport = text;
  await persist();
  fillVpnAllModal(); render(); renderTabStrip(); updateAddressBar();
  toast(text);
}
async function vpnBulkDeactivateSelected() {
  if (vpnBulkBusy) return;
  const all = aiAccountsForVpn();
  const selected = all.filter((acc) => vpnBulkSelected.has(acc.id));
  if (!selected.length) { toast('Centang dulu akun yang mau dimatikan proxy/VPN-nya.'); return; }
  const untouched = all.length - selected.length;
  vpnBulkBusy = true; renderVpnBulkList();
  let offCount = 0;
  try {
    for (const acc of selected) {
      if (vpnStateOf(acc).kind === 'on' || connModeOf(acc) !== 'direct' || connDesiredOf(acc).on) { await turnOffAccountVpn(acc, { quiet: true }); offCount += 1; }
    }
    await applyProxyToOpenTabs();
  } finally { vpnBulkBusy = false; }
  const text = 'Dimatikan ' + offCount + ' dari ' + selected.length + ' akun terpilih (kembali langsung)'
    + (untouched ? '. ' + untouched + ' akun tidak dipilih tidak diubah.' : '.');
  vpnAll.lastReport = text;
  await persist();
  fillVpnAllModal(); render(); renderTabStrip(); updateAddressBar();
  toast(text);
}
function vpnAllReport(text) {
  vpnAll.lastReport = text;
  const rep = $('#vpnAllReport');
  if (rep) rep.textContent = text;
  toast(text);
}
async function applyProxyToOpenTabs(forceAccountIds) {
  /* v1.5.49: akun yang baru terbukti ON dipaksa reload tabnya
   * (halamannya tadi termuat direct/putih; aturan proxy sesi sudah
   * terpasang saat verifikasi IP jadi tanpa paksa tidak reload).
   * Tab akun lain tidak di-reload kalau proxynya tidak berubah. */
  const force = forceAccountIds ? new Set(forceAccountIds) : null;
  for (const t of tabs) {
    if (!t.accountId || t.accountId === 'browser') continue;
    const acc = accounts.find((a) => a.id === t.accountId);
    if (!acc) continue;
    try { await window.istana.setProxy({ tabId: t.tabId, proxy: effectiveProxyOf(acc), forceReload: !!(force && force.has(acc.id)) }); } catch (e) { /* tab tidur/tutup: proxy tersimpan di akun, dipakai saat dibuka */ }
  }
}
/* Cek ketersediaan: uji hidup beneran untuk pilihan sekarang.
 * Bawaan = cari proxy terverifikasi negara+kota (partisi uji
 * terpisah, akun tidak disentuh). Pihak ketiga tidak bisa diuji dari
 * AkunHub — tandanya tetap ◐ Mengecek…, dinyatakan jujur. */
async function vpnAllApplyAll() {
  /* v1.5.12 koreksi user: jangan semua akun sekaligus. Jalur
   * lama ini sengaja dimatikan; nyalakan dari pill kartu akun
   * yang mau dinyalakan saja, satu akun sekali nyala. */
  toast('VPN sekarang per akun: klik pill OFF di kartu akun yang mau dinyalakan saja. Tiap akun negara/provider-nya sendiri-sendiri, Bawaan tanpa unduh aplikasi.');
}
async function vpnAllOffAll() {
  /* v1.5.12 koreksi user: jangan semua akun sekaligus. Jalur
   * lama ini sengaja dimatikan; nyalakan dari pill kartu akun
   * yang mau dinyalakan saja, satu akun sekali nyala. */
  toast('VPN sekarang per akun: klik pill OFF di kartu akun yang mau dinyalakan saja. Tiap akun negara/provider-nya sendiri-sendiri, Bawaan tanpa unduh aplikasi.');
}
function proxyAllState() {
  if (!vpnAll.proxy || typeof vpnAll.proxy !== 'object') vpnAll.proxy = { active: false, busy: false, swapping: false, country: '', region: '', city: '', exitIp: '', lastReport: '', lastCheckAt: 0 };
  return vpnAll.proxy;
}
function proxyAllDerived() {
  const st = proxyAllState();
  const live = accounts.filter((a) => proxyAllowedForAccount(a) && connModeOf(a) === 'free' && a.freeProxy && a.freeProxy.host);
  const on = !!st.active && live.length > 0;
  const px = live.length ? live[0].freeProxy : null;
  return {
    on, busy: !!st.busy, swapping: !!st.swapping, count: live.length,
    country: on ? (px.country || st.country || '') : '',
    city: on ? (px.city || px.region || st.city || st.region || '') : '',
    exitIp: on ? (px.exitIp || st.exitIp || '') : '',
    lastReport: cleanNetError(st.lastReport || ''),
  };
}
/* v1.5.1 tombol Tes proxy sekarang: cek kandidat hidup +
 * IP keluar tanpa menyalakan ke akun mana pun. Hasil jujur
 * tampil di panel + toast, akun tidak diubah. */
async function proxyAllTestNow() {
  const st = proxyAllState();
  if (st.busy) { toast('Proxy lagi dicek — tunggu sebentar ya.'); return; }
  const entry = vpnAllEntry('bawaan');
  st.busy = true; updateVpnAllButton();
  toast('Mengecek proxy yang beneran hidup…');
  try {
    const found = await window.istana.findFreeProxy({ serviceId: 'proxy-all', accountId: 'check', country: entry.country || '', region: entry.region || '' });
    const place = placeFlagLabel(found.country || entry.country || '', found.city || found.region || '');
    st.lastReport = 'Tes proxy: HIDUP ' + place + (found.exitIp ? ' • IP keluar ' + found.exitIp : '') + (found.fallbackFrom ? ' (negara pilihan kosong, dipakai yang hidup)' : '') + '. Belum dinyalakan ke akun.';
    setAvail('bawaan', entry.country, entry.region, 'available', place);
  } catch (err) {
    const reason = cleanNetError(err) || 'tidak ada kandidat proxy yang hidup';
    st.lastReport = 'Tes proxy: tidak ketemu yang hidup — ' + reason;
    setAvail('bawaan', entry.country, entry.region, 'unavailable', reason);
  } finally {
    st.busy = false; await persist(); updateVpnAllButton(); toast(st.lastReport);
  }
}
async function proxyAllToggle() {
  /* v1.5.12 koreksi user: jangan semua akun sekaligus. Jalur
   * lama ini sengaja dimatikan; nyalakan dari pill kartu akun
   * yang mau dinyalakan saja, satu akun sekali nyala. */
  toast('VPN sekarang per akun: klik pill OFF di kartu akun yang mau dinyalakan saja. Tiap akun negara/provider-nya sendiri-sendiri, Bawaan tanpa unduh aplikasi.');
}
async function proxyAllCheckNow() {
  /* v1.5.12: watchdog per akun — proxy akun yang mati diganti
   * kandidat bersih berikutnya untuk akun ITU saja (negara/
   * wilayah pilihan akun itu), akun lain tidak disentuh.
   * v1.5.13 PERFORMA: dulu tiap 90 detik SEMUA akun free dites
   * berurutan (40 akun = 80 request), yang mati langsung cari
   * pengganti (unduh 5 daftar + uji s.d. 160 kandidat) satu per
   * satu sampai semua beres, lalu render+persist penuh walau
   * tidak ada yang berubah — aplikasi tidak pernah idle.
   * Sekarang: tiap 5 menit, hanya akun yang tabnya terbuka dan
   * tidak tidur, dilewati saat jendela tersembunyi, maks 2
   * penggantian per putaran (sisanya putaran berikutnya), jeda
   * antar akun, dan tanpa render/persist kalau tidak ada yang
   * berubah. Akun tertutup dicek saat dibuka (openAccount). */
  const st = proxyAllState();
  /* v1.5.23: watchdog tidak lagi giliran maks 2 akun per 5
   * menit dan tidak berhenti saat jendela tersembunyi — akun
   * yang belum nyala diserahkan ke penjaga nyala (semua
   * barengan tiap menit); di sini hanya bukti akun ON yang
   * diperbarui supaya tidak kedaluwarsa. */
  if (document.hidden) return { checked: false, hidden: true }; /* v1.5.40: watchdog skip saat tersembunyi */
  if (openingAccountIds.size) return { checked: false, opening: true }; /* v1.5.52 */
  if (st.busy || st.swapping || vpnBulkBusy || connRestoreBusy) return { checked: false };
  const openIds = new Set([activeAccountId()].filter(Boolean)); /* v1.5.56: watchdog hanya akun aktif */
  /* v1.5.20: watchdog juga memulihkan akun pilihan-ON yang
   * belum terbukti (walau tabnya tertutup) supaya pilihan user
   * tidak berubah diam-diam sesudah gagal sesaat; tetap ringan:
   * maks 2 tindakan per putaran 5 menit, akun pilihan-OFF tidak
   * pernah disentuh. */
  const live = accounts.filter((a) => proxyAllowedForAccount(a) && !vpnToggleBusy.has(a.id) && connDesiredOf(a).on
    && openIds.has(a.id)); /* v1.5.56: akun latar tidak dicek watchdog */
  if (!live.length) return { checked: false };
  st.swapping = true;
  let swapped = 0; let failed = 0;
  try {
    for (const acc of live) {
      if (vpnStateOf(acc).kind === 'on') {
        /* v1.5.40: bukti IP segar (<=15 menit) tidak dites jaringan ulang. */
        const proofAt = acc.vpnVerify && acc.vpnVerify.at;
        if (proofAt && (Date.now() - proofAt) <= 15 * 60 * 1000) continue;
        let alive = false; let testHit = null;
        try {
          const r = await window.istana.testFreeProxy({ host: acc.freeProxy.host, port: acc.freeProxy.port });
          testHit = r;
          alive = !!(r && r.ok && isMuseCountry(r.country) && (!vpnWantedCountry(acc) || !isMuseCountry(vpnWantedCountry(acc)) || r.country === vpnWantedCountry(acc))); /* v1.5.25: hidup tapi negara tempat Muse tidak tersedia = harus reconnect ke Muse tersedia */
        } catch (e) { alive = false; }
        if (alive) {
          /* v1.5.23: bukti ON diperbarui dari uji hidup ini —
           * dulu timestamp tidak diperbarui, jadi sesudah 10
           * menit akun yang masih hidup jatuh OFF basi lalu
           * berebut IP lagi (giliran). */
          acc.vpnVerify = { status: 'verified', at: Date.now(), wanted: vpnWantedCountry(acc), exitIp: (testHit && testHit.exitIp) || (acc.freeProxy && acc.freeProxy.exitIp) || '', exitCountry: (testHit && testHit.country) || vpnWantedCountry(acc), exitCountryName: (testHit && testHit.countryName) || '', region: (testHit && testHit.region) || '', city: (testHit && testHit.city) || '' };
          refreshAccountVpnUi(acc);
          await new Promise((r) => setTimeout(r, 300)); continue;
        }
      }
      const r = await restoreAccountConnection(acc);
      if (r.ok) { swapped += 1; toast('ON — ' + acc.name + ' terbukti lagi ke negara pilihannya (pilihan ON tersimpan dipulihkan sendiri).'); }
      else if (!r.skipped) { failed += 1; if (typeof logEvent === 'function') logEvent('OFF — ' + acc.name + ' pengganti belum terbukti: ' + (r.reason || '') + ' (pilihan ON tetap tersimpan, dicoba lagi otomatis)'); }
      refreshAccountVpnUi(acc);
      const openTab = tabs.find((t) => !t.isNewTab && t.accountId === acc.id);
      if (openTab) { try { await window.istana.setProxy({ tabId: openTab.tabId, proxy: effectiveProxyOf(acc), forceReload: true }); } catch (e) { /* tab tidur: proxy tersimpan di akun */ } }
      await new Promise((r) => setTimeout(r, 1000));
    }
    st.lastCheckAt = Date.now();
    if (swapped || failed) persistSoon();
    return { checked: true, swapped, failed };
  } finally { st.swapping = false; updateVpnAllButton(); }
}
const PROXY_WATCH_INTERVAL_MS = 10 * 60 * 1000; /* v1.5.40: watchdog proxy tiap 10 menit, skip document.hidden */
function proxyAllWatchStart() {
  if (proxyAllWatchTimer) return;
  proxyAllWatchTimer = setInterval(() => { proxyAllCheckNow().catch(() => {}); }, PROXY_WATCH_INTERVAL_MS);
}
function openVpnAllModal() {
  fillVpnAllModal();
  scheduleAvailSweep('US'); /* cek ketersediaan latar belakang, prioritas US lalu Kanada */
  $('#vpnAllScrim').classList.add('show');
}
function closeVpnAllModal() {
  $('#vpnAllScrim').classList.remove('show');
}
$('#vpnAllBtn').addEventListener('click', openVpnAllModal);
$('#vpnAllClose').addEventListener('click', closeVpnAllModal);
/* v1.5.27: daftar Urban per profil di modal VPN per akun. */
$('#urbanProfileList').addEventListener('click', async (e) => {
  const openBtn = e.target.closest('[data-urban-open]');
  const cekBtn = e.target.closest('[data-urban-cekip]');
  const delBtn = e.target.closest('[data-urban-delete]');
  const id = (openBtn && openBtn.dataset.urbanOpen) || (cekBtn && cekBtn.dataset.urbanCekip) || (delBtn && delBtn.dataset.urbanDelete);
  if (!id) return;
  const acc = accounts.find((a) => a.id === id);
  if (!acc) return;
  if (delBtn) await deleteUrbanProfile(acc);
  else await openUrbanProfile(acc, !!cekBtn);
});
$('#urbanProfileList').addEventListener('change', async (e) => {
  const sel = e.target.closest('[data-urban-country]');
  if (!sel) return;
  const acc = accounts.find((a) => a.id === sel.dataset.urbanCountry);
  if (!acc) return;
  acc.urbanCountry = sel.value;
  await persist();
  toast('Negara Urban profil ' + acc.name + ' disimpan: ' + countryNameOf(sel.value) + ' — pilih negara yang sama di extension Urban profil itu, lalu Connect.');
});
$('#urbanPrepareSelected').addEventListener('click', () => { prepareUrbanSelected().catch((err) => toast(cleanNetError(err))); });
$('#urbanOpenAllProfiles').addEventListener('click', () => { openAllUrbanProfiles().catch((err) => toast(cleanNetError(err))); });
$('#vpnBulkList').addEventListener('change', (e) => {
  const cb = e.target.closest('[data-vpn-bulk-id]');
  if (!cb) return;
  if (cb.checked) vpnBulkSelected.add(cb.dataset.vpnBulkId); else vpnBulkSelected.delete(cb.dataset.vpnBulkId);
  renderVpnBulkList();
});
$('#vpnBulkSelectAll').addEventListener('click', () => { vpnBulkVisible().forEach((acc) => vpnBulkSelected.add(acc.id)); renderVpnBulkList(); });
/* v1.5.17 Pilih yang OFF saja: sekali klik semua akun terlihat
 * yang belum ON tercentang (pilihan lama diganti), yang sudah
 * ON tidak ikut — mis. 39 mati langsung tercentang. */
$('#vpnBulkSelectOff').addEventListener('click', () => {
  vpnBulkSelected.clear();
  vpnBulkVisible().forEach((acc) => { if (vpnStateOf(acc).kind !== 'on') vpnBulkSelected.add(acc.id); });
  renderVpnBulkList();
});
$('#vpnBulkClear').addEventListener('click', () => { vpnBulkSelected.clear(); renderVpnBulkList(); });
/* v1.5.22 (user: "yg terpenting vpn dan proxy mudah di
 * nyalain"): SATU klik langsung menyalakan semua akun AI yang
 * OFF — tanpa centang manual dulu. Jalurnya persis jalur
 * terpilih yang sudah ada (kolam bersama, IP beda tiap akun,
 * US dulu untuk Proxy; satu tunnel untuk VPN Bawaan), akun
 * yang sudah ON tidak diubah, ON hijau tetap hanya sesudah IP
 * keluar akun itu terbukti. */
function selectAllOffAccounts() {
  vpnBulkSelected.clear();
  aiAccountsForVpn().forEach((acc) => { if (vpnStateOf(acc).kind !== 'on') vpnBulkSelected.add(acc.id); });
  return vpnBulkSelected.size;
}
$('#vpnBulkOnAllOff').addEventListener('click', () => {
  if (!selectAllOffAccounts()) { toast('Semua akun AI sudah ON.'); return; }
  renderVpnBulkList();
  vpnBulkActivateSelected().catch((err) => toast(cleanNetError(err)));
});
$('#vpnBulkOnAllOffTunnel').addEventListener('click', () => {
  if (!selectAllOffAccounts()) { toast('Semua akun AI sudah ON.'); return; }
  renderVpnBulkList();
  vpnBulkActivateTunnelSelected().catch((err) => toast(cleanNetError(err)));
});
$('#vpnBulkSearch').addEventListener('input', (e) => { vpnBulkQuery = e.target.value || ''; renderVpnBulkList(); });
$('#vpnBulkOn').addEventListener('click', () => { vpnBulkActivateSelected().catch((err) => toast(cleanNetError(err))); });
$('#vpnBulkOnTunnel').addEventListener('click', () => { vpnBulkActivateTunnelSelected().catch((err) => toast(cleanNetError(err))); });
$('#vpnBulkOff').addEventListener('click', () => { vpnBulkDeactivateSelected().catch((err) => toast(cleanNetError(err))); });
$('#vpnAllScrim').addEventListener('click', (e) => { if (e.target === $('#vpnAllScrim')) closeVpnAllModal(); });
document.querySelectorAll('[data-vpn-all-install]').forEach((b) => b.addEventListener('click', async () => {
  const prov = VPN_PROVIDERS[b.dataset.vpnAllInstall];
  if (!prov || !prov.installUrl) return;
  try {
    await openVpnSiteInApp(null, prov.installUrl, prov.label);
    toast('Halaman unduhan aplikasi Windows resmi ' + prov.label + ' dibuka di tab dalam AkunHub — bukan ekstensi Chrome. Unduh, pasang, pilih negara + kota yang sama, Connect, lalu nyalakan VPN di sini.');
  } catch (err) {
    toast('Gagal membuka situs resmi ' + prov.label + ': ' + (err && err.message ? err.message : 'tidak diketahui'));
  }
}));

function proxyStatusText(px) {
  /* Baris status besar di kartu akun: "⬢ Proxy aktif → Indonesia — Jakarta". */
  if (!px) return '';
  const place = px.country ? placeFlagLabel(px.country, px.city || px.region || '') : (px.countryName ? px.countryName + (px.region ? ' — ' + px.region : '') : 'Negara belum dipilih');
  return 'ON ' + place + (px.free ? ' • Bawaan AkunHub (proxy terverifikasi)' : ' • Proxy sendiri');
}

function renderTabStrip() {
  const row = $('#tabsRow');
  row.innerHTML = '';
  tabs.forEach((t) => {
    const el = document.createElement('div');
    el.className = 'chrome-tab' + (t.tabId === activeTabId ? ' active' : '');
    el.setAttribute('role', 'tab');
    el.dataset.tab = t.tabId;
    /* v1.1.45+v1.5.6: judul tab membedakan tab utama dan tab riset —
     * nama akun SELALU paling depan dan kebaca ("1 Muse AI",
     * "2 Muse AI"), karena itu yang dicari user di tab strip.
     * utama: nama akun + logo asli layanan; turunan/riset:
     * "Nama Akun • Judul Situs" + favicon situs bila ada, kalau
     * tidak logo layanan akun; tab baru kosong: "Nama Akun •
     * Tab baru"; internal tanpa akun: judul halaman biasa.
     * Pill VPN TIDAK lagi di dalam tab (memenuhi tab, nama akun
     * tidak kebaca — screenshot user): tab cukup titik hijau
     * kecil kalau VPN/proxy akun nyala, pill ringkas ON +
     * bendera + nama negara tetap di address bar dan kartu,
     * detail lengkap di tooltip tab. Nama akun diambil
     * langsung dari daftar akun, jadi ganti nama di Edit Akun
     * memperbarui tab utama DAN semua tab turunannya. Tooltip:
     * nama akun + judul halaman + URL. */
    const tabAcc = accounts.find((x) => x.id === t.accountId) || null;
    const accName = tabAcc ? tabAcc.name : '';
    const kind = t.kind || (t.accountId === 'browser' ? 'browser' : 'main');
    let siteTitle = (t.title || '').trim();
    if (!siteTitle || siteTitle === accName || siteTitle === t.name) {
      try { siteTitle = new URL(t.currentUrl || t.url || '').hostname.replace(/^www\./, ''); } catch (e) { siteTitle = siteTitle || t.name || 'Tab'; }
    }
    let label; let labelHtml;
    if (t.isBlank) {
      label = accName ? accName + ' • Tab baru' : 'Tab baru';
      labelHtml = accName ? esc(accName) + ' <span class="tab-acc">• Tab baru</span>' : 'Tab baru';
    } else if (kind === 'child' && accName) {
      label = accName + ' • ' + siteTitle;
      labelHtml = esc(accName) + ' <span class="tab-acc">• ' + esc(siteTitle) + '</span>';
    } else if (kind === 'browser') {
      label = siteTitle;
      labelHtml = esc(siteTitle);
    } else {
      label = accName || t.title || t.name;
      labelHtml = esc(label);
    }
    const pageTitle = (t.title && t.title !== label) ? t.title : '';
    el.title = [accName, pageTitle, t.currentUrl || t.url || '', (tabAcc && proxyAllowedForAccount(tabAcc)) ? accountVpnLabel(tabAcc) : ''].filter(Boolean).join('\n') || label;
    const logo = (!t.isBlank && kind !== 'main' && t.favicon)
      ? '<span class="tab-logo"><img src="' + esc(t.favicon) + '" alt="" /></span>'
      : (kind === 'browser'
        ? '<span class="tab-logo">🌐</span>'
        : '<span class="tab-logo">' + window.logoForService(svcById(t.serviceId)) + '</span>');
    const px = proxyOfAccount(t.accountId);
    if (tabAcc && proxyAllowedForAccount(tabAcc) && vpnStateOf(tabAcc).kind === 'on') el.className += ' tab-proxy';
    /* v1.1.32: Tab Tidur — tab yang sedang tidur bertanda ☾ (view
     * di-destroy, partition tetap; klik = bangun lagi, tetap login). */
    const isSleeping = sleepingTabs.has(t.tabId);
    if (isSleeping) el.className += ' tab-sleeping';
    const sleepMark = isSleeping ? '<span class="tab-sleep-mark" title="Tab tidur — klik untuk membangunkan (sesi tetap login)">☾</span>' : '';
    const pxBadge = '';
    /* v1.5.6: bukan pill di tab — cukup titik hijau menyala
     * kecil penanda VPN/proxy akun ini nyala; mati = tidak ada
     * titik. Pill ON + bendera + nama negara di address bar. */
    const tabVpnSt = tabAcc ? vpnStateOf(tabAcc) : { kind: 'off' };
    const vpnDot = (tabAcc && proxyAllowedForAccount(tabAcc) && tabVpnSt.kind !== 'off')
      ? '<span class="tab-vpn-dot is-' + tabVpnSt.kind + '" title="' + esc(accountVpnLabel(tabAcc)) + '"></span>' : '';
    el.innerHTML = logo + '<span class="tab-label">' + labelHtml + '</span>' + sleepMark + pxBadge + vpnDot
      + '<button class="tab-close" data-close-tab="' + t.tabId + '" aria-label="Tutup tab">×</button>';
    row.appendChild(el);
  });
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

/* v1.1.96: banner sesi hijau tidak kepotong lagi. Dulu teks panjang
 * dipasang SESUDAH tinggi viewer diukur, jadi view halaman menutupi
 * separuh banner (bukti user: buka Gemini dari Group Room, tulisan
 * kepotong di bawah address bar). Sekarang: teks ringkas satu baris
 * yang muat (membungkus utuh kalau jendela sempit, tidak pernah
 * terpotong), bisa ditutup tombol ×, tampil SEKALI per akun per
 * sesi aplikasi (buka lagi dari Group Room tidak mengganggu), dan
 * tinggi viewer diukur ulang SESUDAH teks tampil + frame berikutnya,
 * jadi halaman mulai persis di bawah banner, tidak menutupinya.
 * Rincian partition/proxy lengkap tetap ada di tooltip banner. */
const viewerNoteSeen = new Set();
let viewerNoteShowingKey = null;
function updateViewerNote(t) {
  /* v1.3.5: banner error halaman jangan ditimpa banner sesi. */
  if (typeof pageErrorCtx !== 'undefined' && pageErrorCtx && t && pageErrorCtx.tabId === t.tabId) return;
  const repairBtn = $('#viewerNoteRepair'); if (repairBtn) repairBtn.style.display = 'none';
  const note = $('#viewerNote');
  const textEl = $('#viewerNoteText');
  if (!note || !textEl) return;
  let key = null; let text = ''; let title = '';
  if (t && t.isBlank) {
    const bAcc = accounts.find((a) => a.id === t.accountId);
    key = 'blank:' + t.accountId;
    text = bAcc
      ? 'Tab baru di sesi ' + bAcc.name + ' — ketik alamat di atas lalu Enter, login' + (proxyAllowedForAccount(bAcc) ? ' & proxy' : '') + ' akun ini ikut dipakai.'
      : 'Tab baru internal — ketik alamat di atas lalu Enter, tidak terikat akun mana pun.';
    title = text;
  } else if (t) {
    const acc = accounts.find((a) => a.id === t.accountId);
    key = 'acc:' + t.serviceId + ':' + t.accountId;
    const px = acc && proxyAllowedForAccount(acc) && acc.proxy && acc.proxy.enabled && acc.proxy.host ? acc.proxy : null;
    text = 'Sesi terpisah — login akun ini tersimpan hanya di sini'
      + (acc && acc.email ? ' • Label: ' + acc.email : '')
      + (px ? ' • Proxy aktif' + (px.countryName ? ' ' + px.countryName : '') : '')
      + '. Jika diminta login, pakai akun yang sesuai.';
    title = 'Sesi terpisah: ' + partitionName(t.serviceId, t.accountId)
      + ' — login di halaman ini tersimpan untuk akun ini saja.'
      + (px ? ' Proxy aktif (' + px.type + '://' + px.host + ':' + px.port + '). Kalau proxy salah, halaman tidak akan terbuka.' : '')
      + (acc && acc.email ? ' Label email: ' + acc.email + '.' : '')
      + ' Jika halaman meminta login, login di sini dengan akun yang sesuai.';
  }
  const show = !!key && (viewerNoteShowingKey === key || !viewerNoteSeen.has(key));
  if (show) {
    viewerNoteSeen.add(key);
    viewerNoteShowingKey = key;
    if (textEl.textContent !== text) textEl.textContent = text;
    note.title = title;
    note.style.display = 'flex';
  } else {
    viewerNoteShowingKey = null;
    note.style.display = 'none';
  }
  /* Ukur ulang sesudah banner berubah tinggi, dan sekali lagi frame
   * berikutnya sesudah teks membungkus — bounds halaman tidak boleh
   * menutupi banner. */
  measureViewerTop();
  requestAnimationFrame(() => measureViewerTop());
}
function closeViewerNote() {
  const note = $('#viewerNote');
  if (note) note.style.display = 'none';
  viewerNoteShowingKey = null;
  measureViewerTop();
  requestAnimationFrame(() => measureViewerTop());
}

function updateAddressBar() {
  const t = activeTab();
  const input = $('#urlInput');
  if (input) {
    input.value = t && !t.isBlank ? (t.currentUrl || t.url || '') : '';
    input.disabled = !t;
    if (t && t.isBlank) {
      const bAcc = accounts.find((a) => a.id === t.accountId);
      input.placeholder = bAcc
        ? 'Ketik alamat, mis. instagram.com — tab ini sesi ' + bAcc.name
        : 'Ketik alamat, mis. instagram.com';
    } else {
      input.placeholder = 'https://...';
    }
  }
  updateViewerNote(t);
  // Lencana proxy di address bar: hanya tampil kalau tab aktif memakai proxy.
  const pb = $('#proxyBadge');
  if (pb) {
    const px = t ? proxyOfAccount(t.accountId) : null;
    const addrAcc = t ? accounts.find((a) => a.id === t.accountId) : null;
    if (t && addrAcc && proxyAllowedForAccount(addrAcc)) {
      pb.style.display = 'inline-flex';
      pb.innerHTML = vpnPillHTML(addrAcc);
      pb.classList.toggle('vpn-off', !px && connModeOf(addrAcc) !== 'vpn');
      pb.title = accountVpnLabel(addrAcc) + ' — klik ON/OFF untuk nyalakan/matikan langsung, klik bendera/negara untuk pilih VPN dan wilayah';
    } else { pb.style.display = 'none'; pb.innerHTML = ''; }
  }
  updateNavButtons(t);
}

/* v1.5.6: Back / Forward / Refresh di kiri address bar seperti Chrome.
 * Back/Forward hanya menyala kalau riwayat tab aktif memang ada
 * (canGoBack/canGoForward dari main process); tab kosong = semua mati. */
function updateNavButtons(t) {
  const tab = t === undefined ? activeTab() : t;
  const live = !!(tab && !tab.isBlank);
  const back = $('#navBack'); if (back) back.disabled = !live || !tab.canGoBack;
  const fwd = $('#navForward'); if (fwd) fwd.disabled = !live || !tab.canGoForward;
  const ref = $('#navRefresh'); if (ref) ref.disabled = !live;
}

function showViewer() {
  if (typeof sleepHomePage === 'function' && homePage !== 'dashboard') sleepHomePage(homePage); /* v1.5.56 */
  /* v1.1.28: yang disembunyikan adalah SELURUH tampilan menu utama
   * (#homeView = sidebar + dashboard/halaman) — viewer Chrome
   * v1.1.27 tampil TANPA sidebar, persis seperti sebelumnya. */
  const hv = $('#homeView');
  if (hv) hv.style.display = 'none';
  $('#viewer').style.display = 'flex';
  updateTabsButton();
  // Kalau kembali dari dashboard, tampilkan lagi view tab aktif.
  const at = activeTab();
  if (activeTabId && at && !at.isBlank) window.istana.activateTab(activeTabId);
  else if (at && at.isBlank) window.istana.activateTab(null);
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
  /* v1.1.70: --viewer-top dalam px CSS jendela ter-zoom; tinggi
   * visual strip = offsetHeight (counter-zoom), jadi px CSS-nya
   * offsetHeight / faktor zoom supaya viewer mulai persis di
   * bawah bar tab di semua zoom. */
  v.style.setProperty('--viewer-top', (strip.offsetHeight * 78 / zoomLevel) + 'px');
  measureViewerTop();
}

async function switchTab(tabId) {
  const t = tabs.find((x) => x.tabId === tabId);
  if (!t) return;
  /* v1.5.49: tab tidur dulu bangun memakai proxy basi snapshot
   * tab (bisa sudah mati / direct warisan) -> halaman putih.
   * Sekarang akun AI/agent dipastikan proxy hidup dulu (proxy
   * segar diterapkan ke tab tidur, dipakai saat bangun); tab
   * hidup yang belum terbukti ON menyambung lagi di latar. */
  const switchAcc = t.accountId && t.accountId !== 'browser' ? accounts.find((a) => a.id === t.accountId) : null;
  if (sleepingTabs.has(tabId)) showAccountSkeleton(t.name); /* bangun tab tidur = kerangka seketika, singkat saja */
  /* v1.5.52: tab ditampilkan DULU, proxy akun ini saja disiapkan di
   * latar (dulu ditunggu sampai selesai -> skeleton lama tiap buka).
   * Begitu proxy terbukti, ensureAiEntryConnection menerapkan proxy
   * segar + reload tab akun ini sendiri. */
  if (switchAcc && proxyAllowedForAccount(switchAcc) && !isManualOff(switchAcc) && vpnStateOf(switchAcc).kind !== 'on') {
    ensureAiEntryConnection(switchAcc).catch(() => {});
  }
  activeTabId = tabId;
  await window.istana.activateTab(t.isBlank ? null : tabId);
  /* v1.1.29: klik tab dari Dashboard harus menampilkan viewer-nya
   * (dulu hanya view native yang aktif, #viewer/address bar tetap
   * tersembunyi di balik Dashboard — tab seolah tidak kembali).
   * v1.1.45: tab baru kosong juga menampilkan viewer (address bar
   * siap ketik), hanya view halamannya yang belum ada. */
  showViewer();
  hideAccountSkeleton(); /* v1.5.52: tab sudah tampil, skeleton tidak menahan layar */
  if (typeof syncTabLoadingBar === 'function') syncTabLoadingBar();
  if (t.isBlank) { const inp = $('#urlInput'); if (inp) { inp.focus(); inp.select(); } }
  renderTabStrip();
  applyWebZoom();
  measureViewerTop();
}

/* v1.1.45: ⌂ Menu — balik ke Dashboard/menu utama buat buka
 * Muse/AI lain. Tab yang terbuka tetap jalan di belakang dan
 * konteks akun aktif dipertahankan (tombol + sesudah ini tetap
 * membuka tab baru di akun itu). Selalu terlihat di deretan tab,
 * juga saat sedang di Dashboard — tidak ada jalan buntu. */
async function goHomeMenu() {
  await showDashboardKeepTabs();
  showHomePage('dashboard');
  renderTabStrip();
  updateTabsButton();
}

let blankTabCounter = 0;
/* v1.1.45: tab baru kosong seperti Chrome — di sesi akun yang
 * sedang aktif (partition + proxy akun itu), atau internal tanpa
 * akun kalau belum ada akun aktif. Judul awal "Tab baru • Nama
 * Akun"; mengetik alamat mengubahnya jadi tab turunan akun itu. */
async function openBlankTab(sourceTab) {
  const src = sourceTab || activeTab();
  const acc = src && src.accountId !== 'browser' ? accounts.find((a) => a.id === src.accountId) : null;
  blankTabCounter += 1;
  const tab = {
    tabId: 'tab-blank-' + blankTabCounter,
    accountId: acc ? acc.id : 'browser',
    serviceId: acc ? acc.serviceId : 'browser',
    name: acc ? acc.name : 'Browser',
    url: '', currentUrl: '', title: '',
    kind: acc ? 'child' : 'browser',
    isBlank: true, isNewTab: true, isBrowser: !acc,
  };
  const idx = src ? tabs.findIndex((x) => x.tabId === src.tabId) : -1;
  if (idx !== -1) tabs.splice(idx + 1, 0, tab); else tabs.push(tab);
  activeTabId = tab.tabId;
  await window.istana.activateTab(null);
  showViewer();
  renderTabStrip();
  measureViewerTop();
  const inp = $('#urlInput');
  if (inp) { inp.value = ''; inp.focus(); }
  return tab;
}

/* v1.1.45: duplikat tab — halaman yang sama di tab baru sesi yang
 * sama (tab utama yang diduplikat jadi tab turunan akunnya). */
async function duplicateTab(tabId) {
  const t = tabs.find((x) => x.tabId === tabId);
  if (!t) return;
  if (t.isBlank) { await openBlankTab(t); return; }
  const acc = accounts.find((a) => a.id === t.accountId);
  await openBrowserTabInternal({
    url: t.currentUrl || t.url,
    partition: partitionName(t.serviceId, t.accountId),
    name: t.name, serviceId: t.serviceId, accountId: t.accountId,
    proxy: acc ? effectiveProxyOf(acc) : null,
    kind: t.accountId === 'browser' ? 'browser' : 'child',
    insertAfter: t.tabId,
  });
}

/* v1.1.45: tutup semua tab lain, tab ini tetap + jadi aktif. */
async function closeOtherTabs(tabId) {
  const keep = tabs.find((x) => x.tabId === tabId);
  if (!keep) return;
  for (const t of [...tabs]) {
    if (t.tabId === tabId) continue;
    tabs.splice(tabs.indexOf(t), 1);
    sleepingTabs.delete(t.tabId);
    if (!t.isNewTab) { try { await window.istana.closeTab(t.tabId); } catch (e) { /* abaikan */ } }
  }
  await switchTab(tabId);
}

/* v1.5.23 (user: "pas masuk akun muse langsung terhubung ke
 * vpn/vps ya, langsung ke negara yg di tersedia muse dong jgn
 * indo ato negara yg not available" + "plis buat beda2,
 * usahakan caranya gmn pun caranya"): Urban jujur TIDAK bisa
 * IP beda-beda — Urban VPN seluruh Windows, satu tunnel satu
 * IP keluar untuk semua akun, tidak ada API/config per akun.
 * Jalur bersih padanannya: SEBELUM halaman Muse dimuat,
 * akun Muse dipastikan lewat Proxy Bawaan per partition akun
 * itu sendiri — IP keluar beda dari akun lain (exitIpsInUse +
 * reservasi), negara tempat Muse tersedia (pilihan Muse tersimpan
 * dihormati, kosong/Indonesia/bukan Muse tersedia = US dulu).
 * Urban yang sedang Connect di Windows tidak menghalangi:
 * koneksi ke proxy per akun tetap keluar lewat IP proxy akun
 * itu, jadi tiap akun tetap beda IP. Sudah ON terbukti negara
 * Muse tersedia lewat proxy per akun (Bawaan/sendiri) =
 * tidak diubah sama sekali. ON lewat Urban/tunnel (IP
 * bersama) atau negara bukan tempat Muse tersedia, OFF, atau belum
 * terbukti = dipindah ke Proxy Bawaan dulu, baru halaman
 * dimuat. Gagal ketemu kandidat hidup = halaman tetap dibuka
 * (tidak dikunci), alasan asli ditampilkan, pilihan ON
 * tersimpan dicoba lagi otomatis oleh pemulihan/watchdog. */
const museEntryBusy = new Set();
/* v1.5.49: antrean coba-lagi auto-connect per akun. Dulu akun
 * yang lagi diproses penjaga (vpnToggleBusy) dilewati begitu saja
 * saat dibuka — halaman termuat direct/putih dan tidak ada yang
 * mencoba lagi sampai penjaga berikutnya (bisa 5 menit). Sekarang
 * percobaan diantrekan dengan jeda ringan membesar, berhenti
 * begitu terbukti ON / user OFF manual. */
const aiEntryRetryTimers = new Map(); /* accId -> timer */
const aiEntryRetryCount = new Map(); /* accId -> percobaan */
function scheduleAiEntryRetry(acc, delayMs) {
  if (!acc || aiEntryRetryTimers.has(acc.id)) return;
  const timer = setTimeout(() => {
    aiEntryRetryTimers.delete(acc.id);
    const fresh = accounts.find((a) => a.id === acc.id);
    if (!fresh || isManualOff(fresh) || vpnStateOf(fresh).kind === 'on') { aiEntryRetryCount.delete(acc.id); return; }
    ensureAiEntryConnection(fresh, { retry: true }).catch(() => {});
  }, delayMs);
  aiEntryRetryTimers.set(acc.id, timer);
}
async function ensureAiEntryConnection(acc, opts) {
  /* v1.5.49: SEMUA akun AI/AI agent (bukan Muse saja) otomatis
   * nyala proxy negara tersedia (US dulu, Kanada berikutnya, IP
   * unik) saat dibuka/dibangunkan, selama user belum pernah OFF
   * manual. Non-AI tetap direct tanpa proxy. */
  if (!acc || !proxyAllowedForAccount(acc)) return { ok: true, skipped: true };
  if (!isUserOn(acc)) return { ok: true, skipped: true, reason: 'OFF — klik ON untuk menyalakan proxy/VPN' }; /* v1.5.58: buka akun tanpa proxy secara bawaan */
  if (isManualOff(acc)) return { ok: true, skipped: true, reason: 'OFF manual user, tetap mati' };
  const st = vpnStateOf(acc);
  const mode = connModeOf(acc);
  const provenOk = st.kind === 'on' && isMuseCountry(st.exitCountry)
    && (acc.serviceId === 'muse' ? (mode === 'free' || mode === 'custom') : true);
  if (provenOk) { aiEntryRetryCount.delete(acc.id); return { ok: true, already: true, exitCountry: st.exitCountry }; }
  if (museEntryBusy.has(acc.id) || vpnToggleBusy.has(acc.id)) {
    setVpnPending(acc, 'menyambung otomatis');
    scheduleAiEntryRetry(acc, 4000);
    return { ok: false, skipped: true, queued: true, reason: 'lagi diproses, diantrekan coba lagi' };
  }
  museEntryBusy.add(acc.id);
  setVpnPending(acc, 'menyambung otomatis');
  try {
    const place = reconnectPlaceOf(acc);
    /* v1.5.52: proxy tersimpan akun ini dites DULU (satu tes cepat).
     * Dulu bukti basi langsung cari proxy baru dari nol (US 3x +
     * Kanada 3x + kolam) sambil skeleton menahan layar — itu yang
     * bikin tiap buka lama. Masih hidup + negara tersedia + IP
     * tidak dipakai akun lain = langsung ON, tanpa pencarian. */
    const existingPx = effectiveProxyOf(acc);
    if (existingPx && (mode === 'free' || mode === 'custom') && (!existingPx.country || isMuseCountry(existingPx.country))) {
      const stExisting = await verifyAccountVpn(acc).catch(() => null);
      if (stExisting && stExisting.kind === 'on' && isMuseCountry(stExisting.exitCountry)
        && !duplicateExitIpOwner(acc, (stExisting.verify || {}).exitIp || existingPx.exitIp)) {
        aiEntryRetryCount.delete(acc.id);
        for (const tb of tabs.filter((x) => !x.isNewTab && x.accountId === acc.id)) {
          try { await window.istana.setProxy({ tabId: tb.tabId, proxy: effectiveProxyOf(acc), forceReload: true }); } catch (e) { /* tab tidur */ }
        }
        return { ok: true, already: true, exitCountry: stExisting.exitCountry };
      }
    }
    const r = await activateBawaanMuseFallback(acc, place.country, place.region || '', { quiet: true });
    if (r.ok) {
      aiEntryRetryCount.delete(acc.id);
      /* Tab akun ini yang sudah terbuka/tertidur dimuat ulang
       * lewat IP barunya (setProxy me-reload view hidup; tab tidur
       * menyimpan proxy segar untuk bangun berikutnya). */
      const applyToTabs = async () => {
        for (const tb of tabs.filter((x) => !x.isNewTab && x.accountId === acc.id)) {
          try { await window.istana.setProxy({ tabId: tb.tabId, proxy: effectiveProxyOf(acc), forceReload: true }); } catch (e) { /* tab tidur */ }
        }
      };
      if (tabs.some((x) => !x.isNewTab && x.accountId === acc.id)) await applyToTabs();
      else setTimeout(() => { applyToTabs().catch(() => {}); }, 1500); /* tab akun ini mungkin baru selesai dibuat */
      return { ok: true, exitCountry: vpnStateOf(acc).exitCountry }; /* v1.5.52: tanpa toast panjang, pill ON + negara/IP sudah bicara */
    }
    /* Belum ketemu kandidat hidup: pilihan ON sudah tersimpan oleh
     * aktivasi, coba lagi sendiri dengan jeda ringan membesar —
     * tidak menyerah jadi OFF permanen. Penjaga nyala tetap jalan
     * sesudah antrean ini habis. */
    const attempt = (aiEntryRetryCount.get(acc.id) || 0) + 1;
    aiEntryRetryCount.set(acc.id, attempt);
    if (attempt <= 6) scheduleAiEntryRetry(acc, Math.min(15000 * Math.pow(2, attempt - 1), 240000));
    if (!(opts && opts.retry)) {
      toast('Menyambung… ' + acc.name + ' dicoba lagi otomatis.'); /* alasan asli tetap ada di panel pill akun ini */
    }
    return { ok: false, reason: r.reason };
  } catch (err) {
    const attempt = (aiEntryRetryCount.get(acc.id) || 0) + 1;
    aiEntryRetryCount.set(acc.id, attempt);
    if (attempt <= 6) scheduleAiEntryRetry(acc, Math.min(15000 * Math.pow(2, attempt - 1), 240000));
    return { ok: false, reason: cleanNetError(err) };
  } finally {
    museEntryBusy.delete(acc.id);
    setVpnPending(acc, '');
    refreshAccountVpnUi(acc); updateAddressBar();
  }
}
/* Nama lama dipertahankan sebagai pembungkus jalur Muse. */
async function ensureMuseEntryConnection(acc) {
  if (!acc || acc.serviceId !== 'muse') return { ok: true, skipped: true };
  return ensureAiEntryConnection(acc);
}

/* v1.5.52: buka akun tidak menunggu pencarian proxy sampai selesai.
 * Diberi kesempatan singkat (proxy tersimpan yang masih hidup
 * biasanya terbukti dalam waktu ini), sesudah itu halaman/tab
 * langsung tampil dan persiapan proxy akun ini lanjut di latar;
 * begitu terbukti ON, tab akun ini dimuat ulang lewat IP barunya.
 * Akun lain tidak ikut disiapkan dan tidak memblokir layar. */
/* v1.5.57: persiapan buka akun mengikuti saklar Mode Buka Cepat.
 * ON: tidak ditunggu sama sekali — halaman langsung tampil,
 * ensureAiEntryConnection jalan latar (pill Menyambung…),
 * sesudah IP terbukti negara pilihan ia menerapkan proxy +
 * reload tab akun ini sekali (jalur yang sudah ada), pill ON
 * hijau hanya sesudah bukti itu. OFF: ditunggu sampai proxy
 * dibuktikan dulu, baru halaman jalan. Manual OFF proxy dan
 * non-AI tidak disentuh (ensureAiEntryConnection sendiri
 * melewati keduanya). */
async function prepareAccountOpen(acc) {
  if (!acc || !proxyAllowedForAccount(acc) || !isUserOn(acc)) return; /* v1.5.58: belum klik ON = langsung tanpa proxy, Mode Buka Cepat tetap untuk yang ON */
  if (fastOpenMode) { ensureAiEntryConnection(acc).catch(() => {}); return; }
  openingAccountIds.add(acc.id);
  try { await ensureAiEntryConnection(acc).catch(() => ({ ok: false })); }
  finally { openingAccountIds.delete(acc.id); }
}
/* Proxy untuk muatan pertama: Mode Buka Cepat ON + belum terbukti
 * ON = langsung dulu (proxy basi/mati tidak menahan halaman),
 * pindah jalur sesudah terbukti. Sudah terbukti ON / mode OFF =
 * proxy akun dipakai sejak awal seperti biasa. */
function openProxyFor(acc) {
  if (fastOpenMode && acc && proxyAllowedForAccount(acc) && isUserOn(acc) && vpnStateOf(acc).kind !== 'on') return null;
  return effectiveProxyOf(acc);
}
async function ensureAiEntryConnectionFast(acc, budgetMs) {
  let timer = null;
  const pending = ensureAiEntryConnection(acc).catch(() => ({ ok: false }));
  const timeout = new Promise((resolve) => { timer = setTimeout(() => resolve({ ok: false, pending: true }), budgetMs || 2500); });
  const r = await Promise.race([pending, timeout]);
  if (timer) clearTimeout(timer);
  return r;
}

async function openAccount(acc) {
  showAccountSkeleton(acc && acc.name); /* v1.5.40: kerangka seketika, sebelum koneksi */
  const vpnSt0 = vpnStateOf(acc);
  /* v1.5.13 PERFORMA: cek IP akun ini ditunda 3,5 detik supaya
   * halaman akun termuat dulu (dulu cek IP berebut proxy yang
   * sama dengan muatan halaman — ikut bikin Connecting lama). */
  if (proxyAllowedForAccount(acc) && (vpnSt0.kind === 'failed' || (vpnSt0.kind === 'checking' && vpnSt0.stale))) {
    /* v1.5.20: akun pilihan-ON yang belum terbukti dipulihkan
     * (proxy tersimpan dulu, pengganti negara sama kalau mati),
     * bukan cuma dicek lalu dibiarkan OFF. */
    setTimeout(() => {
      if (connDesiredOf(acc).on) restoreAccountConnection(acc).catch(() => {});
      else verifyAccountVpn(acc, { fallback: connModeOf(acc) === 'vpn' }).catch(() => {});
    }, 3500);
  }
  const svc = svcById(acc.serviceId);
  if (!svc) { hideAccountSkeleton(); return; }
  /* v1.5.52: hanya akun yang dibuka ini disiapkan (proxy negara
   * tersedia, IP unik), diberi kesempatan singkat, lalu halaman
   * langsung dimuat; sisanya lanjut latar tanpa menahan layar. */
  await prepareAccountOpen(acc); /* v1.5.57: ON langsung tampil, OFF proxy terbukti dulu */
  const url = accountUrl(acc);
  const tabId = tabIdForAccount(svc.id, acc.id);
  // Akun yang sama sudah terbuka: aktifkan tab lamanya, jangan duplikat.
  const existing = tabs.find((t) => t.tabId === tabId);
  if (existing) {
    if (!sleepingTabs.has(tabId)) hideAccountSkeleton();
    await switchTab(tabId);
    return;
  }
  const res = await window.istana.openViewer({ serviceId: svc.id, accountId: acc.id, name: acc.name, url, proxy: openProxyFor(acc) });
  if (!res || !res.ok) { hideAccountSkeleton(); toast('Gagal membuka akun: ' + (res && res.error ? res.error : 'kesalahan tidak diketahui')); return; }
  const tab = {
    tabId: res.tabId || tabId, accountId: acc.id, serviceId: svc.id,
    name: acc.name, url, currentUrl: url, title: acc.name, kind: 'main', isNewTab: false,
  };
  /* Seperti Chrome: kalau akun dipilih dari New Tab yang sedang aktif,
   * tab New Tab itu BERUBAH jadi tab akun — bukan ditambah tab baru di
   * sampingnya, jadi tidak ada New Tab kosong yang tertinggal (foto 2
   * user: New Tab di antara tab Muse). Kalau dibuka dari dashboard /
   * tab akun lain, tetap tambah tab baru seperti biasa. */
  const active = activeTab();
  if (active && active.isBlank) {
    const idx = tabs.findIndex((x) => x.tabId === active.tabId);
    if (idx !== -1) tabs[idx] = tab; else tabs.push(tab);
  } else {
    tabs.push(tab);
  }
  activeTabId = tab.tabId;
  acc.lastOpened = new Date().toISOString();
  /* v1.1.49 PERFORMA: tampilkan halaman DULU. Dulu persist() (simpan
   * + dekripsi store) dan render() dashboard penuh ditunggu sebelum
   * viewer tampil, padahal dashboard sedang disembunyikan — buka
   * akun terasa lemot. Simpan menyusul tanpa memblokir; dashboard
   * di-render ulang saat kembali ke menu (showDashboardKeepTabs). */
  showViewer();
  hideAccountSkeleton(); /* v1.5.52: halaman/tab sudah tampil */
  renderTabStrip();
  persist();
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
  sleepingTabs.delete(tabId);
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
  showHome();
  updateTabsButton();
  render();
  /* v1.1.32: strip HARUS di-render ulang di sini — render() hanya
   * me-render grup dashboard, bukan tab strip. Tanpa ini, menutup
   * tab TERAKHIR meninggalkan tab hantu di strip (tombol × sudah
   * tidak berfungsi karena tabnya sudah tidak ada). */
  renderTabStrip();
}

/* Kembali ke dashboard TANPA menutup tab: tab tetap terbuka di
 * belakang, view-nya disembunyikan saja. Sesi tidak hilang, dan
 * user bisa kembali ke tab lewat tombol "Tab" di toolbar dashboard. */
async function showDashboardKeepTabs() {
  hideAccountSkeleton();
  viewerNoteShowingKey = null; /* v1.1.96: banner sekali per akun — kembali ke menu mengakhiri tampilannya */
  await window.istana.activateTab(null);
  $('#viewer').style.display = 'none';
  showHome();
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

/* v1.3.5: halaman error muse.ai / gagal muat — status jujur di
 * banner viewer + tombol "Perbaiki halaman akun ini". Tahap
 * 'bypass' = aplikasi sedang mencoba muat ulang tanpa cache
 * sekali; 'still'/'load-failed' = tombol perbaikan ditampilkan. */
let pageErrorCtx = null;
/* v1.5.20 (user: ERR_PROXY_CONNECTION_FAILED "sering gini",
 * "ngeganggu banget kalo samp gini"): halaman putih + banner
 * diganti pemulihan otomatis akun ITU saja —
 * 1. pilihan OFF tapi proxy mati masih nempel di partition:
 *    lepas + muat ulang sendiri, selesai.
 * 2. pilihan ON proxy Bawaan: langsung cari pengganti HIDUP
 *    negara pilihan akun tempat Muse tersedia
 *    (kosong/bukan tempat Muse tersedia = US dulu), proxy mati di-exclude, IP beda
 *    akun lain; negara pilihan gagal = coba US. Terbukti =
 *    terapkan + muat ulang sendiri, pill ON hijau + IP.
 * 3. VPN Bawaan tunnel: jalankan tunnel lagi; gagal = jalur
 *    Proxy Bawaan US. VPN Sistem: jalur Bawaan US (pola
 *    fallback yang sudah ada). Proxy sendiri: tidak diganti
 *    diam-diam — dilepas supaya halaman termuat, alasan
 *    aslinya ditampilkan, pilihan ON tetap tersimpan.
 * 4. pengganti belum ketemu: proxy mati dilepas + halaman
 *    dimuat ulang langsung (tidak putih), pill OFF jujur +
 *    alasan asli, pilihan ON tetap tersimpan dan watchdog
 *    mencoba lagi otomatis.
 * Anti-loop: satu pemulihan per akun sekali jalan + jeda
 * 60 detik antar pemulihan akun yang sama. */
const proxyPageRecoverBusy = new Set();
const proxyPageRecoverAt = new Map();
const proxyPageDirectReleaseAt = new Map();
/* v1.5.49: pemulihan proxy mati tidak berhenti di jeda anti-loop
 * 60 detik lalu menyerah OFF — percobaan berikutnya diantrekan
 * sendiri (5→10→20→40→60 detik, maks 8 ronde; sesudah itu penjaga
 * nyala tetap mencoba terus). Halaman dilepas direct dulu supaya
 * tidak putih menunggu. */
const proxyPageRecoverAttempts = new Map();
const proxyPageRecoverTimers = new Map();
function scheduleProxyPageRecoverRetry(acc, tabId) {
  if (!acc || proxyPageRecoverTimers.has(acc.id)) return;
  const attempt = (proxyPageRecoverAttempts.get(acc.id) || 0) + 1;
  proxyPageRecoverAttempts.set(acc.id, attempt);
  if (attempt > 8) return; /* penjaga nyala mengambil alih, tidak OFF permanen */
  const delay = Math.min(5000 * Math.pow(2, attempt - 1), 60000);
  const timer = setTimeout(() => {
    proxyPageRecoverTimers.delete(acc.id);
    recoverProxyPageError({ accountId: acc.id, serviceId: acc.serviceId, tabId, __retry: true }).catch(() => {});
  }, delay);
  proxyPageRecoverTimers.set(acc.id, timer);
}
async function recoverProxyPageError(data) {
  const acc = accounts.find((a) => a.id === data.accountId && (!data.serviceId || a.serviceId === data.serviceId))
    || accounts.find((a) => a.id === data.accountId);
  const tabId = data.tabId || activeTabId;
  if (!acc) {
    if (tabId) { try { await window.istana.setProxy({ tabId, proxy: null }); } catch (e) { /* abaikan */ } }
    return;
  }
  if (!proxyAllowedForAccount(acc)) {
    /* v1.5.41: non-AI tidak pernah diganti proxy — proxy lama
     * yang masih nempel dilepas, halaman langsung. */
    await releaseDeadProxyFromOpenTabs(acc);
    pageErrorCtx = null;
    const note0 = $('#viewerNote'); if (note0) note0.style.display = 'none';
    measureViewerTop();
    return;
  }
  if (proxyPageRecoverBusy.has(acc.id)) { scheduleProxyPageRecoverRetry(acc, tabId); return; }
  if (!data.__retry && Date.now() - (proxyPageRecoverAt.get(acc.id) || 0) < 60000) {
    /* Pengganti yang baru dipasang ikut mati dalam jeda anti-loop:
     * jangan tinggalkan halaman putih sampai jeda habis. Lepas
     * proxy mati sekali (direct + reload), tetapi pelepasan direct
     * yang baru saja dilakukan tidak diulang supaya tidak loop. */
    if (Date.now() - (proxyPageDirectReleaseAt.get(acc.id) || 0) >= 15000) {
      proxyPageDirectReleaseAt.set(acc.id, Date.now());
      await releaseDeadProxyFromOpenTabs(acc);
      pageErrorCtx = null;
      const note = $('#viewerNote'); if (note) note.style.display = 'none';
      measureViewerTop();
      toast('Menyambung lagi… ' + acc.name + ': proxy pengganti ikut mati, proxy dilepas dan halaman dimuat ulang langsung; mencari pengganti hidup berikutnya otomatis.');
    }
    scheduleProxyPageRecoverRetry(acc, tabId); /* v1.5.49: jangan berhenti OFF di jeda anti-loop */
    return;
  }
  proxyPageRecoverBusy.add(acc.id);
  proxyPageRecoverAt.set(acc.id, Date.now());
  const hideNote = () => {
    pageErrorCtx = null;
    const note = $('#viewerNote'); if (note) note.style.display = 'none';
    measureViewerTop();
  };
  try {
    const desired = connDesiredOf(acc);
    /* v1.5.49: hanya OFF manual bertanda yang dilepas direct;
     * OFF warisan akun AI/agent dicarikan pengganti hidup. */
    if (!isUserOn(acc)) { /* v1.5.58: belum klik ON = lepas proxy, jangan cari pengganti sendiri */
      proxyPageDirectReleaseAt.set(acc.id, Date.now());
      await releaseDeadProxyFromOpenTabs(acc);
      hideNote();
      toast(acc.name + ': proxy mati dilepas, halaman dimuat ulang sendiri.');
      return;
    }
    /* v1.5.40: banner error TIDAK ditampilkan selama perbaikan
     * otomatis jalan; hanya alasan asli (toast) kalau semua
     * kandidat proxy gagal. */
    hideNote();
    setVpnPending(acc, 'menyambung lagi');
    /* v1.5.25: proxy mati reconnect WAJIB negara tempat Muse
     * tersedia (US, Kanada, lalu lainnya), IP beda tiap akun —
     * semua mode termasuk tunnel/custom/VPN, tidak pernah
     * reconnect ke Indonesia/negara tidak tersedia. */
    const place = reconnectPlaceOf(acc);
    const dead = (acc.freeProxy && acc.freeProxy.host) ? [acc.freeProxy.host + ':' + acc.freeProxy.port] : [];
    let r = null;
    if (desired.mode === 'tunnel') {
      r = await activateTunnelAccount(acc, { quiet: true });
      if (!r.ok || !isMuseCountry(r.state && r.state.exitCountry)) {
        r = await activateBawaanMuseFallback(acc, place.country, place.region || '', { exclude: dead, quiet: true });
      }
    } else {
      r = await activateBawaanMuseFallback(acc, place.country, place.region || '', { exclude: dead, quiet: true });
    }
    if (r && r.ok) {
      const openTab = tabs.find((t) => t.tabId === tabId) || tabs.find((t) => !t.isNewTab && t.accountId === acc.id);
      if (openTab) { try { await window.istana.setProxy({ tabId: openTab.tabId, proxy: effectiveProxyOf(acc), forceReload: true }); } catch (e) { /* abaikan */ } }
      proxyPageRecoverAttempts.delete(acc.id);
      hideNote(); refreshAccountVpnUi(acc); updateAddressBar();
      toast('ON — ' + acc.name + ' proxy hidup lagi → ' + countryNameOf(vpnStateOf(acc).exitCountry || priorityPlaceOf(acc).country) + ' • ' + exitIpInfoOf(acc).label + ', halaman dimuat ulang sendiri.');
      return;
    }
    proxyPageDirectReleaseAt.set(acc.id, Date.now());
    await releaseDeadProxyFromOpenTabs(acc);
    hideNote(); refreshAccountVpnUi(acc); updateAddressBar();
    scheduleProxyPageRecoverRetry(acc, tabId);
    toast('Menyambung lagi… ' + acc.name + ': ' + ((r && r.reason) || 'pengganti proxy belum ketemu yang hidup') + '. Proxy mati dilepas, halaman dimuat ulang langsung; dicoba lagi otomatis sampai nyala.');
  } catch (err) {
    proxyPageDirectReleaseAt.set(acc.id, Date.now());
    await releaseDeadProxyFromOpenTabs(acc).catch(() => {});
    hideNote();
    scheduleProxyPageRecoverRetry(acc, tabId);
    toast('Menyambung lagi… ' + acc.name + ': ' + cleanNetError(err) + '. Proxy mati dilepas, halaman dimuat ulang langsung; dicoba lagi otomatis.');
  } finally {
    proxyPageRecoverBusy.delete(acc.id);
    setVpnPending(acc, '');
  }
}
/* v1.5.49 watchdog halaman putih selesai-muat: main mendeteksi
 * body kosong sesudah did-finish-load (dulu hanya loading macet
 * >20 detik yang diawasi, SPA putih selesai-muat lolos selamanya).
 * Di sini: akun AI/agent belum terbukti ON -> sambungkan proxy
 * dulu, reload sesudah proxy terbukti ON; sudah ON / manual OFF /
 * non-AI -> reload terbatas. Maks 3 ronde per 5 menit per akun,
 * sesudah itu banner Perbaiki tampil jujur — tidak loop tanpa batas,
 * tapi ronde berikutnya mencoba proxy baru lagi. */
const whitePageRecoverAt = new Map(); /* accId -> [timestamps] */
async function recoverWhitePage(data) {
  const acc = accounts.find((a) => a.id === data.accountId && (!data.serviceId || a.serviceId === data.serviceId))
    || accounts.find((a) => a.id === data.accountId);
  const tabId = data.tabId || activeTabId;
  const key = acc ? acc.id : String(tabId || '');
  const now = Date.now();
  const rounds = (whitePageRecoverAt.get(key) || []).filter((t) => now - t < 5 * 60 * 1000);
  if (rounds.length >= 3) {
    showPageErrorNote({ ...data, stage: 'still', detail: 'Halaman masih putih sesudah 3 kali muat ulang otomatis. Tekan "Perbaiki halaman akun ini" untuk membersihkan cache + service worker akun ini saja (login tetap).' });
    return;
  }
  rounds.push(now); whitePageRecoverAt.set(key, rounds);
  if (acc && proxyAllowedForAccount(acc) && isUserOn(acc) && vpnStateOf(acc).kind !== 'on') {
    const r = await ensureAiEntryConnection(acc, { retry: true }).catch(() => ({ ok: false }));
    if (r && r.ok) return; /* setProxy di ensure sudah me-reload tab lewat proxy terbukti ON */
    /* Proxy belum terbukti: reload direct sekali supaya tidak
     * putih diam; antrean ensure/penjaga mencoba proxy baru lagi. */
    if (tabId) { try { await window.istana.refreshViewer({ tabId }); } catch (e) { /* abaikan */ } }
    return;
  }
  if (tabId) { try { await window.istana.refreshViewer({ tabId }); } catch (e) { /* abaikan */ } }
}
function showPageErrorNote(data) {
  const note = $('#viewerNote'); const textEl = $('#viewerNoteText'); const btn = $('#viewerNoteRepair');
  if (!note || !textEl) return;
  pageErrorCtx = data;
  textEl.textContent = (data.name ? data.name + ': ' : '') + (data.detail || 'Halaman error.');
  note.title = textEl.textContent;
  if (btn) btn.style.display = (data.stage === 'bypass' || data.stage === 'proxy-recovering' || data.stage === 'proxy-failed') ? 'none' : '';
  note.style.display = 'flex';
  measureViewerTop(); requestAnimationFrame(() => measureViewerTop());
}
if (window.istana && window.istana.onPageError) {
  window.istana.onPageError((data) => {
    if (!data) return;
    /* Proxy mati: pulihkan sendiri akun itu (tab latar pun),
     * jangan banner + halaman putih menunggu user. */
    if (data.stage === 'proxy-failed') { recoverProxyPageError(data).catch(() => {}); return; }
    if (data.stage === 'white-page') { recoverWhitePage(data).catch(() => {}); return; }
    if (data.tabId && activeTabId && data.tabId !== activeTabId) {
      toast((data.name || 'Akun') + ': halaman error terdeteksi — buka tabnya, ada tombol Perbaiki halaman akun ini.');
      return;
    }
    showPageErrorNote(data);
  });
}
document.addEventListener('click', async (e) => {
  if (!e.target.closest || !e.target.closest('#viewerNoteRepair')) return;
  const data = pageErrorCtx || {};
  const btn = $('#viewerNoteRepair');
  if (btn) { btn.disabled = true; btn.textContent = 'Memperbaiki…'; }
  const r = await window.istana.repairPage({ tabId: data.tabId || activeTabId, serviceId: data.serviceId, accountId: data.accountId })
    .catch((err) => ({ ok: false, error: String((err && err.message) || err) }));
  if (btn) { btn.disabled = false; btn.textContent = 'Perbaiki halaman akun ini'; }
  if (r && r.ok) {
    pageErrorCtx = null;
    const note = $('#viewerNote'); if (note) note.style.display = 'none';
    if (btn) btn.style.display = 'none';
    measureViewerTop();
    toast('Cache akun ini dibersihkan, login tetap, halaman dimuat ulang. Kalau masih error, penyebabnya di luar aplikasi (server/akun muse.ai) — tunggu lalu coba lagi.');
  } else {
    toast('Gagal memperbaiki halaman: ' + String((r && r.error) || 'tidak diketahui'));
  }
});

if (window.istana && window.istana.onTabUpdated) {
  window.istana.onTabUpdated((data) => {
    if (!data || !data.tabId) return;
    const t = tabs.find((x) => x.tabId === data.tabId);
    if (!t) return;
    /* v1.1.49: halaman SPA mengirim update judul/URL berkali-kali;
     * strip hanya di-render ulang kalau memang ada yang berubah. */
    let changed = false;
    if (data.url && data.url !== t.currentUrl) { t.currentUrl = data.url; changed = true; }
    if (data.title && data.title !== t.title) { t.title = data.title; changed = true; }
    if (data.favicon && data.favicon !== t.favicon) { t.favicon = data.favicon; changed = true; }
    if (typeof data.canGoBack === 'boolean') t.canGoBack = data.canGoBack;
    if (typeof data.canGoForward === 'boolean') t.canGoForward = data.canGoForward;
    if (t.tabId === activeTabId) updateNavButtons(t);
    if (changed) renderTabStrip();
  });
}

/* v1.5.36: bar loading tipis di bawah address bar — hanya tab
 * aktif; halaman putih yang masih memuat terlihat bergerak, bukan
 * diam membingungkan. Animasi CSS saja (transform), berhenti
 * sendiri saat did-stop-loading dari main. */
const tabLoadingState = new Set();
function syncTabLoadingBar() {
  const bar = $('#tabLoadingBar');
  if (!bar) return;
  bar.classList.toggle('on', !!(activeTabId && tabLoadingState.has(activeTabId)));
}
/* v1.5.40 RINGAN + BUKA INSTAN: kerangka/skeleton loading tampil
 * seketika saat klik BUKA (sebelum koneksi/halaman selesai, klik
 * tidak diblokir — pointer-events none), hilang saat halaman
 * tab aktif selesai dimuat (did-stop-loading) atau timeout aman
 * 4 detik. Bar loading tipis tab aktif tetap jalan di atasnya. */
let accountSkeletonTimer = null;
function showAccountSkeleton(name) {
  const el = $('#accountSkeleton');
  if (!el) return;
  const t = $('#accountSkeletonName');
  if (t) t.textContent = name ? ('Membuka ' + name + '…') : 'Membuka akun…';
  el.hidden = false;
  el.classList.add('on');
  if (accountSkeletonTimer) clearTimeout(accountSkeletonTimer);
  accountSkeletonTimer = setTimeout(hideAccountSkeleton, 4000); /* v1.5.52: skeleton maksimal singkat, lalu halaman/tab yang tampil */
}
function hideAccountSkeleton() {
  const el = $('#accountSkeleton');
  if (accountSkeletonTimer) { clearTimeout(accountSkeletonTimer); accountSkeletonTimer = null; }
  if (el) { el.hidden = true; el.classList.remove('on'); }
}
if (window.istana && window.istana.onTabLoading) {
  window.istana.onTabLoading((data) => {
    if (!data || !data.tabId) return;
    if (data.loading) tabLoadingState.add(data.tabId);
    else { tabLoadingState.delete(data.tabId); if (data.tabId === activeTabId) hideAccountSkeleton(); }
    syncTabLoadingBar();
  });
}
/* v1.5.36 PERFORMA: video hub agent (n8n/Gemini/Codex) dan animasi
 * replica berhenti saat tidak terlihat — jendela disembunyikan,
 * tab akun menutupi, atau hub digulir keluar layar. Intersection-
 * Observer + visibilitychange, tanpa timer berkala. */
(function hubVideoPerf() {
  let queued = false;
  const sync = () => {
    if (queued) return; queued = true;
    requestAnimationFrame(() => { queued = false; syncNow(); });
  };
  const syncNow = () => {
    document.querySelectorAll('video.agent-vid').forEach((v) => {
      const r = v.getBoundingClientRect();
      const visible = !document.hidden && r.width > 0 && r.bottom > 0 && r.top < window.innerHeight;
      if (visible) { if (v.paused) v.play().catch(() => {}); }
      else if (!v.paused) v.pause();
    });
  };
  document.addEventListener('visibilitychange', sync);
  window.addEventListener('scroll', sync, { passive: true, capture: true });
  window.addEventListener('resize', sync, { passive: true });
  new MutationObserver(sync).observe(document.body, { childList: true, subtree: true });
})();

/* v1.1.32: status Tab Tidur dari main process — tab tidur / bangun
 * lagi. Hanya status yang dikirim main yang dipercaya (tanda ☾ tidak
 * pernah ditebak dari sisi renderer). */
if (window.istana && window.istana.onTabSleepState) {
  window.istana.onTabSleepState((data) => {
    if (!data || !data.tabId) return;
    if (data.sleeping) sleepingTabs.add(data.tabId);
    else sleepingTabs.delete(data.tabId);
    renderTabStrip();
  });
}

/* v1.1.29: tab baru yang dibuat dari main process (tautan ke situs
 * luar dari tab akun, mis. Pengaturan → Akun Meta) — tambahkan ke
 * tab strip dan aktifkan, supaya tab akun lama tetap utuh. */
if (window.istana && window.istana.onTabOpened) {
  window.istana.onTabOpened((data) => {
    if (!data || !data.tabId) return;
    const existing = tabs.find((x) => x.tabId === data.tabId);
    if (existing) { if (!data.background) switchTab(data.tabId); return; }
    const tab = {
      tabId: data.tabId, accountId: data.accountId || 'browser', serviceId: data.serviceId || 'browser',
      name: data.name || data.title || data.url, url: data.url, currentUrl: data.url,
      title: data.title || data.name || data.url, isNewTab: false, isBrowser: true,
      /* v1.1.45: tab dari main — latar Group Room = tab utama akun;
       * tautan luar / Ctrl+klik = tab turunan akun itu. */
      kind: data.isBrowser === false ? 'main' : ((data.accountId && data.accountId !== 'browser') ? 'child' : 'browser'),
    };
    tabs.push(tab);
    /* v1.1.39: tab latar Group Room tidak merebut tampilan.
     * v1.1.45: Ctrl+klik tautan juga latar, tapi tetap tab turunan. */
    if (data.background) { if (data.isBrowser === false) tab.isBrowser = false; renderTabStrip(); updateTabsButton(); return; }
    activeTabId = tab.tabId;
    showViewer();
    renderTabStrip();
    measureViewerTop();
    applyWebZoom();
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
  // v1.1.45: di tab baru kosong, mengetik alamat mengubah tab ini
  // jadi tab turunan akunnya (partition + proxy akun yang sama),
  // atau tab internal persist:browser kalau tanpa akun.
  if (t.isBlank) { openBrowserTabFromBlank(t, target); return; }
  window.istana.navigateViewer({ tabId: t.tabId, url: target });
}

/* Tab browser internal (v1.1, pengganti "Buka di Chrome" luar).
 * Membuka URL sebagai tab baru DI DALAM aplikasi, memakai partition
 * yang diberikan. Kalau dari akun, partition akun yang sama dipakai
 * supaya sesi login tetap sama. Tidak pernah ke Chrome luar. */
async function openBrowserTabInternal({ url, partition, name, serviceId, accountId, proxy, kind, insertAfter }) {
  const res = await window.istana.openBrowserTab({ url, partition, name, serviceId, accountId, proxy: proxy || null });
  if (!res || !res.ok) { toast('Gagal membuka tab baru: ' + (res && res.error ? res.error : 'kesalahan tidak diketahui')); return null; }
  let host = name || url;
  try { host = new URL(url).hostname; } catch (e) { /* pakai nama */ }
  const tab = {
    tabId: res.tabId, accountId: accountId || 'browser', serviceId: serviceId || 'browser',
    name: name || host, url, currentUrl: url, title: host, isNewTab: false, isBrowser: true,
    kind: kind || ((accountId && accountId !== 'browser') ? 'child' : 'browser'),
  };
  const afterIdx = insertAfter ? tabs.findIndex((x) => x.tabId === insertAfter) : -1;
  if (afterIdx !== -1) tabs.splice(afterIdx + 1, 0, tab); else tabs.push(tab);
  activeTabId = tab.tabId;
  showViewer();
  renderTabStrip();
  measureViewerTop();
  /* v1.1.27: tab browser baru ikut level zoom yang sedang aktif. */
  applyWebZoom();
  return tab;
}

async function openBrowserTabFromBlank(blankTab, url) {
  const acc = accounts.find((a) => a.id === blankTab.accountId);
  const partition = acc ? partitionName(blankTab.serviceId, blankTab.accountId) : 'persist:browser';
  const res = await window.istana.openBrowserTab({
    url, partition, name: acc ? acc.name : 'Browser',
    serviceId: blankTab.serviceId, accountId: blankTab.accountId,
    proxy: acc ? effectiveProxyOf(acc) : null,
  });
  if (!res || !res.ok) { toast('Gagal membuka halaman: ' + (res && res.error ? res.error : 'kesalahan tidak diketahui')); return; }
  let host = url;
  try { host = new URL(url).hostname; } catch (e) { /* abaikan */ }
  const tab = {
    tabId: res.tabId, accountId: blankTab.accountId, serviceId: blankTab.serviceId,
    name: acc ? acc.name : 'Browser', url, currentUrl: url, title: host,
    kind: acc ? 'child' : 'browser', isNewTab: false, isBrowser: true,
  };
  // Ganti tab kosong itu di tempatnya (bukan tambah tab di samping).
  const idx = tabs.findIndex((x) => x.tabId === blankTab.tabId);
  if (idx !== -1) tabs[idx] = tab; else tabs.push(tab);
  activeTabId = tab.tabId;
  showViewer();
  renderTabStrip();
  measureViewerTop();
  applyWebZoom();
}
async function openBrowserTabFromNewTab(url) {
  const t = activeTab();
  if (t && t.isBlank) return openBrowserTabFromBlank(t, url);
  return undefined;
}

async function openCurrentPageInNewTab() {
  const t = activeTab();
  if (!t || t.isBlank) return;
  const url = t.currentUrl || t.url;
  const acc = accounts.find((a) => a.id === t.accountId);
  await openBrowserTabInternal({
    url, partition: partitionName(t.serviceId, t.accountId),
    name: t.name, serviceId: t.serviceId, accountId: t.accountId,
    proxy: acc ? effectiveProxyOf(acc) : null,
    kind: t.accountId === 'browser' ? 'browser' : 'child', insertAfter: t.tabId,
  });
}

async function openAccountInNewTab(acc) {
  showAccountSkeleton(acc && acc.name);
  const svc = svcById(acc.serviceId);
  if (!svc) { hideAccountSkeleton(); return; }
  await prepareAccountOpen(acc); /* v1.5.57 */
  await openBrowserTabInternal({
    url: accountUrl(acc), partition: partitionName(svc.id, acc.id),
    name: acc.name, serviceId: svc.id, accountId: acc.id,
    proxy: openProxyFor(acc), kind: 'child',
  });
  hideAccountSkeleton();
}

/* v1.1.22: klik tengah pada tab menutup tab itu (seperti Chrome). */
/* v1.5.7: roda mouse di deretan tab = geser menyamping (scrollbar
 * disembunyikan supaya tidak memotong tombol x tab). */
$('#tabsRow').addEventListener('wheel', (e) => {
  const row = e.currentTarget;
  if (row.scrollWidth <= row.clientWidth) return;
  e.preventDefault();
  row.scrollLeft += (e.deltaY || e.deltaX);
}, { passive: false });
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
$('#newTabBtn').addEventListener('click', () => openBlankTab());
$('#homeMenuBtn').addEventListener('click', goHomeMenu);
/* v1.1.45: klik kanan tab = menu seperti Chrome. */
let tabMenuTabId = null;
function hideTabMenu() { const m = $('#tabMenu'); if (m) m.classList.remove('show'); tabMenuTabId = null; }
$('#tabsRow').addEventListener('contextmenu', (e) => {
  const tabEl = e.target.closest('[data-tab]');
  if (!tabEl) return;
  e.preventDefault();
  tabMenuTabId = tabEl.dataset.tab;
  const t = tabs.find((x) => x.tabId === tabMenuTabId);
  const acc = t ? accounts.find((a) => a.id === t.accountId) : null;
  const newBtn = document.querySelector('#tabMenu [data-tab-act="newtab"]');
  if (newBtn) newBtn.textContent = acc ? 'Tab baru (' + acc.name + ')' : 'Tab baru';
  const m = $('#tabMenu');
  m.classList.add('show');
  const mw = m.offsetWidth || 220; const mh = m.offsetHeight || 190;
  m.style.left = Math.max(4, Math.min(e.clientX, window.innerWidth - mw - 4)) + 'px';
  m.style.top = Math.max(4, Math.min(e.clientY, window.innerHeight - mh - 4)) + 'px';
});
$('#tabMenu').addEventListener('click', async (e) => {
  const btn = e.target.closest('[data-tab-act]');
  if (!btn || !tabMenuTabId) return;
  const act = btn.dataset.tabAct; const tabId = tabMenuTabId;
  hideTabMenu();
  const t = tabs.find((x) => x.tabId === tabId);
  if (!t) return;
  if (act === 'newtab') await openBlankTab(t);
  else if (act === 'duplicate') await duplicateTab(tabId);
  else if (act === 'close') await closeTab(tabId);
  else if (act === 'closeothers') await closeOtherTabs(tabId);
});
document.addEventListener('click', (e) => { if (!e.target.closest('#tabMenu')) hideTabMenu(); });
document.addEventListener('keydown', (e) => { if (e.key === 'Escape') hideTabMenu(); });
$('#showTabsBtn').addEventListener('click', showViewer);
/* v1.1.45: Ctrl+T/Ctrl+W dari dalam halaman akun (viewer-preload
 * meneruskan lewat main) — fokus di halaman tidak menelan shortcut. */
if (window.istana && window.istana.onTabShortcut) {
  window.istana.onTabShortcut((data) => {
    if (!data) return;
    if (data.action === 'new-tab') openBlankTab();
    else if (data.action === 'close-tab' && activeTabId) closeTab(activeTabId);
  });
}
$('#urlInput').addEventListener('keydown', (e) => { if (e.key === 'Enter') navigateFromAddressBar(); });
/* v1.5.6: klik Back/Forward/Refresh — jalur IPC viewer yang sudah ada
 * (viewer:back / viewer:go-forward / viewer:refresh di main process),
 * selalu tab aktif dan sesi akunnya sendiri. */
$('#navBack').addEventListener('click', () => { const t = activeTab(); if (t && !t.isBlank) window.istana.backViewer({ tabId: t.tabId }); });
$('#navForward').addEventListener('click', () => { const t = activeTab(); if (t && !t.isBlank) window.istana.goForwardViewer({ tabId: t.tabId }); });
$('#navRefresh').addEventListener('click', () => { const t = activeTab(); if (t && !t.isBlank) window.istana.refreshViewer({ tabId: t.tabId }); });
/* Kontrol zoom dashboard: tombol − / + / label (klik = reset 100%). */
$('#zoomOutBtn').addEventListener('click', () => setZoom(zoomLevel - ZOOM_STEP));
$('#zoomInBtn').addEventListener('click', () => setZoom(zoomLevel + ZOOM_STEP));
/* v1.1.27: pill zoom di address bar — klik − / + / klik % (reset). */
$('#zoomPillOut').addEventListener('click', () => setZoom(zoomLevel - ZOOM_STEP));
$('#zoomPillIn').addEventListener('click', () => setZoom(zoomLevel + ZOOM_STEP));
$('#zoomPillLabel').addEventListener('click', () => setZoom(100));
/* v1.1.36: Ctrl+gulir di SEMUA halaman menu (Dashboard, Providers,
 * Endpoint, hub agen, ...) — satu zoom global via setZoom/applyZoom
 * (v1.1.37: setZoomFactor jendela utama), seperti Chrome: gulir ke
 * atas membesar, ke bawah mengecil. Tanpa Ctrl tetap scroll biasa.
 * Tab akun punya jalurnya sendiri (viewer-preload) — event wheel
 * dari view tidak sampai ke listener dokumen ini. */
document.addEventListener('wheel', (e) => {
  if (!e.ctrlKey && !e.metaKey) return;
  e.preventDefault();
  setZoom(zoomLevel + (e.deltaY < 0 ? ZOOM_STEP : -ZOOM_STEP));
}, { passive: false });
/* Kontrol baris per kolom (v1.1.18): − / + / label (klik = reset 4). */
$('#rowsMinusBtn').addEventListener('click', () => setRows(rowsPerColumn - 1));
$('#rowsPlusBtn').addEventListener('click', () => setRows(rowsPerColumn + 1));
$('#rowsLabel').addEventListener('click', () => setRows(4));
/* Tema gelap / terang (v1.1.28): tombol di toolbar dashboard. */
$('#themeToggleBtn').addEventListener('click', () => setTheme(theme === 'dark' ? 'light' : 'dark'));
/* v1.1.55: checkbox CLI router tersinkron seketika (render ulang
 * halaman CLI tidak mengembalikan centang lama). */
document.addEventListener('change', (e) => {
  if (e.target && e.target.id === 'cliRouter') cliUseRouter = e.target.checked;
});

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
    /* v1.5.58: versi baru ditampilkan jelas di tombol + status. */
    st.textContent = 'Update tersedia' + (data.version ? ' v' + data.version : '') + ' — klik Update untuk mengunduh.';
    btn.textContent = 'Update' + (data.version ? ' v' + data.version : ''); updateAction = 'download';
  } else if (state === 'downloading') {
    st.textContent = 'Mengunduh update… ' + (data.percent || 0) + '%';
    btn.textContent = 'Mengunduh…'; btn.disabled = true; updateAction = 'download';
  } else if (state === 'downloaded') {
    st.textContent = 'Update sudah diunduh, siap di-install.';
    btn.textContent = 'Restart & Install'; updateAction = 'install';
  } else if (state === 'up-to-date') {
    st.textContent = updateCheckByUser ? 'Sudah versi terbaru.' : ''; /* v1.5.58: hasil cek user terlihat, tidak diam */
    if (updateCheckByUser) toast('AkunHub sudah versi terbaru.');
    btn.textContent = 'Cek Pembaruan'; updateAction = 'check';
  } else if (state === 'error') {
    st.textContent = data.message || 'Gagal cek update.'; /* v1.5.58: alasan asli tampil, tidak diam */
    st.title = st.textContent;
    if (updateCheckByUser) toast(data.message || 'Gagal cek update.');
    btn.textContent = 'Cek Pembaruan'; updateAction = 'check';
  }
  if (state !== 'checking') updateCheckByUser = false;
  /* v1.1.28: hasil cek update masuk Console Log (event nyata). */
  if (state === 'available') { logEvent('Cek update: pembaruan tersedia'); if (typeof notifyEvent === 'function') notifyEvent('update', 'Pembaruan tersedia', 'Pembaruan AkunHub tersedia — klik Cek Pembaruan di Dashboard untuk mengunduh.', 'dashboard', 'update:' + (data.version || '')); }
  else if (state === 'up-to-date') logEvent('Cek update: sudah versi terbaru');
  else if (state === 'downloaded') { logEvent('Update sudah diunduh'); if (typeof notifyEvent === 'function') notifyEvent('update', 'Pembaruan sudah diunduh', 'Pembaruan AkunHub siap di-install — klik Restart & Install di Dashboard.', 'dashboard', 'update-downloaded:' + (data.version || '')); }
  else if (state === 'error') logEvent('Cek update gagal: ' + (data.message || ''));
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
/* Shortcut keyboard: Ctrl + zoom in, Ctrl - zoom out, Ctrl 0 reset.
 * v1.1.36: sama seperti Ctrl+gulir — men-zoom seluruh UI menu
 * (v1.1.37: setZoomFactor jendela utama), bukan hanya Dashboard. */
document.addEventListener('change', async (e) => {
  const modeSel = e.target.closest('[data-pool-mode]');
  if (modeSel) { const acc = accounts.find((a) => a.id === modeSel.dataset.poolMode); if (acc) await poolApplyMode(acc, modeSel.value); return; }
  const cSel = e.target.closest('[data-pool-country]');
  if (cSel) { const acc = accounts.find((a) => a.id === cSel.dataset.poolCountry); if (acc) { acc.freeCountry = cSel.value; await persist(); toast('Negara proxy ' + acc.name + ' disimpan.'); } }
});
document.addEventListener('keydown', (e) => {
  if (!e.ctrlKey && !e.metaKey) return;
  if (e.key === '+' || e.key === '=') { e.preventDefault(); setZoom(zoomLevel + ZOOM_STEP); }
  else if (e.key === '-' || e.key === '_') { e.preventDefault(); setZoom(zoomLevel - ZOOM_STEP); }
  else if (e.key === '0') { e.preventDefault(); setZoom(100); }
  /* v1.1.18: Ctrl+W menutup tab aktif (cara ketiga nutup tab Muse). */
  else if ((e.ctrlKey || e.metaKey) && (e.key === 'w' || e.key === 'W')) { e.preventDefault(); if (activeTabId) closeTab(activeTabId); }
  /* v1.1.45: Ctrl+T = tab baru di akun aktif, seperti Chrome. */
  else if ((e.ctrlKey || e.metaKey) && (e.key === 't' || e.key === 'T')) { e.preventDefault(); openBlankTab(); }
});
/* v1.1.8: tombol ← → ⟳ dihapus — tidak perlu dipasang. */
/* (Tombol ← Daftar di address bar dihapus di v1.1.2 — fungsinya sama
 * persis dengan tombol + Tab baru di tab strip, jadi membingungkan.
 * Daftar akun tetap bisa dibuka lewat + Tab baru, lalu tombol
 * "← Kembali ke Daftar Akun" di halaman New Tab.) */
/* Minimize TAB (bukan minimize jendela): sembunyikan tab aktif ke
 * Dashboard, tugasnya tetap jalan di latar belakang (kembali lewat
 * tombol "Tab (N)" di toolbar dashboard).
 * Beda dengan tombol "—" jendela di kelompok — □ × (winMinimize)
 * yang minimize JENDELA aplikasi ke taskbar. */
async function minimizeActiveTab() {
  const t = activeTab();
  if (!t) return;
  await goHomeMenu();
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
/* v1.1.96: tombol × banner sesi + jaga tinggi viewer mengikuti
 * banner/address bar/strip kapan pun berubah (wrap teks, zoom). */
const viewerNoteCloseBtn = $('#viewerNoteClose');
if (viewerNoteCloseBtn) viewerNoteCloseBtn.addEventListener('click', closeViewerNote);
if (window.ResizeObserver) {
  const viewerTopObserver = new ResizeObserver(() => { if (activeTabId) measureViewerTop(); });
  ['#viewerNote', '#addressBar', '#tabStrip'].forEach((s) => { const el = $(s); if (el) viewerTopObserver.observe(el); });
}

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
  'n8n': 'https://app.n8n.cloud',
  /* v1.1.26 (+2 di v1.1.28): 40 preset dari screenshot Providers MAAM — mengetik nama ini manual pun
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
  'minimax (china)': 'https://platform.minimax.cn/',
  'deepseek': 'https://platform.deepseek.com/',
  'alibaba': 'https://bailian.console.aliyun.com/',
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
  /* v1.1.34: Top 20 AI + Top 20 AI Agent. */
  'devin': 'https://devin.ai/', 'windsurf': 'https://windsurf.com/',
  'replit agent': 'https://replit.com/',
  'microsoft copilot': 'https://copilot.microsoft.com/',
  'inflection pi': 'https://pi.ai/', 'llama': 'https://www.llama.com/',
  'yi': 'https://platform.01.ai/',
  'ernie': 'https://qianfan.cloud.baidu.com/',
  'amazon nova': 'https://aws.amazon.com/nova/',
  'ai21 jamba': 'https://studio.ai21.com/',
  /* v1.1.34: URL layanan marketplace (Shopee layanan bawaan). */
  'tokopedia': 'https://www.tokopedia.com/',
  'lazada': 'https://www.lazada.co.id/',
  'bukalapak': 'https://www.bukalapak.com/',
  'blibli': 'https://www.blibli.com/',
  'tiktok shop': 'https://shop.tiktok.com/',
  'amazon': 'https://www.amazon.com/',
  'ebay': 'https://www.ebay.com/',
  'aliexpress': 'https://www.aliexpress.com/',
  'temu': 'https://www.temu.com/',
  'zalora': 'https://www.zalora.co.id/',
  'carousell': 'https://www.carousell.com/',
  'olx': 'https://www.olx.co.id/',
  'facebook marketplace': 'https://www.facebook.com/marketplace/',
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
  /* v1.5.20: nama layanan dikenal (mis. X) kategorinya langsung
   * ikut kelompoknya (Media Sosial), tidak perlu dipilih manual. */
  const knownGroup = serviceGroupOf(name, urlInput.value.trim());
  if (knownGroup) $('#fSvcTab').value = tabForServiceGroup(knownGroup);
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
  const knownGroup = serviceGroupOf(name, url);
  const tab = knownGroup ? tabForServiceGroup(knownGroup) : ($('#fSvcTab').value || 'akun');
  const slug = window.simpleIconSlug(name);
  let base = 'custom-' + (slug || name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, ''));
  let id = base, n = 2;
  while (SERVICES.some((s) => s.id === id)) { id = base + '-' + n; n += 1; }
  customServices.push({ id, name, url, tab, group: knownGroup || undefined, slug, logoUrl, custom: true });
  mergeServices();
  await persist();
  closeServiceModal();
  render();
  toast('Layanan "' + name + '" ditambahkan' + (knownGroup ? ' ke kelompok ' + ({ sosial: 'Media Sosial', agent: 'AI Agent', ai: 'AI', akun: 'Akun' })[knownGroup] : '') + ' — logonya mengikuti nama yang kamu isi.');
  logEvent('Layanan ditambahkan: ' + name);
});
/* ---------------- Preset Tambah Layanan (v1.1.26) ---------------- */
/* 40 provider dari screenshot Providers MAAM (renderer/presets.js = satu sumber data).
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
  /* v1.1.28: judul bagian seperti halaman Providers di foto
   * (OAuth Providers, Free Providers, dst.) — isi tetap data preset. */
  const SECTION_TITLES = { 'OAuth': 'OAuth Providers', 'Tanpa Biaya': 'Free Providers', 'API Key': 'API Key Providers', 'Kompatibel API Key': 'API Key Compatible Providers' };
  let out = '';
  for (const section of window.PRESET_SECTIONS) {
    const items = window.PRESET_PROVIDERS.filter((p) => p.section === section);
    if (!items.length) continue;
    out += '<div class="preset-group"><div class="preset-group-title">' + esc(SECTION_TITLES[section] || section) + ' <span>(' + items.length + ')</span></div><div class="preset-items">';
    for (const p of items) {
      const added = presetAlreadyAdded(p);
      const logo = window.logoForService({ name: p.name, slug: p.slug, custom: true });
      /* Status JUJUR (v1.1.28): "0 akun" kalau belum ditambahkan,
       * "✓ Sudah ada" kalau sudah — bukan status koneksi palsu. */
      const status = added ? '✓ Sudah ada' : '0 akun';
      out += '<button type="button" class="preset-item' + (added ? ' preset-added' : '') + '" data-preset-name="' + esc(p.name) + '" title="' + esc(p.name + ' — ' + p.url) + '">'
        + '<span class="logo-tile preset-logo">' + logo + '</span>'
        + '<span class="preset-text"><span class="preset-name">' + esc(p.name) + '</span>'
        + '<span class="preset-status' + (added ? ' added' : '') + '">' + status + '</span></span>'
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
    customServices.push({ id: window.presetServiceId(p.name), name: p.name, url: p.url, tab: 'ai', slug: p.slug, logo: p.logo || '', logoUrl: '', custom: true });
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
$('#addServiceBtn').addEventListener('click', openServiceModal);

/* ---------------- Modal tambah / edit / hapus ---------------- */
/* Proxy per akun (v1.1): hanya enabled/type/host/port yang disimpan.
 * TIDAK ADA password proxy di form ini — proxy ber-auth belum didukung. */
/* Koneksi akun di modal (v1.1.22): 4 mode — langsung / proxy /
 * proxy sendiri / VPN sistem. pendingFreeProxy = hasil "Cari proxy
 * " di modal ini, baru disimpan saat Simpan ditekan. */
let pendingFreeProxy = null;
function connModeFromForm() {
  const sel = document.querySelector('input[name="fConnMode"]:checked');
  return sel ? sel.value : 'direct';
}
function fillConnForm(acc) {
  const mode = connModeOf(acc);
  document.querySelectorAll('input[name="fConnMode"]').forEach((r) => { r.checked = r.value === mode; });
  pendingFreeProxy = acc && acc.freeProxy ? acc.freeProxy : null;
  /* v1.1.23: negara proxy bisa dipilih (daftar negara yang sama
   * dengan proxy sendiri). "Semua negara" = biarkan yang ketemu saja. */
  const sel = $('#fFreeCountry');
  if (sel) {
    const cur = (acc && acc.freeCountry) || '';
    sel.innerHTML = '';
    const all = document.createElement('option');
    all.value = ''; all.textContent = '— Semua negara (yang ketemu saja) —';
    sel.appendChild(all);
    countriesByMusePriority().forEach((c) => {
      const o = document.createElement('option');
      o.value = c.code; o.textContent = flagEmoji(c.code) + ' ' + c.name + ' (' + c.code + ') — ' + vpnCountryMark('bawaan', c.code) + museCountryTag(c.code); /* proxy = jalur bawaan, tanda dari uji hidup */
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
    el.textContent = 'Proxy siap: ' + pendingFreeProxy.host + ':' + pendingFreeProxy.port + ' → ' + place + (pendingFreeProxy.exitIp ? ' (IP keluar ' + pendingFreeProxy.exitIp + ')' : '');
  } else {
    el.textContent = 'Belum ada proxy — tekan "Cari proxy".';
  }
}
async function findFreeProxyForModal() {
  if (!modalCtx || !modalCtx.account) { toast('Buka dulu Edit akun untuk akun ini.'); return; }
  if (!proxyAllowedForService(modalCtx.service)) return; /* v1.5.41: non-AI tanpa proxy */
  const btn = $('#fFreeFindBtn');
  if (btn) btn.disabled = true;
  const countrySel = $('#fFreeCountry');
  const country = countrySel ? countrySel.value : '';
  const countryName = country ? ((window.COUNTRIES || []).find((c) => c.code === country) || {}).name || country : 'semua negara';
  toast('Mencari proxy ' + (country ? 'di ' + countryName : '') + ' yang masih hidup…');
  try {
    const inUseModal = exitIpsInUse(modalCtx.account.id); const found = await window.istana.findFreeProxy({ serviceId: modalCtx.account.serviceId, accountId: modalCtx.account.id, country, exclude: inUseModal.hosts, excludeIps: inUseModal.ips });
    if (country && found.country !== country) throw new Error('tidak ada kandidat ' + countryName + ' yang hidup (yang hidup ' + (found.countryName || found.country) + ', tidak dipakai diam-diam)');
    pendingFreeProxy = found;
    document.querySelectorAll('input[name="fConnMode"]').forEach((r) => { r.checked = r.value === 'free'; });
    updateFreeStatus();
    toast('Proxy ketemu: ' + (found.countryName || 'negara tidak diketahui') + ' — tekan Simpan untuk memakai.');
  } catch (err) {
    toast('Proxy gagal: ' + cleanNetError(err));
    if (typeof notifyEvent === 'function') notifyEvent('proxy', 'Proxy gagal', 'Tidak ada proxy yang merespons untuk ' + modalCtx.account.name + ': ' + (err && err.message ? err.message : 'tidak ada yang merespons'), 'proxy-pools');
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
  const list = countriesByMusePriority().filter((c) => !q || c.name.toLowerCase().includes(q) || c.code.toLowerCase().includes(q));
  const ph = document.createElement('option');
  ph.value = ''; ph.textContent = '— Tanpa negara (proxy umum) —';
  sel.appendChild(ph);
  list.forEach((c) => {
    const o = document.createElement('option');
    o.value = c.code; o.textContent = flagEmoji(c.code) + ' ' + c.name + ' (' + c.code + ') — ◐ Label pilihan sendiri' + museCountryTag(c.code); /* proxy sendiri: negara hanya label user, tidak dicek AkunHub */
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
  ph.value = ''; ph.dataset.country = countryCode || ''; ph.textContent = '— Pilih wilayah —';
  sel.appendChild(ph);
  regions.forEach((r) => {
    const o = document.createElement('option');
    o.value = r; o.dataset.country = countryCode || ''; o.textContent = '🏙️ ' + r + ' — ◐ Label pilihan sendiri';
    sel.appendChild(o);
  });
  const custom = document.createElement('option');
  custom.value = '__custom__'; custom.dataset.country = countryCode || ''; custom.textContent = 'Wilayah lain / isi sendiri…';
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
    /* v1.5.41: kotak Koneksi/proxy hanya untuk AI + AI agent;
     * medsos/marketplace/email/lainnya langsung, tanpa pilihan
     * proxy/VPN di Edit/Tambah Akun. */
    const proxyBox = document.querySelector('.proxy-box');
    if (proxyBox) proxyBox.style.display = proxyAllowedForService(ctx.service) ? '' : 'none';
    ok.textContent = 'Simpan'; ok.className = 'btn-ok';
    if (ctx.mode === 'add') {
      title.textContent = 'Tambah Akun ' + ctx.service.name;
      desc.textContent = 'Maksimal ' + MAX + ' akun per layanan.';
      $('#fName').value = nextName(ctx.service);
      $('#fEmail').value = ''; $('#fWorkLabel').value = ''; $('#fUrl').value = ''; $('#fNote').value = '';
      fillProxyForm(null);
      fillConnForm(null);
    } else {
      title.textContent = 'Edit Akun';
      desc.textContent = ctx.service.name;
      $('#fName').value = ctx.account.name;
      $('#fEmail').value = ctx.account.email || '';
      $('#fWorkLabel').value = ctx.account.workLabel || '';
      $('#fUrl').value = ctx.account.url || '';
      $('#fNote').value = ctx.account.note || '';
      fillProxyForm(ctx.account.proxy);
      fillConnForm(ctx.account);
      modalCtx.initialConnMode = connModeOf(ctx.account); /* v1.5.49: bedakan ganti mode vs edit nama saja */
      if (typeof syncEditStatus === 'function') syncEditStatus(ctx.account);
    }
  }
  $('#modalScrim').classList.add('show');
  if (ctx.mode !== 'delete') setTimeout(() => { $('#fName').focus(); $('#fName').select(); }, 60);
}
function closeModal() { $('#modalScrim').classList.remove('show'); modalCtx = null; }
$('#modalCancel').addEventListener('click', closeModal);
$('#workChips').addEventListener('click', (e) => {
  const b = e.target.closest('[data-work]');
  if (!b) return;
  $('#fWorkLabel').value = b.dataset.work;
  $('#fWorkLabel').focus();
});
$('#fFreeFindBtn').addEventListener('click', findFreeProxyForModal);
$('#fVpnProtonBtn').addEventListener('click', () => openVpnSiteInApp(modalCtx && modalCtx.account ? modalCtx.account : null, 'https://protonvpn.com/free-vpn', 'Proton VPN'));
$('#fVpnWindBtn').addEventListener('click', () => openVpnSiteInApp(modalCtx && modalCtx.account ? modalCtx.account : null, 'https://windscribe.com/', 'Windscribe'));
$('#modalScrim').addEventListener('click', (e) => { if (e.target === e.currentTarget) closeModal(); });
$('#modalOk').addEventListener('click', async () => {
  if (!modalCtx) return;
  const svc = modalCtx.service;
  if (modalCtx.mode === 'delete') {
    const deletedId = modalCtx.account.id;
    accounts = accounts.filter((a) => a.id !== deletedId);
    await persist();
    logEvent('Akun dihapus: ' + modalCtx.account.name + ' (' + svc.name + ')');
    // Kalau akun yang dihapus sedang terbuka di tab, tutup tab itu.
    const openTab = tabs.find((t) => !t.isNewTab && t.accountId === deletedId);
    if (openTab) await closeTab(openTab.tabId);
    toast('Akun dihapus dari ' + svc.name);
  } else if (modalCtx.mode === 'add') {
    if (isEmptySlotAccount({ name: $('#fName').value, email: $('#fEmail').value })) { toast('Kartu KOSONG tidak dibuat — isi label email akunnya dulu.'); return; }
    const list = accounts.filter((a) => a.serviceId === svc.id);
    if (list.length >= MAX) { toast(svc.name + ' sudah penuh (' + MAX + ' akun)'); closeModal(); return; }
    const urlVal = $('#fUrl').value.trim();
    if (urlVal && !/^https:\/\//i.test(urlVal)) { toast('URL harus diawali https://'); return; }
    const proxyAllowedSvc = proxyAllowedForService(svc);
    const proxy = proxyAllowedSvc ? proxyFromForm() : { enabled: false, type: 'http', host: '', port: '', country: '', countryName: '', region: '' };
    if (!proxy) return;
    const connMode = proxyAllowedSvc ? connModeFromForm() : 'direct';
    accounts.push({
      id: nextId(svc.id), serviceId: svc.id,
      name: $('#fName').value.trim() || nextName(svc),
      email: $('#fEmail').value.trim(), emailManual: !!$('#fEmail').value.trim(), note: $('#fNote').value.trim(),
      workLabel: $('#fWorkLabel').value.trim(),
      url: urlVal, fav: false, lastOpened: '', createdAt: new Date().toISOString(),
      proxy, connMode, freeProxy: connMode === 'free' ? pendingFreeProxy : null,
      freeCountry: ($('#fFreeCountry') ? $('#fFreeCountry').value : '') || '',
      /* v1.5.49: akun baru mode direct bawaan form = belum pernah memilih (connDesired kosong), BUKAN OFF manual — auto-ON saat pertama dibuka. */
      connDesired: connMode !== 'direct' ? { on: true, mode: connMode, provider: 'bawaan', country: ($('#fFreeCountry') ? $('#fFreeCountry').value : '') || '', region: '', manual: false, at: Date.now() } : null,
    });
    await persist();
    logEvent('Akun ditambahkan ke ' + svc.name);
    toast('Akun ditambahkan ke ' + svc.name);
  } else {
    const urlVal = $('#fUrl').value.trim();
    if (urlVal && !/^https:\/\//i.test(urlVal)) { toast('URL harus diawali https://'); return; }
    // EDIT NAMA (v1.1): hanya nama/email/label kerja/url/catatan yang
    // diubah. Label akun (nama) teks BEBAS — bukan harus email.
    // id akun TIDAK PERNAH diubah di sini — id menentukan partition
    // (persist:<serviceId>-<accountId>), jadi mengubah id akan
    // menghilangkan / menukar sesi login akun itu. Jangan sentuh .id.
    const oldName = modalCtx.account.name;
    const newName = $('#fName').value.trim() || oldName;
    if (isEmptySlotAccount({ name: newName, email: $('#fEmail').value })) { toast('Kartu KOSONG tidak disimpan — isi label email akunnya dulu.'); return; }
    const proxyAllowedSvc = proxyAllowedForService(svc);
    const proxy = proxyAllowedSvc ? proxyFromForm()
      : { ...(modalCtx.account.proxy || { type: 'http', host: '', port: '', country: '', countryName: '', region: '' }), enabled: false };
    if (!proxy) return;
    modalCtx.account.name = newName;
    modalCtx.account.email = $('#fEmail').value.trim();
    modalCtx.account.emailManual = true;
    modalCtx.account.workLabel = $('#fWorkLabel').value.trim();
    modalCtx.account.url = urlVal;
    modalCtx.account.note = $('#fNote').value.trim();
    modalCtx.account.proxy = proxy;
    modalCtx.account.connMode = proxyAllowedSvc ? connModeFromForm() : 'direct';
    if (!proxyAllowedSvc) { modalCtx.account.freeProxy = null; delete modalCtx.account.tunnelProxy; delete modalCtx.account.vpnVerify; }
    if (modalCtx.account.connMode === 'free') modalCtx.account.freeProxy = pendingFreeProxy;
    modalCtx.account.freeCountry = ($('#fFreeCountry') ? $('#fFreeCountry').value : '') || '';
    /* v1.5.49: edit nama/email tanpa mengubah mode koneksi TIDAK
     * boleh menulis OFF eksplisit (akar OFF warisan). Hanya ganti
     * mode yang dicatat: ke direct = OFF manual user, ke mode lain
     * = pilihan ON. Mode sama + pilihan ON: negara ikut diperbarui. */
    if (modalCtx.account.connMode !== (modalCtx.initialConnMode || 'direct')) {
      setConnDesired(modalCtx.account, modalCtx.account.connMode !== 'direct', modalCtx.account.connMode, 'bawaan', modalCtx.account.freeCountry || '', '', { manual: true }); /* v1.5.58: ganti mode di Edit = pilihan user */
    } else if (modalCtx.account.connDesired && modalCtx.account.connDesired.on) {
      modalCtx.account.connDesired.country = modalCtx.account.freeCountry || modalCtx.account.connDesired.country || '';
    }
    await persist();
    logEvent('Akun diubah: ' + newName + ' (' + svc.name + ')');
    // Nama baru langsung menjalar ke tab viewer yang sedang terbuka
    // (tanpa membuat tab baru) dan ke daftar New Tab.
    const openTabs = tabs.filter((t) => !t.isNewTab && t.accountId === modalCtx.account.id);
    const openTab = openTabs[0] || null;
    if (openTab) {
      /* v1.1.43: judul tab membaca nama akun langsung dari daftar
       * akun, jadi renderTabStrip saja cukup; t.name ikut diperbarui
       * untuk semua tab akun ini, t.title (judul halaman asli untuk
       * tooltip) TIDAK ditimpa nama. */
      openTabs.forEach((t) => { t.name = newName; });
      renderTabStrip();
      // Koneksi baru langsung dipakai: terapkan ke partition tab itu
      // saja, lalu tab dimuat ulang oleh main process.
      await window.istana.setProxy({ tabId: openTab.tabId, proxy: effectiveProxyOf(modalCtx.account) });
    }
    toast('Akun diperbarui');
  }
  closeModal(); render();
});

/* ---------------- Menu konteks ---------------- */
let menuCtx = null;
const menuEl = $('#menu');
function setMenuLabel(act, text, on) { const b = menuEl.querySelector('[data-act="' + act + '"]'); if (!b) return; const l = b.querySelector('.ml'); if (l) l.textContent = text; const pill = b.querySelector('.mpill'); if (pill && on !== undefined) { pill.textContent = on ? 'ON' : 'OFF'; pill.classList.toggle('on', !!on); pill.classList.toggle('off', !on); } }
function vpnMenuLabel(acc, arrow) { const place = vpnPlaceOf(acc); return 'VPN · ' + VPN_PROVIDERS[vpnProviderOf(acc)].label + (place ? ' · ' + place.split(' — ')[0] : '') + ' ' + arrow; }
function hideMenu() { menuEl.classList.remove('show'); menuCtx = null; }
function showMenu(x, y, acc) {
  menuCtx = acc;
  /* v1.5.41: menu ••• akun non-AI tanpa baris proxy/VPN sama
   * sekali (termasuk pemisahnya); AI/AI agent persis seperti
   * sebelumnya. */
  const proxyAllowedMenu = proxyAllowedForAccount(acc);
  ['proxy', 'freeproxy', 'vpn', 'vpnplace'].forEach((act) => {
    const b = menuEl.querySelector('[data-act="' + act + '"]');
    if (b) b.style.display = proxyAllowedMenu ? '' : 'none';
  });
  const menuProxySep = $('#menuProxySep');
  if (menuProxySep) menuProxySep.style.display = proxyAllowedMenu ? '' : 'none';
  setMenuLabel('fav', acc.fav ? 'Hapus dari favorit' : 'Tandai favorit');
  if (typeof syncMenuStatus === 'function') syncMenuStatus(acc);
  setMenuLabel('proxy', (acc.proxy && acc.proxy.enabled) ? 'Matikan proxy' : 'Nyalakan proxy');
  setMenuLabel('freeproxy', 'Proxy', connModeOf(acc) === 'free' && vpnStateOf(acc).kind === 'on');
  setMenuLabel('vpn', 'VPN Sistem', connModeOf(acc) === 'vpn' && vpnStateOf(acc).kind === 'on');
  /* v1.3.0: baris negara & wilayah VPN menampilkan pilihan tersimpan
   * akun ini; pemilihnya tertutup sampai barisnya diklik. */
  const place = vpnPlaceOf(acc);
  setMenuLabel('vpnplace', vpnMenuLabel(acc, '▸'));
  const placeBox = $('#menuVpnPlace');
  if (placeBox) placeBox.hidden = true;
  fillMenuVpnPlace(acc);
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
/* v1.3.0 pemilih negara & wilayah VPN di menu konteks: ganti pilihan
 * langsung tersimpan per akun (acc.vpnCountry/vpnRegion, negara juga
 * disinkronkan ke freeCountry supaya Edit Akun/Proxy Pools sama).
 * Tombol Pakai = cari proxy yang hidup dan negara/wilayahnya
 * terverifikasi dari IP keluar; gagal = jujur, mode tidak berubah. */
function fillMenuVpnRegions(countryCode, keepValue) {
  const sel = $('#menuVpnRegion');
  if (!sel) return;
  const provider = ($('#menuVpnProvider') && $('#menuVpnProvider').value) || 'bawaan';
  const c = (window.COUNTRIES || []).find((x) => x.code === countryCode);
  sel.innerHTML = '';
  const any = document.createElement('option');
  any.value = ''; any.dataset.country = countryCode || ''; any.textContent = '🏙️ Kota mana saja — ' + (provider === 'bawaan' ? availMark(availOf(provider, countryCode, '')) : vpnCountryMark(provider, countryCode));
  sel.appendChild(any);
  ((c && c.regions) || []).forEach((r) => {
    const o = document.createElement('option');
    o.value = r; o.dataset.country = countryCode || ''; o.textContent = '🏙️ ' + r + ' — ' + vpnCityMark(provider, countryCode, r);
    sel.appendChild(o);
  });
  if (keepValue && ![...sel.options].some((o) => o.value === keepValue)) {
    const o = document.createElement('option');
    o.value = keepValue; o.dataset.country = countryCode || ''; o.textContent = '🏙️ ' + keepValue + ' — ' + vpnCityMark(provider, countryCode, keepValue);
    sel.appendChild(o);
  }
  sel.value = keepValue || '';
  refreshVpnPicker(sel);
}
function fillMenuVpnPlace(acc) {
  const sel = $('#menuVpnCountry');
  if (!sel) return;
  const provider = vpnProviderOf(acc);
  const entry = vpnPlaceEntry(acc, provider);
  $('#menuVpnProvider').value = provider;
  $('#menuVpnNote').innerHTML = VPN_PROVIDERS[provider].note + (provider === 'bawaan' ? '' : ' Tanda ● Tersedia/💲 Berbayar/✕ Tidak tersedia adalah tanda <b>negara</b>, bukan kota: kota/wilayah pilihanmu hanya label keinginan (bertanda ◐), kota akhir dipilih di aplikasi resmi provider.');
  $('#menuVpnApply').textContent = VPN_PROVIDERS[provider].apply;
  document.querySelectorAll('[data-vpn-install]').forEach((b) => b.classList.toggle('active', b.dataset.vpnInstall === provider));
  sel.innerHTML = '';
  const any = document.createElement('option');
  any.value = ''; any.textContent = '🌐 Semua negara (yang ketemu saja) — ' + availMark(availOf(provider, '', ''));
  sel.appendChild(any);
  countriesByMusePriority().forEach((c) => {
    const o = document.createElement('option');
    o.value = c.code; o.textContent = flagEmoji(c.code) + ' ' + c.name + ' (' + c.code + ') — ' + vpnCountryMark(provider, c.code) + museCountryTag(c.code);
    sel.appendChild(o);
  });
  sel.value = entry.country || 'US';
  fillMenuVpnRegions(sel.value, entry.region || '');
  refreshVpnPickers();
}
async function saveMenuVpnPlace() {
  if (!menuCtx || !proxyAllowedForAccount(menuCtx)) return;
  const acc = menuCtx;
  acc.vpnProvider = $('#menuVpnProvider').value || 'bawaan';
  const entry = vpnPlaceEntry(acc, acc.vpnProvider);
  entry.country = $('#menuVpnCountry').value || '';
  entry.region = entry.country ? ($('#menuVpnRegion').value || '') : '';
  if (acc.vpnProvider === 'bawaan') {
    acc.vpnCountry = entry.country;
    acc.vpnRegion = entry.region;
    acc.freeCountry = entry.country;
  }
  await persist();
  const place = vpnPlaceOf(acc);
  setMenuLabel('vpnplace', vpnMenuLabel(acc, '▾'));
  render();
}
$('#menuVpnProvider').addEventListener('change', async () => {
  if (!menuCtx) return;
  menuCtx.vpnProvider = $('#menuVpnProvider').value || 'bawaan';
  await persist();
  fillMenuVpnPlace(menuCtx);
  const place = vpnPlaceOf(menuCtx);
  setMenuLabel('vpnplace', vpnMenuLabel(menuCtx, '▾'));
  render();
});
$('#menuVpnCountry').addEventListener('change', async () => {
  fillMenuVpnRegions($('#menuVpnCountry').value, '');
  refreshAvailSweep($('#menuVpnCountry').value || '');
  await saveMenuVpnPlace();
});
$('#menuVpnRegion').addEventListener('change', saveMenuVpnPlace);
$('#menuVpnApply').addEventListener('click', async () => {
  if (!menuCtx || !proxyAllowedForAccount(menuCtx)) return;
  const acc = menuCtx;
  await saveMenuVpnPlace();
  hideMenu();
  /* Jalur aktivasi yang sama dengan panel pill: diverifikasi IP
   * keluarnya, pihak ketiga belum terhubung dicoba Bawaan. */
  vpnPanelAccId = acc.id;
  fillVpnPanel(false);
  scheduleAvailSweep(reconnectPlaceOf(acc).country); /* latar belakang sesudah panel tampil, klik tidak menunggu */
  await activateAccountVpnFromPanel(acc);
});
/* v1.3.0 opsi install VPN: user tanya Urban VPN bisa
 * dipasang atau tidak — bisa, dari situs resminya. Tombol ini
 * hanya membuka halaman download resmi (allowlist domain di
 * main); AkunHub tidak mengunduh/memasang diam-diam, user yang
 * install aplikasinya lalu memilih negara yang sama di sana. */
document.querySelectorAll('[data-vpn-install]').forEach((b) => b.addEventListener('click', async () => {
  const prov = VPN_PROVIDERS[b.dataset.vpnInstall];
  if (!prov || !prov.installUrl) return;
  try {
    await openVpnSiteInApp((typeof menuCtx !== 'undefined' && menuCtx) || (typeof modalCtx !== 'undefined' && modalCtx && modalCtx.account) || null, prov.installUrl, prov.label);
    toast('Halaman resmi ' + prov.label + ' dibuka di tab dalam AkunHub — bukan ekstensi Chrome. Unduh aplikasi Windows-nya, pasang, ikuti langkah provider itu, Connect, lalu nyalakan VPN di sini.');
  } catch (err) {
    toast('Gagal membuka situs resmi ' + prov.label + ': ' + (err && err.message ? err.message : 'tidak diketahui'));
  }
}));
menuEl.addEventListener('click', async (e) => {
  if (e.target.closest('#menuVpnPlace')) return; /* pemilih negara/wilayah punya handler sendiri */
  const b = e.target.closest('button');
  if (!b || !menuCtx) return;
  const acc = menuCtx; const svc = svcById(acc.serviceId); const act = b.dataset.act;
  if (!proxyAllowedForAccount(acc) && ['proxy', 'freeproxy', 'vpn', 'vpnplace'].includes(act)) return;
  if (act === 'vpnplace') {
    const box = $('#menuVpnPlace');
    box.hidden = !box.hidden;
    setMenuLabel('vpnplace', vpnMenuLabel(acc, box.hidden ? '▸' : '▾'));
    const menuH2 = menuEl.offsetHeight || 260;
    const menuW2 = menuEl.offsetWidth || 240;
    menuEl.style.left = Math.max(8, Math.min(parseFloat(menuEl.style.left) || 8, window.innerWidth - menuW2 - 8)) + 'px';
    menuEl.style.top = Math.max(8, Math.min(parseFloat(menuEl.style.top) || 8, window.innerHeight - menuH2 - 8)) + 'px';
    return;
  }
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
  else if (act === 'sleep') {
    /* v1.1.32: Tab Tidur manual — tab akun ini tidur kalau sedang
     * terbuka di latar (view di-destroy, login tetap di partition).
     * Tab aktif tidak bisa ditidurkan. */
    const openTab = tabs.find((t) => !t.isNewTab && t.accountId === acc.id);
    if (!openTab) { toast('Akun ini sedang tidak dibuka di tab mana pun.'); return; }
    if (openTab.tabId === activeTabId) { toast('Tab yang sedang aktif tidak bisa ditidurkan — pindah ke tab lain dulu.'); return; }
    const r = await window.istana.sleepTab(openTab.tabId).catch((e) => ({ ok: false, error: String((e && e.message) || e) }));
    if (r && r.ok && r.slept) toast('Tab "' + acc.name + '" ditidurkan — klik tabnya untuk membangunkan, login tetap.');
    else if (r && r.already) toast('Tab "' + acc.name + '" sudah tidur.');
    else toast('Gagal menidurkan tab: ' + String((r && r.error) || 'tidak diketahui'));
  }
  else if (act === 'edit') openModal({ mode: 'edit', service: svc, account: acc });
  else if (act === 'savelogin') {
    if (typeof openSyncLoginPanel === 'function') openSyncLoginPanel(acc, null);
    else if (typeof window.ensureFeature === 'function') window.ensureFeature('sync').then(() => openSyncLoginPanel(acc, null)).catch(() => {});
  }
  else if (act === 'fav') { acc.fav = !acc.fav; await persist(); render(); }
  else if (act === 'freeproxy') {
    /* v1.1.22: Proxy ON/OFF sekali klik. ON = cari proxy
     * publik yang masih hidup, uji, lalu pakai untuk akun ini saja.
     * OFF = kembali langsung (tanpa proxy). */
    if (connModeOf(acc) === 'free') {
      acc.connMode = 'direct'; acc.freeProxy = null; delete acc.vpnVerify; delete acc.vpnFallbackFrom;
      setConnDesired(acc, false, 'direct', 'bawaan', '', '', { manual: true });
      await persist(); render(); renderTabStrip();
      const openTab = tabs.find((t) => !t.isNewTab && t.accountId === acc.id);
      if (openTab) await window.istana.setProxy({ tabId: openTab.tabId, proxy: null });
      toast('Proxy dimatikan untuk akun ini (tetap OFF sesudah aplikasi dibuka lagi).');
    } else {
      toast('Mencari proxy yang masih hidup…');
      const wantedFree0 = vpnPlaceEntry(acc, 'bawaan').country || acc.freeCountry || '';
      setConnDesired(acc, true, 'free', 'bawaan', wantedFree0, vpnPlaceEntry(acc, 'bawaan').region || '', { manual: true });
      try {
        const wantedFree = wantedFree0;
        const inUseMenu = exitIpsInUse(acc.id); const found = await window.istana.findFreeProxy({ serviceId: acc.serviceId, accountId: acc.id, country: wantedFree, region: vpnPlaceEntry(acc, 'bawaan').region || '', exclude: inUseMenu.hosts, excludeIps: inUseMenu.ips });
        if (wantedFree && found.country !== wantedFree) throw new Error('tidak ada kandidat ' + countryNameOf(wantedFree) + ' yang hidup (yang hidup ' + (found.countryName || found.country) + ', tidak dipakai diam-diam)');
        acc.connMode = 'free'; acc.freeProxy = found; delete acc.vpnFallbackFrom;
        if (!wantedFree && found.country) { vpnPlaceEntry(acc, 'bawaan').country = found.country; acc.freeCountry = found.country; }
        await persist(); render(); renderTabStrip();
        const openTab = tabs.find((t) => !t.isNewTab && t.accountId === acc.id);
        if (openTab) await window.istana.setProxy({ tabId: openTab.tabId, proxy: effectiveProxyOf(acc) });
        const stFree = await verifyAccountVpn(acc);
        toast(stFree.kind === 'on' ? 'Proxy benar-benar aktif → ' + countryNameOf(stFree.exitCountry) + ' (IP keluar terverifikasi).' : 'OFF — ' + vpnFailReason(acc) + '.');
      } catch (err) {
        acc.connMode = 'free'; acc.freeProxy = null;
        acc.vpnVerify = { status: 'failed', at: Date.now(), wanted: wantedFree0, reason: cleanNetError(err) };
        await persist(); render(); renderTabStrip();
        toast('Proxy gagal: ' + cleanNetError(err) + ' (pilihan ON tersimpan, dicoba lagi otomatis)');
        if (typeof notifyEvent === 'function') notifyEvent('proxy', 'Proxy gagal', 'Tidak ada proxy yang merespons untuk ' + acc.name + ': ' + cleanNetError(err), 'proxy-pools');
      }
    }
  }
  else if (act === 'vpn') {
    if (connModeOf(acc) === 'vpn') {
      acc.connMode = 'direct'; delete acc.vpnVerify; delete acc.vpnFallbackFrom;
      setConnDesired(acc, false, 'direct', vpnProviderOf(acc), '', '', { manual: true });
      await persist(); render(); renderTabStrip();
      const openTab = tabs.find((t) => !t.isNewTab && t.accountId === acc.id);
      if (openTab) await window.istana.setProxy({ tabId: openTab.tabId, proxy: null });
      toast('VPN Sistem dimatikan untuk akun ini (kembali langsung).');
    } else {
      acc.connMode = 'vpn'; acc.freeProxy = null; delete acc.vpnFallbackFrom;
      setConnDesired(acc, true, 'vpn', vpnProviderOf(acc), savedPlaceOf(acc).country || '', savedPlaceOf(acc).region || '', { manual: true });
      await persist(); render(); renderTabStrip();
      const openTab = tabs.find((t) => !t.isNewTab && t.accountId === acc.id);
      if (openTab) await window.istana.setProxy({ tabId: openTab.tabId, proxy: null });
      toast('Mengecek IP keluar ' + acc.name + ' — ON hijau hanya kalau terbukti negara pilihan…');
      const stVpn = await verifyAccountVpn(acc, { fallback: true });
      if (stVpn.kind !== 'on') toast('OFF — ' + vpnFailReason(acc) + '. Hubungkan aplikasi VPN-nya ke negara pilihan; AkunHub mengecek ulang otomatis.');
    }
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
    if (p.enabled) { acc.connMode = 'custom'; setConnDesired(acc, true, 'custom', 'bawaan', p.country || '', ''); }
    else { if (connModeOf(acc) === 'custom') acc.connMode = 'direct'; setConnDesired(acc, false, 'direct', 'bawaan', '', '', { manual: true }); delete acc.vpnVerify; }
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
  else if (act === 'repair') {
    /* v1.3.5: bersihkan cache + service worker partition akun ini
     * saja (login tetap, akun lain tidak disentuh), lalu reload. */
    const openTab = tabs.find((t) => !t.isNewTab && t.accountId === acc.id);
    toast('Memperbaiki halaman ' + acc.name + ' — membersihkan cache akun ini saja, login tetap…');
    const r = await window.istana.repairPage({ tabId: openTab ? openTab.tabId : null, serviceId: acc.serviceId, accountId: acc.id })
      .catch((e) => ({ ok: false, error: String((e && e.message) || e) }));
    if (r && r.ok) toast('Cache ' + acc.name + ' dibersihkan, login tetap' + (r.reloaded ? ', halaman dimuat ulang.' : '. Buka akunnya untuk melihat hasilnya.'));
    else toast('Gagal memperbaiki halaman: ' + String((r && r.error) || 'tidak diketahui'));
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
  if (e.target.closest('[data-vpn-pill-toggle],[data-vpn-pill],[data-vpn-pill-kind],[data-vpn-pill-country]')) return; /* v1.5.14: pill akun ditangani delegasi document (langsung nyala/mati atau panel bendera), kliknya tidak boleh membuka kartu/menu lain */
  if (e.target.closest('[data-cmd-open]')) return; /* v1.1.58: tombol Perintah ditangani command.js */
  const ag = e.target.closest('[data-agent-hub]');
  if (ag) { e.stopPropagation(); showAgentHub(ag.dataset.agentHub); return; }
  const add = e.target.closest('[data-add]');
  if (add) { openModal({ mode: 'add', service: svcById(add.dataset.add) }); return; }
  const tog = e.target.closest('[data-toggle]');
  if (tog) { const id = tog.dataset.toggle; state.closed[id] = !state.closed[id]; render(); return; }
  const favTog = e.target.closest('[data-fav-toggle]');
  if (favTog) { const id = favTog.dataset.favToggle; favAreaSetCollapsed(id, !favAreaCollapsed(id)); render(); return; }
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
  /* v1.5.56: Email Terpadu baru hidup saat tab Akun dibuka. */
  if (state.tab === 'akun' && typeof window.ensureFeature === 'function' && !window.lazyFeatureLoaded('email')) {
    window.ensureFeature('email').then(() => { if (state.tab === 'akun') render(); }).catch(() => {});
  }
});
$('#search').addEventListener('input', function onSearch() { state.query = this.value; render(); });
$('#refresh').addEventListener('click', () => { dashboardDomCache.clear(); dashboardDomKey = ''; render(); toast('Daftar dimuat ulang'); });

/* Drawer */
const drawer = $('#drawer'), scrim = $('#scrim');
function openDrawer() { drawer.classList.add('show'); scrim.classList.add('show'); }
function closeDrawerFn() { drawer.classList.remove('show'); scrim.classList.remove('show'); }
$('#hamburger').addEventListener('click', openDrawer);
$('#closeDrawer').addEventListener('click', closeDrawerFn);
scrim.addEventListener('click', closeDrawerFn);
$('#checkUpdate').addEventListener('click', async () => {
  const info = await window.istana.appInfo();
  toast('AkunHub (Windows). Tidak ada server update — periksa manual bila ada rilis baru.');
});

document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') { hideMenu(); closeModal(); closeDrawerFn(); }
});

/* ============ LAYAR PROVIDERS + MENU UTAMA (v1.1.28) ============ */
/* Satu sidebar kiri untuk seluruh menu utama (gaya foto Endpoint
 * Proxy v0.3.40). Sidebar + halaman-halaman ini HANYA hidup di
 * tampilan menu utama (#homeView). Saat akun dibuka, showViewer()
 * menyembunyikan #homeView dan menampilkan viewer Chrome v1.1.27
 * TANPA sidebar — perilaku viewer/tab/address-bar/zoom tidak
 * diubah satu baris pun. Semua fungsi di sini BENAR-BENAR jalan:
 * tidak ada tombol pajangan, tidak ada status/angka palsu. */
let homePage = 'dashboard';
let providersLang = 'en'; /* label layar ini mengikuti foto (English); bisa diganti ke Bahasa Indonesia */
let disabledServices = []; /* id layanan yang dimatikan dari Providers — disembunyikan dari dashboard */
let combos = []; /* {id, name, serviceIds[]} */
let compatConfigs = []; /* {id, name, baseUrl, apiKey, kind, status, lastTested} */
/* State yang dimuat loadAccounts()/persist() dideklarasikan DI SINI
 * (bukan di group.js/media.js yang dimuat sesudahnya) — init async
 * bisa lanjut sebelum script berikutnya dieksekusi, dan assignment
 * ke variabel let yang belum dideklarasikan melempar ReferenceError
 * yang membuat akun jatuh ke seed. */
let groupSessions = []; /* sesi Group Room (v1.1.39) */
let studioProjects = []; /* proyek Studio (v1.1.41) */
let renderJobs = []; /* pekerjaan Render Tracker (v1.1.41) */
let mediaVault = []; /* catatan Media Vault (v1.1.41) */
let mediaGroupOpen = true; /* grup sidebar VIDEO & MEDIA terbuka */
let promptLibrary = []; /* Prompt Library (v1.1.43) */
let catatanList = []; /* Catatan (v1.1.43) */
let tugasList = []; /* Tugas (v1.1.43) */
let workGroupOpen = true; /* grup sidebar AI & KERJA terbuka */
let researchReports = []; /* laporan Riset Web (v1.1.44) */
let activityHistory = []; /* bantuan render/terjemahan/riset utk Riwayat (v1.1.44) */
let notifications = []; /* notifikasi kejadian nyata (v1.1.47) */
let automations = []; /* daftar otomasi n8n (v1.1.58) — diisi command.js */
let commandHistory = []; /* hasil Menu Perintah universal (v1.1.58) */
let controllerRuns = []; /* riwayat Pengendali Pusat (v1.1.61) */
let emailState = { messages: [], accountStatus: {}, seen: [], autoCheck: true, lastCheckAt: '' }; /* Email Terpadu (v1.1.66) */
let provTestResults = {}; /* nama provider -> {ok, status, ms, error} */
let provTestingSection = null;
let APP_LOG = []; /* log sesi ini saja (in-memory) */
let comboEditingId = null;
let compatKind = 'anthropic';
let compatEditingId = null;

/* --- Kamus bahasa layar Providers (English = seperti foto) --- */
const I18N = {
  en: {
    'nav.main': 'MAIN MENU', 'nav.servicesGroup': 'SERVICES',
    'nav.dashboard': 'Dashboard', 'nav.search': 'Global Search', 'nav.favorites': 'Favorites', 'nav.notifications': 'Notifications', 'nav.email': 'Unified Email', 'nav.endpoint': 'Endpoint', 'nav.providers': 'Providers',
    'nav.agents': 'AI Agent', 'nav.pengendali': 'Central Controller',
    'nav.proxyPools': 'Proxy Pools', 'nav.combos': 'Combos', 'nav.usage': 'Usage',
    'nav.quota': 'Quota Tracker', 'nav.group': 'Group Room', 'nav.render': 'Render Video', 'nav.studio': 'Studio', 'nav.vault': 'Media Vault', 'nav.tracker': 'Render Tracker', 'nav.mitm': 'MITM', 'nav.cli': 'CLI Tools',
    'nav.tanpaBiaya': 'Free', 'nav.berbayar': 'Paid',
    'nav.prompts': 'Prompt Library', 'nav.catatan': 'Notes', 'nav.tugas': 'Tasks', 'nav.riwayat': 'Conversation History', 'nav.ringkasan': 'Daily Summary', 'nav.terjemahan': 'Translation', 'nav.riset': 'Web Research',
    'nav.log': 'Console Log', 'nav.sinkronisasi': 'Synchronization', 'nav.settings': 'Settings', 'nav.shutdown': 'Shutdown',
    'nav.debug': 'DEBUG', 'nav.system': 'SYSTEM',
    'side.running': 'AkunHub — running',
    'side.services': 'services', 'side.accounts': 'accounts',
    'page.endpoint.title': 'Endpoint', 'page.endpoint.sub': 'Official API base URLs for each provider — and a real reachability test.',
    'page.providers.title': 'Providers', 'page.providers.sub': 'Manage your AI provider connections',
    'page.tanpaBiaya.title': 'Free', 'page.tanpaBiaya.sub': 'Everything free in AkunHub — free providers, free $0 OpenRouter models, and tools you use with your own account. No fake quotas or credits.',
    'page.berbayar.title': 'Paid', 'page.berbayar.sub': 'Paid API providers — connect with your own API key. Usage is billed per token by the provider, not a subscription quota.',
    'tanpaBiaya.note': 'Everything here is free to use — AkunHub charges nothing. Limits follow the provider: if AkunHub cannot read a remaining free quota or credit, it says so honestly — check it on the provider site.',
    'tanpaBiaya.secProviders': 'Free Providers',
    'tanpaBiaya.secOpenRouter': 'OpenRouter — free $0 models',
    'tanpaBiaya.secTools': 'OAuth / CLI tools — with your own account',
    'tanpaBiaya.toolsNote': 'These tools run with your own account — whether they are free or paid follows your plan at the provider (e.g. Gemini CLI has a free tier; Claude Code needs a Pro/Max plan or API billing). AkunHub itself charges nothing.',
    'tanpaBiaya.toPaid': 'Want the paid version? See Paid →',
    'berbayar.note': 'Paid APIs are billed per token by the provider — this is not a subscription quota. Your API key is stored encrypted on this PC, and the status only becomes Connected after a real test succeeds. The Connect test uses the Anthropic / OpenAI Compatible format — if a provider uses a different API format, the test will honestly say it failed.',
    'berbayar.toFree': 'Want to start free first? See Free →',
    'berbayar.colProvider': 'Provider', 'berbayar.colBase': 'Base URL', 'berbayar.colStatus': 'Status',
    'berbayar.connect': 'Connect', 'berbayar.notConnected': 'Not connected',
    'page.agents.title': 'AI Agent', 'page.agents.sub': 'Agent hubs — n8n, Claude Code, Codex, Gemini CLI, Antigravity. Each hub shows the accounts you really have and opens the real service.',
    'agent.back': '← AI Agent',
    'agent.addProvider': '+ Add provider',
    'agent.addService': '＋ Add',
    'agent.via': 'Via {name}',
    'agent.noAccounts': 'No accounts yet',
    'agent.execN8n': 'Actions run inside the n8n workflow — open n8n to see executions.',
    'agent.execCli': 'Actions run by the agent in the terminal — open CLI Tools for the install command.',
    'agent.execPreset': 'Actions run by the agent in the editor — open {name} to start.',
    'agent.addNote': 'DeepSeek and other providers can be added via presets — they appear in the left column once added.',
    'page.proxyPools.title': 'Proxy Pools', 'page.proxyPools.sub': 'Every account with its connection mode, plus a tested healthy free-proxy source.',
    'page.combos.title': 'Combos', 'page.combos.sub': 'A combo is a named set of services. Open a combo to open the first account of each service in it.',
    'page.usage.title': 'Usage', 'page.usage.sub': 'Real AkunHub account statistics — no token or API numbers, AkunHub does not measure those.',
    'page.quota.title': 'Quota Tracker', 'page.quota.sub': 'AkunHub cannot read provider quotas without an API key — check your quota on the provider site.',
    'page.mitm.title': 'MITM', 'page.mitm.sub': 'Man-in-the-middle proxying is NOT available in AkunHub — on purpose.',
    'page.group.title': 'Group Room', 'page.group.sub': 'All AIs and AI agents work one task together — real messages to real accounts, real replies relayed between them.',
    'page.cli.title': 'CLI Tools', 'page.cli.sub': 'Detect, install and run official command-line tools. Nothing runs without your explicit approval — the exact command is shown first and installs happen in a visible terminal.',
    'page.log.title': 'Console Log', 'page.log.sub': 'Real app events from this session.',
    'page.settings.title': 'Settings', 'page.settings.sub': 'The same AkunHub settings as the dashboard toolbar.',
    'common.back': 'Back to Dashboard', 'common.testAll': 'Test All', 'common.test': 'Test',
    'common.open': 'Open', 'common.openSite': 'Open provider site', 'common.copy': 'Copy', 'common.copied': 'Copied',
    'common.docs': 'Open docs', 'common.clear': 'Clear', 'common.save': 'Save', 'common.cancel': 'Cancel',
    'common.delete': 'Delete', 'common.edit': 'Edit', 'common.createCombo': '+ Create Combo',
    'common.addAnthropic': '+ Add Anthropic Compatible', 'common.addOpenAI': '+ Add OpenAI Compatible',
    'common.compatTitle': 'Compatible Endpoints', 'common.theme': 'Theme', 'common.rows': 'Rows per column',
    'common.zoom': 'Zoom', 'common.language': 'Language', 'common.disabled': 'Disabled providers',
    'common.noDisabled': 'No providers are disabled.',
    'common.reachable': 'Reachable', 'common.noResponse': 'No response', 'common.untested': 'Not tested',
    'common.connected': 'Connected', 'common.testFailed': 'Test failed',
    'endpoint.note': '<b>AkunHub IS a local AI router.</b> The panel above shows the router running on this PC (127.0.0.1:8317) — point Claude Code / Codex at it. The table below lists the official API base URL of each provider and tests whether that server responds (a reachability test, not an API login). The Router column shows which providers the router can really send requests to. Providers marked “—” are OAuth/CLI tools with no public API endpoint.',
    'endpoint.colProvider': 'Provider', 'endpoint.colBase': 'Base URL', 'endpoint.colStatus': 'Status', 'endpoint.colRouter': 'Router',
    'endpoint.noApi': '— (OAuth/CLI, no public API endpoint)',
    /* v1.1.34: catatan jujur di baris Endpoint — Nova butuh SigV4,
     * OpenRouter punya model $0 (daftar live, bukan hardcode). */
    'endpoint.sigv4Note': 'Needs AWS SigV4 signing + region — a plain API key is not enough.',
    'endpoint.freeModelsNote': 'Free $0 models still need a free OpenRouter API key ($0 usage) — live list:',
    /* v1.1.35: Router AI lokal — panel Endpoint, Hubungkan di kartu
     * Providers, seksi Pemakaian Router di Usage, kolom router di
     * Quota, toggle di Settings. */
    'router.panelTitle': 'Local AI Router',
    'router.statusOn': '● Router running at {url}',
    'router.statusOff': '○ Router stopped',
    'router.statusError': '○ Router stopped — {error}',
    'router.summary': '{n} of {total} supported providers connected — {models} models available',
    'router.summaryNone': 'No provider connected yet — press Connect on a provider card below.',
    'router.showToken': 'Show token',
    'router.hideToken': 'Hide token',
    'router.regenToken': 'Regenerate',
    'router.tokenNote': 'The token is only shown when you ask for it. Anyone with this token can use the connected API keys from this PC — do not share it.',
    'router.tokenCopied': 'Token copied.',
    'router.noModels': 'Key OK, but no usable models found',
    'router.unsupported': 'Not supported',
    'router.changeKey': 'Change key',
    'router.testSave': 'Test & Save',
    'router.usageTitle': 'Router usage',
    'router.usageEmpty': 'No requests through the router yet.',
    'router.usageNote': 'Real aggregates from the router log (router-usage.jsonl) — requests, tokens in/out, errors, average latency.',
    'router.colRequests': 'Requests', 'router.colIn': 'Tokens in', 'router.colOut': 'Tokens out',
    'router.colErrors': 'Errors', 'router.colLatency': 'Avg latency',
    'router.quotaCol': 'Router usage',
    'router.shortOAuth': 'OAuth — next step',
    'router.shortFree': 'No public API key endpoint',
    'router.shortGemini': 'Gemini format not supported yet',
    'router.shortSpeech': 'Speech API, not chat',
    'router.shortSigv4': 'Needs AWS SigV4',
    'settings.routerNote': 'Local server at http://127.0.0.1:8317 for Claude Code / Codex. Turn it off when not in use — the router only listens on this PC.',
    'providers.compatNote': 'A compatible endpoint is an OpenAI- or Anthropic-compatible API you add yourself (own server or another provider). Status becomes <b>Connected</b> only after a real test succeeds.',
    'providers.compatEmpty': 'No compatible endpoints yet. Add one with the buttons below.',
    'proxyPools.empty': 'No proxy is installed on any account yet. Set a proxy in Edit Account (own proxy) or turn on Free Proxy from the ••• menu — it will appear here.',
    'proxyPools.colAccount': 'Account', 'proxyPools.colService': 'Service', 'proxyPools.colMode': 'Mode',
    'proxyPools.colServer': 'Server', 'proxyPools.colPlace': 'Country / Region',
    'combos.empty': 'No combos yet. A combo groups services together so you can open them all at once.',
    'combos.namePh': 'Combo name, e.g. Kerja Pagi', 'combos.pick': 'Pick services for this combo:',
    'combos.open': 'Open combo', 'combos.services': 'services',
    'usage.note': 'AkunHub account statistics — counted from your saved accounts.',
    'usage.totalServices': 'Total services', 'usage.totalAccounts': 'Total accounts', 'usage.favs': 'Favorites',
    'usage.withAccounts': 'Services with accounts', 'usage.colService': 'Service', 'usage.colCat': 'Category',
    'usage.colCount': 'Accounts', 'usage.catAI': 'AI', 'usage.catSosial': 'Social', 'usage.catAkun': 'Account',
    'quota.note': '<b>AkunHub cannot read quotas.</b> Providers only show quota on their own site after login — AkunHub never invents quota numbers or percentages. Open the provider site to check the real quota of each account.',
    'quota.colAccount': 'Account', 'quota.colService': 'Service', 'quota.colEmail': 'Email label',
    'mitm.note1': '<b>MITM (man-in-the-middle) is not available in AkunHub.</b> Intercepting and decrypting HTTPS traffic would break TLS security and the app hardening (HTTPS-only navigation, webSecurity on). AkunHub will not do that.',
    'mitm.note2': 'What AkunHub does instead: <b>per-account proxy</b> — each account can use its own proxy server (own proxy or free proxy), set in Edit Account or the ••• menu. The proxy sees traffic at the network level like any normal proxy, without breaking TLS.',
    'cli.note': 'Detection runs a real <b>--version</b> check. Install/run only after your approval, in a visible terminal you can stop. Claude Code/Codex can optionally use the AkunHub local router (127.0.0.1:8317).',
    'cli.colTool': 'Tool', 'cli.colCmd': 'Install command',
    'log.empty': 'No events yet in this session.',
    'log.note': 'Log of this session only — it is kept in memory and cleared when the app closes.',
    'settings.themeNote': 'Same theme as the dashboard toolbar (dark is the default).',
    'settings.rowsNote': 'Cards per column, going down — same as the “Baris ↓” control.',
    'settings.zoomNote': 'Menu zoom (Dashboard, Providers, all pages), 50–150%.',
    'settings.langNote': 'Language of this Providers screen only (dashboard stays in Bahasa Indonesia).',
    'common.sleep': 'Tab Sleep',
    'settings.sleepNote': 'Background tabs sleep after this many idle minutes — their view is destroyed to free memory, but the tab and its login stay (the session lives in the partition). Click a sleeping tab to wake it.',
    'settings.sleepNow': 'Sleep background tabs now',
    'settings.sleepOff': 'Off',
    'compat.titleAnthropic': 'Add Anthropic Compatible', 'compat.titleOpenAI': 'Add OpenAI Compatible',
    'compat.desc': 'An endpoint compatible with the Anthropic / OpenAI API. The key is stored encrypted on this device (OS safeStorage, same as accounts.json) and is only sent to the base URL you enter, when you press Test.',
    'compat.name': 'Name', 'compat.base': 'Base URL', 'compat.key': 'API Key',
    'compat.test': 'Test Connection', 'compat.saved': 'Compatible endpoint saved.',
    'compat.testOk': 'Connected — server answered 200 with a valid response.',
    'compat.testFail': 'Test failed',
    'shutdown.confirm': 'Close AkunHub now?',
    'toast.testSummary': 'Test finished',
    'toast.reachableOf': 'reachable',
    'toast.proxyOn': 'Proxy turned on for this account.',
    'toast.proxyOff': 'Proxy turned off for this account.',
    'toast.comboSaved': 'Combo saved.', 'toast.comboDeleted': 'Combo deleted.',
    'toast.comboOpened': 'Combo opened.',
    'toast.compatDeleted': 'Compatible endpoint deleted.',
    'toast.needProxy': 'Set the proxy host & port in Edit Account first.',
    'toast.searchingFree': 'Looking for a live free proxy…',
    'toast.freeOk': 'Free proxy active → ',
    'toast.freeFail': 'Free proxy failed: ',
    'toast.freeOff': 'Free proxy turned off for this account.',
    'toast.lang': 'Language: English',
  },
  id: {
    'nav.main': 'MENU UTAMA', 'nav.servicesGroup': 'LAYANAN',
    'nav.dashboard': 'Beranda', 'nav.search': 'Pencarian Global', 'nav.favorites': 'Favorit', 'nav.notifications': 'Notifikasi', 'nav.email': 'Email Terpadu', 'nav.endpoint': 'Endpoint', 'nav.providers': 'Providers',
    'nav.agents': 'AI Agent', 'nav.pengendali': 'Pengendali',
    'nav.proxyPools': 'Proxy Pools', 'nav.combos': 'Combos', 'nav.usage': 'Penggunaan',
    'nav.quota': 'Pelacak Kuota', 'nav.group': 'Group Room', 'nav.render': 'Render Video', 'nav.studio': 'Studio', 'nav.vault': 'Media Vault', 'nav.tracker': 'Render Tracker', 'nav.mitm': 'MITM', 'nav.cli': 'Perkakas CLI',
    'nav.tanpaBiaya': 'Tanpa Biaya', 'nav.berbayar': 'Berbayar',
    'nav.prompts': 'Prompt Library', 'nav.catatan': 'Catatan', 'nav.tugas': 'Tugas', 'nav.riwayat': 'Riwayat Percakapan', 'nav.ringkasan': 'Ringkasan Harian', 'nav.terjemahan': 'Terjemahan', 'nav.riset': 'Riset Web',
    'nav.log': 'Log Konsol', 'nav.sinkronisasi': 'Sinkronisasi', 'nav.settings': 'Pengaturan', 'nav.shutdown': 'Matikan',
    'nav.debug': 'DEBUG', 'nav.system': 'SYSTEM',
    'side.running': 'AkunHub — berjalan',
    'side.services': 'layanan', 'side.accounts': 'akun',
    'page.endpoint.title': 'Endpoint', 'page.endpoint.sub': 'Base URL API resmi tiap provider — plus tes keterjangkauan nyata.',
    'page.providers.title': 'Providers', 'page.providers.sub': 'Kelola koneksi provider AI kamu',
    'page.tanpaBiaya.title': 'Tanpa Biaya', 'page.tanpaBiaya.sub': 'Semua yang bisa dipakai tanpa biaya di AkunHub — provider tanpa biaya, model $0 OpenRouter, dan alat yang dipakai dengan akunmu sendiri. Tanpa kuota/kredit palsu.',
    'page.berbayar.title': 'Berbayar', 'page.berbayar.sub': 'Provider API berbayar — hubungkan dengan API key kamu sendiri. Pemakaian ditagih per token oleh provider, bukan kuota langganan.',
    'tanpaBiaya.note': 'Semua yang ada di sini dipakai tanpa biaya — AkunHub tidak mengenakan biaya apa pun. Batasnya mengikuti provider: kalau AkunHub tidak bisa membaca sisa kuota/kredit tanpa biaya, dikatakan apa adanya — cek di situs provider.',
    'tanpaBiaya.secProviders': 'Provider Tanpa Biaya',
    'tanpaBiaya.secOpenRouter': 'OpenRouter — model $0',
    'tanpaBiaya.secTools': 'Alat OAuth / CLI — dengan akun sendiri',
    'tanpaBiaya.toolsNote': 'Alat-alat ini dipakai dengan akunmu sendiri — biayanya mengikuti paket akunmu di provider (mis. Gemini CLI punya kuota tanpa biaya; Claude Code butuh paket Pro/Max atau tagihan API). AkunHub sendiri tidak mengenakan biaya.',
    'tanpaBiaya.toPaid': 'Mau versi berbayar? Lihat Berbayar →',
    'berbayar.note': 'API berbayar ditagih per token oleh provider — bukan kuota langganan. API key kamu tersimpan terenkripsi di PC ini, dan status hanya menjadi Terhubung setelah tes nyata berhasil. Tes Hubungkan memakai format Anthropic / OpenAI Compatible — kalau provider memakai format API yang berbeda, tes akan bilang gagal apa adanya.',
    'berbayar.toFree': 'Mau jalan tanpa biaya dulu? Lihat Tanpa Biaya →',
    'berbayar.colProvider': 'Provider', 'berbayar.colBase': 'Base URL', 'berbayar.colStatus': 'Status',
    'berbayar.connect': 'Hubungkan', 'berbayar.notConnected': 'Belum terhubung',
    'page.agents.title': 'AI Agent', 'page.agents.sub': 'Hub agen — n8n, Claude Code, Codex, Gemini CLI, Antigravity. Tiap hub menampilkan akun kamu yang benar-benar ada dan membuka layanan aslinya.',
    'agent.back': '← AI Agent',
    'agent.addProvider': '+ Tambah provider',
    'agent.addService': '＋ Tambah',
    'agent.via': 'Via {name}',
    'agent.noAccounts': 'Belum ada akun',
    'agent.execN8n': 'Aksi dijalankan di dalam workflow n8n — buka n8n untuk melihat eksekusi.',
    'agent.execCli': 'Aksi dijalankan agen di terminal — buka CLI Tools untuk perintah instal.',
    'agent.execPreset': 'Aksi dijalankan agen di editor — buka {name} untuk memulai.',
    'agent.addNote': 'DeepSeek dan provider lain bisa ditambah lewat preset — muncul di kolom kiri begitu ditambahkan.',
    'page.proxyPools.title': 'Proxy Pools', 'page.proxyPools.sub': 'Semua akun dengan mode koneksinya, plus sumber proxy sehat yang diuji beneran.',
    'page.combos.title': 'Combos', 'page.combos.sub': 'Combo adalah sekumpulan layanan bernama. Buka combo untuk membuka akun pertama tiap layanan di dalamnya.',
    'page.usage.title': 'Penggunaan', 'page.usage.sub': 'Statistik akun AkunHub yang nyata — tanpa angka token/API, AkunHub tidak mengukur itu.',
    'page.quota.title': 'Pelacak Kuota', 'page.quota.sub': 'AkunHub tidak bisa membaca kuota provider tanpa API key — cek kuota di situs provider.',
    'page.mitm.title': 'MITM', 'page.mitm.sub': 'Proxy man-in-the-middle TIDAK tersedia di AkunHub — disengaja.',
    'page.group.title': 'Group Room', 'page.group.sub': 'Semua AI dan AI agent mengerjakan satu tugas bersama — pesan beneran ke akun asli, balasan asli diteruskan antar peserta.',
    'page.cli.title': 'Perkakas CLI', 'page.cli.sub': 'Deteksi, install, dan jalankan perkakas baris perintah resmi. Tidak ada yang jalan tanpa persetujuan eksplisit kamu — perintah persis ditampilkan dulu dan install berjalan di terminal yang terlihat.',
    'page.log.title': 'Log Konsol', 'page.log.sub': 'Event aplikasi nyata dari sesi ini.',
    'page.settings.title': 'Pengaturan', 'page.settings.sub': 'Pengaturan AkunHub yang sama seperti toolbar dashboard.',
    'common.back': 'Kembali ke Dashboard', 'common.testAll': 'Test All', 'common.test': 'Tes',
    'common.open': 'Buka', 'common.openSite': 'Buka situs provider', 'common.copy': 'Salin', 'common.copied': 'Disalin',
    'common.docs': 'Buka dokumentasi', 'common.clear': 'Bersihkan', 'common.save': 'Simpan', 'common.cancel': 'Batal',
    'common.delete': 'Hapus', 'common.edit': 'Ubah', 'common.createCombo': '+ Buat Combo',
    'common.addAnthropic': '+ Add Anthropic Compatible', 'common.addOpenAI': '+ Add OpenAI Compatible',
    'common.compatTitle': 'Endpoint Kompatibel', 'common.theme': 'Tema', 'common.rows': 'Baris per kolom',
    'common.zoom': 'Zoom', 'common.language': 'Bahasa', 'common.disabled': 'Provider yang dimatikan',
    'common.noDisabled': 'Tidak ada provider yang dimatikan.',
    'common.reachable': 'Terjangkau', 'common.noResponse': 'Tidak merespons', 'common.untested': 'Belum dites',
    'common.connected': 'Terhubung', 'common.testFailed': 'Tes gagal',
    'endpoint.note': '<b>AkunHub ADALAH router AI lokal.</b> Panel di atas menampilkan router yang jalan di PC ini (127.0.0.1:8317) — arahkan Claude Code / Codex ke sana. Tabel di bawah menampilkan base URL API resmi tiap provider dan mengetes apakah server itu merespons (tes keterjangkauan, bukan login API). Kolom Router menampilkan provider mana saja yang benar-benar bisa dipakai router untuk mengirim permintaan. Provider bertanda “—” adalah perkakas OAuth/CLI tanpa endpoint API publik.',
    'endpoint.colProvider': 'Provider', 'endpoint.colBase': 'Base URL', 'endpoint.colStatus': 'Status', 'endpoint.colRouter': 'Router',
    'endpoint.noApi': '— (OAuth/CLI, tanpa endpoint API publik)',
    /* v1.1.34: catatan jujur di baris Endpoint — Nova butuh SigV4,
     * OpenRouter punya model $0 (daftar live, bukan hardcode). */
    'endpoint.sigv4Note': 'Butuh AWS SigV4 + region — API key biasa tidak cukup.',
    'endpoint.freeModelsNote': 'Model $0 tetap butuh API key OpenRouter (pemakaian $0) — daftar live:',
    /* v1.1.35: Router AI lokal — panel Endpoint, Hubungkan di kartu
     * Providers, seksi Pemakaian Router di Usage, kolom router di
     * Quota, toggle di Settings. */
    'router.panelTitle': 'Router AI Lokal',
    'router.statusOn': '● Router jalan di {url}',
    'router.statusOff': '○ Router mati',
    'router.statusError': '○ Router mati — {error}',
    'router.summary': '{n} dari {total} provider yang didukung sudah dihubungkan — {models} model tersedia',
    'router.summaryNone': 'Belum ada provider yang dihubungkan — tekan Hubungkan di kartu provider di bawah.',
    'router.showToken': 'Tampilkan token',
    'router.hideToken': 'Sembunyikan token',
    'router.regenToken': 'Regenerasi',
    'router.tokenNote': 'Token hanya ditampilkan bila kamu memintanya. Siapa pun yang punya token ini bisa memakai API key yang terhubung dari PC ini — jangan dibagikan.',
    'router.tokenCopied': 'Token disalin.',
    'router.noModels': 'Kunci OK, tapi belum ada model yang bisa dipakai',
    'router.unsupported': 'Tidak didukung',
    'router.changeKey': 'Ubah key',
    'router.testSave': 'Tes & Simpan',
    'router.usageTitle': 'Pemakaian Router',
    'router.usageEmpty': 'Belum ada permintaan lewat router.',
    'router.usageNote': 'Agregat nyata dari log router (router-usage.jsonl) — permintaan, token masuk/keluar, error, latensi rata-rata.',
    'router.colRequests': 'Permintaan', 'router.colIn': 'Token masuk', 'router.colOut': 'Token keluar',
    'router.colErrors': 'Error', 'router.colLatency': 'Latensi rata-rata',
    'router.quotaCol': 'Pemakaian router',
    'router.shortOAuth': 'OAuth — tahap berikutnya',
    'router.shortFree': 'Tanpa endpoint API key publik',
    'router.shortGemini': 'Format Gemini belum didukung',
    'router.shortSpeech': 'API suara, bukan chat',
    'router.shortSigv4': 'Butuh AWS SigV4',
    'settings.routerNote': 'Server lokal di http://127.0.0.1:8317 untuk Claude Code / Codex. Matikan bila tidak dipakai. Router hanya mendengarkan di komputer ini.',
    'providers.compatNote': 'Endpoint kompatibel adalah API yang kompatibel dengan Anthropic / OpenAI yang kamu tambah sendiri (server sendiri atau provider lain). Status menjadi <b>Terhubung</b> hanya setelah tes nyata berhasil.',
    'providers.compatEmpty': 'Belum ada endpoint kompatibel. Tambah lewat tombol di bawah.',
    'proxyPools.empty': 'Belum ada proxy terpasang di akun mana pun. Atur proxy di Edit Akun (proxy sendiri) atau nyalakan Proxy dari menu ••• — nanti muncul di sini.',
    'proxyPools.colAccount': 'Akun', 'proxyPools.colService': 'Layanan', 'proxyPools.colMode': 'Mode',
    'proxyPools.colServer': 'Server', 'proxyPools.colPlace': 'Negara / Wilayah',
    'combos.empty': 'Belum ada combo. Combo mengelompokkan layanan supaya bisa dibuka sekaligus.',
    'combos.namePh': 'Nama combo, cth. Kerja Pagi', 'combos.pick': 'Pilih layanan untuk combo ini:',
    'combos.open': 'Buka combo', 'combos.services': 'layanan',
    'usage.note': 'Statistik akun AkunHub — dihitung dari akun yang tersimpan.',
    'usage.totalServices': 'Total layanan', 'usage.totalAccounts': 'Total akun', 'usage.favs': 'Favorit',
    'usage.withAccounts': 'Layanan yang dipakai', 'usage.colService': 'Layanan', 'usage.colCat': 'Kategori',
    'usage.colCount': 'Akun', 'usage.catAI': 'AI', 'usage.catSosial': 'Media Sosial', 'usage.catAkun': 'Akun',
    'quota.note': '<b>AkunHub tidak bisa membaca kuota.</b> Provider hanya menampilkan kuota di situsnya sendiri setelah login — AkunHub tidak pernah mengarang angka atau persen kuota. Buka situs provider untuk melihat kuota asli tiap akun.',
    'quota.colAccount': 'Akun', 'quota.colService': 'Layanan', 'quota.colEmail': 'Label email',
    'mitm.note1': '<b>MITM (man-in-the-middle) tidak tersedia di AkunHub.</b> Menyadap dan mendekripsi lalu lintas HTTPS akan merusak keamanan TLS dan hardening aplikasi (navigasi HTTPS-only, webSecurity aktif). AkunHub tidak akan melakukan itu.',
    'mitm.note2': 'Yang AkunHub lakukan sebagai gantinya: <b>proxy per akun</b> — tiap akun bisa memakai server proxy sendiri (proxy sendiri atau proxy), diatur di Edit Akun atau menu •••. Proxy melihat lalu lintas di level jaringan seperti proxy biasa, tanpa merusak TLS.',
    'cli.note': 'Deteksi menjalankan cek <b>--version</b> beneran. Install/jalankan hanya setelah persetujuan kamu, di terminal yang terlihat dan bisa kamu hentikan. Claude Code/Codex bisa opsional memakai router lokal AkunHub (127.0.0.1:8317).',
    'cli.colTool': 'Perkakas', 'cli.colCmd': 'Perintah instal',
    'log.empty': 'Belum ada event di sesi ini.',
    'log.note': 'Log sesi ini saja — disimpan di memori dan hilang saat aplikasi ditutup.',
    'settings.themeNote': 'Tema yang sama seperti toolbar dashboard (gelap adalah bawaan).',
    'settings.rowsNote': 'Kartu per kolom, ke bawah — sama seperti kontrol “Baris ↓”.',
    'settings.zoomNote': 'Zoom menu (Dashboard, Providers, semua halaman), 50–150%.',
    'settings.langNote': 'Bahasa layar Providers ini saja (dashboard tetap Bahasa Indonesia).',
    'common.sleep': 'Tab Tidur',
    'settings.sleepNote': 'Tab latar tidur setelah sekian menit tidak aktif — view-nya dihapus untuk menghemat memori, tapi tab dan login-nya tetap (sesi hidup di partition). Klik tab tidur untuk membangunkan.',
    'settings.sleepNow': 'Tidurkan tab latar sekarang',
    'settings.sleepOff': 'Mati',
    'compat.titleAnthropic': 'Add Anthropic Compatible', 'compat.titleOpenAI': 'Add OpenAI Compatible',
    'compat.desc': 'Endpoint yang kompatibel dengan API Anthropic / OpenAI. Key disimpan terenkripsi di perangkat ini (safeStorage OS, sama seperti accounts.json) dan hanya dikirim ke base URL yang kamu isi, saat menekan Tes.',
    'compat.name': 'Nama', 'compat.base': 'Base URL', 'compat.key': 'API Key',
    'compat.test': 'Tes Koneksi', 'compat.saved': 'Endpoint kompatibel disimpan.',
    'compat.testOk': 'Terhubung — server menjawab 200 dengan respons valid.',
    'compat.testFail': 'Tes gagal',
    'shutdown.confirm': 'Tutup AkunHub sekarang?',
    'toast.testSummary': 'Tes selesai',
    'toast.reachableOf': 'terjangkau',
    'toast.proxyOn': 'Proxy dinyalakan untuk akun ini.',
    'toast.proxyOff': 'Proxy dimatikan untuk akun ini.',
    'toast.comboSaved': 'Combo disimpan.', 'toast.comboDeleted': 'Combo dihapus.',
    'toast.comboOpened': 'Combo dibuka.',
    'toast.compatDeleted': 'Endpoint kompatibel dihapus.',
    'toast.needProxy': 'Atur dulu host & port proxy di Edit Akun.',
    'toast.searchingFree': 'Mencari proxy yang masih hidup…',
    'toast.freeOk': 'Proxy aktif → ',
    'toast.freeFail': 'Proxy gagal: ',
    'toast.freeOff': 'Proxy dimatikan untuk akun ini.',
    'toast.lang': 'Bahasa: Indonesia',
  },
};
function t(key) {
  const dict = I18N[providersLang] || I18N.en;
  return dict[key] != null ? dict[key] : (I18N.en[key] || key);
}
function fmtAccounts(n) {
  if (providersLang === 'id') return n === 0 ? 'Belum ada akun' : n + ' akun';
  return n === 0 ? 'No accounts' : n + (n === 1 ? ' account' : ' accounts');
}

/* --- Log aplikasi nyata (in-memory, sesi ini saja) --- */
function logEvent(msg) {
  APP_LOG.push({ t: new Date().toISOString(), msg: String(msg) });
  if (APP_LOG.length > 200) APP_LOG.splice(0, APP_LOG.length - 200);
  if (homePage === 'log') renderLogPage();
}

/* --- Base URL API resmi tiap preset (untuk halaman Endpoint).
 * '' = tidak ada endpoint API publik (perkakas OAuth/CLI). */
const PROVIDER_ENDPOINTS = {
  'Claude Code': '', 'Antigravity': '', 'OpenAI Codex': '', 'GitHub Copilot': '',
  'Cursor IDE': '', 'Kilo Code': '', 'Cline': '', 'iFlow AI': '',
  'Qwen Code': 'https://dashscope-intl.aliyuncs.com/compatible-mode/v1',
  'Gemini CLI': '', 'Kiro AI': '',
  'OpenRouter': 'https://openrouter.ai/api/v1',
  'GLM Coding': 'https://open.bigmodel.cn/api/paas/v4',
  'GLM (China)': 'https://open.bigmodel.cn/api/paas/v4',
  'Kimi': 'https://api.moonshot.ai/v1',
  'Minimax Coding': 'https://api.minimax.chat/v1',
  'Minimax (China)': 'https://api.minimax.chat/v1',
  'DeepSeek': 'https://api.deepseek.com/v1',
  'Alibaba': 'https://dashscope.aliyuncs.com/compatible-mode/v1',
  'Alibaba Intl': 'https://dashscope-intl.aliyuncs.com/compatible-mode/v1',
  'Anthropic': 'https://api.anthropic.com/v1',
  'OpenAI': 'https://api.openai.com/v1',
  'Google AI Studio': 'https://generativelanguage.googleapis.com/v1beta',
  'Groq': 'https://api.groq.com/openai/v1',
  'xAI (Grok)': 'https://api.x.ai/v1',
  'Mistral': 'https://api.mistral.ai/v1',
  'Perplexity': 'https://api.perplexity.ai',
  'Together AI': 'https://api.together.xyz/v1',
  'Fireworks AI': 'https://api.fireworks.ai/inference/v1',
  'Cerebras': 'https://api.cerebras.ai/v1',
  'Cohere': 'https://api.cohere.com/v1',
  'NVIDIA NIM': 'https://integrate.api.nvidia.com/v1',
  'Nebius AI': 'https://api.studio.nebius.com/v1',
  'SiliconFlow': 'https://api.siliconflow.cn/v1',
  'Hyperbolic': 'https://api.hyperbolic.xyz/v1',
  'Deepgram': 'https://api.deepgram.com/v1',
  'AssemblyAI': 'https://api.assemblyai.com/v2',
  'NanoBanana': 'https://generativelanguage.googleapis.com/v1beta',
  'Chutes AI': 'https://llm.chutes.ai/v1',
  'Alibaba Chat': 'https://dashscope-intl.aliyuncs.com/compatible-mode/v1',
  /* v1.1.34: Top 20 AI + Top 20 AI Agent. '' = OAuth/CLI/layanan web
   * tanpa endpoint API publik (konvensi yang sama seperti entri lama).
   * Amazon Nova: Bedrock Runtime butuh AWS SigV4 + region — API key
   * biasa TIDAK cukup; URL-nya dicantumkan supaya halaman Endpoint
   * menampilkan base URL resminya, dengan catatan jujur di UI. */
  'Devin': '', 'Windsurf': '', 'Replit Agent': '',
  'Microsoft Copilot': '', 'Inflection Pi': '',
  'Llama': 'https://api.llama.com/v1',
  'Yi': 'https://api.01.ai/v1',
  'ERNIE': 'https://qianfan.baidubce.com/v2',
  'Amazon Nova': 'https://bedrock-runtime.us-east-1.amazonaws.com',
  'AI21 Jamba': 'https://api.ai21.com/studio/v1',
};

/* --- Perkakas CLI resmi (hanya info + tautan, tanpa auto-install) --- */
const CLI_TOOLS = [
  { name: 'Claude Code', cmd: 'npm install -g @anthropic-ai/claude-code', docs: 'https://code.claude.com/docs/en/overview' },
  { name: 'OpenAI Codex', cmd: 'npm install -g @openai/codex', docs: 'https://developers.openai.com/codex/' },
  { name: 'Gemini CLI', cmd: 'npm install -g @google/gemini-cli', docs: 'https://geminicli.com/docs/' },
  { name: 'Qwen Code', cmd: 'npm install -g @qwen-code/qwen-code', docs: 'https://github.com/QwenLM/qwen-code' },
  { name: 'Kilo Code', cmd: '— (ekstensi VS Code)', docs: 'https://kilocode.ai/docs' },
  { name: 'Cline', cmd: '— (ekstensi VS Code)', docs: 'https://docs.cline.bot/' },
  { name: 'OpenCode', cmd: 'npm install -g opencode-ai', docs: 'https://opencode.ai/docs/' },
  /* v1.1.34: Top 20 AI Agent. Perintah instal resmi dari dokumen
   * masing-masing (lihat COVERAGE Top 20) — hanya disalin, AkunHub
   * tidak pernah menginstal apa pun sendiri. AutoGPT bukan CLI pip:
   * 'docker pull' adalah langkah pertama yang didokumentasikan,
   * setup lengkapnya ada di tautan docs-nya. */
  { name: 'Aider', cmd: 'powershell -ExecutionPolicy ByPass -c "irm https://aider.chat/install.ps1 | iex"', docs: 'https://aider.chat/docs/install.html' },
  { name: 'OpenClaw', cmd: 'curl -fsSL https://openclaw.ai/install.sh | bash', docs: 'https://openclaw.ai/' },
  { name: 'Hermes Agent', cmd: 'curl -fsSL https://raw.githubusercontent.com/NousResearch/hermes-agent/main/scripts/install.sh | bash', docs: 'https://hermesagents.net/' },
  { name: 'Open Interpreter', cmd: 'curl -fsSL https://www.openinterpreter.com/install | sh', docs: 'https://docs.openinterpreter.com/' },
  { name: 'Browser Use', cmd: 'pip install browser-use', docs: 'https://docs.browser-use.com/' },
  { name: 'OpenHands', cmd: 'pip install openhands-ai', docs: 'https://docs.all-hands.dev/' },
  { name: 'CrewAI', cmd: 'pip install crewai', docs: 'https://docs.crewai.com/' },
  { name: 'AutoGen', cmd: 'pip install -U "autogen-agentchat" "autogen-ext[openai]"', docs: 'https://microsoft.github.io/autogen/' },
  { name: 'LangGraph', cmd: 'pip install -U langgraph', docs: 'https://langchain-ai.github.io/langgraph/' },
  { name: 'AutoGPT', cmd: 'docker pull significantgravitas/autogpt:latest', docs: 'https://agpt.co/docs/platform/self-hosting/single-container.md' },
];

/* ---------------- Navigasi menu utama ---------------- */
function layoutHome() {
  const hv = $('#homeView');
  const strip = document.querySelector('#tabStrip');
  if (!hv) return;
  hv.style.height = Math.max(200, window.innerHeight - (strip ? strip.offsetHeight : 48)) + 'px';
}
function showHome() {
  const hv = $('#homeView');
  if (!hv) return;
  $('#viewer').style.display = 'none';
  hv.style.display = 'flex';
  layoutHome();
}
function applySidebarLabels() {
  const map = {
    dashboard: 'nav.dashboard', search: 'nav.search', favorites: 'nav.favorites', notifications: 'nav.notifications', email: 'nav.email', endpoint: 'nav.endpoint', providers: 'nav.providers',
    agents: 'nav.agents', pengendali: 'nav.pengendali',
    'proxy-pools': 'nav.proxyPools', combos: 'nav.combos', usage: 'nav.usage',
    quota: 'nav.quota', group: 'nav.group', render: 'nav.render', studio: 'nav.studio', vault: 'nav.vault', tracker: 'nav.tracker', 'tanpa-biaya': 'nav.tanpaBiaya', berbayar: 'nav.berbayar',
    prompts: 'nav.prompts', catatan: 'nav.catatan', tugas: 'nav.tugas', riwayat: 'nav.riwayat', ringkasan: 'nav.ringkasan', terjemahan: 'nav.terjemahan', riset: 'nav.riset',
    mitm: 'nav.mitm', cli: 'nav.cli', log: 'nav.log',
    sinkronisasi: 'nav.sinkronisasi', settings: 'nav.settings', shutdown: 'nav.shutdown',
  };
  document.querySelectorAll('#sideNav .side-item').forEach((b) => {
    const k = map[b.dataset.page];
    if (k) { const s = b.querySelector('span'); if (s) s.textContent = t(k); }
  });
  document.querySelectorAll('#sideNav .side-label').forEach((el) => {
    el.textContent = t(el.dataset.i18n || 'nav.system');
  });
  updateSideStatus();
}
function updateSideStatus() {
  if (typeof controllerIdeaRenderToggles === 'function') controllerIdeaRenderToggles();
  const el = $('#sideStatus');
  if (!el) return;
  el.textContent = t('side.running') + ' • ' + SERVICES.length + ' ' + t('side.services') + ' • ' + accounts.length + ' ' + t('side.accounts');
}
/* v1.5.56 ENTENG: halaman menu yang ditinggal ditidurkan —
 * DOM-nya dibuang (video berhenti, foto lepas, timer halaman
 * tidak lagi menggambar), state-nya tetap di variabel dan
 * halaman dibangun ulang dari state saat diklik lagi.
 * Dashboard tidak pernah ditidurkan. */
function sleepHomePage(page) {
  if (!page || page === 'dashboard') return;
  const el = document.getElementById('page-' + page);
  if (!el || !el.childNodes.length) return;
  el.querySelectorAll('video').forEach((v) => { try { v.pause(); v.removeAttribute('src'); v.load(); } catch (e) { /* abaikan */ } });
  el.innerHTML = '';
}
let lazyWantedPage = '';
function showHomePage(page) {
  if (page === 'shutdown') { shutdownApp(); return; }
  /* v1.5.56: menu tidur dimuat dulu script-nya saat diklik,
   * baru halamannya dirender. Klik terakhir yang menang. */
  const lazyFeat = (typeof window.lazyPageFeature === 'function') ? window.lazyPageFeature(page) : null;
  if (lazyFeat && !window.lazyFeatureLoaded(lazyFeat)) {
    lazyWantedPage = page;
    window.ensureFeature(lazyFeat).then(() => {
      if (lazyWantedPage === page) showHomePage(page);
    }).catch((e) => toast('Menu gagal dimuat: ' + cleanNetError(e)));
    return;
  }
  lazyWantedPage = page;
  const prevPage = homePage;
  if (prevPage !== page) sleepHomePage(prevPage);
  homePage = page;
  if (page !== prevPage && typeof controllerScriptCancelPending === 'function') controllerScriptCancelPending(); /* v1.1.93: jadwal ucapan halaman lama tidak bocor ke halaman baru */
  if (page !== 'pengendali' && prevPage === 'pengendali' && typeof controllerVideoStop === 'function') controllerVideoStop(); /* v1.3.0 tidak ada audio ganda di belakang */ /* v1.1.94: klip sambutan berhenti saat keluar Pengendali */
  if (page === 'pengendali' && prevPage !== 'pengendali' && typeof controllerVideoAdvanceOnOpen === 'function') controllerVideoAdvanceOnOpen(); /* v1.3.5 video asli bergiliran tiap buka Pengendali Pusat */
  if (page === 'pengendali' && prevPage !== 'pengendali' && typeof controllerGreetSoon === 'function') controllerGreetSoon();
  /* v1.2.0: tiap buka menu tepat 1 saran/ide random (100 per menu), suara terkunci target user */
  if (page !== prevPage && page !== 'pengendali' && typeof controllerPageSpeakSoon === 'function') controllerPageSpeakSoon(page);
  document.body.classList.toggle('ctrl-full', page === 'pengendali'); /* v1.1.68 pengendali memenuhi lebar seperti mockup */
  /* Halaman hub agen ('agent') bukan item sidebar sendiri — item
   * 'AI Agent' tetap aktif saat melihat hub. */
  const activePage = page === 'agent' ? 'agents' : page;
  document.querySelectorAll('#sideNav .side-item').forEach((b) => b.classList.toggle('active', b.dataset.page === activePage));
  const dash = $('#dashboard');
  if (dash) dash.style.display = page === 'dashboard' ? '' : 'none';
  document.querySelectorAll('.home-page').forEach((s) => { s.style.display = s.id === 'page-' + page ? '' : 'none'; });
  if (page === 'pengendali') renderControllerPage();
  else if (page === 'search') renderSearchPage();
  else if (page === 'favorites') renderFavoritesPage();
  else if (page === 'notifications') renderNotificationsPage();
  else if (page === 'email') renderEmailPage();
  else if (page === 'providers') renderProvidersPage();
  else if (page === 'endpoint') renderEndpointPage();
  else if (page === 'agents') renderAgentsPage();
  else if (page === 'agent') renderAgentHubPage(currentAgent);
  else if (page === 'proxy-pools') renderProxyPoolsPage();
  else if (page === 'combos') renderCombosPage();
  else if (page === 'usage') renderUsagePage();
  else if (page === 'quota') renderQuotaPage();
  else if (page === 'group') renderGroupPage();
  else if (page === 'render') renderRenderPage();
  else if (page === 'studio') renderStudioPage();
  else if (page === 'vault') renderVaultPage();
  else if (page === 'tracker') renderTrackerPage();
  else if (page === 'prompts') renderPromptsPage();
  else if (page === 'catatan') renderCatatanPage();
  else if (page === 'tugas') renderTugasPage();
  else if (page === 'riwayat') renderRiwayatPage();
  else if (page === 'ringkasan') renderRingkasanPage();
  else if (page === 'terjemahan') renderTerjemahanPage();
  else if (page === 'riset') renderRisetPage();
  else if (page === 'tanpa-biaya') renderTanpaBiayaPage();
  else if (page === 'berbayar') renderBerbayarPage();
  else if (page === 'mitm') renderMitmPage();
  else if (page === 'cli') renderCliPage();
  else if (page === 'log') renderLogPage();
  else if (page === 'sinkronisasi') renderSyncPage();
  else if (page === 'settings') renderSettingsPage();
  else if (page === 'dashboard') render();
  showHome();
  requestAnimationFrame(positionWidthHandles); /* v1.1.65 pegangan ikut tepi konten */
}
async function shutdownApp() {
  const c = await window.istana.confirm(t('shutdown.confirm'));
  if (!c || !c.confirmed) return;
  try { await window.istana.quitApp(); } catch (e) { /* abaikan */ }
}
$('#sideNav').addEventListener('click', (e) => {
  const tg = e.target.closest('[data-idea-toggle]');
  if (tg) {
    e.preventDefault(); e.stopPropagation();
    const kind = tg.dataset.ideaToggle;
    const on = controllerIdeaSetEnabled(kind, !controllerIdeaEnabled(kind));
    controllerIdeaRenderToggles();
    toast('Saran menu ini ' + (on ? 'dinyalakan' : 'dimatikan') + '.');
    return;
  }
  const b = e.target.closest('.side-item');
  if (!b) return;
  showHomePage(b.dataset.page);
});
/* v1.1.41: grup sidebar VIDEO & MEDIA bisa dilipat. */
function applyMediaGroup() {
  const body = $('#sideMediaBody'); const head = $('#sideMediaHead');
  if (!body || !head) return;
  body.style.display = mediaGroupOpen ? '' : 'none';
  head.setAttribute('aria-expanded', mediaGroupOpen ? 'true' : 'false');
  const chev = head.querySelector('.side-group-chev');
  if (chev) chev.textContent = mediaGroupOpen ? '▾' : '▸';
}
const sideMediaHeadEl = $('#sideMediaHead');
if (sideMediaHeadEl) sideMediaHeadEl.addEventListener('click', async () => { mediaGroupOpen = !mediaGroupOpen; applyMediaGroup(); await persist(); });
/* v1.1.43: grup sidebar AI & KERJA bisa dilipat (pola sama). */
function applyWorkGroup() {
  const body = $('#sideWorkBody'); const head = $('#sideWorkHead');
  if (!body || !head) return;
  body.style.display = workGroupOpen ? '' : 'none';
  head.setAttribute('aria-expanded', workGroupOpen ? 'true' : 'false');
  const chev = head.querySelector('.side-group-chev');
  if (chev) chev.textContent = workGroupOpen ? '▾' : '▸';
}
const sideWorkHeadEl = $('#sideWorkHead');
if (sideWorkHeadEl) sideWorkHeadEl.addEventListener('click', async () => { workGroupOpen = !workGroupOpen; applyWorkGroup(); await persist(); });
/* --- Header halaman Providers (judul + ikon kanan atas) --- */
function provHead(titleKey, subKey) {
  return '<div class="prov-head"><div class="prov-head-text">'
    + '<h2 class="prov-title">' + esc(t(titleKey)) + '</h2>'
    + '<p class="prov-sub">' + esc(t(subKey)) + '</p></div>'
    + '<div class="prov-head-actions">'
    + '<button type="button" class="prov-icon-btn" data-prov-act="prov-lang" title="English / Bahasa Indonesia">' + (providersLang === 'en' ? 'EN' : 'ID') + '</button>'
    + '<button type="button" class="prov-icon-btn" data-prov-act="prov-theme" title="' + esc(theme === 'dark' ? '☀ Terang' : '☾ Gelap') + '">' + (theme === 'dark' ? '☀' : '☾') + '</button>'
    + '<button type="button" class="prov-icon-btn" data-prov-act="prov-exit" title="' + esc(t('common.back')) + '">✕</button>'
    + '</div></div>';
}
function provTestLine(name) {
  const r = provTestResults[name];
  if (!r) return '';
  if (r.ok) return '<span class="preset-status test-ok">✓ ' + esc(t('common.reachable')) + ' (' + r.status + (r.ms != null ? ', ' + r.ms + ' ms' : '') + ')</span>';
  return '<span class="preset-status test-fail">✗ ' + esc(t('common.noResponse')) + (r.error ? ' — ' + esc(r.error) : '') + '</span>';
}

/* --- Kartu provider (komponen yang SAMA dengan preset di modal) ---
 * withRouter = true hanya di halaman Providers: kartu API Key yang
 * didukung router mendapat tombol Hubungkan / Ubah key + status tes
 * nyata; kartu yang tidak didukung menampilkan alasan singkatnya. */
function providerCardHTML(p, withRouter) {
  const svc = SERVICES.find((s) => s.name.toLowerCase() === p.name.toLowerCase())
    || SERVICES.find((s) => s.id === window.presetServiceId(p.name));
  const n = svc ? accounts.filter((a) => a.serviceId === svc.id).length : 0;
  const disabled = svc ? disabledServices.includes(svc.id) : false;
  const logo = window.logoForService({ name: p.name, slug: p.slug, logo: p.logo || '', custom: true });
  let routerBit = '';
  if (withRouter) {
    const rp = routerProvider(p.name);
    if (rp && rp.supported) {
      const label = rp.hasKey ? t('router.changeKey') : t('berbayar.connect');
      const st = rp.hasKey
        ? (rp.lastStatus === 'connected'
          ? '<span class="preset-status test-ok">✓ ' + esc(t('common.connected')) + ((rp.models || []).length ? ' (' + (rp.models || []).length + ' model)' : '') + '</span>'
          : rp.lastStatus === 'failed'
            ? '<span class="preset-status test-fail">✗ ' + esc(t('common.testFailed')) + '</span>'
            : '')
        : '';
      routerBit = st + '<button type="button" class="prov-router-btn" data-prov-act="router-connect" data-name="' + esc(p.name) + '">' + esc(label) + '</button>';
    } else if (rp && !rp.supported) {
      routerBit = '<span class="preset-status router-unsupported" title="' + esc(rp.supportNote) + '">' + esc(routerShortNote(rp)) + '</span>';
    }
  }
  return '<article class="preset-item prov-card' + (disabled ? ' prov-disabled' : '') + '" data-prov-act="open-provider" data-name="' + esc(p.name) + '" title="' + esc(p.name + ' — ' + p.url) + '">'
    + '<span class="logo-tile preset-logo">' + logo + '</span>'
    + '<span class="preset-text"><span class="preset-name">' + esc(p.name) + '</span>'
    + '<span class="preset-status">' + esc(fmtAccounts(n)) + '</span>'
    + provTestLine(p.name)
    + routerBit
    + '</span>'
    + '<button type="button" class="prov-toggle' + (disabled ? '' : ' on') + '" data-prov-act="toggle-provider" data-name="' + esc(p.name) + '" title="' + esc(disabled ? t('common.disabled') : t('common.connected')) + '" aria-label="Toggle ' + esc(p.name) + '"></button>'
    + (typeof commandPillButtonHTML === 'function' ? commandPillButtonHTML('data-cmd-provider="' + esc(p.name) + '"', p.name, false, false, true) : '')
    + (window.AGENT_PRESET_IDS[p.name] ? '<button type="button" class="prov-agent-btn" data-prov-act="open-agent" data-agent="' + esc(window.AGENT_PRESET_IDS[p.name]) + '" title="Buka hub AI Agent">' + miniRobotHTML() + '</button>' : '')
    + '</article>';
}
async function openProvider(p) {
  let svc = SERVICES.find((s) => s.name.toLowerCase() === p.name.toLowerCase())
    || SERVICES.find((s) => s.id === window.presetServiceId(p.name));
  if (!svc) {
    /* Preset belum ditambahkan sebagai layanan: tambahkan dulu
     * (sama seperti preset Tambah Layanan), lalu buka. */
    const id = window.presetServiceId(p.name);
    customServices.push({ id, name: p.name, url: p.url, tab: 'ai', slug: p.slug, logo: p.logo || '', logoUrl: '', custom: true });
    mergeServices();
    await persist();
    render();
    svc = svcById(id);
    logEvent('Layanan ditambahkan dari Providers: ' + p.name);
    toast('"' + p.name + '" ditambahkan sebagai layanan.');
  }
  const list = accounts.filter((a) => a.serviceId === svc.id);
  if (list.length > 0) { await openAccount(list[0]); return; }
  await openBrowserTabInternal({ url: svc.url, partition: 'persist:browser', name: svc.name, serviceId: svc.id, accountId: 'browser' });
}
async function toggleProvider(p) {
  let svc = SERVICES.find((s) => s.name.toLowerCase() === p.name.toLowerCase())
    || SERVICES.find((s) => s.id === window.presetServiceId(p.name));
  /* v1.1.55: toggle provider yang belum ditambahkan dulu hanya
   * toast "tambahkan dulu" — terlihat seperti toggle rusak.
   * Sekarang layanannya ditambahkan lalu dimatikan, jadi klik
   * toggle selalu mengubah keadaan yang terlihat. */
  if (!svc) {
    await addPresetService(p.name);
    svc = SERVICES.find((s) => s.name.toLowerCase() === p.name.toLowerCase())
      || SERVICES.find((s) => s.id === window.presetServiceId(p.name));
  }
  if (!svc) { toast('Provider ini belum bisa ditambahkan.'); return; }
  const idx = disabledServices.indexOf(svc.id);
  if (idx === -1) {
    disabledServices.push(svc.id);
    logEvent('Provider dimatikan: ' + svc.name);
    toast('"' + svc.name + '" dimatikan — disembunyikan dari dashboard.');
  } else {
    disabledServices.splice(idx, 1);
    logEvent('Provider diaktifkan: ' + svc.name);
    toast('"' + svc.name + '" diaktifkan lagi.');
  }
  /* Render dulu (optimistis) supaya toggle terasa instan —
   * render membaca disabledServices dari memori — baru simpan. */
  /* v1.1.35: toggle kartu juga mengaktifkan/mematikan provider di
   * router (berlaku langsung, tanpa restart router). */
  try {
    const rp = routerProvider(p.name);
    if (rp && rp.supported) {
      const r = await window.istana.routerSetProviderEnabled({ name: p.name, enabled: !disabledServices.includes(svc.id) });
      if (r && r.status) routerStatusCache = r.status;
      logEvent('Router provider ' + (disabledServices.includes(svc.id) ? 'dimatikan: ' : 'diaktifkan: ') + svc.name);
    }
  } catch (e) { /* router belum siap — toggle dashboard tetap jalan */ }
  render();
  renderProvidersPage();
  await persist();
}

/* ---------------- Halaman Providers ---------------- */
/* v1.1.63: panel perintah Providers dibuka DI halaman Providers
 * (bukan Dashboard lagi — Dashboard bersih tanpa Suruh AI). */
function commandProviderPanelHTML() {
  if (typeof commandPanelHTML !== 'function' || typeof commandOpenServiceId === 'undefined' || !commandOpenServiceId) return '';
  return commandPanelHTML('svc:' + commandOpenServiceId);
}
function renderProvidersPage() {
  const el = $('#page-providers');
  if (!el) return;
  let out = provHead('page.providers.title', 'page.providers.sub') + commandProviderPanelHTML();
  for (const section of window.PRESET_SECTIONS) {
    const items = window.PRESET_PROVIDERS.filter((p) => p.section === section);
    if (!items.length) continue;
    const titles = { 'OAuth': 'OAuth Providers', 'Tanpa Biaya': 'Free Providers', 'API Key': 'API Key Providers', 'Kompatibel API Key': 'API Key Compatible Providers' };
    out += '<div class="prov-section"><div class="prov-section-head"><h3 class="prov-section-title">' + esc(titles[section] || section) + ' <span>(' + items.length + ')</span></h3>'
      + '<button type="button" class="prov-test-all" data-prov-act="test-all" data-section="' + esc(section) + '"' + (provTestingSection === section ? ' disabled' : '') + '>▶ ' + esc(t('common.testAll')) + '</button></div>'
      + '<div class="preset-items prov-2col">' + items.map((p) => providerCardHTML(p, true)).join('') + '</div></div>';
  }
  /* Endpoint kompatibel yang sudah disimpan — seksi ini hanya
   * tampil kalau sudah ada endpoint yang disimpan, supaya halaman
   * Providers sama persis seperti foto (4 seksi) saat masih kosong. */
  if (compatConfigs.length) {
    out += '<div class="prov-section"><div class="prov-section-head"><h3 class="prov-section-title">' + esc(t('common.compatTitle')) + ' <span>(' + compatConfigs.length + ')</span></h3></div>'
      + '<p class="prov-note">' + t('providers.compatNote') + '</p>';
    out += '<table class="prov-table"><thead><tr><th>' + esc(t('endpoint.colProvider')) + '</th><th>' + esc(t('endpoint.colBase')) + '</th><th>' + esc(t('endpoint.colStatus')) + '</th><th></th></tr></thead><tbody>'
      + compatConfigs.map((c) => {
        const chip = c.status === 'connected' ? '<span class="prov-chip ok">✓ ' + esc(t('common.connected')) + '</span>'
          : c.status === 'failed' ? '<span class="prov-chip bad">✗ ' + esc(t('common.testFailed')) + '</span>'
          : '<span class="prov-chip idle">' + esc(t('common.untested')) + '</span>';
        return '<tr><td><span class="ep-cell"><span class="logo-tile sm">' + window.logoForService({ name: c.name, custom: true }) + '</span><span><b>' + esc(c.name) + '</b> <span style="color:var(--muted)">(' + esc(c.kind) + ')</span></span></span></td>'
          + '<td class="mono">' + esc(c.baseUrl) + '</td><td>' + chip + (c.lastTested ? '<div style="font-size:11.5px;color:var(--muted)">' + esc(fmtLast(c.lastTested)) + '</div>' : '') + '</td>'
          + '<td style="white-space:nowrap"><button type="button" class="prov-btn" data-prov-act="compat-test" data-id="' + esc(c.id) + '">' + esc(t('common.test')) + '</button> '
          + '<button type="button" class="prov-btn danger" data-prov-act="compat-delete" data-id="' + esc(c.id) + '">' + esc(t('common.delete')) + '</button></td></tr>';
      }).join('') + '</tbody></table>';
    out += '</div>';
  }
  out += '<div class="prov-add-row">'
    + '<button type="button" class="prov-add-btn" data-prov-act="add-compat" data-kind="anthropic">' + esc(t('common.addAnthropic')) + '</button>'
    + '<button type="button" class="prov-add-btn" data-prov-act="add-compat" data-kind="openai">' + esc(t('common.addOpenAI')) + '</button>'
    + '</div>';
  el.innerHTML = out;
  bindCustomLogoFallbacks();
  /* v1.1.35: status router (untuk tombol Hubungkan di kartu) dimuat
   * sekali — setelah ada, kartu di-render ulang dengan statusnya. */
  if (!routerStatusCache && !routerStatusLoading) {
    routerStatusLoading = true;
    refreshRouterStatus().then(() => { routerStatusLoading = false; if (homePage === 'providers') renderProvidersPage(); });
  }
}
async function testAllSection(section) {
  const items = window.PRESET_PROVIDERS.filter((p) => p.section === section);
  if (!items.length || provTestingSection) return;
  provTestingSection = section;
  renderProvidersPage();
  /* Ping paralel (bukan satu-satu): satu seksi selesai dalam
   * ~1× timeout ping, bukan 7× — jauh lebih cepat terasa. */
  const results = await Promise.allSettled(items.map((p) => window.istana.pingProvider(p.url)));
  let okCount = 0;
  results.forEach((settled, i) => {
    const p = items[i];
    const r = settled.status === 'fulfilled' ? settled.value : null;
    if (r && r.ok) {
      provTestResults[p.name] = { ok: true, status: r.status, ms: r.ms };
      okCount += 1;
    } else {
      const err = settled.status === 'rejected' ? settled.reason : (r && r.error);
      provTestResults[p.name] = { ok: false, error: String((err && err.message) || err || '').slice(0, 80) };
    }
  });
  provTestingSection = null;
  if (homePage === 'providers') renderProvidersPage();
  logEvent('Test All ' + section + ': ' + okCount + '/' + items.length + ' ' + t('toast.reachableOf'));
  toast(t('toast.testSummary') + ' ' + section + ': ' + okCount + '/' + items.length + ' ' + t('toast.reachableOf') + '.');
}

/* ---------------- Router AI lokal (v1.1.35) ----------------
 * Status router di-cache di sini (hasil router:getStatus — TANPA
 * token, TANPA API key). Token hanya diminta saat user menekan
 * "Tampilkan token" di panel Endpoint, ditampilkan sekali, dan
 * disembunyikan lagi saat halaman di-render ulang. */
let routerStatusCache = null;
let routerStatusLoading = false;
let routerUsageCache = null;
let routerTokenShown = '';
let routerConnectName = null;

async function refreshRouterStatus() {
  try {
    const r = await window.istana.routerStatus();
    if (r && r.ok !== false) { routerStatusCache = r; return r; }
  } catch (e) { /* router belum siap — cache lama dipakai */ }
  return routerStatusCache;
}
function routerProvider(name) {
  if (!routerStatusCache || !Array.isArray(routerStatusCache.providers)) return null;
  return routerStatusCache.providers.find((p) => p.name === name) || null;
}
async function refreshRouterUsage() {
  try {
    const r = await window.istana.routerUsage();
    if (r && r.ok) { routerUsageCache = r.usage; return r.usage; }
  } catch (e) { /* abaikan */ }
  return routerUsageCache;
}
/* Alasan singkat (satu baris) untuk kartu provider yang tidak
 * didukung router — alasan lengkapnya (supportNote) tampil di kolom
 * Router halaman Endpoint sebagai tooltip + teks. */
function routerShortNote(rp) {
  if (!rp || rp.supported) return '';
  if (rp.format === 'gemini') return t('router.shortGemini');
  if (rp.format === 'speech') return t('router.shortSpeech');
  if (rp.format === 'aws-sigv4') return t('router.shortSigv4');
  if (rp.format === 'free-cli') return t('router.shortFree');
  return t('router.shortOAuth');
}
/* Panel router di atas tabel Endpoint: status + token + ringkasan.
 * Token TIDAK ditampilkan otomatis — hanya setelah "Tampilkan token". */
function routerPanelHTML() {
  const st = routerStatusCache;
  let statusLine, summary;
  if (!st) {
    statusLine = '<span class="router-status">○ ' + (providersLang === 'id' ? 'Memuat status router…' : 'Loading router status…') + '</span>';
    summary = '';
  } else {
    if (st.running) statusLine = '<span class="router-status on">' + esc(t('router.statusOn').replace('{url}', st.url)) + '</span>';
    else if (st.startError) statusLine = '<span class="router-status off">' + esc(t('router.statusError').replace('{error}', st.startError)) + '</span>';
    else if (!st.enabled) statusLine = '<span class="router-status off">' + esc(t('router.statusOff')) + ' — ' + (providersLang === 'id' ? 'dimatikan di Pengaturan' : 'disabled in Settings') + '</span>';
    else statusLine = '<span class="router-status off">' + esc(t('router.statusOff')) + '</span>';
    const supported = (st.providers || []).filter((p) => p.supported);
    const connected = supported.filter((p) => p.hasKey && p.lastStatus === 'connected');
    const models = connected.reduce((n, p) => n + (p.models || []).length, 0);
    summary = connected.length
      ? esc(t('router.summary').replace('{n}', connected.length).replace('{total}', supported.length).replace('{models}', models))
      : esc(t('router.summaryNone'));
  }
  const tokenRow = routerTokenShown
    ? '<div class="router-token-row"><code class="router-token">' + esc(routerTokenShown) + '</code>'
      + '<button type="button" class="prov-btn" data-prov-act="router-copy-token">' + esc(t('common.copy')) + '</button>'
      + '<button type="button" class="prov-btn" data-prov-act="router-regen-token">' + esc(t('router.regenToken')) + '</button>'
      + '<button type="button" class="prov-btn" data-prov-act="router-hide-token">' + esc(t('router.hideToken')) + '</button></div>'
      + '<div class="router-note">' + esc(t('router.tokenNote')) + '</div>'
    : '<div class="router-token-row"><button type="button" class="prov-btn primary" data-prov-act="router-show-token">' + esc(t('router.showToken')) + '</button></div>';
  return '<div class="router-panel" id="routerPanel"><div class="router-panel-head"><b>' + esc(t('router.panelTitle')) + '</b></div>'
    + '<div class="router-status-line">' + statusLine + '</div>'
    + (summary ? '<div class="router-note">' + summary + '</div>' : '')
    + tokenRow + '</div>';
}
/* Sel kolom Router di tabel Endpoint (per provider). */
function routerCellHTML(p) {
  const rp = routerProvider(p.name);
  if (!rp) return '<span class="prov-chip idle">—</span>';
  if (!rp.supported) {
    return '<span class="prov-chip idle">' + esc(t('router.unsupported')) + '</span><br><span class="router-note">' + esc(rp.supportNote) + '</span>';
  }
  if (rp.hasKey && rp.lastStatus === 'connected') {
    if ((rp.models || []).length > 0) return '<span class="prov-chip ok">✓ ' + (rp.models || []).length + ' model</span>';
    return '<span class="prov-chip ok">✓ ' + esc(t('common.connected')) + '</span><br><span class="router-note">' + esc(t('router.noModels')) + '</span>';
  }
  if (rp.hasKey && rp.lastStatus === 'failed') return '<span class="prov-chip bad">✗ ' + esc(t('common.testFailed')) + '</span>';
  return '<span class="prov-chip idle">—</span>';
}
/* Modal Hubungkan router (API key provider): tes dulu, simpan bila
 * upstream menjawab 200 + daftar model. Key tidak pernah disimpan
 * sebagai "terhubung" bila tes gagal. */
function openRouterModal(name) {
  routerConnectName = name;
  const p = window.PRESET_PROVIDERS.find((x) => x.name === name);
  $('#routerModalTitle').textContent = (providersLang === 'id' ? 'Hubungkan ' : 'Connect ') + name;
  $('#routerModalDesc').textContent = providersLang === 'id'
    ? 'API key dipakai router untuk mengirim permintaan ke ' + name + '. Key dites dulu ke server provider, lalu disimpan terenkripsi di PC ini.'
    : 'The router uses the API key to send requests to ' + name + '. The key is tested against the provider server first, then stored encrypted on this PC.';
  $('#fRouterKey').value = '';
  $('#fRouterKey').placeholder = name === 'Anthropic' ? 'sk-ant-...' : 'sk-...';
  $('#routerKeyNote').textContent = p ? (providersLang === 'id' ? 'Konsol provider: ' + p.url : 'Provider console: ' + p.url) : '';
  const res = $('#routerTestResult');
  res.textContent = '';
  res.className = 'compat-test-result';
  $('#routerTestSaveBtn').textContent = t('router.testSave');
  $('#routerCancel').textContent = t('common.cancel');
  $('#routerModalScrim').classList.add('show');
  setTimeout(() => $('#fRouterKey').focus(), 60);
}
function closeRouterModal() { $('#routerModalScrim').classList.remove('show'); routerConnectName = null; }
async function saveRouterKey() {
  const name = routerConnectName;
  const apiKey = $('#fRouterKey').value.trim();
  const res = $('#routerTestResult');
  if (!name) return;
  if (apiKey.length < 8) { toast(providersLang === 'id' ? 'API Key belum diisi.' : 'API Key is missing.'); return; }
  res.textContent = providersLang === 'id' ? 'Mengetes…' : 'Testing…';
  res.className = 'compat-test-result';
  try {
    const r = await window.istana.routerSaveProviderKey({ name, apiKey });
    if (r && r.ok) {
      res.textContent = '✓ ' + t('common.connected') + (r.models && r.models.length ? ' (' + r.models.length + ' model)' : ' — ' + t('router.noModels'));
      res.className = 'compat-test-result ok';
      if (r.routerStatus) routerStatusCache = r.routerStatus;
      logEvent('Router: ' + name + ' tersambung (' + (r.models || []).length + ' model)');
      toast(name + ': ' + t('common.connected'));
      await refreshRouterStatus();
      if (homePage === 'providers') renderProvidersPage();
      else if (homePage === 'endpoint') renderEndpointPage();
      setTimeout(closeRouterModal, 900);
    } else {
      res.textContent = '✗ ' + t('common.testFailed') + (r && r.status ? ' (HTTP ' + r.status + ')' : '') + (r && r.error ? ' — ' + r.error : '');
      res.className = 'compat-test-result bad';
      logEvent('Router: ' + name + ' gagal tersambung' + (r && r.status ? ' (HTTP ' + r.status + ')' : ''));
      await refreshRouterStatus();
    }
  } catch (e) {
    res.textContent = '✗ ' + t('common.testFailed') + ' — ' + String((e && e.message) || e).slice(0, 100);
    res.className = 'compat-test-result bad';
  }
}
/* Seksi Pemakaian Router di halaman Usage (agregat nyata dari log). */
async function fillRouterUsageSlot() {
  const slot = $('#routerUsageSlot');
  if (!slot || homePage !== 'usage') return;
  const u = await refreshRouterUsage();
  if (!u || !u.totalRequests) {
    slot.innerHTML = '<div class="prov-section"><div class="prov-section-head"><h3 class="prov-section-title">' + esc(t('router.usageTitle')) + '</h3></div>'
      + '<p class="prov-note">' + esc(t('router.usageNote')) + '</p><div class="prov-empty">' + esc(t('router.usageEmpty')) + '</div></div>';
    return;
  }
  const rows = Object.entries(u.byProvider || {}).map(([name, p]) => '<tr><td><b>' + esc(name) + '</b></td><td>' + p.requests + '</td><td>' + p.inputTokens + '</td><td>' + p.outputTokens + '</td><td>' + p.errors + '</td><td>' + p.avgLatencyMs + ' ms</td></tr>').join('');
  slot.innerHTML = '<div class="prov-section"><div class="prov-section-head"><h3 class="prov-section-title">' + esc(t('router.usageTitle')) + ' <span>(' + u.totalRequests + ')</span></h3></div>'
    + '<p class="prov-note">' + esc(t('router.usageNote')) + '</p>'
    + '<table class="prov-table"><thead><tr><th>Provider</th><th>' + esc(t('router.colRequests')) + '</th><th>' + esc(t('router.colIn')) + '</th><th>' + esc(t('router.colOut')) + '</th><th>' + esc(t('router.colErrors')) + '</th><th>' + esc(t('router.colLatency')) + '</th></tr></thead><tbody>' + rows + '</tbody></table></div>';
}
/* Pemakaian router untuk satu layanan (kolom Quota Tracker): angka
 * nyata dari log router, atau '—' bila layanan itu bukan provider
 * router / belum pernah dipakai. */
function routerUsageForService(serviceName) {
  if (!routerUsageCache || !routerUsageCache.byProvider) return '—';
  const p = routerUsageCache.byProvider[serviceName];
  if (!p) return '—';
  return p.requests + ' req • ' + p.inputTokens + ' in / ' + p.outputTokens + ' out';
}

/* ---------------- Halaman Endpoint ---------------- */
function renderEndpointPage() {
  const el = $('#page-endpoint');
  if (!el) return;
  let out = provHead('page.endpoint.title', 'page.endpoint.sub');
  out += routerPanelHTML();
  out += '<p class="prov-note">' + t('endpoint.note') + '</p>';
  out += '<table class="prov-table ep-table"><thead><tr><th>' + esc(t('endpoint.colProvider')) + '</th><th>' + esc(t('endpoint.colBase')) + '</th><th>' + esc(t('endpoint.colStatus')) + '</th><th></th><th>' + esc(t('endpoint.colRouter')) + '</th></tr></thead><tbody>';
  for (const p of window.PRESET_PROVIDERS) {
    const base = PROVIDER_ENDPOINTS[p.name] || '';
    const r = provTestResults['ep:' + p.name];
    const status = !r ? '<span class="prov-chip idle">—</span>'
      : (r.routerModels ? '<span class="prov-chip ok">✓ ' + r.routerModels.length + ' model</span>'
      : r.ok ? '<span class="prov-chip ok">✓ ' + esc(t('common.reachable')) + ' (' + r.status + ')</span>'
      : '<span class="prov-chip bad">✗ ' + esc(t('common.noResponse')) + '</span>');
    /* v1.1.29: logo asli tiap provider di kolom Provider — sama
     * seperti kartu Providers (logoForService, aset lokal). */
    const logo = window.logoForService({ name: p.name, slug: p.slug, logo: p.logo || '', custom: true });
    /* v1.1.34: catatan jujur di bawah base URL — Amazon Nova bukan
     * endpoint API-key biasa (butuh AWS SigV4); OpenRouter punya
     * model $0 (daftarnya live di situsnya, tidak di-hardcode
     * di sini karena berubah-ubah). */
    const epNote = p.name === 'Amazon Nova'
      ? '<br><span style="color:var(--muted);font-size:12px">' + esc(t('endpoint.sigv4Note')) + '</span>'
      : p.name === 'OpenRouter'
        ? '<br><span style="color:var(--muted);font-size:12px">' + esc(t('endpoint.freeModelsNote')) + ' <button type="button" style="background:none;border:0;padding:0;color:var(--accent);cursor:pointer;text-decoration:underline;font-size:12px" data-prov-act="open-provider-site" data-name="OpenRouter" data-url="https://openrouter.ai/models">openrouter.ai/models</button></span>'
        : '';
    out += '<tr><td class="ep-cell"><span class="logo-tile sm">' + logo + '</span><b>' + esc(p.name) + '</b></td><td class="mono">' + (base ? esc(base) : esc(t('endpoint.noApi'))) + epNote + '</td><td>' + status + '</td>'
      + '<td><button type="button" class="prov-btn" data-prov-act="test-endpoint" data-name="' + esc(p.name) + '">' + esc(t('common.test')) + '</button></td>'
      + '<td>' + routerCellHTML(p) + '</td></tr>';
  }
  out += '</tbody></table>';
  el.innerHTML = out;
  bindCustomLogoFallbacks();
  /* v1.1.35: status router (panel + kolom Router) dimuat sekali. */
  if (!routerStatusCache && !routerStatusLoading) {
    routerStatusLoading = true;
    refreshRouterStatus().then(() => { routerStatusLoading = false; if (homePage === 'endpoint') renderEndpointPage(); });
  }
}
async function testEndpoint(p) {
  const rp = routerProvider(p.name);
  if (rp && rp.supported && rp.hasKey) {
    /* Provider sudah punya key: tes lewat router + key itu, supaya
     * hasilnya mencerminkan jalur kirim nyata, bukan sekadar ping. */
    const r = await window.istana.routerTestProvider({ name: p.name }).catch((e) => ({ ok: false, error: String((e && e.message) || e).slice(0, 80) }));
    provTestResults['ep:' + p.name] = r && r.ok ? { ok: true, status: r.status, ms: null, routerModels: r.models || [] } : { ok: false, error: (r && r.error) || ('HTTP ' + (r && r.status)) };
    if (homePage === 'endpoint') renderEndpointPage();
    logEvent('Tes router ' + p.name + ': ' + (r && r.ok ? 'tersambung (' + (r.models || []).length + ' model)' : 'gagal'));
    return;
  }
  const url = PROVIDER_ENDPOINTS[p.name] || p.url;
  const r = await window.istana.pingProvider(url).catch((e) => ({ ok: false, error: String((e && e.message) || e).slice(0, 80) }));
  provTestResults['ep:' + p.name] = r && r.ok ? { ok: true, status: r.status, ms: r.ms } : { ok: false, error: (r && r.error) || '' };
  if (homePage === 'endpoint') renderEndpointPage();
  logEvent('Tes endpoint ' + p.name + ': ' + (r && r.ok ? 'terjangkau (' + r.status + ')' : 'tidak merespons'));
}

/* ---------------- Halaman Proxy Pools ---------------- */
function proxyPoolRows() {
  return accounts.filter((a) => {
    if (effectiveProxyOf(a)) return true;
    return connModeOf(a) === 'custom' && a.proxy && a.proxy.host;
  });
}
let poolFreeList = null;
let poolFreeCountry = '';
let poolFreeBusy = false;
function poolCountryOptions(sel) {
  return '<option value="">Semua negara</option>' + countriesByMusePriority().map((c) => '<option value="' + esc(c.code) + '"' + (sel === c.code ? ' selected' : '') + '>' + esc(c.name) + ' (' + esc(c.code) + ')' + museCountryTag(c.code) + '</option>').join('');
}
function renderProxyPoolsPage() {
  const el = $('#page-proxy-pools');
  if (!el) return;
  let out = provHead('page.proxyPools.title', 'page.proxyPools.sub');
  /* v1.5.41: Proxy Pools hanya akun AI + AI agent; akun
   * medsos/marketplace/email/lainnya koneksi langsung dan
   * tidak tampil di sini sama sekali. */
  const poolAccounts = accounts.filter((a) => proxyAllowedForAccount(a));
  if (!poolAccounts.length) {
    out += '<div class="prov-empty">Belum ada akun AI / AI agent. Tambahkan akun AI di Dashboard — nanti akun AI + status proxy-nya muncul di sini. Akun media sosial, marketplace, email, dan layanan lain koneksi langsung tanpa proxy/VPN.</div>';
    el.innerHTML = out; return;
  }
  const counts = { direct: 0, free: 0, custom: 0, vpn: 0, tunnel: 0 };
  poolAccounts.forEach((a) => { counts[connModeOf(a)] = (counts[connModeOf(a)] || 0) + 1; });
  out += '<p class="prov-note"><b>' + poolAccounts.length + ' akun AI / AI agent</b> (media sosial, marketplace, email &amp; layanan lain langsung tanpa proxy/VPN, tidak tampil di sini) — Langsung: ' + counts.direct + ' • Proxy: ' + counts.free + ' • Proxy Sendiri: ' + counts.custom + ' • VPN Sistem: ' + counts.vpn + '. Ganti mode / negara / ON-OFF langsung di sini, tersinkron dengan Edit Akun. VPN Sistem = koneksi langsung lewat aplikasi VPN di Windows (AkunHub tidak punya server VPN sendiri).</p>';
  out += '<table class="prov-table pool-table"><thead><tr><th>Akun</th><th>Mode koneksi</th><th>Negara proxy</th><th>Server / tempat</th><th>Status</th><th></th></tr></thead><tbody>';
  for (const a of poolAccounts) {
    const svc = svcById(a.serviceId);
    const px = effectiveProxyOf(a);
    const mode = connModeOf(a);
    const on = !!px || (mode === 'custom' && a.proxy && a.proxy.enabled);
    const server = px ? (px.type || 'http') + '://' + px.host + ':' + (px.port || '') + ' → ' + ([px.countryName || px.country, px.region].filter(Boolean).join(' — ') || 'negara belum dipilih')
      : mode === 'vpn' ? 'VPN sistem (aplikasi VPN Windows)' : mode === 'custom' && a.proxy && a.proxy.host ? (a.proxy.type || 'http') + '://' + a.proxy.host + ':' + (a.proxy.port || '') + ' (OFF)' : 'Langsung tanpa proxy';
    const poolSt = vpnStateOf(a); const status = poolSt.kind === 'on' ? '<span class="prov-chip ok">ON</span>' : '<span class="prov-chip bad">OFF</span>';
    const modeSel = '<select data-pool-mode="' + esc(a.id) + '">' + [['direct', 'Langsung'], ['free', 'Proxy'], ['custom', 'Proxy Sendiri'], ['vpn', 'VPN Sistem']].map(([v, l]) => '<option value="' + v + '"' + (mode === v ? ' selected' : '') + '>' + l + '</option>').join('') + '</select>';
    out += '<tr><td><span class="ep-cell">' + (svc ? '<span class="logo-tile sm">' + window.logoForService(svc) + '</span>' : '') + '<span><b>' + esc(a.name) + '</b><br><span style="color:var(--muted)">' + esc(svc ? svc.name : a.serviceId) + '</span></span></span></td>'
      + '<td>' + modeSel + '</td>'
      + '<td><select data-pool-country="' + esc(a.id) + '">' + poolCountryOptions(a.freeCountry || '') + '</select></td>'
      + '<td class="mono">' + esc(server) + '</td><td>' + status + '</td>'
      + '<td style="white-space:nowrap"><button type="button" class="prov-toggle' + (on ? ' on' : '') + '" data-prov-act="proxy-toggle" data-acc="' + esc(a.id) + '" aria-label="Toggle proxy ' + esc(a.name) + '"></button> '
      + '<button type="button" class="prov-btn" data-prov-act="pool-edit" data-acc="' + esc(a.id) + '">Edit</button></td></tr>';
  }
  out += '</tbody></table>';
  out += '<h3 class="group-h">Sumber proxy yang sehat</h3>'
    + '<p class="prov-note">Kandidat dari <b>Geonode</b> (data kesehatan: terakhir dicek, latency, uptime; fallback ProxyScrape/GitHub) lalu <b>diuji beneran</b> satu per satu — hanya yang merespons yang tampil sebagai hidup, lengkap negara terdeteksi dari IP keluar + latency terukur. Yang gagal dihitung sebagai gagal, tidak pernah ditampilkan terhubung. Proxy publik bisa lambat/mati kapan saja dan pemiliknya bisa melihat lalu lintas — jangan untuk hal sensitif.</p>'
    + '<div class="group-compose-row"><select id="poolFreeCountry">' + poolCountryOptions(poolFreeCountry) + '</select>'
    + '<button type="button" class="prov-btn primary" data-prov-act="pool-find-free" ' + (poolFreeBusy ? 'disabled' : '') + '>' + (poolFreeBusy ? 'Menguji kandidat…' : 'Cari + uji proxy') + '</button>'
    + (poolFreeList ? '<span>Diuji ' + poolFreeList.tested + ' kandidat — hidup ' + poolFreeList.proxies.length + ', gagal ' + poolFreeList.failed + '.</span>' : '<span>Belum dicari pada sesi ini.</span>') + '</div>';
  if (poolFreeList && poolFreeList.proxies.length) {
    out += '<table class="prov-table pool-table"><thead><tr><th>Proxy hidup (lolos tes)</th><th>Negara</th><th>Latency terukur</th><th>Sumber</th><th>Pasang ke akun</th><th></th></tr></thead><tbody>'
      + poolFreeList.proxies.map((px, i) => '<tr><td class="mono">' + esc(px.host) + ':' + esc(px.port) + '<br><span style="color:var(--muted)">IP keluar ' + esc(px.exitIp || '-') + '</span></td>'
        + '<td>' + esc([px.countryName || px.country, px.region].filter(Boolean).join(' — ') || 'tidak diketahui') + '</td>'
        + '<td>' + esc(px.ms != null ? px.ms + ' ms' : '-') + (px.uptime != null ? '<br><span style="color:var(--muted)">uptime ' + esc(px.uptime) + '%</span>' : '') + '</td>'
        + '<td>' + esc(px.source || '-') + '</td>'
        + '<td><select id="poolInstallAcc-' + i + '">' + poolAccounts.map((a) => '<option value="' + esc(a.id) + '">' + esc(a.name) + '</option>').join('') + '</select></td>'
        + '<td><button type="button" class="prov-btn primary" data-prov-act="pool-install-free" data-idx="' + i + '">Pasang</button></td></tr>').join('')
      + '</tbody></table>';
  } else if (poolFreeList) {
    out += '<div class="prov-empty">Tidak ada kandidat yang lolos tes untuk pilihan negara ini. Coba negara lain atau Semua negara.</div>';
  }
  el.innerHTML = out;
  bindCustomLogoFallbacks();
}
async function poolApplyMode(acc, mode) {
  if (!proxyAllowedForAccount(acc)) return;
  if (mode === 'free') {
    toast(t('toast.searchingFree'));
    setConnDesired(acc, true, 'free', 'bawaan', acc.freeCountry || '', '', { manual: true });
    try {
      const inUsePool = exitIpsInUse(acc.id); const found = await window.istana.findFreeProxy({ serviceId: acc.serviceId, accountId: acc.id, country: acc.freeCountry || '', exclude: inUsePool.hosts, excludeIps: inUsePool.ips });
      if (acc.freeCountry && found.country !== acc.freeCountry) throw new Error('tidak ada kandidat ' + countryNameOf(acc.freeCountry) + ' yang hidup (yang hidup ' + (found.countryName || found.country) + ', tidak dipakai diam-diam)');
      acc.connMode = 'free'; acc.freeProxy = found;
      await persist();
      const stPool = await verifyAccountVpn(acc);
      toast(stPool.kind === 'on' ? t('toast.freeOk') + (found.countryName || '') + ' (IP keluar terverifikasi).' : 'OFF — ' + vpnFailReason(acc) + '.');
    } catch (err) { acc.connMode = 'free'; acc.freeProxy = null; acc.vpnVerify = { status: 'failed', at: Date.now(), wanted: acc.freeCountry || '', reason: cleanNetError(err) }; await persist(); toast(t('toast.freeFail') + (err && err.message ? err.message : '') + ' (pilihan ON tersimpan, dicoba lagi otomatis)'); if (typeof notifyEvent === 'function') notifyEvent('proxy', 'Proxy gagal', 'Tidak ada proxy yang merespons untuk ' + acc.name + ': ' + cleanNetError(err), 'proxy-pools'); renderProxyPoolsPage(); return; }
  } else if (mode === 'custom') {
    acc.connMode = 'custom';
    setConnDesired(acc, true, 'custom', 'bawaan', (acc.proxy && acc.proxy.country) || '', '', { manual: true });
    if (!acc.proxy || !acc.proxy.host) {
      await persist();
      toast(t('toast.needProxy'));
      openModal({ mode: 'edit', service: svcById(acc.serviceId), account: acc });
      return;
    }
    acc.proxy.enabled = true;
  } else if (mode === 'vpn') { acc.connMode = 'vpn'; acc.freeProxy = null; setConnDesired(acc, true, 'vpn', vpnProviderOf(acc), savedPlaceOf(acc).country || '', savedPlaceOf(acc).region || ''); }
  else { acc.connMode = 'direct'; acc.freeProxy = null; setConnDesired(acc, false, 'direct', 'bawaan', '', '', { manual: true }); delete acc.vpnVerify; }
  await persist(); render(); renderTabStrip();
  const openTab = tabs.find((x) => !x.isNewTab && x.accountId === acc.id);
  if (openTab) await window.istana.setProxy({ tabId: openTab.tabId, proxy: effectiveProxyOf(acc) });
  logEvent('Mode koneksi ' + acc.name + ' → ' + acc.connMode);
  if (homePage === 'proxy-pools') renderProxyPoolsPage();
}
async function togglePoolProxy(accId) {
  const acc = accounts.find((a) => a.id === accId);
  if (!acc || !proxyAllowedForAccount(acc)) return;
  const mode = connModeOf(acc);
  if (mode === 'free') {
    acc.connMode = 'direct'; acc.freeProxy = null;
    setConnDesired(acc, false, 'direct', 'bawaan', '', '', { manual: true }); delete acc.vpnVerify;
    await persist(); render(); renderTabStrip();
    const openTab = tabs.find((x) => !x.isNewTab && x.accountId === acc.id);
    if (openTab) await window.istana.setProxy({ tabId: openTab.tabId, proxy: null });
    logEvent('Proxy dimatikan: ' + acc.name);
    toast(t('toast.freeOff'));
  } else if (mode === 'custom') {
    const p = acc.proxy || { enabled: false, type: 'http', host: '', port: '' };
    if (!p.enabled && !p.host) {
      toast(t('toast.needProxy'));
      const svc = svcById(acc.serviceId);
      openModal({ mode: 'edit', service: svc, account: acc });
      return;
    }
    p.enabled = !p.enabled;
    acc.proxy = p;
    if (p.enabled) { acc.connMode = 'custom'; setConnDesired(acc, true, 'custom', 'bawaan', p.country || '', ''); }
    else { acc.connMode = 'direct'; setConnDesired(acc, false, 'direct', 'bawaan', '', '', { manual: true }); delete acc.vpnVerify; }
    await persist(); render(); renderTabStrip();
    const openTab = tabs.find((x) => !x.isNewTab && x.accountId === acc.id);
    if (openTab) await window.istana.setProxy({ tabId: openTab.tabId, proxy: p });
    logEvent('Proxy ' + (p.enabled ? 'dinyalakan' : 'dimatikan') + ': ' + acc.name);
    toast(p.enabled ? t('toast.proxyOn') : t('toast.proxyOff'));
  } else {
    /* Akun tanpa proxy: coba nyalakan proxy (sama seperti menu •••). */
    toast(t('toast.searchingFree'));
    setConnDesired(acc, true, 'free', 'bawaan', acc.freeCountry || '', '', { manual: true });
    try {
      const inUsePool = exitIpsInUse(acc.id); const found = await window.istana.findFreeProxy({ serviceId: acc.serviceId, accountId: acc.id, country: acc.freeCountry || '', exclude: inUsePool.hosts, excludeIps: inUsePool.ips });
      if (acc.freeCountry && found.country !== acc.freeCountry) throw new Error('tidak ada kandidat ' + countryNameOf(acc.freeCountry) + ' yang hidup (yang hidup ' + (found.countryName || found.country) + ', tidak dipakai diam-diam)');
      acc.connMode = 'free'; acc.freeProxy = found;
      await persist(); render(); renderTabStrip();
      const openTab = tabs.find((x) => !x.isNewTab && x.accountId === acc.id);
      if (openTab) await window.istana.setProxy({ tabId: openTab.tabId, proxy: effectiveProxyOf(acc) });
      const stPool2 = await verifyAccountVpn(acc);
      logEvent('Proxy ' + (stPool2.kind === 'on' ? 'aktif terverifikasi' : 'belum terbukti') + ': ' + acc.name + ' → ' + (found.countryName || ''));
      toast(stPool2.kind === 'on' ? t('toast.freeOk') + (found.countryName || '') + (found.region ? ' — ' + found.region : '') + ' (IP keluar terverifikasi).' : 'OFF — ' + vpnFailReason(acc) + '.');
    } catch (err) {
      acc.connMode = 'free'; acc.freeProxy = null;
      acc.vpnVerify = { status: 'failed', at: Date.now(), wanted: acc.freeCountry || '', reason: cleanNetError(err) };
      await persist(); render(); renderTabStrip();
      logEvent('Proxy gagal: ' + acc.name);
      if (typeof notifyEvent === 'function') notifyEvent('proxy', 'Proxy gagal', 'Tidak ada proxy yang merespons untuk ' + acc.name + ': ' + cleanNetError(err), 'proxy-pools');
      toast(t('toast.freeFail') + (err && err.message ? err.message : 'tidak ada yang merespons'));
    }
  }
  if (homePage === 'proxy-pools') renderProxyPoolsPage();
}

/* ---------------- Halaman Combos ---------------- */
function renderCombosPage() {
  const el = $('#page-combos');
  if (!el) return;
  let out = provHead('page.combos.title', 'page.combos.sub');
  out += '<p><button type="button" class="prov-add-btn" data-prov-act="combo-new">' + esc(t('common.createCombo')) + '</button></p>';
  out += '<div id="comboFormSlot"></div>';
  if (comboEditingId) out += comboFormHTML();
  if (!combos.length) {
    out += '<div class="prov-empty">' + esc(t('combos.empty')) + '</div>';
  } else {
    out += combos.map((c) => {
      const chips = c.serviceIds.map((id) => { const s = svcById(id); return s ? '<span class="combo-svc"><span class="logo-tile xs">' + window.logoForService(s) + '</span>' + esc(s.name) + '</span>' : '<span class="combo-svc">' + esc(id) + '</span>'; }).join('');
      return '<div class="prov-setting-row"><div class="prov-setting-text"><b>' + esc(c.name) + '</b><span>' + c.serviceIds.length + ' ' + esc(t('combos.services')) + '</span><span class="combo-svcs">' + chips + '</span></div>'
        + '<button type="button" class="prov-btn primary" data-prov-act="combo-open" data-id="' + esc(c.id) + '">' + esc(t('combos.open')) + '</button>'
        + '<button type="button" class="prov-btn" data-prov-act="combo-edit" data-id="' + esc(c.id) + '">' + esc(t('common.edit')) + '</button>'
        + '<button type="button" class="prov-btn danger" data-prov-act="combo-delete" data-id="' + esc(c.id) + '">' + esc(t('common.delete')) + '</button></div>';
    }).join('');
  }
  el.innerHTML = out;
  bindCustomLogoFallbacks();
}
function comboFormHTML() {
  const editing = combos.find((c) => c.id === comboEditingId);
  const sel = editing ? editing.serviceIds : [];
  return '<div class="prov-form"><label for="fComboName">' + esc(t('common.createCombo').replace('+ ', '')) + '</label>'
    + '<input type="text" id="fComboName" placeholder="' + esc(t('combos.namePh')) + '" value="' + esc(editing ? editing.name : '') + '" />'
    + '<label>' + esc(t('combos.pick')) + '</label><div class="prov-checks">'
    + SERVICES.map((s) => '<label class="prov-check' + (sel.includes(s.id) ? ' on' : '') + '"><input type="checkbox" data-combo-svc="' + esc(s.id) + '"' + (sel.includes(s.id) ? ' checked' : '') + ' /><span class="logo-tile xs">' + window.logoForService(s) + '</span> ' + esc(s.name) + '</label>').join('')
    + '</div><div style="margin-top:12px;display:flex;gap:10px"><button type="button" class="prov-btn primary" data-prov-act="combo-save">' + esc(t('common.save')) + '</button>'
    + '<button type="button" class="prov-btn" data-prov-act="combo-cancel">' + esc(t('common.cancel')) + '</button></div></div>';
}
async function saveCombo() {
  const name = ($('#fComboName') || {}).value ? $('#fComboName').value.trim() : '';
  if (!name) { toast(providersLang === 'id' ? 'Isi nama combo dulu.' : 'Enter a combo name first.'); return; }
  const ids = [...document.querySelectorAll('[data-combo-svc]:checked')].map((el) => el.dataset.comboSvc);
  if (!ids.length) { toast(providersLang === 'id' ? 'Pilih minimal 1 layanan.' : 'Pick at least 1 service.'); return; }
  if (comboEditingId && comboEditingId !== 'new') {
    const c = combos.find((x) => x.id === comboEditingId);
    if (c) { c.name = name; c.serviceIds = ids; }
  } else {
    combos.push({ id: 'combo-' + Date.now(), name, serviceIds: ids });
  }
  comboEditingId = null;
  await persist();
  logEvent('Combo disimpan: ' + name + ' (' + ids.length + ' layanan)');
  toast(t('toast.comboSaved'));
  renderCombosPage();
}
async function openCombo(id) {
  const c = combos.find((x) => x.id === id);
  if (!c) return;
  for (const sid of c.serviceIds) {
    const svc = svcById(sid);
    if (!svc) continue;
    const list = accounts.filter((a) => a.serviceId === sid);
    if (list.length > 0) await openAccount(list[0]);
    else await openBrowserTabInternal({ url: svc.url, partition: 'persist:browser', name: svc.name, serviceId: sid, accountId: 'browser' });
  }
  logEvent('Combo dibuka: ' + c.name);
  toast(t('toast.comboOpened') + ' ' + c.name);
}

/* ---------------- Halaman Usage ---------------- */
function renderUsagePage() {
  const el = $('#page-usage');
  if (!el) return;
  const withAcc = SERVICES.filter((s) => accounts.some((a) => a.serviceId === s.id)).length;
  const byTab = (tab) => accounts.filter((a) => { const s = svcById(a.serviceId); return s && s.tab === tab; }).length;
  let out = provHead('page.usage.title', 'page.usage.sub');
  out += '<p class="prov-note">' + t('usage.note') + '</p>';
  out += '<div class="prov-stat-grid">'
    + '<div class="prov-stat"><b>' + SERVICES.length + '</b><span>' + esc(t('usage.totalServices')) + '</span></div>'
    + '<div class="prov-stat"><b>' + accounts.length + '</b><span>' + esc(t('usage.totalAccounts')) + '</span></div>'
    + '<div class="prov-stat"><b>' + accounts.filter((a) => a.fav).length + '</b><span>' + esc(t('usage.favs')) + '</span></div>'
    + '<div class="prov-stat"><b>' + withAcc + '</b><span>' + esc(t('usage.withAccounts')) + '</span></div>'
    + '<div class="prov-stat"><b>' + byTab('ai') + '</b><span>' + esc(t('usage.catAI')) + '</span></div>'
    + '<div class="prov-stat"><b>' + byTab('sosial') + '</b><span>' + esc(t('usage.catSosial')) + '</span></div>'
    + '<div class="prov-stat"><b>' + byTab('akun') + '</b><span>' + esc(t('usage.catAkun')) + '</span></div>'
    + '</div>';
  out += '<table class="prov-table"><thead><tr><th>' + esc(t('usage.colService')) + '</th><th>' + esc(t('usage.colCat')) + '</th><th>' + esc(t('usage.colCount')) + '</th></tr></thead><tbody>'
    + SERVICES.map((s) => {
      const n = accounts.filter((a) => a.serviceId === s.id).length;
      const cat = s.tab === 'ai' ? t('usage.catAI') : s.tab === 'sosial' ? t('usage.catSosial') : t('usage.catAkun');
      return '<tr><td><span class="ep-cell"><span class="logo-tile sm">' + window.logoForService(s) + '</span><b>' + esc(s.name) + '</b></span></td><td>' + esc(cat) + '</td><td>' + n + '</td></tr>';
    }).join('') + '</tbody></table>';
  out += '<div id="routerUsageSlot"><p class="prov-note">' + esc(providersLang === 'id' ? 'Memuat pemakaian router…' : 'Loading router usage…') + '</p></div>';
  el.innerHTML = out;
  bindCustomLogoFallbacks();
  /* v1.1.35: seksi Pemakaian Router (agregat nyata dari log router). */
  fillRouterUsageSlot();
}

/* ---------------- Halaman Quota Tracker ---------------- */
function renderQuotaPage() {
  const el = $('#page-quota');
  if (!el) return;
  let out = provHead('page.quota.title', 'page.quota.sub');
  out += '<p class="prov-note">' + t('quota.note') + '</p>';
  if (!accounts.length) {
    out += '<div class="prov-empty">—</div>';
  } else {
    out += '<table class="prov-table"><thead><tr><th>' + esc(t('quota.colAccount')) + '</th><th>' + esc(t('quota.colService')) + '</th><th>' + esc(t('quota.colEmail')) + '</th><th>' + esc(t('router.quotaCol')) + '</th><th></th></tr></thead><tbody>'
      + accounts.map((a) => {
        const s = svcById(a.serviceId);
        return '<tr><td><b>' + esc(a.name) + '</b></td><td><span class="ep-cell">' + (s ? '<span class="logo-tile sm">' + window.logoForService(s) + '</span>' : '') + '<b>' + esc(s ? s.name : a.serviceId) + '</b></span></td><td>' + esc(a.email || '—') + '</td>'
          + '<td>' + esc(routerUsageForService(s ? s.name : '')) + '</td>'
          + '<td><button type="button" class="prov-btn" data-prov-act="open-provider-site" data-name="' + esc(s ? s.name : '') + '" data-url="' + esc(s ? s.url : '') + '">' + esc(t('common.openSite')) + '</button></td></tr>';
      }).join('') + '</tbody></table>';
  }
  el.innerHTML = out;
  bindCustomLogoFallbacks();
  /* v1.1.35: kolom Pemakaian router diisi dari log router (bila ada). */
  if (!routerUsageCache) {
    refreshRouterUsage().then(() => { if (homePage === 'quota') renderQuotaPage(); });
  }
}

/* ---------------- Halaman Tanpa Biaya + Berbayar (v1.1.34) ----------------
 * Dua menu pilihan versi tanpa biaya dan berbayar — saling bertautan
 * (tombol "Lihat Berbayar" / "Lihat Tanpa Biaya" adalah cara user
 * berpindah versi; tidak ada saklar status palsu). Semua item
 * berfungsi nyata: kartu provider membuka layanan aslinya,
 * Hubungkan memakai alur endpoint kompatibel yang sudah ada
 * (nama + base URL + API key, tes nyata, kunci terenkripsi),
 * daftar model $0 OpenRouter tidak di-hardcode — tautan live
 * ke situsnya. Tanpa status/kuota/kredit palsu: sisa kuota atau
 * kredit yang tidak bisa dibaca AkunHub dikatakan apa adanya. */
function renderTanpaBiayaPage() {
  const el = $('#page-tanpa-biaya');
  if (!el) return;
  const cards = (names) => window.PRESET_PROVIDERS.filter((p) => names.includes(p.name)).map((p) => providerCardHTML(p)).join('');
  let out = provHead('page.tanpaBiaya.title', 'page.tanpaBiaya.sub') + commandProviderPanelHTML();
  out += '<p class="prov-note">' + esc(t('tanpaBiaya.note')) + '</p>';
  /* Provider Tanpa Biaya — kartu yang sama seperti Providers (klik = buka). */
  out += '<div class="prov-section"><div class="prov-section-head"><h3 class="prov-section-title">' + esc(t('tanpaBiaya.secProviders')) + ' <span>(4)</span></h3></div>'
    + '<div class="preset-items prov-2col">' + cards(['iFlow AI', 'Qwen Code', 'Gemini CLI', 'Kiro AI']) + '</div></div>';
  /* OpenRouter model $0 — daftarnya live di situsnya. */
  out += '<div class="prov-section"><div class="prov-section-head"><h3 class="prov-section-title">' + esc(t('tanpaBiaya.secOpenRouter')) + '</h3></div>'
    + '<p class="prov-note">' + esc(t('endpoint.freeModelsNote')) + '</p>'
    + '<div class="prov-add-row">'
    + '<button type="button" class="prov-add-btn" data-prov-act="open-provider-site" data-name="OpenRouter" data-url="https://openrouter.ai/models">' + esc(providersLang === 'id' ? 'Lihat daftar model $0' : 'See the $0 model list') + '</button>'
    + '<button type="button" class="prov-btn" data-prov-act="compat-add-preset" data-name="OpenRouter">' + esc(t('berbayar.connect')) + ' OpenRouter</button>'
    + '</div></div>';
  /* Alat OAuth/CLI — dipakai dengan akun sendiri. */
  out += '<div class="prov-section"><div class="prov-section-head"><h3 class="prov-section-title">' + esc(t('tanpaBiaya.secTools')) + '</h3></div>'
    + '<p class="prov-note">' + esc(t('tanpaBiaya.toolsNote')) + '</p>'
    + '<div class="preset-items prov-2col">' + cards(['Claude Code', 'Antigravity', 'OpenAI Codex', 'GitHub Copilot', 'Cursor IDE', 'Kilo Code', 'Cline']) + '</div></div>';
  /* Tautan ke Berbayar — inilah cara berpindah versi. */
  out += '<div class="prov-add-row"><button type="button" class="prov-add-btn" data-prov-act="goto-page" data-page="berbayar">' + esc(t('tanpaBiaya.toPaid')) + '</button></div>';
  el.innerHTML = out;
  bindCustomLogoFallbacks();
}
function renderBerbayarPage() {
  const el = $('#page-berbayar');
  if (!el) return;
  let out = provHead('page.berbayar.title', 'page.berbayar.sub') + commandProviderPanelHTML();
  out += '<p class="prov-note">' + esc(t('berbayar.note')) + '</p>';
  const items = window.PRESET_PROVIDERS.filter((p) => p.section === 'API Key');
  out += '<table class="prov-table"><thead><tr><th>' + esc(t('berbayar.colProvider')) + '</th><th>' + esc(t('berbayar.colBase')) + '</th><th>' + esc(t('berbayar.colStatus')) + '</th><th></th></tr></thead><tbody>';
  for (const p of items) {
    const base = PROVIDER_ENDPOINTS[p.name] || '';
    const logo = window.logoForService({ name: p.name, slug: p.slug, logo: p.logo || '', custom: true });
    /* Status nyata dari store: hanya Terhubung kalau endpoint
     * kompatibel dengan nama ini pernah lolos tes nyata. */
    const conn = compatConfigs.find((c) => c.name.toLowerCase() === p.name.toLowerCase());
    const chip = !conn ? '<span class="prov-chip idle">' + esc(t('berbayar.notConnected')) + '</span>'
      : conn.status === 'connected' ? '<span class="prov-chip ok">✓ ' + esc(t('common.connected')) + '</span>'
      : conn.status === 'failed' ? '<span class="prov-chip bad">✗ ' + esc(t('common.testFailed')) + '</span>'
      : '<span class="prov-chip idle">' + esc(t('common.untested')) + '</span>';
    out += '<tr><td><span class="ep-cell"><span class="logo-tile sm">' + logo + '</span><b>' + esc(p.name) + '</b></span></td><td class="mono">' + (base ? esc(base) : esc(t('endpoint.noApi'))) + '</td><td>' + chip + '</td>'
      + '<td><button type="button" class="prov-btn" data-prov-act="compat-add-preset" data-name="' + esc(p.name) + '">' + esc(t('berbayar.connect')) + '</button></td></tr>';
  }
  out += '</tbody></table>';
  /* Tautan ke Tanpa Biaya — inilah cara berpindah versi. */
  out += '<div class="prov-add-row"><button type="button" class="prov-add-btn" data-prov-act="goto-page" data-page="tanpa-biaya">' + esc(t('berbayar.toFree')) + '</button></div>';
  el.innerHTML = out;
  bindCustomLogoFallbacks();
}

/* ---------------- Halaman MITM ---------------- */
function renderMitmPage() {
  const el = $('#page-mitm');
  if (!el) return;
  el.innerHTML = provHead('page.mitm.title', 'page.mitm.sub')
    + '<p class="prov-note">' + t('mitm.note1') + '</p>'
    + '<p class="prov-note">' + t('mitm.note2') + '</p>';
}

/* ---------------- Halaman CLI Tools ---------------- */
let cliDetectCache = null;
let cliFolder = '';
let cliUseRouter = true;
function renderCliPage() {
  const el = $('#page-cli');
  if (!el) return;
  let out = provHead('page.cli.title', 'page.cli.sub');
  out += '<p class="prov-note">' + t('cli.note') + '</p>';
  out += '<div class="group-compose-row"><button type="button" class="prov-btn primary" data-prov-act="cli-detect">Deteksi ulang tool terpasang</button>'
    + '<span>Folder proyek:</span><span class="prov-code">' + esc(cliFolder || '(belum dipilih)') + '</span>'
    + '<button type="button" class="prov-btn" data-prov-act="cli-pick-folder">Pilih folder</button>'
    + '<label class="group-toggle"><input type="checkbox" id="cliRouter"' + (cliUseRouter ? ' checked' : '') + '> Claude Code/Codex lewat router lokal 127.0.0.1:8317</label></div>';
  const statusOf = (name) => (cliDetectCache || []).find((d) => d.name === name);
  out += '<table class="prov-table cli-table"><thead><tr><th>' + esc(t('cli.colTool')) + '</th><th>Status</th><th>' + esc(t('cli.colCmd')) + '</th><th></th></tr></thead><tbody>'
    + CLI_TOOLS.map((c) => {
      const d = statusOf(c.name);
      const status = !cliDetectCache ? '<span class="preset-status">memeriksa…</span>'
        : d && d.status === 'installed' ? '<span class="preset-status test-ok">✓ Terpasang — ' + esc(d.version) + '</span>'
        : d && d.status === 'missing' ? '<span class="preset-status test-fail">Belum terpasang</span>'
        : '<span class="preset-status" title="' + esc((d && d.error) || '') + '">Tidak bisa dicek' + (d && d.error ? ' — ' + esc(d.error) : '') + '</span>';
      const hasCmd = !c.cmd.startsWith('—');
      return '<tr><td><span class="ep-cell"><span class="logo-tile sm">' + (c.name === 'Open Interpreter' ? agentIconSVG('terminal', '#8b9bb4') : window.logoForService({ name: c.name, custom: true })) + '</span><b>' + esc(c.name) + '</b></span></td>'
        + '<td>' + status + '</td>'
        + '<td>' + (hasCmd ? '<span class="prov-code">' + esc(c.cmd) + '</span>' : esc(c.cmd)) + '</td>'
        + '<td style="white-space:nowrap">'
        + (hasCmd ? '<button type="button" class="prov-btn" data-prov-act="cli-install" data-name="' + esc(c.name) + '">Install</button> ' : '')
        + '<button type="button" class="prov-btn" data-prov-act="cli-run" data-name="' + esc(c.name) + '">Jalankan</button> '
        + (hasCmd ? '<button type="button" class="prov-btn" data-prov-act="cli-copy" data-cmd="' + esc(c.cmd) + '">' + esc(t('common.copy')) + '</button> ' : '')
        + '<button type="button" class="prov-btn" data-prov-act="cli-docs" data-url="' + esc(c.docs) + '">' + esc(t('common.docs')) + '</button></td></tr>';
    }).join('')
    + '</tbody></table>';
  el.innerHTML = out;
  bindCustomLogoFallbacks();
  if (!cliDetectCache && window.istana.cliDetect) {
    window.istana.cliDetect().then((r) => { cliDetectCache = (r && r.tools) || []; if (homePage === 'cli') renderCliPage(); })
      .catch(() => { cliDetectCache = []; if (homePage === 'cli') renderCliPage(); });
  }
}
async function copyText(text) {
  try {
    if (navigator.clipboard && navigator.clipboard.writeText) { await navigator.clipboard.writeText(text); return true; }
  } catch (e) { /* fallback */ }
  try {
    const ta = document.createElement('textarea');
    ta.value = text; ta.style.position = 'fixed'; ta.style.opacity = '0';
    document.body.appendChild(ta); ta.select();
    const ok = document.execCommand('copy');
    ta.remove();
    return ok;
  } catch (e) { return false; }
}

/* ---------------- Halaman Console Log ---------------- */
function renderLogPage() {
  const el = $('#page-log');
  if (!el) return;
  let out = provHead('page.log.title', 'page.log.sub');
  out += '<p><button type="button" class="prov-btn" data-prov-act="log-clear">' + esc(t('common.clear')) + '</button></p>';
  out += '<p class="prov-note">' + t('log.note') + '</p>';
  if (!APP_LOG.length) {
    out += '<div class="prov-empty">' + esc(t('log.empty')) + '</div>';
  } else {
    const locale = providersLang === 'id' ? 'id-ID' : 'en-US';
    out += '<div class="prov-log">' + [...APP_LOG].reverse().map((e) => {
      let time = e.t;
      try { time = new Date(e.t).toLocaleTimeString(locale, { hour: '2-digit', minute: '2-digit', second: '2-digit' }); } catch (err) { /* pakai mentah */ }
      return '<div class="prov-log-row"><span class="prov-log-time">' + esc(time) + '</span><span>' + esc(e.msg) + '</span></div>';
    }).join('') + '</div>';
  }
  el.innerHTML = out;
}

/* ---------------- Halaman AI Agent (v1.1.32) ---------------- */
/* Diagram agen dari data window.AGENTS (renderer/agents.js). Status
 * dihitung dari store — jumlah akun yang benar-benar ada; tidak ada
 * status "Terhubung" manual. Membuka akun TIDAK lewat sini: halaman
 * agen adalah menu utama (sidebar tetap ada); membuka akun/layanan
 * tetap memakai tampilan Chrome-like biasa tanpa sidebar. */
let currentAgent = 'n8n';
function agentAccountCount(names) {
  let n = 0;
  for (const nm of names || []) {
    const svc = SERVICES.find((s) => s.name.toLowerCase() === String(nm).toLowerCase());
    if (svc) n += accounts.filter((a) => a.serviceId === svc.id).length;
  }
  return n;
}
function agentServiceByNames(names) {
  for (const nm of names || []) {
    const svc = SERVICES.find((s) => s.name.toLowerCase() === String(nm).toLowerCase());
    if (svc) return svc;
  }
  return null;
}
function agentIconSVG(icon, color) {
  const paths = {
    brain: '<path fill="rgba(192,132,252,.18)" d="M12 4.4c-1-.9-2.6-.8-3.5.3-1.5.3-2.6 1.6-2.4 3.1C4.9 8.7 4.5 10.4 5.3 11.7c-.8 1.3-.3 3 1 3.7.1 1.7 1.5 2.9 3.1 2.7.8.8 1.7 1 2.6.7z"/><path fill="rgba(192,132,252,.18)" d="M12 4.4c1-.9 2.6-.8 3.5.3 1.5.3 2.6 1.6 2.4 3.1 1.2.9 1.6 2.6.8 3.9.8 1.3.3 3-1 3.7-.1 1.7-1.5 2.9-3.1 2.7-.8.8-1.7 1-2.6.7z"/><path d="M8.7 7.3c.9-.4 1.9.2 2 1.1M7.2 10.8c.9-.6 2.1-.2 2.4.8M8.7 14.4c.8-.5 1.9-.1 2.1.8M15.3 7.3c-.9-.4-1.9.2-2 1.1M16.8 10.8c-.9-.6-2.1-.2-2.4.8M15.3 14.4c-.8-.5-1.9-.1-2.1.8"/><circle cx="10.7" cy="8.6" r=".55" fill="currentColor" stroke="none"/><circle cx="13.3" cy="8.6" r=".55" fill="currentColor" stroke="none"/><circle cx="9.7" cy="11.8" r=".55" fill="currentColor" stroke="none"/><circle cx="14.3" cy="11.8" r=".55" fill="currentColor" stroke="none"/>',
    tools: '<path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z"/>',
    vector: '<ellipse cx="12" cy="5.5" rx="7" ry="2.8"/><path d="M5 5.5v13c0 1.6 3.1 2.8 7 2.8s7-1.2 7-2.8v-13"/><path d="M5 12c0 1.6 3.1 2.8 7 2.8s7-1.2 7-2.8"/>',
    database: '<ellipse cx="12" cy="5.5" rx="7" ry="2.8"/><path d="M5 5.5v13c0 1.6 3.1 2.8 7 2.8s7-1.2 7-2.8v-13"/><path d="M5 12c0 1.6 3.1 2.8 7 2.8s7-1.2 7-2.8"/>',
    gear: '<circle cx="12" cy="12" r="3.2"/><path d="M12 2.8v3M12 18.2v3M2.8 12h3M18.2 12h3M5.5 5.5l2.1 2.1M16.4 16.4l2.1 2.1M18.5 5.5l-2.1 2.1M7.6 16.4l-2.1 2.1"/>',
    doc: '<path d="M6 2.5h8l4 4v15H6z"/><path d="M14 2.5v4h4"/><path d="M9 12h6M9 16h6"/>',
    file: '<path d="M6 2.5h8l4 4v15H6z"/><path d="M14 2.5v4h4"/><path d="M9 12h6M9 16h6"/>',
    terminal: '<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M7 9l3 3-3 3M12 15h5"/>',
    git: '<circle cx="6" cy="6" r="2.4"/><circle cx="6" cy="18" r="2.4"/><circle cx="18" cy="7" r="2.4"/><path d="M6 8.4v7.2M18 9.4c0 4.2-6 3.4-9.5 6"/>',
    mcp: '<path d="M9 7V3.5M15 7V3.5M7 7h10v4a5 5 0 0 1-10 0zM12 16v5"/>',
    browser: '<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M3 9h18"/><path d="M6.2 6.5h.01M9.2 6.5h.01"/>',
    editor: '<path d="M4 20l1-4L16.5 4.5a2.1 2.1 0 0 1 3 3L8 19z"/><path d="M13.5 6.5l3 3"/>',
    shield: '<path d="M12 3l8 3v6c0 4.5-3.2 8-8 9-4.8-1-8-4.5-8-9V6z"/>',
    bolt: '<path d="M13 2.5L4.5 14H11l-1 7.5L18.5 10H12z"/>',
    chart: '<path d="M4 20V10M10 20V4M16 20v-7M3 20h18"/>',
    check: '<circle cx="12" cy="12" r="9"/><path d="M8 12.5l2.5 2.5L16 9.5"/>',
    send: '<path d="M21 3L10.5 13.5M21 3l-7 18-3.5-7.5L3 10z"/>',
    search: '<circle cx="11" cy="11" r="6.5"/><path d="M16 16l4.5 4.5"/>',
    router: '<rect x="3" y="13" width="18" height="7" rx="2"/><path d="M7 16.5h.01M11 16.5h.01M6 13V9M12 13V6M18 13V9"/><circle cx="6" cy="7" r="1.6"/><circle cx="12" cy="4.5" r="1.6"/><circle cx="18" cy="7" r="1.6"/>',
    globe: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c2.7 2.6 4 5.7 4 9s-1.3 6.4-4 9c-2.7-2.6-4-5.7-4-9s1.3-6.4 4-9z"/>',
  };
  const d = paths[icon] || paths.doc;
  return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" style="color:' + (color || '#8b9bb4') + '" aria-hidden="true">' + d + '</svg>';
}
function agentLogoHTML(logo) {
  if (!logo) return '';
  if (logo.kind === 'openai') {
    /* Knot OpenAI teal #10a37f (hijau merek OpenAI, seperti di foto
     * n8n) — path resmi P.openai. Varian putih untuk kartu ChatGPT
     * di hub Codex (knot putih di kartu gelap = rendering resmi
     * mode gelap OpenAI). */
    if (window.P && window.P.openai) {
      return '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="' + window.P.openai + '" fill="' + (logo.white ? '#fff' : '#10a37f') + '"/></svg>';
    }
    return '<img src="assets/providers/openai.svg" class="agent-invert" alt="OpenAI" loading="lazy" decoding="async" />';
  }
  if (logo.kind === 'chrome') return window.logoSVG('chrome');
  if (logo.kind === 'claude') return '<img src="assets/claude.svg" alt="Claude" loading="lazy" decoding="async" />';
  if (logo.kind === 'gemini') return '<img src="assets/gemini.png" alt="Gemini" loading="lazy" decoding="async" />';
  if (logo.kind === 'file') return '<img src="' + esc(logo.src) + '" alt=""' + (logo.invert ? ' class="agent-invert"' : '') + ' />';
  if (logo.kind === 'generic') return agentIconSVG(logo.icon || 'doc', '#8b9bb4');
  return '';
}
/* v1.1.33: mata robot berkedip — dua "kelopak" (ellipse warna visor
 * #171233) di atas tiap mata, dianimasikan scaleY lewat keyframes CSS
 * (agentBlink, ~4,5 detik, tanpa JS). Saat terbuka kelopaknya
 * scaleY(0) sehingga foto user terlihat utuh tanpa perubahan.
 * v1.1.36: foto di-crop persegi 300x300 (crop 150x150 di x=112,y=9
 * dari foto user 337x162, upscale Lanczos) — kepala besar memenuhi
 * lingkaran. Mata terukur di file crop: kiri (40.9%, 61.5%), kanan
 * (60.1%, 61.5%), ukuran mata 9.3%; kelopak 11% → left/top =
 * pusat mata dikurangi 5.5%. */
function agentRobotHTML(a) {
  /* v1.1.51: desain final user — robot persis foto referensi
   * (kepala bulat putih-lavender, kuping ungu, antena bola, wajah
   * gelap, mata cyan berkedip) TANPA mulut dan TANPA logo di dahi.
   * Aset robot-agent.png sendiri memang tanpa mulut (mulut dulu
   * overlay SVG, kini dihapus). Logo asli agent ada di BAWAH robot
   * (agentCenterLogoHTML), nama + AI AGENT tetap di dalam lingkar.
   * Mata terukur (40.9%/60.1%, 61.5%); kelopak 13%. */
  return '<span class="agent-robot-img"><img src="assets/robot-agent.png" alt="Robot ' + esc(a ? a.name : '') + ' AI Agent" />'
    + '<span class="agent-blink" style="left:33.4%;top:54.0%"></span>'
    + '<span class="agent-blink" style="left:52.6%;top:54.0%"></span></span>';
}
function agentCenterLogoHTML(a) {
  /* v1.1.51: logo ASLI agent agak besar di bawah robot, ubin bersih
   * sesuai audit v1.1.50: ikon full-bleed (Manus/Browser Use/
   * OpenClaw/AutoGen) ubin transparan supaya sudutnya tidak putih;
   * logo terang (LangGraph/OpenHands, foreheadDark lama) ubin
   * gelap; sisanya ubin putih membulat. Warna brand tidak diubah.
   * Open Interpreter tidak punya logo asli: ikon terminal generik. */
  const c = (a && a.center) || {};
  if (!c.logo) return '<span class="agent-center-logo on-dark agent-generic">' + agentIconSVG(c.icon || 'terminal', '#7dd3fc') + '</span>';
  const file = c.logo.split('/').pop();
  const fullBleed = { 'manus.svg': 1, 'browseruse.png': 1, 'openclaw.jpg': 1, 'autogen.svg': 1, 'openhands.svg': 1 }[file];
  const cls = fullBleed ? ' full' : c.foreheadDark ? ' on-dark' : ' on-white';
  return '<span class="agent-center-logo' + cls + '"><img src="' + esc(c.logo) + '" alt="' + esc(a.name) + '" /></span>';
}
function miniRobotHTML() {
  /* v1.1.36: robot KECIL di tombol agen (kartu Providers + tile n8n
   * Dashboard) — gambar robot mini ASLI dari gambar yang dikirim
   * user (renderer/assets/robot-agent-mini.png, 217x202, TIDAK
   * digambar ulang; v1.1.40 latar gelap gambar dihilangkan jadi
   * transparan atas permintaan user — robotnya sendiri utuh):
   * kepala putih-ungu, dua mata cyan di visor gelap.
   * Mata TERUKUR di file: kiri 43.3%, kanan 59.1%, y 60.5%
   * (mata 17px ≈ 7.8%). v1.1.39: kelopak diperbesar 16%x14%
   * + kedip lebih lama supaya JELAS terlihat di tombol 26-30px
   * (user: di layarnya tidak kelihatan berkedip), posisi =
   * pusat mata − setengah kelopak (35.3%/51.1% × 53.5%); warna
   * kelopak #171233 = warna visor, jadi saat menutup, mata tampak
   * berkedip. JANGAN tertukar dengan robot-agent.png (foto hub n8n
   * yang di-crop — gambar lain). */
  return '<span class="mini-robot"><img src="assets/robot-agent-mini.png" alt="Robot AI Agent" />'
    + '<span class="mini-blink" style="left:34.3%;top:52.5%"></span>'
    + '<span class="mini-blink" style="left:50.1%;top:52.5%"></span></span>';
}
function renderAgentsPage() {
  const el = $('#page-agents');
  if (!el) return;
  let out = provHead('page.agents.title', 'page.agents.sub');
  out += '<div class="agent-cards">' + window.AGENTS.map((a) => {
    const provCount = a.providers.reduce((n, p) => n + agentAccountCount(p.names), 0);
    /* v1.1.34: center 'generic' (Open Interpreter — tidak ada logo
     * asli di mana pun) memakai ikon terminal garis, bukan ubin huruf
     * dan bukan logo karangan; center onWhite (Windsurf, AutoGPT)
     * memakai disc putih supaya mark gelap terbaca di kartu gelap.
     * v1.1.36: kartu n8n di DAFTAR ini memakai LOGO n8n asli
     * (assets/n8n.png — simbol node coral-red), BUKAN robot; robot
     * hanya di tengah halaman hub n8n (renderAgentHubPage). */
    const centerLogo = a.center.logo
      ? '<span class="agent-card-logo' + (a.center.onWhite ? ' on-white' : '') + '"><img src="' + esc(a.center.logo) + '" alt="' + esc(a.name) + '" /></span>'
      : '<span class="agent-card-logo agent-generic">' + agentIconSVG(a.center.icon || 'terminal', '#8b9bb4') + '</span>';
    return '<article class="agent-card" data-prov-act="open-agent" data-agent="' + esc(a.id) + '" title="' + esc(a.title) + '">'
      + centerLogo
      + '<span class="agent-card-name">' + esc(a.name) + '</span>'
      + '<span class="agent-card-sub">' + esc(a.sub) + '</span>'
      + '<span class="agent-card-meta">' + esc(fmtAccounts(provCount)) + '</span>'
      + '</article>';
  }).join('') + '</div>';
  el.innerHTML = out;
}
function agentProviderHTML(a, p, i) {
  const svc = agentServiceByNames(p.names);
  const n = agentAccountCount(p.names);
  let status;
  if (!svc && p.preset) {
    status = '<button type="button" class="agent-add-mini" data-prov-act="agent-add-service" data-agent="' + esc(a.id) + '" data-preset="' + esc(p.preset) + '">' + esc(t('agent.addService')) + '</button>';
  } else if (n > 0) {
    status = '<span class="agent-status ok">● ' + esc(fmtAccounts(n)) + '</span>';
  } else {
    status = '<span class="agent-status idle">○ ' + esc(t('agent.noAccounts')) + '</span>';
  }
  return '<div class="agent-node agent-provider" data-wire-left data-wire-color="' + esc(p.color) + '" data-prov-act="agent-provider" data-agent="' + esc(a.id) + '" data-idx="' + i + '" title="' + esc(p.label) + '">'
    + '<span class="agent-node-logo' + (p.logo && p.logo.onWhite ? ' on-white' : '') + '">' + agentLogoHTML(p.logo) + '</span>'
    + '<span class="agent-node-name">' + esc(p.label) + '</span>'
    + status
    + (p.note ? '<span class="agent-node-note">' + esc(p.note) + '</span>' : '')
    + '</div>';
}
function agentIntegrationHTML(a, g, i) {
  let status = '';
  if (g.via) {
    status = '<span class="agent-status via">' + esc(t('agent.via').replace('{name}', g.via)) + '</span>';
  } else if (g.svcNames) {
    const n = agentAccountCount(g.svcNames);
    status = n > 0
      ? '<span class="agent-status ok">● ' + esc(fmtAccounts(n)) + '</span>'
      : '<span class="agent-status idle">○ ' + esc(t('agent.noAccounts')) + '</span>';
  }
  return '<div class="agent-node agent-integration" data-wire-right data-prov-act="agent-integration" data-agent="' + esc(a.id) + '" data-idx="' + i + '" title="' + esc(g.label) + '">'
    + '<span class="agent-node-logo sm' + (g.logo && g.logo.onWhite ? ' on-white' : '') + '">' + agentLogoHTML(g.logo) + '</span>'
    + '<span class="agent-node-text"><span class="agent-node-name">' + esc(g.label) + '</span>' + status + '</span>'
    + '</div>';
}

/* v1.4.0: kata-kata khas tiap agent (window.AGENT_TALK) — panel ucapan
 * di bawah diagram/video, tombol ganti ucapan. */
function agentTalkHTML(a) {
  const lines = (window.AGENT_TALK || {})[a.id] || [];
  if (!lines.length) return '';
  return '<div class="agent-talk" data-agent-talk="' + esc(a.id) + '"><span class="agent-talk-logo">' + agentCenterLogoHTML(a) + '</span>'
    + '<p class="agent-talk-text" id="agentTalkText">“' + esc(lines[0]) + '”</p>'
    + '<button type="button" class="agent-talk-next" data-prov-act="agent-talk-next" data-agent="' + esc(a.id) + '" data-idx="0" title="Ucapan berikutnya">💬 Lagi</button></div>';
}
/* v1.4.0: halaman n8n = video asli kiriman user (assets/agent-n8n.mp4,
 * checksum identik, tidak diubah) + lapisan klik transparan persis di
 * tiap tombol/kartu video. Layout video statis (robot bergerak, tanpa
 * zoom), koordinat % dari frame 1280x720. Semua klik ke fungsi nyata
 * yang sama seperti diagram lama. */
/* v1.5.38: lapisan label ahli di atas kartu video asli n8n/Gemini/
 * Codex — label generik bawaan video (Slack/CRM/Database/Email/
 * API/Docs, MEMORY/TOOLS/VECTOR STORE, chip umum, EXECUTE ACTIONS)
 * digantikan fitur ahli khas agent itu, menyatu dengan kartu video
 * (kaca gradien hitam-ungu jiplak colour Gemini CLI, tepi neon
 * violet/cyan, logo asli/ikon fitur). Video asli tetap bergerak
 * byte-identik di belakang; klik kartu masuk Advanced Workflow
 * Map fitur ahli itu (agent-menu-right/left, agent-module,
 * agent-chip), tombol kembali ke video awal. */
function agentVideoStageHTML(a, src, hotspots) {
  const hot = hotspots.map((h) => {
    const expert = h.expert
      ? '<span class="agent-vid-expert kind-' + esc(h.kind || 'right') + '">'
        + (h.logo ? '<span class="agent-vid-expert-logo">' + agentMenuLogoHTML(h.logo) + '</span>' : '')
        + '<span class="agent-vid-expert-text"><b>' + esc(h.expert) + '</b>'
        + (h.sub ? '<small>' + esc(h.sub) + '</small>' : '') + '</span></span>'
      : '';
    return '<button type="button" class="agent-vid-hot' + (h.expert ? ' has-expert' : '') + '" data-prov-act="' + h.act + '" data-agent="' + esc(a.id) + '"'
      + (h.idx != null ? ' data-idx="' + h.idx + '"' : '') + ' data-label="' + esc(h.label) + '" aria-label="' + esc(h.label) + '" title="' + esc(h.label + (h.sub ? ' — ' + h.sub : '')) + '"'
      + ' style="left:' + h.x + '%;top:' + h.y + '%;width:' + h.w + '%;height:' + h.h + '%">' + expert + '</button>';
  }).join('');
  return '<div class="agent-vid-stage"><video class="agent-vid" src="' + src + '" autoplay loop muted playsinline></video>' + hot + '</div>';
}
const N8N_VIDEO_HOTSPOTS = [
  { act: 'agent-back', label: '← AI Agent', x: 2.9, y: 6.1, w: 8.8, h: 5.1 },
  { act: 'agent-primary', label: 'Buka n8n', x: 86.2, y: 5.8, w: 9.6, h: 6.0 },
  { act: 'agent-module', idx: 0, label: 'WEBHOOK TRIGGER', expert: 'Webhook Trigger', sub: 'HTTP endpoint intake', logo: 'icon:bolt', kind: 'module', x: 28.6, y: 16.3, w: 12.7, h: 11.4 },
  { act: 'agent-module', idx: 1, label: 'AI AGENT NODE', expert: 'AI Agent Node', sub: 'Tool-calling workflow agent', logo: 'icon:brain', kind: 'module', x: 42.8, y: 16.3, w: 12.7, h: 11.4 },
  { act: 'agent-module', idx: 2, label: 'RAG VECTOR STORE', expert: 'RAG Vector Store', sub: 'Embeddings & retrieval', logo: 'icon:vector', kind: 'module', x: 57.1, y: 16.3, w: 12.7, h: 11.4 },
  { act: 'agent-menu-left', idx: 0, label: 'Cron Trigger', expert: 'Cron Trigger', sub: 'Scheduled workflow', logo: 'icon:check', kind: 'leftfeat', x: 4.0, y: 30.2, w: 19.1, h: 13.6 },
  { act: 'agent-menu-left', idx: 1, label: 'HTTP Request', expert: 'HTTP Request', sub: 'REST API call', logo: 'icon:globe', kind: 'leftfeat', x: 4.0, y: 45.7, w: 19.1, h: 13.6 },
  { act: 'agent-menu-left', idx: 2, label: 'Code Node', expert: 'Code Node', sub: 'Custom JavaScript', logo: 'icon:terminal', kind: 'leftfeat', x: 4.0, y: 61.2, w: 19.1, h: 14.3 },
  { act: 'agent-menu-left', idx: 3, label: 'Human Approval', expert: 'Human Approval', sub: 'Approve before execute', logo: 'icon:shield', kind: 'leftfeat', x: 4.0, y: 77.2, w: 19.1, h: 13.7 },
  { act: 'agent-menu-right', idx: 0, label: 'Credential Vault', expert: 'Credential Vault', sub: 'Encrypted credentials', logo: 'icon:shield', kind: 'right', x: 75.2, y: 32.1, w: 19.0, h: 8.5 },
  { act: 'agent-menu-right', idx: 1, label: 'Execution Log', expert: 'Execution Log', sub: 'Run history & debug', logo: 'icon:chart', kind: 'right', x: 75.2, y: 42.0, w: 19.0, h: 8.5 },
  { act: 'agent-menu-right', idx: 2, label: 'Queue Mode', expert: 'Queue Mode', sub: 'Redis worker scaling', logo: 'icon:router', kind: 'right', x: 75.2, y: 51.9, w: 19.0, h: 8.5 },
  { act: 'agent-menu-right', idx: 3, label: 'Error Workflow', expert: 'Error Workflow', sub: 'Failure handler branch', logo: 'icon:bolt', kind: 'right', x: 75.2, y: 61.7, w: 19.0, h: 8.5 },
  { act: 'agent-menu-right', idx: 4, label: 'Sub-Workflow', expert: 'Sub-Workflow', sub: 'Reusable workflow call', logo: 'icon:git', kind: 'right', x: 75.2, y: 71.6, w: 19.0, h: 8.5 },
  { act: 'agent-menu-right', idx: 5, label: 'n8n Account', expert: 'n8n Account', sub: 'Live account', logo: 'file:assets/n8n.png', kind: 'right', x: 75.2, y: 81.4, w: 19.0, h: 8.5 },
  { act: 'agent-action', label: 'EXECUTE — Workflow Automation', expert: 'EXECUTE — Workflow Automation', kind: 'exec', x: 38.8, y: 93.6, w: 22.4, h: 5.6 },
];
function agentN8nVideoHTML(a) {
  return agentVideoStageHTML(a, 'assets/agent-n8n.mp4', N8N_VIDEO_HOTSPOTS);
}

/* v1.5.33: halaman Gemini CLI = video asli kiriman user
 * (assets/agent-gemini-cli.mp4, checksum identik, tidak digambar
 * ulang/crop/ubah kecepatan) + lapisan klik transparan persis di
 * tiap tombol/kartu/chip/robot video. Layout video statis 1280x720,
 * koordinat % dari frame. Semua klik ke fungsi nyata yang sama
 * seperti hub lain; tidak ada tombol dekoratif. Angka akun di video
 * adalah bawaan video — jumlah nyata ditampilkan di strip bawah
 * video + detail klik, tanpa menutupi tulisan video. */
const GEMINI_VIDEO_HOTSPOTS = [
  { act: 'agent-back', label: '← AI Agent', x: 4.7, y: 7.2, w: 8.6, h: 5.0 },
  { act: 'agent-primary', label: 'Buka Gemini CLI', x: 85.4, y: 6.1, w: 10.0, h: 6.0 },
  { act: 'agent-module', idx: 0, label: 'GROUNDING ENGINE', expert: 'Grounding Engine', sub: 'Live Google Search grounding', logo: 'icon:search', kind: 'module', x: 29.8, y: 16.4, w: 12.4, h: 11.1 },
  { act: 'agent-module', idx: 1, label: 'CONTEXT WINDOW', expert: 'Context Window', sub: '1M-token long context', logo: 'icon:brain', kind: 'module', x: 43.6, y: 16.4, w: 12.4, h: 11.1 },
  { act: 'agent-module', idx: 2, label: 'VECTOR RAG', expert: 'Vector RAG', sub: 'Embeddings & retrieval', logo: 'icon:vector', kind: 'module', x: 57.5, y: 16.4, w: 12.4, h: 11.1 },
  { act: 'agent-gemini-robot', label: 'Robot Gemini CLI — bicara / perintah', x: 38.7, y: 36.0, w: 22.7, h: 43.7 },
  { act: 'agent-menu-left', idx: 0, label: 'OpenAI', expert: 'OpenAI', sub: 'Alt inference backend', kind: 'provider', x: 5.7, y: 29.2, w: 18.7, h: 13.2 },
  { act: 'agent-menu-left', idx: 1, label: 'Claude', expert: 'Claude', sub: 'Alt inference backend', kind: 'provider', x: 5.7, y: 44.2, w: 18.7, h: 13.2 },
  { act: 'agent-menu-left', idx: 2, label: 'Gemini', expert: 'Gemini', sub: 'Primary Gemini account', kind: 'provider', x: 5.7, y: 59.2, w: 18.7, h: 13.2 },
  { act: 'agent-menu-left', idx: 3, label: 'DeepSeek', expert: 'DeepSeek', sub: 'Alt inference backend', kind: 'provider', x: 5.7, y: 74.2, w: 18.7, h: 13.2 },
  { act: 'agent-menu-right', idx: 0, label: 'Web Grounding', expert: 'Web Grounding', sub: 'Live search citations', logo: 'icon:search', kind: 'right', x: 75.2, y: 31.3, w: 18.6, h: 7.7 },
  { act: 'agent-menu-right', idx: 1, label: 'Long-Context', expert: 'Long-Context', sub: 'Whole-codebase context', logo: 'icon:brain', kind: 'right', x: 75.2, y: 41.3, w: 18.6, h: 7.7 },
  { act: 'agent-menu-right', idx: 2, label: 'RAG Pipeline', expert: 'RAG Pipeline', sub: 'Embeddings & retrieval', logo: 'icon:vector', kind: 'right', x: 75.2, y: 51.3, w: 18.6, h: 7.7 },
  { act: 'agent-menu-right', idx: 3, label: 'Multimodal Input', expert: 'Multimodal Input', sub: 'Image, audio & video', logo: 'icon:browser', kind: 'right', x: 75.2, y: 61.3, w: 18.6, h: 7.7 },
  { act: 'agent-menu-right', idx: 4, label: 'MCP Integration', expert: 'MCP Integration', sub: 'Tool server protocol', logo: 'icon:mcp', kind: 'right', x: 75.2, y: 71.3, w: 18.6, h: 7.7 },
  { act: 'agent-menu-right', idx: 5, label: 'Gemini Docs', expert: 'Gemini Docs', sub: 'Official documentation', logo: 'icon:doc', kind: 'right', x: 75.2, y: 81.3, w: 18.6, h: 7.7 },
  { act: 'agent-gemini-chip', idx: 0, label: 'Grounded Research', expert: 'Grounded Research', kind: 'chip', x: 31.2, y: 84.9, w: 8.2, h: 4.3 },
  { act: 'agent-gemini-chip', idx: 1, label: 'Codebase Analysis', expert: 'Codebase Analysis', kind: 'chip', x: 39.6, y: 84.9, w: 6.8, h: 4.3 },
  { act: 'agent-gemini-chip', idx: 2, label: 'Multimodal Brief', expert: 'Multimodal Brief', kind: 'chip', x: 46.6, y: 84.9, w: 8.4, h: 4.3 },
  { act: 'agent-gemini-chip', idx: 3, label: 'Tool Server Setup', expert: 'Tool Server Setup', kind: 'chip', x: 55.2, y: 84.9, w: 6.4, h: 4.3 },
  { act: 'agent-gemini-chip', idx: 4, label: 'Workspace Docs', expert: 'Workspace Docs', kind: 'chip', x: 61.8, y: 84.9, w: 8.4, h: 4.3 },
  { act: 'agent-action', label: 'EXECUTE — Gemini Session', expert: 'EXECUTE — Gemini Session', kind: 'exec', x: 39.7, y: 90.0, w: 21.9, h: 4.7 },
];
const GEMINI_CHIP_PROMPTS = [
  'Riset informasi terbaru dengan web grounding + sitasi tentang: ',
  'Analisis codebase dengan long-context Gemini CLI: ',
  'Buat brief multimodal dari gambar/dokumen: ',
  'Rancang MCP toolchain untuk Gemini CLI: ',
  'Buat dokumen workspace dari konteks proyek: ',
];
function agentGeminiVideoHTML(a) {
  return agentVideoStageHTML(a, 'assets/agent-gemini-cli.mp4', GEMINI_VIDEO_HOTSPOTS);
}

/* v1.5.36: halaman Codex = video asli kiriman user
 * (assets/agent-codex.mp4, byte-identik checksum sama, loop +
 * audio asli) + lapisan klik transparan persis kartu/tombol
 * video. Klik fitur masuk advanced workflow map Codex, tombol
 * kembali ke video awal. Koordinat % frame 1280x720. */
const CODEX_VIDEO_HOTSPOTS = [
  { act: 'agent-back', label: '← AI Agent', x: 5.9, y: 14.3, w: 9.2, h: 4.6 },
  { act: 'agent-primary', label: 'Buka Codex', x: 84.2, y: 13.8, w: 9.3, h: 5.4 },
  { act: 'agent-module', idx: 0, label: 'SANDBOX RUNTIME', expert: 'Sandbox Runtime', sub: 'Isolated task execution', logo: 'icon:shield', kind: 'module', x: 30.0, y: 22.3, w: 12.5, h: 9.8 },
  { act: 'agent-module', idx: 1, label: 'REVIEW ENGINE', expert: 'Review Engine', sub: 'Diff inspection', logo: 'icon:editor', kind: 'module', x: 44.0, y: 22.3, w: 12.5, h: 9.8 },
  { act: 'agent-module', idx: 2, label: 'REPO RULES', expert: 'Repo Rules', sub: 'AGENTS.md instructions', logo: 'icon:doc', kind: 'module', x: 57.8, y: 22.3, w: 12.5, h: 9.8 },
  { act: 'agent-action', label: 'Robot Codex — EXECUTE — Codex Session', x: 39.0, y: 32.0, w: 22.0, h: 48.0 },
  { act: 'agent-menu-left', idx: 0, label: 'ChatGPT', expert: 'ChatGPT', sub: 'Subscription account', kind: 'provider', x: 7.0, y: 27.5, w: 18.0, h: 13.5 },
  { act: 'agent-menu-left', idx: 1, label: 'OpenAI API', expert: 'OpenAI API', sub: 'API key / model backend', kind: 'provider', x: 7.0, y: 42.8, w: 18.0, h: 13.5 },
  { act: 'agent-menu-left', idx: 2, label: 'CLI Session', expert: 'CLI Session', sub: 'Workspace session', kind: 'provider', x: 7.0, y: 57.8, w: 18.0, h: 13.5 },
  { act: 'agent-menu-left', idx: 3, label: 'Install Muse', expert: 'Install Muse', sub: 'Official installer', kind: 'provider', x: 7.0, y: 72.8, w: 18.0, h: 13.5 },
  { act: 'agent-menu-right', idx: 0, label: 'Sandbox Execution', expert: 'Sandbox Execution', sub: 'Isolated task runtime', logo: 'icon:shield', kind: 'right', x: 74.0, y: 28.6, w: 18.0, h: 9.4 },
  { act: 'agent-menu-right', idx: 1, label: 'Diff Review', expert: 'Diff Review', sub: 'Change inspection', logo: 'icon:editor', kind: 'right', x: 74.0, y: 38.4, w: 18.0, h: 9.4 },
  { act: 'agent-menu-right', idx: 2, label: 'MCP Tools', expert: 'MCP Tools', sub: 'Tool server protocol', logo: 'icon:mcp', kind: 'right', x: 74.0, y: 48.2, w: 18.0, h: 9.4 },
  { act: 'agent-menu-right', idx: 3, label: 'PR Workflow', expert: 'PR Workflow', sub: 'Merge-ready pull request', logo: 'icon:git', kind: 'right', x: 74.0, y: 58.0, w: 18.0, h: 9.4 },
  { act: 'agent-menu-right', idx: 4, label: 'AGENTS.md Rules', expert: 'AGENTS.md Rules', sub: 'Repo instruction file', logo: 'icon:doc', kind: 'right', x: 74.0, y: 67.8, w: 18.0, h: 9.4 },
  { act: 'agent-menu-right', idx: 5, label: 'Test Suite', expert: 'Test Suite', sub: 'Run & author tests', logo: 'icon:check', kind: 'right', x: 74.0, y: 77.6, w: 18.0, h: 9.4 },
  { act: 'agent-action', label: 'EXECUTE — Codex Session', expert: 'EXECUTE — Codex Session', kind: 'exec', x: 39.5, y: 86.6, w: 21.0, h: 6.6 },
];
function agentCodexVideoHTML(a) {
  return agentVideoStageHTML(a, 'assets/agent-codex.mp4', CODEX_VIDEO_HOTSPOTS);
}
/* v1.5.40: 42 foto hub final user (21 tampilan awal + 21 klik/
 * peta workflow) di renderer/assets/hub/, terkompres lebar 1600
 * kualitas 80 (total jauh di bawah ukuran asli). Tampilan awal
 * hub 21 agent = foto awal agent itu; klik fitur = foto klik
 * agent itu + tombol kembali + panel/aksi nyata di bawahnya.
 * Tombol transparan aktif persis di posisi kartu/modul/chip/
 * robot/tombol oranye foto, memetakan ke fitur ahli agent itu
 * lewat openAgentFeature yang ada — TANPA overlay label yang
 * menutupi/mengulang tulisan foto (logo Codex awan/Hermes anime
 * tanpa background, tanpa volume, ikon tidak keulang sudah di
 * foto). Foto hanya dimuat saat hub itu dibuka (satu img),
 * bukan 42 sekaligus, dan tidak ada video tersembunyi yang
 * diputar di hub foto. Video n8n/Gemini/Codex asli tetap di
 * aset byte-identik (checksum verify tetap). */
const AGENT_HUB_PHOTO = {
  n8n: '01-n8n', 'claude-code': '02-claude-code', codex: '03-codex',
  'gemini-cli': '04-gemini-cli', antigravity: '05-antigravity', manus: '06-manus',
  openclaw: '07-openclaw', 'hermes-agent': '08-hermes', devin: '09-devin',
  'cursor-agent': '10-cursor', windsurf: '11-windsurf', 'replit-agent': '12-replit',
  crewai: '13-crewai', autogen: '14-autogen', langgraph: '15-langgraph',
  'browser-use': '16-browser-use', openhands: '17-openhands', aider: '18-aider',
  cline: '19-cline', autogpt: '20-autogpt', 'open-interpreter': '21-open-interpreter',
};
function agentHubPhotoSrc(a, klik) {
  const base = a && AGENT_HUB_PHOTO[a.id];
  return base ? 'assets/hub/' + base + (klik ? '-klik' : '') + '.webp' : '';
}
function agentPhotoHotspots(a) {
  const m = agentMenuOf(a) || { modules: [], left: [], right: [], chips: [] };
  const lbl = (arr, i, fb) => (arr && arr[i] && arr[i].label) || fb;
  const hot = [
    { act: 'agent-back', label: '← AI Agent', x: 4.7, y: 6.6, w: 8.6, h: 5.0 },
    { act: 'agent-primary', label: (a.primary && a.primary.label) || ('Buka ' + a.name), x: 85.2, y: 6.2, w: 10.2, h: 5.8 },
  ];
  [[29.6, 16.1], [44.7, 16.1], [57.5, 16.1]].forEach((p, i) => {
    hot.push({ act: 'agent-module', idx: i, label: lbl(m.modules, i, 'Modul ' + (i + 1)), dataLabel: lbl(m.modules, i, ''), x: p[0], y: p[1], w: 12.6, h: 11.6 });
  });
  [29.0, 43.9, 58.4, 73.4].forEach((y, i) => {
    hot.push({ act: 'agent-menu-left', idx: i, label: lbl(m.left, i, 'Fitur kiri ' + (i + 1)), x: 5.6, y, w: 18.9, h: 13.7 });
  });
  [31.0, 40.8, 50.6, 60.3, 68.4, 77.4].forEach((y, i) => {
    hot.push({ act: 'agent-menu-right', idx: i, label: lbl(m.right, i, 'Fitur kanan ' + (i + 1)), x: 75.1, y, w: 18.9, h: 8.6 });
  });
  hot.push({ act: 'agent-hub-robot', label: 'Robot ' + a.name + ' — bicara / perintah', x: 38.6, y: 34.0, w: 22.8, h: 50.0 });
  hot.push({ act: 'agent-action', label: 'EXECUTE ACTIONS — ' + a.name, x: 39.5, y: 89.2, w: 22.2, h: 5.6 });
  return hot;
}
function agentPhotoKlikHotspots(a) {
  const m = agentMenuOf(a) || { modules: [], left: [], right: [], chips: [], expert: [] };
  const lbl = (arr, i, fb) => (arr && arr[i] && arr[i].label) || fb;
  const hot = [
    { act: 'agent-feature-back', label: '← Kembali ke tampilan awal ' + a.name, x: 4.7, y: 6.6, w: 8.6, h: 5.0 },
    { act: 'agent-primary', label: (a.primary && a.primary.label) || ('Buka ' + a.name), x: 85.2, y: 6.2, w: 10.2, h: 5.8 },
  ];
  [22.4, 41.9, 61.0].forEach((y, i) => {
    hot.push({ act: 'agent-menu-left', idx: i, label: lbl(m.left, i, 'Node kiri ' + (i + 1)), x: 6.1, y, w: 14.2, h: 16.4 });
  });
  [23.0, 37.4, 50.9, 64.4].forEach((y, i) => {
    if (i < 3) hot.push({ act: 'agent-module', idx: i, label: lbl(m.modules, i, 'Modul ' + (i + 1)), dataLabel: lbl(m.modules, i, ''), x: 47.5, y, w: 15.6, h: 13.6 });
    else hot.push({ act: 'agent-menu-right', idx: 0, label: lbl(m.right, 0, 'Fitur kanan 1'), x: 47.5, y, w: 15.6, h: 13.6 });
  });
  [24.0, 42.4, 60.9].forEach((y, i) => {
    hot.push({ act: 'agent-menu-right', idx: i + 1, label: lbl(m.right, i + 1, 'Node kanan ' + (i + 1)), x: 68.7, y, w: 12.2, h: 16.6 });
  });
  [24.0, 42.4, 60.9].forEach((y, i) => {
    if (i < 2) hot.push({ act: 'agent-menu-right', idx: i + 4, label: lbl(m.right, i + 4, 'Node kanan ' + (i + 4)), x: 82.6, y, w: 11.7, h: 16.6 });
    else hot.push({ act: 'agent-menu-expert', idx: 0, label: lbl(m.expert, 0, 'Fitur ahli ' + a.name), x: 82.6, y, w: 11.7, h: 16.6 });
  });
  [[16.8, 11.5], [29.0, 9.5], [40.0, 7.0], [47.8, 5.2], [53.7, 8.2], [62.8, 9.8], [73.2, 10.0]].forEach((p, i) => {
    hot.push({ act: 'agent-chip', idx: i, label: lbl(m.chips, i, 'Chip tugas ' + (i + 1)), x: p[0], y: 82.1, w: p[1], h: 4.5 });
  });
  hot.push({ act: 'agent-hub-robot', label: 'Robot ' + a.name + ' — bicara / perintah', x: 28.2, y: 34.4, w: 17.0, h: 29.0 });
  hot.push({ act: 'agent-action', label: 'EXECUTE WORKFLOW — ' + a.name, x: 39.5, y: 89.2, w: 22.2, h: 5.6 });
  return hot;
}
function agentPhotoStageHTML(a, klik) {
  const src = agentHubPhotoSrc(a, klik);
  if (!src) return klik ? '' : agentReplicaStageHTML(a);
  const hot = (klik ? agentPhotoKlikHotspots(a) : agentPhotoHotspots(a)).map((h) =>
    '<button type="button" class="agent-photo-hot" data-prov-act="' + h.act + '" data-agent="' + esc(a.id) + '"'
    + (h.idx != null ? ' data-idx="' + h.idx + '"' : '')
    + (h.dataLabel ? ' data-label="' + esc(h.dataLabel) + '"' : '')
    + ' aria-label="' + esc(h.label) + '" title="' + esc(h.label) + '"'
    + ' style="left:' + h.x + '%;top:' + h.y + '%;width:' + h.w + '%;height:' + h.h + '%"></button>').join('');
  return '<div class="agent-photo-stage" data-agent-photo="' + (klik ? 'klik' : 'awal') + '" data-agent="' + esc(a.id) + '">'
    + '<img class="agent-photo-img" src="' + src + '" alt="' + esc(a.name) + ' AI Agent" decoding="async" fetchpriority="high" />'
    + hot + '</div>';
}
/* Jumlah akun nyata hub Gemini CLI, di bawah video (tidak menutupi
 * tulisan video) — dihitung dari store, bukan angka bawaan video. */
function agentGeminiCountsHTML(a) {
  const parts = a.providers.map((p) => p.label + ' ' + agentAccountCount(p.names));
  parts.push('Email ' + agentAccountCount(['Gmail']));
  return '<div class="agent-gemini-counts">Live accounts di AkunHub: ' + esc(parts.join(' • ')) + '</div>';
}
function openGeminiCommand(prompt) {
  if (typeof commandState !== 'function' || typeof commandRerenderPanel !== 'function') return;
  const st = commandState('agent:gemini-cli');
  st.open = true;
  if (prompt != null) st.text = prompt;
  commandRerenderPanel('agent:gemini-cli');
  const input = document.querySelector('#cmd-panel-agent-gemini-cli .cmd-input');
  if (input) { input.focus(); input.scrollIntoView({ block: 'nearest' }); }
}


/* v1.5.34: menu khas tiap AI agent (window.AGENT_MENU) — kemampuan
 * asli agent itu dioptimalkan di AkunHub, bukan templat sama:
 * kartu kiri/kanan/modul/chip/EXECUTE beda per agent, terhubung
 * jalur nyata (CLI terdeteksi + folder proyek persetujuan
 * eksplisit, akun layanan agent itu, Group Room · agent
 * itu, Menu Perintah prompt khas). Status nyata di strip bawah
 * stage; yang tidak bisa dari AkunHub jujur + jalan resminya. */
function agentMenuOf(a) { return (window.AGENT_MENU || {})[a.id] || null; }
function agentMenuLogoHTML(spec) {
  if (!spec) return agentIconSVG('doc', '#8b9bb4');
  if (spec.startsWith('file:')) return '<img src="' + esc(spec.slice(5)) + '" alt="" loading="lazy" decoding="async" />';
  if (spec.startsWith('icon:')) return agentIconSVG(spec.slice(5), '#a5b4fc');
  return agentLogoHTML({ kind: spec });
}
function agentMenuStatusHTML(a) {
  const m = agentMenuOf(a);
  if (!m) return '';
  const own = m.own && m.own.length ? agentAccountCount(m.own) : 0;
  const ownText = m.own && m.own.length
    ? 'Akun ' + m.own.join('/') + ': ' + own + (own ? ' (login di tab akunnya)' : ' — belum ada, klik kartu akun untuk tambah/login')
    : 'Tanpa akun layanan khusus — model dari kartu kiri';
  const cliText = m.cli
    ? '<span id="agentCliStatus">CLI ' + esc(m.cli) + ': memeriksa terpasang…</span>'
    : 'Tanpa CLI AkunHub — jalan di aplikasi/web resminya, AkunHub membuka akun + expert prompt-nya';
  return '<div class="agent-menu-status"><b>' + esc(a.name) + ' — ' + esc(m.route) + '</b><span>' + esc(m.cap) + '</span>'
    + '<span>' + cliText + ' • ' + esc(ownText) + '</span>'
    + '<span class="agent-menu-status-btns">'
    + (m.cli ? '<button type="button" class="prov-btn primary" data-prov-act="agent-cli-run" data-agent="' + esc(a.id) + '">▶ Run ' + esc(m.cli) + '</button>'
      + '<button type="button" class="prov-btn" data-prov-act="agent-cli-install" data-agent="' + esc(a.id) + '">Install CLI</button>' : '')
    + '<button type="button" class="prov-btn" data-prov-act="agent-group" data-agent="' + esc(a.id) + '">Group Room · ' + esc(a.name) + '</button>'
    + '<button type="button" class="prov-btn" data-prov-act="agent-command" data-agent="' + esc(a.id) + '">✦ Suruh AI Agent</button>'
    + '</span></div>'
    + '<div class="agent-menu-chips">' + m.chips.map((c, i) => '<button type="button" class="agent-menu-chip" data-prov-act="agent-chip" data-agent="' + esc(a.id) + '" data-idx="' + i + '">' + esc(c.label) + '</button>').join('') + '</div>';
}

/* Panel fitur khas per agent: kemampuan, contoh tugas satu klik,
 * integrasi nyata, status/jalur, jadwal — semua tombol aktif,
 * isinya beda per agent mengikuti AGENT_MENU. */
function agentFeaturePanelHTML(a) {
  const m = agentMenuOf(a);
  if (!m) return '';
  const itemBtn = (it, side, i) => '<button type="button" class="agent-feature-btn" data-prov-act="agent-menu-' + side + '" data-agent="' + esc(a.id) + '" data-idx="' + i + '">' + esc(it.label) + '<small>' + esc(it.sub || '') + '</small></button>';
  const jadwal = a.id === 'n8n'
    ? '<p>Alur + jadwal nyata di daftar Otomasi di bawah hub ini; buat baru lewat chip atau EXECUTE.</p>'
    : '<p>Agent ini tidak dijadwalkan langsung dari hub-nya; jadwalkan lewat n8n (pemicu waktu) atau Group Room. Tombol ini membuka Menu Perintah n8n terisi rencana jadwal untuk ' + esc(a.name) + '.</p>'
      + '<div class="agent-feature-btns"><button type="button" class="agent-feature-btn" data-prov-act="agent-schedule" data-agent="' + esc(a.id) + '">Schedule via n8n<small>Cron prompt ' + esc(a.name) + '</small></button></div>';
  return '<details class="agent-feature-panel"><summary>Expert Features — ' + esc(a.name) + ' — ' + esc(m.route) + ' — ' + (m.modules.length + m.right.length + m.chips.length + (m.expert || []).length) + ' fitur ahli</summary>'
    + '<div class="agent-feature-grid">'
    + '<div class="agent-feature-col"><h4>Optimized Capabilities</h4><p>' + esc(m.cap) + '</p><div class="agent-feature-btns">'
    + m.modules.map((mm, i) => '<button type="button" class="agent-feature-btn" data-prov-act="agent-module" data-agent="' + esc(a.id) + '" data-idx="' + i + '" data-label="' + esc(mm.label) + '">' + esc(mm.label) + '<small>' + esc(mm.sub) + '</small></button>').join('')
    + '</div></div>'
    + '<div class="agent-feature-col"><h4>Expert Task Templates</h4><p>Klik = Menu Perintah terbuka terisi expert prompt; Jalankan mengirim ke jalur nyata agent ini.</p><div class="agent-feature-btns">'
    + m.chips.map((c, i) => '<button type="button" class="agent-feature-btn" data-prov-act="agent-chip" data-agent="' + esc(a.id) + '" data-idx="' + i + '">' + esc(c.label) + '</button>').join('')
    + '</div></div>'
    + '<div class="agent-feature-col"><h4>Model Backend & Accounts</h4><div class="agent-feature-btns">'
    + m.left.map((it, i) => itemBtn(it, 'left', i)).join('') + '</div></div>'
    + '<div class="agent-feature-col"><h4>Integrations & Expert Actions</h4><div class="agent-feature-btns">'
    + m.right.map((it, i) => itemBtn(it, 'right', i)).join('') + '</div></div>'
    + '<div class="agent-feature-col"><h4>More Expert Features (' + (m.expert || []).length + ')</h4><p>Fitur ahli khas ' + esc(a.name) + ' — klik masuk peta workflow fitur itu, node-nya jalan nyata.</p><div class="agent-feature-btns">'
    + (m.expert || []).map((it, i) => itemBtn(it, 'expert', i)).join('') + '</div></div>'
    + '<div class="agent-feature-col"><h4>Status & Execution Route</h4><p>' + (m.cli
      ? 'CLI ' + esc(m.cli) + ' terdeteksi di status strip di atas (terpasang+versi / belum). Jalankan di folder proyek pilihanmu, perintah persis + persetujuan sebelum install/jalan.'
      : 'Berjalan di aplikasi/web resminya; AkunHub membuka akun/layanannya di tab sendiri dan mengirim expert prompt lewat Group Room/Menu Perintah bila jalurnya ada.')
    + '</p><div class="agent-feature-btns">'
    + (m.cli ? '<button type="button" class="agent-feature-btn" data-prov-act="agent-cli-run" data-agent="' + esc(a.id) + '">▶ Run CLI</button><button type="button" class="agent-feature-btn" data-prov-act="agent-cli-install" data-agent="' + esc(a.id) + '">Install CLI</button>' : '')
    + '<button type="button" class="agent-feature-btn" data-prov-act="agent-group" data-agent="' + esc(a.id) + '">Group Room</button>'
    + '<button type="button" class="agent-feature-btn" data-prov-act="agent-command" data-agent="' + esc(a.id) + '">✦ Suruh AI Agent</button>'
    + '</div></div>'
    + '<div class="agent-feature-col"><h4>Cron & Automation</h4>' + jadwal + '</div>'
    + '</div></details>';
}
/* v1.5.35: Advanced Workflow Map per AI agent — kanvas gelap
 * node+konektor khas agent itu, label Indonesia, logo asli, pulsa
 * cahaya mengalir, node menyala bergantian, zoom/pan ringan, AI di
 * tengah. Node benar-benar bisa diklik: aksi yang sama dengan menu
 * agent v1.5.34 lewat agentMenuAct. Status jujur: siap / belum
 * terpasang / belum login; centang hanya sesudah aksi terbukti
 * dibuka/dijalankan pada sesi ini. Animasi CSS hemat dan berhenti
 * saat panel ditutup (lihat styles.css .agent-flow-panel). */
const agentFlowState = {}; /* agentId -> { tpl, zoom } */
const agentFlowDone = new Set(); /* agentId:tplIdx:nodeId */
function agentFlowOf(a) { return (window.AGENT_FLOW || {})[a.id] || null; }
function agentFlowLayout(tpl) {
  const depth = {}; tpl.nodes.forEach((n) => { depth[n[0]] = 0; });
  for (let i = 0; i < tpl.nodes.length; i++) {
    let changed = false;
    for (const [f, t] of tpl.edges) {
      if (depth[t] < depth[f] + 1) { depth[t] = depth[f] + 1; changed = true; }
    }
    if (!changed) break;
  }
  const cols = {};
  tpl.nodes.forEach((n) => { (cols[depth[n[0]]] = cols[depth[n[0]]] || []).push(n); });
  const colIdx = Object.keys(cols).map(Number).sort((x, y) => x - y);
  const maxCol = Math.max(...colIdx.map((c) => cols[c].length));
  const W = 60 + colIdx.length * 310, H = Math.max(580, maxCol * 158 + 90);
  const pos = {};
  colIdx.forEach((c, ci) => {
    const list = cols[c];
    list.forEach((n, ri) => {
      pos[n[0]] = { x: 30 + ci * 310, y: (H - list.length * 158) / 2 + ri * 158 + 33, w: 248, h: 96 };
    });
  });
  return { pos, W, H };
}
function agentFlowNodeStatus(a, tplIdx, node) {
  const key = a.id + ':' + tplIdx + ':' + node[0];
  if (agentFlowDone.has(key)) return { cls: 'done', text: '✓ sudah dijalankan sesi ini' };
  const act = node[5];
  if (act === 'account') {
    const n = agentAccountCount(node[6] || []);
    return n > 0 ? { cls: 'ok', text: '● siap • ' + n + ' akun' } : { cls: 'idle', text: '○ belum login' };
  }
  if (act === 'cli-run' || act === 'cli-install') {
    const m = agentMenuOf(a);
    const d = m && m.cli ? (cliDetectCache || []).find((x) => x.name === m.cli) : null;
    if (!cliDetectCache) return { cls: 'wait', text: '◐ memeriksa CLI…' };
    if (d && d.status === 'installed') return { cls: 'ok', text: '● siap • CLI terpasang' + (d.version ? ' ' + d.version : '') };
    return { cls: 'idle', text: '○ belum terpasang' };
  }
  if (act === 'schedule') return { cls: 'ok', text: '● siap • jadwal via n8n' };
  return { cls: 'ok', text: '● siap' };
}
function agentFlowCanvasHTML(a, tpl, tplIdx, zoom) {
  const lay = agentFlowLayout(tpl);
  const kindLabel = { pemicu: 'Trigger', data: 'Data Source', ai: 'AI Agent', integrasi: 'Integration', keluaran: 'Output', jadwal: 'Cron' };
  let edges = '';
  tpl.edges.forEach(([f, t], i) => {
    const p = lay.pos[f], q = lay.pos[t];
    if (!p || !q) return;
    const x1 = p.x + p.w, y1 = p.y + p.h / 2, x2 = q.x, y2 = q.y + q.h / 2;
    const d = 'M' + x1 + ' ' + y1 + ' C ' + (x1 + 70) + ' ' + y1 + ', ' + (x2 - 70) + ' ' + y2 + ', ' + x2 + ' ' + y2;
    edges += '<path class="flow-edge" d="' + d + '" />'
      + '<path class="flow-pulse" style="animation-delay:' + (i * 0.35) + 's" d="' + d + '" />';
  });
  const nodes = tpl.nodes.map((n, i) => {
    const p = lay.pos[n[0]];
    const stt = agentFlowNodeStatus(a, tplIdx, n);
    const logo = n[4] === 'agent' ? agentCenterLogoHTML(a) : '<span class="flow-node-logo">' + (n.logoObj ? agentLogoHTML(n.logoObj) : agentMenuLogoHTML(n[4])) + '</span>';
    return '<button type="button" class="flow-node kind-' + esc(n[3]) + (n[3] === 'ai' ? ' is-ai' : '') + '"'
      + ' style="left:' + p.x + 'px;top:' + p.y + 'px;width:' + p.w + 'px;height:' + p.h + 'px;animation-delay:' + (i * 0.45) + 's"'
      + ' data-prov-act="agent-flow-node" data-agent="' + esc(a.id) + '" data-tpl="' + tplIdx + '" data-node="' + esc(n[0]) + '"'
      + ' title="' + esc(n[1] + ' — ' + n[2] + ' (' + (kindLabel[n[3]] || n[3]) + ')') + '">'
      + logo
      + '<span class="flow-node-text"><b>' + esc(n[1]) + '</b><small>' + esc(n[2]) + '</small>'
      + '<span class="flow-node-status ' + stt.cls + '">' + esc(stt.text) + '</span></span>'
      + '<span class="flow-node-kind">' + esc(kindLabel[n[3]] || n[3]) + '</span></button>';
  }).join('');
  return '<div class="agent-flow-view"><div class="agent-flow-spacer" style="width:' + Math.round(lay.W * zoom) + 'px;height:' + Math.round(lay.H * zoom) + 'px">'
    + '<div class="agent-flow-canvas" style="width:' + lay.W + 'px;height:' + lay.H + 'px;transform:scale(' + zoom + ')">'
    + '<svg class="agent-flow-edges" width="' + lay.W + '" height="' + lay.H + '" viewBox="0 0 ' + lay.W + ' ' + lay.H + '" aria-hidden="true">' + edges + '</svg>'
    + nodes + '</div></div></div>';
}
function agentFlowPanelHTML(a) {
  const flows = agentFlowOf(a);
  if (!flows || !flows.length) return '';
  const st = agentFlowState[a.id] = agentFlowState[a.id] || { tpl: 0, zoom: 1 };
  if (st.tpl >= flows.length) st.tpl = 0;
  const tpl = flows[st.tpl];
  return '<details class="agent-flow-panel"><summary>Advanced Workflow Map ' + esc(a.name) + ' — klik node untuk menjalankan</summary>'
    + '<div class="agent-flow-tabs">'
    + flows.map((f, i) => '<button type="button" class="agent-flow-tab' + (i === st.tpl ? ' on' : '') + '" data-prov-act="agent-flow-tab" data-agent="' + esc(a.id) + '" data-idx="' + i + '">' + esc(f.name) + '</button>').join('')
    + '<span class="agent-flow-zoom"><button type="button" data-prov-act="agent-flow-zoom" data-agent="' + esc(a.id) + '" data-dir="-1" title="Perkecil">−</button>'
    + '<button type="button" data-prov-act="agent-flow-zoom" data-agent="' + esc(a.id) + '" data-dir="0" title="Ukuran awal">100%</button>'
    + '<button type="button" data-prov-act="agent-flow-zoom" data-agent="' + esc(a.id) + '" data-dir="1" title="Perbesar">+</button></span></div>'
    + '<p class="agent-flow-desc">' + esc(tpl.desc) + ' Geser kanvas untuk pan, tombol +/− untuk zoom. Status node nyata; centang hanya sesudah node benar-benar dibuka/dijalankan.</p>'
    + agentFlowCanvasHTML(a, tpl, st.tpl, st.zoom) + '</details>';
}
/* v1.5.36: tampilan awal hub = video bergerak pola Gemini CLI
 * (Gemini/n8n video asli byte-identik + lapisan tombol aktif;
 * agent lain animasi bergerak pola sama: robot lingkar berganti
 * frame, gelembung kata, chip, kartu menyala bergantian, logo +
 * nama + menu khas masing-masing). Baru ketika klik fitur/kartu
 * (Slack, CRM, Database, Email, API, Docs, modul, provider,
 * EXECUTE, chip) masuk tampilan fitur canggih: peta workflow
 * node bercabang pulsa cahaya sesuai fitur itu, node bisa diklik
 * jalan nyata, tombol kembali ke tampilan awal hub. */
let agentFeatureState = null; /* { agentId, feature, tpl } */
function agentFeatureOf(a, kind, idx, labelOverride) {
  const m = agentMenuOf(a);
  if (kind === 'left' || kind === 'right' || kind === 'expert') { const it = m && (m[kind] || [])[idx]; return it ? { label: it.label, sub: it.sub, act: it.act, arg: it.arg, logo: it.logo } : null; }
  if (kind === 'module') { const mm = (m ? m.modules : a.modules)[idx] || {}; const label = labelOverride || mm.label; return label ? { label, sub: mm.sub || 'Modul ' + a.name, act: 'module', arg: label, logo: 'icon:' + (mm.icon || 'doc') } : null; }
  if (kind === 'provider') { const vp = AGENT_REPLICA_PROVIDERS[idx]; const it = m && m.left[idx]; if (vp && (!it || !it.label.startsWith(vp.label))) return { label: vp.label, sub: 'Live account', act: 'account', arg: vp.names, logoObj: vp.logo }; if (it) return { label: it.label, sub: it.sub, act: it.act, arg: it.arg, logo: it.logo }; const p = a.providers[idx]; return p ? { label: p.label, sub: 'Live account', act: 'account', arg: p.names, logo: p.logo && p.logo.kind ? p.logo.kind : null } : null; }
  if (kind === 'integration') { const g = a.integrations[idx]; if (!g) return null; return { label: g.label, sub: g.via ? 'Via ' + g.via : (g.svcNames ? 'Akun ' + g.svcNames.join('/') : 'Launch Service'), act: g.via ? 'primary' : (g.svcNames ? 'account' : 'url'), arg: g.svcNames || g.url || null, logoObj: g.logo }; }
  if (kind === 'replica-integration') { const g = AGENT_REPLICA_INTEGRATIONS[idx]; const it = m && m.right[idx]; if (g && (!it || it.label !== g.label)) return { label: g.label, sub: g.openLabel || 'Launch Service', act: g.module ? 'module' : (g.svcNames ? 'account' : (g.docs ? 'docs' : 'url')), arg: g.module || g.svcNames || g.url || null, logoObj: g.logo }; return it ? { label: it.label, sub: it.sub, act: it.act, arg: it.arg, logo: it.logo } : null; }
  if (kind === 'exec') return { label: 'EXECUTE ACTIONS', sub: m ? m.execLabel : 'Jalankan ' + a.name, act: m ? m.execAct : 'primary', arg: m ? m.execArg : null, logo: 'agent' };
  if (kind === 'chip') { const c = m && m.chips[idx]; return c ? { label: c.label, sub: 'Tugas khas ' + a.name, act: 'command', arg: c.prompt, logo: 'icon:send' } : null; }
  return null;
}
function agentFeatureTpl(a, f) {
  const m = agentMenuOf(a);
  const logo = f.logoObj ? null : (f.logo || 'icon:doc');
  const prompt = 'Gunakan fitur ' + f.label + ' di ' + a.name + ': ';
  const nodes = [
    ['masuk', 'Masuk ' + f.label, f.sub || 'Dari tampilan awal hub', 'pemicu', logo, f.act, f.arg],
    ['status', 'Status nyata', 'Akun/CLI terdeteksi jujur', 'data', 'icon:check', f.act, f.arg],
    ['ai', a.name, m ? m.route : a.sub, 'ai', 'agent', 'command', prompt],
    ['jalan', 'Jalankan ' + f.label, f.sub || 'Jalur nyata fitur ini', 'integrasi', logo, f.act, f.arg],
    ['perintah', 'Command ' + a.name, 'Expert prompt fitur ini', 'keluaran', 'icon:send', 'command', prompt],
    ['grup', 'Group Room', 'Peserta ' + a.name, 'keluaran', 'icon:send', 'group', prompt],
    ['jadwal', 'Jadwalkan', a.id === 'n8n' ? 'Otomasi n8n terjadwal' : 'Via n8n terjadwal', 'jadwal', 'icon:check', a.id === 'n8n' ? 'automation' : 'schedule', 'Buat otomasi n8n terjadwal untuk fitur ' + f.label + ' di ' + a.name + ': '],
    ['docs', 'Dokumentasi resmi', a.name, 'data', 'icon:doc', 'docs', null],
  ];
  if (f.logoObj) { nodes[0][4] = null; nodes[3][4] = null; nodes[0].logoObj = f.logoObj; nodes[3].logoObj = f.logoObj; }
  /* Node khas agent itu sendiri (modul + kartu kanan + chip),
   * bukan tempelan umum: Codex Repo/Ubah Kode/Tes/Review Diff/
   * Perbaiki Bug/Buat PR/Terminal/MCP/Skill/AGENTS.md, Hermes
   * memori/perkakas/skill, n8n webhook/jadwal, dst. */
  const edges = [['masuk', 'status'], ['masuk', 'ai'], ['status', 'ai'], ['ai', 'jalan'], ['ai', 'perintah'], ['ai', 'grup'], ['ai', 'jadwal'], ['status', 'docs']];
  if (m) {
    m.modules.forEach((mm, i) => { const id = 'modul' + i; nodes.push([id, mm.label, mm.sub || '', 'data', 'icon:' + (mm.icon || 'doc'), 'module', mm.label]); edges.push(['ai', id]); });
    m.right.forEach((it, i) => { const id = 'khas' + i; nodes.push([id, it.label, it.sub || '', 'integrasi', it.logo || 'icon:doc', it.act, it.arg]); edges.push(['ai', id]); });
    m.chips.forEach((c, i) => { const id = 'chip' + i; nodes.push([id, c.label, 'Tugas khas ' + a.name, 'keluaran', 'icon:send', 'command', c.prompt]); edges.push(['ai', id]); });
    (m.expert || []).forEach((it, i) => { const id = 'expert' + i; nodes.push([id, it.label, it.sub || '', 'integrasi', it.logo || 'icon:doc', it.act, it.arg]); edges.push(['ai', id]); });
  }
  return { name: f.label, desc: 'Peta workflow fitur ' + f.label + ' di ' + a.name + ' — klik node untuk menjalankan jalur nyatanya.', nodes, edges };
}
function openAgentFeature(a, kind, idx, labelOverride) {
  const f = agentFeatureOf(a, kind, idx, labelOverride);
  if (!a || !f) return;
  renderAgentHubPage(a.id, f);
}
function agentFeatureViewHTML(a, f) {
  const tpl = agentFeatureTpl(a, f);
  agentFeatureState = { agentId: a.id, feature: f, tpl };
  const openPanel = (html) => html.replace('<details class="agent-feature-panel">', '<details class="agent-feature-panel" open>')
    .replace('<details class="agent-flow-panel">', '<details class="agent-flow-panel" open>');
  let out = '<div class="agent-feature-head">'
    + '<button type="button" class="agent-feature-back" data-prov-act="agent-feature-back" data-agent="' + esc(a.id) + '">← Kembali ke tampilan awal ' + esc(a.name) + '</button>'
    + '<div class="agent-feature-title"><b>' + esc(a.name) + ' — ' + esc(f.label) + '</b><span>' + esc(f.sub || '') + ' • Advanced Workflow Map fitur ini, klik node untuk menjalankan</span></div></div>';
  /* v1.5.40: tampilan klik = foto klik (peta workflow) agent ini,
   * node-node transparan aktif di atasnya; panel/aksi fitur nyata
   * (kanvas node, panel ahli, status) tetap di bawahnya. */
  out += agentPhotoStageHTML(a, true);
  out += '<section class="agent-flow-panel agent-feature-view" aria-label="Advanced Workflow Map ' + esc(f.label) + '">'
    + '<p class="agent-flow-desc">' + esc(tpl.desc) + ' Status node nyata; centang hanya sesudah node benar-benar dibuka/dijalankan.</p>'
    + agentFlowCanvasHTML(a, tpl, 'feature', 1) + '</section>';
  if (a.id === 'gemini-cli' || a.id === 'codex') out += agentGeminiCountsHTML(a);
  out += agentMenuStatusHTML(a);
  out += openPanel(agentFeaturePanelHTML(a));
  out += openPanel(agentFlowPanelHTML(a));
  if (a.id === 'n8n' && typeof automationListHTML === 'function') out += automationListHTML();
  out += '<div class="agent-module-modal" id="agentModuleModal" hidden><div class="agent-module-scrim" data-prov-act="agent-module-close"></div>'
    + '<div class="agent-module-card" role="dialog" aria-modal="true"><div class="agent-module-head"><h3 id="agentModuleTitle"></h3>'
    + '<button type="button" class="agent-module-x" data-prov-act="agent-module-close" aria-label="Tutup">✕</button></div>'
    + '<div class="agent-module-body" id="agentModuleBody"></div></div></div>';
  if (typeof commandPanelHTML === 'function') out += commandPanelHTML('agent:' + a.id);
  return out;
}
async function agentFlowNodeClick(a, tplIdx, nodeId, el) {
  const flows = agentFlowOf(a);
  const tpl = tplIdx === 'feature' && agentFeatureState && agentFeatureState.agentId === a.id
    ? agentFeatureState.tpl : (flows && flows[tplIdx]);
  const node = tpl && tpl.nodes.find((n) => n[0] === nodeId);
  if (!node) return;
  const item = { label: node[1], sub: node[2], act: node[5], arg: node[6] };
  if (item.act === 'schedule') {
    showHomePage('agent-n8n');
    setTimeout(() => openAgentCommand('n8n', item.arg || ''), 60);
  } else {
    await agentMenuAct(a, item);
  }
  agentFlowDone.add(a.id + ':' + tplIdx + ':' + nodeId);
  if (el && el.isConnected) {
    const s = el.querySelector('.flow-node-status');
    if (s) { s.className = 'flow-node-status done'; s.textContent = '✓ sudah dijalankan sesi ini'; }
  }
}
function agentRefreshCliStatus(a) {
  const m = agentMenuOf(a);
  const el = document.getElementById('agentCliStatus');
  if (!m || !m.cli || !el || !window.istana.cliDetect) return;
  const apply = () => {
    const d = (cliDetectCache || []).find((x) => x.name === m.cli);
    const cur = document.getElementById('agentCliStatus');
    if (!cur || !d) return;
    cur.textContent = d.status === 'installed' ? 'CLI ' + m.cli + ': terpasang ✓ ' + (d.version || '')
      : d.status === 'missing' ? 'CLI ' + m.cli + ': belum terpasang — tombol Install CLI (perintah persis + persetujuanmu)'
      : 'CLI ' + m.cli + ': tidak bisa dideteksi otomatis' + (d.error ? ' (' + d.error + ')' : '');
    /* v1.5.35: status node CLI di Peta Workflow ikut diperbarui. */
    const fp = document.querySelector('.agent-flow-panel');
    if (fp && homePage === 'agent' && currentAgent === a.id) fp.outerHTML = agentFlowPanelHTML(a);
  };
  if (cliDetectCache) { apply(); return; }
  window.istana.cliDetect().then((r) => { cliDetectCache = (r && r.tools) || []; apply(); }).catch(() => { cliDetectCache = []; apply(); });
}
function openAgentCommand(agentId, prompt) {
  if (typeof commandState !== 'function' || typeof commandRerenderPanel !== 'function') return;
  const key = 'agent:' + agentId;
  const st = commandState(key);
  st.open = true;
  if (prompt != null) st.text = prompt;
  commandRerenderPanel(key);
  const input = document.querySelector('#cmd-panel-agent-' + agentId + ' .cmd-input');
  if (input) { input.focus(); input.scrollIntoView({ block: 'nearest' }); }
}
async function agentCliRun(a) {
  const m = agentMenuOf(a);
  const c = m && m.cli ? CLI_TOOLS.find((x) => x.name === m.cli) : null;
  if (!c) { toast(a.name + ' tidak punya CLI yang dijalankan AkunHub — buka aplikasi/web resminya.'); return; }
  if (!cliFolder) {
    const r = await window.istana.cliPickFolder();
    if (!r || !r.ok) { toast('Pilih folder proyek dulu untuk menjalankan ' + c.name + '.'); return; }
    cliFolder = r.folder;
  }
  const ok = await window.istana.confirm('Jalankan ' + c.name + ' di terminal yang terlihat?\n\nFolder proyek: ' + cliFolder + '\nPerintah CLI resmi ' + c.name + ' berjalan di folder itu; kamu bisa menghentikannya di terminal.');
  if (!ok || !ok.confirmed) return;
  const r = await window.istana.cliRun({ name: c.name, confirmed: true, folder: cliFolder, useRouter: cliUseRouter });
  toast(r && r.ok ? c.name + ' dijalankan di terminal folder proyek.' : String((r && r.error) || 'Gagal menjalankan ' + c.name + '.'));
  logEvent('Agent ' + a.name + ' CLI dijalankan: ' + c.name);
}
async function agentCliInstall(a) {
  const m = agentMenuOf(a);
  const c = m && m.cli ? CLI_TOOLS.find((x) => x.name === m.cli) : null;
  if (!c) { toast(a.name + ' dipasang dari situs/aplikasi resminya.'); return; }
  const ok = await window.istana.confirm('Install ' + c.name + '?\n\nPerintah persis yang akan dijalankan di terminal yang terlihat (kamu bisa menghentikannya):\n\n' + c.cmd);
  if (!ok || !ok.confirmed) return;
  const r = await window.istana.cliInstall({ name: c.name, confirmed: true, folder: cliFolder || undefined });
  toast(r && r.ok ? 'Terminal install ' + c.name + ' dibuka — lihat outputnya di sana.' : String((r && r.error) || 'Gagal membuka terminal install.'));
  cliDetectCache = null;
}
async function agentMenuAct(a, item) {
  if (!a || !item) return;
  const act = item.act; const arg = item.arg;
  if (act === 'cli-run') { await agentCliRun(a); return; }
  if (act === 'cli-install') { await agentCliInstall(a); return; }
  if (act === 'command') { openAgentCommand(a.id, arg || ''); return; }
  if (act === 'group') { agentOpenGroup(a, arg || ''); return; }
  if (act === 'docs') { try { await window.istana.openExternal(AGENT_DOCS_URL[a.id] || 'https://docs.n8n.io/'); } catch (e) { toast(String((e && e.message) || e)); } return; }
  if (act === 'primary' || act === 'automation') { await openAgentPrimary(a); return; }
  if (act === 'module') { showAgentModule(a.id, 0, arg || item.label); return; }
  if (act === 'url') { await openBrowserTabInternal({ url: arg, partition: 'persist:browser', name: item.label, serviceId: 'browser', accountId: 'browser' }); return; }
  if (act === 'account') {
    const svc = agentServiceByNames(arg || []);
    if (svc) {
      const list = accounts.filter((x) => x.serviceId === svc.id);
      if (list.length > 0) { await openAccount(list[0]); return; }
      await openBrowserTabInternal({ url: svc.url, partition: 'persist:browser', name: svc.name, serviceId: svc.id, accountId: 'browser' });
      return;
    }
    toast('Layanan ' + item.label + ' belum ditambahkan — tambahkan dari Providers, lalu login di tabnya.');
    showHomePage('providers');
  }
}
function agentOpenGroup(a, prompt) {
  groupMode = 'personal';
  groupPersonal = new Set(['agent:' + a.id]);
  groupTarget = 'all';
  showHomePage('group');
  const input = $('#groupInput');
  if (input && prompt) input.value = prompt;
  toast('Group Room: peserta ' + a.name + ' dipilih. ' + (['claude-code', 'codex', 'gemini-cli'].includes(a.id) ? 'Pilih folder proyek CLI di Group Room, lalu Kirim.' : 'Lengkapi perintahnya lalu Kirim.'));
}

/* v1.4.3: perbaikan visual replika — latar nebula dari frame video
 * n8n sendiri (agent-replica-bg.webp, blur+gelap), tepi robot
 * feather, kartu putih robot polos (logo+nama n8n terhapus dari
 * frame turunan, MP4 asli utuh), logo agent kecil mengikuti kartu,
 * nama tanpa pelat, label integrasi jujur "Buka layanan".
 * v1.4.1: semua halaman AI agent replika 100% video n8n user —
 * susunan, ukuran, kartu modul/provider/integrasi, robot lingkar,
 * judul, EXECUTE ACTIONS persis video. Yang diganti hanya logo
 * tengah, nama agent, dan kata-kata khas agent (subtitle = ucapan
 * agent, klik robot ganti ucapan). n8n sendiri tetap video asli.
 * Kartu provider/integrasi memakai templat video yang sama persis;
 * jumlah akun dihitung nyata dari store. */
const AGENT_REPLICA_MODULES = [
  { icon: 'brain', label: 'MEMORY', x: 28.6, y: 16.3, w: 12.7, h: 11.4 },
  { icon: 'tools', label: 'TOOLS', x: 42.8, y: 16.3, w: 12.7, h: 11.4 },
  { icon: 'vector', label: 'VECTOR STORE', x: 57.1, y: 16.3, w: 12.7, h: 11.4 },
];
const AGENT_REPLICA_PROVIDERS = [
  { label: 'OpenAI', names: ['OpenAI', 'ChatGPT'], logo: { kind: 'openai' }, color: '#2dd4bf', x: 4.0, y: 30.2, w: 19.1, h: 13.6 },
  { label: 'Claude', names: ['Claude', 'Anthropic'], logo: { kind: 'claude' }, color: '#fb923c', x: 4.0, y: 45.7, w: 19.1, h: 13.6 },
  { label: 'Gemini', names: ['Gemini', 'Google AI Studio'], logo: { kind: 'gemini' }, color: '#3b82f6', x: 4.0, y: 61.2, w: 19.1, h: 14.3 },
  { label: 'DeepSeek', names: ['DeepSeek'], logo: { kind: 'file', src: 'assets/providers/deepseek.svg' }, color: '#5786FE', preset: 'DeepSeek', x: 4.0, y: 77.2, w: 19.1, h: 13.7 },
];
const AGENT_REPLICA_INTEGRATIONS = [
  { label: 'Slack', logo: { kind: 'file', src: 'assets/slack.svg' }, url: 'https://slack.com/', x: 75.2, y: 32.1, w: 19.0, h: 8.5 },
  { label: 'CRM', logo: { kind: 'file', src: 'assets/salesforce.svg' }, url: 'https://www.salesforce.com/', x: 75.2, y: 42.0, w: 19.0, h: 8.5 },
  { label: 'Database', logo: { kind: 'generic', icon: 'database' }, module: 'VECTOR STORE', openLabel: 'Inspect Module', x: 75.2, y: 51.9, w: 19.0, h: 8.5 },
  { label: 'Email', logo: { kind: 'file', src: 'assets/gmail.svg' }, svcNames: ['Gmail'], x: 75.2, y: 61.7, w: 19.0, h: 8.5 },
  { label: 'API', logo: { kind: 'generic', icon: 'gear' }, docs: true, x: 75.2, y: 71.6, w: 19.0, h: 8.5 },
  { label: 'Docs', logo: { kind: 'generic', icon: 'doc' }, docs: true, x: 75.2, y: 81.4, w: 19.0, h: 8.5 },
];
function agentReplicaStageHTML(a) {
  const pos = (c) => 'left:' + c.x + '%;top:' + c.y + '%;width:' + c.w + '%;height:' + c.h + '%';
  const lines = (window.AGENT_TALK || {})[a.id] || [a.sub];
  let out = '<div class="agent-replica-stage" data-agent-replica="' + esc(a.id) + '">';
  out += '<div class="agent-replica-frame"></div><div class="agent-replica-inner"></div>';
  out += '<button type="button" class="agent-replica-back" data-prov-act="agent-back">← AI Agent</button>';
  out += '<div class="agent-replica-title">' + esc(a.center.title + ' AI Agent') + '</div>';
  out += '<div class="agent-replica-sub" id="agentTalkText">' + esc(lines[0]) + '</div>';
  out += '<button type="button" class="agent-replica-primary" data-prov-act="agent-primary" data-agent="' + esc(a.id) + '">' + esc(a.primary.label) + '</button>';
  /* v1.5.36: gelembung kata bergerak kayak video Gemini CLI. */
  out += '<div class="agent-replica-bubble">' + esc(lines[1] || lines[0]) + '</div>';
  /* garis putus modul -> lingkar, persis video */
  out += '<svg class="agent-replica-wires" viewBox="0 0 1280 720" preserveAspectRatio="none" aria-hidden="true">'
    + '<path d="M445 205 C470 245 540 250 590 262" /><path d="M640 205 L640 258" /><path d="M835 205 C810 245 740 250 690 262" />'
    + '<path class="agent-replica-arrow" d="M640 655 L640 692 M628 680 L640 694 L652 680" /></svg>';
  const menu = agentMenuOf(a);
  const modulePos = AGENT_REPLICA_MODULES;
  out += (menu ? menu.modules : AGENT_REPLICA_MODULES).map((m, i) => '<button type="button" class="agent-replica-card agent-replica-module" style="' + pos(modulePos[i]) + ';animation-delay:' + (i * 0.6) + 's" data-prov-act="agent-module" data-agent="' + esc(a.id) + '" data-idx="' + i + '" data-label="' + esc(m.label) + '" title="' + esc(m.label + (m.sub ? ' — ' + m.sub : '')) + '">'
    + '<span class="agent-replica-module-ico">' + agentIconSVG(m.icon, '#c084fc') + '</span><span>' + esc(m.label) + '</span>'
    + (m.sub ? '<span class="agent-replica-module-sub">' + esc(m.sub) + '</span>' : '') + '</button>').join('');
  const leftPos = AGENT_REPLICA_PROVIDERS;
  out += (menu ? menu.left : AGENT_REPLICA_PROVIDERS).map((p, i) => {
    const n = p.act === 'account' ? agentAccountCount(p.arg || []) : 0;
    const st = p.act === 'account'
      ? (n > 0 ? '<span class="agent-replica-status ok">● ' + n + (n === 1 ? ' account' : ' accounts') + '</span>' : '<span class="agent-replica-status idle">○ No accounts yet</span>')
      : '<span class="agent-replica-status via">' + esc(p.sub || '') + '</span>';
    return '<button type="button" class="agent-replica-card agent-replica-provider' + (n > 0 ? ' has' : '') + '" style="' + pos(leftPos[i]) + ';animation-delay:' + (1.8 + i * 0.6) + 's" data-prov-act="agent-menu-left" data-agent="' + esc(a.id) + '" data-idx="' + i + '" title="' + esc(p.label + (p.sub ? ' — ' + p.sub : '')) + '">'
      + '<span class="agent-replica-provider-logo">' + agentMenuLogoHTML(p.logo) + '</span>'
      + '<span class="agent-replica-provider-line"><b>' + esc(p.label) + '</b>' + st + '</span></button>';
  }).join('');
  const rightPos = AGENT_REPLICA_INTEGRATIONS;
  out += (menu ? menu.right : AGENT_REPLICA_INTEGRATIONS).map((g, i) => {
    const n = g.act === 'account' ? agentAccountCount(g.arg || []) : 0;
    const st = g.act === 'account'
      ? (n > 0 ? '<span class="agent-replica-status ok">● ' + n + (n === 1 ? ' account' : ' accounts') + '</span>' : '<span class="agent-replica-status idle">○ No accounts yet</span>')
      : '<span class="agent-replica-status via">' + esc(g.sub || 'Launch Service') + '</span>';
    return '<button type="button" class="agent-replica-card agent-replica-integration' + (n > 0 ? ' has' : '') + '" style="' + pos(rightPos[i]) + ';animation-delay:' + (4.2 + i * 0.6) + 's" data-prov-act="agent-menu-right" data-agent="' + esc(a.id) + '" data-idx="' + i + '" title="' + esc(g.label + (g.sub ? ' — ' + g.sub : '')) + '">'
      + '<span class="agent-replica-integration-logo">' + agentMenuLogoHTML(g.logo) + '</span>'
      + '<span class="agent-replica-integration-text"><b>' + esc(g.label) + '</b>' + st + '</span></button>';
  }).join('');
  /* robot lingkar persis video: 3 frame asli video bergantian halus */
  out += '<button type="button" class="agent-replica-center" data-prov-act="agent-talk-next" data-agent="' + esc(a.id) + '" data-idx="0" title="Klik robot — ucapan berikutnya">'
    + '<img class="agent-replica-ring-img f1" src="assets/agent-robot-ring-1.webp" alt="" />'
    + '<img class="agent-replica-ring-img f2" src="assets/agent-robot-ring-2.webp" alt="" />'
    + '<img class="agent-replica-ring-img f3" src="assets/agent-robot-ring-3.webp" alt="" />'
    + '<span class="agent-replica-center-logo">' + agentCenterLogoHTML(a) + '</span>'
    + '<span class="agent-replica-center-name' + (a.center.title.length > 10 ? ' long' : '') + '">' + esc(a.center.title) + '</span>'
    + '<span class="agent-replica-center-sub">AI AGENT</span></button>';
  if (menu && menu.chips && menu.chips.length) out += '<div class="agent-replica-chips">' + menu.chips.slice(0, 4).map((c, i) => '<button type="button" class="agent-replica-chip" data-prov-act="agent-chip" data-agent="' + esc(a.id) + '" data-idx="' + i + '">' + esc(c.label) + '</button>').join('') + '</div>';
  out += '<button type="button" class="agent-replica-exec" data-prov-act="agent-action" data-agent="' + esc(a.id) + '" title="' + esc(menu ? menu.execLabel : 'EXECUTE ACTIONS') + '">EXECUTE ACTIONS</button>';
  out += '</div>';
  return out;
}

function renderAgentHubPage(id, feature, forceInitial) {
  const a = window.agentById(id) || window.agentById('n8n');
  const el = $('#page-agent');
  if (!el || !a) return;
  /* v1.5.36: masuk hub langsung lihat video tampilan awal;
   * klik fitur masuk peta workflow fitur itu. */
  if (forceInitial) agentFeatureState = null;
  const activeFeature = feature || (!forceInitial && agentFeatureState && agentFeatureState.agentId === a.id ? agentFeatureState.feature : null);
  const scroller = document.getElementById('homeContent');
  if (scroller && (feature || forceInitial)) scroller.scrollTop = 0;
  if (activeFeature) {
    let fout = '<div class="agent-hub" style="--ag-accent:' + esc(a.accent) + '">';
    fout += agentFeatureViewHTML(a, activeFeature);
    fout += '</div>';
    el.innerHTML = fout;
    bindCustomLogoFallbacks();
    agentRefreshCliStatus(a);
    return;
  }
  /* v1.5.40: tampilan awal hub 21 agent = foto awal final agent
   * itu + hotspot transparan aktif (kartu/modul/robot/tombol
   * oranye/EXECUTE) ke fitur ahli via openAgentFeature. Klik
   * fitur masuk foto klik (peta workflow) + panel nyata. */
  let out = '<div class="agent-hub" style="--ag-accent:' + esc(a.accent) + '">';
  out += agentPhotoStageHTML(a, false);
  out += '<div class="agent-first-hint">Klik kartu/fitur di foto (modul, kartu kiri/kanan, robot, tombol oranye, EXECUTE ACTIONS) untuk masuk peta workflow fitur itu.</div>';
  if (a.id === 'gemini-cli' || a.id === 'codex') out += agentGeminiCountsHTML(a);
  out += agentMenuStatusHTML(a);
  out += agentFeaturePanelHTML(a);
  out += '<div class="agent-module-modal" id="agentModuleModal" hidden><div class="agent-module-scrim" data-prov-act="agent-module-close"></div>'
    + '<div class="agent-module-card" role="dialog" aria-modal="true"><div class="agent-module-head"><h3 id="agentModuleTitle"></h3>'
    + '<button type="button" class="agent-module-x" data-prov-act="agent-module-close" aria-label="Tutup">✕</button></div>'
    + '<div class="agent-module-body" id="agentModuleBody"></div></div></div>';
  if (typeof commandPanelHTML === 'function') out += commandPanelHTML('agent:' + a.id);
  if (a.id === 'n8n' && typeof automationListHTML === 'function') out += automationListHTML();
  out += '</div>';
  el.innerHTML = out;
  bindCustomLogoFallbacks();
  agentRefreshCliStatus(a);
}
/* ---------------- Detail modul agen (v1.1.33) ----------------
 * Modul atas (MEMORY/TOOLS/VECTOR STORE, TERMINAL/FILE/GIT/MCP, ...)
 * bisa diklik dan membuka tampilan detail isinya. Isi JUJUR: hanya data
 * nyata dari store AkunHub (jumlah akun, layanan yang terhubung, perintah
 * CLI resmi) — kalau AkunHub tidak punya fiturnya (mis. tidak ada vector
 * store sendiri), dikatakan apa adanya dan diarahkan ke layanan terkait.
 * Tidak ada data palsu di sini. */
const AGENT_CLI_TOOL = { 'claude-code': 'Claude Code', codex: 'OpenAI Codex', 'gemini-cli': 'Gemini CLI', aider: 'Aider', openclaw: 'OpenClaw', 'hermes-agent': 'Hermes Agent', 'open-interpreter': 'Open Interpreter', 'browser-use': 'Browser Use', openhands: 'OpenHands', crewai: 'CrewAI', autogen: 'AutoGen', langgraph: 'LangGraph', autogpt: 'AutoGPT' };
const AGENT_DOCS_URL = {
  'claude-code': 'https://code.claude.com/docs/en/overview',
  codex: 'https://developers.openai.com/codex/',
  'gemini-cli': 'https://geminicli.com/docs/',
  antigravity: 'https://antigravity.google/',
  n8n: 'https://docs.n8n.io/',
  /* v1.1.34: Top 20 AI Agent. */
  manus: 'https://manus.im/',
  openclaw: 'https://openclaw.ai/',
  'hermes-agent': 'https://hermesagents.net/',
  devin: 'https://devin.ai/',
  'cursor-agent': 'https://cursor.com/docs',
  windsurf: 'https://docs.windsurf.com/',
  'replit-agent': 'https://docs.replit.com/',
  crewai: 'https://docs.crewai.com/',
  autogen: 'https://microsoft.github.io/autogen/',
  langgraph: 'https://langchain-ai.github.io/langgraph/',
  'browser-use': 'https://docs.browser-use.com/',
  openhands: 'https://docs.all-hands.dev/',
  aider: 'https://aider.chat/docs/',
  cline: 'https://docs.cline.bot/',
  autogpt: 'https://agpt.co/docs/',
  'open-interpreter': 'https://docs.openinterpreter.com/',
};
const AGENT_MCP_PATH = {
  'claude-code': 'C:\\Users\\%USERNAME%\\.claude.json (bagian "mcpServers") atau .mcp.json di folder proyek',
  codex: 'C:\\Users\\%USERNAME%\\.codex\\config.toml (bagian [mcp_servers])',
  'gemini-cli': 'C:\\Users\\%USERNAME%\\.gemini\\settings.json (bagian "mcpServers")',
  antigravity: 'Diatur di dalam IDE Antigravity (menu MCP) — bukan file di AkunHub',
  n8n: 'n8n memakai node MCP / HTTP Request di dalam workflow — bukan file di AkunHub',
  /* v1.1.34: hanya OpenClaw yang punya jalur file MCP terdokumentasi
   * di antara agen baru. */
  openclaw: 'C:\\Users\\%USERNAME%\\.openclaw\\openclaw.json (server MCP diatur di file konfigurasi OpenClaw)',
};
function agentModuleNote(text) {
  return '<p class="agent-module-note">' + text + '</p>';
}
function agentModuleRows(items) {
  return '<div class="agent-module-list">' + items.map((it) => '<div class="agent-module-row">'
    + '<span class="logo-tile sm">' + it.logo + '</span>'
    + '<span class="agent-module-row-text"><b>' + esc(it.name) + '</b><span>' + esc(it.sub) + '</span></span>'
    + (it.btn || '') + '</div>').join('') + '</div>';
}
function agentModuleDetailHTML(a, m) {
  const label = m.label;
  const openBtn = (act, attrs, text) => '<button type="button" class="prov-btn primary" data-prov-act="' + act + '" ' + attrs + '>' + esc(text) + '</button>';
  const primaryBtn = openBtn('agent-primary', 'data-agent="' + esc(a.id) + '"', a.primary.label);
  const docsBtn = openBtn('cli-docs', 'data-url="' + esc(AGENT_DOCS_URL[a.id] || 'https://docs.n8n.io/') + '"', 'Buka dokumentasi');
  const cli = AGENT_CLI_TOOL[a.id] ? CLI_TOOLS.find((c) => c.name === AGENT_CLI_TOOL[a.id]) : null;
  const cliBlock = cli ? '<p class="agent-module-note">Perintah instal resmi:</p><p><span class="prov-code">' + esc(cli.cmd) + '</span> '
    + '<button type="button" class="prov-btn" data-prov-act="cli-copy" data-cmd="' + esc(cli.cmd) + '">Salin</button></p>' : '';
  if (label === 'MEMORY' || label === 'PERSISTENT MEMORY' || label === 'PROJECT MEMORY') {
    const rows = a.providers.map((p, i) => {
      const n = agentAccountCount(p.names);
      return { logo: agentLogoHTML(p.logo), name: p.label, sub: n > 0 ? fmtAccounts(n) + ' — memori & konteks tersimpan di layanan ini' : 'Belum ada akun — tambahkan akun untuk memakai memorinya', btn: openBtn('agent-provider', 'data-agent="' + esc(a.id) + '" data-idx="' + i + '"', n > 0 ? 'Buka' : 'Tambah akun') };
    });
    return agentModuleNote('AkunHub tidak menyimpan memori agen sendiri — memori & konteks tersimpan di layanan yang terhubung / model AI. Di bawah ini akun nyata yang memegang datanya:')
      + agentModuleRows(rows) + '<p style="margin-top:12px">' + primaryBtn + '</p>';
  }
  if (label === 'TOOLS' || label === 'TOOL ORCHESTRATION') {
    const rows = a.integrations.map((g, i) => {
      const n = g.svcNames ? agentAccountCount(g.svcNames) : 0;
      const sub = g.via ? 'Via ' + g.via + ' (diatur di dalam ' + g.via + ', bukan di AkunHub)'
        : g.svcNames ? (n > 0 ? fmtAccounts(n) + ' — akun AkunHub' : 'Belum ada akun') : 'Dibuka dari situs resminya';
      return { logo: agentLogoHTML(g.logo), name: g.label, sub, btn: openBtn('agent-integration', 'data-agent="' + esc(a.id) + '" data-idx="' + i + '"', 'Buka') };
    });
    return agentModuleNote('Perkakas yang bisa dipakai agen ini — status dihitung dari akun yang benar-benar ada di AkunHub:')
      + agentModuleRows(rows);
  }
  if (label === 'VECTOR STORE') {
    const db = a.integrations.findIndex((g) => g.label === 'Database');
    return agentModuleNote('AkunHub tidak punya vector store sendiri. Data vektor tersimpan di database / layanan yang terhubung ke agen ini — bukan di aplikasi ini, jadi tidak ada daftar isi yang bisa ditampilkan di sini.')
      + (db >= 0 ? agentModuleRows([{ logo: agentLogoHTML(a.integrations[db].logo), name: 'Database', sub: a.id === 'n8n' ? 'Via n8n (diatur di dalam workflow n8n)' : 'Detail vector store ' + a.name + ' — data tersimpan di layanan terhubung, bukan di AkunHub', btn: openBtn('agent-integration', 'data-agent="' + esc(a.id) + '" data-idx="' + db + '"', a.id === 'n8n' ? 'Buka n8n' : 'Inspect Module') }]) : '')
      + '<p style="margin-top:12px">' + primaryBtn + '</p>';
  }
  if (label === 'TERMINAL') {
    if (!cli) return agentModuleNote('Antigravity punya terminal sendiri di dalam IDE-nya — AkunHub tidak menjalankan terminal di aplikasi ini. Buka IDE-nya untuk memakai terminalnya.') + '<p>' + primaryBtn + '</p>';
    return agentModuleNote('AkunHub tidak menjalankan terminal di dalam aplikasi — terminal berjalan di PC kamu lewat CLI resmi di bawah ini.')
      + cliBlock + '<p>' + docsBtn + '</p>';
  }
  if (label === 'FILE' || label === 'FILE OPERATIONS') {
    return agentModuleNote('AkunHub tidak membuka / mengedit file proyek kamu — file dikelola oleh CLI agen di PC kamu, di folder proyek masing-masing.')
      + cliBlock + '<p>' + docsBtn + '</p>';
  }
  if (label === 'GIT' || label === 'GIT WORKFLOW') {
    return agentModuleNote('Git berjalan di terminal PC kamu lewat CLI agen — AkunHub tidak menyimpan riwayat git sendiri. Repositori dibuka di tab internal.')
      + cliBlock
      + '<p>' + openBtn('open-provider-site', 'data-url="https://github.com/" data-name="GitHub"', 'Buka GitHub') + ' ' + docsBtn + '</p>';
  }
  if (label === 'MCP' || label === 'MCP INTEGRATION') {
    return agentModuleNote('AkunHub tidak mengelola server MCP — server MCP diatur di file konfigurasi CLI di PC kamu:')
      + '<p class="agent-module-note">File konfigurasi: <span class="prov-code">' + esc(AGENT_MCP_PATH[a.id] || '') + '</span></p>'
      + agentModuleNote('Tidak ada daftar server MCP di AkunHub karena belum ada yang dikonfigurasi di sini — yang tampil di atas adalah lokasi file aslinya, bukan data palsu.')
      + '<p>' + docsBtn + '</p>';
  }
  if (label === 'SANDBOX' || label === 'SANDBOX EXECUTION') {
    return agentModuleNote('Sandbox berjalan di dalam Codex CLI di PC kamu — AkunHub tidak menjalankan sandbox sendiri dan tidak menampilkan status sandbox palsu.')
      + cliBlock + '<p>' + docsBtn + '</p>';
  }
  if (label === 'AGENTS.MD') {
    return agentModuleNote('File AGENTS.md tinggal di repositori proyek kamu (satu file per proyek) dan dibaca oleh Codex saat bekerja — AkunHub tidak menyimpan atau mengedit file proyek.')
      + cliBlock + '<p>' + docsBtn + '</p>';
  }
  if (label === 'WEB SEARCH') {
    const n = agentAccountCount(['Gemini', 'Google AI Studio']);
    return agentModuleNote('Pencarian web (grounding) di Gemini CLI memakai akun Gemini kamu yang terhubung di AkunHub:')
      + agentModuleRows([{ logo: window.logoForService({ name: 'Gemini', custom: false, id: 'gemini' }), name: 'Gemini', sub: n > 0 ? fmtAccounts(n) + ' — grounding memakai akun ini' : 'Belum ada akun Gemini — tambahkan akun untuk memakai grounding', btn: openBtn('agent-provider', 'data-agent="' + esc(a.id) + '" data-idx="0"', n > 0 ? 'Buka' : 'Tambah akun') }])
      + '<p style="margin-top:12px">' + docsBtn + '</p>';
  }
  if (label === 'EDITOR' || label === 'BROWSER' || label === 'AGENT EDITOR' || label === 'BROWSER CONTROL') {
    const what = (label === 'EDITOR' || label === 'AGENT EDITOR') ? 'editor kode' : 'browser';
    return agentModuleNote('Antigravity punya ' + what + ' sendiri di dalam IDE-nya — AkunHub tidak menjalankan ' + what + ' agen di aplikasi ini. Buka IDE-nya untuk memakai ' + what + 'nya. (AkunHub sendiri membuka layanan di tab internal.)')
      + '<p>' + primaryBtn + ' ' + docsBtn + '</p>';
  }
  const menu = agentMenuOf(a);
  const mm = menu ? menu.modules.find((x) => x.label === label) : null;
  if (mm) {
    return agentModuleNote('<b>' + esc(a.name) + ' — ' + esc(mm.label) + ':</b> ' + esc(mm.sub) + '. ' + esc(menu.cap))
      + cliBlock
      + '<p>' + primaryBtn + ' ' + openBtn('agent-command', 'data-agent="' + esc(a.id) + '"', '✦ Suruh AI Agent') + ' '
      + openBtn('agent-group', 'data-agent="' + esc(a.id) + '"', 'Group Room') + ' ' + docsBtn + '</p>';
  }
  return agentModuleNote('Modul "' + label + '" belum punya tampilan isi sendiri di AkunHub — tidak ada data palsu yang ditampilkan. Buka agennya untuk memakai modul ini di layanan aslinya.')
    + '<p>' + primaryBtn + '</p>';
}
function showAgentModule(agentId, idx, labelOverride) {
  const a = window.agentById(agentId);
  const modal = document.getElementById('agentModuleModal');
  if (!a || !modal || (!a.modules[idx] && !labelOverride)) return;
  const m = labelOverride ? { label: labelOverride } : a.modules[idx];
  document.getElementById('agentModuleTitle').textContent = a.name + ' — ' + m.label;
  document.getElementById('agentModuleBody').innerHTML = agentModuleDetailHTML(a, m);
  modal.hidden = false;
  bindCustomLogoFallbacks();
}
function closeAgentModule() {
  const modal = document.getElementById('agentModuleModal');
  if (modal) modal.hidden = true;
}
function showAgentHub(id) {
  if (typeof window.agentById !== 'function' && typeof window.ensureFeature === 'function') {
    window.ensureFeature('command').then(() => showAgentHub(id)).catch(() => {});
    return;
  }
  currentAgent = window.agentById(id) ? id : 'n8n';
  agentFeatureState = null;
  showHomePage('agent');
}
function drawAgentWires() {
  const wrap = document.getElementById('agentDiagram');
  const svg = document.getElementById('agentWires');
  if (!wrap || !svg || homePage !== 'agent') return;
  const wr = wrap.getBoundingClientRect();
  if (wr.width < 10) return;
  svg.setAttribute('viewBox', '0 0 ' + wr.width + ' ' + wr.height);
  const rel = (el) => {
    const r = el.getBoundingClientRect();
    return { x: r.left - wr.left, y: r.top - wr.top, w: r.width, h: r.height };
  };
  const ring = document.getElementById('agentRing');
  if (!ring) return;
  const rr = rel(ring);
  const cx = rr.x + rr.w / 2, cy = rr.y + rr.h / 2, rad = rr.w / 2;
  let s = '';
  const chevR = (x, y, color) => '<path d="M' + (x - 9) + ' ' + (y - 6) + ' L' + x + ' ' + y + ' L' + (x - 9) + ' ' + (y + 6) + '" fill="none" stroke="' + color + '" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/>';
  const chevD = (x, y, color) => '<path d="M' + (x - 6) + ' ' + (y - 9) + ' L' + x + ' ' + y + ' L' + (x + 6) + ' ' + (y - 9) + '" fill="none" stroke="' + color + '" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/>';
  document.querySelectorAll('#agentDiagram [data-wire-left]').forEach((el) => {
    const r = rel(el);
    const x1 = r.x + r.w, y1 = r.y + r.h / 2;
    const x2 = cx - rad + 4, y2 = cy + (y1 - cy) * 0.35;
    const color = el.dataset.wireColor || '#8b5cf6';
    s += '<path d="M' + x1 + ' ' + y1 + ' C ' + (x1 + 55) + ' ' + y1 + ', ' + (x2 - 55) + ' ' + y2 + ', ' + x2 + ' ' + y2 + '" fill="none" stroke="' + color + '" stroke-width="2.5" style="filter:drop-shadow(0 0 5px ' + color + ')"/>' + chevR(x2, y2, color);
  });
  document.querySelectorAll('#agentDiagram [data-wire-right]').forEach((el) => {
    const r = rel(el);
    const x1 = cx + rad - 4, y1 = cy + (r.y + r.h / 2 - cy) * 0.35;
    const x2 = r.x, y2 = r.y + r.h / 2;
    const color = '#a855f7';
    s += '<path d="M' + x1 + ' ' + y1 + ' C ' + (x1 + 55) + ' ' + y1 + ', ' + (x2 - 55) + ' ' + y2 + ', ' + x2 + ' ' + y2 + '" fill="none" stroke="' + color + '" stroke-width="2.5" style="filter:drop-shadow(0 0 5px ' + color + ')"/>' + chevR(x2, y2, color);
  });
  document.querySelectorAll('#agentDiagram [data-wire-top]').forEach((el) => {
    const r = rel(el);
    const x1 = r.x + r.w / 2, y1 = r.y + r.h;
    const x2 = cx + (x1 - cx) * 0.45, y2 = cy - rad + 2;
    const color = '#a855f7';
    s += '<path d="M' + x1 + ' ' + y1 + ' C ' + x1 + ' ' + (y1 + 34) + ', ' + x2 + ' ' + (y2 - 34) + ', ' + x2 + ' ' + y2 + '" fill="none" stroke="' + color + '" stroke-width="2" stroke-dasharray="5 5" opacity="0.85"/>';
  });
  const bar = document.querySelector('#agentDiagram [data-wire-bottom]');
  if (bar) {
    const br = rel(bar);
    const color = '#38bdf8';
    s += '<path d="M' + cx + ' ' + (cy + rad - 2) + ' L' + cx + ' ' + br.y + '" fill="none" stroke="' + color + '" stroke-width="2.5" style="filter:drop-shadow(0 0 5px ' + color + ')"/>' + chevD(cx, br.y, color);
  }
  svg.innerHTML = s;
}
async function addPresetService(name) {
  const p = window.PRESET_PROVIDERS.find((x) => x.name === name);
  if (!p) return;
  const id = window.presetServiceId(p.name);
  if (SERVICES.some((s) => s.id === id || s.name.toLowerCase() === p.name.toLowerCase())) return;
  customServices.push({ id, name: p.name, url: p.url, tab: 'ai', slug: p.slug, logo: p.logo || '', logoUrl: '', custom: true });
  mergeServices();
  await persist();
  render();
  logEvent('Layanan ditambahkan dari hub agen: ' + p.name);
  toast('"' + p.name + '" ditambahkan sebagai layanan.');
  if (homePage === 'agent') renderAgentHubPage(currentAgent);
}
async function openAgentPrimary(agent) {
  if (agent.primary.service) {
    const svc = SERVICES.find((s) => s.name.toLowerCase() === agent.primary.service.toLowerCase());
    if (svc) {
      const list = accounts.filter((a) => a.serviceId === svc.id);
      if (list.length > 0) { await openAccount(list[0]); return; }
      await openBrowserTabInternal({ url: svc.url, partition: 'persist:browser', name: svc.name, serviceId: svc.id, accountId: 'browser' });
      return;
    }
  }
  if (agent.primary.url) {
    /* v1.1.34: agen framework/CLI tanpa akun untuk dibuka — primary-nya
     * membuka situs resmi di tab browser internal. */
    await openBrowserTabInternal({ url: agent.primary.url, partition: 'persist:browser', name: agent.name, serviceId: 'browser', accountId: 'browser' });
    return;
  }
  if (agent.primary.preset) {
    const p = window.PRESET_PROVIDERS.find((x) => x.name === agent.primary.preset);
    if (p) await openProvider(p);
  }
}
async function openAgentProvider(agent, idx) {
  const p = agent.providers[idx];
  if (!p) return;
  const svc = agentServiceByNames(p.names);
  if (!svc && p.preset) { await addPresetService(p.preset); return; }
  if (!svc) return;
  const list = accounts.filter((a) => a.serviceId === svc.id);
  if (list.length > 0) { await openAccount(list[0]); return; }
  await openBrowserTabInternal({ url: svc.url, partition: 'persist:browser', name: svc.name, serviceId: svc.id, accountId: 'browser' });
}
async function openAgentIntegration(agent, idx) {
  const g = agent.integrations[idx];
  if (!g) return;
  if (g.via) { await openAgentPrimary(agent); return; }
  if (g.svcNames) {
    const svc = agentServiceByNames(g.svcNames);
    if (svc) {
      const list = accounts.filter((a) => a.serviceId === svc.id);
      if (list.length > 0) { await openAccount(list[0]); return; }
      await openBrowserTabInternal({ url: svc.url, partition: 'persist:browser', name: svc.name, serviceId: svc.id, accountId: 'browser' });
      return;
    }
  }
  if (g.url) await openBrowserTabInternal({ url: g.url, partition: 'persist:browser', name: g.label, serviceId: 'browser', accountId: 'browser' });
}
async function openAgentAction(agent) {
  const m = agentMenuOf(agent);
  if (m) {
    if (m.execAct === 'cli-run') { await agentCliRun(agent); return; }
    if (m.execAct === 'command') { openAgentCommand(agent.id, m.execArg || ''); return; }
    await openAgentPrimary(agent);
    return;
  }
  if (agent.execTarget === 'cli') { showHomePage('cli'); return; }
  await openAgentPrimary(agent);
}

/* ---------------- Halaman Settings ---------------- */
/* v1.5.17 panel Bukti Ringan: tab hidup, cek IP terakhir, dan
 * beban latar yang sedang jalan — angka aslinya, supaya user
 * lihat sendiri aplikasi idle ringan. Tanpa timer/polling:
 * dihitung sekali saat halaman dibuka / tombol Segarkan. */
function buktiRinganHTML() {
  const liveTabs = tabs.filter((tb) => !sleepingTabs.has(tb.tabId)).length;
  const sleepTabs = tabs.length - liveTabs;
  let lastCheck = null;
  for (const acc of accounts) {
    const v = acc.vpnVerify;
    if (v && v.at && (!lastCheck || v.at > lastCheck.at)) lastCheck = { at: v.at, name: acc.name, status: v.status || '', country: v.exitCountryName || v.exitCountry || '' };
  }
  const busy = [];
  if (typeof vpnVerifySweepBusy !== 'undefined' && vpnVerifySweepBusy) busy.push('cek IP latar');
  if (typeof vpnBulkBusy !== 'undefined' && vpnBulkBusy) busy.push('nyalakan banyak akun');
  if (typeof availSweepBusy !== 'undefined' && availSweepBusy) busy.push('cek ketersediaan negara');
  if (typeof connRestoreBusy !== 'undefined' && connRestoreBusy) busy.push('memulihkan pilihan ON tersimpan');
  if (typeof groupRunning !== 'undefined' && groupRunning) busy.push('Group Room jalan');
  const counts = vpnCountsPerAccount();
  const rows = [
    ['Tab hidup', liveTabs + ' dari ' + tabs.length + ' tab (' + sleepTabs + ' tidur)'],
    ['Akun VPN/Proxy', 'ON ' + counts.on + ' • OFF ' + counts.off + ' dari ' + counts.total + ' akun AI'],
    ['IP keluar unik', (() => { const ips = accounts.filter((a) => proxyAllowedForAccount(a) && a.vpnVerify && a.vpnVerify.status === 'verified' && a.vpnVerify.exitIp).map((a) => a.vpnVerify.exitIp); return new Set(ips).size + ' IP beda dari ' + ips.length + ' akun terbukti ON'; })()],
    ['Cek IP terakhir', lastCheck ? (lastCheck.name + ' • ' + new Date(lastCheck.at).toLocaleTimeString('id-ID') + (lastCheck.country ? ' • ' + lastCheck.country : '') + ' • ' + lastCheck.status) : 'belum ada cek IP di sesi ini'],
    ['Beban latar sekarang', busy.length ? busy.join(', ') : 'idle — tidak ada cek massal jalan'],
    ['Pilihan ON tersimpan', (() => { const d = accounts.filter((a) => proxyAllowedForAccount(a) && connDesiredOf(a).on); const proven = d.filter((a) => vpnStateOf(a).kind === 'on').length; return proven + ' terbukti ON dari ' + d.length + ' akun pilihan ON (dipulihkan sendiri sesudah aplikasi/laptop dibuka lagi)'; })()],
    ['Cek IP latar', 'hanya tab terbuka, 1 per 1, tiap 5 menit'],
  ];
  return '<div class="prov-setting-row bukti-ringan"><div class="prov-setting-text"><b>Bukti Ringan</b><span>'
    + rows.map((r) => esc(r[0]) + ': <b>' + esc(r[1]) + '</b>').join('<br>')
    + '</span></div><button type="button" class="prov-btn" data-prov-act="bukti-ringan-refresh">Segarkan</button></div>';
}
function renderSettingsPage() {
  const el = $('#page-settings');
  if (!el) return;
  let out = provHead('page.settings.title', 'page.settings.sub');
  out += '<div class="prov-setting-row"><div class="prov-setting-text"><b>' + esc(t('common.theme')) + '</b><span>' + t('settings.themeNote') + '</span></div>'
    + '<button type="button" class="prov-btn" data-prov-act="prov-theme">' + (theme === 'dark' ? '☀ Terang' : '☾ Gelap') + '</button></div>';
  out += '<div class="prov-setting-row"><div class="prov-setting-text"><b>' + esc(t('common.rows')) + '</b><span>' + t('settings.rowsNote') + '</span></div>'
    + '<button type="button" class="prov-btn" data-prov-act="set-rows-minus"' + (rowsPerColumn <= ROWS_MIN ? ' disabled' : '') + '>−</button><b>' + rowsPerColumn + '</b><button type="button" class="prov-btn" data-prov-act="set-rows-plus"' + (rowsPerColumn >= ROWS_MAX ? ' disabled' : '') + '>+</button></div>';
  out += '<div class="prov-setting-row"><div class="prov-setting-text"><b>' + esc(t('common.zoom')) + '</b><span>' + t('settings.zoomNote') + '</span></div>'
    + '<button type="button" class="prov-btn" data-prov-act="set-zoom-minus"' + (zoomLevel <= ZOOM_MIN ? ' disabled' : '') + '>−</button><b>' + zoomLevel + '%</b><button type="button" class="prov-btn" data-prov-act="set-zoom-plus"' + (zoomLevel >= ZOOM_MAX ? ' disabled' : '') + '>+</button></div>';
  out += '<div class="prov-setting-row"><div class="prov-setting-text"><b>' + esc(t('common.language')) + '</b><span>' + t('settings.langNote') + '</span></div>'
    + '<button type="button" class="prov-btn' + (providersLang === 'en' ? ' primary' : '') + '" data-prov-act="set-lang" data-lang="en">English</button>'
    + '<button type="button" class="prov-btn' + (providersLang === 'id' ? ' primary' : '') + '" data-prov-act="set-lang" data-lang="id">Bahasa Indonesia</button></div>';
  /* v1.1.32: Tab Tidur — menit tidak aktif sebelum tab latar tidur
   * otomatis + tombol tidur manual. */
  out += '<div class="prov-setting-row"><div class="prov-setting-text"><b>☾ ' + esc(t('common.sleep')) + '</b><span>' + t('settings.sleepNote') + '</span></div>'
    + SLEEP_MINUTES_OPTIONS.map((m) => '<button type="button" class="prov-btn' + (tabSleepMinutes === m ? ' primary' : '') + '" data-prov-act="set-sleep-minutes" data-min="' + m + '">' + (m === 0 ? esc(t('settings.sleepOff')) : m + (providersLang === 'id' ? ' mnt' : ' min')) + '</button>').join('')
    + '<button type="button" class="prov-btn" data-prov-act="sleep-background-now">' + esc(t('settings.sleepNow')) + '</button></div>';
  /* v1.1.35: Router AI Lokal — ON/OFF + status jalan/mati. */
  const rSt = routerStatusCache;
  const rLabel = !rSt ? '…' : (rSt.enabled ? '● ON' : 'OFF');
  const rState = !rSt ? '' : (rSt.running ? '● ' + esc(rSt.url) : (rSt.startError ? '○ ' + esc(rSt.startError) : '○ ' + esc(t('router.statusOff'))));
  out += '<div class="prov-setting-row"><div class="prov-setting-text"><b>Router AI Lokal</b><span>' + t('settings.routerNote') + (rState ? '<br>' + rState : '') + '</span></div>'
    + '<button type="button" class="prov-btn' + (rSt && rSt.enabled ? ' primary' : '') + '" data-prov-act="router-toggle">' + rLabel + '</button></div>';
  out += buktiRinganHTML();
  out += '<div class="prov-setting-row"><div class="prov-setting-text"><b>' + esc(t('common.disabled')) + '</b><span>' + (disabledServices.length ? '' : t('common.noDisabled')) + '</span></div></div>';
  if (disabledServices.length) {
    out += '<table class="prov-table"><tbody>' + disabledServices.map((id) => {
      const s = svcById(id);
      return '<tr><td><span class="ep-cell">' + (s ? '<span class="logo-tile sm">' + window.logoForService(s) + '</span>' : '') + '<b>' + esc(s ? s.name : id) + '</b></span></td><td><button type="button" class="prov-btn" data-prov-act="enable-service" data-id="' + esc(id) + '">' + esc(providersLang === 'id' ? 'Aktifkan lagi' : 'Enable again') + '</button></td></tr>';
    }).join('') + '</tbody></table>';
  }
  el.innerHTML = out;
  bindCustomLogoFallbacks();
  /* v1.1.35: status router (baris ON/OFF) dimuat sekali. */
  if (!routerStatusCache && !routerStatusLoading) {
    routerStatusLoading = true;
    refreshRouterStatus().then(() => { routerStatusLoading = false; if (homePage === 'settings') renderSettingsPage(); });
  }
}

/* ---------------- Modal endpoint kompatibel ---------------- */
function openCompatModal(kind, existing) {
  compatKind = kind;
  compatEditingId = existing ? existing.id : null;
  const title = $('#compatModalTitle');
  if (!title) { toast('Modal endpoint tidak tersedia — muat ulang aplikasi.'); return; }
  title.textContent = kind === 'anthropic' ? t('compat.titleAnthropic') : t('compat.titleOpenAI');
  $('#compatModalDesc').textContent = t('compat.desc');
  $('#compatNameLabel').textContent = t('compat.name');
  $('#compatBaseLabel').textContent = t('compat.base');
  $('#compatKeyLabel').textContent = t('compat.key');
  $('#compatKeyNote').textContent = t('compat.desc');
  $('#fCompatName').value = existing ? existing.name : '';
  $('#fCompatBaseUrl').value = existing ? existing.baseUrl : (kind === 'anthropic' ? 'https://api.anthropic.com' : 'https://api.openai.com');
  $('#fCompatKey').value = existing ? existing.apiKey : '';
  $('#compatTestBtn').textContent = t('compat.test');
  $('#compatTestResult').textContent = '';
  $('#compatTestResult').className = 'compat-test-result';
  $('#compatCancel').textContent = t('common.cancel');
  $('#compatSave').textContent = t('common.save');
  $('#compatModalScrim').classList.add('show');
  setTimeout(() => $('#fCompatName').focus(), 60);
}
function closeCompatModal() { $('#compatModalScrim').classList.remove('show'); }
async function testCompatForm() {
  const baseUrl = $('#fCompatBaseUrl').value.trim();
  const apiKey = $('#fCompatKey').value.trim();
  const res = $('#compatTestResult');
  res.textContent = providersLang === 'id' ? 'Mengetes…' : 'Testing…';
  res.className = 'compat-test-result';
  try {
    const r = await window.istana.testCompatible({ kind: compatKind, baseUrl, apiKey });
    if (r && r.ok) {
      res.textContent = '✓ ' + t('compat.testOk') + (r.count != null ? ' (' + r.count + ' model)' : '');
      res.className = 'compat-test-result ok';
    } else {
      res.textContent = '✗ ' + t('compat.testFail') + (r && r.status ? ' (HTTP ' + r.status + ')' : '') + (r && r.error ? ' — ' + r.error : '');
      res.className = 'compat-test-result bad';
    }
    return r;
  } catch (e) {
    res.textContent = '✗ ' + t('compat.testFail') + ' — ' + String((e && e.message) || e).slice(0, 100);
    res.className = 'compat-test-result bad';
    return { ok: false };
  }
}
async function saveCompat() {
  const name = $('#fCompatName').value.trim();
  const baseUrl = $('#fCompatBaseUrl').value.trim();
  const apiKey = $('#fCompatKey').value.trim();
  if (!name) { toast(providersLang === 'id' ? 'Isi nama dulu.' : 'Enter a name first.'); return; }
  if (!/^https:\/\//i.test(baseUrl)) { toast(providersLang === 'id' ? 'Base URL harus diawali https://' : 'Base URL must start with https://'); return; }
  if (apiKey.length < 8) { toast(providersLang === 'id' ? 'API Key belum diisi.' : 'API Key is missing.'); return; }
  /* Tes dulu sebelum menyimpan status — status Terhubung HANYA
   * kalau tes nyata berhasil. */
  const r = await testCompatForm();
  const status = r && r.ok ? 'connected' : 'failed';
  const now = new Date().toISOString();
  if (compatEditingId) {
    const c = compatConfigs.find((x) => x.id === compatEditingId);
    if (c) { c.name = name; c.baseUrl = baseUrl; c.apiKey = apiKey; c.kind = compatKind; c.status = status; c.lastTested = now; }
  } else {
    const id = 'compat-' + Date.now();
    compatConfigs.push({ id, name, baseUrl, apiKey, kind: compatKind, status, lastTested: now });
    /* Simpan juga sebagai custom service supaya muncul di dashboard
     * seperti layanan lain (tanpa key — key hanya di compatConfigs). */
    if (!SERVICES.some((s) => s.name.toLowerCase() === name.toLowerCase())) {
      customServices.push({ id: 'custom-compat-' + Date.now(), name, url: baseUrl, tab: 'ai', slug: null, logo: '', logoUrl: '', custom: true });
      mergeServices();
    }
  }
  await persist();
  logEvent('Endpoint kompatibel disimpan: ' + name + ' → ' + status);
  toast(t('compat.saved'));
  closeCompatModal();
  render();
  if (homePage === 'providers') renderProvidersPage();
}
async function testCompatSaved(id) {
  const c = compatConfigs.find((x) => x.id === id);
  if (!c) return;
  const r = await window.istana.testCompatible({ kind: c.kind, baseUrl: c.baseUrl, apiKey: c.apiKey }).catch((e) => ({ ok: false, error: String((e && e.message) || e).slice(0, 80) }));
  c.status = r && r.ok ? 'connected' : 'failed';
  c.lastTested = new Date().toISOString();
  await persist();
  logEvent('Tes endpoint kompatibel ' + c.name + ': ' + c.status + (r && r.status ? ' (HTTP ' + r.status + ')' : ''));
  toast(c.name + ': ' + (r && r.ok ? t('compat.testOk') : t('compat.testFail') + (r && r.status ? ' (HTTP ' + r.status + ')' : '')));
  if (homePage === 'providers') renderProvidersPage();
}
$('#compatTestBtn').addEventListener('click', testCompatForm);
$('#compatSave').addEventListener('click', saveCompat);
$('#compatCancel').addEventListener('click', closeCompatModal);
$('#compatModalScrim').addEventListener('click', (e) => { if (e.target === e.currentTarget) closeCompatModal(); });
/* v1.1.35: modal Hubungkan router (API key provider). */
$('#routerTestSaveBtn').addEventListener('click', saveRouterKey);
$('#routerCancel').addEventListener('click', closeRouterModal);
$('#routerModalScrim').addEventListener('click', (e) => { if (e.target === e.currentTarget) closeRouterModal(); });

/* ---------------- Delegasi klik halaman menu utama ---------------- */
$('#homeContent').addEventListener('click', async (e) => {
  if (e.target.closest('[data-cmd-provider]')) return; /* v1.1.58: tombol Perintah kartu Providers */
  const el = e.target.closest('[data-prov-act]');
  if (!el) return;
  const act = el.dataset.provAct;
  if (act === 'prov-exit') { showHomePage('dashboard'); return; }
  if (act === 'bukti-ringan-refresh') { renderSettingsPage(); return; }
  if (act === 'prov-lang') {
    providersLang = providersLang === 'en' ? 'id' : 'en';
    applySidebarLabels();
    showHomePage(homePage);
    await persist();
    toast(t('toast.lang'));
    return;
  }
  if (act === 'prov-theme') { await setTheme(theme === 'dark' ? 'light' : 'dark'); applyTheme(); if (homePage !== 'dashboard') showHomePage(homePage); return; }
  if (act === 'open-provider') {
    const p = window.PRESET_PROVIDERS.find((x) => x.name === el.dataset.name);
    if (p) await openProvider(p);
    return;
  }
  /* v1.1.34: pindah halaman (tautan silang Tanpa Biaya ↔ Berbayar). */
  if (act === 'goto-page') { showHomePage(el.dataset.page); return; }
  /* v1.1.34: Hubungkan dari menu Berbayar/Tanpa Biaya — buka modal
   * endpoint kompatibel yang sudah ada, terisi nama + base URL
   * preset (kunci diisi user, lalu dites nyata sebelum disimpan). */
  if (act === 'compat-add-preset') {
    const p = window.PRESET_PROVIDERS.find((x) => x.name === el.dataset.name);
    if (p) openCompatModal(p.name === 'Anthropic' ? 'anthropic' : 'openai', { id: null, name: p.name, baseUrl: PROVIDER_ENDPOINTS[p.name] || '', apiKey: '' });
    return;
  }
  /* v1.1.32: halaman AI Agent. */
  if (act === 'open-agent') { e.stopPropagation(); showAgentHub(el.dataset.agent); return; }
  if (act === 'agent-back') { showHomePage('agents'); return; }
  if (act === 'agent-primary') { const a = window.agentById(el.dataset.agent); if (a) await openAgentPrimary(a); return; }
  if (act === 'agent-add-provider') { openServiceModal(); return; }
  if (act === 'agent-add-service') { await addPresetService(el.dataset.preset); return; }
  if (act === 'agent-provider') { const a = window.agentById(el.dataset.agent); if (a) openAgentFeature(a, 'provider', Number(el.dataset.idx)); return; }
  if (act === 'agent-integration') { const a = window.agentById(el.dataset.agent); if (a) openAgentFeature(a, 'integration', Number(el.dataset.idx)); return; }
  if (act === 'agent-action') { const a = window.agentById(el.dataset.agent); if (a) openAgentFeature(a, 'exec', 0); return; }
  /* v1.1.33: modul atas halaman agen bisa diklik — buka detail isinya. */
  if (act === 'agent-module') { const a = window.agentById(el.dataset.agent); if (a) openAgentFeature(a, 'module', Number(el.dataset.idx), el.dataset.label || ''); return; }
  if (act === 'agent-module-close') { closeAgentModule(); return; }
  if (act === 'agent-replica-provider') { const t = window.agentById('n8n'); const p = AGENT_REPLICA_PROVIDERS[Number(el.dataset.idx)]; if (t && p) { const svc = agentServiceByNames(p.names); if (!svc && p.preset) await addPresetService(p.preset); else if (svc) await openAgentProvider(t, Number(el.dataset.idx)); } return; }
  if (act === 'agent-replica-integration') { const a = window.agentById(el.dataset.agent); if (a) openAgentFeature(a, 'replica-integration', Number(el.dataset.idx)); return; }
  if (act === 'agent-talk-next') { const lines = (window.AGENT_TALK || {})[el.dataset.agent] || []; if (lines.length) { const i = (Number(el.dataset.idx || 0) + 1) % lines.length; el.dataset.idx = String(i); const tx = document.getElementById('agentTalkText'); if (tx) tx.textContent = lines[i]; } return; }
  /* v1.5.33: chip video Gemini CLI — buka Menu Perintah hub terisi
   * prompt chip itu, tinggal lengkapi lalu Jalankan. */
  /* v1.5.40: robot di foto hub diklik — ucapan khas bergantian + Menu Perintah agent itu. */
  if (act === 'agent-hub-robot') { const a = window.agentById(el.dataset.agent); const lines = (window.AGENT_TALK || {})[el.dataset.agent] || []; if (lines.length) { const i = (Number(el.dataset.idx || 0) + 1) % lines.length; el.dataset.idx = String(i); toast(lines[i]); } if (a) openAgentCommand(a.id, null); return; }
  if (act === 'agent-menu-left' || act === 'agent-menu-right' || act === 'agent-menu-expert') { const a = window.agentById(el.dataset.agent); if (a) openAgentFeature(a, act === 'agent-menu-left' ? 'left' : act === 'agent-menu-right' ? 'right' : 'expert', Number(el.dataset.idx)); return; }
  if (act === 'agent-chip') { const a = window.agentById(el.dataset.agent); if (a) openAgentFeature(a, 'chip', Number(el.dataset.idx)); return; }
  if (act === 'agent-schedule') { const a = window.agentById(el.dataset.agent); if (a) { showHomePage('agent-n8n'); setTimeout(() => openAgentCommand('n8n', 'Buat otomasi n8n terjadwal untuk tugas ' + a.name + ': '), 60); } return; }
  /* v1.5.35: Advanced Workflow Map — tab template, zoom, klik node. */
  if (act === 'agent-flow-tab') { const a = window.agentById(el.dataset.agent); if (a) { const st = agentFlowState[a.id] = agentFlowState[a.id] || { tpl: 0, zoom: 1 }; st.tpl = Number(el.dataset.idx) || 0; const fp = el.closest('.agent-flow-panel'); if (fp) fp.outerHTML = agentFlowPanelHTML(a); } return; }
  if (act === 'agent-flow-zoom') { const a = window.agentById(el.dataset.agent); if (a) { const st = agentFlowState[a.id] = agentFlowState[a.id] || { tpl: 0, zoom: 1 }; const dir = Number(el.dataset.dir); st.zoom = dir === 0 ? 1 : Math.min(1.8, Math.max(0.45, Math.round((st.zoom + dir * 0.15) * 100) / 100)); const fp = el.closest('.agent-flow-panel'); if (fp) fp.outerHTML = agentFlowPanelHTML(a); } return; }
  if (act === 'agent-flow-node') { const a = window.agentById(el.dataset.agent); if (a) await agentFlowNodeClick(a, el.dataset.tpl === 'feature' ? 'feature' : (Number(el.dataset.tpl) || 0), el.dataset.node, el); return; }
  if (act === 'agent-feature-back') { const a = window.agentById(el.dataset.agent); if (a) renderAgentHubPage(a.id, null, true); return; }
  if (act === 'agent-group') { const a = window.agentById(el.dataset.agent); if (a) agentOpenGroup(a, ''); return; }
  if (act === 'agent-command') { const a = window.agentById(el.dataset.agent); if (a) openAgentCommand(a.id, null); return; }
  if (act === 'agent-cli-run') { const a = window.agentById(el.dataset.agent); if (a) await agentCliRun(a); return; }
  if (act === 'agent-cli-install') { const a = window.agentById(el.dataset.agent); if (a) await agentCliInstall(a); return; }
  if (act === 'agent-gemini-chip') { const a = window.agentById('gemini-cli'); if (a) openAgentFeature(a, 'chip', Number(el.dataset.idx)); return; }
  /* v1.5.33: robot video Gemini CLI diklik — bicara (ucapan khas
   * bergantian) + buka Menu Perintah hub yang ada. */
  if (act === 'agent-gemini-robot') { const lines = (window.AGENT_TALK || {})['gemini-cli'] || []; if (lines.length) { const i = (Number(el.dataset.idx || 0) + 1) % lines.length; el.dataset.idx = String(i); toast(lines[i]); } openGeminiCommand(null); return; }
  if (act === 'toggle-provider') {
    e.stopPropagation();
    const p = window.PRESET_PROVIDERS.find((x) => x.name === el.dataset.name);
    if (p) await toggleProvider(p);
    return;
  }
  if (act === 'test-all') { await testAllSection(el.dataset.section); return; }
  if (act === 'test-endpoint') {
    const p = window.PRESET_PROVIDERS.find((x) => x.name === el.dataset.name);
    if (p) await testEndpoint(p);
    return;
  }
  /* v1.1.35: Router AI lokal — Hubungkan, token, ON/OFF. */
  if (act === 'router-connect') { e.stopPropagation(); openRouterModal(el.dataset.name); return; }
  if (act === 'router-show-token') {
    const r = await window.istana.routerToken().catch((e) => ({ ok: false, error: String((e && e.message) || e) }));
    if (r && r.ok) { routerTokenShown = r.token; if (homePage === 'endpoint') renderEndpointPage(); }
    else toast(String((r && r.error) || 'Token tidak tersedia.'));
    return;
  }
  if (act === 'router-hide-token') { routerTokenShown = ''; if (homePage === 'endpoint') renderEndpointPage(); return; }
  if (act === 'router-copy-token') {
    const ok = routerTokenShown ? await copyText(routerTokenShown) : false;
    toast(ok ? t('router.tokenCopied') : (routerTokenShown || '—'));
    return;
  }
  if (act === 'router-regen-token') {
    const r = await window.istana.routerRegenerateToken().catch((e) => ({ ok: false, error: String((e && e.message) || e) }));
    if (r && r.ok) { routerTokenShown = r.token; logEvent('Router: token diregenerasi'); if (homePage === 'endpoint') renderEndpointPage(); }
    else toast(String((r && r.error) || 'Gagal meregenerasi token.'));
    return;
  }
  if (act === 'router-toggle') {
    const next = !(routerStatusCache && routerStatusCache.enabled);
    const r = await window.istana.routerSetEnabled({ enabled: next }).catch((e) => ({ ok: false, error: String((e && e.message) || e) }));
    if (r && r.status) routerStatusCache = r.status;
    logEvent('Router ' + (next ? 'dinyalakan' : 'dimatikan') + (r && r.ok ? '' : ' — gagal: ' + ((r && r.error) || '')));
    toast('Router ' + (next ? (r && r.ok ? 'jalan' : 'gagal dinyalakan') : 'dimatikan') + (r && !r.ok && r.error ? ': ' + r.error : ''));
    if (homePage === 'settings') renderSettingsPage();
    else if (homePage === 'endpoint') renderEndpointPage();
    return;
  }
  if (act === 'add-compat') { openCompatModal(el.dataset.kind === 'openai' ? 'openai' : 'anthropic', null); return; }
  if (act === 'compat-test') { await testCompatSaved(el.dataset.id); return; }
  if (act === 'compat-delete') {
    const c = compatConfigs.find((x) => x.id === el.dataset.id);
    if (!c) return;
    const ok = await window.istana.confirm((providersLang === 'id' ? 'Hapus endpoint kompatibel "' : 'Delete compatible endpoint "') + c.name + '"?');
    if (!ok || !ok.confirmed) return;
    compatConfigs = compatConfigs.filter((x) => x.id !== el.dataset.id);
    customServices = customServices.filter((s) => s.name.toLowerCase() !== c.name.toLowerCase());
    mergeServices();
    await persist();
    render();
    logEvent('Endpoint kompatibel dihapus: ' + c.name);
    toast(t('toast.compatDeleted'));
    renderProvidersPage();
    return;
  }
  if (act === 'proxy-toggle') { await togglePoolProxy(el.dataset.acc); return; }
  if (act === 'pool-edit') {
    const acc = accounts.find((a) => a.id === el.dataset.acc);
    if (acc) openModal({ mode: 'edit', service: svcById(acc.serviceId), account: acc });
    return;
  }
  if (act === 'pool-find-free') {
    poolFreeCountry = $('#poolFreeCountry') ? $('#poolFreeCountry').value : '';
    poolFreeBusy = true; renderProxyPoolsPage();
    try { poolFreeList = await window.istana.listFreeProxies({ country: poolFreeCountry }); }
    catch (err) { poolFreeList = { tested: 0, failed: 0, proxies: [] }; toast('Gagal mencari proxy: ' + (err && err.message ? err.message : err)); }
    poolFreeBusy = false; renderProxyPoolsPage();
    return;
  }
  if (act === 'pool-install-free') {
    const px = poolFreeList && poolFreeList.proxies[Number(el.dataset.idx)];
    const sel = document.getElementById('poolInstallAcc-' + el.dataset.idx);
    const acc = sel ? accounts.find((a) => a.id === sel.value) : null;
    if (!px || !acc || !proxyAllowedForAccount(acc)) return;
    acc.connMode = 'free'; acc.freeProxy = px; acc.freeCountry = px.country || acc.freeCountry || '';
    setConnDesired(acc, true, 'free', 'bawaan', acc.freeCountry || '', '', { manual: true });
    await persist(); render(); renderTabStrip();
    const openTab = tabs.find((x) => !x.isNewTab && x.accountId === acc.id);
    if (openTab) await window.istana.setProxy({ tabId: openTab.tabId, proxy: effectiveProxyOf(acc) });
    logEvent('Proxy dipasang ke ' + acc.name + ' → ' + (px.countryName || px.country || ''));
    toast('Proxy terpasang di ' + acc.name + ' → ' + (px.countryName || 'negara tidak diketahui') + '.');
    renderProxyPoolsPage();
    return;
  }
  if (act === 'open-provider-site') {
    const url = el.dataset.url;
    if (url) await openBrowserTabInternal({ url, partition: 'persist:browser', name: el.dataset.name || 'Provider', serviceId: 'browser', accountId: 'browser' });
    return;
  }
  if (act === 'combo-new') { comboEditingId = 'new'; renderCombosPage(); return; }
  if (act === 'combo-edit') { comboEditingId = el.dataset.id; renderCombosPage(); return; }
  if (act === 'combo-cancel') { comboEditingId = null; renderCombosPage(); return; }
  if (act === 'combo-save') { await saveCombo(); return; }
  if (act === 'combo-delete') {
    const c = combos.find((x) => x.id === el.dataset.id);
    if (!c) return;
    const ok = await window.istana.confirm((providersLang === 'id' ? 'Hapus combo "' : 'Delete combo "') + c.name + '"?');
    if (!ok || !ok.confirmed) return;
    combos = combos.filter((x) => x.id !== el.dataset.id);
    await persist();
    logEvent('Combo dihapus: ' + c.name);
    toast(t('toast.comboDeleted'));
    renderCombosPage();
    return;
  }
  if (act === 'combo-open') { await openCombo(el.dataset.id); return; }
  if (act === 'cli-copy') {
    const ok = await copyText(el.dataset.cmd);
    toast(ok ? t('common.copied') : el.dataset.cmd);
    return;
  }
  if (act === 'cli-docs') {
    try { await window.istana.openExternal(el.dataset.url); }
    catch (err) { toast(String((err && err.message) || err)); }
    return;
  }
  if (act === 'cli-detect') { cliDetectCache = null; renderCliPage(); return; }
  if (act === 'cli-pick-folder') {
    const r = await window.istana.cliPickFolder();
    if (r && r.ok) { cliFolder = r.folder; renderCliPage(); }
    return;
  }
  if (act === 'cli-install') {
    const c = CLI_TOOLS.find((x) => x.name === el.dataset.name);
    if (!c) return;
    const ok = await window.istana.confirm('Install ' + c.name + '?\n\nPerintah persis yang akan dijalankan di terminal yang terlihat (kamu bisa menghentikannya):\n\n' + c.cmd);
    if (!ok || !ok.confirmed) return;
    const r = await window.istana.cliInstall({ name: c.name, confirmed: true, folder: cliFolder || undefined });
    toast(r && r.ok ? 'Terminal install ' + c.name + ' dibuka — lihat outputnya di sana.' : String((r && r.error) || 'Gagal membuka terminal install.'));
    logEvent('CLI install ' + c.name + (r && r.ok ? ' — terminal dibuka' : ' — gagal'));
    cliDetectCache = null;
    return;
  }
  if (act === 'cli-run') {
    const c = CLI_TOOLS.find((x) => x.name === el.dataset.name);
    if (!c) return;
    if (!cliFolder) { toast('Pilih folder proyek dulu.'); return; }
    cliUseRouter = $('#cliRouter') ? $('#cliRouter').checked : cliUseRouter;
    const routerNote = cliUseRouter && (c.name === 'Claude Code' || c.name === 'OpenAI Codex') ? '\nDisambungkan ke router lokal AkunHub 127.0.0.1:8317.' : '';
    const ok = await window.istana.confirm('Jalankan ' + c.name + ' di folder:\n' + cliFolder + routerNote);
    if (!ok || !ok.confirmed) return;
    const r = await window.istana.cliRun({ name: c.name, confirmed: true, folder: cliFolder, useRouter: cliUseRouter });
    toast(r && r.ok ? c.name + ' dijalankan di terminal.' : String((r && r.error) || 'Gagal menjalankan tool.'));
    return;
  }
  if (act === 'log-clear') { APP_LOG = []; renderLogPage(); return; }
  if (act === 'set-rows-minus') { await setRows(rowsPerColumn - 1); renderSettingsPage(); return; }
  if (act === 'set-rows-plus') { await setRows(rowsPerColumn + 1); renderSettingsPage(); return; }
  if (act === 'set-zoom-minus') { setZoom(zoomLevel - ZOOM_STEP); renderSettingsPage(); return; }
  if (act === 'set-zoom-plus') { setZoom(zoomLevel + ZOOM_STEP); renderSettingsPage(); return; }
  if (act === 'set-lang') {
    providersLang = el.dataset.lang === 'id' ? 'id' : 'en';
    applySidebarLabels();
    await persist();
    showHomePage(homePage);
    return;
  }
  /* v1.1.32: Tab Tidur — ubah menit tidur otomatis + tidur manual. */
  if (act === 'set-sleep-minutes') {
    const m = Math.round(Number(el.dataset.min));
    tabSleepMinutes = Number.isFinite(m) ? Math.min(120, Math.max(0, m)) : 5;
    await persist();
    renderSettingsPage();
    return;
  }
  if (act === 'sleep-background-now') {
    const r = await window.istana.sleepBackgroundTabs().catch((e) => ({ ok: false, error: String((e && e.message) || e) }));
    if (r && r.ok) toast((providersLang === 'id' ? 'Tab latar ditidurkan: ' : 'Background tabs put to sleep: ') + r.slept);
    else toast(String((r && r.error) || 'Gagal menidurkan tab.'));
    renderSettingsPage();
    return;
  }
  if (act === 'enable-service') {
    disabledServices = disabledServices.filter((id) => id !== el.dataset.id);
    /* v1.1.35: mengaktifkan lagi dari Settings juga mengaktifkan
     * provider itu di router (bila didukung router). */
    try {
      const svc = svcById(el.dataset.id);
      if (svc) {
        const rp = routerProvider(svc.name);
        if (rp && rp.supported) {
          const r = await window.istana.routerSetProviderEnabled({ name: svc.name, enabled: true });
          if (r && r.status) routerStatusCache = r.status;
        }
      }
    } catch (e) { /* router belum siap — aktifkan dashboard tetap jalan */ }
    await persist();
    render();
    logEvent('Provider diaktifkan: ' + el.dataset.id);
    renderSettingsPage();
    return;
  }
});
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') { closeCompatModal(); closeRouterModal(); }
});

(async function init() {
  const info = await window.istana.appInfo();
  appVersion = info.version || '';
  const pathEl = $('#statPath');
  if (info.userDataPath) { pathEl.textContent = info.userDataPath; pathEl.title = info.userDataPath; }
  await loadAccounts();
  /* v1.5.22 (menu AI kosong 5 menit): kartu tampil DULU begitu
   * akun terbaca — init lain (email/otomasi/router/pemulihan
   * koneksi) jalan sesudahnya dan kegagalan satu init tidak
   * boleh menahan dashboard kosong. */
  render();
  initWidthHandles(); /* v1.1.65 */
  layoutHome();
  applySidebarLabels();
  applyMediaGroup();
  applyWorkGroup();
  /* v1.5.56 ENTENG: menu tidur tidak dibangunkan di awal.
   * Lencana notifikasi cukup dihitung dari state; script fitur
   * hanya dimuat di awal bila ada kerja nyata yang menunggu:
   * otomasi aktif (timer jadwal) atau tugas jatuh tempo.
   * Email Terpadu hidup saat tab Akun/menu Email dibuka. */
  (function () {
    const badge = $('#notifBadge');
    if (badge) {
      const n = (notifications || []).filter((x) => !x.read).length;
      badge.textContent = n > 99 ? '99+' : String(n);
      badge.style.display = n > 0 ? '' : 'none';
      badge.title = n + ' notifikasi belum dibaca';
    }
  })();
  if (typeof window.ensureFeature === 'function') {
    if ((automations || []).some((a) => a && a.enabled)) window.ensureFeature('command').catch(() => {});
    const todayStr = new Date().toISOString().slice(0, 10);
    if ((tugasList || []).some((x) => x && !x.done && x.due && x.due <= todayStr)) window.ensureFeature('work').catch(() => {});
  }
  /* v1.1.35: log router (gagal start, fallback, dsb.) diteruskan ke
   * Console Log — tanpa token/key (modul router menjamin itu). */
  if (window.istana.onRouterStatus) {
    window.istana.onRouterStatus((d) => { if (d && d.msg) logEvent(d.msg); });
  }
  proxyAllWatchStart();
  logEvent('Aplikasi dimulai');
  render(); /* segarkan sesudah init lain (cache DOM: seketika) */
  /* v1.5.20: pilihan ON tersimpan dipulihkan sendiri di latar
   * belakang sesudah dashboard tampil (maks 2 bareng, ringan);
   * pilihan OFF tidak disentuh. Timer cek IP tab terbuka tetap
   * ringan seperti v1.5.13. */
  startConnRestore();
  startVpnVerifyTimer();
})();
