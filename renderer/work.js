'use strict';
/* promptLibrary/catatanList/tugasList/workGroupOpen dideklarasikan
 * di renderer.js (urutan muat script — init async bisa lanjut
 * sebelum file ini dieksekusi). */
/* AI & Kerja (v1.1.43): Prompt Library, Catatan, Tugas.
 *
 * Semua data adalah data LOKAL user sendiri, tersimpan di store
 * aplikasi (accounts.json terenkripsi safeStorage bila tersedia).
 * Tidak ada data contoh yang menyamar jadi data user — keadaan
 * kosong ditampilkan jujur dengan tombol tambah. "Pakai" prompt
 * memakai mekanisme yang sudah ada: Group Room (isi kolom tugas),
 * Render Video (prefill prompt render), atau kirim langsung ke
 * akun pilihan lewat jalur kirim Group Room (isi kolom chat +
 * klik kirim di viewer akun itu, partisi login terpisah tetap). */

let promptQuery = '';
let promptTagFilter = '';
let promptEditingId = '';
let promptAccountId = '';
let promptSending = false;
let catatanQuery = '';
let catatanEditingId = '';
let tugasQuery = '';
let tugasFilter = 'semua'; /* semua | belum | selesai */
let tugasEditingId = '';

function workUid(prefix) {
  return prefix + '-' + Date.now() + '-' + Math.random().toString(36).slice(2, 7);
}
function workHead(title, sub) {
  return '<div class="prov-head"><div class="prov-head-text"><h2 class="prov-title">' + esc(title) + '</h2>'
    + '<p class="prov-sub">' + esc(sub) + '</p></div></div>';
}
async function workConfirm(msg) {
  try {
    const c = await window.istana.confirm(msg);
    return !!(c && c.confirmed);
  } catch (e) { return false; }
}

/* ---------------- Prompt Library ---------------- */
function promptTags() {
  const set = new Set();
  promptLibrary.forEach((p) => { if (p.tag) set.add(p.tag); });
  return [...set].sort((a, b) => a.localeCompare(b, 'id'));
}
function promptFiltered() {
  const q = promptQuery.trim().toLowerCase();
  return promptLibrary.filter((p) => {
    if (promptTagFilter && p.tag !== promptTagFilter) return false;
    if (!q) return true;
    return (p.title + ' ' + p.tag + ' ' + p.body).toLowerCase().includes(q);
  });
}
function promptListHTML() {
  const list = promptFiltered();
  if (!promptLibrary.length) {
    return '<div class="prov-empty">Belum ada prompt tersimpan. Tulis prompt favoritmu di formulir di atas, lalu tekan <b>Simpan Prompt</b> — setelah itu prompt bisa disalin atau langsung dipakai ke Group Room, Render Video, atau akun pilihanmu.</div>';
  }
  if (!list.length) return '<div class="prov-empty">Tidak ada prompt yang cocok dengan pencarian/filter ini.</div>';
  return list.map((p) =>
    '<article class="work-item" data-prompt-id="' + esc(p.id) + '">'
    + '<div class="work-item-head"><b>' + esc(p.title) + '</b>'
    + '<button type="button" class="fav-star' + (p.fav ? ' on' : '') + '" data-work-act="prompt-fav" data-id="' + esc(p.id) + '" title="' + (p.fav ? 'Lepas dari Favorit' : 'Tandai favorit') + '" aria-label="Favorit prompt">' + starSVG(p.fav) + '</button>'
    + (p.tag ? '<span class="work-chip">' + esc(p.tag) + '</span>' : '')
    + '<span class="work-meta">diubah ' + esc(fmtLast(p.updatedAt)) + '</span></div>'
    + '<div class="work-body">' + esc(p.body) + '</div>'
    + '<div class="media-row-actions">'
    + '<button type="button" class="prov-btn" data-work-act="prompt-copy" data-id="' + esc(p.id) + '">Salin</button>'
    + '<button type="button" class="prov-btn primary" data-work-act="prompt-group" data-id="' + esc(p.id) + '">Pakai di Group Room</button>'
    + '<button type="button" class="prov-btn" data-work-act="prompt-render" data-id="' + esc(p.id) + '">Pakai di Render Video</button>'
    + '<button type="button" class="prov-btn" data-work-act="prompt-send" data-id="' + esc(p.id) + '"' + (promptSending ? ' disabled' : '') + '>Kirim ke Akun Pilihan</button>'
    + '<button type="button" class="prov-btn" data-work-act="prompt-edit" data-id="' + esc(p.id) + '">Edit</button>'
    + '<button type="button" class="prov-btn danger" data-work-act="prompt-delete" data-id="' + esc(p.id) + '">Hapus</button>'
    + '</div></article>').join('');
}
function renderPromptsPage() {
  const el = $('#page-prompts');
  if (!el) return;
  const editing = promptLibrary.find((p) => p.id === promptEditingId) || null;
  if (!accounts.some((a) => a.id === promptAccountId)) promptAccountId = accounts.length ? accounts[0].id : '';
  const selAcc = accounts.find((a) => a.id === promptAccountId) || null;
  const selSvc = selAcc ? svcById(selAcc.serviceId) : null;
  const accountOpts = accounts.map((a) => {
    const svc = svcById(a.serviceId);
    return '<option value="' + esc(a.id) + '"' + (a.id === promptAccountId ? ' selected' : '') + '>'
      + esc(a.name) + (svc ? ' (' + esc(svc.name) + ')' : '') + '</option>';
  }).join('');
  el.innerHTML = workHead('Prompt Library', 'Prompt favoritmu tersimpan lokal di aplikasi ini — salin, atau pakai langsung ke Group Room, Render Video, atau akun pilihan.')
    + '<div class="media-form">'
    + '<div class="media-form-row"><label>Judul prompt<input type="text" id="promptTitle" placeholder="cth. Diorama pasar pagi sinematik" value="' + esc(editing ? editing.title : '') + '" /></label>'
    + '<label>Kategori / tag<input type="text" id="promptTag" placeholder="cth. video, riset, coding" value="' + esc(editing ? editing.tag : '') + '" /></label></div>'
    + '<label>Isi prompt<textarea id="promptBody" rows="4" placeholder="Tulis prompt lengkapnya di sini…">' + esc(editing ? editing.body : '') + '</textarea></label>'
    + '<div class="media-row-actions"><button type="button" class="prov-add-btn" data-work-act="prompt-save">' + (editing ? 'Simpan Perubahan' : 'Simpan Prompt') + '</button>'
    + (editing ? '<button type="button" class="prov-btn" data-work-act="prompt-cancel">Batal Edit</button>' : '')
    + '</div></div>'
    + '<div class="media-form-row"><label>Cari prompt<input type="text" id="promptSearch" placeholder="Cari judul, tag, atau isi…" value="' + esc(promptQuery) + '" /></label>'
    + '<label>Filter kategori<select id="promptTagFilter"><option value="">Semua kategori</option>'
    + promptTags().map((t) => '<option value="' + esc(t) + '"' + (t === promptTagFilter ? ' selected' : '') + '>' + esc(t) + '</option>').join('')
    + '</select></label>'
    + '<label>Akun tujuan “Kirim ke Akun Pilihan”<span class="work-account-row">'
    + (selSvc ? '<span class="logo-tile sm">' + window.logoForService(selSvc) + '</span>' : '')
    + '<select id="promptAccount">' + (accountOpts || '<option value="">Belum ada akun</option>') + '</select></span></label></div>'
    + '<div id="promptList">' + promptListHTML() + '</div>';
  bindCustomLogoFallbacks();
}
async function promptSave() {
  const title = ($('#promptTitle') || {}).value.trim();
  const tag = ($('#promptTag') || {}).value.trim();
  const body = ($('#promptBody') || {}).value.trim();
  if (!title || !body) { toast('Isi judul dan isi prompt dulu.'); return; }
  const now = new Date().toISOString();
  if (promptEditingId) {
    const p = promptLibrary.find((x) => x.id === promptEditingId);
    if (p) { p.title = title; p.tag = tag; p.body = body; p.updatedAt = now; }
    promptEditingId = '';
    toast('Prompt diperbarui.');
  } else {
    promptLibrary = [{ id: workUid('prompt'), title, tag, body, fav: false, createdAt: now, updatedAt: now }, ...promptLibrary];
    toast('Prompt tersimpan di Prompt Library.');
  }
  await persist();
  logEvent('Prompt Library: prompt disimpan (' + title + ')');
  renderPromptsPage();
}
async function promptCopy(p) {
  try {
    await navigator.clipboard.writeText(p.body);
    toast('Prompt "' + p.title + '" tersalin.');
    return;
  } catch (e) { /* jatuh ke cara lama di bawah */ }
  const ta = document.createElement('textarea');
  ta.value = p.body;
  ta.style.position = 'fixed';
  ta.style.opacity = '0';
  document.body.appendChild(ta);
  ta.select();
  let ok = false;
  try { ok = document.execCommand('copy'); } catch (e) { ok = false; }
  ta.remove();
  toast(ok ? 'Prompt "' + p.title + '" tersalin.' : 'Gagal menyalin — salin manual dari isi prompt di atas.');
}
async function promptSendToAccount(p) {
  const acc = accounts.find((a) => a.id === promptAccountId);
  if (!acc) { toast('Belum ada akun tujuan — tambahkan akun dulu di Dashboard.'); return; }
  const svc = svcById(acc.serviceId);
  if (!svc) { toast('Layanan akun tujuan tidak ditemukan.'); return; }
  if (promptSending) return;
  promptSending = true;
  renderPromptsPage();
  toast('Mengirim prompt ke ' + acc.name + '…');
  const r = await window.istana.groupSendToAccount({
    serviceId: svc.id, accountId: acc.id, name: acc.name, serviceName: svc.name,
    url: accountUrl(acc), proxy: effectiveProxyOf(acc), text: p.body,
  }).catch((e) => ({ ok: false, error: e.message }));
  promptSending = false;
  if (r && r.ok && r.sent) toast('Prompt terkirim ke ' + acc.name + ' — balasan bisa dilihat di tab akun itu / Group Room.');
  else if (r && r.ok) toast('Prompt terisi di tab ' + acc.name + ' — tekan kirim sendiri di sana. ' + (r.note || ''));
  else toast('Gagal mengirim ke ' + acc.name + ': ' + ((r && r.error) || 'kesalahan tidak diketahui'));
  logEvent('Prompt Library: kirim ke akun ' + acc.name + ' — ' + (r && r.ok ? (r.sent ? 'terkirim' : 'manual') : 'gagal'));
  if (homePage === 'prompts') renderPromptsPage();
}

