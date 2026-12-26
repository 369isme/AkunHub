'use strict';
/* Group Room (v1.1.39) — komunikasi BENERAN antar akun AI + AI agent.
 * Pesan dikirim ke akun asli (isi kolom chat + klik kirim di viewer
 * akun itu, partisi login terpisah), balasan dipanen dari halaman
 * asli lalu diteruskan (relay) ke peserta lain beberapa ronde.
 * Orchestrator = koordinator lokal deterministik (bukan AI palsu):
 * membagi tugas per kemampuan, mengumpulkan balasan ASLI, failover
 * ke peserta lain bila satu gagal/habis kuota. Tidak ada balasan
 * karangan: gagal ditandai jujur + fallback Buka Akun + Simpan Hasil. */
/* groupSessions dideklarasikan di renderer.js (urutan muat script). */
let groupMode = 'semua-ai';
let groupPersonal = new Set();
let groupTarget = 'all';
let groupAutoRelay = true;
let groupRounds = 2;
let groupRunning = false;
/* v1.1.57: state stop PER RUN (bukan boolean global). Dulu
 * groupStop global bocor antar menu: sesudah Stop di Group Room,
 * Terjemahan/Riset/Pembantu Render ikut gagal "Dihentikan user",
 * dan run lama yang masih winding-down menahan tombol kirim
 * (groupRunning tetap true) sehingga kirim ulang tidak direspon
 * sampai aplikasi direstart. Sekarang tiap run punya konteks
 * sendiri; Stop membatalkan konteks itu saja, membebaskan tombol
 * seketika, dan hasil terlambat run lama tidak menimpa run baru. */
let groupActiveRun = null;
let groupRunSeq = 0;
/* Dispatch: SEMUA peserta berangkat bersamaan (tanpa batas gelombang). */
function groupNewRun(label) {
  groupRunSeq += 1;
  return { id: 'run-' + Date.now() + '-' + groupRunSeq, label: label || 'group', stopped: false, superseded: false, finalized: false };
}
function groupCancelRun(ctx) {
  if (!ctx) return;
  ctx.stopped = true;
  if (window.istana && window.istana.groupCancel) window.istana.groupCancel(ctx.id).catch(() => {});
}
function groupStoppedError() { const e = new Error('Dihentikan user.'); e.stopped = true; return e; }
/* Pool paralel: semua item mulai pada tick yang sama bila limit =
 * jumlah item (dispatch seketika); peserta gagal/timeout tidak
 * menahan peserta lain. */
async function groupPool(items, limit, ctx, fn) {
  const out = new Array(items.length);
  let idx = 0;
  async function worker() {
    while (idx < items.length) {
      if (ctx && ctx.stopped) return;
      const i = idx; idx += 1;
      out[i] = await fn(items[i], i);
    }
  }
  await Promise.all(Array.from({ length: Math.max(1, Math.min(limit, items.length)) }, worker));
  return out;
}
let groupRunState = new Map(); /* participantId -> {status,error,result,task} */
let groupLog = [];
let groupCliFolder = '';
let bridgeStatusCache = null;
let bridgeTokenShown = '';
const GROUP_MODES = [
  ['semua-ai', 'Semua AI', 'Semua akun AI yang ada di AkunHub'],
  ['semua-agent', 'Semua AI Agent', 'Semua 21 AI agent'],
  ['ai-agent', 'Semua AI termasuk AI Agent', 'Akun AI + AI agent'],
  ['keseluruhan', 'Keseluruhan', 'Semuanya + n8n + pendukung (router, CLI, proxy)'],
  ['personal', 'Personal', 'Centang manual satu per satu'],
];
const GROUP_CLI_PROMPT = { 'claude-code': 'Claude Code', codex: 'OpenAI Codex', 'gemini-cli': 'Gemini CLI' };
const GROUP_AGENT_WEB = {
  n8n: 'n8n', manus: 'Cue by Manus', antigravity: 'Antigravity', devin: 'Devin',
  'cursor-agent': 'Cursor IDE', windsurf: 'Windsurf', 'replit-agent': 'Replit Agent', cline: 'Cline',
};
/* v1.1.40: warna nama peserta Group Room mengikuti warna LOGO
 * masing-masing (khusus Group Room; logo sendiri tidak diubah,
 * di luar Group Room warna nama tetap biasa). Warna diambil dari
 * warna dominan file logo asli di aplikasi; yang terlalu gelap
 * untuk background hitam pekat diterangkan secukupnya TANPA
 * mengubah hue-nya, logo hitam-putih jadi putih terang. Tiap
 * entri: [kata kunci nama, warna tema gelap, warna tema terang]
 * — tema terang memakai versi lebih gelap supaya tetap terbaca
 * di kartu putih. Urutan penting: yang spesifik (claude code,
 * openai codex) sebelum yang umum (claude, openai). */
const GROUP_BRAND_COLORS = [
  ['claude code', '#e08b6d', '#c25e3a'],
  ['openai codex', '#93a5ff', '#4c51bf'],
  ['codex', '#93a5ff', '#4c51bf'],
  ['gemini cli', '#5aa9ff', '#1a56db'],
  ['google ai studio', '#5aa9ff', '#1a56db'],
  ['nanobanana', '#facc15', '#a16207'],
  ['muse', '#3b9eff', '#0b6fd6'],
  ['claude', '#e08b6d', '#c25e3a'],
  ['anthropic', '#f5f5f5', '#17181c'],
  ['chatgpt', '#f5f5f5', '#17181c'],
  ['openai', '#f5f5f5', '#17181c'],
  ['gemini', '#5aa9ff', '#1a56db'],
  ['antigravity', '#6ea8ff', '#1a56db'],
  ['iflow', '#8b8eff', '#4338ca'],
  ['siliconflow', '#9d6bff', '#6d28d9'],
  /* v1.1.57: Flow dulu pink (#ff8ac6) — beda sendiri di antara
   * peserta Semua AI yang biru/putih/coral (keluhan user). Logo
   * Flow multicolor; warna namanya sekarang biru Google dari
   * palet logo itu sendiri (#4285F4 diterangkan), sekeluarga
   * dengan Gemini, aturan sama untuk semua peserta. */
  ['flow', '#5aa9ff', '#1a56db'],
  ['dola', '#a78bfa', '#7c3aed'],
  ['suno', '#f5f5f5', '#17181c'],
  ['elevenlabs', '#f5f5f5', '#17181c'],
  ['manus', '#f5f5f5', '#17181c'],
  ['n8n', '#ff7766', '#d64533'],
  ['github copilot', '#f5f5f5', '#17181c'],
  ['microsoft copilot', '#ff7eb0', '#db2777'],
  ['copilot', '#ff7eb0', '#db2777'],
  ['cursor', '#f5f5f5', '#17181c'],
  ['kilo', '#f5f5f5', '#17181c'],
  ['cline', '#f5f5f5', '#17181c'],
  ['devin', '#f5f5f5', '#17181c'],
  ['windsurf', '#f5f5f5', '#17181c'],
  ['replit', '#ff7a45', '#d84315'],
  ['qwen', '#9380ff', '#5b21b6'],
  ['kiro', '#b07dff', '#7c3aed'],
  ['inflection', '#f5f5f5', '#17181c'],
  ['openrouter', '#f5f5f5', '#17181c'],
  ['glm', '#f5f5f5', '#17181c'],
  ['kimi', '#f5f5f5', '#17181c'],
  ['minimax', '#ff5c85', '#e11d48'],
  ['deepseek', '#7d9bff', '#3b5bdb'],
  ['alibaba', '#ff8a3d', '#e65100'],
  ['groq', '#ff6a3d', '#d84315'],
  ['xai', '#f5f5f5', '#17181c'],
  ['grok', '#f5f5f5', '#17181c'],
  ['mistral', '#ff7a45', '#d84315'],
  ['perplexity', '#3ec6d8', '#0e7490'],
  ['together', '#ff5fd2', '#c026d3'],
  ['fireworks', '#d879e8', '#a21caf'],
  ['cerebras', '#ff7a45', '#d84315'],
  ['cohere', '#57b98a', '#2e6b4f'],
  ['nvidia', '#8fd14f', '#4d7c0f'],
  ['nebius', '#c6f542', '#65a30d'],
  ['hyperbolic', '#938aff', '#5b21b6'],
  ['deepgram', '#2ee6a8', '#059669'],
  ['assemblyai', '#7d9bff', '#3b5bdb'],
  ['chutes', '#f5f5f5', '#17181c'],
  ['llama', '#4da3ff', '#0b6fd6'],
  ['ernie', '#6b7cff', '#2932e1'],
  ['baidu', '#6b7cff', '#2932e1'],
  ['amazon', '#ffab2e', '#b45309'],
  ['ai21', '#f5f5f5', '#17181c'],
  ['yi', '#4caf7d', '#166534'],
  ['openclaw', '#ff5252', '#dc2626'],
  ['hermes', '#b08968', '#7a5c48'],
  ['crewai', '#ff7a6e', '#dc2626'],
  ['autogen', '#f5f5f5', '#17181c'],
  ['langgraph', '#7fc8ff', '#0369a1'],
  ['browser use', '#f5f5f5', '#17181c'],
  ['openhands', '#f5f5f5', '#17181c'],
  ['aider', '#f5f5f5', '#17181c'],
  ['autogpt', '#6ea8ff', '#1e3a8a'],
  ['open interpreter', '#c9ced6', '#4b5563'],
];
function groupBrandStyle(p) {
  if (p && p.kind === 'support') return '--group-brand:#2dd4bf;--group-brand-light:#0b7d72';
  const key = String((p && (p.serviceName || p.name)) || '').toLowerCase();
  for (const [needle, dark, light] of GROUP_BRAND_COLORS) {
    if (key.includes(needle)) return '--group-brand:' + dark + ';--group-brand-light:' + light;
  }
  return '--group-brand:var(--text);--group-brand-light:var(--text)';
}
function groupNameHTML(p) {
  return '<span class="group-name" style="' + groupBrandStyle(p) + '">' + esc(p.name) + '</span>';
}
function groupLogoHTML(p) {
  if (p && p.account) { const svc = svcById(p.account.serviceId); if (svc) return window.logoForService(svc); }
  if (p && p.agentId) {
    const a = (window.AGENTS || []).find((x) => x.id === p.agentId);
    if (a && a.center && a.center.logo) return '<img src="' + esc(a.center.logo) + '" alt="">';
    return agentIconSVG('terminal', '#8b9bb4');
  }
  /* v1.1.54: pendukung bukan AI Agent — ikon sesuai fungsi, bukan robot. */
  if (p && p.kind === 'support') return agentIconSVG(p.icon || 'gear', '#2dd4bf');
  return window.logoForService({ name: (p && p.logoName) || '', custom: true });
}
function groupParticipants() {
  const ai = [];
  const aiServices = SERVICES.filter((s) => s.tab === 'ai' && !disabledServices.includes(s.id));
  const ordered = [...aiServices].sort((a, b) => (a.id === 'muse' ? -1 : b.id === 'muse' ? 1 : 0));
  for (const svc of ordered) {
    for (const acc of accounts.filter((a) => a.serviceId === svc.id)) {
      ai.push({ id: 'acc:' + acc.id, kind: 'ai', name: acc.name, serviceName: svc.name, serviceId: svc.id, accountId: acc.id, account: acc, logoName: svc.name });
    }
  }
  const agents = (window.AGENTS || []).map((a) => ({ id: 'agent:' + a.id, kind: 'agent', name: a.name, agentId: a.id, logoName: a.name, sub: a.sub || '' }));
  const support = [
    { id: 'support:router', kind: 'support', icon: 'router', name: 'Router Lokal AkunHub', logoName: 'AkunHub', sub: '127.0.0.1:8317 — fallback API antar provider' },
    { id: 'support:cli', kind: 'support', icon: 'terminal', name: 'CLI Tools', logoName: 'Claude Code', sub: 'Tool baris perintah terpasang di PC' },
    { id: 'support:proxy', kind: 'support', icon: 'globe', name: 'Proxy per Akun', logoName: 'AkunHub', sub: 'Proxy tiap akun tetap dipakai saat kirim' },
  ];
  return { ai, agents, support };
}
function groupSelected() {
  const { ai, agents, support } = groupParticipants();
  let list = [];
  if (groupMode === 'semua-ai') list = ai;
  else if (groupMode === 'semua-agent') list = agents;
  else if (groupMode === 'ai-agent') list = [...ai, ...agents];
  else if (groupMode === 'keseluruhan') list = [...ai, ...agents, ...support];
  else list = [...ai, ...agents, ...support].filter((p) => groupPersonal.has(p.id));
  if (groupTarget !== 'all') list = list.filter((p) => p.id === groupTarget);
  return list;
}
function groupRole(p) {
  const n = (p.serviceName || p.name || '').toLowerCase();
  if (n.includes('muse')) return 'penulis utama — susun jawaban paling lengkap dan rapi';
  if (n.includes('chatgpt') || n.includes('codex')) return 'penalaran + kode — cek logika dan beri contoh konkret';
  if (n.includes('gemini')) return 'riset + multimodal — lengkapi fakta dan sudut pandang lain';
  if (n.includes('claude')) return 'analisis mendalam — kritik kelemahan dan perbaiki struktur';
  if (n.includes('deepseek')) return 'penalaran teknis — verifikasi langkah demi langkah';
  if (p.agentId === 'n8n') return 'otomasi — rancang alur kerja/workflow yang bisa dijalankan';
  if (p.kind === 'agent') return 'eksekusi agent — kerjakan bagian yang bisa dieksekusi/diautomasi';
  if (p.kind === 'support') return 'pendukung — pastikan jalur teknis (router/CLI/proxy) siap';
  return 'kontributor — beri sudut pandang terbaikmu';
}
/* v1.5.17 Mode Team lima team (user: ada yang nyuruh, ada
 * yang berpikir, ada yang kerja, ada yang cek, ada cadangan):
 * peserta dibagi deterministik jadi Team Nyuruh (ketua),
 * Team Berpikir, Team Kerja, Team Cek, Team Cadangan.
 * Tahap jalan berurutan Nyuruh -> Berpikir -> Kerja -> Cek;
 * anggota satu team berangkat bersamaan seketika. Team
 * Cadangan TIDAK ikut tahap rutin — siaga, hanya diaktifkan
 * failover bila ada peserta gagal/kuota habis di tahap mana
 * pun. Pembagi kerja + failover = orchestrator lokal AkunHub
 * (koordinator deterministik, bukan AI palsu); ketua lapangan
 * = peserta Muse pertama (atau AI pertama) di Team Nyuruh. */
