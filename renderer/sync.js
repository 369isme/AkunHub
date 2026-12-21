/* AkunHub v1.5.26 — menu Sinkronisasi: Pengelola Sandi.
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
function syncGroupKeyOf(entry) {
  return entry.serviceId || syncHostOf(entry.url) || String(entry.site || 'situs').toLowerCase();
}
function syncGroupLabel(entries) {
  const e = entries[0];
  const host = syncHostOf(e.url);
  const svc = syncServiceOf(e);
  return {
    title: host || e.site || (svc ? svc.name : 'Situs'),
    sub: svc && svc.name.toLowerCase() !== String(host || '').toLowerCase() ? svc.name : (e.site || ''),
    serviceId: e.serviceId || '',
  };
}
function syncGroups(entries) {
  const map = new Map();
  for (const e of entries) {
    const k = syncGroupKeyOf(e);
    if (!map.has(k)) map.set(k, []);
    map.get(k).push(e);
  }
  return Array.from(map.entries())
    .map(([key, list]) => ({ key, list, ...syncGroupLabel(list) }))
    .sort((a, b) => b.list.length - a.list.length || a.title.localeCompare(b.title));
}
function syncLogoHTML(serviceId, title) {
  const svc = SERVICES.find((s) => s.id === serviceId);
  if (svc) return window.logoForService(svc);
  return window.letterTile(title || '?');
}
function syncFilteredEntries() {
  const st = syncUi.status;
  if (!st) return [];
  const q = syncUi.search.trim().toLowerCase();
  return (st.entries || []).filter((e) => {
    if (syncUi.filterService && e.serviceId !== syncUi.filterService) return false;
    if (!q) return true;
    const svc = syncServiceOf(e);
    return [e.site, e.url, e.username, e.gmail, svc && svc.name]
      .some((v) => String(v || '').toLowerCase().includes(q));
  });
}
function syncStatusText(st) {
  if (!st.vaultExists) return 'Belum aktif — buat kata sandi utama dulu';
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
    + '(atau impor dari Chrome), login itu tersimpan <b>terenkripsi</b> dengan kata sandi utama, '
    + 'bisa <b>diisi otomatis</b> di tab akunnya, dan <b>tersinkron otomatis</b> ke folder pilihanmu. '
    + 'Di PC lain kamu login sekali lagi per akun — dibantu isi otomatis dari brankas ini.'
    + '</div>';
}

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
  let h = '<div class="sync-wrap">';
  h += '<div class="sync-head"><div class="sync-head-text">'
    + '<h2 class="prov-title">Pengelola Sandi</h2>'
    + '<p class="prov-sub">Sinkronisasi login semua layanan AkunHub — Shopee, X, Instagram, Facebook, Threads, TikTok, YouTube, Gmail, Outlook, Proton, semua AI/AI agent/n8n, dan layanan tambahanmu.</p>'
    + '</div><div class="sync-head-actions">'
    + '<button type="button" class="sync-btn" data-sync-act="goto-settings" title="Setelan sinkronisasi, impor Chrome, ekspor terenkripsi, kunci brankas">⚙ Setelan</button>'
    + '</div></div>';
  h += '<div class="sync-status-row">'
    + '<span class="sync-status-chip' + (st.enabled && !st.lastError ? ' on' : '') + '">' + esc(syncStatusText(st)) + '</span>'
    + (st.unlocked
      ? '<span class="sync-total">Total <b>' + total + ' sandi</b> tersimpan</span>'
      : '<span class="sync-total">Brankas ' + (st.vaultExists ? 'terkunci' : 'belum dibuat') + '</span>')
    + '</div>';
  h += syncMsgHTML();

  if (!st.vaultExists) {
    h += '<div class="sync-card"><h3>Buat kata sandi utama</h3>'
      + '<p>Satu kata sandi utama membuka brankas login terenkripsi ini. Kalau lupa, brankas tidak bisa dibuka — tidak ada jalan pintas.</p>'
      + '<label class="sync-field"><span>Kata sandi utama (minimal 8 karakter)</span>'
      + '<input type="password" id="syncMasterNew" autocomplete="new-password" /></label>'
      + '<label class="sync-field"><span>Ulangi kata sandi utama</span>'
      + '<input type="password" id="syncMasterNew2" autocomplete="new-password" /></label>'
      + '<button type="button" class="sync-btn sync-btn-primary" data-sync-act="create-vault">Aktifkan Sinkronisasi</button>'
      + '</div>' + syncHonestHTML() + '</div>';
    el.innerHTML = h;
    return;
  }
  if (!st.unlocked) {
    h += '<div class="sync-card"><h3>Brankas terkunci</h3>'
      + '<p>Masukkan kata sandi utama untuk melihat dan memakai login tersimpan. Brankas terkunci lagi saat aplikasi ditutup.</p>'
      + '<label class="sync-field"><span>Kata sandi utama</span>'
      + '<input type="password" id="syncMasterOpen" autocomplete="current-password" /></label>'
      + '<button type="button" class="sync-btn sync-btn-primary" data-sync-act="unlock">Buka Brankas</button>'
      + '</div>' + syncHonestHTML() + '</div>';
    el.innerHTML = h;
    return;
  }

  if (syncUi.view === 'settings') h += syncSettingsHTML(st);
  else if (syncUi.view === 'form') h += syncFormHTML(st);
  else if (syncUi.view === 'detail') h += syncDetailHTML(st);
  else if (syncUi.view === 'site') h += syncSiteHTML(st);
  else h += syncGroupsHTML(st);
  h += '</div>';
  el.innerHTML = h;
  bindCustomLogoFallbacks();
}

function syncToolbarHTML(st) {
  const serviceIds = Array.from(new Set((st.entries || []).map((e) => e.serviceId).filter(Boolean)));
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
  const entries = syncFilteredEntries();
  const groups = syncGroups(entries);
  let h = syncToolbarHTML(st);
  if (groups.length === 0) {
    h += '<div class="sync-card"><p>Belum ada sandi tersimpan'
      + (syncUi.search || syncUi.filterService ? ' yang cocok dengan pencarian/saringan ini' : '')
      + '. Tekan <b>Tambah</b> untuk menyimpan login pertama, atau <b>Impor dari Chrome</b> '
      + 'untuk memasukkan sandi dari Chrome Password Manager.</p></div>';
  } else {
    h += '<div class="sync-group-list">';
    for (const g of groups) {
      h += '<button type="button" class="sync-group-row" data-sync-act="open-site" data-group="' + esc(g.key) + '">'
        + '<span class="sync-logo">' + syncLogoHTML(g.serviceId, g.title) + '</span>'
        + '<span class="sync-group-text"><span class="sync-group-title">' + esc(g.title) + '</span>'
        + (g.sub ? '<span class="sync-group-sub">' + esc(g.sub) + '</span>' : '')
        + '</span>'
        + '<span class="sync-group-count">' + g.list.length + ' akun</span>'
        + '<span class="sync-chev" aria-hidden="true">›</span>'
        + '</button>';
    }
    h += '</div>';
  }
  /* Semua akun AkunHub otomatis masuk daftar sinkronisasi. */
  const q = syncUi.search.trim().toLowerCase();
  const rows = (st.accounts || []).filter((a) => {
    if (syncUi.filterService && a.serviceId !== syncUi.filterService) return false;
    if (!q) return true;
    return [a.name, a.email, a.serviceName].some((v) => String(v || '').toLowerCase().includes(q));
  });
  h += '<h3 class="sync-section-title">Semua akun AkunHub (' + rows.length + ' akun)</h3>';
  if (rows.length === 0) {
    h += '<div class="sync-card"><p>Tidak ada akun yang cocok.</p></div>';
  } else {
    h += '<div class="sync-account-list">';
    for (const a of rows) {
      h += '<div class="sync-account-row">'
        + '<span class="sync-logo">' + syncLogoHTML(a.serviceId, a.serviceName) + '</span>'
        + '<span class="sync-group-text"><span class="sync-group-title">' + esc(a.name) + '</span>'
        + '<span class="sync-group-sub">' + esc(a.serviceName) + (a.email ? ' • ' + esc(a.email) : '') + '</span></span>'
        + '<span class="sync-saved-chip' + (a.saved ? ' on' : '') + '">' + (a.saved ? 'Login tersimpan' : 'Belum disimpan') + '</span>'
        + '<button type="button" class="sync-btn sync-btn-small" data-sync-act="add-for-account" data-account="' + esc(a.accountId) + '">'
        + (a.saved ? 'Tambah login' : 'Simpan login') + '</button>'
        + '</div>';
    }
    h += '</div>';
  }
  h += syncHonestHTML();
  return h;
}