/* ---------------- Catatan ---------------- */
function catatanListHTML() {
  const q = catatanQuery.trim().toLowerCase();
  const list = [...catatanList]
    .sort((a, b) => String(b.updatedAt).localeCompare(String(a.updatedAt)))
    .filter((n) => !q || (n.title + ' ' + n.body).toLowerCase().includes(q));
  if (!catatanList.length) {
    return '<div class="prov-empty">Belum ada catatan. Tulis catatanmu di formulir di atas, lalu tekan <b>Simpan Catatan</b> — catatan tersimpan lokal di aplikasi ini.</div>';
  }
  if (!list.length) return '<div class="prov-empty">Tidak ada catatan yang cocok dengan pencarian ini.</div>';
  return list.map((n) =>
    '<article class="work-item" data-catatan-id="' + esc(n.id) + '">'
    + '<div class="work-item-head"><b>' + esc(n.title) + '</b>'
    + '<button type="button" class="fav-star' + (n.fav ? ' on' : '') + '" data-work-act="catatan-fav" data-id="' + esc(n.id) + '" title="' + (n.fav ? 'Lepas dari Favorit' : 'Tandai favorit') + '" aria-label="Favorit catatan">' + starSVG(n.fav) + '</button>'
    + '<span class="work-meta">diubah ' + esc(fmtLast(n.updatedAt)) + '</span></div>'
    + '<div class="work-body">' + esc(n.body) + '</div>'
    + '<div class="media-row-actions">'
    + '<button type="button" class="prov-btn" data-work-act="catatan-edit" data-id="' + esc(n.id) + '">Edit</button>'
    + '<button type="button" class="prov-btn danger" data-work-act="catatan-delete" data-id="' + esc(n.id) + '">Hapus</button>'
    + '</div></article>').join('');
}
function renderCatatanPage() {
  const el = $('#page-catatan');
  if (!el) return;
  const editing = catatanList.find((n) => n.id === catatanEditingId) || null;
  el.innerHTML = workHead('Catatan', 'Catatan lokalmu sendiri, tersimpan di aplikasi ini — bukan dikirim ke mana pun.')
    + '<div class="media-form">'
    + '<label>Judul catatan<input type="text" id="catatanTitle" placeholder="cth. Ide konten minggu ini" value="' + esc(editing ? editing.title : '') + '" /></label>'
    + '<label>Isi catatan<textarea id="catatanBody" rows="5" placeholder="Tulis catatanmu di sini…">' + esc(editing ? editing.body : '') + '</textarea></label>'
    + '<div class="media-row-actions"><button type="button" class="prov-add-btn" data-work-act="catatan-save">' + (editing ? 'Simpan Perubahan' : 'Simpan Catatan') + '</button>'
    + (editing ? '<button type="button" class="prov-btn" data-work-act="catatan-cancel">Batal Edit</button>' : '')
    + '</div></div>'
    + '<div class="media-form-row"><label>Cari catatan<input type="text" id="catatanSearch" placeholder="Cari judul atau isi…" value="' + esc(catatanQuery) + '" /></label></div>'
    + '<div id="catatanList">' + catatanListHTML() + '</div>';
}
async function catatanSave() {
  const title = ($('#catatanTitle') || {}).value.trim();
  const body = ($('#catatanBody') || {}).value.trim();
  if (!title && !body) { toast('Isi judul atau isi catatan dulu.'); return; }
  const now = new Date().toISOString();
  if (catatanEditingId) {
    const n = catatanList.find((x) => x.id === catatanEditingId);
    if (n) { n.title = title || '(tanpa judul)'; n.body = body; n.updatedAt = now; }
    catatanEditingId = '';
    toast('Catatan diperbarui.');
  } else {
    catatanList = [{ id: workUid('catatan'), title: title || '(tanpa judul)', body, fav: false, createdAt: now, updatedAt: now }, ...catatanList];
    toast('Catatan tersimpan.');
  }
  await persist();
  renderCatatanPage();
}

/* ---------------- Tugas ---------------- */
const TUGAS_PRIORITAS = { tinggi: 'Tinggi', sedang: 'Sedang', rendah: 'Rendah' };
function tugasListHTML() {
  const q = tugasQuery.trim().toLowerCase();
  const today = new Date().toISOString().slice(0, 10);
  const order = { tinggi: 0, sedang: 1, rendah: 2 };
  const list = [...tugasList]
    .filter((t) => tugasFilter === 'semua' || (tugasFilter === 'selesai' ? t.done : !t.done))
    .filter((t) => !q || t.title.toLowerCase().includes(q))
    .sort((a, b) => (a.done === b.done
      ? ((order[a.priority] ?? 1) - (order[b.priority] ?? 1)) || String(a.due || '9999').localeCompare(String(b.due || '9999'))
      : (a.done ? 1 : -1)));
  if (!tugasList.length) {
    return '<div class="prov-empty">Belum ada tugas. Tulis tugasmu di formulir di atas, lalu tekan <b>Tambah Tugas</b> — daftar tugas tersimpan lokal di aplikasi ini.</div>';
  }
  if (!list.length) return '<div class="prov-empty">Tidak ada tugas pada filter/pencarian ini.</div>';
  return list.map((t) => {
    const overdue = !t.done && t.due && t.due < today;
    return '<article class="work-item work-tugas' + (t.done ? ' done' : '') + '" data-tugas-id="' + esc(t.id) + '">'
      + '<label class="work-check"><input type="checkbox" data-work-check="' + esc(t.id) + '"' + (t.done ? ' checked' : '') + ' />'
      + '<span class="work-tugas-title">' + esc(t.title) + '</span></label>'
      + '<span class="work-chip prio-' + esc(t.priority) + '">' + esc(TUGAS_PRIORITAS[t.priority] || 'Sedang') + '</span>'
      + (t.due ? '<span class="work-meta' + (overdue ? ' overdue' : '') + '">tenggat ' + esc(t.due) + (overdue ? ' — lewat' : '') + '</span>' : '')
      + '<span class="work-meta">' + (t.done ? 'selesai' : 'belum selesai') + '</span>'
      + '<button type="button" class="fav-star' + (t.fav ? ' on' : '') + '" data-work-act="tugas-fav" data-id="' + esc(t.id) + '" title="' + (t.fav ? 'Lepas dari Favorit' : 'Tandai favorit') + '" aria-label="Favorit tugas">' + starSVG(t.fav) + '</button>'
      + '<span class="media-row-actions work-inline-actions">'
      + '<button type="button" class="prov-btn" data-work-act="tugas-edit" data-id="' + esc(t.id) + '">Edit</button>'
      + '<button type="button" class="prov-btn danger" data-work-act="tugas-delete" data-id="' + esc(t.id) + '">Hapus</button>'
      + '</span></article>';
  }).join('');
}
function renderTugasPage() {
  const el = $('#page-tugas');
  if (!el) return;
  const editing = tugasList.find((t) => t.id === tugasEditingId) || null;
  const belum = tugasList.filter((t) => !t.done).length;
  el.innerHTML = workHead('Tugas', 'Daftar tugas lokalmu — ' + belum + ' belum selesai dari ' + tugasList.length + ' tugas.')
    + '<div class="media-form">'
    + '<div class="media-form-row"><label>Judul tugas<input type="text" id="tugasTitle" placeholder="cth. Render video pasar pagi scene 2" value="' + esc(editing ? editing.title : '') + '" /></label>'
    + '<label>Prioritas<select id="tugasPriority">'
    + Object.keys(TUGAS_PRIORITAS).map((k) => '<option value="' + k + '"' + ((editing ? editing.priority : 'sedang') === k ? ' selected' : '') + '>' + TUGAS_PRIORITAS[k] + '</option>').join('')
    + '</select></label>'
    + '<label>Tenggat (opsional)<input type="date" id="tugasDue" value="' + esc(editing ? editing.due : '') + '" /></label></div>'
    + '<div class="media-row-actions"><button type="button" class="prov-add-btn" data-work-act="tugas-save">' + (editing ? 'Simpan Perubahan' : 'Tambah Tugas') + '</button>'
    + (editing ? '<button type="button" class="prov-btn" data-work-act="tugas-cancel">Batal Edit</button>' : '')
    + '</div></div>'
    + '<div class="media-form-row"><label>Cari tugas<input type="text" id="tugasSearch" placeholder="Cari judul tugas…" value="' + esc(tugasQuery) + '" /></label>'
    + '<label>Filter status<select id="tugasFilter">'
    + [['semua', 'Semua'], ['belum', 'Belum selesai'], ['selesai', 'Selesai']].map(([v, l]) =>
      '<option value="' + v + '"' + (tugasFilter === v ? ' selected' : '') + '>' + l + '</option>').join('')
    + '</select></label></div>'
    + '<div id="tugasList">' + tugasListHTML() + '</div>';
}
async function tugasSave() {
  const title = ($('#tugasTitle') || {}).value.trim();
  const priority = ($('#tugasPriority') || {}).value || 'sedang';
  const due = ($('#tugasDue') || {}).value || '';
  if (!title) { toast('Isi judul tugas dulu.'); return; }
  const now = new Date().toISOString();
  if (tugasEditingId) {
    const t = tugasList.find((x) => x.id === tugasEditingId);
    if (t) { t.title = title; t.priority = priority; t.due = due; t.updatedAt = now; }
    tugasEditingId = '';
    toast('Tugas diperbarui.');
  } else {
    tugasList = [{ id: workUid('tugas'), title, priority, due, done: false, fav: false, createdAt: now, updatedAt: now }, ...tugasList];
    toast('Tugas ditambahkan.');
  }
  await persist();
  if (typeof checkTugasNotifications === 'function') checkTugasNotifications();
  renderTugasPage();
}