let groupTeamMode = true;
let groupTeamOf = new Map(); /* participantId -> 'nyuruh'|'berpikir'|'kerja'|'cek'|'cadangan' */
const GROUP_TEAMS = [
  ['nyuruh', 'Team Nyuruh', 'Ketua: bagi tugas, tentukan pertanyaan kunci dan kriteria hasil'],
  ['berpikir', 'Team Berpikir', 'Rencana + jawaban: berpikir, menanya, menilai pilihan'],
  ['kerja', 'Team Kerja', 'Eksekusi hasil akhir siap pakai dari rencana Team Berpikir'],
  ['cek', 'Team Cek', 'Periksa kesalahan hasil Team Kerja, perbaiki, hasil final bersih'],
  ['cadangan', 'Team Cadangan', 'Siaga failover: ambil alih bagian peserta yang gagal/kuota habis'],
];
const GROUP_TEAM_STAGES = ['nyuruh', 'berpikir', 'kerja', 'cek']; /* cadangan bukan tahap rutin */
function groupTeamLeader(participants) {
  const list = (participants || []).filter((p) => p && p.kind !== 'support');
  return list.find((p) => /muse/i.test(p.serviceName || p.name || '')) || list.find((p) => p.kind === 'ai') || list[0] || null;
}
function groupAssignTeams(participants) {
  const support = (participants || []).filter((p) => p && p.kind === 'support');
  const list = (participants || []).filter((p) => p && p.kind !== 'support');
  const teams = { nyuruh: [], berpikir: [], kerja: [], cek: [], cadangan: [] };
  if (!list.length) { teams.cadangan.push(...support); return teams; }
  /* Peserta sedikit: peran dirangkap jujur, tidak ada team
   * karangan — 1 peserta merangkap empat tahap, 2 peserta
   * ketua juga mengecek, 3 peserta ketua mengecek hasil. */
  if (list.length === 1) { teams.nyuruh.push(list[0]); teams.berpikir.push(list[0]); teams.kerja.push(list[0]); teams.cek.push(list[0]); teams.cadangan.push(...support); return teams; }
  if (list.length === 2) { teams.nyuruh.push(list[0]); teams.berpikir.push(list[1]); teams.kerja.push(list[1]); teams.cek.push(list[0]); teams.cadangan.push(...support); return teams; }
  if (list.length === 3) { teams.nyuruh.push(list[0]); teams.berpikir.push(list[1]); teams.kerja.push(list[2]); teams.cek.push(list[0]); teams.cadangan.push(...support); return teams; }
  const pool = [...list];
  const take = (pred) => { const i = pool.findIndex(pred); return i >= 0 ? pool.splice(i, 1)[0] : pool.shift(); };
  const leader = groupTeamLeader(list);
  teams.nyuruh.push(take((p) => leader && p.id === leader.id));
  teams.berpikir.push(take((p) => p.kind === 'ai'));
  teams.kerja.push(take((p) => p.kind === 'agent' || p.kind === 'ai'));
  teams.cek.push(take((p) => p.kind === 'ai'));
  if (list.length >= 5) teams.cadangan.push(take(() => true));
  /* Sisa dibagi seimbang dengan bobot: Kerja paling banyak,
   * lalu Berpikir, Nyuruh/Cek/Cadangan lebih ramping. Agent
   * cenderung ke Kerja (eksekusi), sisanya ke team terkecil
   * menurut bobot supaya 39 akun terbagi masuk akal. */
  const weight = { nyuruh: 0.12, berpikir: 0.26, kerja: 0.32, cek: 0.16, cadangan: 0.14 };
  const order = ['nyuruh', 'berpikir', 'kerja', 'cek', 'cadangan'];
  for (const p of pool) {
    if (p.kind === 'agent' && teams.kerja.length <= Math.ceil(list.length * weight.kerja)) { teams.kerja.push(p); continue; }
    const pick = order.reduce((a, b) => (teams[b].length / weight[b] < teams[a].length / weight[a] ? b : a), 'nyuruh');
    teams[pick].push(p);
  }
  teams.cadangan.push(...support);
  return teams;
}
function groupTeamBadgeHTML(p) {
  const t = groupTeamMode ? groupTeamOf.get(p.id) : '';
  if (!t) return '';
  const label = { nyuruh: 'Team Nyuruh 👑', berpikir: 'Team Berpikir', kerja: 'Team Kerja', cek: 'Team Cek', cadangan: 'Team Cadangan' }[t];
  return '<span class="group-team-badge team-' + t + '">' + label + '</span>';
}
function groupTeamsPanelHTML(selected) {
  if (!groupTeamMode || !selected.length) return '';
  const teams = groupAssignTeams(selected);
  groupTeamOf = new Map();
  for (const [id] of GROUP_TEAMS) for (const p of teams[id]) if (!groupTeamOf.has(p.id)) groupTeamOf.set(p.id, id);
  const leader = groupTeamLeader(selected);
  const col = ([id, label, desc]) => '<div class="group-team team-' + id + '"><b>' + esc(label) + ' (' + teams[id].length + ')</b><span>' + esc(desc) + '</span>'
    + '<div class="group-team-members">' + (teams[id].map((p) => '<span class="group-team-member">' + esc(p.name) + (leader && p.id === leader.id && id === 'nyuruh' ? ' 👑' : '') + '</span>').join('') || '<span class="group-team-member">— failover ke peserta yang berhasil</span>') + '</div></div>';
  return '<div class="group-teams"><div class="group-teams-head">👑 <b>Ketua:</b> ' + esc(leader ? leader.name : '—')
    + ' (Team Nyuruh) • <b>Pembagi kerja:</b> orchestrator AkunHub — bagi lima team, urutkan tahap Nyuruh → Berpikir → Kerja → Cek, Team Cadangan siaga failover</div>'
    + '<div class="group-teams-grid">' + GROUP_TEAMS.map(col).join('') + '</div></div>';
}
function groupStatusLabel(st) {
  return { idle: 'Siap', sending: 'Mengirim…', waiting: 'Menunggu balasan…', writing: 'Menulis…', done: 'Selesai', failed: 'Gagal', stopped: 'Dihentikan', manual: 'Manual', support: 'Pendukung siap' }[st] || st;
}
function groupCardHTML(p) {
  const st = groupRunState.get(p.id) || { status: 'idle' };
  return '<article class="group-card" data-participant="' + esc(p.id) + '">'
    + '<div class="group-card-head"><span class="logo-tile">' + groupLogoHTML(p) + '</span><div><b class="group-name" style="' + groupBrandStyle(p) + '">' + esc(p.name) + '</b>'
    + '<span class="group-role">' + esc(p.kind === 'ai' ? (p.serviceName + ' • ' + groupRole(p)) : (p.sub || groupRole(p))) + '</span></div>'
    + groupTeamBadgeHTML(p)
    + '<span class="group-status st-' + esc(st.status) + '">' + esc(groupStatusLabel(st.status)) + '</span></div>'
    + (function () { const rl = groupReadinessLabel(p); const r = groupReadiness.get(p.id);
        return rl ? '<p class="group-readiness rd-' + rl.cls + '">' + esc(rl.text)
          + (r && r.error && rl.cls !== 'ready' && rl.cls !== 'checking' ? ' — ' + esc(r.error) : '') + '</p>' : ''; })()
    + (st.task ? '<p class="group-task">' + esc(st.task) + '</p>' : '')
    + (st.error ? '<p class="group-error">' + esc(st.error) + '</p>' : '')
    + (st.result ? '<div class="group-result"><div class="group-result-head"><span class="logo-tile xs">' + groupLogoHTML(p) + '</span>' + groupNameHTML(p) + '</div><div class="group-result-body">' + esc(st.result) + '</div></div>' : '')
    + '<div class="group-card-btns">'
    + '<button type="button" class="prov-btn primary" data-group-act="send-one" data-id="' + esc(p.id) + '">Kirim Otomatis</button>'
    + (p.account ? '<button type="button" class="prov-btn" data-group-act="open" data-id="' + esc(p.id) + '">Buka Akun</button>' : '')
    + '<button type="button" class="prov-btn" data-group-act="save-manual" data-id="' + esc(p.id) + '">Simpan Hasil</button>'
    + '</div><div class="group-manual" id="manual-' + esc(p.id.replace(/[^a-z0-9]/gi, '-')) + '" style="display:none">'
    + '<textarea rows="3" placeholder="Tempel balasan asli dari akun ini di sini…"></textarea>'
    + '<button type="button" class="prov-btn primary" data-group-act="save-manual-confirm" data-id="' + esc(p.id) + '">Simpan balasan ini</button></div></article>';
}
function groupProgressText() {
  const counts = {};
  for (const st of groupRunState.values()) counts[st.status] = (counts[st.status] || 0) + 1;
  const parts = [['sending', 'Mengirim'], ['waiting', 'Menunggu'], ['writing', 'Menulis'], ['done', 'Selesai'], ['failed', 'Gagal'], ['stopped', 'Dihentikan']]
    .filter(([k]) => counts[k]).map(([k, label]) => label + ' ' + counts[k]);
  return parts.length ? 'Progres: ' + parts.join(' • ') : '';
}
/* v1.1.95 LANCAR (user: tombol Kirim/Cek/Stop/Clear tidak
 * lancar): update DOM kartu di-batch per frame dan
 * digabung per peserta. Dulu 38 peserta berubah status
 * bersamaan = 38x ganti kartu + 38x bind logo + 38x hitung
 * progres dalam satu tick, main thread macet dan klik
 * berikutnya antre di belakangnya. State tetap berubah
 * seketika; yang di-batch hanya gambarnya (maks 1x/frame). */
