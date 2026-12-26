'use strict';
/* studioProjects/renderJobs/mediaVault/mediaGroupOpen dideklarasikan di renderer.js (urutan muat script). */
/* Video & Media (v1.1.41): Render Video, Studio, Media Vault,
 * Render Tracker.
 *
 * JUJUR: AkunHub tidak punya model video sendiri. Yang me-render
 * adalah layanan video/audio (Flow/Veo, Kling, Runway, CapCut,
 * Suno, ElevenLabs) lewat akun user yang sudah login, memakai
 * kuota/kredit akun itu. Semua AI/AI agent + orchestrator bawaan
 * bisa jadi PEMBANTU render (menulis/menyempurnakan prompt,
 * memecah adegan, menulis skrip/narasi, memberi masukan) lewat
 * mekanisme Group Room yang sama — mereka menyiapkan dan
 * mengoordinasikan, bukan me-render sendiri. Status pekerjaan
 * hanya berubah dari pengamatan nyata (hasil kirim, panen DOM
 * halaman akun, unduhan selesai, atau tanda user) — tidak ada
 * progress bar/persen karangan. */





const MEDIA_SERVICES = [
  { name: 'Flow', serviceId: 'flow', url: 'https://labs.google/fx/tools/flow', slug: null, kind: 'video', note: 'Google Flow (Veo) — lewat akun Google/Gemini Pro kamu.' },
  { name: 'Kling', serviceId: '', url: 'https://kling.ai', slug: null, logo: 'kling.png', kind: 'video', note: 'Kling AI — memakai kredit akun Kling kamu.' },
  { name: 'Runway', serviceId: '', url: 'https://runwayml.com', slug: null, logo: 'runway.png', kind: 'video', note: 'Runway — memakai kredit akun Runway kamu.' },
  { name: 'CapCut', serviceId: '', url: 'https://www.capcut.com', slug: null, logo: 'capcut.png', kind: 'video', note: 'CapCut web — editor/AI video di akun CapCut kamu.' },
  { name: 'Suno', serviceId: 'suno', url: 'https://suno.com', slug: null, kind: 'audio', note: 'Suno — musik dari prompt, memakai kredit akun Suno kamu.' },
  { name: 'ElevenLabs', serviceId: 'elevenlabs', url: 'https://elevenlabs.io', slug: null, kind: 'audio', note: 'ElevenLabs — suara/narasi, memakai kuota akun kamu.' },
];
const MEDIA_STATUS_LABEL = {
  mengirim: 'Mengirim…', terkirim: 'Terkirim — menunggu hasil', menunggu: 'Teramati masih generate',
  manual: 'Manual — selesaikan di tab akun', selesai: 'Selesai', gagal: 'Gagal',
};
let mediaSelService = 'Flow';
let mediaSelAccountId = '';
let mediaPrefill = null; /* {prompt, projectId, sceneId} dari Studio */
let studioEditingId = '';
let vaultQuery = '';
let vaultFilter = 'semua';
let vaultMissing = {}; /* path -> true bila file tidak ada di disk */
let vaultDirShown = '';
/* Pembantu AI/agent (mode peserta sama seperti Group Room). */
let helperMode = 'personal';
let helperPersonal = new Set();
let helperRunning = false;
let helperStop = false;
let helperCtx = null;
let helperResults = []; /* {name, ok, text, error, participant} */
let helperLog = [];

function mediaSvcOf(cat) {
  if (!cat) return null;
  if (cat.serviceId) { const s = svcById(cat.serviceId); if (s) return s; }
  const name = String(cat.name || '').toLowerCase();
  if (!name) return null;
  return SERVICES.find((s) => s.name.toLowerCase() === name) || null;
}
function mediaLogoHTML(cat) {
  const svc = mediaSvcOf(cat);
  if (svc) return window.logoForService(svc);
  return window.logoForService({ name: cat.name, slug: cat.slug, logo: cat.logo || '', custom: true });
}
function mediaHead(title, sub) {
  return '<div class="prov-head"><div class="prov-head-text"><h2 class="prov-title">' + esc(title) + '</h2>'
    + '<p class="prov-sub">' + esc(sub) + '</p></div></div>';
}
function fmtSize(n) {
  const v = Number(n) || 0;
  if (v < 1024) return v + ' B';
  if (v < 1024 * 1024) return (v / 1024).toFixed(1) + ' KB';
  if (v < 1024 * 1024 * 1024) return (v / 1024 / 1024).toFixed(1) + ' MB';
  return (v / 1024 / 1024 / 1024).toFixed(2) + ' GB';
}
function mediaJobStatusHTML(job) {
  return '<span class="media-status st-' + esc(job.status) + '">' + esc(MEDIA_STATUS_LABEL[job.status] || job.status) + '</span>';
}
function mediaRerender() {
  if (homePage === 'render') renderRenderPage();
  else if (homePage === 'studio') renderStudioPage();
  else if (homePage === 'vault') renderVaultPage();
  else if (homePage === 'tracker') renderTrackerPage();
}

