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
    promptLibrary = [{ id: workUid('prompt'), title, tag, body, createdAt: now, updatedAt: now }, ...promptLibrary];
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
    catatanList = [{ id: workUid('catatan'), title: title || '(tanpa judul)', body, createdAt: now, updatedAt: now }, ...catatanList];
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
    tugasList = [{ id: workUid('tugas'), title, priority, due, done: false, createdAt: now, updatedAt: now }, ...tugasList];
    toast('Tugas ditambahkan.');
  }
  await persist();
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
    t.updatedAt = new Date().toISOString();
    await persist();
    renderTugasPage();
    toast(t.done ? 'Tugas "' + t.title + '" selesai.' : 'Tugas "' + t.title + '" dibuka lagi.');
  }
});