function syncSiteHTML(st) {
  const entries = syncFilteredEntries().filter((e) => syncGroupKeyOf(e) === syncUi.groupKey);
  const all = (st.entries || []).filter((e) => syncGroupKeyOf(e) === syncUi.groupKey);
  const label = all.length ? syncGroupLabel(all) : { title: syncUi.groupKey, sub: '', serviceId: '' };
  let h = '<button type="button" class="sync-btn sync-btn-small" data-sync-act="back-groups">‹ Kembali</button>'
    + '<div class="sync-site-head"><span class="sync-logo sync-logo-big">' + syncLogoHTML(label.serviceId, label.title) + '</span>'
    + '<div><h3 class="sync-site-title">' + esc(label.title) + '</h3>'
    + '<p class="prov-sub">' + all.length + ' akun' + (label.sub ? ' • ' + esc(label.sub) : '') + '</p></div></div>'
    + syncToolbarHTML(st);
  if (entries.length === 0) {
    h += '<div class="sync-card"><p>Tidak ada akun yang cocok dengan pencarian/saringan ini.</p></div>';
    return h;
  }
  h += '<div class="sync-group-list">';
  for (const e of entries) {
    h += '<button type="button" class="sync-group-row" data-sync-act="open-detail" data-entry="' + esc(e.id) + '">'
      + '<span class="sync-logo">' + syncLogoHTML(e.serviceId, label.title) + '</span>'
      + '<span class="sync-group-text"><span class="sync-group-title">' + esc(e.username || e.gmail || '(tanpa username)') + '</span>'
      + '<span class="sync-group-sub">' + esc(e.gmail || 'Gmail belum diisi') + ' • ••••••••</span></span>'
      + '<span class="sync-chev" aria-hidden="true">›</span>'
      + '</button>';
  }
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
    + '<div class="sync-site-head"><span class="sync-logo sync-logo-big">' + syncLogoHTML(e.serviceId, e.site) + '</span>'
    + '<div><h3 class="sync-site-title">' + esc(syncHostOf(e.url) || e.site || 'Situs') + '</h3>'
    + '<p class="prov-sub">' + esc(svc ? svc.name : (e.site || '')) + '</p></div></div>'
    + row('Situs', e.url || e.site)
    + row('Layanan', svc ? svc.name : e.site)
    + row('Username', e.username)
    + row('Gmail', e.gmail)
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
    + 'masukkan kata sandi utama, lalu Pulihkan.</p>'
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
    + '<li>Sesudah impor, <b>hapus file CSV itu</b> — isinya password plaintext.</li>'
    + '</ol>'
    + '<div class="sync-actions"><button type="button" class="sync-btn sync-btn-primary" data-sync-act="import-chrome">Impor dari Chrome (pilih CSV)</button></div>'
    + '<p class="sync-note">File CSV tidak pernah diunggah ke mana pun dan password tidak ditampilkan.</p>'
    + '</div>'
    + '<div class="sync-card"><h3>Pulihkan &amp; ekspor</h3>'
    + '<label class="sync-field"><span>Kata sandi utama (untuk Pulihkan)</span>'
    + '<input type="password" id="syncRestoreMaster" autocomplete="current-password" /></label>'
    + '<div class="sync-actions">'
    + '<button type="button" class="sync-btn" data-sync-act="restore">Pulihkan</button>'
    + '<button type="button" class="sync-btn" data-sync-act="export-encrypted">Ekspor terenkripsi</button>'
    + '<button type="button" class="sync-btn" data-sync-act="lock">Kunci brankas</button>'
    + '</div>'
    + '<p class="sync-note">Pulihkan membuat cadangan data sekarang dulu, tidak menghapus tanpa konfirmasi. '
    + 'Konflik: versi terbaru menang dengan cap waktu. Kata sandi utama salah = gagal pulihkan, tidak ada jalan pintas.</p>'
    + '</div>'
    + syncHonestHTML();
}

