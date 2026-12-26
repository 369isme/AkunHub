/* AkunHub v1.5.51 — menu Sinkronisasi: Pengelola Sandi + Mode Gali.
 * SEMUA form simpan login di semua tempat (tombol kunci tab,
 * kartu, Edit Akun, Pengelola Sandi Tambah/Edit, tawaran
 * "Simpan login ini?") berlaku sama: isi langsung terkumpul
 * ke Sinkronisasi kelompok layanannya, klik simpan menunjukkan
 * "Tersimpan" lalu close sendiri; gagal = alasan asli tampil,
 * form tidak close, isian tidak hilang.
 * SEMUA akun AkunHub disatukan berkelompok per layanan/situs
 * (semua Facebook di kelompok Facebook, semua Gmail di
 * accounts.google.com), kartu per akun gaya Chrome Password
 * Manager: situs kiri, Nama pengguna, Sandi titik-titik +
 * mata Tampilkan + Salin, Catatan, Edit/Hapus. Yang belum ada
 * login tersimpan tetap tampil Belum disimpan.
 * Model daftar berkelompok per situs (logo asli kiri, nama situs/
 * layanan, jumlah akun tersimpan NYATA "N akun", panah kanan) ->
 * daftar akun situs itu (username, Gmail, password titik-titik) ->
 * detail (Tampilkan/Salin sesudah brankas dibuka, Ubah/Hapus).
 * Semua layanan: Shopee, X, Instagram, Facebook, Threads, TikTok,
 * YouTube, Gmail, Outlook, Proton, semua AI/AI agent/n8n, layanan
 * tambahan user. Warna AkunHub sendiri, Bahasa Indonesia, tulisan
 * tidak kepotong, tidak ada tombol dekoratif.
 *
 * Jujur batasnya: password Gmail/Google tidak bisa diambil otomatis
 * dari Google/Chrome dan sesi/cookie login tidak dipindah antar
 * perangkat. Sekali user simpan login (atau impor CSV Chrome),
 * tersimpan terenkripsi, terisi otomatis, tersinkron otomatis. */
'use strict';

let syncUi = {
  status: null,
  view: 'groups', /* groups | site | detail | form | settings */
  groupKey: '',
  entryId: '',
  formEntryId: '',
  formAccountId: '',
  search: '',
  filterService: '',
  revealed: {},
  galiSearch: '',
  galiFilter: 'semua', /* semua | baru | belum */
  galiSource: '',
  galiGuideKey: '',
  msg: '',
  msgKind: '',
  busy: false,
};

function syncHostOf(url) {
  try { return new URL(String(url || '')).hostname.toLowerCase().replace(/^www\./, ''); } catch (e) { return ''; }
}
function syncServiceOf(entry) {
  return SERVICES.find((s) => s.id === entry.serviceId) || null;
}
function syncCards() {
  const st = syncUi.status;
  return (st && Array.isArray(st.cards)) ? st.cards : [];
}
function syncGroupKeyOf(card) {
  return card.serviceId || String(card.site || 'situs').toLowerCase();
}
function syncGroupLabel(cards) {
  const c = cards[0];
  return {
    title: c.site || c.serviceName || 'Situs',
    sub: c.serviceName && c.serviceName.toLowerCase() !== String(c.site || '').toLowerCase() ? c.serviceName : '',
    serviceId: c.serviceId || '',
    site: c.site || '',
    serviceName: c.serviceName || '',
  };
}
function syncGroups(cards) {
  const map = new Map();
  for (const c of cards) {
    const k = syncGroupKeyOf(c);
    if (!map.has(k)) map.set(k, []);
    map.get(k).push(c);
  }
  return Array.from(map.entries())
    .map(([key, list]) => ({ key, list, ...syncGroupLabel(list) }))
    .sort((a, b) => b.list.length - a.list.length || a.title.localeCompare(b.title));
}
/* v1.5.28 (logo per akun): tiap kelompok situs + tiap kartu akun
 * memakai logo ASLI layanannya masing-masing — Facebook logo FB,
 * accounts.google.com logo Gmail, Shopee/X/Instagram/Threads/
 * TikTok/YouTube/Outlook/Proton/Muse/ChatGPT/Gemini/n8n logo
 * layanannya, layanan tambahan logo layanan itu dari aset lokal
 * AkunHub yang sudah ada. Entri impor Chrome yang tidak punya
 * serviceId dikenali dari host situsnya. Benar-benar tidak ada
 * logo resmi = inisial rapi, jangan logo asal. */
const SYNC_LOGO_HOSTS = [
  [/(^|\.)(accounts\.google|mail\.google|gmail)\./, 'gmail'],
  [/(^|\.)facebook\.com$/, 'facebook'],
  [/(^|\.)instagram\.com$/, 'instagram'],
  [/(^|\.)threads\.(net|com)$/, 'threads'],
  [/(^|\.)tiktok\.com$/, 'tiktok'],
  [/(^|\.)youtube\.com$/, 'youtube'],
  [/(^|\.)shopee\./, 'shopee'],
  [/(^|\.)(outlook|hotmail|live)\.(com|microsoft\.com)$/, 'outlook'],
  [/(^|\.)proton\.(me|mail\.com)$/, 'proton'],
  [/(^|\.)muse\.ai$/, 'muse'],
  [/(^|\.)(chatgpt\.com|openai\.com)$/, 'chatgpt'],
  [/(^|\.)claude\.ai$/, 'claude'],
  [/(^|\.)gemini\.google\.com$/, 'gemini'],
  [/(^|\.)n8n\.(cloud|io)$/, 'n8n'],
  [/(^|\.)suno\.(com|ai)$/, 'suno'],
  [/(^|\.)elevenlabs\.io$/, 'elevenlabs'],
  [/(^|\.)dola\.com$/, 'dola'],
  [/(^|\.)manus\.(im|ai)$/, 'manus'],
];
const SYNC_LOGO_HOST_NAMES = [
  [/(^|\.)(x|twitter)\.com$/, 'X'],
  [/(^|\.)discord\.(com|gg)$/, 'Discord'],
  [/(^|\.)telegram\.(org|me)$/, 'Telegram'],
  [/(^|\.)whatsapp\.com$/, 'WhatsApp'],
  [/(^|\.)github\.com$/, 'GitHub'],
  [/(^|\.)tokopedia\.com$/, 'Tokopedia'],
  [/(^|\.)lazada\./, 'Lazada'],
  [/(^|\.)amazon\./, 'Amazon'],
  [/(^|\.)netflix\.com$/, 'Netflix'],
  [/(^|\.)spotify\.com$/, 'Spotify'],
  [/(^|\.)canva\.com$/, 'Canva'],
  [/(^|\.)notion\.(so|site)$/, 'Notion'],
  [/(^|\.)perplexity\.ai$/, 'Perplexity'],
  [/(^|\.)deepseek\.com$/, 'DeepSeek'],
  [/(^|\.)openrouter\.ai$/, 'OpenRouter'],
  [/(^|\.)drive\.google\.com$/, 'Google Drive'],
];
function syncLogoHTML(serviceId, title, site) {
  const svc = SERVICES.find((s) => s.id === serviceId);
  if (svc) return window.logoForService(svc);
  /* Host dari situs dulu (accounts.google.com), baru judul yang
   * berbentuk domain; nama layanan polos (Gmail/Facebook) bukan
   * host dan tidak boleh menimpa situsnya. */
  const hostOf = (v) => syncHostOf(v) || syncHostOf('https://' + String(v || '').trim());
  const host = [site, title].map(hostOf).find((h) => h && h.includes('.')) || String(site || title || '').toLowerCase();
  for (const [re, id] of SYNC_LOGO_HOSTS) {
    if (re.test(host)) return window.logoSVG(id);
  }
  for (const [re, name] of SYNC_LOGO_HOST_NAMES) {
    if (re.test(host)) return window.logoForService({ custom: true, name });
  }
  /* Layanan tambahan bernama dikenal: logo lokalnya dari nama. */
  const byName = [title, host.split('.')[0]].find((n) => n && window.localProviderLogo && window.localProviderLogo(n));
  if (byName) return window.logoForService({ custom: true, name: byName });
  return window.letterTile(title || host || '?');
}
/* Cari sandi menemukan nama pengguna/Gmail/layanan/catatan/nama akun. */
function syncFilteredCards() {
  const q = syncUi.search.trim().toLowerCase();
  return syncCards().filter((c) => {
    if (syncUi.filterService && c.serviceId !== syncUi.filterService) return false;
    if (!q) return true;
    return [c.site, c.url, c.username, c.gmail, c.serviceName, c.accountName, c.note]
      .some((v) => String(v || '').toLowerCase().includes(q));
  });
}
function syncFilteredEntries() {
  const st = syncUi.status;
  return st ? (st.entries || []) : [];
}
function syncStatusText(st) {
  if (!st.vaultExists) return 'Aktif — kunci perangkat lokal';
  if (!st.enabled) return 'Belum aktif';
  if (st.lastError) return 'Gagal — ' + st.lastError;
  if (st.lastSyncAt) return 'Aktif • terakhir sinkron ' + new Date(st.lastSyncAt).toLocaleString('id-ID');
  return 'Aktif • belum pernah sinkron';
}
function syncMsgHTML() {
  if (!syncUi.msg) return '';
  return '<div class="sync-msg sync-msg-' + esc(syncUi.msgKind || 'info') + '" role="status">' + esc(syncUi.msg) + '</div>';
}
function syncHonestHTML() {
  return '<div class="sync-honest">'
    + '<b>Jujur batasnya:</b> password Gmail/Google tidak bisa diambil otomatis dari Google/Chrome, '
    + 'dan sesi/cookie login tidak dipindah antar perangkat. Sekali kamu simpan login di sini '
    + '(atau impor dari Chrome), login itu tersimpan <b>terenkripsi</b> dengan kunci perangkat lokal, '
    + 'bisa <b>diisi otomatis</b> di tab akunnya, dan <b>tersinkron otomatis</b> ke folder pilihanmu. '
    + 'Di PC lain kamu login sekali lagi per akun — dibantu isi otomatis dari brankas ini.'
    + '</div>';
}

/* v1.5.47: lupa kata sandi utama brankas lama — jalan keluar yang
 * jelas dan besar di SEMUA tempat brankas lama terkunci muncul
 * (layar Pengelola Sandi + panel Simpan login, semua akun).
 * Klik pertama hanya menampilkan konfirmasi di tempat yang sama
 * (supaya tidak kepencet tidak sengaja); "Ya, mulai brankas baru"
 * yang menjalankan. Brankas lama diarsipkan terenkripsi, tidak
 * dihapus — sandi di dalamnya hanya bisa dibuka lagi kalau kata
 * sandi utamanya ingat, tidak dijanjikan pulih otomatis. */