/* ---------------- Pembantu AI/agent + orchestrator ---------------- */
function helperSelected() {
  const { ai, agents, support } = groupParticipants();
  if (helperMode === 'semua-ai') return ai;
  if (helperMode === 'semua-agent') return agents;
  if (helperMode === 'ai-agent') return [...ai, ...agents];
  if (helperMode === 'keseluruhan') return [...ai, ...agents, ...support];
  return [...ai, ...agents, ...support].filter((p) => helperPersonal.has(p.id));
}
function helperPanelHTML(context) {
  const { ai, agents, support } = groupParticipants();
  const all = [...ai, ...agents, ...support];
  const modes = GROUP_MODES.map(([id, label, desc]) =>
    '<button type="button" class="media-mode' + (helperMode === id ? ' active' : '') + '" data-media-act="helper-mode" data-mode="' + id + '" title="' + esc(desc) + '">' + esc(label) + '</button>').join('');
  let personal = '';
  if (helperMode === 'personal') {
    personal = '<div class="media-personal">' + all.map((p) =>
      '<label class="media-personal-item"><input type="checkbox" data-helper-personal="' + esc(p.id) + '"' + (helperPersonal.has(p.id) ? ' checked' : '') + ' />'
      + '<span class="logo-tile sm">' + groupLogoHTML(p) + '</span>' + groupNameHTML(p) + '</label>').join('') + '</div>';
  }
  const results = helperResults.map((r) =>
    '<div class="media-helper-result"><div class="media-helper-head"><span class="logo-tile sm">' + groupLogoHTML(r.participant) + '</span>'
    + groupNameHTML(r.participant)
    + '<span class="media-status ' + (r.ok ? 'st-selesai' : 'st-gagal') + '">' + (r.ok ? 'Selesai' : 'Gagal') + '</span></div>'
    + '<div class="media-helper-text">' + esc(r.ok ? r.text : (r.error || 'Gagal.')) + '</div></div>').join('');
  const log = helperLog.length ? '<div class="media-helper-log">' + helperLog.map((l) => '<div>' + esc(l) + '</div>').join('') + '</div>' : '';
  return '<div class="prov-section media-helper"><h3 class="prov-section-title">Pembantu Render — Semua AI / AI Agent + Orchestrator</h3>'
    + '<div class="prov-note">Pembantu bekerja beneran lewat mekanisme <b>Group Room</b>: menulis/menyempurnakan prompt, memecah cerita jadi adegan, menulis skrip/narasi, dan memberi masukan. Orchestrator bawaan membagi tugas per kemampuan dan <b>failover</b> ke pembantu lain kalau satu AI habis kuota/gagal. <b>Jujur:</b> yang me-render video tetap layanan video (Flow/Veo, Kling, Runway, CapCut) lewat akunnya — AI teks/agent membantu menyiapkan dan mengoordinasikan, bukan me-render sendiri. Hasil bantuan masuk ke kolom prompt/adegan dan bisa kamu edit sebelum render dikirim.</div>'
    + '<div class="media-modes">' + modes + '</div>' + personal
    + '<div class="media-form-row"><label>Tugas pembantu<select id="helperTask-' + context + '">'
    + '<option value="prompt">Sempurnakan prompt render</option>'
    + '<option value="scenes">Pecah jadi adegan (scene list)</option>'
    + '<option value="script">Tulis skrip / narasi</option>'
    + '<option value="feedback">Beri masukan / kritik hasil</option>'
    + '</select></label>'
    + '<button type="button" class="prov-add-btn" data-media-act="helper-run" data-context="' + context + '"' + (helperRunning ? ' disabled' : '') + '>' + (helperRunning ? 'Pembantu bekerja…' : 'Jalankan Pembantu') + '</button>'
    + (helperRunning ? '<button type="button" class="prov-btn" data-media-act="helper-stop">Stop</button>' : '')
    + '</div>' + log + results + '</div>';
}
function helperTaskPrompt(task, baseText, context) {
  const where = context === 'studio' ? 'proyek video di Studio AkunHub' : 'render video di AkunHub';
  const head = 'Kamu pembantu render di ' + where + '. Yang me-render adalah layanan video (Flow/Veo, Kling, Runway, CapCut); tugasmu menyiapkan bahan terbaik untuknya.';
  if (task === 'scenes') return head + '\n\nPecah cerita/ide berikut menjadi daftar adegan (scene list) untuk video pendek. Tulis HANYA daftar adegannya, satu adegan per baris, tiap baris prompt visual yang siap dikirim ke layanan render (subjek, gerakan kamera, suasana, cahaya). Tanpa nomor, tanpa penjelasan tambahan.\n\nCerita/ide:\n' + baseText;
  if (task === 'script') return head + '\n\nTulis skrip/narasi singkat yang siap dibacakan untuk video berikut. Bahasa Indonesia, mengalir, tanpa petunjuk panggung.\n\nIde video:\n' + baseText;
  if (task === 'feedback') return head + '\n\nBeri masukan jujur dan konkret untuk prompt/rencana render berikut: kelemahannya, risiko gagal render, dan perbaikan spesifiknya.\n\nPrompt/rencana:\n' + baseText;
  return head + '\n\nSempurnakan prompt render berikut menjadi SATU prompt final yang siap ditempel ke Flow/Veo, Kling, Runway, atau CapCut: subjek jelas, gerakan, kamera, cahaya, suasana, gaya visual. Tulis HANYA prompt finalnya, tanpa penjelasan.\n\nPrompt awal:\n' + baseText;
}
async function helperRun(task, baseText, context, apply) {
  const participants = helperSelected();
  if (!baseText.trim()) { toast('Tulis dulu prompt/idenya, baru pembantu bisa bekerja.'); return; }
  if (!participants.length) { toast('Pilih pembantu dulu (mode Personal: centang AI/agent-nya).'); return; }
  helperRunning = true; helperStop = false; helperResults = []; helperLog = [];
  const ctx = groupNewRun('pembantu-render'); helperCtx = ctx;
  const say = (m) => { helperLog.push(new Date().toLocaleTimeString('id-ID') + ' — ' + m); logEvent('Pembantu Render: ' + m); mediaRerender(); };
  say('Orchestrator mengirim ke ' + participants.length + ' pembantu (' + GROUP_MODES.find((m) => m[0] === helperMode)[1] + ') — semua berangkat bersamaan.');
  mediaRerender();
  /* v1.1.57: dispatch seketika semua pembantu + failover gelombang. */
  const firstWave = await groupPool(participants, participants.length, ctx, async (p) => {
    const prompt = helperTaskPrompt(task, baseText, context) + '\n\nPeranmu: ' + groupRole(p) + '.';
    const r = await groupSendParticipant(p, prompt, ctx);
    mediaRerender();
    return { name: p.name, ok: !!r.ok, text: r.ok ? r.text : '', error: r.ok ? '' : r.error, participant: p };
  });
  if (ctx !== helperCtx) return;
  helperResults = firstWave.filter(Boolean);
  const doneOk = helperResults.filter((r) => r.ok && r.participant.kind !== 'support');
  const failures = helperResults.filter((r) => !r.ok && r.participant.kind !== 'support');
  if (!ctx.stopped && failures.length && doneOk.length) {
    const assignments = failures.slice(0, doneOk.length).map((f, i) => ({ failed: f, reserve: doneOk[i].participant }));
    for (const a of assignments) say(a.failed.name + ' gagal (' + a.failed.error + ') — failover: tugasnya dialihkan ke ' + a.reserve.name + '.');
    const extra = await groupPool(assignments, assignments.length, ctx, async (a) => {
      const fr = await groupSendParticipant(a.reserve, helperTaskPrompt(task, baseText, context) + '\n\nFailover: pembantu ' + a.failed.name + ' gagal/tidak merespons, ambil alih tugasnya. Peran yang diambil alih: ' + groupRole(a.failed.participant) + '.', ctx);
      mediaRerender();
      return { name: a.reserve.name, ok: !!fr.ok, text: fr.ok ? fr.text : '', error: fr.ok ? '' : fr.error, participant: a.reserve };
    });
    if (ctx !== helperCtx) return;
    helperResults.push(...extra.filter(Boolean));
  } else if (!ctx.stopped && failures.length) {
    say(failures.length + ' pembantu gagal — tidak ada pembantu cadangan yang berhasil.');
  }
  helperRunning = false;
  /* v1.1.44: bantuan render tercatat di Riwayat Percakapan. */
  if (typeof workRecordActivity === 'function') {
    await workRecordActivity('bantuan-render',
      'Bantuan render (' + task + '): ' + baseText.trim().slice(0, 80), baseText.trim(), helperResults, helperStop);
  }
  const first = helperResults.find((r) => r.ok && r.text && r.participant.kind !== 'support');
  if (first && apply) apply(first.text);
  say(helperStop ? 'Dihentikan user.' : 'Selesai. Hasil bantuan asli tampil di atas; yang dipakai adalah balasan pertama yang berhasil dan tetap bisa kamu edit.');
  mediaRerender();
}