function syncSetMsg(msg, kind) {
  syncUi.msg = msg || '';
  syncUi.msgKind = kind || 'info';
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
    } else if (act === 'lock') {
      await window.istana.syncLock();
      syncUi.revealed = {};
      syncSetMsg('Brankas terkunci.', 'ok');
      syncUi.view = 'groups';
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
        password: val('syncFPassword'), serviceId: val('syncFService'),
        site: val('syncFSite'), url: val('syncFUrl'), accountId: val('syncFAccount'),
      });
      syncSetMsg(r.ok ? 'Login tersimpan terenkripsi.' : r.error, r.ok ? 'ok' : 'error');
      if (r.ok) { syncUi.view = 'groups'; syncUi.formEntryId = ''; syncUi.formAccountId = ''; }
    } else if (act === 'delete') {
      const c = await window.istana.confirm('Hapus login tersimpan ini dari brankas?');
      if (c && c.confirmed) {
        const r = await window.istana.syncDeleteEntry({ id: btn.dataset.entry });
        syncSetMsg(r.ok ? 'Login tersimpan dihapus.' : r.error, r.ok ? 'ok' : 'error');
        if (r.ok) syncUi.view = 'groups';
      }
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
      const r = await window.istana.syncImportChrome();
      if (r.canceled) syncSetMsg('Impor dibatalkan.', 'info');
      else if (!r.ok) syncSetMsg(r.error, 'error');
      else {
        syncSetMsg('Impor selesai: ' + r.imported + ' login baru, ' + r.updated + ' diperbarui, '
          + r.matched + ' cocok ke akun AkunHub'
          + (r.skipped ? ', ' + r.skipped + ' baris dilewati' : '')
          + '. Sekarang HAPUS file CSV "' + r.fileName + '" — isinya password plaintext.', 'ok');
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
  await syncRefresh();
});