function syncFreshVaultHTML(attr) {
  return '<div class="sync-fresh-vault" data-fresh-vault>'
    + '<h3>Lupa kata sandi utama?</h3>'
    + '<p>Tidak apa-apa — mulai brankas baru saja. Sesudah ini sandi baru '
    + 'langsung tersimpan tanpa kata sandi utama, tidak perlu memasukkan apa pun lagi.</p>'
    + '<div class="sync-actions"><button type="button" class="sync-btn sync-btn-primary sync-btn-save-big" '
    + attr + '="fresh-vault-ask">Lupa kata sandi utama? Mulai brankas baru</button></div>'
    + '<div class="sync-fresh-confirm" hidden>'
    + '<p><b>Yakin mulai brankas baru?</b> Brankas lama <b>tidak dihapus</b> — file-nya '
    + 'diarsipkan tetap terenkripsi. Sandi di dalamnya hanya bisa dibuka lagi kalau kata '
    + 'sandi utamanya ingat. Brankas baru mulai kosong dan langsung siap dipakai.</p>'
    + '<div class="sync-actions">'
    + '<button type="button" class="sync-btn sync-btn-primary sync-btn-save-big" '
    + attr + '="fresh-vault-yes">Ya, mulai brankas baru</button>'
    + '<button type="button" class="sync-btn" ' + attr + '="fresh-vault-cancel">Batal</button>'
    + '</div></div></div>';
}
function syncFreshVaultToggle(btn, show) {
  const box = btn.closest && btn.closest('[data-fresh-vault]');
  const confirm = box && box.querySelector('.sync-fresh-confirm');
  if (confirm) confirm.hidden = !show;
}
const SYNC_FRESH_DONE_TEXT = 'Brankas baru siap dipakai. Brankas lama diarsipkan tetap '
  + 'terenkripsi — sandi di dalamnya hanya bisa dibuka lagi kalau kata sandi utamanya ingat. '
  + 'Sandi baru sesudah ini langsung tersimpan tanpa kata sandi utama.';

async function renderSyncPage() {
  const el = $('#page-sinkronisasi');
  if (!el) return;
  if (!syncUi.status) {
    el.innerHTML = '<div class="sync-wrap"><h2 class="prov-title">Pengelola Sandi</h2><p class="prov-sub">Memuat status sinkronisasi…</p></div>';
  }
  try {
    syncUi.status = await window.istana.syncStatus();
  } catch (err) {
    syncUi.msg = 'Gagal membaca status sinkronisasi: ' + String(err && err.message || err);
    syncUi.msgKind = 'error';
  }
  const st = syncUi.status || { entries: [], accounts: [], services: [] };
  const total = (st.entries || []).length;
  const totalCards = Array.isArray(st.cards) ? st.cards.length : 0;
  let h = '<div class="sync-wrap">';
  h += '<div class="sync-head"><div class="sync-head-text">'
    + '<h2 class="prov-title">Pengelola Sandi</h2>'
    + '<p class="prov-sub">Sinkronisasi login semua layanan AkunHub — Shopee, X, Instagram, Facebook, Threads, TikTok, YouTube, Gmail, Outlook, Proton, semua AI/AI agent/n8n, dan layanan tambahanmu.</p>'
    + '</div><div class="sync-head-actions">'
    + '<button type="button" class="sync-btn sync-btn-primary" data-sync-act="goto-gali" title="Gali email/Gmail lama, sosmed, dan password terlupa dari Pengelola Sandi">⛏ Mode Gali</button> '
    + '<button type="button" class="sync-btn" data-sync-act="goto-settings" title="Setelan sinkronisasi, impor Chrome, ekspor terenkripsi, kunci brankas">⚙ Setelan</button>'
    + '</div></div>';
  h += '<div class="sync-status-row">'
    + '<span class="sync-status-chip' + (st.enabled && !st.lastError ? ' on' : '') + '">' + esc(syncStatusText(st)) + '</span>'
    + (st.unlocked
      ? '<span class="sync-total">Total <b>' + totalCards + ' akun</b> • <b>' + total + ' sandi</b> tersimpan</span>'
      : '<span class="sync-total">Brankas ' + (st.vaultExists ? 'terkunci' : 'belum dibuat') + '</span>')
    + '</div>';
  h += syncMsgHTML();

  if (!st.unlocked) {
    h += '<div class="sync-card"><h3>Brankas lama — buka sekali saja</h3>'
      + '<p>Brankas ini dibuat versi lama dengan kata sandi utama. Masukkan sekali, sesudah itu kunci perangkat lokal yang membuka — tidak ditanya lagi.</p>'
      + '<label class="sync-field"><span>Kata sandi utama</span>'
      + '<input type="password" id="syncMasterOpen" autocomplete="current-password" /></label>'
      + '<button type="button" class="sync-btn sync-btn-primary" data-sync-act="unlock">Buka Brankas</button>'
      + (st.recoveryReady
        ? '<h3>Lupa kata sandi utama?</h3>'
          + '<p>Kirim kode sekali pakai ke Gmail pemulihan <b>' + esc(st.recoveryEmail) + '</b> (kedaluwarsa 10 menit), lalu masukkan kodenya. Kata sandi utama baru boleh diisi sekalian.</p>'
          + '<button type="button" class="sync-btn" data-sync-act="recovery-send">Kirim kode ke Gmail pemulihan</button>'
          + '<label class="sync-field"><span>Kode dari Gmail</span>'
          + '<input type="text" id="syncRecoveryCode" inputmode="numeric" autocomplete="one-time-code" /></label>'
          + '<label class="sync-field"><span>Kata sandi utama baru (boleh kosong)</span>'
          + '<input type="password" id="syncRecoveryNewMaster" autocomplete="new-password" /></label>'
          + '<button type="button" class="sync-btn sync-btn-primary" data-sync-act="recovery-verify">Buka dengan kode</button>'
        : '<p class="sync-note">Gmail pemulihan belum ditunjuk, jadi kode Gmail tidak bisa membuka brankas lama ini. Sesudah terbuka, tunjuk Gmail pemulihan di Setelan.</p>')
      + (st.vaultExists && st.legacyNeedMaster ? syncFreshVaultHTML('data-sync-act') : '')
      + '</div>' + syncHonestHTML() + '</div>';
    el.innerHTML = h;
    return;
  }

  if (syncUi.view === 'gali') h += syncGaliHTML(st);
  else if (syncUi.view === 'settings') h += syncSettingsHTML(st);
  else if (syncUi.view === 'form') h += syncFormHTML(st);
  else if (syncUi.view === 'detail') h += syncDetailHTML(st);
  else if (syncUi.view === 'site') h += syncSiteHTML(st);
  else h += syncGroupsHTML(st);
  h += '</div>';
  el.innerHTML = h;
  bindCustomLogoFallbacks();
}

function syncToolbarHTML(st) {
  const serviceIds = Array.from(new Set(syncCards().map((c) => c.serviceId).filter(Boolean)));
  const opts = ['<option value="">Semua layanan</option>'].concat(serviceIds.map((id) => {
    const svc = SERVICES.find((s) => s.id === id);
    return '<option value="' + esc(id) + '"' + (syncUi.filterService === id ? ' selected' : '') + '>'
      + esc(svc ? svc.name : id) + '</option>';
  })).join('');
  return '<div class="sync-toolbar">'
    + '<label class="sync-search"><input type="search" id="syncSearch" placeholder="Cari sandi" value="' + esc(syncUi.search) + '" autocomplete="off" /></label>'
    + '<select id="syncFilterService" class="sync-select" aria-label="Saring per layanan">' + opts + '</select>'
    + '<button type="button" class="sync-btn sync-btn-primary" data-sync-act="add">＋ Tambah</button>'
    + '<button type="button" class="sync-btn" data-sync-act="import-chrome">Impor dari Chrome</button>'
    + '</div>';
}

function syncGroupsHTML(st) {
  const cards = syncFilteredCards();
  const groups = syncGroups(cards);
  let h = syncToolbarHTML(st);
  h += '<h3 class="sync-section-title">Semua akun AkunHub terkumpul per layanan ('
    + syncCards().length + ' akun)</h3>';
  if (groups.length === 0) {
    h += '<div class="sync-card"><p>Tidak ada akun yang cocok dengan pencarian/saringan ini.</p></div>';
  } else {
    h += '<div class="sync-group-list">';
    for (const g of groups) {
      const savedCount = g.list.filter((c) => c.saved).length;
      h += '<button type="button" class="sync-group-row" data-sync-act="open-site" data-group="' + esc(g.key) + '">'
        + '<span class="sync-logo">' + syncLogoHTML(g.serviceId, g.serviceName || g.title, g.site || g.title) + '</span>'
        + '<span class="sync-group-text"><span class="sync-group-title">' + esc(g.title) + '</span>'
        + (g.sub ? '<span class="sync-group-sub">' + esc(g.sub) + '</span>' : '')
        + '</span>'
        + '<span class="sync-group-count">' + g.list.length + ' akun</span>'
        + (savedCount < g.list.length ? '<span class="sync-group-count">• ' + savedCount + ' tersimpan</span>' : '')
        + '<span class="sync-chev" aria-hidden="true">›</span>'
        + '</button>';
    }
    h += '</div>';
  }
  h += syncHonestHTML();
  return h;
}

function syncCredCardHTML(c) {
  const revealed = c.entryId ? syncUi.revealed[c.entryId] : '';
  const field = (label, valueHTML, actionsHTML) => '<div class="sync-cred-field">'
    + '<span class="sync-cred-label">' + esc(label) + '</span>'
    + '<span class="sync-cred-value">' + valueHTML + '</span>'
    + '<span class="sync-cred-actions">' + (actionsHTML || '') + '</span></div>';
  let h = '<div class="sync-cred-card">'
    + '<div class="sync-cred-site"><span class="sync-logo">' + syncLogoHTML(c.serviceId, c.serviceName || c.site, c.url || c.site) + '</span>'
    + '<span class="sync-cred-sitename">' + esc(c.site) + '</span>'
    + (c.accountName ? '<span class="sync-cred-account">' + esc(c.accountName) + '</span>' : '')
    + '<span class="sync-saved-chip' + (c.saved ? ' on' : '') + '">'
    + (c.saved ? 'Login tersimpan' : 'Belum disimpan') + '</span></div>'
    + '<div class="sync-cred-fields">';
  h += field('Nama pengguna',
    esc(c.username || '(belum diisi)'),
    c.username ? '<button type="button" class="sync-icon-btn" data-sync-act="copy-username" data-value="'
      + esc(c.username) + '" title="Salin nama pengguna" aria-label="Salin nama pengguna">⧉</button>' : '');
  if (c.saved && c.hasPassword) {
    h += field('Sandi',
      '<span class="sync-password">' + esc(revealed || '••••••••') + '</span>',
      (revealed
        ? '<button type="button" class="sync-icon-btn" data-sync-act="hide-password" data-entry="' + esc(c.entryId) + '" title="Sembunyikan sandi" aria-label="Sembunyikan sandi">🙈</button>'
        : '<button type="button" class="sync-icon-btn" data-sync-act="show-password" data-entry="' + esc(c.entryId) + '" title="Tampilkan sandi" aria-label="Tampilkan sandi">👁</button>')
      + '<button type="button" class="sync-icon-btn" data-sync-act="copy-password" data-entry="' + esc(c.entryId) + '" title="Salin sandi" aria-label="Salin sandi">⧉</button>');
  } else {
    h += field('Sandi', '<span class="sync-cred-empty">Belum disimpan</span>', '');
  }
  h += field('Catatan',
    c.note ? esc(c.note) : '<span class="sync-cred-empty">Tidak ada catatan yang ditambahkan</span>', '');
  h += '</div><div class="sync-cred-buttons">'
    + (c.entryId
      ? '<button type="button" class="sync-btn sync-btn-small" data-sync-act="edit" data-entry="' + esc(c.entryId) + '">Edit</button>'
        + '<button type="button" class="sync-btn sync-btn-small sync-btn-danger" data-sync-act="delete" data-entry="' + esc(c.entryId) + '">Hapus</button>'
      : '<button type="button" class="sync-btn sync-btn-primary sync-btn-save-big" data-sync-act="add-for-account" data-account="' + esc(c.accountId) + '">Simpan login</button>'
        + (c.accountId ? '<button type="button" class="sync-btn sync-btn-small" data-sync-act="add-for-account" data-account="' + esc(c.accountId) + '">Edit</button>' : ''))
    + '</div></div>';
  return h;
}