let groupUiQueue = new Map(); /* participantId -> {p, partial} */
let groupUiRaf = 0;
function groupQueueCard(p, partial) {
  if (homePage !== 'group') return;
  const prev = groupUiQueue.get(p.id);
  groupUiQueue.set(p.id, { p, partial: !!(partial && (!prev || prev.partial)) });
  if (groupUiRaf) return;
  groupUiRaf = requestAnimationFrame(groupFlushCards);
}
function groupFlushCards() {
  groupUiRaf = 0;
  if (homePage !== 'group') { groupUiQueue.clear(); return; }
  const items = [...groupUiQueue.values()];
  groupUiQueue.clear();
  const cards = new Map();
  document.querySelectorAll('.group-card[data-participant]').forEach((c) => cards.set(c.dataset.participant, c));
  let replaced = false;
  for (const { p, partial } of items) {
    const card = cards.get(p.id);
    if (!card) continue;
    const st = groupRunState.get(p.id) || { status: 'idle' };
    if (partial && st.result) {
      const body = card.querySelector('.group-result-body');
      if (body) {
        if (body.textContent !== st.result) body.textContent = st.result;
        const chip = card.querySelector('.group-status');
        if (chip && chip.textContent !== 'Menulis…') { chip.textContent = 'Menulis…'; chip.className = 'group-status st-writing'; }
        continue;
      }
    }
    const tmp = document.createElement('div');
    tmp.innerHTML = groupCardHTML(p);
    card.replaceWith(tmp.firstElementChild);
    replaced = true;
  }
  if (replaced) bindCustomLogoFallbacks();
  const prog = document.getElementById('groupProgress');
  if (prog && !prog.dataset.feedback) prog.textContent = groupProgressText();
}
/* Tombol diperbarui DI TEMPAT, tidak pernah diganti node-nya
 * dan tidak pernah disabled: klik selalu sampai. */
function groupUpdateButtonsUI() {
  if (homePage !== 'group') return;
  const runBtn = document.getElementById('groupRunBtn');
  if (runBtn) {
    const n = groupSelected().length;
    runBtn.textContent = groupRunning ? 'Kirim ulang ke ' + n + ' peserta (batalkan run lama)' : 'Kirim ke ' + n + ' peserta';
    runBtn.disabled = false;
  }
  for (const id of ['groupCheckBtn', 'groupStopBtn', 'groupClearBtn']) {
    const b = document.getElementById(id);
    if (b) b.disabled = false;
  }
}
function groupFeedback(msg) {
  const prog = document.getElementById('groupProgress');
  if (prog) { prog.textContent = msg; prog.dataset.feedback = '1'; setTimeout(() => { delete prog.dataset.feedback; if (homePage === 'group') prog.textContent = groupProgressText() || msg; }, 4000); }
  toast(msg);
}
/* v1.1.61 prewarm: tab peserta dimuat di latar SEBELUM kirim
 * (saat Group Room/Pengendali dibuka) supaya fase kirim tidak
 * menunggu tab dingin 35 sekaligus. Sekali per himpunan peserta;
 * tab tetap tersembunyi, sesi/partisi per akun tetap terpisah. */
let groupPrewarmKey = '';
function groupPrewarm(participants) {
  if (!window.istana || !window.istana.groupPrewarmTabs) return;
  const list = (participants || []).filter((p) => p && p.account).map((p) => ({
    serviceId: p.account.serviceId, accountId: p.account.id, name: p.account.name,
    serviceName: p.serviceName || '', url: accountUrl(p.account), proxy: effectiveProxyOf(p.account),
  }));
  if (!list.length) return;
  const key = list.map((x) => x.serviceId + ':' + x.accountId).join('|');
  if (key === groupPrewarmKey) return;
  groupPrewarmKey = key;
  window.istana.groupPrewarmTabs(list).catch(() => { groupPrewarmKey = ''; });
}
/* v1.1.65 CEK KESIAPAN sebelum kirim (user 15:14): tiap peserta
 * web dicek nyata (tab hidup offscreen + kolom chat ketemu)
 * SEBELUM kirim. Hasil per peserta tampil di kartu: Siap /
 * Belum login / Kolom tidak ketemu. Kirim hanya ke yang Siap. */
let groupReadiness = new Map(); /* participantId -> {status,error,at} */
let groupReadinessInflight = null;
function groupWebAccount(p) {
  if (p.account) return p.account;
  if (p.agentId && GROUP_AGENT_WEB[p.agentId]) {
    const svc = SERVICES.find((s) => s.name.toLowerCase() === GROUP_AGENT_WEB[p.agentId].toLowerCase());
    return svc ? accounts.find((a) => a.serviceId === svc.id) || null : null;
  }
  return null;
}
function groupReadinessLabel(p) {
  /* v1.1.82 (user 07:57): "Kesiapan: mengecek..." JANGAN
   * ditampilkan. Belum dicek/mengecek = tidak ada tulisan;
   * yang tampil hanya hasil akhir Siap/Belum login/Kolom
   * tidak ketemu. */
  if (!groupWebAccount(p)) return null;
  const r = groupReadiness.get(p.id);
  if (!r || r.status === 'checking') return null;
  if (r.status === 'ready') return { cls: 'ready', text: 'Kesiapan: Siap ✓' };
  if (r.status === 'login') return { cls: 'login', text: 'Kesiapan: Belum login' };
  return { cls: 'no-composer', text: 'Kesiapan: Kolom tidak ketemu' };
}
async function groupEnsureReadiness(participants) {
  /* v1.1.82: kirim TIDAK boleh gagal hanya karena belum
   * dicek. Cek otomatis dulu dan TUNGGU hasilnya (termasuk
   * cek latar yang sedang jalan), baru putuskan siapa
   * dikirimi. Berlaku Group Room, Kirim Otomatis, Pengendali. */
  const web = (participants || []).filter((p) => groupWebAccount(p));
  if (!web.length) return groupReadiness;
  /* v1.1.95: bukti Siap yang masih segar (<30 detik) tidak
   * dicek ulang — perintah lagi langsung berangkat. Yang
   * belum terbukti tetap dicek dulu seperti aturan user. */
  if (web.every((p) => { const r = groupReadiness.get(p.id); return r && r.status === 'ready' && Date.now() - (r.at || 0) < 30000; })) return groupReadiness;
  /* v1.1.91: cek kesiapan berbatas waktu — IPC yang macet
   * tidak boleh membuat klik Kirim terasa mati selamanya.
   * Lewat batas, peserta yang belum terbukti tidak siap tetap
   * dicoba kirim (fase kirim memprobe kolomnya sendiri). */
  const deadline = Date.now() + 90000;
  await Promise.race([
    groupCheckReadiness(web, true).catch(() => {}),
    groupSleep(Math.max(0, deadline - Date.now())),
  ]);
  while (Date.now() < deadline) {
    const pending = web.filter((p) => {
      const r = groupReadiness.get(p.id);
      return !r || r.status === 'checking';
    });
    if (!pending.length) break;
    if (groupReadinessInflight) await Promise.race([groupReadinessInflight.catch(() => {}), groupSleep(Math.max(0, deadline - Date.now()))]);
    else await Promise.race([groupCheckReadiness(pending, true).catch(() => {}), groupSleep(Math.max(0, deadline - Date.now()))]);
    await groupSleep(250);
  }
  return groupReadiness;
}
async function groupCheckReadiness(participants, force) {
  const web = (participants || []).filter((p) => groupWebAccount(p));
  if (!web.length || !window.istana || !window.istana.groupCheckReadiness) return groupReadiness;
  const todo = force ? web : web.filter((p) => {
    const r = groupReadiness.get(p.id);
    return !r || (r.status !== 'ready' && Date.now() - (r.at || 0) > 60000);
  });
  if (!todo.length) return groupReadiness;
  if (groupReadinessInflight) { await groupReadinessInflight.catch(() => {}); return groupCheckReadiness(participants, force); }
  for (const p of todo) groupReadiness.set(p.id, { status: 'checking', error: '', at: Date.now() });
  groupUpdateReadinessUI();
  groupReadinessInflight = window.istana.groupCheckReadiness(todo.map((p) => {
    const acc = groupWebAccount(p); const svc = svcById(acc.serviceId);
    return { serviceId: svc.id, accountId: acc.id, name: acc.name, serviceName: svc.name, url: accountUrl(acc), proxy: effectiveProxyOf(acc) };
  })).then((res) => {
    const byKey = new Map(((res && res.results) || []).map((r) => [r.serviceId + ':' + r.accountId, r]));
    for (const p of todo) {
      const acc = groupWebAccount(p);
      const r = byKey.get(acc.serviceId + ':' + acc.id);
      groupReadiness.set(p.id, r
        ? { status: r.ready ? 'ready' : (r.status || 'no-composer'), error: r.error || '', at: Date.now() }
        : { status: 'no-composer', error: 'Cek kesiapan tidak menjawab.', at: Date.now() });
    }
  }).catch((e) => {
    for (const p of todo) groupReadiness.set(p.id, { status: 'no-composer', error: String(e.message || e), at: Date.now() });
  }).finally(() => { groupReadinessInflight = null; });
  await groupReadinessInflight;
  groupUpdateReadinessUI();
  return groupReadiness;
}
function groupReadyParticipants(participants) {
  const ready = []; const skipped = [];
  for (const p of participants || []) {
    if (!groupWebAccount(p)) { ready.push(p); continue; }
    const r = groupReadiness.get(p.id);
    if (!r || r.status === 'ready' || r.status === 'checking') ready.push(p);
    /* Belum dicek/masih mengecek BUKAN alasan gagal: peserta
     * tetap dicoba kirim (fase kirim memprobe kolomnya).
     * Yang ditandai tidak siap hanya yang terbukti belum
     * login / kolom tidak ketemu, dengan alasan aslinya. */
    else skipped.push({ p, reason: (r && r.error)
      || (r.status === 'login' ? 'Belum login di akun ini. Buka Akun dan login dulu.'
        : 'Kolom chat tidak ketemu di halaman akun ini.') });
  }
  return { ready, skipped };
}
/* v1.1.91 (user: tombol "Kirim ke 38 peserta" tidak bisa
 * diklik): hasil cek kesiapan TIDAK lagi render ulang seluruh
 * halaman. Render penuh mengganti tombol Kirim di tengah klik
 * (mousedown di tombol lama, mouseup di tombol baru = klik
 * hilang) dan terasa tombol mati. Sekarang hanya ringkasan +
 * baris kesiapan tiap kartu diperbarui di tempat; tombol,
 * kotak tugas, dan fokus tidak pernah diganti. */
