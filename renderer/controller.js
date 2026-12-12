'use strict';
/* Pengendali Pusat (v1.1.62 visual mockup; fungsi v1.1.61) — mockup disetujui user
 * 2026-12-12 06:50: lingkar pengendali di tengah, kartu
 * Group Room / AI Agent / Render Video / Otomasi n8n / Kuota /
 * Email / Skill terhubung di sekelilingnya, kotak perintah di
 * bawah, status tugas berjalan. Angka mockup TIDAK dipakai:
 * semua status kartu dari store asli (jumlah akun/agent/
 * otomasi aktif/render berjalan), kuota jujur tidak terbaca
 * tanpa API key, Skill jujur belum ada Pusat Skill.
 *
 * Satu perintah -> pengendali membagi kerja NYATA:
 * Group Room (semua AI, dispatch seketika + parsial mengalir
 * jalur v1.1.60 + failover), Render Video (job tercatat di
 * Tracker), medsos/email lewat Menu Perintah akun itu sendiri,
 * otomasi n8n jadi kartu otomasi, Catatan/Tugas tersimpan.
 * Rencana langkah tampil sebelum jalan (saat mengetik) dan
 * progres tiap langkah hidup saat berjalan. Gerbang
 * persetujuan: posting/kirim email/beli TIDAK PERNAH otomatis
 * — langkahnya berhenti sebagai PARTIAL + Buka Akun.
 * controllerRuns dideklarasikan di renderer.js (urutan muat). */

const controllerState = { text: '', mode: 'semua', running: false, runId: '' };
let controllerCtx = null; /* {stopped, groupCtx} run yang berjalan */

const CONTROLLER_EXAMPLES = [
  'Buatkan video pasar pagi, captionnya, lalu jadwalkan posting jam 19.00',
  'Ringkas email hari ini dan simpan ke Catatan',
  'Buat otomasi: tiap email baru masuk, ringkas pakai Gemini',
  'Riset tren konten hari ini, buatkan caption dan tugas tindak lanjutnya',
];
const CONTROLLER_STEP_LABEL = {
  queued: 'Siap jalan', running: 'Berjalan…', done: 'Selesai',
  partial: 'Sebagian', failed: 'Gagal', stopped: 'Dihentikan',
};

/* ---------------- Rencana langkah (deterministik, jujur) ----------------
 * Pengendali lokal membagi perintah berdasarkan isi perintahnya;
 * bukan AI palsu yang mengaku berpikir. Langkah yang tidak
 * disebut perintah tidak dibuat-buat. */
function controllerPlan(text) {
  const t = ' ' + String(text || '').toLowerCase() + ' ';
  const steps = [];
  const video = /(video|render|animasi|diorama|klip|reels)/.test(t);
  const social = /(caption|hashtag|posting|postingan|\bpost\b|instagram|threads|facebook|tiktok|medsos|media sosial|komentar|dm\b)/.test(t);
  const email = /(email|gmail|outlook|proton|inbox)/.test(t);
  const automation = /(otomasi|n8n|setiap hari|tiap hari|tiap email|setiap email|harian)/.test(t);
  const task = /(tugas|ingatkan|pengingat|jadwalkan|jadwal posting|tindak lanjut|to-?do)/.test(t);
  const note = /(catatan|simpan ke catatan|simpan hasil|laporan)/.test(t);
  const think = video || social || /(riset|rencana|ide|skrip|script|analisis|buatkan|buat|tulis|ringkas|susun|bandingkan)/.test(t);
  /* Otomasi langsung jadi kartu (tanpa ronde Group Room);
   * email dibaca dulu, baru AI meringkas (urutan di bawah). */
  if (!automation && (think || (!video && !social && !email && !automation))) {
    steps.push({ kind: 'group', title: 'Group Room — semua AI mengerjakan',
      desc: 'Perintah dibagikan ke akun AI yang ada; yang gagal dialihkan ke AI lain (failover).' });
  }
  if (video) steps.push({ kind: 'render', title: 'Render Video',
    desc: 'Prompt dikirim ke akun layanan video yang ada; pekerjaan tercatat di Render Tracker.' });
  if (social) steps.push({ kind: 'social', title: 'Media sosial — draf via Menu Perintah',
    desc: 'Caption/draf dibuat lewat akun medsosmu; postingnya tetap persetujuanmu.' });
  if (email && !automation) steps.push({ kind: 'email', title: 'Email — baca + ringkas',
    desc: 'Halaman akun email dibaca di partisi akun itu, lalu diringkas AI.' });
  if (automation) steps.push({ kind: 'automation', title: 'Otomasi n8n',
    desc: 'Perintah jadi kartu otomasi di hub n8n dengan jadwal lokalnya.' });
  if (task) steps.push({ kind: 'task', title: 'Tugas / pengingat',
    desc: 'Pengingat tersimpan di Tugas supaya tindak lanjutnya tidak hilang.' });
  if (note) steps.push({ kind: 'note', title: 'Simpan ke Catatan',
    desc: 'Hasil akhir langkah sebelumnya tersimpan ke Catatan.' });
  const approval = (typeof commandNeedsApproval === 'function' ? commandNeedsApproval(text) : '')
    || (/(posting|publish)/.test(t) ? 'posting ke media sosial' : '');
  if (approval) steps.push({ kind: 'approval', title: 'Persetujuanmu — ' + approval,
    desc: 'Tidak pernah otomatis: pengendali berhenti di draf/rencana, eksekusi akhir olehmu lewat Buka Akun.' });
  const rank = { automation: 0, email: 1, group: 2, render: 3, social: 4, task: 5, note: 6, approval: 7 };
  return steps.sort((a, b) => rank[a.kind] - rank[b.kind]);
}
function controllerRunById(id) {
  return (controllerRuns || []).find((r) => r.id === id) || null;
}
function controllerCurrentRun() {
  return controllerRunById(controllerState.runId) || (controllerRuns || [])[0] || null;
}
async function controllerPersistRun(run) {
  controllerRuns = [run, ...(controllerRuns || []).filter((r) => r.id !== run.id)].slice(0, 30);
  await persist();
}

