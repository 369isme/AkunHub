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
let groupStop = false;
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
  ['flow', '#ff8ac6', '#d63384'],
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
function groupStatusLabel(st) {
  return { idle: 'Siap', sending: 'Mengirim…', waiting: 'Menunggu balasan…', done: 'Selesai', failed: 'Gagal', manual: 'Manual', support: 'Pendukung siap' }[st] || st;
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
  const modes = GROUP_MODES.map(([id, label, desc]) => '<button type="button" class="group-mode' + (groupMode === id ? ' on' : '') + '" data-group-act="mode" data-mode="' + id + '"><b>' + esc(label) + '</b><span>' + esc(desc) + '</span></button>').join('');
  let personal = '';
  if (groupMode === 'personal') {
    const item = (p) => '<label class="group-check"><input type="checkbox" data-group-personal="' + esc(p.id) + '"' + (groupPersonal.has(p.id) ? ' checked' : '') + '><span class="logo-tile sm">' + groupLogoHTML(p) + '</span>' + groupNameHTML(p) + '</label>';
    personal = '<div class="group-personal"><h3>Centang peserta Personal</h3><div class="group-checks">'
      + ai.map(item).join('') + agents.map(item).join('') + support.map(item).join('') + '</div></div>';
  }
  const targetOpts = '<option value="all">@Semua Peserta (' + selected.length + ')</option>'
    + [...ai, ...agents].map((p) => '<option value="' + esc(p.id) + '"' + (groupTarget === p.id ? ' selected' : '') + '>@' + esc(p.name) + '</option>').join('');
  const cards = selected.map((p) => {
    const st = groupRunState.get(p.id) || { status: 'idle' };
    return '<article class="group-card" data-participant="' + esc(p.id) + '">'
      + '<div class="group-card-head"><span class="logo-tile">' + groupLogoHTML(p) + '</span><div><b class="group-name" style="' + groupBrandStyle(p) + '">' + esc(p.name) + '</b>'
      + '<span class="group-role">' + esc(p.kind === 'ai' ? (p.serviceName + ' • ' + groupRole(p)) : (p.sub || groupRole(p))) + '</span></div>'
      + '<span class="group-status st-' + esc(st.status) + '">' + esc(groupStatusLabel(st.status)) + '</span></div>'
      + (st.task ? '<p class="group-task">' + esc(st.task) + '</p>' : '')
      + (st.error ? '<p class="group-error">' + esc(st.error) + '</p>' : '')
      + (st.result ? '<div class="group-result"><div class="group-result-head"><span class="logo-tile xs">' + groupLogoHTML(p) + '</span>' + groupNameHTML(p) + '</div>' + esc(st.result) + '</div>' : '')
      + '<div class="group-card-btns">'
      + '<button type="button" class="prov-btn primary" data-group-act="send-one" data-id="' + esc(p.id) + '">Kirim Otomatis</button>'
      + (p.account ? '<button type="button" class="prov-btn" data-group-act="open" data-id="' + esc(p.id) + '">Buka Akun</button>' : '')
      + '<button type="button" class="prov-btn" data-group-act="save-manual" data-id="' + esc(p.id) + '">Simpan Hasil</button>'
      + '</div><div class="group-manual" id="manual-' + esc(p.id.replace(/[^a-z0-9]/gi, '-')) + '" style="display:none">'
      + '<textarea rows="3" placeholder="Tempel balasan asli dari akun ini di sini…"></textarea>'
      + '<button type="button" class="prov-btn primary" data-group-act="save-manual-confirm" data-id="' + esc(p.id) + '">Simpan balasan ini</button></div></article>';
  }).join('');
  const history = [...groupSessions].reverse().slice(0, 5).map((g) => '<div class="group-history"><b>' + esc(g.text.slice(0, 140)) + '</b><span>' + esc(fmtLast(g.time)) + ' • ' + esc(g.mode || '') + ' • ' + (g.results || []).length + ' hasil</span></div>').join('');
  el.innerHTML = provHead('page.group.title', 'page.group.sub')
    + '<p class="prov-note">Komunikasi <b>beneran</b>, bukan virtual: pesan diisi ke kolom chat akun asli + tombol kirim diklik di latar (partisi login terpisah tetap, tanpa tab baru — tetap satu tab Group Room; Buka Akun baru memunculkan tab akunnya), balasan dipanen dari halaman asli lalu diteruskan ke peserta lain. Kalau kolom/tombol tidak ditemukan (UI berubah / belum login) peserta ditandai <b>gagal jujur</b> — pakai <b>Buka Akun + Simpan Hasil</b> manual. Tidak ada balasan karangan.</p>'
    + '<div class="group-modes">' + modes + '</div>' + personal
    + '<div class="group-compose"><textarea id="groupInput" rows="3" placeholder="Tulis tugas untuk semua peserta… (mis. buatkan rencana konten 7 hari)">' + esc(keepGroupInput) + '</textarea>'
    + '<div class="group-compose-row"><select id="groupTarget">' + targetOpts + '</select>'
    + '<label class="group-toggle"><input type="checkbox" id="groupRelay"' + (groupAutoRelay ? ' checked' : '') + '> Auto-Relay</label>'
    + '<label>Ronde <select id="groupRounds">' + [1, 2, 3].map((n) => '<option value="' + n + '"' + (groupRounds === n ? ' selected' : '') + '>' + n + '</option>').join('') + '</select></label>'
    + '<button type="button" class="prov-btn primary" data-group-act="run" ' + (groupRunning ? 'disabled' : '') + '>Kirim ke ' + selected.length + ' peserta</button>'
    + '<button type="button" class="prov-btn danger" data-group-act="stop" ' + (groupRunning ? '' : 'disabled') + '>Stop</button>'
    + '<button type="button" class="prov-btn" data-group-act="clear">Clear</button></div>'
    + '<div class="group-compose-row"><span>Folder proyek agent CLI:</span><span class="prov-code">' + esc(groupCliFolder || '(belum dipilih)') + '</span>'
    + '<button type="button" class="prov-btn" data-group-act="pick-folder">Pilih folder</button>'
    + '<span class="group-hint">Claude Code / Codex / Gemini CLI jalan mode prompt di folder ini; agent lain lewat akun web-nya atau manual jujur.</span></div></div>'
    + '<div class="group-bridge"><b>Local AI Agent Bridge</b> <span>' + esc(bridgeStatusCache ? (bridgeStatusCache.running ? 'jalan di ' + bridgeStatusCache.url : 'tidak jalan' + (bridgeStatusCache.error ? ': ' + bridgeStatusCache.error : '')) : 'memeriksa…') + '</span>'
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
    window.istana.bridgeStatus().then((r) => { bridgeStatusCache = r; if (homePage === 'group') renderGroupPage(); }).catch(() => { bridgeStatusCache = { running: false, error: 'tidak bisa dicek' }; });
  }
}
function groupSay(msg) { groupLog.push(new Date().toLocaleTimeString('id-ID') + ' — ' + msg); logEvent('Group Room: ' + msg); }
function groupSet(p, patch) { groupRunState.set(p.id, { ...(groupRunState.get(p.id) || { status: 'idle' }), ...patch }); if (homePage === 'group') renderGroupPage(); }
function groupSleep(ms) { return new Promise((r) => setTimeout(r, ms)); }
/* v1.1.46: hanya balasan BARU sesudah baseline yang boleh jadi
 * hasil — teks lama di halaman (mis. jawaban generik sebelumnya)
 * tidak pernah dipanen sebagai balasan tugas ini. Balasan diterima
 * setelah indikator generating hilang DAN teksnya stabil dua
 * polling berturut-turut. Batas tunggu jelas: lewat 120 detik =
 * gagal jujur + tombol Kirim Otomatis untuk coba lagi, tidak mentok. */