/* ---------------- Kejadian ---------------- */
document.addEventListener('click', async (e) => {
  const b = e.target.closest('[data-work-act]');
  if (!b) return;
  const act = b.dataset.workAct;
  const id = b.dataset.id || '';
  if (act === 'prompt-save') { await promptSave(); return; }
  if (act === 'prompt-cancel') { promptEditingId = ''; renderPromptsPage(); return; }
  if (act === 'catatan-save') { await catatanSave(); return; }
  if (act === 'catatan-cancel') { catatanEditingId = ''; renderCatatanPage(); return; }
  if (act === 'tugas-save') { await tugasSave(); return; }
  if (act === 'tugas-cancel') { tugasEditingId = ''; renderTugasPage(); return; }
  if (act === 'prompt-fav' || act === 'catatan-fav' || act === 'tugas-fav') {
    const list = act === 'prompt-fav' ? promptLibrary : act === 'catatan-fav' ? catatanList : tugasList;
    const x = list.find((i) => i.id === id);
    if (x) {
      x.fav = !x.fav;
      await persist();
      if (act === 'prompt-fav') { const box = $('#promptList'); if (box) box.innerHTML = promptListHTML(); }
      else if (act === 'catatan-fav') { const box = $('#catatanList'); if (box) box.innerHTML = catatanListHTML(); }
      else { const box = $('#tugasList'); if (box) box.innerHTML = tugasListHTML(); }
      toast(x.fav ? 'Ditandai favorit — lihat di menu Favorit.' : 'Dilepas dari Favorit.');
    }
    return;
  }
  const p = promptLibrary.find((x) => x.id === id);
  if (act === 'prompt-copy' && p) { await promptCopy(p); return; }
  if (act === 'prompt-group' && p) {
    showHomePage('group');
    const input = $('#groupInput');
    if (input) { input.value = p.body; input.focus(); }
    toast('Prompt "' + p.title + '" dimuat ke Group Room — periksa peserta lalu kirim.');
    return;
  }
  if (act === 'prompt-render' && p) {
    mediaPrefill = { prompt: p.body };
    showHomePage('render');
    toast('Prompt "' + p.title + '" dimuat ke Render Video.');
    return;
  }
  if (act === 'prompt-send' && p) { await promptSendToAccount(p); return; }
  if (act === 'prompt-edit' && p) { promptEditingId = p.id; renderPromptsPage(); const t = $('#promptTitle'); if (t) t.focus(); return; }
  if (act === 'prompt-delete' && p) {
    if (!(await workConfirm('Hapus prompt "' + p.title + '" dari Prompt Library?'))) return;
    promptLibrary = promptLibrary.filter((x) => x.id !== id);
    if (promptEditingId === id) promptEditingId = '';
    await persist(); renderPromptsPage(); toast('Prompt dihapus.');
    return;
  }
  const n = catatanList.find((x) => x.id === id);
  if (act === 'catatan-edit' && n) { catatanEditingId = n.id; renderCatatanPage(); const t = $('#catatanTitle'); if (t) t.focus(); return; }
  if (act === 'catatan-delete' && n) {
    if (!(await workConfirm('Hapus catatan "' + n.title + '"?'))) return;
    catatanList = catatanList.filter((x) => x.id !== id);
    if (catatanEditingId === id) catatanEditingId = '';
    await persist(); renderCatatanPage(); toast('Catatan dihapus.');
    return;
  }
  const t = tugasList.find((x) => x.id === id);
  if (act === 'tugas-edit' && t) { tugasEditingId = t.id; renderTugasPage(); const ti = $('#tugasTitle'); if (ti) ti.focus(); return; }
  if (act === 'tugas-delete' && t) {
    if (!(await workConfirm('Hapus tugas "' + t.title + '"?'))) return;
    tugasList = tugasList.filter((x) => x.id !== id);
    if (tugasEditingId === id) tugasEditingId = '';
    await persist(); renderTugasPage(); toast('Tugas dihapus.');
  }
});
document.addEventListener('input', (e) => {
  if (e.target.id === 'promptSearch') {
    promptQuery = e.target.value;
    const box = $('#promptList'); if (box) box.innerHTML = promptListHTML();
  } else if (e.target.id === 'catatanSearch') {
    catatanQuery = e.target.value;
    const box = $('#catatanList'); if (box) box.innerHTML = catatanListHTML();
  } else if (e.target.id === 'tugasSearch') {
    tugasQuery = e.target.value;
    const box = $('#tugasList'); if (box) box.innerHTML = tugasListHTML();
  }
});
document.addEventListener('change', async (e) => {
  if (e.target.id === 'promptTagFilter') {
    promptTagFilter = e.target.value;
    const box = $('#promptList'); if (box) box.innerHTML = promptListHTML();
  } else if (e.target.id === 'promptAccount') {
    promptAccountId = e.target.value;
    /* Ganti logo layanan di samping pilihan akun saja — formulir
     * prompt yang sedang diketik tidak boleh hilang. */
    const acc = accounts.find((a) => a.id === promptAccountId);
    const svc = acc ? svcById(acc.serviceId) : null;
    const row = e.target.closest('.work-account-row');
    const tile = row ? row.querySelector('.logo-tile') : null;
    if (tile && svc) { tile.innerHTML = window.logoForService(svc); bindCustomLogoFallbacks(); }
  } else if (e.target.id === 'tugasFilter') {
    tugasFilter = e.target.value;
    const box = $('#tugasList'); if (box) box.innerHTML = tugasListHTML();
  } else if (e.target.dataset && e.target.dataset.workCheck) {
    const t = tugasList.find((x) => x.id === e.target.dataset.workCheck);
    if (!t) return;
    t.done = !!e.target.checked;
    t.doneAt = t.done ? new Date().toISOString() : '';
    t.updatedAt = new Date().toISOString();
    await persist();
    renderTugasPage();
    toast(t.done ? 'Tugas "' + t.title + '" selesai.' : 'Tugas "' + t.title + '" dibuka lagi.');
  }
});

/* ================================================================
 * AI & Kerja lanjutan (v1.1.44): Terjemahan, Riset Web, Riwayat
 * Percakapan, Ringkasan Harian.
 *
 * Terjemahan + Riset Web bekerja lewat mekanisme Group Room yang
 * sudah ada (groupSendParticipant: isi kolom chat akun asli +
 * klik kirim, balasan dipanen dari halaman asli, partisi login
 * terpisah). Orchestrator lokal membagi sudut kerja per kemampuan
 * dan failover ke peserta lain bila satu gagal/habis kuota.
 * TIDAK ada hasil karangan: yang tampil hanya balasan asli;
 * gagal ditandai jujur + fallback manual (Buka Akun).
 * researchReports/activityHistory dideklarasikan di renderer.js.
 * ================================================================ */