function groupUpdateReadinessUI() {
  if (homePage !== 'group') return;
  const selected = groupSelected();
  const readyInfo = groupReadyParticipants(selected);
  const webSelected = selected.filter((p) => groupWebAccount(p));
  const settled = webSelected.every((p) => {
    const r = groupReadiness.get(p.id);
    return r && r.status !== 'checking';
  });
  const sum = document.getElementById('groupReadinessSummary');
  if (sum) {
    sum.textContent = webSelected.length && settled
      ? 'Kesiapan: ' + readyInfo.ready.filter((p) => groupWebAccount(p)).length + ' Siap dari ' + webSelected.length + ' peserta web'
        + (readyInfo.skipped.length ? ' • ' + readyInfo.skipped.length + ' tidak siap (tidak dikirimi)' : '')
      : '';
  }
  const cardMap = new Map();
  document.querySelectorAll('.group-card[data-participant]').forEach((c) => cardMap.set(c.dataset.participant, c));
  for (const p of selected) {
    const card = cardMap.get(p.id);
    if (!card) continue;
    const rl = groupReadinessLabel(p);
    const r = groupReadiness.get(p.id);
    let line = card.querySelector('.group-readiness');
    if (!rl) { if (line) line.remove(); continue; }
    if (!line) {
      line = document.createElement('p');
      const head = card.querySelector('.group-card-head');
      if (head && head.nextSibling) card.insertBefore(line, head.nextSibling);
      else card.appendChild(line);
    }
    line.className = 'group-readiness rd-' + rl.cls;
    line.textContent = rl.text + (r && r.error && rl.cls !== 'ready' && rl.cls !== 'checking' ? ' — ' + r.error : '');
  }
}
function renderGroupPage() {
  const el = $('#page-group');
  if (!el) return;
  /* v1.1.43: isi kolom tugas dijaga saat halaman digambar ulang
   * (mis. status bridge selesai dimuat, atau prompt dimuat dari
   * Prompt Library) — teks yang sudah ada tidak boleh hilang. */
  const keepGroupInput = ($('#groupInput') || {}).value || '';
  const { ai, agents, support } = groupParticipants();
  const selected = groupSelected();
  /* v1.1.82 ringan: tidak prewarm dobel — cek kesiapan di bawah sudah membuka/membuktikan tab peserta sekali saja. */
  /* v1.1.65: cek kesiapan otomatis saat peserta dipilih. */
  if (!groupRunning) groupCheckReadiness(selected).catch(() => {});
  const readyInfo = groupReadyParticipants(selected);
  const webSelected = selected.filter((p) => groupWebAccount(p));
  const readinessSettled = webSelected.every((p) => {
    const r = groupReadiness.get(p.id);
    return r && r.status !== 'checking';
  });
  const readinessSummary = webSelected.length && readinessSettled
    ? 'Kesiapan: ' + readyInfo.ready.filter((p) => groupWebAccount(p)).length + ' Siap dari ' + webSelected.length + ' peserta web'
      + (readyInfo.skipped.length ? ' • ' + readyInfo.skipped.length + ' tidak siap (tidak dikirimi)' : '')
    : '';
  const modes = GROUP_MODES.map(([id, label, desc]) => '<button type="button" class="group-mode' + (groupMode === id ? ' on' : '') + '" data-group-act="mode" data-mode="' + id + '"><b>' + esc(label) + '</b><span>' + esc(desc) + '</span></button>').join('');
  let personal = '';
  if (groupMode === 'personal') {
    const item = (p) => '<label class="group-check"><input type="checkbox" data-group-personal="' + esc(p.id) + '"' + (groupPersonal.has(p.id) ? ' checked' : '') + '><span class="logo-tile sm">' + groupLogoHTML(p) + '</span>' + groupNameHTML(p) + '</label>';
    personal = '<div class="group-personal"><h3>Centang peserta Personal</h3><div class="group-checks">'
      + ai.map(item).join('') + agents.map(item).join('') + support.map(item).join('') + '</div></div>';
  }
  const targetOpts = '<option value="all">@Semua Peserta (' + selected.length + ')</option>'
    + [...ai, ...agents].map((p) => '<option value="' + esc(p.id) + '"' + (groupTarget === p.id ? ' selected' : '') + '>@' + esc(p.name) + '</option>').join('');
  const teamsPanel = groupTeamsPanelHTML(selected); /* set groupTeamOf sebelum kartu digambar (badge team) */
  const cards = selected.map((p) => groupCardHTML(p)).join('');
  const history = [...groupSessions].reverse().slice(0, 5).map((g) => '<div class="group-history"><b>' + esc(g.text.slice(0, 140)) + '</b><span>' + esc(fmtLast(g.time)) + ' • ' + esc(g.mode || '') + ' • ' + (g.results || []).length + ' hasil</span></div>').join('');
  el.innerHTML = provHead('page.group.title', 'page.group.sub')
    + '<p class="prov-note">Komunikasi <b>beneran</b>, bukan virtual: pesan diisi ke kolom chat akun asli + tombol kirim diklik di latar (partisi login terpisah tetap, tanpa tab baru — tetap satu tab Group Room; Buka Akun baru memunculkan tab akunnya), balasan dipanen dari halaman asli lalu diteruskan ke peserta lain. Kalau kolom/tombol tidak ditemukan (UI berubah / belum login) peserta ditandai <b>gagal jujur</b> — pakai <b>Buka Akun + Simpan Hasil</b> manual. Tidak ada balasan karangan.</p>'
    + '<div class="group-modes">' + modes + '</div>' + personal + teamsPanel
    + '<div class="group-compose"><textarea id="groupInput" rows="3" placeholder="Tulis tugas untuk semua peserta… (mis. buatkan rencana konten 7 hari)">' + esc(keepGroupInput) + '</textarea>'
    + '<div class="group-compose-row"><select id="groupTarget">' + targetOpts + '</select>'
    + '<label class="group-toggle"><input type="checkbox" id="groupRelay"' + (groupAutoRelay ? ' checked' : '') + '> Auto-Relay</label>'
    + '<label class="group-toggle"><input type="checkbox" id="groupTeamMode"' + (groupTeamMode ? ' checked' : '') + '> Mode Team (Nyuruh → Berpikir → Kerja → Cek + Cadangan)</label>'
    + '<label>Ronde <select id="groupRounds">' + [1, 2, 3].map((n) => '<option value="' + n + '"' + (groupRounds === n ? ' selected' : '') + '>' + n + '</option>').join('') + '</select></label>'
    /* v1.1.61 bukti user 07:03: tombol Kirim SELALU bisa
     * dipencet — run lama yang macet tidak boleh mengunci.
     * Kirim baru otomatis membatalkan run lama (groupRun). */
    + '<button type="button" id="groupRunBtn" class="prov-btn primary group-run-btn" data-group-act="run">' + (groupRunning ? 'Kirim ulang ke ' : 'Kirim ke ') + selected.length + ' peserta' + (groupRunning ? ' (batalkan run lama)' : '') + '</button>'
    + '<button type="button" id="groupCheckBtn" class="prov-btn" data-group-act="check-ready">Cek Kesiapan</button>'
    + '<button type="button" id="groupStopBtn" class="prov-btn danger" data-group-act="stop">Stop</button>'
    + '<span class="group-hint" id="groupReadinessSummary">' + esc(readinessSummary) + '</span>'
    + '<button type="button" id="groupClearBtn" class="prov-btn" data-group-act="clear">Clear</button>'
    + '<span class="group-hint" id="groupProgress">' + esc(groupProgressText()) + '</span></div>'
    + '<div class="group-compose-row"><span>Folder proyek agent CLI:</span><span class="prov-code">' + esc(groupCliFolder || '(belum dipilih)') + '</span>'
    + '<button type="button" class="prov-btn" data-group-act="pick-folder">Pilih folder</button>'
    + '<span class="group-hint">Claude Code / Codex / Gemini CLI jalan mode prompt di folder ini; agent lain lewat akun web-nya atau manual jujur.</span></div></div>'
    + '<div class="group-bridge"><b>Local AI Agent Bridge</b> <span id="groupBridgeStatus">' + esc(bridgeStatusCache ? (bridgeStatusCache.running ? 'jalan di ' + bridgeStatusCache.url : 'tidak jalan' + (bridgeStatusCache.error ? ': ' + bridgeStatusCache.error : '')) : 'memeriksa…') + '</span>'
    + '<span class="group-hint">Agent eksternal berlabel “Antigravity” bisa mengirim instruksi lewat POST /api/group/send (header X-Bridge-Token). Antigravity <b>tidak otomatis tersambung</b> — ini hanya pintu masuk lokal bertoken di 127.0.0.1.</span>'
    + (bridgeTokenShown ? '<span class="prov-code">' + esc(bridgeTokenShown) + '</span>' : '')
    + '<button type="button" class="prov-btn" data-group-act="bridge-token">' + (bridgeTokenShown ? 'Sembunyikan token' : 'Tampilkan token') + '</button>'
    + '<button type="button" class="prov-btn" data-group-act="bridge-copy">Salin token</button>'
    + '<button type="button" class="prov-btn" data-group-act="bridge-regen">Buat token baru</button></div>'
    + (groupLog.length ? '<div class="group-log">' + groupLog.slice(-30).map((l) => '<div>' + esc(l) + '</div>').join('') + '</div>' : '')
    + '<div class="group-cards">' + (cards || '<div class="prov-empty">Tidak ada peserta pada mode ini. Tambahkan akun AI di Dashboard atau centang peserta Personal.</div>') + '</div>'
    + (history ? '<h3 class="group-h">Sesi tersimpan</h3>' + history : '');
  bindCustomLogoFallbacks();
  if (!bridgeStatusCache && window.istana.bridgeStatus) {
    window.istana.bridgeStatus().then((r) => { bridgeStatusCache = r; const bs = document.getElementById('groupBridgeStatus'); if (bs) bs.textContent = r && r.running ? 'jalan di ' + r.url : 'tidak jalan' + (r && r.error ? ': ' + r.error : ''); }).catch(() => { bridgeStatusCache = { running: false, error: 'tidak bisa dicek' }; });
  }
}
function groupSay(msg) { groupLog.push(new Date().toLocaleTimeString('id-ID') + ' — ' + msg); logEvent('Group Room: ' + msg); }
function groupSet(p, patch, ctx) {
  /* Hasil terlambat run yang sudah dihentikan/diganti tidak boleh
   * menimpa kartu run baru (akar macet sesudah Stop). */
  if (ctx && ctx.superseded) return;
  groupRunState.set(p.id, { ...(groupRunState.get(p.id) || { status: 'idle' }), ...patch });
  groupQueueCard(p, false); /* v1.1.95: gambar di-batch per frame */
}
/* v1.1.60: parsial mengalir — update HANYA teks hasil + chip
 * status kartu itu (textContent), bukan ganti seluruh kartu.
 * 35 peserta streaming bersamaan tidak membebani renderer. */