function syncSiteHTML(st) {
  const cards = syncFilteredCards().filter((c) => syncGroupKeyOf(c) === syncUi.groupKey);
  const all = syncCards().filter((c) => syncGroupKeyOf(c) === syncUi.groupKey);
  const label = all.length ? syncGroupLabel(all) : { title: syncUi.groupKey, sub: '', serviceId: '' };
  let h = '<button type="button" class="sync-btn sync-btn-small" data-sync-act="back-groups">‹ Kembali</button>'
    + '<div class="sync-site-head"><span class="sync-logo sync-logo-big">' + syncLogoHTML(label.serviceId, label.serviceName || label.title, label.site || label.title) + '</span>'
    + '<div><h3 class="sync-site-title">' + esc(label.title) + '</h3>'
    + '<p class="prov-sub">' + all.length + ' akun' + (label.sub ? ' • ' + esc(label.sub) : '') + '</p></div></div>'
    + syncToolbarHTML(st);
  if (cards.length === 0) {
    h += '<div class="sync-card"><p>Tidak ada akun yang cocok dengan pencarian/saringan ini.</p></div>';
    return h;
  }
  h += '<div class="sync-cred-list">';
  for (const c of cards) h += syncCredCardHTML(c);
  h += '</div>';
  return h;
}

function syncDetailHTML(st) {
  const e = (st.entries || []).find((x) => x.id === syncUi.entryId);
  if (!e) { syncUi.view = 'groups'; return syncGroupsHTML(st); }
  const svc = syncServiceOf(e);
  const revealed = syncUi.revealed[e.id];
  const row = (label, value) => '<div class="sync-detail-row"><span>' + esc(label) + '</span><b>' + esc(value || '—') + '</b></div>';
  return '<button type="button" class="sync-btn sync-btn-small" data-sync-act="back-site">‹ Kembali</button>'
    + '<div class="sync-card sync-detail">'
    + '<div class="sync-site-head"><span class="sync-logo sync-logo-big">' + syncLogoHTML(e.serviceId, e.site, e.url || e.site) + '</span>'
    + '<div><h3 class="sync-site-title">' + esc(syncHostOf(e.url) || e.site || 'Situs') + '</h3>'
    + '<p class="prov-sub">' + esc(svc ? svc.name : (e.site || '')) + '</p></div></div>'
    + row('Situs', e.url || e.site)
    + row('Layanan', svc ? svc.name : e.site)
    + row('Username', e.username)
    + row('Gmail', e.gmail)
    + row('Catatan', e.note || 'Tidak ada catatan yang ditambahkan')
    + '<div class="sync-detail-row"><span>Password</span><b class="sync-password">' + esc(revealed || '••••••••') + '</b></div>'
    + '<div class="sync-actions">'
    + (revealed
      ? '<button type="button" class="sync-btn" data-sync-act="hide-password" data-entry="' + esc(e.id) + '">Sembunyikan</button>'
      : '<button type="button" class="sync-btn" data-sync-act="show-password" data-entry="' + esc(e.id) + '">Tampilkan</button>')
    + '<button type="button" class="sync-btn" data-sync-act="copy-password" data-entry="' + esc(e.id) + '">Salin</button>'
    + '<button type="button" class="sync-btn" data-sync-act="edit" data-entry="' + esc(e.id) + '">Ubah</button>'
    + '<button type="button" class="sync-btn sync-btn-danger" data-sync-act="delete" data-entry="' + esc(e.id) + '">Hapus</button>'
    + '</div>'
    + '<p class="sync-note">Isi otomatis: buka tab akun layanan ini, lalu tekan tombol <b>🔑 Isi login</b> di address bar. '
    + 'Form email/password hanya diisi kalau domain + akunnya cocok; kamu tetap menekan tombol login layanannya sendiri.</p>'
    + '</div>';
}

function syncFormHTML(st) {
  const e = syncUi.formEntryId ? (st.entries || []).find((x) => x.id === syncUi.formEntryId) : null;
  const presetAccount = syncUi.formAccountId
    ? (st.accounts || []).find((a) => a.accountId === syncUi.formAccountId) : null;
  const serviceId = e ? e.serviceId : (presetAccount ? presetAccount.serviceId : '');
  const svcOpts = ['<option value="">— pilih layanan —</option>'].concat(SERVICES.map((s) =>
    '<option value="' + esc(s.id) + '"' + (serviceId === s.id ? ' selected' : '') + '>' + esc(s.name) + '</option>')).join('');
  const accountId = e ? e.accountId : syncUi.formAccountId;
  const accOpts = ['<option value="">— tidak dikaitkan ke akun tertentu —</option>'].concat((st.accounts || []).map((a) =>
    '<option value="' + esc(a.accountId) + '"' + (accountId === a.accountId ? ' selected' : '') + '>'
    + esc(a.name + ' • ' + a.serviceName + (a.email ? ' • ' + a.email : '')) + '</option>')).join('');
  const svc = SERVICES.find((s) => s.id === serviceId);
  return '<button type="button" class="sync-btn sync-btn-small" data-sync-act="back-groups">‹ Kembali</button>'
    + '<div class="sync-card"><h3>' + (e ? 'Ubah login tersimpan' : 'Tambah login tersimpan') + '</h3>'
    + '<label class="sync-field"><span>Username</span>'
    + '<input type="text" id="syncFUsername" autocomplete="off" value="' + esc(e ? e.username : (presetAccount ? presetAccount.email : '')) + '" /></label>'
    + '<label class="sync-field"><span>Gmail</span>'
    + '<input type="email" id="syncFGmail" autocomplete="off" value="' + esc(e ? e.gmail : (presetAccount && /@gmail\.com$/i.test(presetAccount.email) ? presetAccount.email : '')) + '" /></label>'
    + '<label class="sync-field"><span>Password' + (e ? ' (kosongkan kalau tidak diganti)' : '') + '</span>'
    + '<input type="password" id="syncFPassword" autocomplete="new-password" placeholder="••••••••" /></label>'
    + '<label class="sync-field"><span>Catatan</span>'
    + '<input type="text" id="syncFNote" autocomplete="off" placeholder="Tidak ada catatan yang ditambahkan" value="' + esc(e ? (e.note || '') : '') + '" /></label>'
    + '<label class="sync-field"><span>Situs / layanan</span>'
    + '<select id="syncFService" class="sync-select">' + svcOpts + '</select></label>'
    + '<label class="sync-field"><span>Nama situs</span>'
    + '<input type="text" id="syncFSite" autocomplete="off" value="' + esc(e ? e.site : (svc ? svc.name : '')) + '" /></label>'
    + '<label class="sync-field"><span>URL situs</span>'
    + '<input type="url" id="syncFUrl" autocomplete="off" placeholder="https://…" value="' + esc(e ? e.url : (svc ? svc.url : '')) + '" /></label>'
    + '<label class="sync-field"><span>Akun AkunHub terkait</span>'
    + '<select id="syncFAccount" class="sync-select">' + accOpts + '</select></label>'
    + '<div class="sync-actions">'
    + '<button type="button" class="sync-btn sync-btn-primary" data-sync-act="save-entry">Simpan terenkripsi</button>'
    + '<button type="button" class="sync-btn" data-sync-act="back-groups">Batal</button>'
    + '</div></div>';
}

function syncSettingsHTML(st) {
  const last = st.lastSyncAt ? new Date(st.lastSyncAt).toLocaleString('id-ID') : 'belum pernah';
  return '<button type="button" class="sync-btn sync-btn-small" data-sync-act="back-groups">‹ Kembali</button>'
    + '<div class="sync-card"><h3>Setelan Sinkronisasi</h3>'
    + '<div class="sync-detail-row"><span>Status</span><b>' + esc(syncStatusText(st)) + '</b></div>'
    + '<div class="sync-detail-row"><span>Terakhir sinkron</span><b>' + esc(last) + '</b></div>'
    + '<div class="sync-detail-row"><span>Folder sinkron</span><b class="sync-path">' + esc(st.folder || 'belum dipilih') + '</b></div>'
    + '<p class="sync-note">Pilih folder yang ikut tersinkron ke PC lain, misalnya folder Google Drive di PC ini. '
    + 'AkunHub menulis satu file terenkripsi di folder itu tiap ada perubahan; di PC lain pilih folder yang sama, '
    + 'lalu Pulihkan — tanpa kata sandi utama.</p>'
    + '<div class="sync-actions">'
    + (st.enabled
      ? '<button type="button" class="sync-btn" data-sync-act="disable">Matikan Sinkronisasi</button>'
      : '<button type="button" class="sync-btn sync-btn-primary" data-sync-act="enable">Aktifkan</button>')
    + '<button type="button" class="sync-btn" data-sync-act="pick-folder">Pilih folder sinkron</button>'
    + '<button type="button" class="sync-btn" data-sync-act="sync-now">Sinkronkan sekarang</button>'
    + '</div>'
    + '<label class="sync-toggle"><input type="checkbox" id="syncAutoToggle"' + (st.autoSync ? ' checked' : '') + ' /> '
    + '<span>Auto sinkron tiap ada perubahan</span></label>'
    + '</div>'
    + '<div class="sync-card"><h3>Impor dari Chrome</h3>'
    + '<ol class="sync-steps">'
    + '<li>Buka <b>chrome://password-manager/passwords</b> di <b>Chrome</b> (bukan di AkunHub — halaman itu khusus Chrome).</li>'
    + '<li>Klik ikon gerigi <b>Setelan</b>.</li>'
    + '<li>Pilih <b>Ekspor sandi</b>, simpan file CSV-nya.</li>'
    + '<li>Kembali ke AkunHub, tekan tombol di bawah, pilih file CSV itu.</li>'
    + '<li>AkunHub membaca lokal saja, mencocokkan ke akun Gmail/layanan yang ada, lalu mengenkripsi semuanya masuk brankas.</li>'
    + '<li>Sesudah impor berhasil, <b>file CSV dihapus aplikasi</b> — isinya password plaintext. Kalau gagal dihapus, AkunHub bilang apa adanya dan kamu hapus manual.</li>'
    + '</ol>'
    + '<div class="sync-actions"><button type="button" class="sync-btn sync-btn-primary" data-sync-act="import-chrome">Impor dari Chrome (pilih CSV)</button></div>'
    + '<p class="sync-note">File CSV tidak pernah diunggah ke mana pun dan password tidak ditampilkan.</p>'
    + '</div>'
    + '<div class="sync-card"><h3>Gmail pemulihan kata sandi utama</h3>'
    + '<p class="sync-note">Pilih dari akun Gmail yang sudah terdaftar di AkunHub saja. Kalau lupa kata sandi utama, kode sekali pakai dikirim ke Gmail itu. Kunci pemulihan terenkripsi disimpan sekarang selagi brankas terbuka — tanpa ini brankas lama tidak bisa dibuka lewat kode.</p>'
    + (st.recoveryReady ? '<div class="sync-detail-row"><span>Gmail pemulihan</span><b>' + esc(st.recoveryEmail) + '</b></div>' : '')
    + '<label class="sync-field"><span>Akun Gmail terdaftar</span><select id="syncRecoveryAccount" class="sync-select">'
    + (st.accounts || []).filter((a) => a.serviceId === 'gmail').map((a) => '<option value="' + esc(a.accountId) + '">' + esc(a.email || a.name || a.accountId) + '</option>').join('')
    + '</select></label>'
    + '<div class="sync-actions"><button type="button" class="sync-btn sync-btn-primary" data-sync-act="recovery-setup">Tunjuk Gmail pemulihan ini</button></div>'
    + '</div>'
    + '<div class="sync-card"><h3>Pulihkan &amp; ekspor</h3>'
    + '<label class="sync-field"><span>Kata sandi utama lama (hanya kalau file pulihan dari versi lama)</span>'
    + '<input type="password" id="syncRestoreMaster" autocomplete="current-password" /></label>'
    + '<div class="sync-actions">'
    + '<button type="button" class="sync-btn" data-sync-act="restore">Pulihkan</button>'
    + '<button type="button" class="sync-btn" data-sync-act="export-encrypted">Ekspor terenkripsi</button>'
    + '<button type="button" class="sync-btn" data-sync-act="lock">Kunci brankas</button>'
    + '</div>'
    + '<p class="sync-note">Pulihkan membuat cadangan data sekarang dulu, tidak menghapus tanpa konfirmasi. '
    + 'Konflik: versi terbaru menang dengan cap waktu. File pulihan versi lama tetap butuh kata sandi utamanya sekali.</p>'
    + '</div>'
    + syncHonestHTML();
}