/* ---------- Pemilih peserta bersama (mode Group Room) ---------- */
function workPickerState() { return { mode: 'personal', personal: new Set() }; }
const transPicker = workPickerState();
const risetPicker = workPickerState();
function workPickerSelected(st) {
  const { ai, agents, support } = groupParticipants();
  if (st.mode === 'semua-ai') return ai;
  if (st.mode === 'semua-agent') return agents;
  if (st.mode === 'ai-agent') return [...ai, ...agents];
  if (st.mode === 'keseluruhan') return [...ai, ...agents, ...support];
  return [...ai, ...agents, ...support].filter((p) => st.personal.has(p.id));
}
function workPickerHTML(st, actPrefix) {
  const { ai, agents, support } = groupParticipants();
  const all = [...ai, ...agents, ...support];
  const modes = GROUP_MODES.map(([id, label, desc]) =>
    '<button type="button" class="media-mode' + (st.mode === id ? ' active' : '') + '" data-work-act="' + actPrefix + '-mode" data-mode="' + id + '" title="' + esc(desc) + '">' + esc(label) + '</button>').join('');
  let personal = '';
  if (st.mode === 'personal') {
    personal = '<div class="media-personal">' + all.map((p) =>
      '<label class="media-personal-item"><input type="checkbox" data-' + actPrefix + '-personal="' + esc(p.id) + '"' + (st.personal.has(p.id) ? ' checked' : '') + ' />'
      + '<span class="logo-tile sm">' + groupLogoHTML(p) + '</span>' + groupNameHTML(p) + '</label>').join('') + '</div>'
      + (all.length ? '' : '<div class="prov-empty">Belum ada akun AI di AkunHub — tambahkan akun dulu di Dashboard.</div>');
  }
  return '<div class="media-modes">' + modes + '</div>' + personal;
}
function workResultsHTML(results) {
  return results.map((r) =>
    '<div class="media-helper-result"><div class="media-helper-head"><span class="logo-tile sm">' + groupLogoHTML(r.participant) + '</span>'
    + groupNameHTML(r.participant)
    + (r.angle ? '<span class="work-chip">' + esc(r.angle) + '</span>' : '')
    + '<span class="media-status ' + (r.ok ? 'st-selesai' : 'st-gagal') + '">' + (r.ok ? 'Selesai' : 'Gagal') + '</span></div>'
    + '<div class="media-helper-text">' + esc(r.ok ? r.text : (r.error || 'Gagal.')) + '</div>'
    + (!r.ok && r.participant.account
      ? '<div class="media-row-actions"><button type="button" class="prov-btn" data-work-act="open-account" data-id="' + esc(r.participant.account.id) + '">Buka Akun (manual)</button></div>'
      : '')
    + '</div>').join('');
}
/* v1.1.57: semua peserta berangkat bersamaan seketika (dulu satu
 * per satu), failover satu gelombang sesudahnya. ctx = konteks run
 * per menu (Stop menu ini tidak bocor ke menu lain). */
async function workRunParticipants(participants, promptFor, say, ctx) {
  const run = ctx || groupNewRun('work');
  const results = await groupPool(participants, participants.length, run, async (p, i) => {
    const r = await groupSendParticipant(p, promptFor(p, i), run);
    return { name: p.name, ok: !!r.ok, text: r.ok ? r.text : '', error: r.ok ? '' : r.error, participant: p, angle: (promptFor.angleFor ? promptFor.angleFor(p, i) : ''), index: i };
  });
  const done = results.filter((r) => r && r.ok && r.participant.kind !== 'support');
  const failures = results.filter((r) => r && !r.ok && r.participant.kind !== 'support');
  if (!run.stopped && failures.length && done.length) {
    const assignments = failures.slice(0, done.length).map((f, i) => ({ failed: f, reserve: done[i].participant }));
    for (const a of assignments) say(a.failed.name + ' gagal (' + a.failed.error + ') — failover: tugasnya dialihkan ke ' + a.reserve.name + '.');
    const extra = await groupPool(assignments, assignments.length, run, async (a) => {
      const fr = await groupSendParticipant(a.reserve, promptFor(a.failed.participant, a.failed.index) + '\n\n(Failover: peserta ' + a.failed.name + ' gagal/tidak merespons, ambil alih tugasnya.)', run);
      return { name: a.reserve.name, ok: !!fr.ok, text: fr.ok ? fr.text : '', error: fr.ok ? '' : fr.error, participant: a.reserve, angle: a.failed.angle, index: a.failed.index };
    });
    results.push(...extra.filter(Boolean));
  } else if (!run.stopped && failures.length) {
    say(failures.length + ' peserta gagal — tidak ada peserta cadangan yang berhasil.');
  }
  return results.filter(Boolean);
}
async function workRecordActivity(kind, title, taskText, results, stopped) {
  const okCount = results.filter((r) => r.ok && r.participant.kind !== 'support').length;
  activityHistory = [{
    id: workUid('aktivitas'), kind, title: title.slice(0, 300), taskText: taskText.slice(0, 5000),
    status: stopped ? 'dihentikan' : (okCount ? 'selesai' : 'gagal'),
    time: new Date().toISOString(),
    results: results.map((r) => ({ name: r.name, ok: !!r.ok, text: r.ok ? r.text : '', error: r.ok ? '' : (r.error || '') })),
  }, ...activityHistory].slice(0, 300);
  await persist();
}
async function workCopyText(text, label) {
  try { await navigator.clipboard.writeText(text); toast(label + ' tersalin.'); return true; } catch (e) { /* cara lama */ }
  const ta = document.createElement('textarea');
  ta.value = text; ta.style.position = 'fixed'; ta.style.opacity = '0';
  document.body.appendChild(ta); ta.select();
  let ok = false;
  try { ok = document.execCommand('copy'); } catch (e) { ok = false; }
  ta.remove();
  toast(ok ? label + ' tersalin.' : 'Gagal menyalin — salin manual dari teks di atas.');
  return ok;
}
async function workSaveToCatatan(title, body) {
  const now = new Date().toISOString();
  catatanList = [{ id: workUid('catatan'), title, body, createdAt: now, updatedAt: now }, ...catatanList];
  await persist();
  toast('Tersimpan ke Catatan: "' + title + '".');
}
async function workSaveToPrompts(title, body, tag) {
  const now = new Date().toISOString();
  promptLibrary = [{ id: workUid('prompt'), title, tag: tag || '', body, createdAt: now, updatedAt: now }, ...promptLibrary];
  await persist();
  toast('Tersimpan ke Prompt Library: "' + title + '".');
}