/* ---------------- Status nyata kartu sekeliling ---------------- */
function controllerCardStats() {
  const { ai, agents } = groupParticipants();
  if (typeof automationEnsureDefaults === 'function') automationEnsureDefaults();
  const autoActive = (automations || []).filter((a) => a.enabled).length;
  const renderRunning = (renderJobs || []).filter((j) => ['mengirim', 'terkirim', 'menunggu'].includes(j.status)).length;
  const emailAccounts = accounts.filter((a) => ['gmail', 'outlook', 'proton'].includes(a.serviceId)).length;
  const connected = (compatConfigs || []).filter((c) => c.status === 'connected').length;
  return {
    group: ai.length + ' akun AI siap • ' + (groupSessions || []).length + ' sesi tersimpan',
    agents: agents.length + ' AI agent • hub + perintah per agent',
    render: renderRunning ? renderRunning + ' render berjalan • ' + (renderJobs || []).length + ' pekerjaan tercatat'
      : (renderJobs || []).length + ' pekerjaan tercatat • tidak ada yang berjalan',
    automation: autoActive + ' aktif dari ' + (automations || []).length + ' otomasi',
    quota: connected
      ? connected + ' endpoint API terhubung • sisa kuota tidak terbaca tanpa API key'
      : 'Tidak terbaca tanpa API key — cek di situs provider',
    email: emailAccounts ? emailAccounts + ' akun email di AkunHub' : 'Belum ada akun email di AkunHub',
    skill: (promptLibrary || []).length + ' prompt tersimpan • Pusat Skill belum terpasang',
  };
}
function controllerNodeHTML(kind, icon, title, sub, page) {
  return '<button type="button" class="ctrl-node ctrl-node-' + kind + '" data-ctrl-act="goto" data-page="' + esc(page) + '"'
    + ' title="Buka ' + esc(title) + '"><span class="ctrl-node-ico" aria-hidden="true">' + icon + '</span>'
    + '<span class="ctrl-node-text"><b>' + esc(title) + '</b><span>' + esc(sub) + '</span></span></button>';
}
const CONTROLLER_ICONS = {
  group: '<svg viewBox="0 0 24 24"><circle cx="9" cy="8" r="3.2"/><path d="M3.5 19c.6-3 2.8-4.5 5.5-4.5S13.9 16 14.5 19"/><circle cx="17" cy="9" r="2.6"/><path d="M15.5 14.6c2.4.1 4.4 1.5 5 4.4"/></svg>',
  agents: '<svg viewBox="0 0 24 24"><rect x="5" y="9" width="14" height="11" rx="3.5"/><path d="M12 9V5.5"/><circle cx="12" cy="4" r="1.1"/><circle cx="9.3" cy="14" r="1.1"/><circle cx="14.7" cy="14" r="1.1"/></svg>',
  render: '<svg viewBox="0 0 24 24"><rect x="3" y="5" width="18" height="14" rx="2"/><path d="M10 9.5v5l4.5-2.5z"/></svg>',
  automation: '<svg viewBox="0 0 24 24"><circle cx="6" cy="6" r="2.6"/><circle cx="18" cy="12" r="2.6"/><circle cx="6" cy="18" r="2.6"/><path d="M8.3 7.3 15.7 11M8.3 16.7 15.7 13"/></svg>',
  quota: '<svg viewBox="0 0 24 24"><path d="M4 14a8 8 0 1 1 16 0"/><path d="M12 14l4-5"/><path d="M3 20h18"/></svg>',
  email: '<svg viewBox="0 0 24 24"><rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3.5 7 8.5 6 8.5-6"/></svg>',
  skill: '<svg viewBox="0 0 24 24"><path d="M12 3l1.9 6.6L20.5 11l-6.6 1.9L12 19.5l-1.9-6.6L3.5 11l6.6-1.4z"/></svg>',
};