document.addEventListener('input', (e) => {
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

function syncEntryForAccount(st, acc) {
  if (!st || !acc) return null;
  return (st.entries || []).find((e) => e.accountId === acc.id)
    || (st.entries || []).find((e) => e.serviceId === acc.serviceId && String(acc.email || '').trim()
      && [e.gmail, e.username].some((v) => String(v || '').trim().toLowerCase() === String(acc.email).trim().toLowerCase()))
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
async function openSyncLoginPanel(acc, tab) {
  if (!acc) return;
  syncPanelCtx = { account: acc, tab: tab || null };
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
    + '<button type="button" class="sync-btn sync-btn-small" data-sync-panel="close" aria-label="Tutup">×</button></div>';
  if (!st.vaultExists || !st.unlocked) {
    h += '<p class="sync-note">' + (st.vaultExists
      ? 'Brankas terkunci — masukkan kata sandi utama untuk menyimpan/mengisi login akun ini.'
      : 'Buat kata sandi utama dulu — login akun ini akan tersimpan terenkripsi di brankas Sinkronisasi.') + '</p>'
      + '<label class="sync-field"><span>Kata sandi utama</span>'
      + '<input type="password" id="syncPanelMaster" autocomplete="current-password" /></label>'
      + '<div class="sync-actions"><button type="button" class="sync-btn sync-btn-primary" data-sync-panel="'
      + (st.vaultExists ? 'unlock' : 'create') + '">' + (st.vaultExists ? 'Buka Brankas' : 'Buat Brankas') + '</button></div>';
  } else {
    const hasPending = Array.isArray(st.pendingAccountIds) && st.pendingAccountIds.includes(acc.id);
    h += '<span class="sync-saved-chip' + (entry ? ' on' : '') + '">' + (entry ? 'Login tersimpan' : 'Belum disimpan') + '</span>'
      + (hasPending ? '<p class="sync-note">Login yang baru dipakai siap disimpan — passwordnya tidak ditampilkan.</p>'
        + '<div class="sync-actions"><button type="button" class="sync-btn sync-btn-primary" data-sync-panel="save-pending">Simpan login yang baru dipakai</button></div>' : '')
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
      if (!r.ok) { toast(r.error); return; }
      toast(act === 'create' ? 'Brankas dibuat dan terbuka.' : 'Brankas terbuka.');
      await openSyncLoginPanel(acc, tab);
      return;
    }
    if (act === 'save-pending') {
      const r = await window.istana.syncSavePending({ accountId: acc.id });
      if (!r.ok) { toast(r.error); return; }
      syncUi.status = r.status;
      toast('Login ' + acc.name + ' tersimpan terenkripsi.');
      await openSyncLoginPanel(acc, tab);
      syncEditStatus(acc);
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
      if (!r.ok) { toast(r.error); return; }
      syncUi.status = r.status;
      toast('Login ' + acc.name + ' tersimpan terenkripsi.');
      await openSyncLoginPanel(acc, tab);
      syncEditStatus(acc);
      return;
    }
    if (act === 'autofill') {
      if (!tab) { toast('Buka tab akun ini dulu, lalu tekan Isi login tersimpan.'); return; }
      const r = await window.istana.syncAutofill({ tabId: tab.tabId, accountId: acc.id, serviceId: acc.serviceId });
      if (r.ok) {
        toast('Login tersimpan terisi — tekan tombol login layanannya sendiri ya.');
        closeSyncLoginPanel();
      } else toast(r.error);
    }
  } catch (err) {
    toast(String(err && err.message || err));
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
if (window.istana.onSyncOffer) {
  window.istana.onSyncOffer((data) => {
    const bar = document.getElementById('syncOfferBar');
    if (!bar || !data) return;
    syncOfferCtx = data;
    const acc = accounts.find((a) => a.id === data.accountId);
    bar.innerHTML = '<span class="sync-offer-text">🔑 Simpan login ini?'
      + (acc ? ' <b>' + esc(acc.name) + '</b>' : '')
      + (data.username ? ' • ' + esc(data.username) : '') + '</span>'
      + '<button type="button" class="sync-btn sync-btn-primary sync-btn-small" data-sync-offer="save">Simpan</button>'
      + '<button type="button" class="sync-btn sync-btn-small" data-sync-offer="later">Nanti</button>'
      + '<button type="button" class="sync-btn sync-btn-small" data-sync-offer="never">Jangan tanya lagi untuk akun ini</button>';
    bar.hidden = false;
    if (typeof measureViewerTop === 'function') measureViewerTop();
  });
}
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
      if (acc) await openSyncLoginPanel(acc, t && t.accountId === accountId ? t : null);
      toast('Buka brankas dulu — login yang baru dipakai siap disimpan di panel kunci.');
      return;
    }
    if (r && r.ok) {
      toast(action === 'save' ? 'Login tersimpan terenkripsi.'
        : action === 'never' ? 'Siap, tidak ditanya lagi untuk akun ini.' : 'Siap, nanti saja.');
      if (r.status) syncUi.status = r.status;
    } else if (r && r.error) toast(r.error);
  } catch (err) {
    toast(String(err && err.message || err));
  }
  if (bar) { bar.hidden = true; bar.innerHTML = ''; }
  syncOfferCtx = null;
  if (typeof measureViewerTop === 'function') measureViewerTop();
});