/* ---------------- Terjemahan ---------------- */
const TRANS_LANGS = ['Indonesia', 'Inggris', 'Arab', 'Jepang', 'Korea', 'Mandarin (Simplified)', 'Spanyol', 'Prancis', 'Jerman', 'Portugis', 'Italia', 'Belanda', 'Rusia', 'Hindi', 'Turki', 'Vietnam', 'Thailand', 'Melayu', 'Jawa', 'Sunda'];
let transFrom = 'Otomatis (deteksi)';
let transTo = 'Inggris';
let transText = '';
let transRunning = false;
let transStop = false;
let transCtx = null;
let transResults = [];
let transLog = [];
function transKeepForm() {
  const t = $('#transText'); if (t) transText = t.value;
  const f = $('#transFrom'); if (f) transFrom = f.value;
  const to = $('#transTo'); if (to) transTo = to.value;
}
function renderTerjemahanPage() {
  const el = $('#page-terjemahan');
  if (!el) return;
  const langOpts = (sel, withAuto) => (withAuto ? '<option' + (sel === 'Otomatis (deteksi)' ? ' selected' : '') + '>Otomatis (deteksi)</option>' : '')
    + TRANS_LANGS.map((l) => '<option' + (l === sel ? ' selected' : '') + '>' + esc(l) + '</option>').join('');
  const first = transResults.find((r) => r.ok && r.text && r.participant.kind !== 'support');
  el.innerHTML = workHead('Terjemahan', 'Terjemahkan teks lewat akun AI / AI agent pilihanmu sendiri — hasil asli dari akun itu, bukan karangan aplikasi.')
    + '<p class="prov-note">Pilih penerjemah: satu akun AI (Personal, centang satu), <b>Semua AI</b>, agent, atau keseluruhan — orchestrator membagi dan <b>failover</b> ke penerjemah lain kalau satu gagal/habis kuota. Teks dikirim ke kolom chat akun asli dan balasannya dipanen; kalau gagal, ditandai jujur dan ada tombol <b>Buka Akun</b> untuk cara manual.</p>'
    + '<div class="media-form"><label>Teks sumber<textarea id="transText" rows="5" placeholder="Tulis atau tempel teks yang mau diterjemahkan…">' + esc(transText) + '</textarea></label>'
    + '<div class="media-form-row"><label>Bahasa asal<select id="transFrom">' + langOpts(transFrom, true) + '</select></label>'
    + '<button type="button" class="prov-btn" data-work-act="trans-swap" title="Tukar bahasa asal dan tujuan">⇄ Tukar</button>'
    + '<label>Bahasa tujuan<select id="transTo">' + langOpts(transTo, false) + '</select></label></div></div>'
    + '<h3 class="prov-section-title">Penerjemah</h3>' + workPickerHTML(transPicker, 'trans')
    + '<div class="media-row-actions"><button type="button" class="prov-add-btn" data-work-act="trans-run"' + (transRunning ? ' disabled' : '') + '>' + (transRunning ? 'Menerjemahkan…' : 'Terjemahkan') + '</button>'
    + (transRunning ? '<button type="button" class="prov-btn" data-work-act="trans-stop">Stop</button>' : '')
    + '<button type="button" class="prov-btn" data-work-act="trans-copy-source">Salin Teks Sumber</button></div>'
    + (transLog.length ? '<div class="media-helper-log">' + transLog.map((l) => '<div>' + esc(l) + '</div>').join('') + '</div>' : '')
    + (first
      ? '<div class="media-form"><label>Hasil terjemahan (' + esc(first.name) + ' — bisa diedit)<textarea id="transResult" rows="5">' + esc(first.text) + '</textarea></label>'
        + '<div class="media-row-actions"><button type="button" class="prov-btn primary" data-work-act="trans-copy">Salin Hasil</button>'
        + '<button type="button" class="prov-btn" data-work-act="trans-save-catatan">Simpan ke Catatan</button>'
        + '<button type="button" class="prov-btn" data-work-act="trans-save-prompt">Simpan ke Prompt Library</button></div></div>'
      : '')
    + workResultsHTML(transResults);
  bindCustomLogoFallbacks();
}
async function transRun() {
  transKeepForm();
  const text = transText.trim();
  if (!text) { toast('Tulis teks sumbernya dulu.'); return; }
  const participants = workPickerSelected(transPicker);
  if (!participants.length) { toast('Pilih penerjemah dulu (mode Personal: centang AI/agent-nya).'); return; }
  transRunning = true; transStop = false; transResults = []; transLog = [];
  const ctx = groupNewRun('terjemahan'); transCtx = ctx;
  const say = (m) => { transLog.push(new Date().toLocaleTimeString('id-ID') + ' — ' + m); logEvent('Terjemahan: ' + m); if (homePage === 'terjemahan') renderTerjemahanPage(); };
  say('Orchestrator mengirim teks ke ' + participants.length + ' penerjemah (' + GROUP_MODES.find((m) => m[0] === transPicker.mode)[1] + '), ' + transFrom + ' → ' + transTo + '.');
  renderTerjemahanPage();
  const prompt = 'Terjemahkan teks berikut dari bahasa ' + transFrom + ' ke bahasa ' + transTo + '. '
    + 'Pertahankan makna, nada, dan format (paragraf/baris) aslinya. Tulis HANYA hasil terjemahannya, tanpa penjelasan, tanpa tanda kutip pembungkus.\n\nTeks:\n' + text;
  const results = await workRunParticipants(participants, () => prompt, say, ctx);
  if (ctx !== transCtx) return; /* run lama yang dihentikan/diganti */
  transResults = results;
  transRunning = false;
  await workRecordActivity('terjemahan', 'Terjemahan ' + transFrom + ' → ' + transTo + ': ' + text.slice(0, 80), text, transResults, transStop);
  const ok = transResults.some((r) => r.ok && r.text && r.participant.kind !== 'support');
  say(transStop ? 'Dihentikan user.' : (ok ? 'Selesai — hasil asli penerjemah tampil di atas.' : 'Semua penerjemah gagal — lihat alasan jujur di kartu masing-masing, atau Buka Akun untuk cara manual.'));
  if (homePage === 'terjemahan') renderTerjemahanPage();
}

/* ---------------- Riset Web ---------------- */
const RISET_ANGLES = [
  'Fakta & data utama',
  'Sudut pandang berlawanan / kritik',
  'Contoh nyata & praktik terbaik',
  'Langkah tindakan konkret',
  'Risiko & jebakan',
  'Perkembangan / tren terbaru',
  'Perbandingan pilihan',
  'Pertanyaan lanjutan yang penting',
];
let risetTopic = '';
let risetDetail = '';
let risetRunning = false;
let risetStop = false;
let risetCtx = null;
let risetResults = [];
let risetLog = [];
let risetOpenId = '';
function risetKeepForm() {
  const t = $('#risetTopic'); if (t) risetTopic = t.value;
  const d = $('#risetDetail'); if (d) risetDetail = d.value;
}
function risetReportText(r) {
  return 'Laporan Riset: ' + r.topic + '\nTanggal: ' + fmtLast(r.createdAt)
    + (r.detail ? '\nFokus: ' + r.detail : '')
    + '\n\n== Sintesis (' + (r.synthesisBy || 'orchestrator') + ') ==\n' + (r.synthesis || '(tidak ada sintesis)')
    + r.entries.map((e) => '\n\n== ' + e.name + (e.angle ? ' — ' + e.angle : '') + ' ==\n' + (e.ok ? e.text : 'GAGAL: ' + (e.error || ''))).join('');
}
function renderRisetPage() {
  const el = $('#page-riset');
  if (!el) return;
  const reports = [...researchReports].sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt)));
  const reportList = reports.length ? reports.map((r) => {
    const open = risetOpenId === r.id;
    return '<article class="work-item" data-riset-id="' + esc(r.id) + '">'
      + '<div class="work-item-head"><b>' + esc(r.topic) + '</b>'
      + '<span class="work-meta">' + esc(fmtLast(r.createdAt)) + ' • ' + r.entries.filter((e) => e.ok).length + '/' + r.entries.length + ' peneliti berhasil</span></div>'
      + (open ? '<div class="work-body">' + esc(risetReportText(r)) + '</div>' : '')
      + '<div class="media-row-actions">'
      + '<button type="button" class="prov-btn" data-work-act="riset-open" data-id="' + esc(r.id) + '">' + (open ? 'Tutup' : 'Buka Laporan') + '</button>'
      + '<button type="button" class="prov-btn" data-work-act="riset-copy" data-id="' + esc(r.id) + '">Salin Laporan</button>'
      + '<button type="button" class="prov-btn" data-work-act="riset-save-catatan" data-id="' + esc(r.id) + '">Simpan ke Catatan</button>'
      + '<button type="button" class="prov-btn danger" data-work-act="riset-delete" data-id="' + esc(r.id) + '">Hapus</button>'
      + '</div></article>';
  }).join('') : '<div class="prov-empty">Belum ada laporan riset tersimpan. Tulis topik di atas, pilih peneliti, lalu tekan <b>Mulai Riset</b>.</div>';
  el.innerHTML = workHead('Riset Web', 'Riset topik bersama akun AI / AI agent pilihanmu — tiap peneliti dapat sudut risetnya, balasannya dikumpulkan jadi laporan tersimpan lokal.')
    + '<p class="prov-note"><b>Jujur:</b> penelitinya adalah akun AI/agent kamu sendiri (dikirim beneran lewat mekanisme Group Room, balasan dipanen dari halaman asli). AkunHub <b>tidak mengarang sumber</b> — peneliti diminta menyebut sumber hanya bila benar-benar tahu, dan sintesis hanya disusun dari balasan asli mereka.</p>'
    + '<div class="media-form"><label>Topik / pertanyaan riset<input type="text" id="risetTopic" placeholder="cth. Cara monetisasi channel video AI di Indonesia 2026" value="' + esc(risetTopic) + '" /></label>'
    + '<label>Fokus tambahan (opsional)<textarea id="risetDetail" rows="3" placeholder="cth. fokus pemula, modal kecil, tanpa wajah">' + esc(risetDetail) + '</textarea></label></div>'
    + '<h3 class="prov-section-title">Peneliti</h3>' + workPickerHTML(risetPicker, 'riset')
    + '<div class="media-row-actions"><button type="button" class="prov-add-btn" data-work-act="riset-run"' + (risetRunning ? ' disabled' : '') + '>' + (risetRunning ? 'Meriset…' : 'Mulai Riset') + '</button>'
    + (risetRunning ? '<button type="button" class="prov-btn" data-work-act="riset-stop">Stop</button>' : '') + '</div>'
    + (risetLog.length ? '<div class="media-helper-log">' + risetLog.map((l) => '<div>' + esc(l) + '</div>').join('') + '</div>' : '')
    + workResultsHTML(risetResults)
    + '<h3 class="prov-section-title">Laporan tersimpan</h3>' + reportList;
  bindCustomLogoFallbacks();
}
async function risetRun() {
  risetKeepForm();
  const topic = risetTopic.trim();
  if (!topic) { toast('Tulis topik risetnya dulu.'); return; }
  const participants = workPickerSelected(risetPicker);
  if (!participants.length) { toast('Pilih peneliti dulu (mode Personal: centang AI/agent-nya).'); return; }
  risetRunning = true; risetStop = false; risetResults = []; risetLog = [];
  const ctx = groupNewRun('riset'); risetCtx = ctx;
  const say = (m) => { risetLog.push(new Date().toLocaleTimeString('id-ID') + ' — ' + m); logEvent('Riset Web: ' + m); if (homePage === 'riset') renderRisetPage(); };
  say('Orchestrator membagi sudut riset ke ' + participants.length + ' peneliti (' + GROUP_MODES.find((m) => m[0] === risetPicker.mode)[1] + ').');
  renderRisetPage();
  const promptFor = (p, i) => {
    const angle = RISET_ANGLES[i % RISET_ANGLES.length];
    return 'Kamu peneliti di Riset Web AkunHub. Peranmu: ' + groupRole(p) + '.\n'
      + 'Sudut risetmu: ' + angle + '.\n\nTopik: ' + topic
      + (risetDetail.trim() ? '\nFokus tambahan: ' + risetDetail.trim() : '')
      + '\n\nRiset topik ini dari sudutmu. Tulis temuan yang konkret dan bisa ditindaklanjuti. '
      + 'Sebut sumber HANYA bila kamu benar-benar tahu sumbernya — jangan mengarang nama situs, angka, atau URL. '
      + 'Kalau tidak yakin, katakan tidak yakin. Jawab dalam Bahasa Indonesia, terstruktur dengan poin-poin.';
  };
  promptFor.angleFor = (p, i) => RISET_ANGLES[i % RISET_ANGLES.length];
  const risetRunResults = await workRunParticipants(participants, promptFor, say, ctx);
  if (ctx !== risetCtx) return;
  risetResults = risetRunResults;
  const okResults = risetResults.filter((r) => r.ok && r.text && r.participant.kind !== 'support');
  let synthesis = '';
  let synthesisBy = '';
  if (okResults.length >= 2 && !risetStop) {
    say('Menyusun sintesis dari ' + okResults.length + ' balasan asli peneliti…');
    const synthPrompt = 'Kamu penyusun sintesis Riset Web AkunHub. Berikut balasan ASLI para peneliti tentang topik: ' + topic + '\n\n'
      + okResults.map((r) => '[' + r.name + ' — ' + r.angle + ']\n' + r.text.slice(0, 4000)).join('\n\n')
      + '\n\nSusun sintesis akhir HANYA dari balasan di atas: kesimpulan utama, titik sepakat, titik berbeda, dan langkah tindakan yang disarankan. '
      + 'Jangan menambah fakta/sumber baru di luar balasan itu. Bahasa Indonesia, terstruktur.';
    const sr = await groupSendParticipant(okResults[0].participant, synthPrompt, ctx);
    if (sr.ok && sr.text) { synthesis = sr.text; synthesisBy = okResults[0].name; }
  }
  if (!synthesis && okResults.length) {
    synthesisBy = 'orchestrator (gabungan kutipan balasan asli)';
    synthesis = okResults.map((r) => '• ' + r.name + ' (' + r.angle + '): ' + r.text.replace(/\s+/g, ' ').slice(0, 300) + (r.text.length > 300 ? '…' : '')).join('\n');
  }
  const report = {
    id: workUid('riset'), topic, detail: risetDetail.trim(), createdAt: new Date().toISOString(),
    synthesis, synthesisBy,
    entries: risetResults.map((r) => ({ name: r.name, angle: r.angle || '', ok: !!r.ok, text: r.ok ? r.text : '', error: r.ok ? '' : (r.error || '') })),
  };
  researchReports = [report, ...researchReports].slice(0, 200);
  risetOpenId = report.id;
  risetRunning = false;
  await workRecordActivity('riset', 'Riset: ' + topic.slice(0, 100), topic, risetResults, risetStop);
  say(risetStop ? 'Dihentikan user — laporan parsial tetap tersimpan.' : (okResults.length ? 'Selesai — laporan tersimpan di bawah.' : 'Semua peneliti gagal — laporan kegagalan jujur tetap tersimpan.'));
  if (homePage === 'riset') renderRisetPage();
}