function groupSetPartial(p, text, ctx) {
  if (ctx && ctx.superseded) return;
  const prev = groupRunState.get(p.id) || { status: 'waiting' };
  groupRunState.set(p.id, { ...prev, status: 'writing', result: text, error: '' });
  groupQueueCard(p, true); /* v1.1.95: parsial 38 peserta digabung per frame */
}
function groupSleep(ms) { return new Promise((r) => setTimeout(r, ms)); }
/* v1.1.46: hanya balasan BARU sesudah baseline yang boleh jadi
 * hasil — teks lama di halaman (mis. jawaban generik sebelumnya)
 * tidak pernah dipanen sebagai balasan tugas ini. Balasan diterima
 * setelah indikator generating hilang DAN teksnya stabil dua
 * polling berturut-turut. Batas tunggu jelas: lewat 120 detik =
 * gagal jujur + tombol Kirim Otomatis untuk coba lagi, tidak mentok. */
function groupIsDisclaimerOnly(text) {
  const s = String(text || '').replace(/\s+/g, ' ').trim();
  return s.length > 0 && s.length <= 220 && /(can make mistakes|may make mistakes|dapat membuat kesalahan|bisa membuat kesalahan|mungkin membuat kesalahan|may display inaccurate|dapat menampilkan informasi yang tidak akurat)/i.test(s) && groupStripDisclaimerTail(s).length < 20;
}
/* Panen bersih: hanya jawaban BARU tugas ini. Disclaimer saja,
 * teks lama persis/terkandung baseline, gema prompt = ditolak
 * dengan alasan, tidak pernah diteruskan ke peserta lain. */
const GROUP_UI_CHROME_RE = /^(connecting|chats?|new chat|chat baru|message|pesan|send|kirim|stop|berhenti|copy|salin|retry|coba lagi|thinking|generating|menulis|mengetik|loading|memuat|upgrade|sign in|log ?in|masuk|share|bagikan|edit|delete|hapus|rename|search chats?|cari chat|history|riwayat|settings|pengaturan|profile|profil|message muse|message chatgpt|ask gemini|tanya gemini)$/i;
function groupStripDisclaimerTail(s) {
  return String(s || '').replace(/\s*(gemini|claude|chatgpt|muse|deepseek|ai)?\s*(can make mistakes|may make mistakes|dapat membuat kesalahan|bisa membuat kesalahan|mungkin membuat kesalahan|may display inaccurate|dapat menampilkan informasi yang tidak akurat)[^.]*\.?\s*([^.]*\b(double-check|periksa kembali|verify|verifikasi)\b[^.]*\.?)?\s*$/i, '').trim();
}
function groupClassifyHarvest(baselineTexts, baselineMain, text, prompt) {
  /* v1.5.17 panen bersih: sama persis dengan classifyHarvest di
   * group.js — disclaimer ekor dibuang, disclaimer saja/teks
   * UI/potongan teks lama/potongan prompt ditolak alasan asli. */
  let s = String(text || '').replace(/\s+/g, ' ').trim();
  if (!s) return { ok: false, reason: 'kosong' };
  if (groupIsDisclaimerOnly(s)) return { ok: false, reason: 'disclaimer' };
  s = groupStripDisclaimerTail(s);
  if (!s) return { ok: false, reason: 'disclaimer' };
  if (s.length <= 60 && GROUP_UI_CHROME_RE.test(s.replace(/[\u2026.]+$/, '').trim())) return { ok: false, reason: 'teks-ui' };
  const promptNorm = String(prompt || '').replace(/\s+/g, ' ').trim();
  const needle = promptNorm.slice(0, 80);
  if (needle && s.includes(needle)) return { ok: false, reason: 'gema-prompt' };
  if (promptNorm && s.length >= 30 && promptNorm.includes(s)) return { ok: false, reason: 'gema-prompt' };
  for (const b of baselineTexts || []) {
    const base = String(b || '').replace(/\s+/g, ' ').trim();
    if (!base) continue;
    if (s === base) return { ok: false, reason: 'teks-lama' };
    if (s.length >= 20 && base.includes(s)) return { ok: false, reason: 'teks-lama' };
    if (s.startsWith(base) && s.length > base.length + 2) {
      const tail = groupStripDisclaimerTail(s.slice(base.length).trim());
      if (tail && !groupIsDisclaimerOnly(tail)) return { ok: true, text: tail };
      return { ok: false, reason: 'teks-lama' };
    }
  }
  const main = String(baselineMain || '').replace(/\s+/g, ' ').trim();
  if (main && s.length >= 30 && main.includes(s)) return { ok: false, reason: 'teks-lama' };
  if (main && s.length >= 40 && main.includes(s.slice(0, 160))) return { ok: false, reason: 'teks-lama' };
  return { ok: true, text: s };
}
function groupNewReply(baselineTexts, texts, prompt) {
  let found = '';
  for (const t of texts || []) {
    const c = groupClassifyHarvest(baselineTexts, '', t, prompt);
    if (c.ok) found = c.text;
  }
  return found;
}
/* v1.1.61 TANPA ANTREAN (bukti video user 06:59: Antre 25 •
 * Mengirim 10, tidak ada balasan — user: "gak perlu antrian,
 * saya mau instan bales semua"): batas 10 fase kirim v1.1.60
 * DIHAPUS. Semua peserta kirim bersamaan seketika; tab peserta
 * di-prewarm saat Group Room/Pengendali dibuka supaya kirim
 * tidak menunggu tab dingin. Status Antre tidak ada lagi. */