/* ---------------- Halaman Pengendali ---------------- */
function controllerStepsHTML(run) {
  if (!run || !run.steps || !run.steps.length) {
    return '<p class="ctrl-empty">Belum ada tugas pengendali. Tulis perintah di kotak di atas — rencana langkahnya muncul sebelum dijalankan.</p>';
  }
  return run.steps.map((s, i) =>
    '<div class="ctrl-step st-' + esc(s.status) + '" data-ctrl-step="' + i + '">'
    + '<div class="ctrl-step-head"><b>' + esc(s.title) + '</b>'
    + '<span class="ctrl-step-status">' + esc(CONTROLLER_STEP_LABEL[s.status] || s.status) + '</span></div>'
    + '<div class="ctrl-bar"><span></span></div>'
    + (s.desc ? '<p class="ctrl-step-desc">' + esc(s.desc) + '</p>' : '')
    + (s.note ? '<p class="ctrl-step-note">' + esc(s.note) + '</p>' : '')
    + '<div class="ctrl-step-partial">' + esc(s.partial || '') + '</div>'
    + (s.text ? '<div class="ctrl-step-text">' + esc(s.text) + '</div>' : '')
    + '</div>').join('');
}
function controllerPlanPreviewHTML(text) {
  const plan = controllerPlan(text);
  if (!String(text || '').trim()) {
    return '<p class="ctrl-plan-hint">Rencana langkah muncul di sini saat kamu mengetik — pengendali membagi kerja ke Group Room, Render, medsos/email, otomasi, Catatan/Tugas sesuai isi perintah.</p>';
  }
  return '<div class="ctrl-plan"><b>Rencana pengendali (' + plan.length + ' langkah):</b>'
    + plan.map((s, i) => '<span class="ctrl-plan-chip">' + (i + 1) + '. ' + esc(s.title) + '</span>').join('')
    + '</div>';
}
function renderControllerPage() {
  if (typeof groupPrewarm === 'function') groupPrewarm(groupParticipants().ai); /* v1.1.61 prewarm */
  const el = $('#page-pengendali');
  if (!el) return;
  const stats = controllerCardStats();
  const run = controllerCurrentRun();
  const today = new Date().toISOString().slice(0, 10);
  const doneToday = (controllerRuns || []).filter((r) => String(r.time || '').slice(0, 10) === today && r.status === 'SUCCESS').length;
  const history = (controllerRuns || []).slice(0, 5);
  el.innerHTML = '<div class="ctrl-page">'
    + '<div class="ctrl-head"><div><h2>Pengendali Pusat</h2>'
    + '<p>Pusat kendali AI — pantau, atur, dan jalankan semua dari satu tempat. Satu perintah, pengendali membagi kerjanya ke Group Room, Render, medsos/email, otomasi, Catatan/Tugas.</p></div>'
    + '<span class="ctrl-live">' + (controllerState.running ? '● Sedang bekerja…' : '● Siap') + '</span></div>'
    + '<section class="ctrl-stage" aria-label="Pengendali dan menu yang terhubung">'
    + '<svg class="ctrl-wires" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">'
    + '<line class="hot" x1="50" y1="40" x2="50" y2="12"/><line x1="43" y1="37" x2="17" y2="25"/>'
    + '<line class="hot" x1="40" y1="50" x2="15" y2="51"/><line x1="43" y1="63" x2="17" y2="79"/>'
    + '<line x1="57" y1="37" x2="83" y2="25"/><line class="hot" x1="60" y1="50" x2="85" y2="51"/>'
    + '<line x1="57" y1="63" x2="83" y2="79"/>'
    + '<line x1="17" y1="25" x2="30" y2="38"/><line x1="30" y1="38" x2="15" y2="51"/>'
    + '<line x1="83" y1="25" x2="70" y2="38"/><line x1="70" y1="38" x2="85" y2="51"/>'
    + '<line x1="30" y1="38" x2="38" y2="24"/><line x1="70" y1="38" x2="62" y2="24"/>'
    + '<line x1="17" y1="79" x2="31" y2="66"/><line x1="83" y1="79" x2="69" y2="66"/>'
    + '<circle cx="30" cy="38" r=".55"/><circle class="vio" cx="70" cy="38" r=".55"/>'
    + '<circle cx="38" cy="24" r=".45"/><circle class="vio" cx="62" cy="24" r=".45"/>'
    + '<circle class="vio" cx="31" cy="66" r=".5"/><circle cx="69" cy="66" r=".5"/>'
    + '<circle cx="50" cy="26" r=".5"/><circle class="vio" cx="24" cy="51" r=".45"/>'
    + '<circle cx="76" cy="51" r=".45"/></svg>'
    + controllerNodeHTML('group', CONTROLLER_ICONS.group, 'Group Room', stats.group, 'group')
    + controllerNodeHTML('skill', CONTROLLER_ICONS.skill, 'Skill', stats.skill, 'prompts')
    + controllerNodeHTML('quota', CONTROLLER_ICONS.quota, 'Kuota', stats.quota, 'quota')
    + controllerNodeHTML('email', CONTROLLER_ICONS.email, 'Email', stats.email, 'dashboard')
    + '<div class="ctrl-center"><div class="ctrl-ring"><span class="ctrl-orbit o1" aria-hidden="true"></span><span class="ctrl-orbit o2" aria-hidden="true"></span>'
    + '<span class="ctrl-robot"><img src="assets/robot-agent.png" alt="" />'
    + '<span class="agent-blink" style="left:33.4%;top:54%"></span><span class="agent-blink" style="left:52.6%;top:54%"></span></span>'
    + '<b>AI Pengendali</b><span>' + (controllerState.running ? '— Bekerja —' : '— Siap &amp; Aktif —') + '</span>'
    + '</div></div>'
    + controllerNodeHTML('agents', CONTROLLER_ICONS.agents, 'AI Agent', stats.agents, 'agents')
    + controllerNodeHTML('render', CONTROLLER_ICONS.render, 'Render Video', stats.render, 'render')
    + controllerNodeHTML('automation', CONTROLLER_ICONS.automation, 'Otomasi n8n', stats.automation, 'agent-n8n')
    + '</section>'
    + '<section class="ctrl-command"><h3>⚡ Kotak Perintah</h3><p>Tulis perintah untuk pengendali — posting, kirim email, dan beli tidak pernah otomatis.</p>'
    + '<div class="ctrl-command-row"><input type="text" id="ctrlInput" value="' + esc(controllerState.text) + '"'
    + ' placeholder="Contoh: Buatkan video pasar pagi, captionnya, lalu jadwalkan posting jam 19.00" autocomplete="off" />'
    + '<select id="ctrlMode" title="Peserta Group Room" aria-label="Peserta Group Room">'
    + '<option value="semua"' + (controllerState.mode === 'semua' ? ' selected' : '') + '>Semua AI</option>'
    + '<option value="satu"' + (controllerState.mode === 'satu' ? ' selected' : '') + '>Satu AI + failover</option></select>'
    + (controllerState.running
      ? '<button type="button" class="ctrl-run danger" data-ctrl-act="stop">Stop</button>'
      : '<button type="button" class="ctrl-run" data-ctrl-act="run">Jalankan →</button>')
    + '</div>'
    + '<div class="ctrl-examples">' + CONTROLLER_EXAMPLES.map((ex) =>
      '<button type="button" class="cmd-example" data-ctrl-act="example" data-text="' + esc(ex) + '">' + esc(ex) + '</button>').join('') + '</div>'
    + '<div id="ctrlPlanPreview">' + controllerPlanPreviewHTML(controllerState.text) + '</div>'
    + '</section>'
    + '<section class="ctrl-tasks"><h3>Status Tugas Berjalan</h3>'
    + (run ? '<p class="ctrl-run-meta"><b>' + esc(run.command) + '</b> • ' + esc(fmtLast(run.time))
      + ' • <span class="cmd-status st-' + esc(String(run.status || 'UNKNOWN').toLowerCase()) + '">' + esc(run.status || 'UNKNOWN') + '</span></p>' : '')
    + '<div id="ctrlSteps">' + controllerStepsHTML(run) + '</div>'
    + (run && run.resultText
      ? '<div class="ctrl-final"><h4>Hasil akhir pengendali</h4><div class="ctrl-final-text">' + esc(run.resultText) + '</div>'
        + '<div class="media-row-actions">'
        + '<button type="button" class="prov-btn" data-ctrl-act="to-catatan">Simpan ke Catatan</button>'
        + '<button type="button" class="prov-btn" data-ctrl-act="to-tugas">Jadi Tugas</button>'
        + '<button type="button" class="prov-btn" data-ctrl-act="copy">Salin</button>'
        + '<button type="button" class="prov-btn" data-ctrl-act="goto" data-page="group">Buka Group Room</button>'
        + '<button type="button" class="prov-btn" data-ctrl-act="goto" data-page="tracker">Render Tracker</button>'
        + (run.approvalAccountId ? '<button type="button" class="prov-btn primary" data-ctrl-act="open-approval">Buka Akun (persetujuan)</button>' : '')
        + '</div></div>' : '')
    + '</section>'
    + (history.length > 1
      ? '<section class="ctrl-history"><h3>Riwayat pengendali</h3>' + history.map((r) =>
        '<button type="button" class="ctrl-history-row" data-ctrl-act="open-run" data-id="' + esc(r.id) + '">'
        + '<b>' + esc(r.command) + '</b><span>' + esc(r.status) + ' • ' + esc(fmtLast(r.time)) + ' • ' + (r.steps || []).length + ' langkah</span></button>').join('') + '</section>'
      : '')
    + '<footer class="ctrl-footer"><span>Total tugas pengendali: ' + (controllerRuns || []).length
    + ' • Sedang berjalan: ' + (controllerState.running ? 1 : 0) + ' • Selesai hari ini: ' + doneToday + '</span>'
    + '<span>Kuota provider tidak terbaca tanpa API key</span></footer>'
    + '</div>';
  bindCustomLogoFallbacks();
}
function controllerRefreshSteps() {
  const box = document.getElementById('ctrlSteps');
  const run = controllerCurrentRun();
  if (box && run) box.innerHTML = controllerStepsHTML(run);
}
function controllerSetPartial(stepIdx, text) {
  const run = controllerCurrentRun();
  if (!run || !run.steps[stepIdx]) return;
  run.steps[stepIdx].partial = text;
  const node = document.querySelector('[data-ctrl-step="' + stepIdx + '"] .ctrl-step-partial');
  if (node && node.textContent !== text) node.textContent = text;
}