/* ---------------- Mode Gali (v1.5.51) ----------------
 * Menggali berantai email/Gmail lama, sosmed, dan password yang
 * sudah terlupa, berawal dari Pengelola Sandi Google
 * (passwords.google.com) tiap akun: impor CSV-nya, identitas unik
 * (Gmail/email/username) diekstrak dari entri brankas nyata,
 * ditandai BARU bila belum ada di AkunHub, lalu tiap email baru
 * digali lagi Pengelola Sandinya sampai tidak ada yang baru.
 * Password tidak pernah ditampilkan di sini; yang tampil hanya
 * status Tersimpan/Belum dan jumlah password yang dipakai
 * berulang (dihitung di main, plaintext tidak ke renderer).
 * Jujur batasnya: password yang tidak pernah tersimpan di mana
 * pun tidak bisa dimunculkan — Mode Gali mengumpulkan yang
 * tersimpan + menandai yang belum ketemu untuk dipulihkan
 * satu-satu. Checklist + riwayat impor tersimpan lokal
 * (localStorage pola renderer yang ada), tanpa password. */
const GALI_CHECK_KEY = 'akunhub-gali-checklist-v1';
const GALI_IMPORT_KEY = 'akunhub-gali-impor-v1';
const GALI_STEPS = [
  { id: 'sandi', label: 'Pengelola Sandi' },
  { id: 'inbox', label: 'Inbox' },
  { id: 'pemulihan', label: 'Pemulihan' },
  { id: 'sosmed', label: 'Sosmed terhubung' },
];
function galiLoadJson(key, fallback) {
  try {
    const v = JSON.parse(localStorage.getItem(key) || 'null');
    return v == null ? fallback : v;
  } catch (e) { return fallback; }
}
function galiSaveJson(key, value) {
  try { localStorage.setItem(key, JSON.stringify(value)); return true; }
  catch (e) { return false; }
}
function galiChecklist() {
  const v = galiLoadJson(GALI_CHECK_KEY, {});
  return (v && typeof v === 'object' && !Array.isArray(v)) ? v : {};
}
function galiProgress(check, key) {
  const rec = check[key] || {};
  return GALI_STEPS.filter((st) => rec[st.id]).length;
}
function galiIdentitiesOf(st) {
  return (st && Array.isArray(st.galiIdentities)) ? st.galiIdentities : [];
}
/* Layanan tujuan kartu baru: Gmail -> Gmail, Outlook/Hotmail ->
 * Outlook, Proton -> Proton Mail; selain itu layanan situs tempat
 * identitas itu dipakai (mis. username Instagram -> Instagram).
 * Tidak ketemu = null, tombol Tambah tidak ditampilkan palsu. */
function galiServiceFor(ident) {
  const byId = (id) => SERVICES.find((x) => x.id === id) || null;
  if (ident.kind === 'gmail') return byId('gmail');
  const domain = String(ident.identity || '').split('@')[1] || '';
  if (/(^|\.)(outlook|hotmail|live)\./.test(domain)) return byId('outlook');
  if (/(^|\.)proton(mail)?\./.test(domain)) return byId('proton');
  for (const site of ident.sites || []) {
    if (site.serviceId && byId(site.serviceId)) return byId(site.serviceId);
  }
  return null;
}
function galiCopyBtn(value, label) {
  return '<button type="button" class="sync-btn sync-btn-small" data-sync-act="gali-copy" data-value="'
    + esc(value) + '" data-label="' + esc(label) + '">Salin ' + esc(label) + '</button>';
}
/* Panduan gali berikutnya per identitas: langkah checklist
 * pertama yang belum dicentang, dengan tombol salin nyata. */