async function groupSendWeb(p, text, ctx) {
  const acc = p.account;
  const svc = svcById(acc.serviceId);
  if (ctx && ctx.stopped) throw groupStoppedError();
  groupSet(p, { status: 'sending', error: '' }, ctx);
  const sent = await Promise.race([
    window.istana.groupSendToAccount({ serviceId: svc.id, accountId: acc.id, name: acc.name, serviceName: svc.name, url: accountUrl(acc), proxy: effectiveProxyOf(acc), text, runId: ctx ? ctx.id : '' }),
    groupSleep(90000).then(() => ({ ok: false, error: 'Timeout fase kirim 90 detik — halaman akun tidak merespons. Buka Akun untuk memeriksa halaman chat, lalu kirim ulang.' })),
  ]);
  if (ctx && ctx.stopped) throw groupStoppedError();
  if (!sent || !sent.ok) {
    if (sent && sent.cancelled) throw groupStoppedError();
    const sendErr = new Error((sent && sent.error) || 'Gagal mengirim ke akun.');
    /* v1.5.17: kiriman yang mungkin sudah terkirim tapi tidak
     * terverifikasi TIDAK dikirim ulang (akar terkirim dobel). */
    if (sent && sent.sentUnknown) sendErr.sentVerified = true;
    throw sendErr;
  }
  groupSet(p, { status: 'waiting', error: '' }, ctx);
  const baselineTexts = sent.baselineTexts || (sent.baselineText ? [sent.baselineText] : []);
  const baselineCount = sent.baselineCount != null ? sent.baselineCount : baselineTexts.length;
  const needle = String(text || '').replace(/\s+/g, ' ').trim().slice(0, 80);
  const startedAt = Date.now();
  let deadline = startedAt + 120000; /* v1.1.72 memanjang bila teks bertambah */
  const baselineMain = String(sent.baselineMain || '');
  let last = '';
  let stablePolls = 0;
  let writingShown = false;
  let sawDisclaimer = false;
  let sawOld = false;
  while (Date.now() < deadline) {
    if (ctx && ctx.stopped) throw groupStoppedError();
    /* v1.1.60: panen membaca cache MutationObserver di halaman
     * (ringan) tiap 300ms di awal — parsial pertama tampil di
     * kartu <=1 detik sesudah AI mulai menulis, lalu mengalir.
     * Kecepatan AI membalas sendiri di luar kendali aplikasi;
     * yang dijamin: kirim seketika + parsial tampil seketika. */
    const elapsed = Date.now() - startedAt;
    await groupSleep(elapsed < 10000 ? 300 : elapsed < 30000 ? 700 : 1200);
    if (ctx && ctx.stopped) throw groupStoppedError();
    const h = await window.istana.groupHarvestAccount({ serviceId: svc.id, accountId: acc.id, serviceName: svc.name }).catch(() => null);
    if (!h || !h.ok) continue;
    /* Panen bersih: TANPA diff mainTail (itu yang membawa teks
     * lama/sidebar/disclaimer masuk). Hanya teks elemen balasan
     * yang lolos klasifikasi jawaban-baru. */
    /* v1.5.17: klasifikasi SEMUA kandidat panen, ambil jawaban
     * BARU terakhir yang lolos — elemen paling akhir DOM sering
     * footer/saran/UI, jawaban aslinya ada sebelum itu. */
    const candTexts = (Array.isArray(h.texts) && h.texts.length) ? h.texts : [String(h.text || '')];
    let cls = { ok: false, reason: 'kosong' };
    for (const ct of candTexts) {
      const c = groupClassifyHarvest(baselineTexts, baselineMain, String(ct || ''), text);
      if (c.ok) cls = c;
      else if (!cls.ok && c.reason !== 'kosong') cls = c;
    }
    if (!cls.ok) {
      stablePolls = 0;
      if (cls.reason === 'disclaimer') sawDisclaimer = true;
      if (cls.reason === 'teks-lama') sawOld = true;
      if (h.generating && !writingShown) { writingShown = true; groupSet(p, { status: 'writing', error: '' }, ctx); }
      /* Disclaimer/teks lama stabil + tidak generating sesudah
       * masa tunggu wajar = gagal alasan asli, bukan hasil. */
      if (!h.generating && elapsed > 20000 && (sawDisclaimer || sawOld)) {
        const err = new Error(sawDisclaimer
          ? 'Balasan yang terpanen hanya disclaimer layanan, bukan jawaban tugas ini. Buka akun untuk memeriksa, lalu Simpan Hasil manual.'
          : 'Balasan yang terpanen teks lama dari percakapan sebelumnya, bukan jawaban tugas ini. Buka akun untuk memeriksa, lalu Simpan Hasil manual.');
        err.sentVerified = true; /* sudah terkirim: jangan kirim ulang */
        throw err;
      }
      continue;
    }
    const freshText = cls.text;
    if (freshText !== last) {
      last = freshText;
      stablePolls = 0;
      writingShown = true;
      /* Teks bertambah = AI masih menulis: jangan timeout. */
      deadline = Math.max(deadline, Math.min(startedAt + 600000, Date.now() + 90000));
      groupSetPartial(p, freshText, ctx);
      continue;
    }
    stablePolls += 1;
    /* Stabil 2 polling + tidak generating = selesai. Stabil
     * 5 polling walau flag generating macet (tombol Stop palsu
     * di DOM Muse) juga selesai — teksnya sudah utuh. */
    if ((!h.generating && stablePolls >= 2) || stablePolls >= 5) return freshText;
  }
  if (last) return last;
  const timeoutErr = new Error('Tidak ada balasan baru yang bisa dipanen dalam 120 detik. Buka akun untuk memeriksa, tekan Kirim Otomatis untuk coba lagi, atau Simpan Hasil manual.');
  timeoutErr.sentVerified = true; /* terkirim terverifikasi: retry tidak boleh mengirim ulang */
  throw timeoutErr;
}
/* v1.1.61: tanpa antrean juga untuk agent CLI — semua berangkat bersamaan. */
async function groupSendParticipant(p, text, ctx) {
  const run = ctx || groupNewRun('single');
  groupSet(p, { status: 'sending', error: '', task: text.slice(0, 220) }, run);
  if (p.kind === 'support') {
    let note = p.sub;
    if (p.id === 'support:router' && window.istana.routerStatus) {
      const r = await window.istana.routerStatus().catch(() => null);
      note = r && r.status && r.status.running ? 'Router lokal jalan di 127.0.0.1:8317 — fallback API siap.' : 'Router lokal tidak jalan — nyalakan di Endpoint/Settings bila ingin fallback API.';
    }
    groupSet(p, { status: 'support', result: note }, run);
    return { ok: true, text: note, support: true };
  }
  try {
    if (run.stopped) throw groupStoppedError();
    let reply = '';
    if (p.kind === 'ai') reply = await groupSendWeb(p, text, run);
    else if (GROUP_CLI_PROMPT[p.agentId]) {
      if (!groupCliFolder) throw new Error('Folder proyek agent CLI belum dipilih di Group Room.');
      const r = await window.istana.cliRunPrompt({ name: GROUP_CLI_PROMPT[p.agentId], prompt: text, folder: groupCliFolder, useRouter: p.agentId !== 'gemini-cli' });
      if (run.stopped) throw groupStoppedError();
      if (!r || !r.ok) throw new Error((r && r.error) || 'CLI gagal.');
      reply = r.text;
    } else if (GROUP_AGENT_WEB[p.agentId]) {
      const svcName = GROUP_AGENT_WEB[p.agentId];
      const svc = SERVICES.find((s) => s.name.toLowerCase() === svcName.toLowerCase());
      const acc = svc ? accounts.find((a) => a.serviceId === svc.id) : null;
      if (!acc) throw new Error('Belum ada akun ' + svcName + ' di AkunHub — tambahkan akunnya dulu, atau Simpan Hasil manual.');
      reply = await groupSendWeb({ ...p, account: acc }, text, run);
    } else {
      throw new Error('Agent ini tidak punya jalur kirim otomatis yang aman — jalankan di hub/CLI-nya lalu Simpan Hasil manual di sini.');
    }
    groupSet(p, { status: 'done', result: reply, error: '' }, run);
    return { ok: true, text: reply };
  } catch (e) {
    if (e.stopped || run.stopped) {
      groupSet(p, { status: 'stopped', error: '' }, run);
      return { ok: false, stopped: true, error: 'Dihentikan user.' };
    }
    /* v1.1.61: alasan gagal spesifik di kartu, bukan Mengirim
     * diam — belum login / kolom tidak ditemukan / timeout /
     * tidak terverifikasi, detail aslinya tetap ditampilkan. */
    const raw = String(e.message || e);
    /* v1.1.65: urutan penting — teks timeout lama mengandung
     * kata "login" dan salah divonis "Belum login" (bukti user
     * 15:13). Vonis login hanya dari bukti halaman login. */
    const reason = /timeout fase kirim/i.test(raw) ? 'Timeout fase kirim. '
      : /kolom chat tidak (ditemukan|ketemu)/i.test(raw) ? 'Kolom chat tidak ketemu. '
      : /halaman login|belum login/i.test(raw) ? 'Belum login di akun ini. '
      : /timeout|tidak ada balasan/i.test(raw) ? 'Timeout menunggu balasan. '
      : /tidak terverifikasi/i.test(raw) ? 'Pengiriman tidak terverifikasi. '
      : /tidak berhasil masuk/i.test(raw) ? 'Teks tidak masuk ke kolom chat. ' : '';
    groupSet(p, { status: 'failed', error: reason + raw }, run);
    return { ok: false, error: reason + raw, sentVerified: !!e.sentVerified };
  }
}
/* v1.1.72 RETRY CERDAS chat-all (user 17:18 "dikhususkan
 * ketika chat all harus bisa sampai berhasil"): peserta gagal
 * dicoba lagi sampai 3x dengan strategi berubah — percobaan 2
 * cek kesiapan ulang (probe/reload lembut) lalu kirim lagi,
 * percobaan 3 prompt dipadatkan. Gagal permanen (belum login,
 * belum ada akun, tidak ada jalur otomatis) TIDAK di-retry.
 * Status kartu jujur menampilkan percobaan ke berapa. */
function groupRetryable(error, result) {
  if (result && result.sentVerified) return false; /* sudah terkirim: satu kiriman per peserta per ronde */
  return !/belum login|halaman login|belum ada akun|tidak punya jalur|folder proyek|dihentikan|hanya disclaimer|teks lama dari percakapan/i.test(String(error || ''));
}
async function groupSendWithRetry(p, prompt, ctx, maxAttempts) {
  const max = Math.max(1, maxAttempts || 3);
  let r = null;
  for (let attempt = 1; attempt <= max; attempt += 1) {
    if (ctx && ctx.stopped) return { ok: false, stopped: true, error: 'Dihentikan user.' };
    const text = attempt >= 3
      ? String(prompt).slice(0, 900) + '\n\nJawab langsung dan ringkas.'
      : prompt;
    r = await groupSendParticipant(p, text, ctx);
    if (r.ok || r.stopped || attempt === max || !groupRetryable(r.error, r)) return r;
    groupSay(p.name + ' gagal (' + r.error + ') — percobaan ulang ' + (attempt + 1) + '/' + max + '…');
    groupSet(p, { status: 'sending', error: 'Percobaan ulang ' + (attempt + 1) + '/' + max + ' — ' + r.error }, ctx);
    await groupSleep(1500 * attempt);
    if (groupWebAccount(p)) await groupCheckReadiness([p], true).catch(() => {});
  }
  return r;
}
/* Finalisasi sesi sekali saja per run: Stop memanggil ini seketika
 * (hasil parsial tersimpan, tombol bebas), penyelesaian alami run
 * lama sesudahnya tidak menimpa apa pun. */