/* ---------------- Langkah Group Room + failover ---------------- */
async function controllerGroupStep(run, step, stepIdx) {
  const { ai } = groupParticipants();
  if (!ai.length) {
    step.status = 'failed';
    step.note = 'Belum ada akun AI di AkunHub — tambahkan akun AI di Dashboard, login di halaman resminya, lalu jalankan lagi.';
    return '';
  }
  /* v1.1.65: cek kesiapan dulu — Pengendali hanya mengirim ke
   * akun yang terbukti siap (kolom chat ketemu), sisanya
   * dilaporkan alasannya, bukan dikirim lalu gagal semua. */
  step.note = 'Mengecek kesiapan ' + ai.length + ' akun AI sebelum kirim…';
  controllerRefreshSteps();
  if (typeof groupCheckReadiness === 'function') await groupCheckReadiness(ai, true);
  const gate = typeof groupReadyParticipants === 'function' ? groupReadyParticipants(ai) : { ready: ai, skipped: [] };
  if (!gate.ready.length) {
    step.status = 'failed';
    step.note = 'Tidak ada akun AI yang siap: ' + gate.skipped.map((s) => s.p.name + ' (' + s.reason + ')').join('; ').slice(0, 400);
    return '';
  }
  const pref = ['muse', 'gemini', 'chatgpt', 'claude', 'deepseek'];
  const ordered = [...gate.ready].sort((a, b) => {
    const ia = pref.indexOf(a.serviceId); const ib = pref.indexOf(b.serviceId);
    return (ia < 0 ? 99 : ia) - (ib < 0 ? 99 : ib);
  });
  const promptFor = (p, extra) => 'Kamu peserta Group Room AkunHub yang dikoordinasikan Pengendali Pusat. Peranmu: '
    + groupRole(p) + '.\n\nPerintah user:\n' + run.command
    + '\n\nKerjakan bagianmu sebaik mungkin dan jawab langsung hasilnya (bahan siap pakai untuk langkah berikutnya: render/caption/tugas).'
    + (extra ? '\n\n' + extra : '');
  const ctx = groupNewRun('pengendali');
  if (controllerCtx) controllerCtx.groupCtx = ctx;
  /* Parsial mengalir: baca state peserta (cache observer v1.1.60)
   * tiap 250ms, tampilkan teks yang sedang ditulis di langkah. */
  const watcher = setInterval(() => {
    for (const p of ordered) {
      const st = groupRunState.get(p.id);
      if (st && st.status === 'writing' && st.result) {
        controllerSetPartial(stepIdx, st.result);
        step.note = 'Menulis… — ' + p.name + ' (parsial mengalir)';
        const noteEl = document.querySelector('[data-ctrl-step="' + stepIdx + '"] .ctrl-step-note');
        if (noteEl && noteEl.textContent !== step.note) noteEl.textContent = step.note;
        break;
      }
    }
  }, 250);
  const replies = new Map();
  const sessionResults = [];
  let failoverNote = '';
  try {
    if (controllerState.mode === 'satu') {
      /* Satu AI + failover berurutan ke AI lain bila gagal. */
      const tried = [];
      for (const p of ordered) {
        if (controllerCtx && controllerCtx.stopped) break;
        tried.push(p.name);
        step.note = 'Mengirim ke ' + p.name + (tried.length > 1 ? ' (failover dari ' + tried[tried.length - 2] + ')' : '') + '…';
        controllerRefreshSteps();
        const r = await groupSendParticipant(p, promptFor(p), ctx);
        sessionResults.push({ participantId: p.id, name: p.name, status: r.ok ? 'done' : 'failed', result: r.ok ? r.text : '', error: r.ok ? '' : r.error, time: new Date().toISOString() });
        if (r.ok) { replies.set(p.name, r.text); break; }
        if (r.stopped) break;
      }
      if (replies.size && tried.length > 1) failoverNote = 'Failover berhasil: ' + tried.slice(0, -1).join(', ') + ' gagal, diambil alih ' + tried[tried.length - 1] + '.';
    } else {
      /* Semua AI: dispatch seketika, gagal tidak menahan yang lain,
       * lalu gelombang failover ke peserta yang berhasil. */
      step.note = 'Mengirim ke ' + ordered.length + ' akun AI SIAP bersamaan…' + (gate.skipped.length ? ' (' + gate.skipped.length + ' tidak siap tidak dikirimi)' : '');
      controllerRefreshSteps();
      const results = await groupPool(ordered, ordered.length, ctx, async (p) => {
        const r = await groupSendParticipant(p, promptFor(p), ctx);
        if (r.ok) replies.set(p.name, r.text);
        sessionResults.push({ participantId: p.id, name: p.name, status: r.ok ? 'done' : (r.stopped ? 'stopped' : 'failed'), result: r.ok ? r.text : '', error: r.ok ? '' : r.error, time: new Date().toISOString() });
        return { p, r };
      });
      const failures = results.filter((x) => x && !x.r.ok && !x.r.stopped);
      const reserves = ordered.filter((p) => replies.has(p.name));
      if (!(controllerCtx && controllerCtx.stopped) && failures.length && reserves.length) {
        const assignments = failures.slice(0, reserves.length).map((f, i) => ({ failed: f.p, reserve: reserves[i] }));
        failoverNote = failures.length + ' peserta gagal — failover: bagiannya dialihkan ke peserta yang berhasil.';
        step.note = failoverNote;
        controllerRefreshSteps();
        await groupPool(assignments, assignments.length, ctx, async (a) => {
          const fr = await groupSendParticipant(a.reserve,
            promptFor(a.reserve, 'Failover Pengendali: peserta ' + a.failed.name + ' gagal/tidak merespons. Ambil alih bagian kerjanya (' + groupRole(a.failed) + ').'), ctx);
          if (fr.ok) replies.set(a.reserve.name + ' (failover ' + a.failed.name + ')', fr.text);
          return fr;
        });
      }
    }
  } finally {
    clearInterval(watcher);
    if (window.istana && window.istana.groupReleaseTabs) {
      window.istana.groupReleaseTabs(ordered.filter((p) => p.account)
        .map((p) => ({ serviceId: p.account.serviceId, accountId: p.account.id }))).catch(() => {});
    }
  }
  groupSessions = [...groupSessions, {
    id: 'group-' + Date.now(), text: run.command, mode: controllerState.mode === 'satu' ? 'personal' : 'semua-ai',
    source: 'pengendali', time: new Date().toISOString(),
    status: (controllerCtx && controllerCtx.stopped) ? 'dihentikan' : 'selesai', results: sessionResults,
  }].slice(-20);
  await persist();
  if (controllerCtx && controllerCtx.stopped) {
    step.status = 'stopped'; step.note = 'Dihentikan user.';
    return '';
  }
  if (!replies.size) {
    step.status = 'failed';
    step.note = 'Tidak ada akun AI yang berhasil membalas — periksa login akun AI di Dashboard, lalu coba lagi. Kegagalan tiap peserta terlihat di Group Room.';
    return '';
  }
  const text = [...replies.entries()].map(([name, t]) => '[' + name + ']\n' + String(t).slice(0, 2500)).join('\n\n').slice(0, 8000);
  step.status = 'done';
  step.via = [...replies.keys()].join(', ');
  step.note = replies.size + ' balasan asli masuk dari Group Room.' + (failoverNote ? ' ' + failoverNote : '');
  step.text = text;
  return text;
}