function galiGuideHTML(ident, check) {
  const rec = check[ident.key] || {};
  const next = GALI_STEPS.find((st) => !rec[st.id]);
  if (!next) {
    return '<div class="gali-guide"><b>Selesai digali 4/4</b> — Pengelola Sandi, inbox, pemulihan, '
      + 'dan sosmed terhubung sudah dicek untuk identitas ini.</div>';
  }
  const guides = {
    sandi: {
      text: 'Buka Pengelola Sandi akun ini, ekspor daftarnya, lalu impor CSV-nya di kartu Impor berantai di atas. '
        + 'Baris accounts.google.com di dalamnya biasanya berisi Gmail lama lain — dari situlah galian berantai lanjut.',
      copy: galiCopyBtn('passwords.google.com', 'alamat Pengelola Sandi Google'),
    },
    inbox: {
      text: 'Cari di inbox email ini kata pendaftaran lama, lalu cek Pengaturan Gmail bagian Akun, Penerusan, dan Filter — '
        + 'di situ kelihatan email lain yang pernah terhubung.',
      copy: galiCopyBtn('selamat datang', 'kata cari "selamat datang"') + ' '
        + galiCopyBtn('verifikasi', 'kata cari "verifikasi"') + ' '
        + galiCopyBtn('reset password', 'kata cari "reset password"') + ' '
        + galiCopyBtn('https://mail.google.com/mail/u/0/#settings/accounts', 'alamat Pengaturan Gmail'),
    },
    pemulihan: {
      text: 'Cek email dan nomor HP pemulihan akun ini di halaman keamanan Google, dan daftar layanan yang terhubung '
        + 'lewat "Login dengan Google".',
      copy: galiCopyBtn('https://myaccount.google.com/security', 'alamat Keamanan Akun Google') + ' '
        + galiCopyBtn('https://myaccount.google.com/permissions', 'alamat daftar Login dengan Google'),
    },
    sosmed: {
      text: 'Cek email dan nomor HP yang terhubung di Meta Accounts Center (Facebook/Instagram) — '
        + 'email lama yang terlupa sering nongol di situ.',
      copy: galiCopyBtn('https://accountscenter.facebook.com/personal_info/contact_points', 'alamat Meta Accounts Center'),
    },
  };
  const g = guides[next.id];
  return '<div class="gali-guide"><b>Gali berikutnya: ' + esc(next.label) + '</b><p>' + esc(g.text) + '</p>'
    + '<div class="sync-actions">' + g.copy + '</div>'
    + '<p class="sync-note">Tombol di atas menyalin alamat/kata cari — tempel di tab akun yang sesuai. '
    + 'Sesudah dicek, centang langkahnya di checklist.</p></div>';
}
function galiImportHistoryHTML() {
  const hist = galiLoadJson(GALI_IMPORT_KEY, []);
  if (!Array.isArray(hist) || hist.length === 0) {
    return '<p class="sync-note">Belum ada riwayat impor Mode Gali. Impor pertama dari satu akun Google '
      + 'akan tercatat di sini beserta sumber sinkronnya.</p>';
  }
  let h = '<h4 class="gali-sub">Riwayat impor</h4><ul class="gali-history">';
  for (const r of hist.slice(0, 20)) {
    h += '<li><b>' + esc(r.source || '(sumber tidak diisi)') + '</b> — '
      + esc(new Date(r.at).toLocaleString('id-ID')) + ' • ' + Number(r.imported || 0) + ' login baru, '
      + Number(r.updated || 0) + ' diperbarui'
      + (r.csvDeleted ? ' • CSV sudah dihapus aplikasi' : ' • CSV belum terhapus, hapus manual')
      + '</li>';
  }
  return h + '</ul>';
}
function galiImportCardHTML() {
  return '<div class="sync-card"><h3>Impor berantai dari Pengelola Sandi Google/Chrome</h3>'
    + '<ol class="sync-steps">'
    + '<li>Buka <b>passwords.google.com</b> dengan email yang mau digali (di Chrome bisa juga <b>chrome://password-manager/passwords</b>).</li>'
    + '<li>Klik ikon gerigi <b>Setelan</b>, pilih <b>Ekspor sandi</b>, simpan file CSV-nya.</li>'
    + '<li>Baris <b>accounts.google.com</b> di daftar itu biasanya berisi Gmail-Gmail lama beserta passwordnya.</li>'
    + '<li>Isi sumber sinkron di bawah (email pemilik daftar ini), lalu tekan Impor dan pilih file CSV itu.</li>'
    + '<li>Sesudah impor berhasil, <b>file CSV dihapus aplikasi</b> karena isinya password terbuka. '
    + 'CSV jangan diunggah atau dikirim ke siapa pun.</li>'
    + '<li>Ulangi untuk <b>tiap akun Google dan HP</b> — sinkron tiap akun isinya terpisah. '
    + 'Tiap email BARU yang ketemu, gali lagi Pengelola Sandinya, begitu berantai sampai tidak ada yang baru.</li>'
    + '</ol>'
    + '<label class="sync-field"><span>Sumber sinkron (email pemilik daftar ini)</span>'
    + '<input type="text" id="galiSource" autocomplete="off" placeholder="mis. email utama yang barusan diekspor" value="'
    + esc(syncUi.galiSource) + '" /></label>'
    + '<div class="sync-actions"><button type="button" class="sync-btn sync-btn-primary" data-sync-act="gali-import">Impor CSV Pengelola Sandi (pilih file)</button></div>'
    + galiImportHistoryHTML()
    + '</div>';
}
function galiGuideCardHTML() {
  return '<div class="sync-card"><h3>Panduan gali lain</h3>'
    + '<p class="sync-note">Selain Pengelola Sandi, email lama juga bisa ketemu dari inbox, pengaturan Gmail, '
    + 'daftar Login dengan Google, dan email terhubung di sosmed. Tombol berikut menyalin kata cari/alamatnya — '
    + 'tempel di tab akun yang sesuai.</p>'
    + '<div class="sync-actions">'
    + galiCopyBtn('selamat datang', 'kata cari inbox "selamat datang"')
    + galiCopyBtn('verifikasi', 'kata cari inbox "verifikasi"')
    + galiCopyBtn('reset password', 'kata cari inbox "reset password"')
    + galiCopyBtn('https://mail.google.com/mail/u/0/#settings/accounts', 'alamat Pengaturan Gmail (Akun/Penerusan/Filter)')
    + galiCopyBtn('https://myaccount.google.com/permissions', 'alamat daftar Login dengan Google')
    + galiCopyBtn('https://accountscenter.facebook.com/personal_info/contact_points', 'alamat Meta Accounts Center')
    + '</div></div>';
}
function syncGaliHTML(st) {
  const idents = galiIdentitiesOf(st);
  const check = galiChecklist();
  const total = idents.length;
  const baru = idents.filter((x) => x.isNew).length;
  const selesai = idents.filter((x) => galiProgress(check, x.key) === GALI_STEPS.length).length;
  const berulang = idents.filter((x) => x.reusedCount > 1).length;
  let h = '<button type="button" class="sync-btn sync-btn-small" data-sync-act="back-groups">‹ Kembali ke Pengelola Sandi</button>'
    + '<h3 class="sync-section-title">⛏ Mode Gali — email, sosmed &amp; password terlupa</h3>'
    + '<div class="sync-honest"><b>Jujur batasnya:</b> password yang tidak pernah tersimpan di mana pun '
    + 'tidak bisa dimunculkan. Mode Gali mengumpulkan identitas dari login yang <b>sudah tersimpan</b> di brankas '
    + '(termasuk hasil impor Pengelola Sandi Google/Chrome), menandai yang <b>BARU</b> belum ada di AkunHub, '
    + 'dan memandu galian berikutnya satu-satu. Password tidak ditampilkan di sini.</div>'
    + '<div class="sync-status-row">'
    + '<span class="sync-total">Total <b>' + total + ' identitas</b></span>'
    + '<span class="sync-total"><b>' + baru + ' BARU</b> belum di AkunHub</span>'
    + '<span class="sync-total"><b>' + (total - baru) + '</b> sudah di AkunHub</span>'
    + '<span class="sync-total"><b>' + selesai + '</b> selesai digali 4/4</span>'
    + (berulang ? '<span class="sync-total"><b>' + berulang + '</b> password dipakai berulang</span>' : '')
    + '</div>'
    + galiImportCardHTML();
  if (total === 0) {
    h += '<div class="sync-card"><h3>Langkah pertama</h3>'
      + '<p>Brankas masih kosong, jadi belum ada identitas yang bisa digali. Ekspor dulu Pengelola Sandi '
      + 'salah satu emailmu dari <b>passwords.google.com</b> (ikon gerigi → Ekspor sandi), lalu impor CSV-nya '
      + 'lewat kartu Impor berantai di atas. Sesudah itu daftar Gmail/email/username hasil galian muncul di sini.</p></div>'
      + galiGuideCardHTML();
    return h;
  }
  const q = syncUi.galiSearch.trim().toLowerCase();
  const belum = idents.filter((x) => galiProgress(check, x.key) < GALI_STEPS.length).length;
  const filterBtn = (id, label) => '<button type="button" class="sync-btn sync-btn-small'
    + (syncUi.galiFilter === id ? ' gali-filter-on' : '') + '" data-sync-act="gali-filter" data-filter="'
    + id + '">' + label + '</button>';
  h += '<div class="sync-toolbar">'
    + '<label class="sync-search"><input type="search" id="galiSearch" placeholder="Cari identitas / situs" value="'
    + esc(syncUi.galiSearch) + '" autocomplete="off" /></label>'
    + filterBtn('semua', 'Semua (' + total + ')')
    + filterBtn('baru', 'BARU (' + baru + ')')
    + filterBtn('belum', 'Belum selesai digali (' + belum + ')')
    + '</div>';
  const shown = idents.filter((x) => {
    if (syncUi.galiFilter === 'baru' && !x.isNew) return false;
    if (syncUi.galiFilter === 'belum' && galiProgress(check, x.key) >= GALI_STEPS.length) return false;
    if (!q) return true;
    return x.identity.toLowerCase().includes(q)
      || (x.sites || []).some((site) => site.site.toLowerCase().includes(q));
  });
  if (shown.length === 0) {
    h += '<div class="sync-card"><p>Tidak ada identitas yang cocok dengan pencarian/saringan ini.</p></div>';
  }
  const groups = [
    { kind: 'gmail', title: 'Gmail' },
    { kind: 'email', title: 'Email lain' },
    { kind: 'username', title: 'Username layanan / sosmed' },
  ];
  for (const g of groups) {
    const list = shown.filter((x) => x.kind === g.kind);
    if (list.length === 0) continue;
    h += '<h3 class="sync-section-title">' + g.title + ' (' + list.length + ')</h3><div class="gali-list">';
    for (const ident of list) {
      const prog = galiProgress(check, ident.key);
      const rec = check[ident.key] || {};
      const svc = ident.isNew ? galiServiceFor(ident) : null;
      h += '<div class="sync-cred-card gali-card">'
        + '<div class="gali-head"><span class="gali-identity">' + esc(ident.identity) + '</span>'
        + (ident.isNew
          ? '<span class="gali-chip gali-chip-baru">BARU</span>'
          : '<span class="gali-chip gali-chip-ada">Sudah di AkunHub</span>')
        + '<span class="sync-saved-chip' + (ident.hasPassword ? ' on' : '') + '">'
        + (ident.hasPassword ? 'Sandi Tersimpan' : 'Sandi Belum') + '</span>'
        + (ident.reusedCount > 1
          ? '<span class="gali-chip gali-chip-warn">Password sama dipakai ' + ident.reusedCount + ' akun</span>' : '')
        + '<span class="gali-progress">Digali ' + prog + '/' + GALI_STEPS.length + '</span></div>'
        + '<p class="gali-sites">Dipakai di: '
        + esc((ident.sites || []).map((site) => site.site).join(', ') || '—') + '</p>'
        + '<div class="gali-checks">'
        + GALI_STEPS.map((step) => '<label class="gali-check"><input type="checkbox" data-gali-check="1" data-key="'
          + esc(ident.key) + '" data-step="' + step.id + '"' + (rec[step.id] ? ' checked' : '')
          + ' /> <span>' + step.label + '</span></label>').join('')
        + '</div>'
        + '<div class="sync-actions">'
        + '<button type="button" class="sync-btn sync-btn-small" data-sync-act="gali-copy" data-value="'
        + esc(ident.identity) + '" data-label="identitas">Salin ' + (ident.kind === 'username' ? 'username' : 'email') + '</button>'
        + (ident.isNew && svc
          ? '<button type="button" class="sync-btn sync-btn-small sync-btn-primary" data-sync-act="gali-add" data-key="'
            + esc(ident.key) + '">Tambah ke AkunHub (' + esc(svc.name) + ')</button>'
          : '')
        + '<button type="button" class="sync-btn sync-btn-small" data-sync-act="gali-guide" data-key="'
        + esc(ident.key) + '">' + (syncUi.galiGuideKey === ident.key ? 'Tutup panduan' : 'Panduan gali berikutnya') + '</button>'
        + '</div>'
        + (ident.isNew && !svc
          ? '<p class="sync-note">Layanan tujuan kartu ini belum dikenal AkunHub, jadi tombol Tambah tidak ditampilkan — '
            + 'salin identitasnya, lalu tambah manual dari menu layanannya.</p>' : '')
        + (syncUi.galiGuideKey === ident.key ? galiGuideHTML(ident, check) : '')
        + '</div>';
    }
    h += '</div>';
  }
  h += galiGuideCardHTML();
  return h;
}
/* Pesan hasil impor yang sama di semua tempat impor: angka nyata
 * dari main + nasib file CSV dilaporkan apa adanya. */
function syncImportMsg(r) {
  return 'Impor selesai: ' + r.imported + ' login baru, ' + r.updated + ' diperbarui, '
    + r.matched + ' cocok ke akun AkunHub'
    + (r.merged ? ', ' + r.merged + ' duplikat nama/Gmail lengkap digabung' : '')
    + (r.skipped ? ', ' + r.skipped + ' baris dilewati' : '')
    + (r.csvDeleted
      ? '. File CSV "' + r.fileName + '" sudah dihapus aplikasi.'
      : '. File CSV "' + r.fileName + '" GAGAL dihapus aplikasi (' + (r.csvDeleteError || 'alasan tidak diketahui')
        + ') — hapus manual sekarang, isinya password plaintext.');
}
function galiRecordImport(r) {
  const hist = galiLoadJson(GALI_IMPORT_KEY, []);
  const list = Array.isArray(hist) ? hist : [];
  list.unshift({
    source: String(r.source || '').trim(),
    at: new Date().toISOString(),
    imported: Number(r.imported || 0),
    updated: Number(r.updated || 0),
    matched: Number(r.matched || 0),
    csvDeleted: !!r.csvDeleted,
  });
  galiSaveJson(GALI_IMPORT_KEY, list.slice(0, 50));
}

function syncSetMsg(msg, kind) {
  syncUi.msg = msg || '';
  syncUi.msgKind = kind || 'info';
}
/* v1.5.32: bukti terkumpul — dari kartu nyata status sesudah
 * simpan, hitung kelompok layanan itu (semua Instagram di
 * Instagram, berlaku semua layanan). */
function syncSavedGroupInfo(status, serviceId, site) {
  const cards = (status && Array.isArray(status.cards)) ? status.cards : [];
  const key = serviceId || String(site || '').toLowerCase();
  const list = cards.filter((c) => syncGroupKeyOf(c) === key);
  const svc = SERVICES.find((x) => x.id === serviceId);
  const label = (list[0] && (list[0].serviceName || list[0].site)) || (svc ? svc.name : '') || site || 'layanan ini';
  return {
    key, label,
    total: list.length,
    saved: list.filter((c) => c.saved).length,
  };
}
function syncSavedText(status, serviceId, site, accountName) {
  const g = syncSavedGroupInfo(status, serviceId, site);
  return '✓ Tersimpan' + (accountName ? ' — ' + accountName : '')
    + ' terkumpul di Sinkronisasi kelompok ' + g.label
    + (g.total ? ' (' + g.total + ' akun • ' + g.saved + ' tersimpan)' : '') + '.';
}
async function syncRefresh(view) {
  if (view) syncUi.view = view;
  await renderSyncPage();
}