async function groupFinalizeRun(ctx) {
  if (!ctx || ctx.finalized) return;
  ctx.finalized = true;
  const { session, participants, task } = ctx;
  session.status = ctx.stopped ? 'dihentikan' : 'selesai';
  session.results = participants.map((p) => { const st = groupRunState.get(p.id) || {}; return { participantId: p.id, name: p.name, status: st.status || 'idle', result: st.result || '', error: st.error || '', time: new Date().toISOString() }; });
  groupSessions = [...groupSessions.filter((g) => g.id !== session.id), session].slice(-20);
  await persist();
  if (typeof notifyEvent === 'function') {
    const doneN = session.results.filter((r) => r.status === 'done' || r.status === 'manual' || r.status === 'support').length;
    const failN = session.results.filter((r) => r.status === 'failed').length;
    if (ctx.stopped) notifyEvent('group', 'Sesi Group Room dihentikan', doneN + ' peserta selesai, ' + failN + ' gagal. Tugas: ' + task.slice(0, 120), 'group');
    else if (doneN > 0) notifyEvent('group', 'Sesi Group Room selesai', doneN + ' peserta membalas' + (failN ? ', ' + failN + ' gagal (failover terlihat di kartu)' : '') + '. Tugas: ' + task.slice(0, 120), 'group');
    else notifyEvent('group', 'Sesi Group Room gagal', 'Tidak ada peserta yang berhasil membalas (' + failN + ' gagal). Tugas: ' + task.slice(0, 120), 'group');
  }
  groupSay(ctx.stopped ? 'Dihentikan user. Hasil parsial tersimpan — kirim ulang bisa langsung, tanpa restart.' : groupTeamMode ? 'Selesai. Hasil final = balasan asli Team Cek di kartu masing-masing; Team Nyuruh/Berpikir/Kerja tersimpan di kartunya (tidak dikarang).' : 'Selesai. Sintesis orchestrator = gabungan balasan asli peserta di kartu masing-masing (tidak dikarang).');
  if (groupActiveRun === ctx) { groupActiveRun = null; groupRunning = false; }
  /* Selesai run: tab peserta latar dikembalikan ke batas tab hidup
   * (tidur, sesi tetap login) supaya dispatch massal tidak
   * meninggalkan 35 view hidup yang bikin lemot. */
  if (window.istana && window.istana.groupReleaseTabs) {
    window.istana.groupReleaseTabs(participants.filter((p) => p.account).map((p) => ({ serviceId: p.account.serviceId, accountId: p.account.id }))).catch(() => {});
  }
  groupUpdateButtonsUI(); /* v1.1.95: tanpa render penuh 38 kartu */
}
async function groupRun(task, sessionId) {
  const selectedAll = groupSelected();
  if (!task || !selectedAll.length) {
    toast(!selectedAll.length ? 'Pilih peserta dulu.' : 'Tulis tugasnya dulu di kotak instruksi.');
    const input = $('#groupInput'); if (input) input.focus();
    return;
  }
  /* v1.1.91 (user: tombol Kirim tidak bisa diklik): klik
   * LANGSUNG memberi umpan balik seketika — run dimulai,
   * tombol berubah "Kirim ulang … (batalkan run lama)" dan
   * tetap bisa diklik, Stop aktif, log + toast tampil —
   * SEBELUM cek kesiapan yang bisa lama. Dulu klik masuk ke
   * cek kesiapan diam-diam tanpa perubahan apa pun di layar,
   * jadi terasa tombol mati. Run baru menggantikan run lama
   * yang masih winding-down: batalkan + tandai superseded
   * supaya hasilnya tidak menimpa. */
  if (groupActiveRun) {
    const old = groupActiveRun;
    groupCancelRun(old);
    for (const p of old.participants || []) {
      const st = groupRunState.get(p.id);
      if (st && ['sending', 'waiting', 'writing'].includes(st.status)) groupRunState.set(p.id, { ...st, status: 'stopped', error: '' });
    }
    old.superseded = true;
    groupSay('Run lama dibatalkan otomatis oleh kirim baru.');
    /* v1.1.95: finalisasi run lama jalan di latar, kirim baru
     * tidak menunggu sedetik pun. */
    groupFinalizeRun(old).catch(() => {});
  }
  const ctx = groupNewRun('group');
  groupActiveRun = ctx;
  groupRunning = true; groupLog = [];
  const session = { id: sessionId || ('group-' + Date.now()), text: task, mode: groupMode, source: sessionId ? 'bridge-antigravity' : 'user', time: new Date().toISOString(), status: 'jalan', results: [] };
  ctx.session = session; ctx.participants = selectedAll; ctx.task = task;
  groupSay('Menyiapkan kiriman ke ' + selectedAll.length + ' peserta…');
  groupFeedback('Menyiapkan kiriman ke ' + selectedAll.length + ' peserta…');
  groupUpdateButtonsUI();
  /* v1.1.65 CEK DULU SEBELUM KIRIM (user 15:14): peserta web
   * dibuktikan siap (kolom chat ketemu di tab offscreen);
   * yang tidak siap ditandai alasannya dan TIDAK dikirimi —
   * tidak ada lagi kirim massal lalu gagal semua. Tanpa teks
   * status internal di layar (user 07:57). */
  await groupEnsureReadiness(selectedAll);
  if (ctx.stopped || ctx.superseded) return; /* Stop/kirim baru sudah memfinalisasi */
  const { ready: participants, skipped } = groupReadyParticipants(selectedAll);
  for (const s of skipped) {
    groupRunState.set(s.p.id, { status: 'failed', error: 'Tidak dikirimi — tidak siap: ' + s.reason, result: '', task: '' });
    groupSay(s.p.name + ' tidak siap (' + s.reason + ') — tidak dikirimi.');
  }
  if (!participants.length) {
    toast('Tidak ada peserta yang siap — lihat alasan kesiapan di tiap kartu.');
    await groupFinalizeRun(ctx);
    return;
  }
  for (const p of participants) { groupRunState.set(p.id, { status: 'sending', error: '', result: '', task: '' }); groupQueueCard(p, false); }
  for (const s of skipped) groupQueueCard(s.p, false);
  groupSay('Orchestrator mengirim ke ' + participants.length + ' peserta SIAP (' + GROUP_MODES.find((m) => m[0] === groupMode)[1] + ') — semua berangkat bersamaan seketika, tanpa antre gelombang.' + (skipped.length ? ' ' + skipped.length + ' tidak siap tidak dikirimi.' : ''));
  groupUpdateButtonsUI();
  const replies = new Map();
  ctx.roundsDone = ctx.roundsDone || new Set();
  ctx.failoverDone = ctx.failoverDone || new Set();
  /* v1.5.17 Mode Team lima team: ketua membagi peserta siap
   * jadi Nyuruh/Berpikir/Kerja/Cek/Cadangan lalu tahap
   * jalan berurutan; anggota satu team berangkat bersamaan.
   * Mode Team mati = ronde lama persis seperti sebelumnya. */
  const teams = groupTeamMode ? groupAssignTeams(participants) : null;
  if (teams) {
    groupTeamOf = new Map();
    for (const [id] of GROUP_TEAMS) for (const p of teams[id]) if (!groupTeamOf.has(p.id)) groupTeamOf.set(p.id, id);
    const leader = groupTeamLeader(participants);
    groupSay('Ketua membagi kerja — ' + GROUP_TEAMS.map(([id, label]) => label + ': ' + (teams[id].map((p) => p.name).join(', ') || '—')).join(' • ')
      + (leader ? ' • Ketua lapangan: ' + leader.name : '') + '.');
    for (const p of participants) groupQueueCard(p, false);
  }
  const stagePrompt = (stage, p, digest) => {
    if (stage.id === 'nyuruh') return 'Kamu Team Nyuruh (ketua) di Group Room AkunHub. Peranmu: ' + groupRole(p) + '.\n\nTugas user:\n' + task + '\n\nTugas Team Nyuruh: bagi tugas ini jadi bagian kerja yang jelas, pertanyaan kunci yang harus dijawab Team Berpikir, dan kriteria hasil yang bagus untuk Team Kerja dan Team Cek. Jangan kerjakan hasil finalnya dulu.';
    if (stage.id === 'berpikir') return 'Kamu Team Berpikir di Group Room AkunHub. Peranmu: ' + groupRole(p) + '.\n\nTugas user:\n' + task + '\n\nPembagian ketua Team Nyuruh:\n' + (digest || '(Team Nyuruh tidak ada yang berhasil — buat rencana langsung dari tugas user)') + '\n\nTugas Team Berpikir: buat rencana dan jawaban selengkap dan seakurat mungkin, nilai pilihan yang ada. Hasil akhir siap pakai dibuat Team Kerja sesudah ini.';
    if (stage.id === 'kerja') return 'Kamu Team Kerja di Group Room AkunHub. Peranmu: ' + groupRole(p) + '.\n\nTugas user:\n' + task + '\n\nRencana/jawaban Team Berpikir:\n' + (digest || '(Team Berpikir tidak ada yang berhasil — kerjakan langsung tugas user)') + '\n\nTugas Team Kerja: eksekusi jadi keluaran siap pakai plus langkah konkret bila relevan. Team Cek akan memeriksa sesudah ini.';
    if (stage.id === 'cek') return 'Kamu Team Cek di Group Room AkunHub. Peranmu: ' + groupRole(p) + '.\n\nTugas user:\n' + task + '\n\nHasil Team Kerja:\n' + (digest || '(Team Kerja tidak ada yang berhasil — buat hasil final langsung dari tugas user)') + '\n\nTugas Team Cek: periksa kesalahan, kelemahan, dan bagian yang kotor dari hasil di atas, perbaiki, lalu keluarkan hasil FINAL bersih siap pakai. Jangan ulangi mentah-mentah.';
    return stage.round === 1
      ? 'Kamu peserta Group Room AkunHub. Peranmu: ' + groupRole(p) + '.\n\nTugas user:\n' + task + '\n\nKerjakan bagianmu sebaik mungkin. Jawab langsung hasilnya.'
      : 'Kamu peserta Group Room AkunHub, ronde ' + stage.round + '. Peranmu: ' + groupRole(p) + '.\n\nTugas user:\n' + task + '\n\nHasil peserta lain ronde sebelumnya:\n' + digest + '\n\nTanggapi, perbaiki kelemahan, dan sempurnakan hasil akhir. Jangan ulangi mentah-mentah.';
  };
  const stages = teams
    ? GROUP_TEAMS.filter(([id]) => GROUP_TEAM_STAGES.includes(id)).map(([id, label]) => ({ id, label, members: teams[id] })).filter((st) => st.members.length)
    : Array.from({ length: groupAutoRelay ? groupRounds : 1 }, (_, i) => ({ id: 'ronde-' + (i + 1), label: 'Ronde ' + (i + 1), round: i + 1, members: participants }));
  let prevDigest = '';
  for (const stage of stages) {
    if (ctx.stopped) break;
    if (ctx.roundsDone.has(stage.id)) continue; /* satu tahap sekali per tugas */
    ctx.roundsDone.add(stage.id);
    groupSay(teams ? 'Tahap ' + stage.label + ' dimulai (' + stage.members.length + ' peserta).'
      : 'Ronde ' + stage.round + ' dari ' + stages.length + ' dimulai.');
    if (teams) for (const p of stage.members) groupSet(p, { status: 'sending', error: '', task: stage.label + ' — ' + groupRole(p) }, ctx);
    const stageReplies = new Map();
    /* DISPATCH SEKETIKA: semua anggota tahap ini mulai kirim
     * pada tick yang sama, tanpa antrean gelombang buatan.
     * Peserta gagal/timeout tidak menahan yang lain. */
    const results = await groupPool(stage.members, stage.members.length, ctx, async (p) => {
      const r = await groupSendWithRetry(p, stagePrompt(stage, p, prevDigest), ctx, 3);
      if (r.ok && !r.support) { stageReplies.set(p.name, r.text); replies.set(p.name, r.text); }
      return { p, r };
    });
    if (ctx.stopped) break;
    /* Failover ketua: bagian peserta gagal dialihkan ke peserta
     * yang berhasil di tahap ini; kalau satu team gagal semua,
     * dialihkan ke peserta siap lain di luar team itu. Satu
     * cadangan mengambil paling banyak satu bagian per tahap. */
    const failures = results.filter((x) => x && !x.r.ok && !x.r.stopped && x.p.kind !== 'support');
    const sameStageOk = stage.members.filter((p) => p.kind !== 'support' && stageReplies.has(p.name));
    const otherReady = participants.filter((p) => p.kind !== 'support' && !stage.members.includes(p));
    /* Team Cadangan diaktifkan duluan untuk failover, baru
     * peserta berhasil tahap ini, baru peserta siap lain. */
    const cadanganReady = teams ? teams.cadangan.filter((p) => p.kind !== 'support' && !stage.members.includes(p)) : [];
    const reserves = [...cadanganReady, ...sameStageOk, ...otherReady.filter((p) => !cadanganReady.includes(p))];
    if (failures.length && reserves.length) {
      const freshFailures = failures.filter((f) => !ctx.failoverDone.has(stage.id + ':' + f.p.id));
      freshFailures.forEach((f) => ctx.failoverDone.add(stage.id + ':' + f.p.id)); /* failover sekali per peserta gagal per tahap */
      const assignments = freshFailures.slice(0, reserves.length).map((f, i) => ({ failed: f.p, error: f.r.error, reserve: reserves[i] }));
      for (const a of assignments) groupSay('Ketua: ' + a.failed.name + ' gagal (' + a.error + ') — failover' + (teams && teams.cadangan.includes(a.reserve) ? ' Team Cadangan' : '') + ', bagiannya dialihkan ke ' + a.reserve.name + '.');
      if (freshFailures.length > assignments.length) groupSay((freshFailures.length - assignments.length) + ' peserta gagal lain tidak ada cadangan tersisa.');
      await groupPool(assignments, assignments.length, ctx, async (a) => {
        const fr = await groupSendWithRetry(a.reserve, 'Failover Group Room (' + stage.label + '): peserta ' + a.failed.name + ' gagal/tidak merespons. Ambil alih bagian kerjanya.\n\n' + stagePrompt(stage, a.failed, prevDigest), ctx, 2);
        if (fr.ok && !fr.support) { stageReplies.set(a.reserve.name, fr.text); replies.set(a.reserve.name, fr.text); }
        return fr;
      });
    } else if (failures.length) {
      groupSay(failures.length + ' peserta gagal — tidak ada peserta cadangan yang berhasil.');
    }
    if (stageReplies.size) {
      prevDigest = [...stageReplies.entries()].map(([name, text]) => '[' + name + '] ' + String(text).slice(0, 1500)).join('\n\n');
    }
    if (teams) groupSay('Tahap ' + stage.label + ' selesai: ' + stageReplies.size + ' balasan asli masuk' + (failures.length ? ', ' + failures.length + ' gagal (failover di atas)' : '') + '.');
  }
  await groupFinalizeRun(ctx);
}
/* v1.1.95: Stop membuka kunci SEKETIKA di tick klik yang
 * sama; simpan hasil parsial jalan di latar. */