/* ---------------- Riwayat Percakapan ---------------- */
let riwayatQuery = '';
let riwayatFilter = 'semua';
let riwayatOpenKey = '';
const RIWAYAT_KIND = {
  group: 'Sesi Group Room', render: 'Pekerjaan Render', 'bantuan-render': 'Bantuan Render',
  terjemahan: 'Terjemahan', riset: 'Riset Web',
};
function riwayatEntries() {
  const out = [];
  for (const g of groupSessions) {
    out.push({
      key: 'group:' + g.id, kind: 'group', time: g.time || '', title: g.text || '(tanpa tugas)',
      status: g.status || '', taskText: g.text || '',
      participants: (g.results || []).map((r) => r.name),
      detail: (g.results || []).map((r) => ({ name: r.name, ok: r.status === 'done' || r.status === 'manual' || r.status === 'support', text: r.result || '', error: r.error || '' })),
    });
  }
  for (const j of renderJobs) {
    out.push({
      key: 'render:' + j.id, kind: 'render', time: j.createdAt || '',
      title: 'Render ' + j.serviceName + ' — ' + (j.prompt || '').slice(0, 100),
      status: MEDIA_STATUS_LABEL[j.status] || j.status || '', taskText: j.prompt || '',
      participants: [j.accountName || j.serviceName],
      detail: [{ name: j.serviceName + ' / ' + (j.accountName || ''), ok: j.status !== 'gagal', text: (j.prompt || '') + (j.note ? '\n\nCatatan: ' + j.note : ''), error: j.status === 'gagal' ? (j.note || 'Gagal.') : '' }],
    });
  }
  for (const a of activityHistory) {
    out.push({
      key: 'aktivitas:' + a.id, kind: a.kind, time: a.time || '', title: a.title,
      status: a.status || '', taskText: a.taskText || a.title,
      participants: (a.results || []).map((r) => r.name),
      detail: (a.results || []).map((r) => ({ name: r.name, ok: !!r.ok, text: r.text || '', error: r.error || '' })),
    });
  }
  return out.sort((x, y) => String(y.time).localeCompare(String(x.time)));
}
function riwayatListHTML() {
  const q = riwayatQuery.trim().toLowerCase();
  const all = riwayatEntries();
  const list = all
    .filter((e) => riwayatFilter === 'semua' || e.kind === riwayatFilter)
    .filter((e) => !q || (e.title + ' ' + e.participants.join(' ') + ' ' + e.detail.map((d) => d.text).join(' ')).toLowerCase().includes(q));
  if (!all.length) {
    return '<div class="prov-empty">Belum ada riwayat. Sesi Group Room, pekerjaan Render, bantuan render, terjemahan, dan riset yang pernah jalan akan tercatat di sini dari data nyata aplikasi.</div>';
  }
  if (!list.length) return '<div class="prov-empty">Tidak ada riwayat yang cocok dengan pencarian/filter ini.</div>';
  return list.map((e) => {
    const open = riwayatOpenKey === e.key;
    return '<article class="work-item" data-riwayat-key="' + esc(e.key) + '">'
      + '<div class="work-item-head"><span class="work-chip">' + esc(RIWAYAT_KIND[e.kind] || e.kind) + '</span><b>' + esc(e.title.slice(0, 160)) + '</b>'
      + '<span class="work-meta">' + esc(fmtLast(e.time)) + (e.status ? ' • ' + esc(e.status) : '') + '</span></div>'
      + '<div class="work-meta">Peserta: ' + esc(e.participants.filter(Boolean).join(', ') || '—') + '</div>'
      + (open ? e.detail.map((d) =>
          '<div class="media-helper-result"><div class="media-helper-head"><b>' + esc(d.name) + '</b>'
          + '<span class="media-status ' + (d.ok ? 'st-selesai' : 'st-gagal') + '">' + (d.ok ? 'Selesai' : 'Gagal') + '</span></div>'
          + '<div class="media-helper-text">' + esc(d.ok ? d.text : (d.error || 'Gagal.')) + '</div></div>').join('')
        : '')
      + '<div class="media-row-actions">'
      + '<button type="button" class="prov-btn" data-work-act="riwayat-open" data-id="' + esc(e.key) + '">' + (open ? 'Tutup' : 'Buka Detail') + '</button>'
      + '<button type="button" class="prov-btn primary" data-work-act="riwayat-reuse" data-id="' + esc(e.key) + '">Pakai Ulang di Group Room</button>'
      + '<button type="button" class="prov-btn danger" data-work-act="riwayat-delete" data-id="' + esc(e.key) + '">Hapus Riwayat</button>'
      + '</div></article>';
  }).join('');
}
function renderRiwayatPage() {
  const el = $('#page-riwayat');
  if (!el) return;
  el.innerHTML = workHead('Riwayat Percakapan', 'Sesi Group Room, pekerjaan Render, bantuan render, terjemahan, dan riset yang pernah jalan — dari catatan nyata aplikasi.')
    + '<div class="media-form-row"><label>Cari riwayat<input type="text" id="riwayatSearch" placeholder="Cari tugas, peserta, atau isi balasan…" value="' + esc(riwayatQuery) + '" /></label>'
    + '<label>Filter jenis<select id="riwayatFilter">'
    + [['semua', 'Semua jenis'], ['group', 'Sesi Group Room'], ['render', 'Pekerjaan Render'], ['bantuan-render', 'Bantuan Render'], ['terjemahan', 'Terjemahan'], ['riset', 'Riset Web']]
      .map(([v, l]) => '<option value="' + v + '"' + (riwayatFilter === v ? ' selected' : '') + '>' + l + '</option>').join('')
    + '</select></label></div>'
    + '<div id="riwayatList">' + riwayatListHTML() + '</div>';
}