/* ---------------- Langkah lain ---------------- */
function controllerPickService(names, tab) {
  for (const n of names) {
    const svc = SERVICES.find((s) => s.name.toLowerCase().includes(n));
    if (svc && accounts.some((a) => a.serviceId === svc.id)) return svc;
  }
  if (tab) {
    const svc = SERVICES.find((s) => s.tab === tab && accounts.some((a) => a.serviceId === s.id));
    if (svc) return svc;
  }
  for (const n of names) {
    const svc = SERVICES.find((s) => s.name.toLowerCase().includes(n));
    if (svc) return svc;
  }
  return null;
}
async function controllerServiceStep(run, step, kind, groupText) {
  const svc = kind === 'social'
    ? controllerPickService(['instagram', 'threads', 'facebook', 'tiktok', 'youtube'], 'sosial')
    : controllerPickService(['gmail', 'outlook', 'proton'], null);
  if (!svc) {
    step.status = 'failed';
    step.note = kind === 'social' ? 'Belum ada layanan media sosial yang bisa dipakai.' : 'Belum ada layanan email yang bisa dipakai.';
    return '';
  }
  const acc = accounts.find((a) => a.serviceId === svc.id);
  if (acc) commandState('svc:' + svc.id).accountId = acc.id;
  let text = run.command;
  if (kind === 'social' && /(caption|hashtag|posting|postingan|\bpost\b|ide konten)/i.test(run.command)
    && !/(cek komentar|cek dm|balas dm)/i.test(run.command)) {
    text = 'Buatkan caption siap posting untuk ' + svc.name + ' berdasarkan perintah ini: ' + run.command
      + (groupText ? '\n\nBahan dari Group Room:\n' + groupText.slice(0, 2000) : '')
      + '\nTulis HANYA caption-nya (boleh hashtag), bahasa Indonesia.';
  }
  step.note = 'Menjalankan lewat Menu Perintah ' + svc.name + (acc ? ' (' + acc.name + ')' : '') + '…';
  controllerRefreshSteps();
  const entry = await commandExecuteService(commandContextInfo('svc:' + svc.id), text);
  step.status = entry.status === 'SUCCESS' ? 'done' : entry.status === 'PARTIAL' ? 'partial' : 'failed';
  step.note = entry.note || '';
  step.via = entry.via || '';
  step.text = entry.text || '';
  if (acc) run.approvalAccountId = acc.id;
  return entry.text || '';
}
async function controllerRenderStep(run, step, groupText) {
  let chosen = null;
  for (const cat of (typeof MEDIA_SERVICES !== 'undefined' ? MEDIA_SERVICES : [])) {
    const svc = mediaSvcOf(cat);
    const acc = svc ? accounts.find((a) => a.serviceId === svc.id) : null;
    if (svc && acc) { chosen = { cat, svc, acc }; break; }
  }
  if (!chosen) {
    step.status = 'partial';
    step.note = 'Belum ada akun layanan video (Flow/Kling/Runway/CapCut) di AkunHub — prompt siap di hasil akhir, tambahkan akunnya di Render Video lalu kirim dari sana.';
    step.text = run.command;
    return '';
  }
  const prompt = run.command + (groupText ? '\n\nDetail bahan dari Group Room: ' + groupText.replace(/\s+/g, ' ').slice(0, 500) : '');
  step.note = 'Mengirim prompt render ke ' + chosen.acc.name + ' (' + chosen.cat.name + ')…';
  controllerRefreshSteps();
  const job = await sendRenderJob({ cat: chosen.cat, account: chosen.acc, prompt, ratio: '', duration: '', style: '' });
  if (!job) { step.status = 'failed'; step.note = 'Render gagal dibuat.'; return ''; }
  step.status = job.status === 'terkirim' ? 'done' : job.status === 'manual' ? 'partial' : 'failed';
  step.note = 'Pekerjaan render tercatat di Render Tracker — status: ' + job.status + '. ' + (job.note || '');
  step.via = chosen.acc.name;
  step.text = prompt;
  return prompt;
}
function controllerTaskStep(run, step) {
  const lower = run.command.toLowerCase();
  const timeMatch = lower.match(/jam\s*(\d{1,2})[.:](\d{2})/) || lower.match(/jam\s*(\d{1,2})\b/);
  const hh = timeMatch ? String(Math.min(23, Number(timeMatch[1]))).padStart(2, '0') : '';
  const mm = timeMatch && timeMatch[2] ? timeMatch[2] : '00';
  const now = new Date();
  let dueStr = '';
  if (hh) {
    const due = new Date(now.getFullYear(), now.getMonth(), now.getDate(), Number(hh), Number(mm));
    if (due <= now) due.setDate(due.getDate() + 1);
    dueStr = due.getFullYear() + '-' + String(due.getMonth() + 1).padStart(2, '0') + '-' + String(due.getDate()).padStart(2, '0');
  }
  const title = (hh ? 'Jam ' + hh + '.' + mm + ' — ' : '') + run.command.slice(0, 130);
  tugasList = [{ id: commandUid('tugas'), title, priority: 'sedang', due: dueStr, done: false, fav: false,
    createdAt: now.toISOString(), updatedAt: now.toISOString() }, ...tugasList];
  if (typeof checkTugasNotifications === 'function') checkTugasNotifications();
  step.status = 'done';
  step.note = 'Pengingat tersimpan di Tugas' + (dueStr ? ' untuk ' + dueStr + ' jam ' + hh + '.' + mm : '') + '.';
  step.text = title;
  return title;
}