document.addEventListener('click', async (e) => {
  const btn = e.target.closest && e.target.closest('[data-sync-act]');
  if (!btn || syncUi.busy) return;
  const act = btn.dataset.syncAct;
  const val = (id) => { const n = document.getElementById(id); return n ? n.value : ''; };
  syncUi.busy = true;
  try {
    if (act === 'create-vault') {
      const a = val('syncMasterNew'); const b = val('syncMasterNew2');
      if (a !== b) { syncSetMsg('Kata sandi utama dan ulangannya tidak sama.', 'error'); }
      else {
        const r = await window.istana.syncCreateVault({ masterPassword: a });
        syncSetMsg(r.ok ? 'Brankas dibuat dan terbuka. Sekarang simpan login pertamamu atau impor dari Chrome.' : r.error, r.ok ? 'ok' : 'error');
        if (r.ok) syncUi.view = 'settings';
      }
    } else if (act === 'unlock') {
      const r = await window.istana.syncUnlock({ masterPassword: val('syncMasterOpen') });
      syncSetMsg(r.ok ? 'Brankas terbuka.' : r.error, r.ok ? 'ok' : 'error');
      if (r.ok) syncUi.view = 'groups';
    } else if (act === 'recovery-setup') {
      const r = await window.istana.syncRecoverySetup({ accountId: val('syncRecoveryAccount') });
      syncSetMsg(r.ok ? 'Gmail pemulihan tersimpan. Kode lupa kata sandi nanti dikirim ke Gmail itu.' : r.error, r.ok ? 'ok' : 'error');
    } else if (act === 'recovery-send') {
      const r = await window.istana.syncRecoverySend();
      syncSetMsg(r.ok ? 'Kode terkirim ke ' + r.email + ' — cek Gmail itu, kedaluwarsa 10 menit.' : r.error, r.ok ? 'ok' : 'error');
    } else if (act === 'recovery-verify') {
      const r = await window.istana.syncRecoveryVerify({ code: val('syncRecoveryCode'), newMasterPassword: val('syncRecoveryNewMaster') });
      syncSetMsg(r.ok ? 'Brankas terbuka lewat kode Gmail pemulihan.' : r.error, r.ok ? 'ok' : 'error');
      if (r.ok) syncUi.view = 'groups';
    } else if (act === 'fresh-vault-ask' || act === 'fresh-vault-cancel') {
      /* Konfirmasi di tempat yang sama; jangan gambar ulang halaman
       * supaya konfirmasi (dan isian kata sandi utama) tidak hilang. */
      syncFreshVaultToggle(btn, act === 'fresh-vault-ask');
      syncUi.deferRefresh = true;
    } else if (act === 'fresh-vault-yes') {
      const r = await window.istana.syncStartFreshVault();
      if (!r.ok) { syncSetMsg(r.error, 'error'); }
      else {
        syncUi.status = r.status;
        syncUi.view = 'groups';
        syncSetMsg(SYNC_FRESH_DONE_TEXT, 'ok');
      }
    } else if (act === 'lock') {
      await window.istana.syncLock();
      syncUi.revealed = {};
      syncSetMsg('Brankas terkunci.', 'ok');
      syncUi.view = 'groups';
    } else if (act === 'goto-gali') {
      syncUi.view = 'gali';
    } else if (act === 'gali-filter') {
      syncUi.galiFilter = btn.dataset.filter || 'semua';
    } else if (act === 'gali-copy') {
      await navigator.clipboard.writeText(btn.dataset.value || '');
      syncSetMsg('Disalin: ' + (btn.dataset.label || btn.dataset.value || ''), 'ok');
    } else if (act === 'gali-guide') {
      syncUi.galiGuideKey = syncUi.galiGuideKey === btn.dataset.key ? '' : btn.dataset.key;
    } else if (act === 'gali-import') {
      syncUi.galiSource = val('galiSource');
      const r = await window.istana.syncImportChrome({ source: syncUi.galiSource });
      if (r.canceled) syncSetMsg('Impor dibatalkan.', 'info');
      else if (!r.ok) syncSetMsg(r.error, 'error');
      else {
        galiRecordImport(r);
        syncSetMsg(syncImportMsg(r) + ' Identitas BARU hasil galian ditandai di daftar bawah.', 'ok');
        syncUi.view = 'gali';
      }
    } else if (act === 'gali-add') {
      /* Tambah kartu akun nyata memakai mekanisme daftar akun yang
       * sama dengan Tambah Akun: label email persis identitasnya
       * (emailManual, tidak ditimpa otomatis), sesi terpisah per
       * akun seperti biasa. Login tersimpan yang cocok langsung
       * terkumpul ke kartu ini di Pengelola Sandi. */
      const ident = galiIdentitiesOf(syncUi.status).find((x) => x.key === btn.dataset.key);
      const svc = ident ? galiServiceFor(ident) : null;
      if (!ident || !svc) {
        syncSetMsg('Identitas/layanan tujuannya tidak ketemu — kartu tidak dibuat.', 'error');
      } else if (accounts.some((a) => a.serviceId === svc.id
        && String(a.email || '').trim().toLowerCase() === ident.identity.toLowerCase())) {
        syncSetMsg(ident.identity + ' sudah ada di AkunHub (' + svc.name + ') — tidak dibuat dobel.', 'info');
      } else if (accounts.filter((a) => a.serviceId === svc.id).length >= MAX) {
        syncSetMsg(svc.name + ' sudah penuh (' + MAX + ' akun) — kartu tidak dibuat.', 'error');
      } else {
        accounts.push({
          id: nextId(svc.id), serviceId: svc.id,
          name: nextName(svc),
          email: ident.identity, emailManual: true,
          note: 'Ditambah dari Mode Gali', workLabel: '',
          url: '', fav: false, lastOpened: '', createdAt: new Date().toISOString(),
          proxy: { enabled: false, type: 'http', host: '', port: '', country: '', countryName: '', region: '' },
          connMode: 'direct', freeProxy: null, freeCountry: '', connDesired: null,
        });
        await persist();
        if (typeof renderDashboard === 'function') renderDashboard();
        if (typeof logEvent === 'function') logEvent('Akun ditambahkan dari Mode Gali ke ' + svc.name + ': ' + ident.identity);
        syncSetMsg('✓ ' + ident.identity + ' ditambah ke AkunHub sebagai akun ' + svc.name
          + ' — label emailnya persis alamat itu. Buka kartunya untuk login; login tersimpan yang cocok terisi otomatis.', 'ok');
        toast('Akun ditambahkan ke ' + svc.name + ': ' + ident.identity);
      }
    } else if (act === 'goto-settings') {
      syncUi.view = 'settings';
    } else if (act === 'back-groups') {
      syncUi.view = 'groups'; syncUi.formEntryId = ''; syncUi.formAccountId = '';
    } else if (act === 'back-site') {
      syncUi.view = 'site';
    } else if (act === 'open-site') {
      syncUi.groupKey = btn.dataset.group; syncUi.view = 'site';
    } else if (act === 'open-detail') {
      syncUi.entryId = btn.dataset.entry; syncUi.view = 'detail';
    } else if (act === 'add') {
      syncUi.formEntryId = ''; syncUi.formAccountId = ''; syncUi.view = 'form';
    } else if (act === 'add-for-account') {
      syncUi.formEntryId = ''; syncUi.formAccountId = btn.dataset.account; syncUi.view = 'form';
    } else if (act === 'edit') {
      syncUi.formEntryId = btn.dataset.entry; syncUi.formAccountId = ''; syncUi.view = 'form';
    } else if (act === 'save-entry') {
      const r = await window.istana.syncSaveEntry({
        id: syncUi.formEntryId || undefined,
        username: val('syncFUsername'), gmail: val('syncFGmail'),
        password: val('syncFPassword'), note: val('syncFNote'), serviceId: val('syncFService'),
        site: val('syncFSite'), url: val('syncFUrl'), accountId: val('syncFAccount'),
      });
      /* v1.5.32: sama kayak semua form — Tersimpan tampil di form
       * + toast, lalu form close sendiri ke kelompok layanannya.
       * Gagal: alasan asli di form, tidak close, isian tidak hilang
       * (halaman tidak digambar ulang). Password kosong saat edit =
       * password lama tidak diganti (main), tetap Tersimpan+close. */
      syncUi.deferRefresh = true;
      const formMsg = (text, kind) => {
        let n = document.getElementById('syncFormMsg');
        if (!n) {
          n = document.createElement('div');
          n.id = 'syncFormMsg';
          const card = btn.closest('.sync-card');
          if (card) card.insertBefore(n, card.firstChild.nextSibling);
        }
        n.className = 'sync-msg sync-msg-' + kind;
        n.setAttribute('role', 'status');
        n.textContent = text;
      };
      if (!r.ok) {
        formMsg(r.error, 'error');
        toast(r.error);
      } else {
        syncUi.status = r.status;
        const entry = r.entry || {};
        const linkedAcc = accounts.find((x) => x.id === (entry.accountId || val('syncFAccount')));
        if (linkedAcc && typeof applyLoginEmailLabel === 'function') applyLoginEmailLabel(linkedAcc, val('syncFGmail') || val('syncFUsername'));
        const text = syncSavedText(r.status, entry.serviceId || val('syncFService'), entry.site || val('syncFSite'), '')
          + (r.merged ? ' Duplikat nama/Gmail lengkap digabung jadi satu kartu.' : '');
        formMsg(text, 'ok');
        toast(text);
        syncSetMsg(text, 'ok');
        const g = syncSavedGroupInfo(r.status, entry.serviceId || val('syncFService'), entry.site || val('syncFSite'));
        setTimeout(() => {
          syncUi.groupKey = g.key;
          syncUi.view = g.total ? 'site' : 'groups';
          syncUi.formEntryId = ''; syncUi.formAccountId = '';
          renderSyncPage();
        }, 900);
      }
    } else if (act === 'delete') {
      const c = await window.istana.confirm('Hapus login tersimpan ini dari brankas? Akun AkunHub-nya TIDAK dihapus, kartunya tetap tampil Belum disimpan.');
      if (c && c.confirmed) {
        const r = await window.istana.syncDeleteEntry({ id: btn.dataset.entry });
        syncSetMsg(r.ok ? 'Login tersimpan dihapus.' : r.error, r.ok ? 'ok' : 'error');
        if (r.ok && syncUi.view === 'detail') syncUi.view = 'site';
      }
    } else if (act === 'copy-username') {
      await navigator.clipboard.writeText(btn.dataset.value || '');
      syncSetMsg('Nama pengguna disalin.', 'ok');
    } else if (act === 'show-password' || act === 'copy-password') {
      const r = await window.istana.syncReveal({ id: btn.dataset.entry });
      if (!r.ok) syncSetMsg(r.error, 'error');
      else if (act === 'show-password') { syncUi.revealed[btn.dataset.entry] = r.password; syncSetMsg('', 'info'); }
      else {
        await navigator.clipboard.writeText(r.password);
        syncSetMsg('Password disalin. Tempel hanya di halaman login layanan itu.', 'ok');
      }
    } else if (act === 'hide-password') {
      delete syncUi.revealed[btn.dataset.entry];
    } else if (act === 'import-chrome') {
      const r = await window.istana.syncImportChrome({ source: '' });
      if (r.canceled) syncSetMsg('Impor dibatalkan.', 'info');
      else if (!r.ok) syncSetMsg(r.error, 'error');
      else {
        galiRecordImport(r);
        syncSetMsg(syncImportMsg(r), 'ok');
        syncUi.view = 'groups';
      }
    } else if (act === 'enable') {
      let st = syncUi.status;
      if (!st.folder) {
        const picked = await window.istana.syncPickFolder();
        if (!picked.ok) { syncSetMsg('Folder sinkron belum dipilih — sinkronisasi belum aktif.', 'error'); await syncRefresh(); return; }
        st = picked.status;
      }
      await window.istana.syncSetConfig({ enabled: true });
      await persist();
      const r = await window.istana.syncNow();
      syncSetMsg(r.ok ? 'Sinkronisasi aktif dan file terenkripsi sudah ditulis ke folder sinkron.' : ('Sinkronisasi aktif, tapi sinkron pertama gagal: ' + r.error), r.ok ? 'ok' : 'error');
    } else if (act === 'disable') {
      await window.istana.syncSetConfig({ enabled: false });
      syncSetMsg('Sinkronisasi dimatikan. Brankas dan file sinkron tidak dihapus.', 'ok');
    } else if (act === 'pick-folder') {
      const r = await window.istana.syncPickFolder();
      syncSetMsg(r.ok ? 'Folder sinkron: ' + r.folder : 'Pilih folder dibatalkan.', r.ok ? 'ok' : 'info');
    } else if (act === 'sync-now') {
      await persist();
      const r = await window.istana.syncNow();
      syncSetMsg(r.ok ? 'Sudah sinkron — file terenkripsi terbaru ada di folder sinkron.' : r.error, r.ok ? 'ok' : 'error');
    } else if (act === 'restore') {
      const c = await window.istana.confirm('Pulihkan daftar akun + login tersimpan dari file sinkronisasi? Data sekarang dicadangkan dulu.');
      if (c && c.confirmed) {
        const r = await window.istana.syncRestore({ masterPassword: val('syncRestoreMaster') });
        if (r.canceled) syncSetMsg('Pulihkan dibatalkan.', 'info');
        else if (!r.ok) syncSetMsg(r.error, 'error');
        else {
          await loadAccounts();
          render();
          syncSetMsg('Pulihkan selesai: ' + r.accountCount + ' akun, ' + r.entryCount
            + ' login tersimpan. Cadangan data sebelumnya: ' + r.backupDir
            + '. Sesi login tetap login sekali per perangkat ini.', 'ok');
          syncUi.view = 'groups';
        }
      }
    } else if (act === 'export-encrypted') {
      const r = await window.istana.syncExportEncrypted();
      syncSetMsg(r.canceled ? 'Ekspor dibatalkan.' : (r.ok ? 'Ekspor terenkripsi tersimpan: ' + r.file : r.error), r.ok ? 'ok' : 'info');
    }
  } catch (err) {
    syncSetMsg(String(err && err.message || err), 'error');
  } finally {
    syncUi.busy = false;
  }
  if (syncUi.deferRefresh) { syncUi.deferRefresh = false; return; }
  await syncRefresh();
});