/* ---------------- Ringkasan Harian ---------------- */
let ringkasAccountId = '';
let ringkasRunning = false;
let ringkasAiText = '';
let ringkasAiBy = '';
let ringkasRouter = null; /* null=belum dicek, {ok,usage|error} */
function ringkasTodayStr(d) {
  const x = d || new Date();
  return x.getFullYear() + '-' + String(x.getMonth() + 1).padStart(2, '0') + '-' + String(x.getDate()).padStart(2, '0');
}
function ringkasIsToday(iso) {
  if (!iso) return false;
  const d = new Date(iso);
  return !Number.isNaN(d.getTime()) && ringkasTodayStr(d) === ringkasTodayStr();
}
function ringkasData() {
  const today = ringkasTodayStr();
  const tugasTempo = tugasList.filter((t) => !t.done && t.due && t.due <= today);
  const tugasSelesai = tugasList.filter((t) => t.done && ringkasIsToday(t.doneAt || t.updatedAt));
  const tugasBelum = tugasList.filter((t) => !t.done);
  const renderHariIni = renderJobs.filter((j) => ringkasIsToday(j.createdAt));
  const groupHariIni = groupSessions.filter((g) => ringkasIsToday(g.time));
  const aktivitasHariIni = activityHistory.filter((a) => ringkasIsToday(a.time));
  const catatanHariIni = catatanList.filter((n) => ringkasIsToday(n.updatedAt));
  return { today, tugasTempo, tugasSelesai, tugasBelum, renderHariIni, groupHariIni, aktivitasHariIni, catatanHariIni };
}
function ringkasPlainText(d) {
  const lines = ['Ringkasan Harian — ' + d.today];
  lines.push('Tugas jatuh tempo (hari ini/lewat, belum selesai): ' + d.tugasTempo.length
    + (d.tugasTempo.length ? ' — ' + d.tugasTempo.map((t) => t.title + ' (tenggat ' + t.due + ')').join('; ') : ''));
  lines.push('Tugas selesai hari ini: ' + d.tugasSelesai.length
    + (d.tugasSelesai.length ? ' — ' + d.tugasSelesai.map((t) => t.title).join('; ') : ''));
  lines.push('Tugas belum selesai (semua): ' + d.tugasBelum.length);
  lines.push('Render hari ini: ' + d.renderHariIni.length
    + (d.renderHariIni.length ? ' — ' + d.renderHariIni.map((j) => j.serviceName + ' (' + (MEDIA_STATUS_LABEL[j.status] || j.status) + ')').join('; ') : ''));
  lines.push('Sesi Group Room hari ini: ' + d.groupHariIni.length);
  lines.push('Aktivitas AI lain hari ini (bantuan render/terjemahan/riset): ' + d.aktivitasHariIni.length);
  lines.push('Catatan diubah hari ini: ' + d.catatanHariIni.length
    + (d.catatanHariIni.length ? ' — ' + d.catatanHariIni.map((n) => n.title).join('; ') : ''));
  if (ringkasRouter && ringkasRouter.ok && ringkasRouter.usage) {
    const u = ringkasRouter.usage;
    lines.push('Pemakaian router hari ini: ' + (u.todayRequests || 0) + ' permintaan, '
      + (u.todayInputTokens || 0) + ' token masuk, ' + (u.todayOutputTokens || 0) + ' token keluar'
      + (u.todayErrors ? ', ' + u.todayErrors + ' error' : '') + ' (total keseluruhan: ' + (u.totalRequests || 0) + ' permintaan)');
  } else {
    lines.push('Pemakaian router: tidak ada data / router belum jalan.');
  }
  return lines.join('\n');
}
function renderRingkasanPage() {
  const el = $('#page-ringkasan');
  if (!el) return;
  const d = ringkasData();
  if (!accounts.some((a) => a.id === ringkasAccountId)) ringkasAccountId = accounts.length ? accounts[0].id : '';
  const selAcc = accounts.find((a) => a.id === ringkasAccountId) || null;
  const selSvc = selAcc ? svcById(selAcc.serviceId) : null;
  const accountOpts = accounts.map((a) => {
    const svc = svcById(a.serviceId);
    return '<option value="' + esc(a.id) + '"' + (a.id === ringkasAccountId ? ' selected' : '') + '>'
      + esc(a.name) + (svc ? ' (' + esc(svc.name) + ')' : '') + '</option>';
  }).join('');
  const routerLine = !ringkasRouter
    ? 'Memeriksa pemakaian router…'
    : (ringkasRouter.ok && ringkasRouter.usage
      ? (ringkasRouter.usage.todayRequests || 0) + ' permintaan hari ini • '
        + (ringkasRouter.usage.todayInputTokens || 0) + ' token masuk • '
        + (ringkasRouter.usage.todayOutputTokens || 0) + ' token keluar'
        + (ringkasRouter.usage.todayErrors ? ' • ' + ringkasRouter.usage.todayErrors + ' error' : '')
        + ' (total keseluruhan ' + (ringkasRouter.usage.totalRequests || 0) + ' permintaan)'
      : 'Tidak ada data pemakaian router (' + esc(ringkasRouter.error || 'router belum jalan') + ').');
  const card = (title, count, items, emptyText) =>
    '<article class="work-item"><div class="work-item-head"><b>' + esc(title) + '</b><span class="work-chip">' + count + '</span></div>'
    + (items.length
      ? '<div class="work-body">' + items.map((i) => '• ' + esc(i)).join('\n') + '</div>'
      : '<div class="work-body">' + esc(emptyText) + '</div>')
    + '</article>';
  el.innerHTML = workHead('Ringkasan Harian', 'Ringkasan hari ini (' + d.today + ') dari data nyata aplikasi — angka hanya dari catatan AkunHub, yang kosong dikatakan kosong.')
    + card('Tugas jatuh tempo (hari ini / lewat, belum selesai)', d.tugasTempo.length,
      d.tugasTempo.map((t) => t.title + ' — tenggat ' + t.due + ', prioritas ' + (TUGAS_PRIORITAS[t.priority] || 'Sedang')),
      'Tidak ada tugas jatuh tempo. Kosong.')
    + card('Tugas selesai hari ini', d.tugasSelesai.length,
      d.tugasSelesai.map((t) => t.title), 'Belum ada tugas yang ditandai selesai hari ini. Kosong.')
    + card('Render hari ini', d.renderHariIni.length,
      d.renderHariIni.map((j) => j.serviceName + ' / ' + (j.accountName || '') + ' — ' + (MEDIA_STATUS_LABEL[j.status] || j.status) + ' — ' + (j.prompt || '').slice(0, 80)),
      'Tidak ada render hari ini. Kosong.')
    + card('Sesi Group Room hari ini', d.groupHariIni.length,
      d.groupHariIni.map((g) => (g.text || '').slice(0, 100) + ' — ' + (g.status || '') + ', ' + (g.results || []).length + ' hasil'),
      'Tidak ada sesi Group Room hari ini. Kosong.')
    + card('Aktivitas AI lain hari ini', d.aktivitasHariIni.length,
      d.aktivitasHariIni.map((a) => (RIWAYAT_KIND[a.kind] || a.kind) + ': ' + a.title.slice(0, 100) + ' — ' + a.status),
      'Tidak ada bantuan render/terjemahan/riset hari ini. Kosong.')
    + card('Catatan diubah hari ini', d.catatanHariIni.length,
      d.catatanHariIni.map((n) => n.title), 'Tidak ada catatan diubah hari ini. Kosong.')
    + '<article class="work-item"><div class="work-item-head"><b>Pemakaian router</b></div>'
    + '<div class="work-body">' + esc(routerLine) + '</div></article>'
    + '<div class="media-form-row"><label>Akun untuk ringkasan AI<span class="work-account-row">'
    + (selSvc ? '<span class="logo-tile sm">' + window.logoForService(selSvc) + '</span>' : '')
    + '<select id="ringkasAccount">' + (accountOpts || '<option value="">Belum ada akun</option>') + '</select></span></label>'
    + '<button type="button" class="prov-add-btn" data-work-act="ringkas-ai"' + (ringkasRunning || !accounts.length ? ' disabled' : '') + '>'
    + (ringkasRunning ? 'AI menyusun…' : 'Buat Ringkasan dengan AI') + '</button>'
    + '<button type="button" class="prov-btn" data-work-act="ringkas-copy">Salin Ringkasan</button>'
    + '<button type="button" class="prov-btn" data-work-act="ringkas-save-catatan">Simpan ke Catatan</button></div>'
    + (ringkasAiText
      ? '<div class="media-helper-result"><div class="media-helper-head"><b>Ringkasan AI' + (ringkasAiBy ? ' — ' + esc(ringkasAiBy) : '') + '</b></div>'
        + '<div class="media-helper-text">' + esc(ringkasAiText) + '</div></div>'
      : '');
  bindCustomLogoFallbacks();
  if (!ringkasRouter && window.istana.routerUsage) {
    window.istana.routerUsage()
      .then((r) => { ringkasRouter = r && r.ok ? r : { ok: false, error: (r && r.error) || 'router belum jalan' }; })
      .catch((e) => { ringkasRouter = { ok: false, error: e.message }; })
      .then(() => { if (homePage === 'ringkasan') renderRingkasanPage(); });
  }
}
async function ringkasRunAi() {
  const acc = accounts.find((a) => a.id === ringkasAccountId);
  if (!acc) { toast('Belum ada akun — tambahkan akun dulu di Dashboard.'); return; }
  const svc = svcById(acc.serviceId);
  if (!svc || ringkasRunning) return;
  ringkasRunning = true; ringkasAiText = ''; ringkasAiBy = '';
  renderRingkasanPage();
  const plain = ringkasPlainText(ringkasData());
  const prompt = 'Buat ringkasan harian yang hangat dan singkat (maksimal 8 kalimat) dalam Bahasa Indonesia '
    + 'HANYA dari data nyata berikut. Jangan menambah angka/fakta di luar data ini; yang kosong sebut kosong dengan ringan. '
    + 'Tutup dengan saran fokus besok yang masuk akal dari data ini.\n\n' + plain;
  const p = { id: 'acc:' + acc.id, kind: 'ai', name: acc.name, serviceName: svc.name, serviceId: svc.id, accountId: acc.id, account: acc, logoName: svc.name };
  const r = await groupSendParticipant(p, prompt);
  ringkasRunning = false;
  if (r.ok && r.text) { ringkasAiText = r.text; ringkasAiBy = acc.name; }
  else toast('Gagal membuat ringkasan AI: ' + (r.error || 'tidak ada balasan') + ' — ringkasan data di atas tetap bisa disalin.');
  logEvent('Ringkasan Harian: AI ' + acc.name + ' — ' + (r.ok ? 'selesai' : 'gagal'));
  if (homePage === 'ringkasan') renderRingkasanPage();
}