/* ---------------- Mesin pengendali ---------------- */
async function controllerRun() {
  const text = String(controllerState.text || '').trim();
  if (!text) { toast('Tulis perintah untuk pengendali dulu.'); return; }
  if (controllerState.running) return;
  const plan = controllerPlan(text);
  const run = {
    id: commandUid('ctrl'), time: new Date().toISOString(), command: text,
    status: 'UNKNOWN', resultText: '', approvalAccountId: '',
    steps: plan.map((s) => ({ ...s, status: 'queued', note: '', text: '', via: '', partial: '' })),
  };
  controllerState.running = true;
  controllerState.runId = run.id;
  controllerCtx = { stopped: false, groupCtx: null };
  await controllerPersistRun(run);
  logEvent('Pengendali Pusat: ' + text.slice(0, 120) + ' (' + plan.length + ' langkah)');
  renderControllerPage();
  let groupText = '';
  const outputs = [];
  try {
    for (let i = 0; i < run.steps.length; i += 1) {
      const step = run.steps[i];
      if (controllerCtx.stopped) { step.status = 'stopped'; step.note = 'Dihentikan user.'; continue; }
      step.status = 'running';
      controllerRefreshSteps();
      try {
        if (step.kind === 'group') groupText = await controllerGroupStep(run, step, i);
        else if (step.kind === 'render') await controllerRenderStep(run, step, groupText);
        else if (step.kind === 'social' || step.kind === 'email') await controllerServiceStep(run, step, step.kind, groupText);
        else if (step.kind === 'automation') {
          const auto = automationCreateFromCommand(text);
          step.status = 'done';
          step.note = 'Otomasi "' + auto.name + '" dibuat di hub n8n (jadwal: ' + automationScheduleLabel(auto) + '). '
            + automationRequirementNote(auto);
          step.text = auto.flow;
          step.via = 'n8n';
        } else if (step.kind === 'task') controllerTaskStep(run, step);
        else if (step.kind === 'note') {
          const body = outputs.filter(Boolean).join('\n\n') || groupText || text;
          const now = new Date().toISOString();
          catatanList = [{ id: commandUid('catatan'), title: 'Pengendali: ' + text.slice(0, 90), body,
            fav: false, createdAt: now, updatedAt: now }, ...catatanList];
          step.status = 'done';
          step.note = 'Hasil tersimpan ke Catatan.';
          step.text = body.slice(0, 2000);
        } else if (step.kind === 'approval') {
          step.status = 'partial';
          step.note = 'Berhenti di gerbang persetujuan — draf/rencana siap di hasil akhir. Eksekusi akhir (posting/kirim/beli) kamu lakukan sendiri lewat Buka Akun; pengendali tidak pernah melakukannya otomatis.';
        }
      } catch (e) {
        step.status = (controllerCtx && controllerCtx.stopped) ? 'stopped' : 'failed';
        step.note = e.message;
      }
      step.partial = '';
      if (step.text) outputs.push('## ' + step.title + '\n' + step.text);
      await controllerPersistRun(run);
      controllerRefreshSteps();
    }
  } finally {
    const done = run.steps.filter((s) => s.status === 'done').length;
    const partial = run.steps.filter((s) => s.status === 'partial').length;
    const failed = run.steps.filter((s) => s.status === 'failed' || s.status === 'stopped').length;
    run.status = controllerCtx && controllerCtx.stopped ? 'PARTIAL'
      : failed && !done && !partial ? 'FAILED'
      : (partial || failed) ? 'PARTIAL' : 'SUCCESS';
    run.resultText = outputs.join('\n\n').slice(0, 12000)
      || run.steps.map((s) => '## ' + s.title + '\n' + (s.note || CONTROLLER_STEP_LABEL[s.status])).join('\n\n');
    controllerState.running = false;
    controllerCtx = null;
    await controllerPersistRun(run);
    if (typeof notifyEvent === 'function') {
      notifyEvent('perintah',
        run.status === 'SUCCESS' ? 'Pengendali selesai' : run.status === 'FAILED' ? 'Pengendali gagal' : 'Pengendali sebagian',
        text.slice(0, 160), 'pengendali');
    }
    if (homePage === 'pengendali') renderControllerPage();
  }
  return run;
}
function controllerStop() {
  if (!controllerCtx) return;
  controllerCtx.stopped = true;
  if (controllerCtx.groupCtx) groupCancelRun(controllerCtx.groupCtx);
  toast('Pengendali dihentikan — langkah yang sudah selesai tetap tersimpan.');
}