/* ---------------- Render Video ---------------- */
function renderRenderPage() {
  const el = $('#page-render');
  if (!el) return;
  const cat = MEDIA_SERVICES.find((c) => c.name === mediaSelService) || MEDIA_SERVICES[0];
  const svc = mediaSvcOf(cat);
  const svcAccounts = svc ? accounts.filter((a) => a.serviceId === svc.id) : [];
  if (!svcAccounts.some((a) => a.id === mediaSelAccountId)) mediaSelAccountId = svcAccounts.length ? svcAccounts[0].id : '';
  const cards = MEDIA_SERVICES.map((c) => {
    const s = mediaSvcOf(c);
    const n = s ? accounts.filter((a) => a.serviceId === s.id).length : 0;
    return '<button type="button" class="media-svc-card' + (c.name === cat.name ? ' active' : '') + '" data-media-act="pick-service" data-name="' + esc(c.name) + '">'
      + '<span class="logo-tile">' + mediaLogoHTML(c) + '</span><span class="media-svc-text"><b>' + esc(c.name) + '</b>'
      + '<span>' + (s ? (n ? n + ' akun' : 'Belum ada akun') : 'Layanan belum ditambahkan') + ' · ' + esc(c.kind) + '</span></span></button>';
  }).join('');
  let accountBit = '';
  if (!svc) {
    accountBit = '<div class="prov-note">Layanan <b>' + esc(cat.name) + '</b> belum ada di AkunHub. Tambahkan dulu, lalu buat akunnya dan login di halaman resminya di dalam aplikasi.</div>'
      + '<button type="button" class="prov-add-btn" data-media-act="add-service" data-name="' + esc(cat.name) + '">Tambahkan ' + esc(cat.name) + ' + Buat Akun</button>';
  } else if (!svcAccounts.length) {
    accountBit = '<div class="prov-note">Belum ada akun <b>' + esc(cat.name) + '</b> di AkunHub. Buat akunnya, lalu login di halaman resmi ' + esc(cat.name) + ' di dalam aplikasi (sesi terpisah per akun).</div>'
      + '<button type="button" class="prov-add-btn" data-media-act="add-account" data-name="' + esc(cat.name) + '">+ Tambah Akun ' + esc(cat.name) + '</button>';
  } else {
    accountBit = '<div class="media-form-row"><label>Akun tujuan<select id="renderAccount">'
      + svcAccounts.map((a) => '<option value="' + esc(a.id) + '"' + (a.id === mediaSelAccountId ? ' selected' : '') + '>' + esc(a.name) + '</option>').join('')
      + '</select></label>'
      + '<button type="button" class="prov-btn" data-media-act="open-account">Buka Akun</button></div>';
  }
  const prefillPrompt = mediaPrefill && mediaPrefill.prompt ? mediaPrefill.prompt : '';
  /* Jaga isi form saat halaman digambar ulang (mis. log pembantu):
   * prompt/rasio/durasi/gaya yang sudah diketik tidak boleh hilang. */
  const keep = {
    prompt: ($('#renderPrompt') || {}).value || '',
    ratio: ($('#renderRatio') || {}).value || '',
    duration: ($('#renderDuration') || {}).value || '',
    style: ($('#renderStyle') || {}).value || '',
  };
  el.innerHTML = mediaHead('Render Video', 'Render lewat akun layanan video kamu yang sudah login — AkunHub mengisi prompt dan menekan generate di akun itu.')
    + '<div class="prov-note"><b>Jujur:</b> AkunHub tidak punya model video sendiri. Yang me-render adalah <b>Flow/Veo, Kling, Runway, CapCut</b> (atau Suno/ElevenLabs untuk audio) lewat akunmu, memakai kuota/kredit akun itu. Pekerjaan tercatat di <b>Render Tracker</b>; status hanya dari pengamatan nyata, tanpa persen karangan.</div>'
    + '<div class="media-svc-grid">' + cards + '</div>'
    + '<div class="prov-note">' + esc(cat.note) + '</div>'
    + accountBit
    /* Revisi v1.1.60 (user 06:36): Render langsung kotak
     * Prompt render di bawah — tanpa robot, tanpa chip contoh. */
    + '<div class="media-form"><label>Prompt render<textarea id="renderPrompt" rows="2" placeholder="cth. Diorama miniatur pasar pagi, kamera melayang pelan di atas lapak sayur, cahaya matahari pagi hangat, gaya sinematik">' + esc(prefillPrompt || keep.prompt) + '</textarea></label>'
    + '<div class="media-form-row"><label>Rasio<select id="renderRatio"><option value="">Bawaan layanan</option><option>16:9</option><option>9:16</option><option>1:1</option><option>4:3</option><option>3:4</option></select></label>'
    + '<label>Durasi<select id="renderDuration"><option value="">Bawaan layanan</option><option>5 detik</option><option>8 detik</option><option>10 detik</option><option>15 detik</option><option>30 detik</option></select></label>'
    + '<label>Gaya<input type="text" id="renderStyle" placeholder="cth. diorama miniatur, sinematik" /></label></div>'
    + '<p class="field-note">Rasio/durasi/gaya ditulis sebagai petunjuk di prompt; pengaturan asli di UI layanan tetap milik layanan — periksa di tab akun bila perlu diubah persis.</p>'
    + '<div class="prov-add-row"><button type="button" class="prov-add-btn" data-media-act="send-render"' + (svcAccounts.length ? '' : ' disabled') + '>Kirim Render ke Akun Ini</button></div></div>'
    + helperPanelHTML('render');
  if (keep.ratio) $('#renderRatio').value = keep.ratio;
  if (keep.duration) $('#renderDuration').value = keep.duration;
  if (keep.style) $('#renderStyle').value = keep.style;
  bindCustomLogoFallbacks();
}
async function sendRenderJob({ cat, account, prompt, ratio, duration, style, projectId, sceneId }) {
  const svc = mediaSvcOf(cat);
  if (!svc || !account) { toast('Pilih layanan dan akunnya dulu.'); return null; }
  const job = {
    id: 'job-' + Date.now() + '-' + Math.random().toString(36).slice(2, 7),
    serviceName: cat.name, serviceId: svc.id, accountId: account.id, accountName: account.name,
    prompt, ratio: ratio || '', duration: duration || '', style: style || '',
    projectId: projectId || '', sceneId: sceneId || '',
    status: 'mengirim', note: '', baselineMedia: 0, vaultId: '',
    createdAt: new Date().toISOString(), updatedAt: new Date().toISOString(),
  };
  renderJobs = [job, ...renderJobs];
  await persist();
  logEvent('Render dikirim: ' + cat.name + ' / ' + account.name);
  mediaRerender();
  const r = await window.istana.mediaSendRender({
    serviceId: svc.id, accountId: account.id, name: account.name, serviceName: cat.name,
    url: accountUrl(account), proxy: effectiveProxyOf(account),
    prompt, ratio: job.ratio, duration: job.duration, style: job.style,
  }).catch((e) => ({ ok: false, error: e.message }));
  job.baselineMedia = r && r.baselineMedia ? r.baselineMedia : 0;
  job.updatedAt = new Date().toISOString();
  if (r && r.ok && r.sent) { job.status = 'terkirim'; job.note = r.note || 'Prompt diisi dan tombol generate diklik.'; }
  else if (r && r.ok) { job.status = 'manual'; job.note = r.note || 'Prompt terisi; tekan generate sendiri di tab akun.'; }
  else { job.status = 'gagal'; job.note = (r && r.error) || 'Gagal mengirim prompt render.'; }
  await persist();
  if (job.status === 'gagal' && typeof notifyEvent === 'function') notifyEvent('render', 'Render gagal dikirim', cat.name + ' / ' + account.name + ': ' + job.note, 'tracker');
  toast(job.status === 'terkirim' ? 'Render terkirim ke ' + cat.name + ' — pantau di Render Tracker.'
    : job.status === 'manual' ? 'Prompt terisi di tab akun — tekan generate sendiri di sana.'
      : 'Render gagal dikirim: ' + job.note);
  mediaRerender();
  return job;
}