function groupStopNow() {
  const ctx = groupActiveRun;
  if (!ctx) { groupFeedback('Tidak ada run yang jalan.'); return false; }
  groupCancelRun(ctx);
  for (const p of ctx.participants || []) {
    const st = groupRunState.get(p.id);
    if (st && ['sending', 'waiting', 'writing'].includes(st.status)) {
      groupRunState.set(p.id, { ...st, status: 'stopped', error: '' });
      groupQueueCard(p, false);
    }
  }
  groupSay('Stop diminta user.');
  ctx.superseded = true; /* hasil terlambat tidak menimpa kartu */
  groupActiveRun = null; groupRunning = false;
  groupUpdateButtonsUI();
  groupFeedback('Dihentikan. Bisa kirim perintah lagi sekarang.');
  groupFinalizeRun(ctx).catch(() => {});
  return true;
}
/* v1.1.95: Clear bersih seketika di tempat, tanpa render
 * penuh; run yang jalan dibatalkan bersih dulu. */
function groupClearNow() {
  if (groupActiveRun) { groupCancelRun(groupActiveRun); groupActiveRun.superseded = true; groupActiveRun.finalized = true; groupActiveRun = null; groupRunning = false; }
  groupRunState = new Map(); groupLog = [];
  const logEl = document.querySelector('.group-log');
  if (logEl) logEl.remove();
  for (const p of groupSelected()) groupQueueCard(p, false);
  const prog = document.getElementById('groupProgress');
  if (prog) prog.textContent = '';
  groupUpdateButtonsUI();
  groupFeedback('Bersih. Siap perintah baru.');
}
document.addEventListener('click', async (e) => {
  const el = e.target.closest('[data-group-act]');
  if (!el) return;
  const act = el.dataset.groupAct;
  const participants = groupSelected();
  const findP = () => [...groupParticipants().ai, ...groupParticipants().agents, ...groupParticipants().support].find((p) => p.id === el.dataset.id);
  if (act === 'mode') { groupMode = el.dataset.mode; renderGroupPage(); }
  else if (act === 'check-ready') {
    /* v1.1.95: respon seketika, cek jalan di latar, hasil
     * diperbarui di tempat — UI tidak pernah memblokir. */
    groupFeedback('Menyiapkan peserta…');
    groupCheckReadiness(groupSelected(), true).then(() => {
      const info = groupReadyParticipants(groupSelected());
      groupFeedback('Kesiapan: ' + info.ready.filter((p) => groupWebAccount(p)).length + ' Siap, ' + info.skipped.length + ' tidak siap.');
      groupUpdateReadinessUI();
    }).catch(() => {});
  }
  else if (act === 'run') {
    groupTarget = $('#groupTarget') ? $('#groupTarget').value : 'all';
    groupAutoRelay = $('#groupRelay') ? $('#groupRelay').checked : true;
    groupTeamMode = $('#groupTeamMode') ? $('#groupTeamMode').checked : true;
    groupRounds = $('#groupRounds') ? Number($('#groupRounds').value) : 2;
    const task = $('#groupInput') ? $('#groupInput').value.trim() : '';
    /* v1.1.95: umpan balik pada tick klik yang sama (<100ms),
     * kerja berat mulai frame berikutnya supaya klik selalu
     * terasa sampai. Tombol tidak pernah disabled; klik lagi
     * membatalkan run lama dan kirim perintah baru. */
    if (task) groupFeedback('Menyiapkan kiriman…');
    requestAnimationFrame(() => { groupRun(task).catch(() => {}); });
  } else if (act === 'stop') {
    groupStopNow();
  }
  else if (act === 'clear') {
    groupClearNow();
  }
  else if (act === 'pick-folder') {
    const r = await window.istana.cliPickFolder();
    if (r && r.ok) { groupCliFolder = r.folder; renderGroupPage(); }
  } else if (act === 'send-one') {
    const p = findP();
    const task = $('#groupInput') ? $('#groupInput').value.trim() : '';
    if (!p || !task) { toast('Tulis tugasnya dulu di kotak instruksi.'); return; }
    await groupEnsureReadiness([p]);
    const gate = groupReadyParticipants([p]);
    if (gate.skipped.length) {
      groupSet(p, { status: 'failed', error: 'Tidak dikirimi — tidak siap: ' + gate.skipped[0].reason });
      toast(p.name + ' tidak siap: ' + gate.skipped[0].reason);
      renderGroupPage();
      return;
    }
    await groupSendParticipant(p, task, groupNewRun('single'));
  } else if (act === 'open') {
    const p = findP();
    if (p && p.account) openAccount(p.account);
    else if (p && GROUP_AGENT_WEB[p.agentId]) {
      const svc = SERVICES.find((s) => s.name.toLowerCase() === GROUP_AGENT_WEB[p.agentId].toLowerCase());
      const acc = svc ? accounts.find((a) => a.serviceId === svc.id) : null;
      if (acc) openAccount(acc); else toast('Belum ada akun untuk agent ini.');
    }
  } else if (act === 'save-manual') {
    const box = document.getElementById('manual-' + el.dataset.id.replace(/[^a-z0-9]/gi, '-'));
    if (box) box.style.display = box.style.display === 'none' ? '' : 'none';
  } else if (act === 'save-manual-confirm') {
    const p = findP();
    const box = document.getElementById('manual-' + el.dataset.id.replace(/[^a-z0-9]/gi, '-'));
    const text = box ? box.querySelector('textarea').value.trim() : '';
    if (!p || !text) { toast('Tempel balasan aslinya dulu.'); return; }
    groupSet(p, { status: 'manual', result: text, error: '' });
    const session = { id: 'manual-' + Date.now(), text: ($('#groupInput') && $('#groupInput').value.trim()) || '(manual)', mode: groupMode, source: 'manual', time: new Date().toISOString(), status: 'manual', results: [{ participantId: p.id, name: p.name, status: 'manual', result: text, error: '', time: new Date().toISOString() }] };
    groupSessions = [...groupSessions, session].slice(-20);
    await persist();
    toast('Hasil manual ' + p.name + ' tersimpan.');
    renderGroupPage();
  } else if (act === 'bridge-token') {
    if (bridgeTokenShown) { bridgeTokenShown = ''; renderGroupPage(); }
    else { const r = await window.istana.bridgeToken(); bridgeTokenShown = r && r.ok ? r.token : ''; if (!bridgeTokenShown) toast('Token belum tersedia.'); renderGroupPage(); }
  } else if (act === 'bridge-copy') {
    const r = await window.istana.bridgeToken();
    if (r && r.ok) toast(await copyText(r.token) ? 'Token bridge tersalin.' : 'Gagal menyalin token.');
  } else if (act === 'bridge-regen') {
    const ok = await window.istana.confirm('Buat token bridge baru? Token lama langsung tidak berlaku.');
    if (!ok || !ok.confirmed) return;
    const r = await window.istana.bridgeRegenerateToken();
    bridgeTokenShown = r && r.ok ? r.token : '';
    toast('Token bridge baru dibuat.');
    renderGroupPage();
  }
  void participants;
});
document.addEventListener('change', (e) => {
  const cb = e.target.closest('[data-group-personal]');
  if (cb) { if (cb.checked) groupPersonal.add(cb.dataset.groupPersonal); else groupPersonal.delete(cb.dataset.groupPersonal); renderGroupPage(); }
  /* v1.1.55: Auto-Relay/ronde/target tersinkron seketika — dulu
   * baru dibaca saat tombol jalan ditekan, jadi render ulang
   * halaman (ganti mode dsb.) mengembalikan centang lama. */
  if (e.target.id === 'groupRelay') groupAutoRelay = e.target.checked;
  if (e.target.id === 'groupTeamMode') { groupTeamMode = e.target.checked; renderGroupPage(); }
  if (e.target.id === 'groupRounds') groupRounds = Number(e.target.value) || 2;
  if (e.target.id === 'groupTarget') groupTarget = e.target.value;
});
window.__akunhubBridge = async (d) => {
    if (!d || !d.text) return;
    groupSay('Instruksi masuk lewat bridge (Antigravity): ' + d.text.slice(0, 120));
    showHomePage('group');
    const input = $('#groupInput');
    if (input) input.value = d.text;
    await groupRun(d.text, d.sessionId);
};
if (window.istana && window.istana.onBridgeInstruction) window.istana.onBridgeInstruction(window.__akunhubBridge);