/* ---------- Kejadian menu v1.1.44 ---------- */
document.addEventListener('click', async (e) => {
  const b = e.target.closest('[data-work-act]');
  if (!b) return;
  const act = b.dataset.workAct;
  const id = b.dataset.id || '';
  if (act === 'open-account') {
    const acc = accounts.find((a) => a.id === id);
    if (acc) openAccount(acc); else toast('Akun tidak ditemukan.');
    return;
  }
  if (act === 'trans-mode') { transKeepForm(); transPicker.mode = b.dataset.mode; renderTerjemahanPage(); return; }
  if (act === 'riset-mode') { risetKeepForm(); risetPicker.mode = b.dataset.mode; renderRisetPage(); return; }
  if (act === 'trans-swap') {
    transKeepForm();
    const from = transFrom === 'Otomatis (deteksi)' ? transTo : transFrom;
    transFrom = transTo; transTo = from;
    renderTerjemahanPage(); return;
  }
  if (act === 'trans-run') { await transRun(); return; }
  if (act === 'trans-stop') { transStop = true; groupCancelRun(transCtx); if (transCtx) transCtx.superseded = true; transCtx = null; transRunning = false; renderTerjemahanPage(); return; }
  if (act === 'trans-copy-source') { transKeepForm(); await workCopyText(transText, 'Teks sumber'); return; }
  if (act === 'trans-copy') { const r = $('#transResult'); if (r) await workCopyText(r.value, 'Hasil terjemahan'); return; }
  if (act === 'trans-save-catatan' || act === 'trans-save-prompt') {
    const r = $('#transResult');
    if (!r || !r.value.trim()) { toast('Belum ada hasil terjemahan.'); return; }
    const title = 'Terjemahan ' + transFrom + ' → ' + transTo + ' — ' + transText.trim().slice(0, 60);
    if (act === 'trans-save-catatan') await workSaveToCatatan(title, 'Sumber:\n' + transText.trim() + '\n\nTerjemahan (' + transTo + '):\n' + r.value.trim());
    else await workSaveToPrompts(title, r.value.trim(), 'terjemahan');
    return;
  }
  if (act === 'riset-run') { await risetRun(); return; }
  if (act === 'riset-stop') { risetStop = true; groupCancelRun(risetCtx); if (risetCtx) risetCtx.superseded = true; risetCtx = null; risetRunning = false; renderRisetPage(); return; }
  if (act === 'riset-open') { risetKeepForm(); risetOpenId = risetOpenId === id ? '' : id; renderRisetPage(); return; }
  const report = researchReports.find((r) => r.id === id);
  if (act === 'riset-copy' && report) { await workCopyText(risetReportText(report), 'Laporan riset'); return; }
  if (act === 'riset-save-catatan' && report) { await workSaveToCatatan('Riset: ' + report.topic.slice(0, 80), risetReportText(report)); return; }
  if (act === 'riset-delete' && report) {
    if (!(await workConfirm('Hapus laporan riset "' + report.topic + '"?'))) return;
    researchReports = researchReports.filter((r) => r.id !== id);
    await persist(); risetKeepForm(); renderRisetPage(); toast('Laporan riset dihapus.');
    return;
  }
  if (act === 'riwayat-open') {
    riwayatOpenKey = riwayatOpenKey === id ? '' : id;
    const box = $('#riwayatList'); if (box) box.innerHTML = riwayatListHTML();
    return;
  }
  if (act === 'riwayat-reuse') {
    const entry = riwayatEntries().find((x) => x.key === id);
    if (!entry) return;
    showHomePage('group');
    const input = $('#groupInput');
    if (input) { input.value = entry.taskText; input.focus(); }
    toast('Tugas riwayat dimuat ke Group Room — periksa peserta lalu kirim.');
    return;
  }
  if (act === 'riwayat-delete') {
    const entry = riwayatEntries().find((x) => x.key === id);
    if (!entry) return;
    if (!(await workConfirm('Hapus riwayat "' + entry.title.slice(0, 80) + '"? Catatan di aplikasi saja yang dihapus.'))) return;
    if (id.startsWith('group:')) groupSessions = groupSessions.filter((g) => 'group:' + g.id !== id);
    else if (id.startsWith('render:')) renderJobs = renderJobs.filter((j) => 'render:' + j.id !== id);
    else activityHistory = activityHistory.filter((a) => 'aktivitas:' + a.id !== id);
    await persist();
    const box = $('#riwayatList'); if (box) box.innerHTML = riwayatListHTML();
    toast('Riwayat dihapus.');
    return;
  }
  if (act === 'ringkas-ai') { await ringkasRunAi(); return; }
  if (act === 'ringkas-copy') {
    await workCopyText(ringkasPlainText(ringkasData()) + (ringkasAiText ? '\n\nRingkasan AI (' + ringkasAiBy + '):\n' + ringkasAiText : ''), 'Ringkasan harian');
    return;
  }
  if (act === 'ringkas-save-catatan') {
    await workSaveToCatatan('Ringkasan Harian — ' + ringkasTodayStr(),
      ringkasPlainText(ringkasData()) + (ringkasAiText ? '\n\nRingkasan AI (' + ringkasAiBy + '):\n' + ringkasAiText : ''));
  }
});
document.addEventListener('input', (e) => {
  if (e.target.id === 'transText') transText = e.target.value;
  else if (e.target.id === 'risetTopic') risetTopic = e.target.value;
  else if (e.target.id === 'risetDetail') risetDetail = e.target.value;
  else if (e.target.id === 'riwayatSearch') {
    riwayatQuery = e.target.value;
    const box = $('#riwayatList'); if (box) box.innerHTML = riwayatListHTML();
  }
});
document.addEventListener('change', (e) => {
  const tc = e.target.closest('[data-trans-personal]');
  if (tc) { if (tc.checked) transPicker.personal.add(tc.dataset.transPersonal); else transPicker.personal.delete(tc.dataset.transPersonal); return; }
  const rc = e.target.closest('[data-riset-personal]');
  if (rc) { if (rc.checked) risetPicker.personal.add(rc.dataset.risetPersonal); else risetPicker.personal.delete(rc.dataset.risetPersonal); return; }
  if (e.target.id === 'riwayatFilter') {
    riwayatFilter = e.target.value;
    const box = $('#riwayatList'); if (box) box.innerHTML = riwayatListHTML();
  } else if (e.target.id === 'ringkasAccount') {
    ringkasAccountId = e.target.value;
    renderRingkasanPage();
  } else if (e.target.id === 'transFrom' || e.target.id === 'transTo') {
    transKeepForm();
  }
});