/* ---------------- Studio ---------------- */
function studioSceneStatus(scene) {
  const job = renderJobs.find((j) => j.id === scene.jobId);
  if (!job) return '<span class="media-status st-manual">Belum dirender</span>';
  return mediaJobStatusHTML(job);
}
function renderStudioPage() {
  const el = $('#page-studio');
  if (!el) return;
  const editing = studioProjects.find((p) => p.id === studioEditingId) || null;
  const list = studioProjects.length ? studioProjects.map((p) => {
    const cat = MEDIA_SERVICES.find((c) => c.name === p.serviceName) || MEDIA_SERVICES[0];
    const scenes = (p.scenes || []).map((sc, i) =>
      '<div class="media-scene"><span class="media-scene-no">' + (i + 1) + '</span><span class="media-scene-text">' + esc(sc.text) + '</span>'
      + studioSceneStatus(sc)
      + '<button type="button" class="prov-btn" data-media-act="scene-to-render" data-project="' + esc(p.id) + '" data-scene="' + esc(sc.id) + '">Ke Render Video</button>'
      + '<button type="button" class="prov-btn primary" data-media-act="scene-send" data-project="' + esc(p.id) + '" data-scene="' + esc(sc.id) + '">Kirim Render</button></div>').join('');
    return '<div class="media-project"><div class="media-project-head"><span class="logo-tile">' + mediaLogoHTML(cat) + '</span>'
      + '<div class="media-project-title"><b>' + esc(p.title) + '</b><span>' + esc(p.serviceName) + ' · ' + (p.scenes || []).length + ' adegan · diubah ' + esc(fmtLast(p.updatedAt)) + '</span></div>'
      + '<button type="button" class="prov-btn" data-media-act="project-edit" data-id="' + esc(p.id) + '">Edit</button>'
      + '<button type="button" class="prov-btn danger" data-media-act="project-delete" data-id="' + esc(p.id) + '">Hapus</button></div>'
      + (p.prompt ? '<div class="media-project-prompt">' + esc(p.prompt) + '</div>' : '')
      + (scenes || '<div class="prov-empty">Belum ada adegan — edit proyek atau minta pembantu memecah ceritanya.</div>')
      + '</div>';
  }).join('') : '<div class="prov-empty">Belum ada proyek. Buat proyek pertamamu di bawah — judul, ide/prompt, layanan tujuan, dan daftar adegan tersimpan lokal di aplikasi.</div>';
  const svcOptions = MEDIA_SERVICES.map((c) => '<option value="' + esc(c.name) + '"' + (editing && editing.serviceName === c.name ? ' selected' : '') + '>' + esc(c.name) + '</option>').join('');
  const keepStudio = {
    title: ($('#studioTitle') || {}).value,
    prompt: ($('#studioPrompt') || {}).value,
    scenes: ($('#studioScenes') || {}).value,
    service: ($('#studioService') || {}).value,
  };
  el.innerHTML = mediaHead('Studio', 'Ruang kerja proyek video — proyek, prompt, dan adegan tersimpan lokal; kirim adegan ke Render Video kapan saja.')
    + list
    + '<div class="prov-section"><h3 class="prov-section-title">' + (editing ? 'Edit Proyek' : 'Proyek Baru') + '</h3>'
    + '<div class="media-form"><label>Judul proyek<input type="text" id="studioTitle" placeholder="cth. Pasar Pagi Diorama" value="' + esc(keepStudio.title != null ? keepStudio.title : (editing ? editing.title : '')) + '" /></label>'
    + '<label>Ide / prompt utama<textarea id="studioPrompt" rows="3" placeholder="cth. Cerita diorama miniatur pasar pagi dari subuh sampai ramai">' + esc(keepStudio.prompt != null ? keepStudio.prompt : (editing ? editing.prompt : '')) + '</textarea></label>'
    + '<div class="media-form-row"><label>Layanan render tujuan<select id="studioService">' + svcOptions + '</select></label></div>'
    + '<label>Daftar adegan (satu adegan per baris)<textarea id="studioScenes" rows="5" placeholder="Adegan 1: ...&#10;Adegan 2: ...">' + esc(keepStudio.scenes != null ? keepStudio.scenes : (editing ? (editing.scenes || []).map((s) => s.text).join('\n') : '')) + '</textarea></label>'
    + '<div class="prov-add-row">'
    + (editing ? '<button type="button" class="prov-btn" data-media-act="project-cancel">Batal Edit</button>' : '')
    + '<button type="button" class="prov-add-btn" data-media-act="project-save">' + (editing ? 'Simpan Perubahan' : '+ Buat Proyek') + '</button></div></div></div>'
    + helperPanelHTML('studio');
  if (keepStudio.service) $('#studioService').value = keepStudio.service;
  bindCustomLogoFallbacks();
}
async function studioSaveProject() {
  const title = ($('#studioTitle') || {}).value ? $('#studioTitle').value.trim() : '';
  if (!title) { toast('Judul proyek wajib diisi.'); return; }
  const prompt = $('#studioPrompt').value.trim();
  const serviceName = $('#studioService').value;
  const lines = $('#studioScenes').value.split('\n').map((x) => x.trim()).filter(Boolean);
  const now = new Date().toISOString();
  if (studioEditingId) {
    const p = studioProjects.find((x) => x.id === studioEditingId);
    if (!p) return;
    const old = p.scenes || [];
    p.title = title; p.prompt = prompt; p.serviceName = serviceName; p.updatedAt = now;
    p.scenes = lines.map((text, i) => ({ id: old[i] ? old[i].id : 'scene-' + Date.now() + '-' + i, text, jobId: old[i] && old[i].text === text ? old[i].jobId : '' }));
    studioEditingId = '';
    toast('Proyek "' + title + '" disimpan.');
  } else {
    studioProjects = [{
      id: 'proj-' + Date.now(), title, prompt, serviceName, accountId: '',
      scenes: lines.map((text, i) => ({ id: 'scene-' + Date.now() + '-' + i, text, jobId: '' })),
      createdAt: now, updatedAt: now,
    }, ...studioProjects];
    toast('Proyek "' + title + '" dibuat.');
  }
  await persist();
  renderStudioPage();
}