function groupNewReply(baselineTexts, texts, prompt) {
  const base = new Map();
  for (const t of baselineTexts || []) base.set(t, (base.get(t) || 0) + 1);
  const needle = String(prompt || '').replace(/\s+/g, ' ').trim().slice(0, 80);
  let found = '';
  for (const t of texts || []) {
    const n = base.get(t) || 0;
    if (n > 0) { base.set(t, n - 1); continue; }
    if (needle && t.includes(needle)) continue;
    found = t;
  }
  return found;
}
async function groupSendWeb(p, text) {
  const acc = p.account;
  const svc = svcById(acc.serviceId);
  const sent = await window.istana.groupSendToAccount({ serviceId: svc.id, accountId: acc.id, name: acc.name, serviceName: svc.name, url: accountUrl(acc), proxy: effectiveProxyOf(acc), text });
  if (!sent || !sent.ok) throw new Error((sent && sent.error) || 'Gagal mengirim ke akun.');
  groupSet(p, { status: 'waiting', error: '' });
  const baselineTexts = sent.baselineTexts || (sent.baselineText ? [sent.baselineText] : []);
  const deadline = Date.now() + 120000;
  let last = '';
  let stablePolls = 0;
  while (Date.now() < deadline) {
    if (groupStop) throw new Error('Dihentikan user.');
    await groupSleep(2500);
    const h = await window.istana.groupHarvestAccount({ serviceId: svc.id, accountId: acc.id, serviceName: svc.name }).catch(() => null);
    if (!h || !h.ok) continue;
    const fresh = groupNewReply(baselineTexts, h.texts || (h.text ? [h.text] : []), text);
    if (!fresh) { stablePolls = 0; continue; }
    if (fresh === last && !h.generating) {
      stablePolls += 1;
      if (stablePolls >= 1) return fresh;
    } else {
      last = fresh;
      stablePolls = 0;
    }
  }
  if (last) return last;
  throw new Error('Tidak ada balasan baru yang bisa dipanen dalam 120 detik. Buka akun untuk memeriksa, tekan Kirim Otomatis untuk coba lagi, atau Simpan Hasil manual.');
}
async function groupSendParticipant(p, text) {
  groupSet(p, { status: 'sending', error: '', task: text.slice(0, 220) });
  if (p.kind === 'support') {
    let note = p.sub;
    if (p.id === 'support:router' && window.istana.routerStatus) {
      const r = await window.istana.routerStatus().catch(() => null);
      note = r && r.status && r.status.running ? 'Router lokal jalan di 127.0.0.1:8317 — fallback API siap.' : 'Router lokal tidak jalan — nyalakan di Endpoint/Settings bila ingin fallback API.';
    }
    groupSet(p, { status: 'support', result: note });
    return { ok: true, text: note, support: true };
  }
  try {
    let reply = '';
    if (p.kind === 'ai') reply = await groupSendWeb(p, text);
    else if (GROUP_CLI_PROMPT[p.agentId]) {
      if (!groupCliFolder) throw new Error('Folder proyek agent CLI belum dipilih di Group Room.');
      const r = await window.istana.cliRunPrompt({ name: GROUP_CLI_PROMPT[p.agentId], prompt: text, folder: groupCliFolder, useRouter: p.agentId !== 'gemini-cli' });
      if (!r || !r.ok) throw new Error((r && r.error) || 'CLI gagal.');
      reply = r.text;
    } else if (GROUP_AGENT_WEB[p.agentId]) {
      const svcName = GROUP_AGENT_WEB[p.agentId];
      const svc = SERVICES.find((s) => s.name.toLowerCase() === svcName.toLowerCase());
      const acc = svc ? accounts.find((a) => a.serviceId === svc.id) : null;
      if (!acc) throw new Error('Belum ada akun ' + svcName + ' di AkunHub — tambahkan akunnya dulu, atau Simpan Hasil manual.');
      reply = await groupSendWeb({ ...p, account: acc }, text);
    } else {
      throw new Error('Agent ini tidak punya jalur kirim otomatis yang aman — jalankan di hub/CLI-nya lalu Simpan Hasil manual di sini.');
    }
    groupSet(p, { status: 'done', result: reply, error: '' });
    return { ok: true, text: reply };
  } catch (e) {
    groupSet(p, { status: 'failed', error: e.message });
    return { ok: false, error: e.message };
  }
}
async function groupRun(task, sessionId) {
  const participants = groupSelected();
  if (!task || !participants.length) { toast('Tulis tugas dan pilih peserta dulu.'); return; }
  groupRunning = true; groupStop = false; groupLog = [];
  const session = { id: sessionId || ('group-' + Date.now()), text: task, mode: groupMode, source: sessionId ? 'bridge-antigravity' : 'user', time: new Date().toISOString(), status: 'jalan', results: [] };
  groupSay('Orchestrator membagi tugas ke ' + participants.length + ' peserta (' + GROUP_MODES.find((m) => m[0] === groupMode)[1] + ').');
  renderGroupPage();
  let replies = new Map();
  const rounds = groupAutoRelay ? groupRounds : 1;
  for (let round = 1; round <= rounds; round += 1) {
    if (groupStop) break;
    groupSay('Ronde ' + round + ' dari ' + rounds + ' dimulai.');
    const digest = [...replies.entries()].map(([name, text]) => '[' + name + '] ' + String(text).slice(0, 1500)).join('\n\n');
    for (const p of participants) {
      if (groupStop) break;
      const prompt = round === 1
        ? 'Kamu peserta Group Room AkunHub. Peranmu: ' + groupRole(p) + '.\n\nTugas user:\n' + task + '\n\nKerjakan bagianmu sebaik mungkin. Jawab langsung hasilnya.'
        : 'Kamu peserta Group Room AkunHub, ronde ' + round + '. Peranmu: ' + groupRole(p) + '.\n\nTugas user:\n' + task + '\n\nHasil peserta lain ronde sebelumnya:\n' + digest + '\n\nTanggapi, perbaiki kelemahan, dan sempurnakan hasil akhir. Jangan ulangi mentah-mentah.';
      const r = await groupSendParticipant(p, prompt);
      if (r.ok && !r.support) replies.set(p.name, r.text);
      if (!r.ok && !groupStop) {
        /* Failover: alihkan bagian kerja ke peserta cadangan yang
         * belum berhasil — kegagalan tetap terlihat di kartu + log. */
        const reserve = participants.find((x) => x.id !== p.id && x.kind !== 'support' && !replies.has(x.name) && (groupRunState.get(x.id) || {}).status !== 'done');
        if (reserve) {
          groupSay(p.name + ' gagal (' + r.error + ') — failover: bagian kerjanya dialihkan ke ' + reserve.name + '.');
          const fr = await groupSendParticipant(reserve, 'Failover Group Room: peserta ' + p.name + ' gagal/tidak merespons. Ambil alih bagian kerjanya.\n\nTugas user:\n' + task + '\n\nPeran yang diambil alih: ' + groupRole(p));
          if (fr.ok && !fr.support) replies.set(reserve.name, fr.text);
        } else groupSay(p.name + ' gagal (' + r.error + ') — tidak ada peserta cadangan.');
      }
    }
  }
  session.status = groupStop ? 'dihentikan' : 'selesai';
  session.results = participants.map((p) => { const st = groupRunState.get(p.id) || {}; return { participantId: p.id, name: p.name, status: st.status || 'idle', result: st.result || '', error: st.error || '', time: new Date().toISOString() }; });
  groupSessions = [...groupSessions.filter((g) => g.id !== session.id), session].slice(-20);
  await persist();
  if (typeof notifyEvent === 'function') {
    const doneN = session.results.filter((r) => r.status === 'done' || r.status === 'manual' || r.status === 'support').length;
    const failN = session.results.filter((r) => r.status === 'failed').length;
    if (groupStop) notifyEvent('group', 'Sesi Group Room dihentikan', doneN + ' peserta selesai, ' + failN + ' gagal. Tugas: ' + task.slice(0, 120), 'group');
    else if (doneN > 0) notifyEvent('group', 'Sesi Group Room selesai', doneN + ' peserta membalas' + (failN ? ', ' + failN + ' gagal (failover terlihat di kartu)' : '') + '. Tugas: ' + task.slice(0, 120), 'group');
    else notifyEvent('group', 'Sesi Group Room gagal', 'Tidak ada peserta yang berhasil membalas (' + failN + ' gagal). Tugas: ' + task.slice(0, 120), 'group');
  }
  groupSay(groupStop ? 'Dihentikan user. Hasil parsial tersimpan.' : 'Selesai. Sintesis orchestrator = gabungan balasan asli peserta di kartu masing-masing (tidak dikarang).');
  groupRunning = false;
  renderGroupPage();
}
document.addEventListener('click', async (e) => {
  const el = e.target.closest('[data-group-act]');
  if (!el) return;
  const act = el.dataset.groupAct;
  const participants = groupSelected();
  const findP = () => [...groupParticipants().ai, ...groupParticipants().agents, ...groupParticipants().support].find((p) => p.id === el.dataset.id);
  if (act === 'mode') { groupMode = el.dataset.mode; renderGroupPage(); }
  else if (act === 'run') {
    groupTarget = $('#groupTarget') ? $('#groupTarget').value : 'all';
    groupAutoRelay = $('#groupRelay') ? $('#groupRelay').checked : true;
    groupRounds = $('#groupRounds') ? Number($('#groupRounds').value) : 2;
    const task = $('#groupInput') ? $('#groupInput').value.trim() : '';
    await groupRun(task);
  } else if (act === 'stop') { groupStop = true; groupSay('Stop diminta user.'); renderGroupPage(); }
  else if (act === 'clear') { groupRunState = new Map(); groupLog = []; renderGroupPage(); }
  else if (act === 'pick-folder') {
    const r = await window.istana.cliPickFolder();
    if (r && r.ok) { groupCliFolder = r.folder; renderGroupPage(); }
  } else if (act === 'send-one') {
    const p = findP();
    const task = $('#groupInput') ? $('#groupInput').value.trim() : '';
    if (!p || !task) { toast('Tulis tugasnya dulu di kotak instruksi.'); return; }
    groupStop = false;
    await groupSendParticipant(p, task);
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
  if (e.target.id === 'groupRounds') groupRounds = Number(e.target.value) || 2;
  if (e.target.id === 'groupTarget') groupTarget = e.target.value;
});
if (window.istana && window.istana.onBridgeInstruction) {
  window.istana.onBridgeInstruction(async (d) => {
    if (!d || !d.text) return;
    groupSay('Instruksi masuk lewat bridge (Antigravity): ' + d.text.slice(0, 120));
    showHomePage('group');
    const input = $('#groupInput');
    if (input) input.value = d.text;
    await groupRun(d.text, d.sessionId);
  });
}