/* ---------------- Kejadian halaman pengendali ---------------- */
document.addEventListener('click', async (e) => {
  const el = e.target.closest('[data-ctrl-act]');
  if (!el) return;
  const act = el.dataset.ctrlAct;
  if (act === 'goto') {
    const page = el.dataset.page;
    if (page === 'agent-n8n') showAgentHub('n8n');
    else showHomePage(page);
    return;
  }
  if (act === 'example') {
    controllerState.text = el.dataset.text || '';
    renderControllerPage();
    const input = document.getElementById('ctrlInput');
    if (input) input.focus();
    return;
  }
  if (act === 'run') {
    const input = document.getElementById('ctrlInput');
    if (input) controllerState.text = input.value;
    const mode = document.getElementById('ctrlMode');
    if (mode) controllerState.mode = mode.value;
    await controllerRun();
    return;
  }
  if (act === 'stop') { controllerStop(); return; }
  if (act === 'open-run') {
    controllerState.runId = el.dataset.id || '';
    renderControllerPage();
    return;
  }
  const run = controllerCurrentRun();
  if (!run) return;
  if (act === 'to-catatan') {
    const now = new Date().toISOString();
    catatanList = [{ id: commandUid('catatan'), title: 'Pengendali: ' + run.command.slice(0, 90),
      body: run.resultText || run.command, fav: false, createdAt: now, updatedAt: now }, ...catatanList];
    await persist();
    toast('Hasil pengendali tersimpan ke Catatan.');
  } else if (act === 'to-tugas') {
    const now = new Date().toISOString();
    tugasList = [{ id: commandUid('tugas'), title: run.command.slice(0, 140), priority: 'sedang', due: '',
      done: false, fav: false, createdAt: now, updatedAt: now }, ...tugasList];
    await persist();
    toast('Hasil pengendali jadi Tugas baru.');
  } else if (act === 'copy') {
    toast(await copyText(run.resultText || run.command) ? 'Hasil pengendali tersalin.' : 'Gagal menyalin hasil.');
  } else if (act === 'open-approval') {
    const acc = accounts.find((x) => x.id === run.approvalAccountId);
    if (acc) await openAccount(acc);
    else toast('Akun persetujuan itu sudah tidak ada.');
  }
});
document.addEventListener('input', (e) => {
  if (e.target.id !== 'ctrlInput') return;
  controllerState.text = e.target.value;
  const box = document.getElementById('ctrlPlanPreview');
  if (box) box.innerHTML = controllerPlanPreviewHTML(controllerState.text);
});
document.addEventListener('change', (e) => {
  if (e.target.id === 'ctrlMode') controllerState.mode = e.target.value;
});
document.addEventListener('keydown', (e) => {
  if (e.key !== 'Enter' || e.target.id !== 'ctrlInput') return;
  e.preventDefault();
  controllerState.text = e.target.value;
  controllerRun();
});