/* ---------------- Media Vault ---------------- */
function renderVaultPage() {
  const el = $('#page-vault');
  if (!el) return;
  const q = vaultQuery.toLowerCase();
  const rows = mediaVault.filter((v) =>
    (vaultFilter === 'semua' || v.source === vaultFilter)
    && (!q || (v.name + ' ' + v.serviceName + ' ' + v.accountName).toLowerCase().includes(q)));
  const list = rows.length ? '<table class="prov-table"><thead><tr><th>File</th><th>Layanan / Akun</th><th>Sumber</th><th>Ukuran</th><th>Tanggal</th><th></th></tr></thead><tbody>'
    + rows.map((v) => {
      const cat = MEDIA_SERVICES.find((c) => c.name === v.serviceName);
      const logo = cat ? '<span class="logo-tile sm">' + mediaLogoHTML(cat) + '</span> ' : '';
      const missing = vaultMissing[v.path];
      return '<tr><td><b>' + esc(v.name) + '</b>' + (missing ? ' <span class="media-status st-gagal">File tidak ditemukan</span>' : '')
        + '<div class="mono">' + esc(v.path) + '</div></td>'
        + '<td>' + logo + esc(v.serviceName || '—') + (v.accountName ? '<div>' + esc(v.accountName) + '</div>' : '') + '</td>'
        + '<td>' + esc(v.source) + '</td><td>' + esc(fmtSize(v.size)) + '</td><td>' + esc(fmtLast(v.addedAt)) + '</td>'
        + '<td class="media-row-actions"><button type="button" class="prov-btn" data-media-act="vault-open" data-id="' + esc(v.id) + '">Buka File</button>'
        + '<button type="button" class="prov-btn" data-media-act="vault-folder" data-id="' + esc(v.id) + '">Buka Folder</button>'
        + '<button type="button" class="prov-btn danger" data-media-act="vault-delete" data-id="' + esc(v.id) + '">Hapus Catatan</button></td></tr>';
    }).join('') + '</tbody></table>'
    : '<div class="prov-empty">Belum ada media tercatat' + (q || vaultFilter !== 'semua' ? ' yang cocok dengan pencarian/filter' : '') + '. Unduh hasil render dari tab akun — file masuk folder Media Vault aplikasi dan tercatat otomatis di sini — atau tambahkan file manual.</div>';
  el.innerHTML = mediaHead('Media Vault', 'Galeri hasil media lokal — unduhan dari tab akun tercatat otomatis, file manual bisa ditambahkan.')
    + '<div class="prov-note">Unduhan dari tab akun disimpan ke folder Media Vault aplikasi' + (vaultDirShown ? ' (<span class="mono">' + esc(vaultDirShown) + '</span>)' : '') + ' dan tercatat otomatis dengan layanan+akun asalnya. <b>Hapus Catatan</b> hanya menghapus catatan di sini, file di disk tidak disentuh. Jujur: file yang kamu pindah/hapus di luar aplikasi akan ditandai <b>File tidak ditemukan</b> setelah diperiksa.</div>'
    + '<div class="media-form-row"><label>Cari<input type="search" id="vaultSearch" placeholder="Nama file / layanan / akun" value="' + esc(vaultQuery) + '" /></label>'
    + '<label>Sumber<select id="vaultFilter"><option value="semua"' + (vaultFilter === 'semua' ? ' selected' : '') + '>Semua</option>'
    + '<option value="unduhan"' + (vaultFilter === 'unduhan' ? ' selected' : '') + '>Unduhan akun</option>'
    + '<option value="render"' + (vaultFilter === 'render' ? ' selected' : '') + '>Hasil render</option>'
    + '<option value="manual"' + (vaultFilter === 'manual' ? ' selected' : '') + '>Manual</option></select></label>'
    + '<button type="button" class="prov-btn" data-media-act="vault-check">Periksa Keberadaan File</button>'
    + '<button type="button" class="prov-add-btn" data-media-act="vault-add">+ Tambah File Manual</button></div>'
    + list;
  bindCustomLogoFallbacks();
  const search = $('#vaultSearch');
  if (search) search.addEventListener('input', () => { vaultQuery = search.value; const pos = search.selectionStart; renderVaultPage(); const s2 = $('#vaultSearch'); if (s2) { s2.focus(); s2.setSelectionRange(pos, pos); } });
  const filter = $('#vaultFilter');
  if (filter) filter.addEventListener('change', () => { vaultFilter = filter.value; renderVaultPage(); });
  if (!vaultDirShown && window.istana.mediaVaultDir) {
    window.istana.mediaVaultDir().then((r) => { if (r && r.ok) { vaultDirShown = r.vaultDir; if (homePage === 'vault') renderVaultPage(); } }).catch(() => {});
  }
}