document.addEventListener('input', (e) => {
  if (e.target && e.target.id === 'galiSource') {
    syncUi.galiSource = e.target.value;
    return;
  }
  if (e.target && e.target.id === 'galiSearch') {
    syncUi.galiSearch = e.target.value;
    const pos = e.target.selectionStart;
    renderSyncPage().then(() => {
      const n = document.getElementById('galiSearch');
      if (n) { n.focus(); try { n.setSelectionRange(pos, pos); } catch (err) { /* abaikan */ } }
    });
    return;
  }
  if (e.target && e.target.id === 'syncSearch') {
    syncUi.search = e.target.value;
    const pos = e.target.selectionStart;
    renderSyncPage().then(() => {
      const n = document.getElementById('syncSearch');
      if (n) { n.focus(); try { n.setSelectionRange(pos, pos); } catch (err) { /* abaikan */ } }
    });
  }
});
document.addEventListener('change', async (e) => {
  if (!e.target) return;
  if (e.target.dataset && e.target.dataset.galiCheck) {
    const check = galiChecklist();
    const key = e.target.dataset.key;
    const step = e.target.dataset.step;
    check[key] = { ...(check[key] || {}), [step]: !!e.target.checked };
    if (!galiSaveJson(GALI_CHECK_KEY, check)) {
      toast('Checklist gagal disimpan di perangkat ini.');
    }
    const focusKey = key; const focusStep = step;
    await renderSyncPage();
    const n = document.querySelector('[data-gali-check][data-key="' + CSS.escape(focusKey) + '"][data-step="' + focusStep + '"]');
    if (n) n.focus();
    return;
  }
  if (e.target.id === 'syncFilterService') {
    syncUi.filterService = e.target.value;
    await renderSyncPage();
  } else if (e.target.id === 'syncAutoToggle') {
    await window.istana.syncSetConfig({ autoSync: e.target.checked });
    syncSetMsg(e.target.checked ? 'Auto sinkron nyala.' : 'Auto sinkron mati — pakai tombol Sinkronkan sekarang.', 'ok');
    await renderSyncPage();
  } else if (e.target.id === 'syncFService') {
    const svc = SERVICES.find((s) => s.id === e.target.value);
    const site = document.getElementById('syncFSite');
    const url = document.getElementById('syncFUrl');
    if (svc && site && !site.value) site.value = svc.name;
    if (svc && url && !url.value) url.value = svc.url;
  }
});

/* Panel kunci kecil: di tab akun yang sedang dibuka (address bar),
 * di menu ••• kartu, dan di Edit Akun. Form username+Gmail+password
 * untuk akun itu, simpan terenkripsi, status tersimpan/belum, tombol
 * Isi login tersimpan. Berlaku semua tab akun layanan. */
let syncPanelCtx = null; /* { account, tab } */

function syncIdentitiesEquivalent(a, b) {
  const x = String(a || '').trim().toLowerCase();
  const y = String(b || '').trim().toLowerCase();
  if (!x || !y) return false;
  if (x === y) return true;
  const local = (v) => { const m = v.match(/^([^@\s]+)@(gmail\.com|googlemail\.com)$/); return m ? m[1] : ''; };
  const lx = local(x); const ly = local(y);
  if (lx && ly) return lx === ly;
  if (lx && !y.includes('@')) return lx === y;
  if (ly && !x.includes('@')) return ly === x;
  return false;
}
function syncEntryForAccount(st, acc) {
  if (!st || !acc) return null;
  return (st.entries || []).find((e) => e.accountId === acc.id)
    || (st.entries || []).find((e) => e.serviceId === acc.serviceId && String(acc.email || '').trim()
      && [e.gmail, e.username].some((v) => syncIdentitiesEquivalent(v, acc.email)))
    || null;
}
async function syncMenuStatus(acc) {
  const pill = document.getElementById('menuLoginPill');
  if (!pill || !acc) return;
  try {
    const st = await window.istana.syncStatus();
    syncUi.status = st;
    const saved = st.unlocked && !!syncEntryForAccount(st, acc);
    pill.textContent = !st.vaultExists ? 'Belum' : (!st.unlocked ? 'Terkunci' : (saved ? 'Tersimpan' : 'Belum'));
    pill.classList.toggle('on', !!saved);
    pill.classList.toggle('off', !saved);
  } catch (err) { pill.textContent = 'Belum'; }
}
async function syncEditStatus(acc) {
  const chip = document.getElementById('fLoginStatus');
  if (!chip || !acc) return;
  try {
    const st = await window.istana.syncStatus();
    syncUi.status = st;
    const saved = st.unlocked && !!syncEntryForAccount(st, acc);
    chip.textContent = !st.vaultExists ? 'Belum disimpan' : (!st.unlocked ? 'Brankas terkunci' : (saved ? 'Login tersimpan' : 'Belum disimpan'));
    chip.classList.toggle('on', !!saved);
  } catch (err) { chip.textContent = 'Belum disimpan'; }
}
async function openSyncLoginPanel(acc, tab, opts) {
  if (!acc) return;
  syncPanelCtx = { account: acc, tab: tab || null, pendingSave: !!(opts && opts.pendingSave) };
  const panel = document.getElementById('syncLoginPanel');
  if (!panel) return;
  let st;
  try { st = await window.istana.syncStatus(); syncUi.status = st; }
  catch (err) { toast('Gagal membaca brankas: ' + String(err && err.message || err)); return; }
  const svc = SERVICES.find((s) => s.id === acc.serviceId);
  const entry = st.unlocked ? syncEntryForAccount(st, acc) : null;
  let h = '<div class="sync-panel-head"><span class="sync-logo">' + syncLogoHTML(acc.serviceId, svc ? svc.name : acc.name) + '</span>'
    + '<div class="sync-group-text"><span class="sync-group-title">🔑 ' + esc(acc.name) + '</span>'
    + '<span class="sync-group-sub">' + esc(svc ? svc.name : acc.serviceId) + (acc.email ? ' • ' + esc(acc.email) : '') + '</span></div>'
    + '<button type="button" class="sync-btn sync-btn-small" data-sync-panel="close" aria-label="Tutup">×</button></div>'
    + '<div id="syncPanelMsg" class="sync-msg" role="status" hidden></div>';
  if (!st.vaultExists || !st.unlocked) {
    h += '<p class="sync-note">' + (st.vaultExists
      ? 'Brankas lama — masukkan kata sandi utama sekali saja, sesudah itu login semua akun langsung tersimpan tanpa ditanya lagi.'
      : 'Login akun ini tersimpan terenkripsi di Sinkronisasi dengan kunci perangkat lokal.') + '</p>'
      + '<label class="sync-field"><span>Kata sandi utama</span>'
      + '<input type="password" id="syncPanelMaster" autocomplete="current-password" /></label>'
      + '<div class="sync-actions"><button type="button" class="sync-btn sync-btn-primary" data-sync-panel="'
      + (st.vaultExists ? 'unlock' : 'create') + '">' + (st.vaultExists ? 'Buka Brankas' : 'Buat Brankas') + '</button></div>'
      + (st.vaultExists && st.legacyNeedMaster ? syncFreshVaultHTML('data-sync-panel') : '');
  } else {
    const hasPending = Array.isArray(st.pendingAccountIds) && st.pendingAccountIds.includes(acc.id);
    h += '<span class="sync-saved-chip' + (entry ? ' on' : '') + '">' + (entry ? 'Login tersimpan' : 'Belum disimpan') + '</span>'
      + (hasPending ? '<p class="sync-note">Login yang baru dipakai siap disimpan — passwordnya tidak ditampilkan.</p>'
        + '<div class="sync-actions"><button type="button" class="sync-btn sync-btn-primary sync-btn-save-big" data-sync-panel="save-pending">Simpan login yang baru dipakai</button></div>' : '')
      + '<label class="sync-field"><span>Username</span>'
      + '<input type="text" id="syncPanelUsername" autocomplete="off" value="' + esc(entry ? entry.username : (acc.email || '')) + '" /></label>'
      + '<label class="sync-field"><span>Gmail</span>'
      + '<input type="email" id="syncPanelGmail" autocomplete="off" value="' + esc(entry ? entry.gmail : (/@gmail\.com$/i.test(acc.email || '') ? acc.email : '')) + '" /></label>'
      + '<label class="sync-field"><span>Password' + (entry ? ' (kosongkan kalau tidak diganti)' : '') + '</span>'
      + '<input type="password" id="syncPanelPassword" autocomplete="new-password" placeholder="••••••••" /></label>'
      + '<div class="sync-actions">'
      + '<button type="button" class="sync-btn sync-btn-primary" data-sync-panel="save">Simpan terenkripsi</button>'
      + (tab ? '<button type="button" class="sync-btn" data-sync-panel="autofill">Isi login tersimpan</button>' : '')
      + '</div>'
      + '<p class="sync-note">Tersimpan terenkripsi untuk akun ini saja. Isi otomatis hanya domain + akun yang cocok; kamu tetap menekan tombol login layanannya sendiri.</p>';
  }
  panel.innerHTML = h;
  panel.hidden = false;
  bindCustomLogoFallbacks();
  if (typeof measureViewerTop === 'function') measureViewerTop();
}
/* v1.5.32: status di form panel kunci (tab/kartu/Edit Akun sama):
 * sukses = "Tersimpan/Terisi" tampil sebentar lalu close sendiri;
 * gagal = alasan asli di form, tidak close, isian tidak hilang. */