/* ---------------- Render Tracker ---------------- */
function renderTrackerPage() {
  const el = $('#page-tracker');
  if (!el) return;
  const list = renderJobs.length ? renderJobs.map((job) => {
    const cat = MEDIA_SERVICES.find((c) => c.name === job.serviceName) || { name: job.serviceName || 'Render', slug: null, serviceId: job.serviceId };
    const vault = mediaVault.find((v) => v.id === job.vaultId);
    return '<div class="media-job"><div class="media-job-head"><span class="logo-tile">' + mediaLogoHTML(cat) + '</span>'
      + '<div class="media-project-title"><b>' + esc(job.serviceName || 'Render') + ' — ' + esc(job.accountName || '') + '</b>'
      + '<span>Dikirim ' + esc(fmtLast(job.createdAt)) + (job.ratio ? ' · ' + esc(job.ratio) : '') + (job.duration ? ' · ' + esc(job.duration) : '') + (job.style ? ' · ' + esc(job.style) : '') + '</span></div>'
      + mediaJobStatusHTML(job) + '</div>'
      + '<div class="media-job-prompt">' + esc(job.prompt) + '</div>'
      + (job.note ? '<div class="media-job-note">' + esc(job.note) + '</div>' : '')
      + (vault ? '<div class="media-job-note">Hasil: <b>' + esc(vault.name) + '</b> (' + esc(fmtSize(vault.size)) + ') — ada di Media Vault.</div>' : '')
      + '<div class="media-row-actions">'
      + '<button type="button" class="prov-btn" data-media-act="job-open" data-id="' + esc(job.id) + '">Buka Akun</button>'
      + '<button type="button" class="prov-btn" data-media-act="job-probe" data-id="' + esc(job.id) + '">Cek Status di Halaman Akun</button>'
      + '<button type="button" class="prov-btn primary" data-media-act="job-done" data-id="' + esc(job.id) + '">Tandai Selesai + Tautkan File</button>'
      + '<button type="button" class="prov-btn" data-media-act="job-fail" data-id="' + esc(job.id) + '">Tandai Gagal</button>'
      + '<button type="button" class="prov-btn danger" data-media-act="job-delete" data-id="' + esc(job.id) + '">Hapus</button>'
      + '</div></div>';
  }).join('') : '<div class="prov-empty">Belum ada pekerjaan render. Kirim render pertama dari menu Render Video atau adegan di Studio.</div>';
  el.innerHTML = mediaHead('Render Tracker', 'Daftar pekerjaan render — status jujur dari pengamatan nyata, tanpa persen karangan.')
    + '<div class="prov-note"><b>Cek Status</b> membaca halaman akun yang sedang terbuka (indikator generate, elemen hasil, tombol unduh). Kalau hasil sudah jadi, unduh dari tab akun (otomatis masuk Media Vault) atau <b>Tandai Selesai + Tautkan File</b> untuk menautkan file hasilmu.</div>'
    + list;
  bindCustomLogoFallbacks();
}
async function trackerProbe(job) {
  const r = await window.istana.mediaProbeAccount({ serviceId: job.serviceId, accountId: job.accountId }).catch((e) => ({ ok: false, error: e.message }));
  if (!r || !r.ok) { toast((r && r.error) || 'Gagal memeriksa halaman akun.'); return; }
  job.updatedAt = new Date().toISOString();
  if (r.generating) {
    job.status = 'menunggu';
    job.note = 'Teramati di halaman akun: masih generate/render. Belum ada hasil final yang bisa dipastikan.';
  } else if (r.mediaCount > (job.baselineMedia || 0)) {
    job.note = 'Teramati elemen hasil baru di halaman akun (' + r.mediaCount + ' media, sebelumnya ' + (job.baselineMedia || 0) + ')' + (r.downloadBtn ? ' dan ada tombol unduh' : '') + '. Unduh hasilnya dari tab akun, atau Tandai Selesai + Tautkan File.';
    if (job.status === 'mengirim' || job.status === 'menunggu') job.status = 'terkirim';
  } else {
    job.note = 'Di halaman akun belum teramati indikator generate maupun elemen hasil baru. Periksa tab akun — mungkin masih antre di layanan, atau perlu langkah manual.';
  }
  await persist();
  toast('Status ' + job.serviceName + ' diperbarui dari pengamatan halaman akun.');
  mediaRerender();
}

/* ---------------- Aksi ---------------- */
document.addEventListener('click', async (e) => {
  const el = e.target.closest('[data-media-act]');
  if (!el) return;
  const act = el.dataset.mediaAct;
  if (act === 'pick-service') { mediaSelService = el.dataset.name; mediaSelAccountId = ''; renderRenderPage(); }
  else if (act === 'add-service') {
    const cat = MEDIA_SERVICES.find((c) => c.name === el.dataset.name);
    if (!cat) return;
    let svc = mediaSvcOf(cat);
    if (!svc) {
      const id = window.presetServiceId ? window.presetServiceId(cat.name) : cat.name.toLowerCase().replace(/[^a-z0-9]+/g, '-');
      customServices.push({ id, name: cat.name, url: cat.url, tab: 'ai', slug: cat.slug, logo: '', logoUrl: '', custom: true });
      mergeServices();
      await persist();
      svc = svcById(id);
      logEvent('Layanan ditambahkan dari Render Video: ' + cat.name);
    }
    if (svc) openModal({ mode: 'add', service: svc });
  } else if (act === 'add-account') {
    const cat = MEDIA_SERVICES.find((c) => c.name === el.dataset.name);
    const svc = cat ? mediaSvcOf(cat) : null;
    if (svc) openModal({ mode: 'add', service: svc });
  } else if (act === 'open-account') {
    const acc = accounts.find((a) => a.id === mediaSelAccountId);
    if (acc) openAccount(acc);
  } else if (act === 'send-render') {
    const cat = MEDIA_SERVICES.find((c) => c.name === mediaSelService) || MEDIA_SERVICES[0];
    const accountId = ($('#renderAccount') || {}).value || mediaSelAccountId;
    const account = accounts.find((a) => a.id === accountId);
    const prompt = $('#renderPrompt').value.trim();
    if (!prompt) { toast('Tulis prompt render-nya dulu.'); return; }
    if (!account) { toast('Belum ada akun ' + cat.name + ' — tambahkan dulu.'); return; }
    const job = await sendRenderJob({
      cat, account, prompt,
      ratio: $('#renderRatio').value, duration: $('#renderDuration').value, style: $('#renderStyle').value.trim(),
      projectId: mediaPrefill ? mediaPrefill.projectId : '', sceneId: mediaPrefill ? mediaPrefill.sceneId : '',
    });
    if (job && mediaPrefill && mediaPrefill.sceneId) {
      const proj = studioProjects.find((p) => p.id === mediaPrefill.projectId);
      const scene = proj ? (proj.scenes || []).find((s) => s.id === mediaPrefill.sceneId) : null;
      if (scene) { scene.jobId = job.id; await persist(); }
      mediaPrefill = null;
    }
    if (job) showHomePage('tracker');
  } else if (act === 'helper-mode') { helperMode = el.dataset.mode; mediaRerender(); }
  else if (act === 'helper-stop') { helperStop = true; groupCancelRun(helperCtx); if (helperCtx) helperCtx.superseded = true; helperCtx = null; helperRunning = false; mediaRerender(); }
  else if (act === 'helper-run') {
    const context = el.dataset.context;
    const task = ($('#helperTask-' + context) || {}).value || 'prompt';
    const baseText = context === 'studio'
      ? (($('#studioPrompt') || {}).value || '') + '\n' + (($('#studioScenes') || {}).value || '')
      : (($('#renderPrompt') || {}).value || '');
    await helperRun(task, baseText.trim(), context, (text) => {
      if (context === 'render' && task === 'prompt') { const box = $('#renderPrompt'); if (box) box.value = text; }
      if (context === 'studio' && task === 'scenes') { const box = $('#studioScenes'); if (box) box.value = text.split('\n').map((x) => x.replace(/^\s*(?:[-*•]|\d+[.)])\s*/, '').trim()).filter(Boolean).join('\n'); }
      if (context === 'studio' && (task === 'prompt' || task === 'script')) { const box = $('#studioPrompt'); if (box) box.value = text; }
    });
  } else if (act === 'project-save') { await studioSaveProject(); }
  else if (act === 'project-edit') { studioEditingId = el.dataset.id; renderStudioPage(); }
  else if (act === 'project-cancel') { studioEditingId = ''; renderStudioPage(); }
  else if (act === 'project-delete') {
    const p = studioProjects.find((x) => x.id === el.dataset.id);
    if (!p) return;
    const ok = await window.istana.confirm('Hapus proyek "' + p.title + '"? Pekerjaan render dan file hasil tidak ikut terhapus.');
    if (!ok || !ok.confirmed) return;
    studioProjects = studioProjects.filter((x) => x.id !== p.id);
    if (studioEditingId === p.id) studioEditingId = '';
    await persist();
    renderStudioPage();
  } else if (act === 'scene-to-render' || act === 'scene-send') {
    const proj = studioProjects.find((p) => p.id === el.dataset.project);
    const scene = proj ? (proj.scenes || []).find((s) => s.id === el.dataset.scene) : null;
    if (!proj || !scene) return;
    mediaSelService = proj.serviceName;
    if (act === 'scene-to-render') {
      mediaPrefill = { prompt: scene.text, projectId: proj.id, sceneId: scene.id };
      showHomePage('render');
    } else {
      const cat = MEDIA_SERVICES.find((c) => c.name === proj.serviceName) || MEDIA_SERVICES[0];
      const svc = mediaSvcOf(cat);
      const account = svc ? accounts.find((a) => a.serviceId === svc.id) : null;
      if (!account) { toast('Belum ada akun ' + cat.name + ' — tambahkan dulu di Render Video.'); mediaPrefill = { prompt: scene.text, projectId: proj.id, sceneId: scene.id }; showHomePage('render'); return; }
      const job = await sendRenderJob({ cat, account, prompt: scene.text, projectId: proj.id, sceneId: scene.id });
      if (job) { scene.jobId = job.id; proj.updatedAt = new Date().toISOString(); await persist(); }
      showHomePage('tracker');
    }
  } else if (act === 'vault-add') {
    const r = await window.istana.mediaPickFiles().catch((err) => ({ ok: false, error: err.message }));
    if (!r || !r.ok) { if (r && r.error) toast(r.error); return; }
    for (const f of r.files) {
      if (mediaVault.some((v) => v.path === f.path)) continue;
      mediaVault.unshift({ id: 'vault-' + Date.now() + '-' + Math.random().toString(36).slice(2, 7), name: f.name, path: f.path, size: f.size, serviceName: '', accountName: '', source: 'manual', jobId: '', addedAt: new Date().toISOString() });
    }
    await persist();
    toast(r.files.length + ' file ditambahkan ke Media Vault.');
    renderVaultPage();
  } else if (act === 'vault-check') {
    const r = await window.istana.mediaCheckFiles({ paths: mediaVault.map((v) => v.path) }).catch(() => null);
    if (r && r.ok) {
      vaultMissing = {};
      let missing = 0;
      for (const v of mediaVault) {
        const res = r.results[v.path];
        if (!res || !res.exists) { vaultMissing[v.path] = true; missing += 1; }
        else if (res.size) v.size = res.size;
      }
      vaultDirShown = r.vaultDir || vaultDirShown;
      await persist();
      toast(missing ? missing + ' file tidak ditemukan di disk.' : 'Semua file Media Vault ada di disk.');
    }
    renderVaultPage();
  } else if (act === 'vault-open' || act === 'vault-folder') {
    const v = mediaVault.find((x) => x.id === el.dataset.id);
    if (!v) return;
    const r = act === 'vault-open'
      ? await window.istana.mediaOpenPath({ path: v.path }).catch((err) => ({ ok: false, error: err.message }))
      : await window.istana.mediaShowInFolder({ path: v.path }).catch((err) => ({ ok: false, error: err.message }));
    if (!r || !r.ok) { vaultMissing[v.path] = true; toast((r && r.error) || 'Gagal membuka file.'); renderVaultPage(); }
  } else if (act === 'vault-delete') {
    const v = mediaVault.find((x) => x.id === el.dataset.id);
    if (!v) return;
    const ok = await window.istana.confirm('Hapus catatan "' + v.name + '" dari Media Vault? File di disk tidak dihapus.');
    if (!ok || !ok.confirmed) return;
    mediaVault = mediaVault.filter((x) => x.id !== v.id);
    await persist();
    renderVaultPage();
  } else if (act === 'job-open') {
    const job = renderJobs.find((j) => j.id === el.dataset.id);
    const acc = job ? accounts.find((a) => a.id === job.accountId) : null;
    if (acc) openAccount(acc); else toast('Akun pekerjaan ini sudah tidak ada.');
  } else if (act === 'job-probe') {
    const job = renderJobs.find((j) => j.id === el.dataset.id);
    if (job) await trackerProbe(job);
  } else if (act === 'job-done') {
    const job = renderJobs.find((j) => j.id === el.dataset.id);
    if (!job) return;
    const r = await window.istana.mediaPickFiles().catch(() => null);
    if (r && r.ok && r.files.length) {
      const f = r.files[0];
      let entry = mediaVault.find((v) => v.path === f.path);
      if (!entry) {
        entry = { id: 'vault-' + Date.now(), name: f.name, path: f.path, size: f.size, serviceName: job.serviceName, accountName: job.accountName, source: 'render', jobId: job.id, addedAt: new Date().toISOString() };
        mediaVault.unshift(entry);
      }
      job.vaultId = entry.id;
      job.status = 'selesai';
      job.note = 'Ditandai selesai oleh user, file hasil tertaut di Media Vault: ' + f.name;
    } else {
      const ok = await window.istana.confirm('Tandai pekerjaan ini selesai tanpa menautkan file hasil?');
      if (!ok || !ok.confirmed) return;
      job.status = 'selesai';
      job.note = 'Ditandai selesai oleh user (tanpa file tertaut).';
    }
    job.updatedAt = new Date().toISOString();
    await persist();
    if (typeof notifyEvent === 'function') notifyEvent('render', 'Render selesai', job.serviceName + ' / ' + job.accountName + ' ditandai selesai' + (job.vaultId ? ' dan file hasilnya tertaut di Media Vault.' : '.'), 'tracker');
    mediaRerender();
  } else if (act === 'job-fail') {
    const job = renderJobs.find((j) => j.id === el.dataset.id);
    if (!job) return;
    job.status = 'gagal';
    job.note = 'Ditandai gagal oleh user.';
    job.updatedAt = new Date().toISOString();
    await persist();
    if (typeof notifyEvent === 'function') notifyEvent('render', 'Render gagal', job.serviceName + ' / ' + job.accountName + ' ditandai gagal.', 'tracker');
    mediaRerender();
  } else if (act === 'job-delete') {
    const job = renderJobs.find((j) => j.id === el.dataset.id);
    if (!job) return;
    const ok = await window.istana.confirm('Hapus catatan pekerjaan render ini? File hasil di Media Vault tidak ikut terhapus.');
    if (!ok || !ok.confirmed) return;
    renderJobs = renderJobs.filter((j) => j.id !== job.id);
    await persist();
    mediaRerender();
  }
});
document.addEventListener('change', (e) => {
  const cb = e.target.closest('[data-helper-personal]');
  if (cb) { if (cb.checked) helperPersonal.add(cb.dataset.helperPersonal); else helperPersonal.delete(cb.dataset.helperPersonal); }
  if (e.target.id === 'renderAccount') mediaSelAccountId = e.target.value;
});