function syncPanelShowMsg(text, kind) {
  const n = document.getElementById('syncPanelMsg');
  if (n) {
    n.className = 'sync-msg sync-msg-' + (kind || 'info');
    n.textContent = text;
    n.hidden = false;
  }
  toast(text);
}
function syncPanelDoneThenClose(text, acc) {
  syncPanelShowMsg(text, 'ok');
  syncEditStatus(acc);
  syncMenuStatus(acc);
  const ctx = syncPanelCtx;
  setTimeout(() => { if (syncPanelCtx === ctx) closeSyncLoginPanel(); }, 900);
}
function closeSyncLoginPanel() {
  const panel = document.getElementById('syncLoginPanel');
  if (panel) { panel.hidden = true; panel.innerHTML = ''; }
  syncPanelCtx = null;
  if (typeof measureViewerTop === 'function') measureViewerTop();
}
document.addEventListener('click', async (e) => {
  const btn = e.target.closest && e.target.closest('[data-sync-panel]');
  if (!btn || !syncPanelCtx) return;
  const act = btn.dataset.syncPanel;
  const acc = syncPanelCtx.account;
  const tab = syncPanelCtx.tab;
  const val = (id) => { const n = document.getElementById(id); return n ? n.value : ''; };
  try {
    if (act === 'close') { closeSyncLoginPanel(); return; }
    if (act === 'create' || act === 'unlock') {
      const master = val('syncPanelMaster');
      const r = act === 'create'
        ? await window.istana.syncCreateVault({ masterPassword: master })
        : await window.istana.syncUnlock({ masterPassword: master });
      if (!r.ok) { syncPanelShowMsg(r.error, 'error'); return; }
      /* Brankas terkunci saat mau simpan: sesudah dibuka, simpan
       * yang tadi diminta langsung jalan, lalu Tersimpan+close. */
      if (syncPanelCtx.pendingSave) {
        const saved = await window.istana.syncSavePending({ accountId: acc.id });
        if (!saved.ok) { syncPanelShowMsg(saved.error, 'error'); return; }
        syncUi.status = saved.status;
        syncPanelDoneThenClose(syncSavedText(saved.status, acc.serviceId, '', acc.name), acc);
        return;
      }
      toast(act === 'create' ? 'Brankas dibuat dan terbuka.' : 'Brankas terbuka.');
      await openSyncLoginPanel(acc, tab);
      return;
    }
    if (act === 'fresh-vault-ask' || act === 'fresh-vault-cancel') {
      syncFreshVaultToggle(btn, act === 'fresh-vault-ask');
      return;
    }
    if (act === 'fresh-vault-yes') {
      const r = await window.istana.syncStartFreshVault();
      if (!r.ok) { syncPanelShowMsg(r.error, 'error'); return; }
      if (typeof applyLoginEmailLabel === 'function') applyLoginEmailLabel(acc, val('syncPanelGmail') || val('syncPanelUsername'));
      syncUi.status = r.status;
      /* Login yang baru dipakai langsung tersimpan ke brankas baru,
       * lalu ✓ Tersimpan + close — tidak perlu memasukkan apa pun lagi. */
      if (syncPanelCtx.pendingSave) {
        const saved = await window.istana.syncSavePending({ accountId: acc.id });
        if (!saved.ok) {
          await openSyncLoginPanel(acc, tab);
          syncPanelShowMsg(saved.error, 'error');
          return;
        }
        syncUi.status = saved.status;
        syncPanelDoneThenClose(syncSavedText(saved.status, acc.serviceId, '', acc.name)
          + ' Brankas lama diarsipkan tetap terenkripsi.', acc);
        return;
      }
      toast(SYNC_FRESH_DONE_TEXT);
      await openSyncLoginPanel(acc, tab);
      return;
    }
    if (act === 'save-pending') {
      const r = await window.istana.syncSavePending({ accountId: acc.id });
      if (!r.ok) { syncPanelShowMsg(r.error, 'error'); return; }
      syncUi.status = r.status;
      syncPanelDoneThenClose(syncSavedText(r.status, acc.serviceId, '', acc.name), acc);
      return;
    }
    if (act === 'save') {
      const st = syncUi.status || await window.istana.syncStatus();
      const existing = syncEntryForAccount(st, acc);
      const svc = SERVICES.find((s) => s.id === acc.serviceId);
      const r = await window.istana.syncSaveEntry({
        id: existing ? existing.id : undefined,
        accountId: acc.id, serviceId: acc.serviceId,
        site: svc ? svc.name : acc.serviceId, url: svc ? svc.url : '',
        username: val('syncPanelUsername'), gmail: val('syncPanelGmail'),
        password: val('syncPanelPassword'),
      });
      if (!r.ok) { syncPanelShowMsg(r.error, 'error'); return; }
      syncUi.status = r.status;
      syncPanelDoneThenClose(syncSavedText(r.status, acc.serviceId, '', acc.name)
        + (r.merged ? ' Duplikat digabung jadi satu kartu.' : ''), acc);
      return;
    }
    if (act === 'autofill') {
      if (!tab) { syncPanelShowMsg('Buka tab akun ini dulu, lalu tekan Isi login tersimpan.', 'error'); return; }
      const r = await window.istana.syncAutofill({ tabId: tab.tabId, accountId: acc.id, serviceId: acc.serviceId });
      if (r.ok) {
        syncPanelDoneThenClose('✓ Terisi — login tersimpan ' + acc.name
          + ' sudah diisi, tekan tombol login layanannya sendiri ya.', acc);
      } else syncPanelShowMsg(r.error, 'error');
    }
  } catch (err) {
    syncPanelShowMsg(String(err && err.message || err), 'error');
  }
});
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') closeSyncLoginPanel();
});

/* Tombol kunci kecil di address bar tab akun yang sedang dibuka
 * (contoh Facebook): klik buka form username+Gmail+password akun
 * itu, status tersimpan/belum, tombol Isi login tersimpan. */
const syncAutofillBtn = document.getElementById('autofillBtn');
if (syncAutofillBtn) {
  syncAutofillBtn.addEventListener('click', async () => {
    const t = typeof activeTab === 'function' ? activeTab() : null;
    if (!t || t.isBlank || t.isNewTab || !t.accountId) { toast('Buka tab akun dulu, lalu tekan tombol kunci.'); return; }
    const panel = document.getElementById('syncLoginPanel');
    if (panel && !panel.hidden && syncPanelCtx && syncPanelCtx.account.id === t.accountId) {
      closeSyncLoginPanel();
      return;
    }
    const acc = accounts.find((a) => a.id === t.accountId)
      || { id: t.accountId, serviceId: t.serviceId, name: t.name || 'Akun', email: '' };
    await openSyncLoginPanel(acc, t);
  });
}
/* Tombol di Edit Akun. */
const syncEditBtn = document.getElementById('fSaveLoginBtn');
if (syncEditBtn) {
  syncEditBtn.addEventListener('click', async () => {
    const acc = (typeof modalCtx !== 'undefined' && modalCtx && modalCtx.account) || null;
    if (!acc) { toast('Simpan akunnya dulu, baru simpan loginnya.'); return; }
    await openSyncLoginPanel(acc, null);
  });
}

/* Tawaran kecil tidak mengganggu sesudah login: hanya muncul kalau
 * form login benar-benar hilang (dicek main process). Tidak ada
 * klaim berhasil — teksnya cukup "Simpan login ini?". */
let syncOfferCtx = null;
window.__akunhubSyncOffer = (data) => {
    const bar = document.getElementById('syncOfferBar');
    if (!bar || !data) return;
    syncOfferCtx = data;
    const acc = accounts.find((a) => a.id === data.accountId);
    if (acc && typeof applyLoginEmailLabel === 'function') applyLoginEmailLabel(acc, data.username);
    bar.innerHTML = '<span class="sync-offer-text">🔑 Simpan login ini?'
      + (acc ? ' <b>' + esc(acc.name) + '</b>' : '')
      + (data.username ? ' • ' + esc(data.username) : '') + '</span>'
      + '<button type="button" class="sync-btn sync-btn-primary sync-btn-save-big" data-sync-offer="save">Simpan</button>'
      + '<button type="button" class="sync-btn sync-btn-small" data-sync-offer="later">Nanti</button>'
      + '<button type="button" class="sync-btn sync-btn-small" data-sync-offer="never">Jangan tanya lagi untuk akun ini</button>';
    bar.hidden = false;
    if (typeof measureViewerTop === 'function') measureViewerTop();
};
if (window.istana.onSyncOffer) window.istana.onSyncOffer(window.__akunhubSyncOffer);
document.addEventListener('click', async (e) => {
  const btn = e.target.closest && e.target.closest('[data-sync-offer]');
  if (!btn || !syncOfferCtx) return;
  const action = btn.dataset.syncOffer;
  const accountId = syncOfferCtx.accountId;
  const bar = document.getElementById('syncOfferBar');
  try {
    const r = await window.istana.syncOfferAnswer({ accountId, action });
    if (action === 'save' && r && r.needUnlock) {
      const acc = accounts.find((a) => a.id === accountId);
      const t = typeof activeTab === 'function' ? activeTab() : null;
      if (bar) bar.hidden = true;
      syncOfferCtx = null;
      if (typeof measureViewerTop === 'function') measureViewerTop();
      if (acc) await openSyncLoginPanel(acc, t && t.accountId === accountId ? t : null, { pendingSave: true });
      toast('Brankas lama dibuka sekali — sesudah itu login ini langsung tersimpan.');
      return;
    }
    if (r && r.ok) {
      if (r.status) syncUi.status = r.status;
      const acc = accounts.find((a) => a.id === accountId);
      const text = action === 'save'
        ? syncSavedText(r.status, acc ? acc.serviceId : '', '', acc ? acc.name : '')
        : action === 'never' ? 'Siap, tidak ditanya lagi untuk akun ini.' : 'Siap, nanti saja.';
      toast(text);
      if (action === 'save' && bar) {
        /* Tersimpan tampil di bar sebentar, lalu close sendiri. */
        bar.innerHTML = '<span class="sync-offer-text">' + esc(text) + '</span>';
        const ctx = syncOfferCtx;
        setTimeout(() => {
          if (syncOfferCtx !== ctx) return;
          bar.hidden = true; bar.innerHTML = '';
          syncOfferCtx = null;
          if (typeof measureViewerTop === 'function') measureViewerTop();
        }, 900);
        return;
      }
    } else if (r && r.error) {
      /* Gagal: alasan asli tampil, bar tidak close. */
      toast(r.error);
      if (bar) {
        let n = bar.querySelector('.sync-offer-error');
        if (!n) { n = document.createElement('span'); n.className = 'sync-offer-error'; bar.appendChild(n); }
        n.textContent = r.error;
      }
      return;
    }
  } catch (err) {
    toast(String(err && err.message || err));
    return;
  }
  if (bar) { bar.hidden = true; bar.innerHTML = ''; }
  syncOfferCtx = null;
  if (typeof measureViewerTop === 'function') measureViewerTop();
});