/* v1.3.0 panel unduhan seperti Chrome: progres, lokasi, buka folder. */
function downloadPanel(d){
  let el=document.getElementById('downloadPanel');
  if(!el){ el=document.createElement('div'); el.id='downloadPanel'; el.style.cssText='position:fixed;right:16px;bottom:16px;z-index:9999;background:#141414;border:1px solid #2dd4bf;border-radius:12px;padding:12px 14px;color:#fff;max-width:420px;font-size:13px;box-shadow:0 8px 30px rgba(0,0,0,.6)'; document.body.appendChild(el); }
  const pct=d.state==='completed'?100:(d.percent||0);
  el.innerHTML='<b>⬇ '+esc(d.filename||'Unduhan')+'</b><div style="height:8px;background:#262626;border-radius:4px;margin:8px 0"><div style="height:8px;width:'+pct+'%;background:#2dd4bf;border-radius:4px"></div></div><div>'+pct+'% — '+esc(d.state||'')+'</div>'+(d.path?'<div style="opacity:.8;word-break:break-all;margin:6px 0">Tersimpan di: '+esc(d.path)+'</div><button id="dlOpenFolder" style="background:#14b8a6;border:0;border-radius:8px;padding:6px 12px;cursor:pointer">Buka folder</button> <button id="dlClose" style="background:#262626;color:#fff;border:0;border-radius:8px;padding:6px 12px;cursor:pointer">Tutup</button>':'');
  const b=document.getElementById('dlOpenFolder'); if(b) b.onclick=()=>window.istana.mediaShowInFolder({path:d.path});
  const c=document.getElementById('dlClose'); if(c) c.onclick=()=>el.remove();
}
window.__akunhubDownloadProgress=(d)=>downloadPanel(d);
if(window.istana&&window.istana.onDownloadProgress) window.istana.onDownloadProgress(window.__akunhubDownloadProgress);
/* Unduhan dari tab akun selesai -> catat otomatis ke Media Vault. */
window.__akunhubDownloadDone = async (d) => {
    if (!d || d.state !== 'completed' || !d.path) {
      if (d && d.state && d.state !== 'completed') toast('Unduhan ' + (d.filename || '') + ' tidak selesai (' + d.state + ').');
      return;
    }
    const svc = d.serviceId ? svcById(d.serviceId) : null;
    if (!mediaVault.some((v) => v.path === d.path)) {
      mediaVault.unshift({
        id: 'vault-' + Date.now() + '-' + Math.random().toString(36).slice(2, 7),
        name: d.filename, path: d.path, size: d.size || 0,
        serviceName: svc ? svc.name : '', accountName: d.accountName || '',
        source: 'unduhan', jobId: '', addedAt: new Date().toISOString(),
      });
      await persist();
    }
    logEvent('Unduhan masuk Media Vault: ' + d.filename);
    if (typeof notifyEvent === 'function') notifyEvent('vault', 'Unduhan masuk Media Vault', d.filename + (d.accountName ? ' dari ' + d.accountName : '') + (svc ? ' (' + svc.name + ')' : '') + '.', 'vault');
    downloadPanel({filename:d.filename,state:'completed',percent:100,path:d.path}); toast('"' + d.filename + '" tersimpan di ' + d.path);
    if (homePage === 'vault') renderVaultPage();
};
if (window.istana && window.istana.onDownloadDone) window.istana.onDownloadDone(window.__akunhubDownloadDone);
