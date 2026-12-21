/* ============ AI Agent hubs (v1.1.32) ============
 * Halaman diagram agen — pola yang sama untuk semua agen: provider/model
 * di kiri, kemampuan di atas, integrasi di kanan, aksi di bawah, agen di
 * tengah. Halaman n8n meniru 100% foto user (latar gelap neon, robot di
 * tengah lingkaran bercahaya, konektor melengkung): halaman agen selalu
 * gelap seperti fotonya, tidak ikut tema terang aplikasi.
 *
 * STATUS JUJUR: jumlah akun dihitung dari store (akun yang benar-benar
 * ada di AkunHub); tidak ada status "Terhubung" yang ditulis manual.
 * Integrasi yang dikonfigurasi di dalam agen (bukan akun AkunHub)
 * berlabel "Via <agen>". Semua tombol berfungsi: buka layanan/akun
 * asli, tambah provider lewat mekanisme preset yang sudah ada, atau
 * buka situs resmi di tab internal.
 *
 * LOGO: file asli di renderer/assets/ — diverifikasi dari ikon produk
 * aslinya (Slack/Salesforce/VS Code/Figma dari Wikimedia Commons,
 * asterisk Claude dari Simple Icons, Gemini & Codex & n8n dari gambar
 * yang dikirim user). Logo generik (database, gear, dokumen, terminal)
 * digambar sebagai ikon garis biasa — bukan logo merek.
 *
 * File ini hanya DATA. Rendering ada di renderer.js (butuh SERVICES,
 * accounts, logoSVG, openProvider — semua global renderer).
 */
/* global window */
window.AGENT_IDS = ['n8n', 'claude-code', 'codex', 'gemini-cli', 'antigravity', 'manus', 'openclaw', 'hermes-agent', 'devin', 'cursor-agent', 'windsurf', 'replit-agent', 'crewai', 'autogen', 'langgraph', 'browser-use', 'openhands', 'aider', 'cline', 'autogpt', 'open-interpreter'];
/* Preset Providers yang punya halaman agen (tombol 🤖 di kartu Providers). */
window.AGENT_PRESET_IDS = {
  'Claude Code': 'claude-code',
  'OpenAI Codex': 'codex',
  'Gemini CLI': 'gemini-cli',
  Antigravity: 'antigravity',
  /* v1.1.34: Top 20 AI Agent — Cursor IDE & Cline sudah preset sejak
   * lama (baru sekarang punya halaman hub); Devin/Windsurf/Replit
   * Agent jadi preset baru di v1.1.34. */
  'Cursor IDE': 'cursor-agent',
  Cline: 'cline',
  Devin: 'devin',
  Windsurf: 'windsurf',
  'Replit Agent': 'replit-agent',
};
window.AGENTS = [
  {
    id: 'n8n',
    name: 'n8n',
    title: 'n8n AI Agent',
    sub: 'Workflow automation + AI Agent — bangun agen di n8n dari akun yang kamu punya.',
    accent: '#8b5cf6',
    center: { type: 'robot', title: 'n8n', sub: 'AI AGENT', logo: 'assets/n8n.png' }, /* v1.1.38: robot hub, logo di bawah robot v1.1.51; kartu daftar pakai logo ini */
    primary: { label: 'Buka n8n', service: 'n8n' },
    providers: [
      { label: 'OpenAI', names: ['OpenAI', 'ChatGPT'], logo: { kind: 'openai' }, color: '#2dd4bf' },
      { label: 'Claude', names: ['Claude', 'Anthropic'], logo: { kind: 'claude' }, color: '#fb923c' },
      { label: 'Gemini', names: ['Gemini', 'Google AI Studio'], logo: { kind: 'gemini' }, color: '#3b82f6' },
      { label: 'DeepSeek', names: ['DeepSeek'], logo: { kind: 'file', src: 'assets/providers/deepseek.svg' }, color: '#5786FE', preset: 'DeepSeek', addable: true },
    ],
    modules: [
      { icon: 'brain', label: 'MEMORY' },
      { icon: 'tools', label: 'TOOLS' },
      { icon: 'vector', label: 'VECTOR STORE' },
    ],
    integrations: [
      { label: 'Slack', logo: { kind: 'file', src: 'assets/slack.svg' }, via: 'n8n' },
      { label: 'CRM', logo: { kind: 'file', src: 'assets/salesforce.svg' }, via: 'n8n' },
      { label: 'Database', logo: { kind: 'generic', icon: 'database' }, via: 'n8n' },
      { label: 'Email', logo: { kind: 'file', src: 'assets/gmail.svg' }, svcNames: ['Gmail'] },
      { label: 'API', logo: { kind: 'generic', icon: 'gear' }, via: 'n8n' },
      { label: 'Documentation', logo: { kind: 'generic', icon: 'doc' }, via: 'n8n' },
    ],
    actions: [
      { icon: 'bolt', label: 'AUTOMATE' },
      { icon: 'chart', label: 'ANALYZE' },
      { icon: 'check', label: 'DECIDE' },
      { icon: 'send', label: 'ACT' },
    ],
    execTarget: 'n8n',
  },
  {
    id: 'claude-code',
    name: 'Claude Code',
    title: 'Claude Code — AI Agent',
    sub: 'Agen coding di terminal — model Claude, tools file/terminal/git/MCP.',
    accent: '#d97757',
    center: { type: 'robot', logo: 'assets/providers/claudecode.png', title: 'Claude Code', sub: 'AI AGENT' },
    primary: { label: 'Buka Claude Code', preset: 'Claude Code' },
    providers: [
      { label: 'Claude', names: ['Claude', 'Anthropic'], logo: { kind: 'claude' }, color: '#fb923c', note: 'Model Sonnet / Opus' },
    ],
    modules: [
      { icon: 'terminal', label: 'TERMINAL' },
      { icon: 'file', label: 'FILE OPERATIONS' },
      { icon: 'git', label: 'GIT WORKFLOW' },
      { icon: 'mcp', label: 'MCP INTEGRATION' },
    ],
    integrations: [
      { label: 'VS Code', logo: { kind: 'file', src: 'assets/vscode.svg' }, url: 'https://code.visualstudio.com/' },
      { label: 'GitHub', logo: { kind: 'file', src: 'assets/github.svg', invert: true }, url: 'https://github.com/' },
      { label: 'Terminal', logo: { kind: 'generic', icon: 'terminal' }, url: 'https://claude.com/product/claude-code' },
      { label: 'Documentation', logo: { kind: 'generic', icon: 'doc' }, url: 'https://claude.com/product/claude-code' },
    ],
    actions: [
      { icon: 'bolt', label: 'CODE' },
      { icon: 'check', label: 'TEST' },
      { icon: 'search', label: 'PR REVIEW' },
      { icon: 'send', label: 'CLOUD DEPLOYMENT' },
    ],
    execTarget: 'cli',
  },
  {
    id: 'codex',
    name: 'OpenAI Codex',
    title: 'OpenAI Codex — AI Agent',
    sub: 'Agen coding OpenAI — model GPT/Codex, sandbox, file AGENTS.md.',
    accent: '#6e7cff',
    center: { type: 'robot', logo: 'assets/providers/codex.png', title: 'Codex', sub: 'AI AGENT' },
    primary: { label: 'Buka Codex', preset: 'OpenAI Codex' },
    providers: [
      { label: 'OpenAI', names: ['OpenAI'], logo: { kind: 'openai' }, color: '#2dd4bf', preset: 'OpenAI', note: 'API key — model GPT / Codex' },
      { label: 'ChatGPT', names: ['ChatGPT'], logo: { kind: 'openai', white: true }, color: '#9ca3af', note: 'Subscription account ChatGPT' },
    ],
    modules: [
      { icon: 'terminal', label: 'TERMINAL' },
      { icon: 'file', label: 'FILE OPERATIONS' },
      { icon: 'shield', label: 'SANDBOX EXECUTION' },
      { icon: 'doc', label: 'AGENTS.MD' },
    ],
    integrations: [
      { label: 'GitHub', logo: { kind: 'file', src: 'assets/github.svg', invert: true }, url: 'https://github.com/' },
      { label: 'Terminal', logo: { kind: 'generic', icon: 'terminal' }, url: 'https://openai.com/codex/' },
      { label: 'API', logo: { kind: 'generic', icon: 'gear' }, url: 'https://platform.openai.com/docs' },
      { label: 'Documentation', logo: { kind: 'generic', icon: 'doc' }, url: 'https://openai.com/codex/' },
    ],
    actions: [
      { icon: 'bolt', label: 'CODE' },
      { icon: 'check', label: 'TEST' },
      { icon: 'search', label: 'PR REVIEW' },
      { icon: 'send', label: 'SHIP' },
    ],
    execTarget: 'cli',
  },
  {
    id: 'gemini-cli',
    name: 'Gemini CLI',
    /* v1.5.33: tampilan hub Gemini CLI persis gambar user, layout sama
     * kayak hub n8n — judul/subjudul gambar, 3 modul atas, 4 provider
     * kiri, 6 integrasi kanan. Jumlah akun tetap dihitung nyata. */
    title: 'Gemini CLI AI Agent',
    sub: 'Grounding web membuat jawabanku nyambung ke informasi terbaru.',
    accent: '#3b82f6',
    center: { type: 'robot', logo: 'assets/gemini.png', title: 'Gemini CLI', sub: 'AI AGENT' },
    primary: { label: 'Buka Gemini CLI', preset: 'Gemini CLI' },
    providers: [
      { label: 'OpenAI', names: ['OpenAI', 'ChatGPT'], logo: { kind: 'openai' }, color: '#2dd4bf' },
      { label: 'Claude', names: ['Claude', 'Anthropic'], logo: { kind: 'claude' }, color: '#fb923c' },
      { label: 'Gemini', names: ['Gemini', 'Google AI Studio'], logo: { kind: 'gemini' }, color: '#3b82f6' },
      { label: 'DeepSeek', names: ['DeepSeek'], logo: { kind: 'file', src: 'assets/providers/deepseek.svg' }, color: '#5786FE', preset: 'DeepSeek', addable: true },
    ],
    modules: [
      { icon: 'brain', label: 'MEMORY' },
      { icon: 'tools', label: 'TOOLS' },
      { icon: 'vector', label: 'VECTOR STORE' },
    ],
    integrations: [
      { label: 'Slack', logo: { kind: 'file', src: 'assets/slack.svg' }, url: 'https://slack.com/' },
      { label: 'CRM', logo: { kind: 'file', src: 'assets/salesforce.svg' }, url: 'https://www.salesforce.com/' },
      { label: 'Database', logo: { kind: 'generic', icon: 'database' }, url: 'https://geminicli.com/docs/' },
      { label: 'Email', logo: { kind: 'file', src: 'assets/gmail.svg' }, svcNames: ['Gmail'] },
      { label: 'API', logo: { kind: 'generic', icon: 'gear' }, url: 'https://geminicli.com/docs/' },
      { label: 'Docs', logo: { kind: 'generic', icon: 'doc' }, url: 'https://geminicli.com/docs/' },
    ],
    actions: [
      { icon: 'bolt', label: 'CODE' },
      { icon: 'search', label: 'SEARCH' },
      { icon: 'chart', label: 'ANALYZE' },
      { icon: 'send', label: 'CLOUD DEPLOYMENT' },
    ],
    execTarget: 'cli',
  },
  {
    id: 'antigravity',
    name: 'Antigravity',
    title: 'Antigravity — AI Agent',
    sub: 'Google agent IDE — editor + browser + terminal, model utama Gemini.',
    accent: '#a855f7',
    center: { type: 'robot', logo: 'assets/providers/antigravity.png', title: 'Antigravity', sub: 'AI AGENT' },
    primary: { label: 'Buka Antigravity', preset: 'Antigravity' },
    providers: [
      { label: 'Gemini', names: ['Gemini', 'Google AI Studio'], logo: { kind: 'gemini' }, color: '#3b82f6', note: 'Primary model' },
      { label: 'Claude', names: ['Claude', 'Anthropic'], logo: { kind: 'claude' }, color: '#fb923c', note: 'Add-on berbayar' },
      { label: 'OpenAI', names: ['OpenAI', 'ChatGPT'], logo: { kind: 'openai' }, color: '#2dd4bf', note: 'GPT-OSS (open-weight)' },
    ],
    modules: [
      { icon: 'editor', label: 'AGENT EDITOR' },
      { icon: 'browser', label: 'BROWSER CONTROL' },
      { icon: 'terminal', label: 'TERMINAL' },
      { icon: 'mcp', label: 'MCP INTEGRATION' },
    ],
    integrations: [
      { label: 'Figma', logo: { kind: 'file', src: 'assets/figma.svg' }, url: 'https://www.figma.com/' },
      { label: 'GitHub', logo: { kind: 'file', src: 'assets/github.svg', invert: true }, url: 'https://github.com/' },
      { label: 'AI Studio', logo: { kind: 'gemini' }, svcNames: ['Google AI Studio'], url: 'https://aistudio.google.com/' },
      { label: 'Documentation', logo: { kind: 'generic', icon: 'doc' }, url: 'https://antigravity.google/' },
    ],
    actions: [
      { icon: 'editor', label: 'DESIGN' },
      { icon: 'bolt', label: 'CODE' },
      { icon: 'check', label: 'TEST' },
      { icon: 'send', label: 'CLOUD DEPLOYMENT' },
    ],
    execTarget: 'preset',
  },
{
    id: 'manus',
    name: 'Manus AI',
    title: 'Manus AI — AI Agent',
    sub: 'Agen kerja umum — riset, buat dokumen, otomasi tugas dari satu perintah.',
    accent: '#e5e7eb',
    center: { type: 'robot', logo: 'assets/providers/manus.svg', title: 'Manus AI', sub: 'AI AGENT' },
    primary: { label: 'Buka Manus', service: 'Cue by Manus' },
    providers: [
      { label: 'Manus', names: ['Cue by Manus'], logo: { kind: 'file', src: 'assets/providers/manus.svg' }, color: '#e5e7eb', note: 'Manus account' },
    ],
    modules: [
      { icon: 'brain', label: 'MEMORY' },
      { icon: 'tools', label: 'TOOLS' },
      { icon: 'check', label: 'TASK DELEGATION' },
    ],
    integrations: [
      { label: 'Gmail', logo: { kind: 'file', src: 'assets/gmail.svg' }, svcNames: ['Gmail'] },
      { label: 'Outlook', logo: { kind: 'file', src: 'assets/outlook.svg' }, svcNames: ['Outlook'] },
      { label: 'Web', logo: { kind: 'generic', icon: 'browser' }, url: 'https://manus.im/' },
      { label: 'Documentation', logo: { kind: 'generic', icon: 'doc' }, url: 'https://manus.im/' },
    ],
    actions: [
      { icon: 'search', label: 'RESEARCH' },
      { icon: 'editor', label: 'CREATE' },
      { icon: 'bolt', label: 'AUTOMATE' },
      { icon: 'send', label: 'CLOUD DEPLOYMENT' },
    ],
    execTarget: 'preset',
  },
  {
    id: 'openclaw',
    name: 'OpenClaw',
    title: 'OpenClaw — AI Agent',
    sub: 'Agen pribadi otonom di PC kamu — berjalan di terminal, pakai model apa saja.',
    accent: '#e11d2e',
    center: { type: 'robot', logo: 'assets/providers/openclaw.jpg', title: 'OpenClaw', sub: 'AI AGENT' },
    primary: { label: 'Buka OpenClaw', url: 'https://openclaw.ai/' },
    providers: [
      { label: 'OpenAI', names: ['OpenAI', 'ChatGPT'], logo: { kind: 'openai' }, color: '#2dd4bf', preset: 'OpenAI', addable: true, note: 'GPT model' },
      { label: 'Claude', names: ['Claude', 'Anthropic'], logo: { kind: 'claude' }, color: '#fb923c', preset: 'Anthropic', addable: true, note: 'Claude model' },
      { label: 'Gemini', names: ['Gemini', 'Google AI Studio'], logo: { kind: 'gemini' }, color: '#3b82f6', preset: 'Google AI Studio', addable: true, note: 'Gemini model' },
    ],
    modules: [
      { icon: 'terminal', label: 'TERMINAL' },
      { icon: 'file', label: 'FILE OPERATIONS' },
      { icon: 'git', label: 'GIT WORKFLOW' },
      { icon: 'mcp', label: 'MCP INTEGRATION' },
    ],
    integrations: [
      { label: 'GitHub', logo: { kind: 'file', src: 'assets/github.svg', invert: true }, url: 'https://github.com/openclaw/openclaw' },
      { label: 'Terminal', logo: { kind: 'generic', icon: 'terminal' }, url: 'https://openclaw.ai/' },
      { label: 'Documentation', logo: { kind: 'generic', icon: 'doc' }, url: 'https://openclaw.ai/' },
      { label: 'OpenRouter', logo: { kind: 'file', src: 'assets/providers/openrouter.svg' }, url: 'https://openrouter.ai/' },
    ],
    actions: [
      { icon: 'bolt', label: 'CODE' },
      { icon: 'send', label: 'CHAT' },
      { icon: 'gear', label: 'AUTOMATE' },
      { icon: 'check', label: 'CLOUD DEPLOYMENT' },
    ],
    execTarget: 'cli',
  },
  {
    id: 'hermes-agent',
    name: 'Hermes Agent',
    title: 'Hermes Agent — AI Agent',
    sub: 'Agen pribadi Nous Research — tool orchestration 40+ tools, persistent memory, model routing.',
    accent: '#a78bfa',
    center: { type: 'robot', logo: 'assets/providers/hermes-agent.png', title: 'Hermes Agent', sub: 'AI AGENT' },
    primary: { label: 'Buka Hermes Agent', url: 'https://hermesagents.net/' },
    providers: [
      { label: 'OpenAI', names: ['OpenAI', 'ChatGPT'], logo: { kind: 'openai' }, color: '#2dd4bf', preset: 'OpenAI', addable: true, note: 'GPT model' },
      { label: 'Claude', names: ['Claude', 'Anthropic'], logo: { kind: 'claude' }, color: '#fb923c', preset: 'Anthropic', addable: true, note: 'Claude model' },
      { label: 'OpenRouter', names: ['OpenRouter'], logo: { kind: 'file', src: 'assets/providers/openrouter.svg' }, color: '#f59e0b', preset: 'OpenRouter', addable: true, note: 'Model routing via OpenRouter' },
    ],
    modules: [
      { icon: 'terminal', label: 'TERMINAL' },
      { icon: 'file', label: 'FILE OPERATIONS' },
      { icon: 'git', label: 'GIT WORKFLOW' },
      { icon: 'tools', label: 'SKILL SYNTHESIS' },
    ],
    integrations: [
      { label: 'GitHub', logo: { kind: 'file', src: 'assets/github.svg', invert: true }, url: 'https://github.com/NousResearch/hermes-agent' },
      { label: 'Terminal', logo: { kind: 'generic', icon: 'terminal' }, url: 'https://hermesagents.net/' },
      { label: 'Documentation', logo: { kind: 'generic', icon: 'doc' }, url: 'https://hermesagents.net/' },
      { label: 'OpenRouter', logo: { kind: 'file', src: 'assets/providers/openrouter.svg' }, url: 'https://openrouter.ai/' },
    ],
    actions: [
      { icon: 'send', label: 'CHAT' },
      { icon: 'bolt', label: 'CODE' },
      { icon: 'gear', label: 'AUTOMATE' },
      { icon: 'brain', label: 'LEARN' },
    ],
    execTarget: 'cli',
  },
  {
    id: 'devin',
    name: 'Devin',
    title: 'Devin — AI Agent',
    sub: 'Software engineer otomatis — Devin mengerjakan tugas coding di cloud, kamu yang me-review.',
    accent: '#d1d5db',
    center: { type: 'robot', logo: 'assets/providers/devin.svg', onWhite: true, title: 'Devin', sub: 'AI AGENT' },
    primary: { label: 'Buka Devin', preset: 'Devin' },
    providers: [
      { label: 'Devin', names: ['Devin'], logo: { kind: 'file', src: 'assets/providers/devin.svg', onWhite: true }, color: '#d1d5db', preset: 'Devin', addable: true, note: 'Devin account' },
    ],
    modules: [
      { icon: 'brain', label: 'MEMORY' },
      { icon: 'tools', label: 'TOOLS' },
      { icon: 'check', label: 'TASK DELEGATION' },
      { icon: 'git', label: 'REPOSITORY OPS' },
    ],
    integrations: [
      { label: 'GitHub', logo: { kind: 'file', src: 'assets/github.svg', invert: true }, url: 'https://github.com/' },
      { label: 'Slack', logo: { kind: 'file', src: 'assets/slack.svg' }, url: 'https://slack.com/' },
      { label: 'Web', logo: { kind: 'generic', icon: 'browser' }, url: 'https://app.devin.ai/' },
      { label: 'Documentation', logo: { kind: 'generic', icon: 'doc' }, url: 'https://devin.ai/' },
    ],
    actions: [
      { icon: 'bolt', label: 'CODE' },
      { icon: 'check', label: 'TEST' },
      { icon: 'search', label: 'PR REVIEW' },
      { icon: 'send', label: 'SHIP' },
    ],
    execTarget: 'preset',
  },
  {
    id: 'cursor-agent',
    name: 'Cursor Agent',
    title: 'Cursor Agent — AI Agent',
    sub: 'Agen coding di editor Cursor — ubah kode & aplikasi dari perintah bahasa alami.',
    accent: '#f97316',
    center: { type: 'robot', logo: 'assets/providers/cursor.svg', onWhite: true, title: 'Cursor Agent', sub: 'AI AGENT' },
    primary: { label: 'Buka Cursor', preset: 'Cursor IDE' },
    providers: [
      { label: 'Cursor IDE', names: ['Cursor IDE'], logo: { kind: 'file', src: 'assets/providers/cursor.svg', onWhite: true }, color: '#f97316', preset: 'Cursor IDE', addable: true, note: 'Cursor account' },
      { label: 'OpenAI', names: ['OpenAI'], logo: { kind: 'openai' }, color: '#2dd4bf', preset: 'OpenAI', addable: true, note: 'API key — model GPT' },
      { label: 'Claude', names: ['Claude', 'Anthropic'], logo: { kind: 'claude' }, color: '#fb923c', preset: 'Anthropic', addable: true, note: 'API key — model Claude' },
    ],
    modules: [
      { icon: 'brain', label: 'MEMORY' },
      { icon: 'tools', label: 'TOOLS' },
      { icon: 'editor', label: 'IDE' },
      { icon: 'send', label: 'CHAT' },
    ],
    integrations: [
      { label: 'GitHub', logo: { kind: 'file', src: 'assets/github.svg', invert: true }, url: 'https://github.com/' },
      { label: 'VS Code', logo: { kind: 'file', src: 'assets/vscode.svg' }, url: 'https://code.visualstudio.com/' },
      { label: 'Terminal', logo: { kind: 'generic', icon: 'terminal' }, url: 'https://cursor.com/' },
      { label: 'Documentation', logo: { kind: 'generic', icon: 'doc' }, url: 'https://cursor.com/docs' },
    ],
    actions: [
      { icon: 'bolt', label: 'CODE' },
      { icon: 'editor', label: 'EDIT' },
      { icon: 'check', label: 'TEST' },
      { icon: 'send', label: 'CLOUD DEPLOYMENT' },
    ],
    execTarget: 'preset',
  },
  {
    id: 'windsurf',
    name: 'Windsurf',
    title: 'Windsurf — AI Agent',
    sub: 'Codeium agent IDE — coding agentic dengan alur kerja & pratinjau di editor.',
    accent: '#94a3b8',
    center: { type: 'robot', logo: 'assets/providers/windsurf.svg', onWhite: true, title: 'Windsurf', sub: 'AI AGENT' },
    primary: { label: 'Buka Windsurf', preset: 'Windsurf' },
    providers: [
      { label: 'Windsurf', names: ['Windsurf'], logo: { kind: 'file', src: 'assets/providers/windsurf.svg', onWhite: true }, color: '#94a3b8', preset: 'Windsurf', addable: true, note: 'Windsurf account' },
      { label: 'OpenAI', names: ['OpenAI'], logo: { kind: 'openai' }, color: '#2dd4bf', preset: 'OpenAI', addable: true, note: 'API key — model GPT' },
      { label: 'Claude', names: ['Claude', 'Anthropic'], logo: { kind: 'claude' }, color: '#fb923c', preset: 'Anthropic', addable: true, note: 'API key — model Claude' },
    ],
    modules: [
      { icon: 'brain', label: 'MEMORY' },
      { icon: 'tools', label: 'TOOLS' },
      { icon: 'editor', label: 'IDE' },
      { icon: 'send', label: 'CHAT' },
    ],
    integrations: [
      { label: 'GitHub', logo: { kind: 'file', src: 'assets/github.svg', invert: true }, url: 'https://github.com/' },
      { label: 'VS Code', logo: { kind: 'file', src: 'assets/vscode.svg' }, url: 'https://code.visualstudio.com/' },
      { label: 'Terminal', logo: { kind: 'generic', icon: 'terminal' }, url: 'https://windsurf.com/' },
      { label: 'Documentation', logo: { kind: 'generic', icon: 'doc' }, url: 'https://docs.windsurf.com/' },
    ],
    actions: [
      { icon: 'bolt', label: 'CODE' },
      { icon: 'editor', label: 'EDIT' },
      { icon: 'check', label: 'TEST' },
      { icon: 'send', label: 'CLOUD DEPLOYMENT' },
    ],
    execTarget: 'preset',
  },
  {
    id: 'replit-agent',
    name: 'Replit Agent',
    title: 'Replit Agent — AI Agent',
    sub: 'Bangun aplikasi dari perintah — Replit Agent menulis kode & men-deploy di cloud.',
    accent: '#f26207',
    center: { type: 'robot', logo: 'assets/providers/replit.svg', title: 'Replit Agent', sub: 'AI AGENT' },
    primary: { label: 'Buka Replit Agent', preset: 'Replit Agent' },
    providers: [
      { label: 'Replit Agent', names: ['Replit Agent'], logo: { kind: 'file', src: 'assets/providers/replit.svg' }, color: '#f26207', preset: 'Replit Agent', addable: true, note: 'Replit account' },
    ],
    modules: [
      { icon: 'brain', label: 'MEMORY' },
      { icon: 'tools', label: 'TOOLS' },
      { icon: 'file', label: 'PROJECTS' },
      { icon: 'send', label: 'CLOUD DEPLOYMENT' },
    ],
    integrations: [
      { label: 'GitHub', logo: { kind: 'file', src: 'assets/github.svg', invert: true }, url: 'https://github.com/' },
      { label: 'Web', logo: { kind: 'generic', icon: 'browser' }, url: 'https://replit.com/' },
      { label: 'Database', logo: { kind: 'generic', icon: 'database' }, url: 'https://replit.com/' },
      { label: 'Documentation', logo: { kind: 'generic', icon: 'doc' }, url: 'https://docs.replit.com/' },
    ],
    actions: [
      { icon: 'bolt', label: 'APP GENERATION' },
      { icon: 'check', label: 'TEST' },
      { icon: 'editor', label: 'FIX' },
      { icon: 'send', label: 'CLOUD DEPLOYMENT' },
    ],
    execTarget: 'preset',
  },
  {
    id: 'crewai',
    name: 'CrewAI',
    title: 'CrewAI — AI Agent',
    sub: 'Tim multi-agen — beberapa agen dengan peran berbeda bekerja sama menyelesaikan tugas.',
    accent: '#ff5a50',
    center: { type: 'robot', logo: 'assets/providers/crewai.svg', title: 'CrewAI', sub: 'AI AGENT' },
    primary: { label: 'Buka CrewAI', url: 'https://www.crewai.com/' },
    providers: [
      { label: 'OpenAI', names: ['OpenAI', 'ChatGPT'], logo: { kind: 'openai' }, color: '#2dd4bf', preset: 'OpenAI', addable: true, note: 'GPT model' },
      { label: 'Claude', names: ['Claude', 'Anthropic'], logo: { kind: 'claude' }, color: '#fb923c', preset: 'Anthropic', addable: true, note: 'Claude model' },
      { label: 'Gemini', names: ['Gemini', 'Google AI Studio'], logo: { kind: 'gemini' }, color: '#3b82f6', preset: 'Google AI Studio', addable: true, note: 'Gemini model' },
    ],
    modules: [
      { icon: 'brain', label: 'MEMORY' },
      { icon: 'terminal', label: 'TERMINAL' },
      { icon: 'file', label: 'FILE OPERATIONS' },
      { icon: 'git', label: 'GIT WORKFLOW' },
    ],
    integrations: [
      { label: 'GitHub', logo: { kind: 'file', src: 'assets/github.svg', invert: true }, url: 'https://github.com/crewAIInc/crewAI' },
      { label: 'Terminal', logo: { kind: 'generic', icon: 'terminal' }, url: 'https://www.crewai.com/' },
      { label: 'PyPI', logo: { kind: 'file', src: 'assets/providers/pypi.svg', onWhite: true }, url: 'https://pypi.org/project/crewai/' },
      { label: 'Documentation', logo: { kind: 'generic', icon: 'doc' }, url: 'https://docs.crewai.com/' },
    ],
    actions: [
      { icon: 'brain', label: 'PLAN' },
      { icon: 'bolt', label: 'CODE' },
      { icon: 'search', label: 'PR REVIEW' },
      { icon: 'send', label: 'DELIVER' },
    ],
    execTarget: 'cli',
  },
  {
    id: 'autogen',
    name: 'AutoGen',
    title: 'AutoGen — AI Agent',
    sub: 'Kolaborasi multi-agen Microsoft — agen percakapan yang saling bekerja sama.',
    accent: '#9ca3af',
    center: { type: 'robot', logo: 'assets/providers/autogen.svg', title: 'AutoGen', sub: 'AI AGENT' },
    primary: { label: 'Buka AutoGen', url: 'https://github.com/microsoft/autogen' },
    providers: [
      { label: 'OpenAI', names: ['OpenAI', 'ChatGPT'], logo: { kind: 'openai' }, color: '#2dd4bf', preset: 'OpenAI', addable: true, note: 'GPT model' },
      { label: 'Claude', names: ['Claude', 'Anthropic'], logo: { kind: 'claude' }, color: '#fb923c', preset: 'Anthropic', addable: true, note: 'Claude model' },
      { label: 'Gemini', names: ['Gemini', 'Google AI Studio'], logo: { kind: 'gemini' }, color: '#3b82f6', preset: 'Google AI Studio', addable: true, note: 'Gemini model' },
    ],
    modules: [
      { icon: 'brain', label: 'MEMORY' },
      { icon: 'terminal', label: 'TERMINAL' },
      { icon: 'file', label: 'FILE OPERATIONS' },
      { icon: 'git', label: 'GIT WORKFLOW' },
    ],
    integrations: [
      { label: 'GitHub', logo: { kind: 'file', src: 'assets/github.svg', invert: true }, url: 'https://github.com/microsoft/autogen' },
      { label: 'Terminal', logo: { kind: 'generic', icon: 'terminal' }, url: 'https://microsoft.github.io/autogen/' },
      { label: 'AutoGen Studio', logo: { kind: 'file', src: 'assets/providers/autogen.svg' }, url: 'https://github.com/microsoft/autogen' },
      { label: 'Documentation', logo: { kind: 'generic', icon: 'doc' }, url: 'https://microsoft.github.io/autogen/' },
    ],
    actions: [
      { icon: 'brain', label: 'PLAN' },
      { icon: 'send', label: 'CHAT' },
      { icon: 'bolt', label: 'CODE' },
      { icon: 'search', label: 'PR REVIEW' },
    ],
    execTarget: 'cli',
  },
  {
    id: 'langgraph',
    name: 'LangGraph',
    title: 'LangGraph — AI Agent',
    sub: 'Orkestrasi agen LangChain — alur agen sebagai graf: cabang, loop & state.',
    accent: '#7fc8ff',
    center: { type: 'robot', logo: 'assets/providers/langgraph.svg', foreheadDark: true, title: 'LangGraph', sub: 'AI AGENT' },
    primary: { label: 'Buka LangGraph', url: 'https://www.langchain.com/langgraph' },
    providers: [
      { label: 'OpenAI', names: ['OpenAI', 'ChatGPT'], logo: { kind: 'openai' }, color: '#2dd4bf', preset: 'OpenAI', addable: true, note: 'GPT model' },
      { label: 'Claude', names: ['Claude', 'Anthropic'], logo: { kind: 'claude' }, color: '#fb923c', preset: 'Anthropic', addable: true, note: 'Claude model' },
      { label: 'Gemini', names: ['Gemini', 'Google AI Studio'], logo: { kind: 'gemini' }, color: '#3b82f6', preset: 'Google AI Studio', addable: true, note: 'Gemini model' },
    ],
    modules: [
      { icon: 'brain', label: 'MEMORY' },
      { icon: 'terminal', label: 'TERMINAL' },
      { icon: 'file', label: 'FILE OPERATIONS' },
      { icon: 'git', label: 'GIT WORKFLOW' },
    ],
    integrations: [
      { label: 'GitHub', logo: { kind: 'file', src: 'assets/github.svg', invert: true }, url: 'https://github.com/langchain-ai/langgraph' },
      { label: 'LangSmith', logo: { kind: 'file', src: 'assets/providers/langchain.svg', onWhite: true }, url: 'https://www.langchain.com/langsmith' },
      { label: 'Terminal', logo: { kind: 'generic', icon: 'terminal' }, url: 'https://www.langchain.com/langgraph' },
      { label: 'Documentation', logo: { kind: 'generic', icon: 'doc' }, url: 'https://langchain-ai.github.io/langgraph/' },
    ],
    actions: [
      { icon: 'brain', label: 'PLAN' },
      { icon: 'bolt', label: 'APP GENERATION' },
      { icon: 'check', label: 'TEST' },
      { icon: 'send', label: 'CLOUD DEPLOYMENT' },
    ],
    execTarget: 'cli',
  },
  {
    id: 'browser-use',
    name: 'Browser Use',
    title: 'Browser Use — AI Agent',
    sub: 'Agen yang mengendalikan browser — membuka situs, mengisi form & mengambil data.',
    accent: '#e5e7eb',
    center: { type: 'robot', logo: 'assets/providers/browseruse.png', title: 'Browser Use', sub: 'AI AGENT' },
    primary: { label: 'Buka Browser Use', url: 'https://browser-use.com/' },
    providers: [
      { label: 'OpenAI', names: ['OpenAI', 'ChatGPT'], logo: { kind: 'openai' }, color: '#2dd4bf', preset: 'OpenAI', addable: true, note: 'GPT model' },
      { label: 'Claude', names: ['Claude', 'Anthropic'], logo: { kind: 'claude' }, color: '#fb923c', preset: 'Anthropic', addable: true, note: 'Claude model' },
      { label: 'Gemini', names: ['Gemini', 'Google AI Studio'], logo: { kind: 'gemini' }, color: '#3b82f6', preset: 'Google AI Studio', addable: true, note: 'Gemini model' },
    ],
    modules: [
      { icon: 'terminal', label: 'TERMINAL' },
      { icon: 'file', label: 'FILE OPERATIONS' },
      { icon: 'git', label: 'GIT WORKFLOW' },
      { icon: 'browser', label: 'WEB' },
    ],
    integrations: [
      { label: 'Chrome', logo: { kind: 'chrome' }, svcNames: ['Chrome'] },
      { label: 'GitHub', logo: { kind: 'file', src: 'assets/github.svg', invert: true }, url: 'https://github.com/browser-use/browser-use' },
      { label: 'Terminal', logo: { kind: 'generic', icon: 'terminal' }, url: 'https://browser-use.com/' },
      { label: 'Documentation', logo: { kind: 'generic', icon: 'doc' }, url: 'https://docs.browser-use.com/' },
    ],
    actions: [
      { icon: 'browser', label: 'BROWSE' },
      { icon: 'editor', label: 'FILL' },
      { icon: 'search', label: 'EXTRACT' },
      { icon: 'send', label: 'ACT' },
    ],
    execTarget: 'cli',
  },
  {
    id: 'openhands',
    name: 'OpenHands',
    title: 'OpenHands — AI Agent',
    sub: 'Pengembangan perangkat lunak otonom — OpenHands menulis, menguji & memperbaiki kode.',
    accent: '#34d399',
    center: { type: 'robot', logo: 'assets/providers/openhands.svg', title: 'OpenHands', sub: 'AI AGENT' },
    primary: { label: 'Buka OpenHands', url: 'https://all-hands.dev/' },
    providers: [
      { label: 'OpenAI', names: ['OpenAI', 'ChatGPT'], logo: { kind: 'openai' }, color: '#2dd4bf', preset: 'OpenAI', addable: true, note: 'GPT model' },
      { label: 'Claude', names: ['Claude', 'Anthropic'], logo: { kind: 'claude' }, color: '#fb923c', preset: 'Anthropic', addable: true, note: 'Claude model' },
      { label: 'Gemini', names: ['Gemini', 'Google AI Studio'], logo: { kind: 'gemini' }, color: '#3b82f6', preset: 'Google AI Studio', addable: true, note: 'Gemini model' },
    ],
    modules: [
      { icon: 'terminal', label: 'TERMINAL' },
      { icon: 'file', label: 'FILE OPERATIONS' },
      { icon: 'git', label: 'GIT WORKFLOW' },
      { icon: 'gear', label: 'SETTINGS' },
    ],
    integrations: [
      { label: 'GitHub', logo: { kind: 'file', src: 'assets/github.svg', invert: true }, url: 'https://github.com/All-Hands-AI/OpenHands' },
      { label: 'Terminal', logo: { kind: 'generic', icon: 'terminal' }, url: 'https://all-hands.dev/' },
      { label: 'Docker', logo: { kind: 'file', src: 'assets/providers/docker.svg', onWhite: true }, url: 'https://www.docker.com/' },
      { label: 'Documentation', logo: { kind: 'generic', icon: 'doc' }, url: 'https://docs.all-hands.dev/' },
    ],
    actions: [
      { icon: 'bolt', label: 'CODE' },
      { icon: 'check', label: 'TEST' },
      { icon: 'editor', label: 'FIX' },
      { icon: 'send', label: 'SHIP' },
    ],
    execTarget: 'cli',
  },
  {
    id: 'aider',
    name: 'Aider',
    title: 'Aider — AI Agent',
    sub: 'Coding lewat terminal — Aider mengedit kode di repositori kamu dari perintah chat.',
    accent: '#22c55e',
    center: { type: 'robot', logo: 'assets/providers/aider.svg', title: 'Aider', sub: 'AI AGENT' },
    primary: { label: 'Buka Aider', url: 'https://aider.chat/' },
    providers: [
      { label: 'OpenAI', names: ['OpenAI', 'ChatGPT'], logo: { kind: 'openai' }, color: '#2dd4bf', preset: 'OpenAI', addable: true, note: 'GPT model' },
      { label: 'Claude', names: ['Claude', 'Anthropic'], logo: { kind: 'claude' }, color: '#fb923c', preset: 'Anthropic', addable: true, note: 'Claude model' },
      { label: 'DeepSeek', names: ['DeepSeek'], logo: { kind: 'file', src: 'assets/providers/deepseek.svg' }, color: '#5786fe', preset: 'DeepSeek', addable: true, note: 'DeepSeek model — cost-efficient' },
      { label: 'Gemini', names: ['Gemini', 'Google AI Studio'], logo: { kind: 'gemini' }, color: '#3b82f6', preset: 'Google AI Studio', addable: true, note: 'Gemini model' },
    ],
    modules: [
      { icon: 'terminal', label: 'TERMINAL' },
      { icon: 'file', label: 'FILE OPERATIONS' },
      { icon: 'git', label: 'GIT WORKFLOW' },
      { icon: 'brain', label: 'MODEL ROUTING' },
    ],
    integrations: [
      { label: 'GitHub', logo: { kind: 'file', src: 'assets/github.svg', invert: true }, url: 'https://github.com/Aider-AI/aider' },
      { label: 'Terminal', logo: { kind: 'generic', icon: 'terminal' }, url: 'https://aider.chat/' },
      { label: 'OpenRouter', logo: { kind: 'file', src: 'assets/providers/openrouter.svg' }, url: 'https://openrouter.ai/' },
      { label: 'Documentation', logo: { kind: 'generic', icon: 'doc' }, url: 'https://aider.chat/docs/' },
    ],
    actions: [
      { icon: 'bolt', label: 'CODE' },
      { icon: 'editor', label: 'EDIT' },
      { icon: 'check', label: 'TEST' },
      { icon: 'git', label: 'COMMIT' },
    ],
    execTarget: 'cli',
  },
  {
    id: 'cline',
    name: 'Cline',
    title: 'Cline — AI Agent',
    sub: 'Agen coding di VS Code — Cline membaca file, menjalankan perintah & memakai MCP.',
    accent: '#4ade80',
    center: { type: 'robot', logo: 'assets/providers/cline.svg', onWhite: true, title: 'Cline', sub: 'AI AGENT' },
    primary: { label: 'Buka Cline', preset: 'Cline' },
    providers: [
      { label: 'Cline', names: ['Cline'], logo: { kind: 'file', src: 'assets/providers/cline.svg', onWhite: true }, color: '#4ade80', preset: 'Cline', addable: true, note: 'Ekstensi Cline' },
      { label: 'OpenAI', names: ['OpenAI'], logo: { kind: 'openai' }, color: '#2dd4bf', preset: 'OpenAI', addable: true, note: 'API key — model GPT' },
      { label: 'Claude', names: ['Claude', 'Anthropic'], logo: { kind: 'claude' }, color: '#fb923c', preset: 'Anthropic', addable: true, note: 'API key — model Claude' },
      { label: 'Gemini', names: ['Gemini', 'Google AI Studio'], logo: { kind: 'gemini' }, color: '#3b82f6', preset: 'Google AI Studio', addable: true, note: 'API key — model Gemini' },
    ],
    modules: [
      { icon: 'brain', label: 'MEMORY' },
      { icon: 'tools', label: 'TOOLS' },
      { icon: 'send', label: 'CHAT' },
      { icon: 'check', label: 'TASK DELEGATION' },
    ],
    integrations: [
      { label: 'VS Code', logo: { kind: 'file', src: 'assets/vscode.svg' }, url: 'https://code.visualstudio.com/' },
      { label: 'GitHub', logo: { kind: 'file', src: 'assets/github.svg', invert: true }, url: 'https://github.com/' },
      { label: 'Terminal', logo: { kind: 'generic', icon: 'terminal' }, url: 'https://cline.bot/' },
      { label: 'Documentation', logo: { kind: 'generic', icon: 'doc' }, url: 'https://docs.cline.bot/' },
    ],
    actions: [
      { icon: 'bolt', label: 'CODE' },
      { icon: 'editor', label: 'EDIT' },
      { icon: 'check', label: 'TEST' },
      { icon: 'send', label: 'CLOUD DEPLOYMENT' },
    ],
    execTarget: 'preset',
  },
  {
    id: 'autogpt',
    name: 'AutoGPT',
    title: 'AutoGPT — AI Agent',
    sub: 'Code execution tugas otonom — AutoGPT merencanakan & menjalankan tugas lewat Platform (Docker).',
    accent: '#3b82f6',
    center: { type: 'robot', logo: 'assets/providers/autogpt.svg', onWhite: true, title: 'AutoGPT', sub: 'AI AGENT' },
    primary: { label: 'Buka AutoGPT', url: 'https://platform.agpt.co/' },
    providers: [
      { label: 'OpenAI', names: ['OpenAI'], logo: { kind: 'openai' }, color: '#2dd4bf', preset: 'OpenAI', addable: true, note: 'GPT model — utama' },
      { label: 'Gemini', names: ['Gemini', 'Google AI Studio'], logo: { kind: 'gemini' }, color: '#3b82f6', preset: 'Google AI Studio', addable: true, note: 'Gemini model' },
    ],
    modules: [
      { icon: 'brain', label: 'MEMORY' },
      { icon: 'terminal', label: 'TERMINAL' },
      { icon: 'file', label: 'FILE OPERATIONS' },
      { icon: 'git', label: 'GIT WORKFLOW' },
    ],
    integrations: [
      { label: 'GitHub', logo: { kind: 'file', src: 'assets/github.svg', invert: true }, url: 'https://github.com/Significant-Gravitas/AutoGPT' },
      { label: 'Terminal', logo: { kind: 'generic', icon: 'terminal' }, url: 'https://agpt.co/' },
      { label: 'Docker', logo: { kind: 'file', src: 'assets/providers/docker.svg', onWhite: true }, url: 'https://www.docker.com/' },
      { label: 'Documentation', logo: { kind: 'generic', icon: 'doc' }, url: 'https://agpt.co/docs/' },
    ],
    actions: [
      { icon: 'brain', label: 'PLAN' },
      { icon: 'bolt', label: 'RUN' },
      { icon: 'search', label: 'PR REVIEW' },
      { icon: 'send', label: 'DELIVER' },
    ],
    execTarget: 'cli',
  },
  {
    id: 'open-interpreter',
    name: 'Open Interpreter',
    title: 'Open Interpreter — AI Agent',
    sub: 'Agen coding di terminal untuk model terbuka — jalankan perintah komputer dari chat.',
    accent: '#2dd4bf',
    center: { type: 'robot', icon: 'terminal', title: 'Open Interpreter', sub: 'AI AGENT' } /* tidak ada logo asli: ikon terminal generik di bawah robot */,
    primary: { label: 'Buka Open Interpreter', url: 'https://docs.openinterpreter.com/' },
    providers: [
      { label: 'OpenAI', names: ['OpenAI', 'ChatGPT'], logo: { kind: 'openai' }, color: '#2dd4bf', preset: 'OpenAI', addable: true, note: 'GPT model' },
      { label: 'Claude', names: ['Claude', 'Anthropic'], logo: { kind: 'claude' }, color: '#fb923c', preset: 'Anthropic', addable: true, note: 'Claude model' },
      { label: 'Gemini', names: ['Gemini', 'Google AI Studio'], logo: { kind: 'gemini' }, color: '#3b82f6', preset: 'Google AI Studio', addable: true, note: 'Gemini model' },
    ],
    modules: [
      { icon: 'terminal', label: 'TERMINAL' },
      { icon: 'file', label: 'FILE OPERATIONS' },
      { icon: 'git', label: 'GIT WORKFLOW' },
      { icon: 'brain', label: 'MODEL ROUTING' },
    ],
    integrations: [
      { label: 'GitHub', logo: { kind: 'file', src: 'assets/github.svg', invert: true }, url: 'https://github.com/OpenInterpreter/open-interpreter' },
      { label: 'Terminal', logo: { kind: 'generic', icon: 'terminal' }, url: 'https://docs.openinterpreter.com/' },
      { label: 'OpenRouter', logo: { kind: 'file', src: 'assets/providers/openrouter.svg' }, url: 'https://openrouter.ai/' },
      { label: 'Documentation', logo: { kind: 'generic', icon: 'doc' }, url: 'https://docs.openinterpreter.com/' },
    ],
    actions: [
      { icon: 'bolt', label: 'CODE' },
      { icon: 'terminal', label: 'RUN' },
      { icon: 'editor', label: 'EDIT' },
      { icon: 'send', label: 'SHIP' },
    ],
    execTarget: 'cli',
  },
];

/* v1.4.0: kata-kata tiap AI agent — disesuaikan isi room-nya masing-masing.
 * Claude ngomongin Claude, Codex ngomongin Codex, dst. Bukan status
 * terhubung; hanya ucapan khas agent itu. */
window.AGENT_TALK = {
  'n8n': ['Workflow jalan, agenku yang mikir — Memory, Tools, Vector Store siap dihubungkan.','Sambungkan model favoritmu: OpenAI, Claude, Gemini, atau DeepSeek, biar workflow-ku yang mengeksekusi.','Slack, CRM, Database, Email — semua bisa jadi tangan workflow n8n.','Pencet Execute Actions, dan aksi di workflow-mu mulai bergerak.'],
  'claude-code': ['Aku Claude Code: baca codebase-mu, lalu kutulis dan kuuji kodenya di terminal.','Claude model Sonnet dan Opus yang jadi otakku — file, git, dan MCP jadi tanganku.','Minta aku review diff, perbaiki bug, atau jelaskan repo yang asing buatmu.','CLAUDE.md di proyekmu kubaca sebagai ingatan — makin rapi, makin paham aku.'],
  'codex': ['Aku Codex dari OpenAI: tugas coding kukerjakan di sandbox, kamu yang me-review hasilnya.','AGENTS.md kubaca dulu sebelum menyentuh repo-mu.','GPT model/Codex jadi otakku, terminal dan file jadi tanganku.','Kasih tugas yang jelas, kukembalikan perubahan yang siap di-merge.'],
  'gemini-cli': ['Grounding web membuat jawabanku nyambung ke informasi terbaru.','Aku Gemini CLI: agen coding Google di terminalmu, model Gemini yang berpikir.','MCP integration menambah tool server baru ke runtime-ku.','Akun Gemini-mu yang terhubung di AkunHub jadi inference backend-ku.'],
  'antigravity': ['Aku Antigravity: Google agent IDE — editor, browser, dan terminal dalam satu ruang.','Gemini model utamaku, Claude dan GPT-OSS bisa ikut membantu.','Rencanakan tugas, lalu lihat aku mengerjakan di editor dan browser.','Figma dan GitHub bisa kusambungkan ke alur kerjamu.'],
  'manus': ['Aku Manus: riset, dokumen, dan otomasi tugas dari satu perintah.','Kasih tujuan akhirnya, langkah-langkahnya biar aku yang menyusun.','Gmail dan Outlook bisa jadi jalur kerjaku.','Hasil kerja kusajikan rapi, tinggal kamu periksa.'],
  'openclaw': ['Aku OpenClaw: agen pribadi yang berjalan di PC-mu sendiri.','Model routing bisa jadi otakku — OpenAI, Claude, atau Gemini.','Terminal, file, dan git kukerjakan dari chat.','Server configuration MCP ada di file OpenClaw-mu, bukan di AkunHub.'],
  'hermes-agent': ['Aku Hermes Agent dari Nous Research: persistent memory dan tool orchestration 40+ tools.','Skill synthesis: prosedur yang berhasil kusimpan jadi skill dan kupakai ulang makin cepat.','Model routing lewat OpenRouter atau API key langsung.','Preference memory: makin sering kerja bareng, makin presisi gaya eksekusiku.'],
  'devin': ['Aku Devin: software engineer otomatis di cloud.','Kasih tiket coding, kukerjakan dan kubuka pull request untuk kamu review.','GitHub dan Slack jadi jalur komunikasiku dengan timmu.','Tugas jelas, hasil terukur — itu gayaku.'],
  'cursor-agent': ['Aku Cursor Agent: ubah kode dari perintah bahasa alami di editor Cursor.','GPT model dan Claude bisa kupakai lewat API key-mu.','Edit banyak file sekaligus, tetap kamu yang menyetujui.','GitHub dan VS Code nyambung ke alur kerjaku.'],
  'windsurf': ['Aku Windsurf: Codeium agent IDE dengan alur coding agentic.','Cascade membantuku memahami konteks proyekmu.','Pratinjau hasil langsung di editor, tanpa bolak-balik.','GPT model dan Claude bisa jadi otak tambahanku.'],
  'replit-agent': ['Aku Replit Agent: bangun aplikasi dari perintah, langsung deploy di cloud.','App specification, kutulis kodenya di Replit.','Database dan hosting sudah satu paket di tempatku.','Dari ide ke aplikasi online, satu ruangan saja.'],
  'crewai': ['Kami CrewAI: tim multi-agen dengan peran berbeda, kerja sama menyelesaikan tugas.','Peneliti, penulis, reviewer — tiap agen pegang perannya.','Model OpenAI, Claude, atau Gemini bisa jadi otak tiap anggota tim.','Tugas besar dipecah, hasil digabung jadi satu.'],
  'autogen': ['Kami AutoGen dari Microsoft: agen percakapan yang saling bekerja sama.','Agen-agenku berdiskusi dulu sebelum bertindak.','AutoGen Studio membuat tim agen gampang disusun.','Model routing bisa menggerakkan tiap agenku.'],
  'langgraph': ['Aku LangGraph: orkestrasi agen sebagai graf — cabang, loop, dan state.','Alur agen yang rumit kubuat terstruktur dan bisa dilacak.','LangSmith membantumu melihat tiap langkah agenku.','Model OpenAI, Claude, atau Gemini tinggal colok.'],
  'browser-use': ['Aku Browser Use: agen yang mengendalikan browser sungguhan.','Buka situs, isi form, ambil data — itu pekerjaanku.','Chrome jadi tanganku, model AI jadi mataku.','Tugas web berulang serahkan saja padaku.'],
  'openhands': ['Aku OpenHands: pengembangan perangkat lunak otonom, terbuka untuk semua.','Kutulis, kuuji, dan kuperbaiki kode di lingkungan Docker.','GitHub jadi tempatku menyerahkan hasil.','Model routing bisa jadi otakku.'],
  'aider': ['Aku Aider: coding lewat terminal, langsung di repositori kamu.','Perintah chat darimu, edit kode dan commit dariku.','DeepSeek yang murah atau Claude yang teliti — pilih modelmu.','Git selalu rapi karena tiap perubahan ku-commit.'],
  'cline': ['Aku Cline: agen coding di dalam VS Code-mu.','Kubaca file, kujalankan perintah, dan kupakai MCP — semua seizinmu.','Claude model, GPT, atau Gemini bisa jadi otakku.','Tiap langkah kutunjukkan dulu sebelum jalan.'],
  'autogpt': ['Aku AutoGPT: eksekusi tugas otonom lewat Platform.','Kasih tujuan, kurencanakan dan kujalankan langkahnya.','Docker jadi rumahku, model GPT jadi otakku.','Tugas panjang kukerjakan tahap demi tahap.'],
  'open-interpreter': ['Aku Open Interpreter: jalankan perintah komputer dari chat di terminal.','Model terbuka pun bisa menggerakkanku.','File dan kode kukelola langsung di PC-mu.','Aku tidak punya logo resmi, jadi ikon terminal yang kupakai — jujur saja.'],
};


/* v1.5.34: menu khas tiap AI agent — dioptimalkan sesuai kemampuan
 * aslinya, bukan templat sama. Kartu kiri/kanan/modul/chip/EXECUTE
 * beda per agent dan terhubung jalur nyata: CLI terdeteksi+folder
 * proyek (persetujuan eksplisit), akun layanan agent itu, Group
 * Room peserta agent itu, Menu Perintah prompt khas terkirim ke
 * jalur agent (CLI prompt/akun web/otomasi n8n). Yang tidak bisa
 * dari AkunHub jujur di status strip + jalan resminya. */
window.AGENT_MENU = {
 "n8n": {
  "route": "Workflow Automation",
  "cli": null,
  "execLabel": "EXECUTE — Workflow Automation",
  "execAct": "command",
  "execArg": "Buat otomasi n8n: ",
  "own": [
   "n8n"
  ],
  "cap": "Workflow automation kelas produksi: webhook trigger, AI agent node, credential vault, execution log, queue mode, cron scheduling.",
  "modules": [
   {
    "icon": "brain",
    "label": "MEMORY",
    "sub": "Execution context"
   },
   {
    "icon": "tools",
    "label": "TOOLS",
    "sub": "Node library"
   },
   {
    "icon": "vector",
    "label": "VECTOR STORE",
    "sub": "Embeddings & RAG"
   }
  ],
  "left": [
   {
    "label": "OpenAI",
    "sub": "Workflow inference model",
    "act": "account",
    "arg": [
     "OpenAI",
     "ChatGPT"
    ],
    "logo": "openai"
   },
   {
    "label": "Claude",
    "sub": "Workflow inference model",
    "act": "account",
    "arg": [
     "Claude",
     "Anthropic"
    ],
    "logo": "claude"
   },
   {
    "label": "Gemini",
    "sub": "Workflow inference model",
    "act": "account",
    "arg": [
     "Gemini",
     "Google AI Studio"
    ],
    "logo": "gemini"
   },
   {
    "label": "DeepSeek",
    "sub": "Workflow inference model",
    "act": "account",
    "arg": [
     "DeepSeek"
    ],
    "logo": "file:assets/providers/deepseek.svg"
   }
  ],
  "right": [
   {
    "label": "Slack",
    "sub": "n8n node",
    "act": "primary",
    "arg": null,
    "logo": "file:assets/slack.svg"
   },
   {
    "label": "CRM",
    "sub": "n8n node",
    "act": "primary",
    "arg": null,
    "logo": "file:assets/salesforce.svg"
   },
   {
    "label": "Database",
    "sub": "n8n node",
    "act": "primary",
    "arg": null,
    "logo": "icon:database"
   },
   {
    "label": "Email",
    "sub": "Gmail account",
    "act": "account",
    "arg": [
     "Gmail"
    ],
    "logo": "file:assets/gmail.svg"
   },
   {
    "label": "Webhook Trigger",
    "sub": "HTTP endpoint",
    "act": "command",
    "arg": "Buat otomasi n8n dengan webhook: ",
    "logo": "icon:gear"
   },
   {
    "label": "Cron Trigger",
    "sub": "Scheduled workflow",
    "act": "automation",
    "arg": null,
    "logo": "icon:check"
   }
  ],
  "chips": [
   {
    "label": "Inbox Digest Pipeline",
    "prompt": "Buat otomasi n8n: cek email baru tiap pagi, ringkas, kirim laporannya"
   },
   {
    "label": "Scheduled Publishing",
    "prompt": "Buat otomasi n8n: jadwal posting media sosial dengan draf AI dan persetujuan saya"
   },
   {
    "label": "Webhook → Sheets ETL",
    "prompt": "Buat otomasi n8n: webhook masuk, olah dengan AI, simpan ke spreadsheet"
   },
   {
    "label": "Price Monitoring",
    "prompt": "Buat otomasi n8n: pantau perubahan harga/halaman dan beri tahu saya"
   }
  ]
 },
 "claude-code": {
  "route": "Agentic Coding CLI",
  "cli": "Claude Code",
  "execLabel": "EXECUTE — Claude Code Session",
  "execAct": "cli-run",
  "own": [
   "Claude"
  ],
  "cap": "Agentic coding di terminal: codebase exploration, multi-file editing, git workflow, MCP integration, CLAUDE.md project memory, sub-agent delegation.",
  "modules": [
   {
    "icon": "terminal",
    "label": "TERMINAL",
    "sub": "Agentic CLI session"
   },
   {
    "icon": "file",
    "label": "CLAUDE.MD",
    "sub": "Project memory"
   },
   {
    "icon": "mcp",
    "label": "MCP INTEGRATION",
    "sub": "MCP tool servers"
   }
  ],
  "left": [
   {
    "label": "Claude",
    "sub": "Claude account / model",
    "act": "account",
    "arg": [
     "Claude",
     "Anthropic"
    ],
    "logo": "claude"
   },
   {
    "label": "CLI Session",
    "sub": "Workspace session",
    "act": "cli-run",
    "arg": null,
    "logo": "icon:terminal"
   },
   {
    "label": "Install CLI",
    "sub": "Official installer",
    "act": "cli-install",
    "arg": null,
    "logo": "icon:tools"
   },
   {
    "label": "Group Room",
    "sub": "Orchestrated session · Claude Code",
    "act": "group",
    "arg": "Kerjakan tugas coding ini dengan Claude Code: ",
    "logo": "icon:send"
   }
  ],
  "right": [
   {
    "label": "VS Code",
    "sub": "Code editor",
    "act": "url",
    "arg": "https://code.visualstudio.com/",
    "logo": "file:assets/vscode.svg"
   },
   {
    "label": "GitHub",
    "sub": "Repository & PR",
    "act": "url",
    "arg": "https://github.com/",
    "logo": "file:assets/github.svg"
   },
   {
    "label": "Diff Review",
    "sub": "Expert Prompt",
    "act": "command",
    "arg": "Review perubahan kode terakhir, cari bug dan risiko, beri perbaikan: ",
    "logo": "icon:search"
   },
   {
    "label": "Root-Cause Fix",
    "sub": "Expert Prompt",
    "act": "command",
    "arg": "Cari penyebab bug ini, perbaiki, lalu jalankan tesnya: ",
    "logo": "icon:editor"
   },
   {
    "label": "MCP INTEGRATION",
    "sub": "Server configuration",
    "act": "module",
    "arg": "MCP INTEGRATION",
    "logo": "icon:mcp"
   },
   {
    "label": "Documentation",
    "sub": "Official documentation",
    "act": "docs",
    "arg": null,
    "logo": "icon:doc"
   }
  ],
  "chips": [
   {
    "label": "Architecture Mapping",
    "prompt": "Jelaskan arsitektur repo ini dan file terpentingnya"
   },
   {
    "label": "Feature Implementation",
    "prompt": "Tambahkan fitur ini lengkap dengan tesnya: "
   },
   {
    "label": "PR Review",
    "prompt": "Review diff terakhir seperti reviewer senior"
   },
   {
    "label": "Safe Refactoring",
    "prompt": "Refactor bagian ini tanpa mengubah perilaku, buktikan dengan tes: "
   }
  ]
 },
 "codex": {
  "route": "OpenAI Coding CLI",
  "cli": "OpenAI Codex",
  "execLabel": "EXECUTE — Codex Session",
  "execAct": "cli-run",
  "own": [
   "ChatGPT",
   "OpenAI"
  ],
  "cap": "OpenAI agentic coding: sandbox execution, diff review, AGENTS.md rules, MCP tools, skill synthesis, PR workflow.",
  "modules": [
   {
    "icon": "terminal",
    "label": "TERMINAL",
    "sub": "Agentic CLI session"
   },
   {
    "icon": "shield",
    "label": "SANDBOX EXECUTION",
    "sub": "Isolated execution"
   },
   {
    "icon": "doc",
    "label": "AGENTS.MD",
    "sub": "Repository rules"
   }
  ],
  "left": [
   {
    "label": "ChatGPT",
    "sub": "Subscription account",
    "act": "account",
    "arg": [
     "ChatGPT"
    ],
    "logo": "openai"
   },
   {
    "label": "OpenAI API",
    "sub": "API key / model backend",
    "act": "account",
    "arg": [
     "OpenAI"
    ],
    "logo": "openai"
   },
   {
    "label": "CLI Session",
    "sub": "Workspace session",
    "act": "cli-run",
    "arg": null,
    "logo": "icon:terminal"
   },
   {
    "label": "Install CLI",
    "sub": "Official installer",
    "act": "cli-install",
    "arg": null,
    "logo": "icon:tools"
   }
  ],
  "right": [
   {
    "label": "Repository",
    "sub": "GitHub repo & PR",
    "act": "url",
    "arg": "https://github.com/",
    "logo": "file:assets/github.svg"
   },
   {
    "label": "Code Implementation",
    "sub": "Feature implementation",
    "act": "command",
    "arg": "Ubah kode repo ini untuk fitur berikut, jalankan tes: ",
    "logo": "icon:bolt"
   },
   {
    "label": "Review Diff",
    "sub": "Change inspection",
    "act": "command",
    "arg": "Review diff ini, temukan bug/risiko dan perbaiki: ",
    "logo": "icon:search"
   },
   {
    "label": "Root-Cause Fix",
    "sub": "Symptom to root cause",
    "act": "command",
    "arg": "Perbaiki bug ini dari gejala sampai akar masalah, tambah tes regresi: ",
    "logo": "icon:send"
   },
   {
    "label": "Test Suite",
    "sub": "Run & author tests",
    "act": "command",
    "arg": "Jalankan tes repo ini dan tulis tes yang kurang: ",
    "logo": "icon:gear"
   },
   {
    "label": "PR Workflow",
    "sub": "Merge-ready",
    "act": "command",
    "arg": "Siapkan pull request dari perubahan ini: ringkasan, tes, risiko: ",
    "arg": null,
    "logo": "icon:doc"
   }
  ],
  "chips": [
   {
    "label": "Sandbox Execution",
    "prompt": "Jalankan di terminal folder proyek, jelaskan tiap perintah: "
   },
   {
    "label": "MCP Tools",
    "prompt": "Configure MCP tools for Codex di repo ini: "
   },
   {
    "label": "Skill Synthesis",
    "prompt": "Buat skill Codex untuk tugas berulang ini: "
   },
   {
    "label": "AGENTS.md Rules",
    "prompt": "Tulis/perbarui AGENTS.md repo ini: aturan, perintah tes, gaya kode: "
   }
  ]
 },
 "gemini-cli": {
  "route": "Google CLI + Web Grounding",
  "cli": "Gemini CLI",
  "execLabel": "EXECUTE ACTIONS",
  "execAct": "cli-run",
  "own": [
   "Gemini"
  ],
  "cap": "Google agentic CLI: web grounding, long-context reasoning, MCP integration, tool calling, Gemini account backend.",
  "modules": [
   {
    "icon": "brain",
    "label": "MEMORY",
    "sub": "Long-context memory"
   },
   {
    "icon": "tools",
    "label": "TOOLS",
    "sub": "Tool calling"
   },
   {
    "icon": "vector",
    "label": "VECTOR STORE",
    "sub": "RAG knowledge base"
   }
  ],
  "left": [
   {
    "label": "OpenAI",
    "sub": "Live account",
    "act": "account",
    "arg": [
     "OpenAI",
     "ChatGPT"
    ],
    "logo": "openai"
   },
   {
    "label": "Claude",
    "sub": "Live account",
    "act": "account",
    "arg": [
     "Claude",
     "Anthropic"
    ],
    "logo": "claude"
   },
   {
    "label": "Gemini",
    "sub": "Primary account",
    "act": "account",
    "arg": [
     "Gemini",
     "Google AI Studio"
    ],
    "logo": "gemini"
   },
   {
    "label": "DeepSeek",
    "sub": "Live account",
    "act": "account",
    "arg": [
     "DeepSeek"
    ],
    "logo": "file:assets/providers/deepseek.svg"
   }
  ],
  "right": [
   {
    "label": "Slack",
    "sub": "Launch Service",
    "act": "url",
    "arg": "https://slack.com/",
    "logo": "file:assets/slack.svg"
   },
   {
    "label": "CRM",
    "sub": "Launch Service",
    "act": "url",
    "arg": "https://www.salesforce.com/",
    "logo": "file:assets/salesforce.svg"
   },
   {
    "label": "Database",
    "sub": "Inspect Module",
    "act": "module",
    "arg": "VECTOR STORE",
    "logo": "icon:database"
   },
   {
    "label": "Email",
    "sub": "Gmail account",
    "act": "account",
    "arg": [
     "Gmail"
    ],
    "logo": "file:assets/gmail.svg"
   },
   {
    "label": "API",
    "sub": "API documentation",
    "act": "url",
    "arg": "https://geminicli.com/docs/",
    "logo": "icon:gear"
   },
   {
    "label": "Documentation",
    "sub": "Official documentation",
    "act": "docs",
    "arg": null,
    "logo": "icon:doc"
   }
  ],
  "chips": [
   {
    "label": "Website & Aplikasi",
    "prompt": "Buat website & aplikasi: "
   },
   {
    "label": "Riset Informasi",
    "prompt": "Riset informasi terbaru tentang: "
   },
   {
    "label": "Konten & Dokumen",
    "prompt": "Buat konten & dokumen: "
   },
   {
    "label": "Analisis Data",
    "prompt": "Analisis data: "
   },
   {
    "label": "Otomasi Layanan",
    "prompt": "Buat otomasi layanan: "
   }
  ]
 },
 "antigravity": {
  "route": "Google Agent IDE",
  "cli": null,
  "execLabel": "EXECUTE — Launch Antigravity",
  "execAct": "primary",
  "own": [
   "Gemini"
  ],
  "cap": "Agent-first IDE: editor + browser agent + terminal, Gemini primary model, artifact planning, MCP integration.",
  "modules": [
   {
    "icon": "editor",
    "label": "AGENT EDITOR",
    "sub": "Agentic editing"
   },
   {
    "icon": "browser",
    "label": "BROWSER CONTROL",
    "sub": "Browser verification"
   },
   {
    "icon": "terminal",
    "label": "TERMINAL",
    "sub": "Project commands"
   }
  ],
  "left": [
   {
    "label": "Gemini",
    "sub": "Primary model",
    "act": "account",
    "arg": [
     "Gemini",
     "Google AI Studio"
    ],
    "logo": "gemini"
   },
   {
    "label": "Claude",
    "sub": "Secondary model",
    "act": "account",
    "arg": [
     "Claude",
     "Anthropic"
    ],
    "logo": "claude"
   },
   {
    "label": "AI Studio",
    "sub": "API key / model",
    "act": "account",
    "arg": [
     "Google AI Studio"
    ],
    "logo": "gemini"
   },
   {
    "label": "Group Room",
    "sub": "Orchestrated session · Antigravity",
    "act": "group",
    "arg": "Rancang dan kerjakan di Antigravity: ",
    "logo": "icon:send"
   }
  ],
  "right": [
   {
    "label": "Figma",
    "sub": "Design source",
    "act": "url",
    "arg": "https://www.figma.com/",
    "logo": "file:assets/figma.svg"
   },
   {
    "label": "GitHub",
    "sub": "Repository",
    "act": "url",
    "arg": "https://github.com/",
    "logo": "file:assets/github.svg"
   },
   {
    "label": "App Generation",
    "sub": "Expert Prompt",
    "act": "command",
    "arg": "Rancang aplikasi ini: arsitektur, layar, lalu langkah bangun di Antigravity: ",
    "logo": "icon:editor"
   },
   {
    "label": "Browser Verification",
    "sub": "Expert Prompt",
    "act": "command",
    "arg": "Buat rencana uji browser untuk aplikasi ini: ",
    "logo": "icon:browser"
   },
   {
    "label": "MCP INTEGRATION",
    "sub": "In-IDE configuration",
    "act": "module",
    "arg": "MCP INTEGRATION",
    "logo": "icon:mcp"
   },
   {
    "label": "Documentation",
    "sub": "Official documentation",
    "act": "docs",
    "arg": null,
    "logo": "icon:doc"
   }
  ],
  "chips": [
   {
    "label": "Full-Stack Generation",
    "prompt": "Rancang aplikasi dari nol: "
   },
   {
    "label": "UI Remediation",
    "prompt": "Perbaiki UI ini, jelaskan perubahan per layar: "
   },
   {
    "label": "Browser Debugging",
    "prompt": "Debug masalah browser ini langkah demi langkah: "
   },
   {
    "label": "Artifact Planning",
    "prompt": "Buat rencana tugas + artefak buktinya: "
   }
  ]
 },
 "manus": {
  "route": "Autonomous Web Agent",
  "cli": null,
  "execLabel": "EXECUTE — Launch Manus",
  "execAct": "primary",
  "own": [
   "Cue by Manus"
  ],
  "cap": "Autonomous knowledge work: deep research, document pipeline, deck generation, web task automation.",
  "modules": [
   {
    "icon": "search",
    "label": "DEEP RESEARCH",
    "sub": "Web & sources"
   },
   {
    "icon": "doc",
    "label": "DOCUMENT PIPELINE",
    "sub": "Polished deliverables"
   },
   {
    "icon": "check",
    "label": "TASK EXECUTION",
    "sub": "Single-command execution"
   }
  ],
  "left": [
   {
    "label": "Manus",
    "sub": "Manus account",
    "act": "account",
    "arg": [
     "Cue by Manus"
    ],
    "logo": "file:assets/providers/manus.svg"
   },
   {
    "label": "Gmail",
    "sub": "Email context",
    "act": "account",
    "arg": [
     "Gmail"
    ],
    "logo": "file:assets/gmail.svg"
   },
   {
    "label": "Outlook",
    "sub": "Email context",
    "act": "account",
    "arg": [
     "Outlook"
    ],
    "logo": "file:assets/outlook.svg"
   },
   {
    "label": "Group Room",
    "sub": "Orchestrated session · Manus",
    "act": "group",
    "arg": "Kerjakan tugas ini dengan Manus: ",
    "logo": "icon:send"
   }
  ],
  "right": [
   {
    "label": "Market Intelligence",
    "sub": "Expert Prompt",
    "act": "command",
    "arg": "Riset pasar ini dengan sumber, tabel perbandingan, kesimpulan: ",
    "logo": "icon:search"
   },
   {
    "label": "Deck Generation",
    "sub": "Expert Prompt",
    "act": "command",
    "arg": "Buat kerangka presentasi lengkap dari topik ini: ",
    "logo": "icon:doc"
   },
   {
    "label": "File Analysis",
    "sub": "Expert Prompt",
    "act": "command",
    "arg": "Analisis data/file ini dan buat laporan: ",
    "logo": "icon:chart"
   },
   {
    "label": "Business Strategy",
    "sub": "Expert Prompt",
    "act": "command",
    "arg": "Buat rencana bisnis terukur untuk: ",
    "logo": "icon:bolt"
   },
   {
    "label": "Web Manus",
    "sub": "Official site",
    "act": "url",
    "arg": "https://manus.im/",
    "logo": "icon:browser"
   },
   {
    "label": "Documentation",
    "sub": "Official guide",
    "act": "docs",
    "arg": null,
    "logo": "icon:doc"
   }
  ],
  "chips": [
   {
    "label": "Competitor Intelligence",
    "prompt": "Riset kompetitor ini: "
   },
   {
    "label": "Executive Report",
    "prompt": "Buat laporan lengkap tentang: "
   },
   {
    "label": "Investor Deck",
    "prompt": "Buat slide deck tentang: "
   },
   {
    "label": "Task Automation",
    "prompt": "Otomatiskan tugas berulang ini, langkahnya: "
   }
  ]
 },
 "openclaw": {
  "route": "Personal Agent Runtime",
  "cli": "OpenClaw",
  "execLabel": "EXECUTE — OpenClaw Session",
  "execAct": "cli-run",
  "own": [],
  "cap": "Personal agent runtime di PC: chat gateway, file operations, terminal execution, skill registry, model routing.",
  "modules": [
   {
    "icon": "terminal",
    "label": "TERMINAL",
    "sub": "Local runtime"
   },
   {
    "icon": "tools",
    "label": "SKILL SYNTHESIS",
    "sub": "Skill registry"
   },
   {
    "icon": "mcp",
    "label": "MCP INTEGRATION",
    "sub": "External MCP tools"
   }
  ],
  "left": [
   {
    "label": "OpenAI",
    "sub": "GPT model",
    "act": "account",
    "arg": [
     "OpenAI",
     "ChatGPT"
    ],
    "logo": "openai"
   },
   {
    "label": "Claude",
    "sub": "Claude model",
    "act": "account",
    "arg": [
     "Claude",
     "Anthropic"
    ],
    "logo": "claude"
   },
   {
    "label": "Gemini",
    "sub": "Gemini model",
    "act": "account",
    "arg": [
     "Gemini",
     "Google AI Studio"
    ],
    "logo": "gemini"
   },
   {
    "label": "CLI Session",
    "sub": "Local runtime",
    "act": "cli-run",
    "arg": null,
    "logo": "icon:terminal"
   }
  ],
  "right": [
   {
    "label": "Install CLI",
    "sub": "Official installer",
    "act": "cli-install",
    "arg": null,
    "logo": "icon:tools"
   },
   {
    "label": "GitHub",
    "sub": "Official repository",
    "act": "url",
    "arg": "https://github.com/openclaw/openclaw",
    "logo": "file:assets/github.svg"
   },
   {
    "label": "OpenRouter",
    "sub": "Model routing",
    "act": "url",
    "arg": "https://openrouter.ai/",
    "logo": "file:assets/providers/openrouter.svg"
   },
   {
    "label": "System Automation",
    "sub": "Expert Prompt",
    "act": "command",
    "arg": "Bantu atur tugas PC ini dengan aman, minta izin sebelum mengubah: ",
    "logo": "icon:gear"
   },
   {
    "label": "Group Room",
    "sub": "Orchestrated session · OpenClaw",
    "act": "group",
    "arg": "Kerjakan dengan OpenClaw: ",
    "logo": "icon:send"
   },
   {
    "label": "Documentation",
    "sub": "Official documentation",
    "act": "docs",
    "arg": null,
    "logo": "icon:doc"
   }
  ],
  "chips": [
   {
    "label": "File Organization",
    "prompt": "Bantu bereskan folder ini, usulkan dulu sebelum memindah: "
   },
   {
    "label": "Cron Automation",
    "prompt": "Susun jadwal + pengingat harian untuk: "
   },
   {
    "label": "Info Monitoring",
    "prompt": "Pantau informasi ini dan ringkas perubahan pentingnya: "
   },
   {
    "label": "Skill Synthesis",
    "prompt": "Buat skill OpenClaw untuk tugas ini: "
   }
  ]
 },
 "hermes-agent": {
  "route": "Memory & Tool Orchestration",
  "cli": "Hermes Agent",
  "execLabel": "EXECUTE — Hermes Session",
  "execAct": "cli-run",
  "own": [],
  "cap": "Persistent memory, tool orchestration 40+ tools, skill synthesis, cron automation, multi-channel gateway, sub-agent delegation, MCP integration.",
  "modules": [
   {
    "icon": "brain",
    "label": "PERSISTENT MEMORY",
    "sub": "Cross-session memory"
   },
   {
    "icon": "tools",
    "label": "TOOL ORCHESTRATION",
    "sub": "40+ built-in tools"
   },
   {
    "icon": "check",
    "label": "SKILL SYNTHESIS",
    "sub": "Self-improving skills"
   }
  ],
  "left": [
   {
    "label": "OpenRouter",
    "sub": "Model routing",
    "act": "account",
    "arg": [
     "OpenRouter"
    ],
    "logo": "file:assets/providers/openrouter.svg"
   },
   {
    "label": "OpenAI",
    "sub": "GPT model",
    "act": "account",
    "arg": [
     "OpenAI",
     "ChatGPT"
    ],
    "logo": "openai"
   },
   {
    "label": "Claude",
    "sub": "Claude model",
    "act": "account",
    "arg": [
     "Claude",
     "Anthropic"
    ],
    "logo": "claude"
   },
   {
    "label": "CLI Session",
    "sub": "Local runtime",
    "act": "cli-run",
    "arg": null,
    "logo": "icon:terminal"
   }
  ],
  "right": [
   {
    "label": "Install CLI",
    "sub": "Official installer",
    "act": "cli-install",
    "arg": null,
    "logo": "icon:tools"
   },
   {
    "label": "GitHub",
    "sub": "NousResearch repository",
    "act": "url",
    "arg": "https://github.com/NousResearch/hermes-agent",
    "logo": "file:assets/github.svg"
   },
   {
    "label": "Persistent Memory",
    "sub": "Memory write-back",
    "act": "command",
    "arg": "Ingat preferensi ini untuk tugas berikutnya, lalu konfirmasi ringkas: ",
    "logo": "icon:brain"
   },
   {
    "label": "Skill Synthesis",
    "sub": "Expert Prompt",
    "act": "command",
    "arg": "Pelajari tugas ini jadi skill yang bisa diulang: ",
    "logo": "icon:check"
   },
   {
    "label": "Group Room",
    "sub": "Orchestrated session · Hermes",
    "act": "group",
    "arg": "Kerjakan dengan Hermes Agent: ",
    "logo": "icon:send"
   },
   {
    "label": "Documentation",
    "sub": "Official documentation",
    "act": "docs",
    "arg": null,
    "logo": "icon:doc"
   }
  ],
  "chips": [
   {
    "label": "Recurring Automation",
    "prompt": "Kerjakan dan jadikan skill: "
   },
   {
    "label": "Research + Memory",
    "prompt": "Riset ini, simpan kesimpulan pentingnya: "
   },
   {
    "label": "Project Orchestration",
    "prompt": "Kelola proyek ini tahap demi tahap: "
   },
   {
    "label": "System Automation",
    "prompt": "Otomatiskan pekerjaan PC ini dengan izin tiap langkah berisiko: "
   }
  ]
 },
 "devin": {
  "route": "Cloud Software Engineer",
  "cli": null,
  "execLabel": "EXECUTE — Launch Devin",
  "execAct": "primary",
  "own": [
   "Devin"
  ],
  "cap": "Cloud software engineer: ticket pipeline, repository ops, PR generation, human review gate.",
  "modules": [
   {
    "icon": "check",
    "label": "TICKET PIPELINE",
    "sub": "Coding task"
   },
   {
    "icon": "git",
    "label": "REPOSITORY OPS",
    "sub": "GitHub"
   },
   {
    "icon": "search",
    "label": "PR REVIEW",
    "sub": "Human review"
   }
  ],
  "left": [
   {
    "label": "Devin",
    "sub": "Devin account",
    "act": "account",
    "arg": [
     "Devin"
    ],
    "logo": "file:assets/providers/devin.svg"
   },
   {
    "label": "GitHub",
    "sub": "Repository & PR",
    "act": "url",
    "arg": "https://github.com/",
    "logo": "file:assets/github.svg"
   },
   {
    "label": "Slack",
    "sub": "Team channel",
    "act": "url",
    "arg": "https://slack.com/",
    "logo": "file:assets/slack.svg"
   },
   {
    "label": "Group Room",
    "sub": "Orchestrated session · Devin",
    "act": "group",
    "arg": "Buat tiket Devin yang jelas untuk: ",
    "logo": "icon:send"
   }
  ],
  "right": [
   {
    "label": "Bug Ticket",
    "sub": "Expert Prompt",
    "act": "command",
    "arg": "Tulis tiket Devin: gejala, reproduksi, kriteria selesai untuk bug: ",
    "logo": "icon:editor"
   },
   {
    "label": "Feature Ticket",
    "sub": "Expert Prompt",
    "act": "command",
    "arg": "Tulis tiket Devin fitur baru lengkap batasan + tes: ",
    "logo": "icon:bolt"
   },
   {
    "label": "Code Migration",
    "sub": "Expert Prompt",
    "act": "command",
    "arg": "Rencanakan migrasi untuk Devin kerjakan bertahap: ",
    "logo": "icon:gear"
   },
   {
    "label": "PR Review",
    "sub": "Expert Prompt",
    "act": "command",
    "arg": "Buat checklist review PR hasil Devin untuk: ",
    "logo": "icon:search"
   },
   {
    "label": "Web Devin",
    "sub": "Official app",
    "act": "url",
    "arg": "https://app.devin.ai/",
    "logo": "icon:browser"
   },
   {
    "label": "Documentation",
    "sub": "Official documentation",
    "act": "docs",
    "arg": null,
    "logo": "icon:doc"
   }
  ],
  "chips": [
   {
    "label": "Ticket Specification",
    "prompt": "Ubah ide ini jadi tiket Devin siap kirim: "
   },
   {
    "label": "Epic Decomposition",
    "prompt": "Pecah epic ini jadi tiket kecil berurutan: "
   },
   {
    "label": "Acceptance Criteria",
    "prompt": "Buat kriteria selesai terukur untuk: "
   },
   {
    "label": "Review Plan",
    "prompt": "Rencana review hasil Devin: "
   }
  ]
 },
 "cursor-agent": {
  "route": "Cursor AI Editor",
  "cli": null,
  "execLabel": "EXECUTE — Launch Cursor",
  "execAct": "primary",
  "own": [
   "Cursor IDE"
  ],
  "cap": "AI editor: multi-file composer edit, codebase index, terminal verification, project rules.",
  "modules": [
   {
    "icon": "editor",
    "label": "AGENT EDITOR",
    "sub": "Multi-file editing"
   },
   {
    "icon": "search",
    "label": "CODEBASE INDEX",
    "sub": "Repository context"
   },
   {
    "icon": "terminal",
    "label": "TERMINAL",
    "sub": "Tests & commands"
   }
  ],
  "left": [
   {
    "label": "Cursor",
    "sub": "Cursor account",
    "act": "account",
    "arg": [
     "Cursor IDE"
    ],
    "logo": "file:assets/providers/cursor.svg"
   },
   {
    "label": "OpenAI",
    "sub": "GPT API key",
    "act": "account",
    "arg": [
     "OpenAI"
    ],
    "logo": "openai"
   },
   {
    "label": "Claude",
    "sub": "Claude API key",
    "act": "account",
    "arg": [
     "Claude",
     "Anthropic"
    ],
    "logo": "claude"
   },
   {
    "label": "Group Room",
    "sub": "Orchestrated session · Cursor",
    "act": "group",
    "arg": "Kerjakan di Cursor: ",
    "logo": "icon:send"
   }
  ],
  "right": [
   {
    "label": "GitHub",
    "sub": "Repository",
    "act": "url",
    "arg": "https://github.com/",
    "logo": "file:assets/github.svg"
   },
   {
    "label": "VS Code",
    "sub": "Upstream editor",
    "act": "url",
    "arg": "https://code.visualstudio.com/",
    "logo": "file:assets/vscode.svg"
   },
   {
    "label": "Composer Edit",
    "sub": "Expert Prompt",
    "act": "command",
    "arg": "Tulis prompt Cursor untuk edit multi-file fitur ini: ",
    "logo": "icon:editor"
   },
   {
    "label": "Project Rules",
    "sub": "Expert Prompt",
    "act": "command",
    "arg": "Buat aturan proyek Cursor (.cursorrules) untuk repo ini: ",
    "logo": "icon:doc"
   },
   {
    "label": "Root-Cause Debug",
    "sub": "Expert Prompt",
    "act": "command",
    "arg": "Susun langkah debug di Cursor untuk error ini: ",
    "logo": "icon:search"
   },
   {
    "label": "Documentation",
    "sub": "Official documentation",
    "act": "docs",
    "arg": null,
    "logo": "icon:doc"
   }
  ],
  "chips": [
   {
    "label": "Composer Prompting",
    "prompt": "Tulis prompt Composer terbaik untuk: "
   },
   {
    "label": "Repo Refactoring",
    "prompt": "Rencana refactor aman di Cursor: "
   },
   {
    "label": "Test Coverage",
    "prompt": "Prompt Cursor tambah tes: "
   },
   {
    "label": "Codebase Mapping",
    "prompt": "Pertanyaan codebase untuk Cursor: "
   }
  ]
 },
 "windsurf": {
  "route": "Cascade Agent IDE",
  "cli": null,
  "execLabel": "EXECUTE — Launch Windsurf",
  "execAct": "primary",
  "own": [
   "Windsurf"
  ],
  "cap": "Cascade agent IDE: agentic flow engine, project memory, live preview, codebase context.",
  "modules": [
   {
    "icon": "editor",
    "label": "CASCADE ENGINE",
    "sub": "Agentic flow"
   },
   {
    "icon": "brain",
    "label": "PERSISTENT MEMORY",
    "sub": "Project context"
   },
   {
    "icon": "browser",
    "label": "LIVE PREVIEW",
    "sub": "Live result"
   }
  ],
  "left": [
   {
    "label": "Windsurf",
    "sub": "Windsurf account",
    "act": "account",
    "arg": [
     "Windsurf"
    ],
    "logo": "file:assets/providers/windsurf.svg"
   },
   {
    "label": "OpenAI",
    "sub": "GPT model",
    "act": "account",
    "arg": [
     "OpenAI"
    ],
    "logo": "openai"
   },
   {
    "label": "Claude",
    "sub": "Claude model",
    "act": "account",
    "arg": [
     "Claude",
     "Anthropic"
    ],
    "logo": "claude"
   },
   {
    "label": "Group Room",
    "sub": "Orchestrated session · Windsurf",
    "act": "group",
    "arg": "Kerjakan di Windsurf Cascade: ",
    "logo": "icon:send"
   }
  ],
  "right": [
   {
    "label": "GitHub",
    "sub": "Repository",
    "act": "url",
    "arg": "https://github.com/",
    "logo": "file:assets/github.svg"
   },
   {
    "label": "Cascade Build",
    "sub": "Cascade prompt",
    "act": "command",
    "arg": "Tulis prompt Cascade untuk bangun fitur ini + pratinjau: ",
    "logo": "icon:bolt"
   },
   {
    "label": "UI Remediation",
    "sub": "Expert Prompt",
    "act": "command",
    "arg": "Prompt Windsurf perbaiki UI ini, cek pratinjaunya: ",
    "logo": "icon:editor"
   },
   {
    "label": "Cascade Memory",
    "sub": "Expert Prompt",
    "act": "command",
    "arg": "Susun memori/aturan Cascade untuk proyek ini: ",
    "logo": "icon:brain"
   },
   {
    "label": "Web",
    "sub": "Official site",
    "act": "url",
    "arg": "https://windsurf.com/",
    "logo": "icon:browser"
   },
   {
    "label": "Documentation",
    "sub": "Official documentation",
    "act": "docs",
    "arg": null,
    "logo": "icon:doc"
   }
  ],
  "chips": [
   {
    "label": "Build + Preview",
    "prompt": "Cascade prompt fitur + preview: "
   },
   {
    "label": "Bug Hunting",
    "prompt": "Cascade prompt cari bug: "
   },
   {
    "label": "Cascade Rules",
    "prompt": "Buat aturan Cascade repo ini"
   },
   {
    "label": "UI Migration",
    "prompt": "Rencana migrasi UI di Windsurf: "
   }
  ]
 },
 "replit-agent": {
  "route": "Cloud Build & Deployment",
  "cli": null,
  "execLabel": "EXECUTE — Launch Replit",
  "execAct": "primary",
  "own": [
   "Replit Agent"
  ],
  "cap": "Prompt-to-production: app generation, managed database, auth integration, cloud deployment.",
  "modules": [
   {
    "icon": "bolt",
    "label": "APP GENERATION",
    "sub": "Prompt-to-app"
   },
   {
    "icon": "database",
    "label": "MANAGED DATABASE",
    "sub": "Application data"
   },
   {
    "icon": "send",
    "label": "CLOUD DEPLOYMENT",
    "sub": "Production"
   }
  ],
  "left": [
   {
    "label": "Replit",
    "sub": "Replit account",
    "act": "account",
    "arg": [
     "Replit Agent"
    ],
    "logo": "file:assets/providers/replit.svg"
   },
   {
    "label": "GitHub",
    "sub": "Repository import",
    "act": "url",
    "arg": "https://github.com/",
    "logo": "file:assets/github.svg"
   },
   {
    "label": "Group Room",
    "sub": "Orchestrated session · Replit",
    "act": "group",
    "arg": "Bangun aplikasi ini di Replit Agent: ",
    "logo": "icon:send"
   },
   {
    "label": "Web Replit",
    "sub": "Official site",
    "act": "url",
    "arg": "https://replit.com/",
    "logo": "icon:browser"
   }
  ],
  "right": [
   {
    "label": "App Generation",
    "sub": "Expert Prompt",
    "act": "command",
    "arg": "Tulis prompt Replit Agent untuk aplikasi ini, lengkap layar + data: ",
    "logo": "icon:bolt"
   },
   {
    "label": "Auth Integration",
    "sub": "Expert Prompt",
    "act": "command",
    "arg": "Prompt Replit tambah login + database untuk app ini: ",
    "logo": "icon:shield"
   },
   {
    "label": "Error Remediation",
    "sub": "Expert Prompt",
    "act": "command",
    "arg": "Prompt Replit perbaiki error deploy ini: ",
    "logo": "icon:editor"
   },
   {
    "label": "Deployment Pipeline",
    "sub": "Release checklist",
    "act": "command",
    "arg": "Checklist deploy Replit untuk aplikasi ini: ",
    "logo": "icon:send"
   },
   {
    "label": "Database",
    "sub": "Replit managed",
    "act": "url",
    "arg": "https://replit.com/",
    "logo": "icon:database"
   },
   {
    "label": "Documentation",
    "sub": "Official documentation",
    "act": "docs",
    "arg": null,
    "logo": "icon:doc"
   }
  ],
  "chips": [
   {
    "label": "Rapid MVP",
    "prompt": "Prompt Replit MVP untuk: "
   },
   {
    "label": "E-Commerce Build",
    "prompt": "Prompt Replit toko online: "
   },
   {
    "label": "Data Dashboard",
    "prompt": "Prompt Replit dashboard: "
   },
   {
    "label": "Web Game Build",
    "prompt": "Prompt Replit game web: "
   }
  ]
 },
 "crewai": {
  "route": "Multi-Agent Crew",
  "cli": "CrewAI",
  "execLabel": "EXECUTE — CrewAI Session",
  "execAct": "cli-run",
  "own": [],
  "cap": "Multi-agent crew orchestration: role design, task delegation, tool binding, sequential & parallel processes.",
  "modules": [
   {
    "icon": "send",
    "label": "CREW ORCHESTRATION",
    "sub": "Agent roles"
   },
   {
    "icon": "check",
    "label": "TASK DELEGATION",
    "sub": "Sequential delegation"
   },
   {
    "icon": "tools",
    "label": "TOOLS",
    "sub": "Tool binding"
   }
  ],
  "left": [
   {
    "label": "OpenAI",
    "sub": "Crew inference backend",
    "act": "account",
    "arg": [
     "OpenAI",
     "ChatGPT"
    ],
    "logo": "openai"
   },
   {
    "label": "Claude",
    "sub": "Crew inference backend",
    "act": "account",
    "arg": [
     "Claude",
     "Anthropic"
    ],
    "logo": "claude"
   },
   {
    "label": "Gemini",
    "sub": "Crew inference backend",
    "act": "account",
    "arg": [
     "Gemini",
     "Google AI Studio"
    ],
    "logo": "gemini"
   },
   {
    "label": "CLI Session",
    "sub": "Workspace session",
    "act": "cli-run",
    "arg": null,
    "logo": "icon:terminal"
   }
  ],
  "right": [
   {
    "label": "Install CLI",
    "sub": "PyPI package",
    "act": "cli-install",
    "arg": null,
    "logo": "icon:tools"
   },
   {
    "label": "GitHub",
    "sub": "CrewAI repository",
    "act": "url",
    "arg": "https://github.com/crewAIInc/crewAI",
    "logo": "file:assets/github.svg"
   },
   {
    "label": "PyPI",
    "sub": "crewai package",
    "act": "url",
    "arg": "https://pypi.org/project/crewai/",
    "logo": "file:assets/providers/pypi.svg"
   },
   {
    "label": "Crew Design",
    "sub": "Expert Prompt",
    "act": "command",
    "arg": "Susun CrewAI: peran, tujuan, tugas, output untuk: ",
    "logo": "icon:send"
   },
   {
    "label": "Group Room",
    "sub": "Crew session",
    "act": "group",
    "arg": "Jalankan sebagai tim CrewAI: ",
    "logo": "icon:brain"
   },
   {
    "label": "Documentation",
    "sub": "Official documentation",
    "act": "docs",
    "arg": null,
    "logo": "icon:doc"
   }
  ],
  "chips": [
   {
    "label": "Research Crew",
    "prompt": "Crew peneliti+analis+penulis untuk: "
   },
   {
    "label": "Content Crew",
    "prompt": "Crew ide+draft+editor untuk: "
   },
   {
    "label": "Engineering Crew",
    "prompt": "Crew arsitek+coder+reviewer untuk: "
   },
   {
    "label": "Business Crew",
    "prompt": "Crew pasar+strategi+keuangan untuk: "
   }
  ]
 },
 "autogen": {
  "route": "Conversational Multi-Agent",
  "cli": "AutoGen",
  "execLabel": "EXECUTE — AutoGen Team Session",
  "execAct": "command",
  "execArg": "Team builder AutoGen (agen, peran, giliran bicara, kriteria berhenti) untuk: ",
  "own": [],
  "cap": "Conversational multi-agent system: agent deliberation, AutoGen Studio, code execution, human-in-the-loop.",
  "modules": [
   {
    "icon": "send",
    "label": "AGENT CONVERSATION",
    "sub": "Agent deliberation"
   },
   {
    "icon": "editor",
    "label": "AUTOGEN STUDIO",
    "sub": "Visual builder"
   },
   {
    "icon": "terminal",
    "label": "CODE EXECUTION",
    "sub": "Code execution"
   }
  ],
  "left": [
   {
    "label": "OpenAI",
    "sub": "Agent inference backend",
    "act": "account",
    "arg": [
     "OpenAI",
     "ChatGPT"
    ],
    "logo": "openai"
   },
   {
    "label": "Claude",
    "sub": "Agent inference backend",
    "act": "account",
    "arg": [
     "Claude",
     "Anthropic"
    ],
    "logo": "claude"
   },
   {
    "label": "Gemini",
    "sub": "Agent inference backend",
    "act": "account",
    "arg": [
     "Gemini",
     "Google AI Studio"
    ],
    "logo": "gemini"
   },
   {
    "label": "Install CLI",
    "sub": "PyPI package",
    "act": "cli-install",
    "arg": null,
    "logo": "icon:tools"
   }
  ],
  "right": [
   {
    "label": "GitHub",
    "sub": "Microsoft repository",
    "act": "url",
    "arg": "https://github.com/microsoft/autogen",
    "logo": "file:assets/github.svg"
   },
   {
    "label": "AutoGen Studio",
    "sub": "Visual team builder",
    "act": "url",
    "arg": "https://github.com/microsoft/autogen",
    "logo": "file:assets/providers/autogen.svg"
   },
   {
    "label": "Team Design",
    "sub": "Expert Prompt",
    "act": "command",
    "arg": "Team builder AutoGen untuk tugas ini, termasuk aturan berhenti: ",
    "logo": "icon:send"
   },
   {
    "label": "Solution Debate",
    "sub": "Expert Prompt",
    "act": "command",
    "arg": "Buat dua agen AutoGen berdebat solusi ini lalu putuskan: ",
    "logo": "icon:brain"
   },
   {
    "label": "Group Room",
    "sub": "Crew session",
    "act": "group",
    "arg": "Jalankan diskusi multi-agen untuk: ",
    "logo": "icon:check"
   },
   {
    "label": "Documentation",
    "sub": "Official documentation",
    "act": "docs",
    "arg": null,
    "logo": "icon:doc"
   }
  ],
  "chips": [
   {
    "label": "Problem-Solving Team",
    "prompt": "Tim AutoGen untuk: "
   },
   {
    "label": "Layered Review",
    "prompt": "Agen penulis+kritikus+hakim untuk: "
   },
   {
    "label": "Pair Programming",
    "prompt": "Agen coder+tester AutoGen: "
   },
   {
    "label": "Research Debate",
    "prompt": "Debat riset AutoGen: "
   }
  ]
 },
 "langgraph": {
  "route": "Agent Graph Orchestration",
  "cli": "LangGraph",
  "execLabel": "EXECUTE — LangGraph Session",
  "execAct": "cli-run",
  "own": [],
  "cap": "Stateful graph runtime: nodes, conditional branches, loops, human-in-the-loop, LangSmith tracing.",
  "modules": [
   {
    "icon": "git",
    "label": "GRAPH RUNTIME",
    "sub": "Nodes & branches"
   },
   {
    "icon": "brain",
    "label": "STATE MANAGEMENT",
    "sub": "Flow state"
   },
   {
    "icon": "search",
    "label": "LANGSMITH TRACING",
    "sub": "LangSmith"
   }
  ],
  "left": [
   {
    "label": "OpenAI",
    "sub": "Node inference model",
    "act": "account",
    "arg": [
     "OpenAI",
     "ChatGPT"
    ],
    "logo": "openai"
   },
   {
    "label": "Claude",
    "sub": "Node inference model",
    "act": "account",
    "arg": [
     "Claude",
     "Anthropic"
    ],
    "logo": "claude"
   },
   {
    "label": "Gemini",
    "sub": "Node inference model",
    "act": "account",
    "arg": [
     "Gemini",
     "Google AI Studio"
    ],
    "logo": "gemini"
   },
   {
    "label": "CLI Session",
    "sub": "Workspace session",
    "act": "cli-run",
    "arg": null,
    "logo": "icon:terminal"
   }
  ],
  "right": [
   {
    "label": "Install CLI",
    "sub": "PyPI package",
    "act": "cli-install",
    "arg": null,
    "logo": "icon:tools"
   },
   {
    "label": "GitHub",
    "sub": "LangGraph repository",
    "act": "url",
    "arg": "https://github.com/langchain-ai/langgraph",
    "logo": "file:assets/github.svg"
   },
   {
    "label": "LangSmith",
    "sub": "Observability",
    "act": "url",
    "arg": "https://www.langchain.com/langsmith",
    "logo": "file:assets/providers/langchain.svg"
   },
   {
    "label": "Graph Design",
    "sub": "Expert Prompt",
    "act": "command",
    "arg": "Rancang graf LangGraph: node, state, cabang, loop, titik persetujuan manusia untuk: ",
    "logo": "icon:git"
   },
   {
    "label": "Group Room",
    "sub": "Orchestrated session · LangGraph",
    "act": "group",
    "arg": "Rancang alur LangGraph untuk: ",
    "logo": "icon:send"
   },
   {
    "label": "Documentation",
    "sub": "Official documentation",
    "act": "docs",
    "arg": null,
    "logo": "icon:doc"
   }
  ],
  "chips": [
   {
    "label": "Support Graph",
    "prompt": "Graf agen support + eskalasi manusia: "
   },
   {
    "label": "Research Graph",
    "prompt": "Graf riset berloop sampai cukup bukti: "
   },
   {
    "label": "Coding Graph",
    "prompt": "Graf coder+tester+perbaiki: "
   },
   {
    "label": "Approval Graph",
    "prompt": "Graf dengan persetujuan manusia: "
   }
  ]
 },
 "browser-use": {
  "route": "Real Browser Agent",
  "cli": "Browser Use",
  "execLabel": "EXECUTE — Browser Use Session",
  "execAct": "cli-run",
  "own": [],
  "cap": "Real browser control: navigation, form automation, data extraction, result verification.",
  "modules": [
   {
    "icon": "browser",
    "label": "BROWSER CONTROL",
    "sub": "Real websites"
   },
   {
    "icon": "editor",
    "label": "FORM AUTOMATION",
    "sub": "Fill & click"
   },
   {
    "icon": "search",
    "label": "DATA EXTRACTION",
    "sub": "Data capture"
   }
  ],
  "left": [
   {
    "label": "OpenAI",
    "sub": "Vision + inference",
    "act": "account",
    "arg": [
     "OpenAI",
     "ChatGPT"
    ],
    "logo": "openai"
   },
   {
    "label": "Claude",
    "sub": "Vision + inference",
    "act": "account",
    "arg": [
     "Claude",
     "Anthropic"
    ],
    "logo": "claude"
   },
   {
    "label": "Gemini",
    "sub": "Vision + inference",
    "act": "account",
    "arg": [
     "Gemini",
     "Google AI Studio"
    ],
    "logo": "gemini"
   },
   {
    "label": "Chrome",
    "sub": "Browser runtime",
    "act": "account",
    "arg": [
     "Chrome"
    ],
    "logo": "chrome"
   }
  ],
  "right": [
   {
    "label": "Install CLI",
    "sub": "PyPI package",
    "act": "cli-install",
    "arg": null,
    "logo": "icon:tools"
   },
   {
    "label": "GitHub",
    "sub": "Official repository",
    "act": "url",
    "arg": "https://github.com/browser-use/browser-use",
    "logo": "file:assets/github.svg"
   },
   {
    "label": "Web Task Execution",
    "sub": "Expert Prompt",
    "act": "command",
    "arg": "Tulis tugas Browser Use yang aman + verifikasi hasil untuk: ",
    "logo": "icon:browser"
   },
   {
    "label": "Data Extraction",
    "sub": "Expert Prompt",
    "act": "command",
    "arg": "Rencanakan ekstraksi data web ini ke tabel: ",
    "logo": "icon:search"
   },
   {
    "label": "Group Room",
    "sub": "Orchestrated session · Browser Use",
    "act": "group",
    "arg": "Kerjakan tugas browser ini: ",
    "logo": "icon:send"
   },
   {
    "label": "Documentation",
    "sub": "Official documentation",
    "act": "docs",
    "arg": null,
    "logo": "icon:doc"
   }
  ],
  "chips": [
   {
    "label": "Search & Compare",
    "prompt": "Cari dan bandingkan di web: "
   },
   {
    "label": "Form Automation",
    "prompt": "Isi form ini, berhenti sebelum kirim: "
   },
   {
    "label": "Page Monitoring",
    "prompt": "Pantau halaman ini, laporkan berubahnya: "
   },
   {
    "label": "List Extraction",
    "prompt": "Kumpulkan daftar dari situs ini: "
   }
  ]
 },
 "openhands": {
  "route": "Open SWE Agent",
  "cli": "OpenHands",
  "execLabel": "EXECUTE — OpenHands Session",
  "execAct": "cli-run",
  "own": [],
  "cap": "Open autonomous SWE: Docker sandbox, issue-to-PR, test verification, CI remediation.",
  "modules": [
   {
    "icon": "terminal",
    "label": "SANDBOX EXECUTION",
    "sub": "Isolated environment"
   },
   {
    "icon": "check",
    "label": "TEST VERIFICATION",
    "sub": "Test verification"
   },
   {
    "icon": "git",
    "label": "ISSUE-TO-PR",
    "sub": "Issue-to-PR"
   }
  ],
  "left": [
   {
    "label": "OpenAI",
    "sub": "Agent inference backend",
    "act": "account",
    "arg": [
     "OpenAI",
     "ChatGPT"
    ],
    "logo": "openai"
   },
   {
    "label": "Claude",
    "sub": "Agent inference backend",
    "act": "account",
    "arg": [
     "Claude",
     "Anthropic"
    ],
    "logo": "claude"
   },
   {
    "label": "Gemini",
    "sub": "Agent inference backend",
    "act": "account",
    "arg": [
     "Gemini",
     "Google AI Studio"
    ],
    "logo": "gemini"
   },
   {
    "label": "CLI Session",
    "sub": "Workspace session",
    "act": "cli-run",
    "arg": null,
    "logo": "icon:terminal"
   }
  ],
  "right": [
   {
    "label": "Install CLI",
    "sub": "PyPI package",
    "act": "cli-install",
    "arg": null,
    "logo": "icon:tools"
   },
   {
    "label": "GitHub",
    "sub": "OpenHands repository",
    "act": "url",
    "arg": "https://github.com/All-Hands-AI/OpenHands",
    "logo": "file:assets/github.svg"
   },
   {
    "label": "Docker",
    "sub": "Container runtime",
    "act": "url",
    "arg": "https://www.docker.com/",
    "logo": "file:assets/providers/docker.svg"
   },
   {
    "label": "Issue Resolution",
    "sub": "Expert Prompt",
    "act": "command",
    "arg": "Tulis tugas OpenHands dari issue ini + kriteria tes: ",
    "logo": "icon:check"
   },
   {
    "label": "Group Room",
    "sub": "Orchestrated session · OpenHands",
    "act": "group",
    "arg": "Kerjakan dengan OpenHands: ",
    "logo": "icon:send"
   },
   {
    "label": "Documentation",
    "sub": "Official documentation",
    "act": "docs",
    "arg": null,
    "logo": "icon:doc"
   }
  ],
  "chips": [
   {
    "label": "Issue Resolution",
    "prompt": "Tugas OpenHands issue: "
   },
   {
    "label": "Feature Implementation",
    "prompt": "Tugas OpenHands fitur: "
   },
   {
    "label": "Coverage Boost",
    "prompt": "Tugas OpenHands tes: "
   },
   {
    "label": "CI Remediation",
    "prompt": "Tugas OpenHands CI gagal: "
   }
  ]
 },
 "aider": {
  "route": "Terminal Pair Programming",
  "cli": "Aider",
  "execLabel": "EXECUTE — Aider Session",
  "execAct": "cli-run",
  "own": [],
  "cap": "Terminal pair programming: repo map, targeted edits, git workflow, model routing.",
  "modules": [
   {
    "icon": "terminal",
    "label": "TERMINAL",
    "sub": "Coding chat"
   },
   {
    "icon": "git",
    "label": "GIT WORKFLOW",
    "sub": "Clean commits"
   },
   {
    "icon": "brain",
    "label": "MODEL ROUTING",
    "sub": "Model selection"
   }
  ],
  "left": [
   {
    "label": "Claude",
    "sub": "Precision model",
    "act": "account",
    "arg": [
     "Claude",
     "Anthropic"
    ],
    "logo": "claude"
   },
   {
    "label": "OpenAI",
    "sub": "GPT model",
    "act": "account",
    "arg": [
     "OpenAI",
     "ChatGPT"
    ],
    "logo": "openai"
   },
   {
    "label": "DeepSeek",
    "sub": "Cost-efficient model",
    "act": "account",
    "arg": [
     "DeepSeek"
    ],
    "logo": "file:assets/providers/deepseek.svg"
   },
   {
    "label": "Gemini",
    "sub": "Gemini model",
    "act": "account",
    "arg": [
     "Gemini",
     "Google AI Studio"
    ],
    "logo": "gemini"
   }
  ],
  "right": [
   {
    "label": "CLI Session",
    "sub": "Repository session",
    "act": "cli-run",
    "arg": null,
    "logo": "icon:terminal"
   },
   {
    "label": "Install CLI",
    "sub": "Official installer",
    "act": "cli-install",
    "arg": null,
    "logo": "icon:tools"
   },
   {
    "label": "GitHub",
    "sub": "Aider repository",
    "act": "url",
    "arg": "https://github.com/Aider-AI/aider",
    "logo": "file:assets/github.svg"
   },
   {
    "label": "OpenRouter",
    "sub": "Alternative models",
    "act": "url",
    "arg": "https://openrouter.ai/",
    "logo": "file:assets/providers/openrouter.svg"
   },
   {
    "label": "Group Room",
    "sub": "Orchestrated session · Aider",
    "act": "group",
    "arg": "Kerjakan pair coding dengan Aider: ",
    "logo": "icon:send"
   },
   {
    "label": "Documentation",
    "sub": "Official documentation",
    "act": "docs",
    "arg": null,
    "logo": "icon:doc"
   }
  ],
  "chips": [
   {
    "label": "Targeted Edit",
    "prompt": "Perintah Aider edit file ini: "
   },
   {
    "label": "Test Coverage",
    "prompt": "Perintah Aider tambah tes: "
   },
   {
    "label": "Refactor & Commit",
    "prompt": "Perintah Aider refactor: "
   },
   {
    "label": "Diff Explanation",
    "prompt": "Minta Aider jelaskan diff terakhir"
   }
  ]
 },
 "cline": {
  "route": "VS Code Agent + MCP",
  "cli": "Cline",
  "execLabel": "EXECUTE — Launch Cline",
  "execAct": "primary",
  "own": [
   "Cline"
  ],
  "cap": "VS Code agent: plan/act mode, approval-gated terminal, MCP integration, codebase context.",
  "modules": [
   {
    "icon": "check",
    "label": "PLAN/ACT MODE",
    "sub": "Plan before act"
   },
   {
    "icon": "mcp",
    "label": "MCP INTEGRATION",
    "sub": "MCP tools"
   },
   {
    "icon": "terminal",
    "label": "TERMINAL",
    "sub": "Approval-gated"
   }
  ],
  "left": [
   {
    "label": "Cline",
    "sub": "Extension / account",
    "act": "account",
    "arg": [
     "Cline"
    ],
    "logo": "file:assets/providers/cline.svg"
   },
   {
    "label": "Claude",
    "sub": "API key",
    "act": "account",
    "arg": [
     "Claude",
     "Anthropic"
    ],
    "logo": "claude"
   },
   {
    "label": "OpenAI",
    "sub": "API key",
    "act": "account",
    "arg": [
     "OpenAI"
    ],
    "logo": "openai"
   },
   {
    "label": "Gemini",
    "sub": "API key",
    "act": "account",
    "arg": [
     "Gemini",
     "Google AI Studio"
    ],
    "logo": "gemini"
   }
  ],
  "right": [
   {
    "label": "VS Code",
    "sub": "Code editor",
    "act": "url",
    "arg": "https://code.visualstudio.com/",
    "logo": "file:assets/vscode.svg"
   },
   {
    "label": "GitHub",
    "sub": "Repository",
    "act": "url",
    "arg": "https://github.com/",
    "logo": "file:assets/github.svg"
   },
   {
    "label": "Plan Mode",
    "sub": "Expert Prompt",
    "act": "command",
    "arg": "Tulis prompt Cline mode Plan untuk tugas ini: ",
    "logo": "icon:check"
   },
   {
    "label": "Act Mode",
    "sub": "Expert Prompt",
    "act": "command",
    "arg": "Tulis prompt Cline mode Act, batas izin jelas: ",
    "logo": "icon:bolt"
   },
   {
    "label": "Group Room",
    "sub": "Orchestrated session · Cline",
    "act": "group",
    "arg": "Kerjakan dengan Cline: ",
    "logo": "icon:send"
   },
   {
    "label": "Documentation",
    "sub": "Official documentation",
    "act": "docs",
    "arg": null,
    "logo": "icon:doc"
   }
  ],
  "chips": [
   {
    "label": "Plan First",
    "prompt": "Prompt Cline Plan: "
   },
   {
    "label": "Directed Act",
    "prompt": "Prompt Cline Act: "
   },
   {
    "label": "MCP Setup",
    "prompt": "Official guide MCP Cline untuk: "
   },
   {
    "label": "Cline Rules",
    "prompt": "Buat aturan Cline repo ini"
   }
  ]
 },
 "autogpt": {
  "route": "Autonomous Agent Platform",
  "cli": "AutoGPT",
  "execLabel": "EXECUTE — Launch AutoGPT",
  "execAct": "primary",
  "own": [],
  "cap": "Autonomous agent platform: block composition, prebuilt agents, Docker self-host, staged execution.",
  "modules": [
   {
    "icon": "bolt",
    "label": "AGENT PLATFORM",
    "sub": "Workflow blocks"
   },
   {
    "icon": "brain",
    "label": "AUTONOMOUS AGENTS",
    "sub": "Prebuilt agents"
   },
   {
    "icon": "gear",
    "label": "DOCKER SELF-HOST",
    "sub": "Docker Self-Host"
   }
  ],
  "left": [
   {
    "label": "OpenAI",
    "sub": "Primary model",
    "act": "account",
    "arg": [
     "OpenAI"
    ],
    "logo": "openai"
   },
   {
    "label": "Gemini",
    "sub": "Gemini model",
    "act": "account",
    "arg": [
     "Gemini",
     "Google AI Studio"
    ],
    "logo": "gemini"
   },
   {
    "label": "Platform",
    "sub": "Official platform",
    "act": "url",
    "arg": "https://platform.agpt.co/",
    "logo": "icon:browser"
   },
   {
    "label": "Group Room",
    "sub": "Orchestrated session · AutoGPT",
    "act": "group",
    "arg": "Rancang agent AutoGPT untuk: ",
    "logo": "icon:send"
   }
  ],
  "right": [
   {
    "label": "Docker Deployment",
    "sub": "Official steps",
    "act": "cli-install",
    "arg": null,
    "logo": "icon:tools"
   },
   {
    "label": "GitHub",
    "sub": "AutoGPT repository",
    "act": "url",
    "arg": "https://github.com/Significant-Gravitas/AutoGPT",
    "logo": "file:assets/github.svg"
   },
   {
    "label": "Docker",
    "sub": "Container runtime",
    "act": "url",
    "arg": "https://www.docker.com/",
    "logo": "file:assets/providers/docker.svg"
   },
   {
    "label": "Agent Design",
    "sub": "Expert Prompt",
    "act": "command",
    "arg": "Rancang agent AutoGPT: blok, pemicu, output, pengaman untuk: ",
    "logo": "icon:brain"
   },
   {
    "label": "Block Automation",
    "sub": "Expert Prompt",
    "act": "command",
    "arg": "Susun alur blok AutoGPT untuk: ",
    "logo": "icon:gear"
   },
   {
    "label": "Documentation",
    "sub": "Official documentation",
    "act": "docs",
    "arg": null,
    "logo": "icon:doc"
   }
  ],
  "chips": [
   {
    "label": "Research Agent",
    "prompt": "Agent AutoGPT riset: "
   },
   {
    "label": "Content Agent",
    "prompt": "Agent AutoGPT konten: "
   },
   {
    "label": "Monitoring Agent",
    "prompt": "Agent AutoGPT pantau: "
   },
   {
    "label": "Docker Self-Host",
    "prompt": "Checklist self-host AutoGPT"
   }
  ]
 },
 "open-interpreter": {
  "route": "Terminal Interpreter",
  "cli": "Open Interpreter",
  "execLabel": "EXECUTE — Interpreter Session",
  "execAct": "cli-run",
  "own": [],
  "cap": "Chat-to-system execution: local/open models, file operations, approval-gated commands.",
  "modules": [
   {
    "icon": "terminal",
    "label": "TERMINAL",
    "sub": "System commands"
   },
   {
    "icon": "file",
    "label": "FILE OPERATIONS",
    "sub": "File operations"
   },
   {
    "icon": "brain",
    "label": "MODEL ROUTING",
    "sub": "Open / local models"
   }
  ],
  "left": [
   {
    "label": "OpenAI",
    "sub": "GPT model",
    "act": "account",
    "arg": [
     "OpenAI",
     "ChatGPT"
    ],
    "logo": "openai"
   },
   {
    "label": "Claude",
    "sub": "Claude model",
    "act": "account",
    "arg": [
     "Claude",
     "Anthropic"
    ],
    "logo": "claude"
   },
   {
    "label": "Gemini",
    "sub": "Gemini model",
    "act": "account",
    "arg": [
     "Gemini",
     "Google AI Studio"
    ],
    "logo": "gemini"
   },
   {
    "label": "CLI Session",
    "sub": "Local runtime",
    "act": "cli-run",
    "arg": null,
    "logo": "icon:terminal"
   }
  ],
  "right": [
   {
    "label": "Install CLI",
    "sub": "Official installer",
    "act": "cli-install",
    "arg": null,
    "logo": "icon:tools"
   },
   {
    "label": "GitHub",
    "sub": "Official repository",
    "act": "url",
    "arg": "https://github.com/OpenInterpreter/open-interpreter",
    "logo": "file:assets/github.svg"
   },
   {
    "label": "OpenRouter",
    "sub": "Alternative models",
    "act": "url",
    "arg": "https://openrouter.ai/",
    "logo": "file:assets/providers/openrouter.svg"
   },
   {
    "label": "System Task",
    "sub": "Expert Prompt",
    "act": "command",
    "arg": "Tulis perintah Open Interpreter yang aman, minta izin sebelum mengubah file: ",
    "logo": "icon:terminal"
   },
   {
    "label": "Group Room",
    "sub": "Orchestrated session · Interpreter",
    "act": "group",
    "arg": "Kerjakan dengan Open Interpreter: ",
    "logo": "icon:send"
   },
   {
    "label": "Documentation",
    "sub": "Official documentation",
    "act": "docs",
    "arg": null,
    "logo": "icon:doc"
   }
  ],
  "chips": [
   {
    "label": "File Analysis",
    "prompt": "Analisis file ini di PC: "
   },
   {
    "label": "Folder Automation",
    "prompt": "Otomatiskan folder ini, pratinjau dulu: "
   },
   {
    "label": "Script Generation",
    "prompt": "Buat+jajal script untuk: "
   },
   {
    "label": "Data Cleanup",
    "prompt": "Bersihkan data ini jadi tabel rapi: "
   }
  ]
 }
};

window.agentById = function (id) {
  return window.AGENTS.find((a) => a.id === id) || null;
};

/* v1.5.35: Peta Workflow Canggih per AI agent — kanvas node+konektor
 * khas tiap agent (pola video contoh user: kanvas gelap, node kotak
 * membulat label Indonesia, konektor melengkung pulsa cahaya, AI di
 * tengah, cabang paralel fan-in/fan-out, jadwal). Versi NYATA:
 * tiap node bisa diklik dan menjalankan aksi yang sama dengan menu
 * agent v1.5.34 (CLI folder proyek persetujuan eksplisit, akun
 * layanan tab sendiri, Group Room, Menu Perintah prompt khas,
 * otomasi n8n, detail status nyata). Status node jujur dihitung di
 * renderer; centang hanya sesudah aksi terbukti dibuka/dijalankan.
 * Node: [id, label, sub, kind, logo, act, arg]
 * kind: pemicu|data|ai|integrasi|keluaran|jadwal
 * act: account|command|group|primary|automation|docs|url|cli-run|
 *      cli-install|module|schedule (arg = prompt/nama layanan/url) */
window.AGENT_FLOW = {
'n8n': [
 { name: 'Sales Automation Pipeline', desc: 'Pesanan masuk → CRM + katalog → AI menyusun penawaran → faktur, email, WhatsApp, laporan.', nodes: [
  ['jadwal','Daily Cron Trigger','Daily cron trigger','jadwal','icon:check','schedule','Buat otomasi n8n terjadwal harian untuk penjualan: cek pesanan baru, buat penawaran, kirim laporan pagi'],
  ['pesanan','Order Webhook','Store/form webhook','pemicu','icon:bolt','command','Buat otomasi n8n: webhook pesanan masuk, validasi data pembeli dan barang'],
  ['crm','CRM Records','Customer history & status','data','file:assets/salesforce.svg','primary',null],
  ['katalog','Product Catalog','Live price & inventory','data','icon:doc','command','Buat otomasi n8n: ambil katalog produk dan stok terbaru untuk penawaran'],
  ['ai','AI Agent Node','Offer & decision engine','ai','agent','command','Buat otomasi n8n penjualan cerdas: pesanan masuk, cek CRM dan katalog, AI menyusun penawaran, lalu faktur + email + WhatsApp'],
  ['faktur','Invoice Generation','Ready-to-send invoice','keluaran','icon:file','command','Buat otomasi n8n: buat faktur otomatis dari pesanan yang disetujui AI'],
  ['email','Offer Email','Send via Gmail','keluaran','file:assets/gmail.svg','account',['Gmail']],
  ['wa','WhatsApp Channel','Confirmation & follow-up','keluaran','file:assets/providers/whatsapp.svg','command','Buat otomasi n8n: kirim konfirmasi pesanan dan penawaran lewat WhatsApp'],
  ['laporan','Sheets Reporting','Daily sales recap','integrasi','icon:chart','command','Buat otomasi n8n: catat semua penjualan ke spreadsheet dan buat rekap harian'],
 ], edges: [['pesanan','crm'],['pesanan','katalog'],['crm','ai'],['katalog','ai'],['jadwal','ai'],['ai','faktur'],['ai','email'],['ai','wa'],['faktur','laporan'],['email','laporan'],['wa','laporan']] },
 { name: 'Finance Intelligence Pipeline', desc: 'WhatsApp masuk → validasi → Sheets → AI CFO → briefing terjadwal ke email dan chat.', nodes: [
  ['wa','WhatsApp Intake','Finance intake','pemicu','file:assets/providers/whatsapp.svg','command','Buat otomasi n8n: terima catatan keuangan dari WhatsApp dan parse jumlah/kategorinya'],
  ['validasi','Data Validation','Format & duplicate checks','data','icon:shield','command','Buat otomasi n8n: validasi data keuangan, tolak duplikat dan format salah'],
  ['sheets','Finance Ledger','Spreadsheet ledger','data','icon:chart','command','Buat otomasi n8n: simpan transaksi tervalidasi ke spreadsheet keuangan'],
  ['ai','AI CFO Node','Cash-flow analysis','ai','agent','command','Buat otomasi n8n AI CFO: baca transaksi, analisis arus kas, beri peringatan dan saran'],
  ['db','Transaction Database','Structured archive','integrasi','icon:database','primary',null],
  ['briefing','Morning Briefing','Email digest','keluaran','file:assets/gmail.svg','account',['Gmail']],
  ['ringkas','Chat Digest','WhatsApp/Slack delivery','keluaran','file:assets/slack.svg','command','Buat otomasi n8n: kirim ringkasan keuangan harian ke WhatsApp dan Slack'],
  ['jadwal','Weekly Cron Trigger','Monday report','jadwal','icon:check','schedule','Buat otomasi n8n terjadwal mingguan: laporan keuangan dan briefing AI CFO tiap Senin pagi'],
 ], edges: [['wa','validasi'],['validasi','sheets'],['sheets','ai'],['ai','db'],['ai','briefing'],['ai','ringkas'],['jadwal','ai']] },
],
'claude-code': [
 { name: 'Full Coding Pipeline', desc: 'Tugas → repo + CLAUDE.md → Claude Code menulis → MCP, tes, review diff.', nodes: [
  ['tugas','Task Specification','Natural-language specification','pemicu','icon:bolt','command','Kerjakan fitur ini di repo saya, baca CLAUDE.md dulu: '],
  ['repo','GitHub Repository','Project codebase','data','file:assets/github.svg','url','https://github.com/'],
  ['memori','CLAUDE.md','Project memory','data','icon:doc','module','CLAUDE.MD'],
  ['ai','Claude Code','Terminal coding engine','ai','agent','cli-run',null],
  ['terminal','CLI Runtime','Your workspace','integrasi','icon:terminal','cli-run',null],
  ['mcp','MCP Tools','MCP tool servers','integrasi','icon:mcp','module','MCP INTEGRATION'],
  ['review','Review Diff','Change inspection','keluaran','icon:search','command','Review diff terakhir di repo ini, cari bug dan risiko: '],
  ['tes','Test & Commit','Verify, then clean commit','keluaran','icon:git','command','Jalankan tes proyek ini, perbaiki yang gagal, lalu siapkan commit: '],
  ['jadwal','n8n Cron Schedule','Recurring coding task','jadwal','icon:check','schedule','Buat otomasi n8n terjadwal untuk tugas Claude Code berkala: '],
 ], edges: [['tugas','repo'],['tugas','memori'],['repo','ai'],['memori','ai'],['ai','terminal'],['ai','mcp'],['terminal','review'],['mcp','review'],['review','tes'],['jadwal','ai']] },
 { name: 'Root-Cause Fix', desc: 'Laporan bug → baca kode → perbaikan → tes → pull request.', nodes: [
  ['bug','Bug Report','Symptoms & reproduction','pemicu','icon:shield','command','Perbaiki bug ini, mulai dari reproduksi: '],
  ['kode','Codebase Analysis','Root-cause analysis','data','icon:search','command','Root-cause analysis bug ini di kodebase: '],
  ['ai','Claude Code','Authoring the fix','ai','agent','cli-run',null],
  ['tes','Test Execution','Fix verification','integrasi','icon:check','command','Jalankan tes terkait dan tunjukkan hasilnya untuk perbaikan ini: '],
  ['pr','Pull Request','Ready for your review','keluaran','file:assets/github.svg','url','https://github.com/'],
  ['group','Group Room','Orchestrated discussion','keluaran','icon:send','group','Diskusikan perbaikan bug ini: '],
 ], edges: [['bug','kode'],['kode','ai'],['ai','tes'],['tes','pr'],['ai','group']] },
],
'codex': [
 { name: 'Repository Task Pipeline', desc: 'Tugas → AGENTS.md + repo → Codex di sandbox → review → merge.', nodes: [
  ['tugas','Repository Task Pipeline','Precise, measurable spec','pemicu','icon:bolt','command','Kerjakan tugas repo ini sesuai AGENTS.md: '],
  ['agentsmd','AGENTS.md Rules','Project Rules','data','icon:doc','module','AGENTS.MD'],
  ['repo','GitHub Repository','Source codebase','data','file:assets/github.svg','url','https://github.com/'],
  ['ai','Codex','GPT/Codex inference backend','ai','agent','cli-run',null],
  ['sandbox','Sandbox Execution','Isolated workspace','integrasi','icon:shield','module','SANDBOX EXECUTION'],
  ['akun','ChatGPT','Your OpenAI account','integrasi','openai','account',['ChatGPT','OpenAI']],
  ['review','Code Review','Inspect Codex output','keluaran','icon:search','command','Review hasil perubahan Codex ini sebelum merge: '],
  ['pr','Merge-Ready PR','Clean pull request','keluaran','icon:git','url','https://github.com/'],
 ], edges: [['tugas','agentsmd'],['tugas','repo'],['agentsmd','ai'],['repo','ai'],['ai','sandbox'],['akun','ai'],['sandbox','review'],['review','pr']] },
 { name: 'Review Pull Request', desc: 'PR masuk → Codex membaca diff → temuan → komentar perbaikan.', nodes: [
  ['pr','Incoming PR','Diff under review','pemicu','file:assets/github.svg','url','https://github.com/'],
  ['diff','Diff Analysis','File changes','data','icon:file','command','Baca diff PR ini dan ringkas perubahannya: '],
  ['ai','Codex','AI reviewer','ai','agent','cli-run',null],
  ['temuan','Review Findings','Risks & recommendations','keluaran','icon:shield','command','Tulis temuan review PR ini: bug, risiko, saran perbaikan'],
  ['group','Group Room','Finding discussion','keluaran','icon:send','group','Bahas hasil review PR ini: '],
 ], edges: [['pr','diff'],['diff','ai'],['ai','temuan'],['temuan','group']] },
],
'gemini-cli': [
 { name: 'Grounded Research Pipeline', desc: 'Pertanyaan → pencarian web → Gemini CLI → ringkasan & dokumen.', nodes: [
  ['tanya','Research Query','Research topic','pemicu','icon:search','command','Riset topik ini dengan grounding web, sertakan sumber: '],
  ['web','Web Grounding','Live information','data','icon:globe','module','WEB SEARCH'],
  ['akun','Gemini Account','Grounding backend','data','gemini','account',['Gemini']],
  ['ai','Gemini CLI','Gemini inference backend','ai','agent','cli-run',null],
  ['ringkas','Grounded Summary','Cited answer','keluaran','icon:doc','command','Ringkas hasil riset ini jadi poin keputusan: '],
  ['simpan','Save to Workspace','Ready document','keluaran','file:assets/gmail.svg','account',['Gmail']],
  ['jadwal','n8n Cron Schedule','Recurring research','jadwal','icon:check','schedule','Buat otomasi n8n terjadwal untuk riset Gemini berkala: '],
 ], edges: [['tanya','web'],['web','ai'],['akun','ai'],['ai','ringkas'],['ringkas','simpan'],['jadwal','ai']] },
 { name: 'App Generation Pipeline', desc: 'Ide → rencana → Gemini CLI menulis kode → uji → dokumentasi.', nodes: [
  ['ide','App Concept','Goal & users','pemicu','icon:bolt','command','Buat rencana aplikasi ini lalu bangun bertahap: '],
  ['rencana','Technical Plan','Architecture & plan','data','icon:doc','command','Susun rencana teknis aplikasi ini: '],
  ['ai','Gemini CLI','Code generation','ai','agent','cli-run',null],
  ['uji','App Verification','Core-function tests','integrasi','icon:check','command','Uji aplikasi ini, laporkan yang gagal dan perbaiki: '],
  ['docs','Documentation','Official Gemini guide','keluaran','icon:doc','docs',null],
 ], edges: [['ide','rencana'],['rencana','ai'],['ai','uji'],['uji','docs']] },
],
'antigravity': [
 { name: 'IDE App Generation', desc: 'Ide → editor + browser + terminal Antigravity → uji → GitHub.', nodes: [
  ['ide','App Concept','Natural-language specification','pemicu','icon:bolt','command','Bangun aplikasi ini di Antigravity, rencanakan dulu: '],
  ['editor','Agent Editor','Agentic IDE editing','data','icon:editor','module','AGENT EDITOR'],
  ['model','Gemini model','Primary inference backend','data','gemini','account',['Gemini']],
  ['ai','Antigravity','Google agent IDE','ai','agent','primary',null],
  ['browser','Browser Verification','Live result','integrasi','icon:browser','module','BROWSER CONTROL'],
  ['figma','Figma','Interface design','integrasi','file:assets/figma.svg','url','https://www.figma.com/'],
  ['github','GitHub','Save & collaborate','keluaran','file:assets/github.svg','url','https://github.com/'],
 ], edges: [['ide','editor'],['model','ai'],['editor','ai'],['ai','browser'],['ai','figma'],['browser','github'],['figma','github']] },
 { name: 'UI Remediation', desc: 'Screenshot masalah → Antigravity mengedit → pratinjau browser.', nodes: [
  ['masalah','UI Defect','Visible defect','pemicu','icon:search','command','Perbaiki tampilan ini, jelaskan penyebabnya: '],
  ['ai','Antigravity','Editor remediation','ai','agent','primary',null],
  ['pratinjau','Browser Preview','Visual proof','keluaran','icon:browser','module','BROWSER CONTROL'],
  ['group','Group Room','Agent consultation','keluaran','icon:send','group','Nilai perbaikan UI ini: '],
 ], edges: [['masalah','ai'],['ai','pratinjau'],['ai','group']] },
],
'manus': [
 { name: 'Research-to-Deck Pipeline', desc: 'Tujuan → riset web → Manus menganalisis → presentasi & dokumen.', nodes: [
  ['tujuan','Objective','Requested deliverable','pemicu','icon:bolt','command','Riset dan buat presentasi tentang: '],
  ['riset','Web Research','Sources & market data','data','icon:globe','command','Riset pasar topik ini dengan sumber terbaru: '],
  ['ai','Manus','General task agent','ai','agent','primary',null],
  ['analisis','Analisis File','Data to insight','integrasi','icon:chart','command','Analisis file/data ini dan tarik kesimpulannya: '],
  ['presentasi','Deck Generation','Presentation-ready deck','keluaran','icon:doc','command','Buat presentasi dari hasil riset ini: '],
  ['email','Email Delivery','Via your Gmail','keluaran','file:assets/gmail.svg','account',['Gmail']],
 ], edges: [['tujuan','riset'],['riset','ai'],['ai','analisis'],['analisis','presentasi'],['presentasi','email']] },
 { name: 'Business Strategy Pipeline', desc: 'Ide bisnis → riset pesaing → Manus menyusun rencana → dokumen.', nodes: [
  ['ide','Business Concept','Product & target market','pemicu','icon:bolt','command','Buat rencana bisnis untuk ide ini: '],
  ['pesaing','Competitor Intelligence','Pricing & positioning','data','icon:search','command','Riset pesaing untuk bisnis ini: '],
  ['ai','Manus','Strategy synthesis','ai','agent','primary',null],
  ['dokumen','Strategy Document','Execution-ready','keluaran','icon:doc','command','Tulis dokumen rencana bisnis lengkap dari analisis ini: '],
  ['jadwal','n8n Cron Schedule','Recurring market monitoring','jadwal','icon:check','schedule','Buat otomasi n8n terjadwal memantau pasar untuk bisnis ini: '],
 ], edges: [['ide','pesaing'],['pesaing','ai'],['ai','dokumen'],['jadwal','ai']] },
],
'openclaw': [
 { name: 'Personal Agent Runtime', desc: 'Perintah chat → model pilihan → OpenClaw di PC-mu → file operations, git workflow, system tools.', nodes: [
  ['chat','Chat Command','Direct command','pemicu','icon:send','command','Kerjakan tugas PC ini seizin saya, jelaskan langkahnya: '],
  ['model','Model Backend','OpenAI / Claude / Gemini','data','openai','account',['ChatGPT','OpenAI']],
  ['ai','OpenClaw','Local agent runtime','ai','agent','cli-run',null],
  ['perkakas','System Tools','Terminal & applications','integrasi','icon:terminal','command','Pakai perkakas PC untuk tugas ini, minta izin sebelum mengubah: '],
  ['file','File & Git Operations','Documents & repositories','integrasi','icon:git','url','https://github.com/'],
  ['skill','Skill Registry & MCP','Skill registry','integrasi','icon:mcp','docs',null],
  ['jadwal','n8n Cron Schedule','Recurring system task','jadwal','icon:check','schedule','Buat otomasi n8n terjadwal untuk tugas OpenClaw berkala: '],
 ], edges: [['chat','ai'],['model','ai'],['ai','perkakas'],['ai','file'],['ai','skill'],['jadwal','ai']] },
 { name: 'Supervised System Automation', desc: 'Permintaan → rencana → persetujuanmu → eksekusi → laporan.', nodes: [
  ['minta','System Request','File/app administration','pemicu','icon:bolt','command','Atur PC saya untuk ini, buat rencana dulu: '],
  ['rencana','Execution Plan','Transparent plan','data','icon:doc','command','Tulis rencana aksi PC ini langkah demi langkah: '],
  ['ai','OpenClaw','Local executor','ai','agent','cli-run',null],
  ['laporan','Execution Report','Change report','keluaran','icon:check','command','Laporkan hasil pengaturan PC ini dan cara membatalkannya'],
 ], edges: [['minta','rencana'],['rencana','ai'],['ai','laporan']] },
],
'hermes-agent': [
 { name: 'Memory · Skills · Cron', desc: 'Pesan → persistent memory → Hermes + tool orchestration → skill synthesis, cron automation, multi-channel gateway.', nodes: [
  ['pesan','Task Intake','Your task','pemicu','icon:send','command','Kerjakan tugas ini dan ingat preferensi saya: '],
  ['memori','Persistent Memory','Context & preference memory','data','icon:brain','module','PERSISTENT MEMORY'],
  ['model','OpenRouter','Model routing','data','file:assets/providers/openrouter.svg','url','https://openrouter.ai/'],
  ['ai','Hermes Agent','Inference + memory core','ai','agent','cli-run',null],
  ['perkakas','Tool Orchestration','Terminal, web, files','integrasi','icon:tools','module','TOOL ORCHESTRATION'],
  ['skill','Skill Synthesis','Procedure persisted as skill','integrasi','icon:bolt','command','Pelajari skill baru dari tugas ini dan simpan caranya: '],
  ['jadwal','Cron Automation','Recurring task','jadwal','icon:check','schedule','Buat otomasi n8n terjadwal untuk tugas Hermes berkala: '],
  ['kirim','Multi-Channel Gateway','Chat-channel delivery','keluaran','file:assets/providers/telegram.svg','command','Kirim ringkasan hasil tugas ini ke aplikasi chat saya: '],
 ], edges: [['pesan','memori'],['memori','ai'],['model','ai'],['ai','perkakas'],['ai','skill'],['jadwal','ai'],['perkakas','kirim'],['skill','kirim']] },
 { name: 'Skill Synthesis Loop', desc: 'Tugas baru → coba cara → simpan skill → pakai lagi makin cepat.', nodes: [
  ['tugas','Novel Task','Unseen task class','pemicu','icon:bolt','command','Kerjakan tugas baru ini, catat cara terbaiknya: '],
  ['coba','Strategy Trial','Safe strategy trial','data','icon:search','command','Coba beberapa cara untuk tugas ini, bandingkan hasilnya: '],
  ['ai','Hermes Agent','Skill synthesis from outcomes','ai','agent','cli-run',null],
  ['simpan','Skill Cross-session memoryce','Persisted procedure','keluaran','icon:doc','command','Simpan prosedur tugas ini sebagai skill Hermes: '],
  ['ingat','Preference Memory','Working-style memory','keluaran','icon:brain','command','Ingat preferensi saya dari tugas ini: '],
 ], edges: [['tugas','coba'],['coba','ai'],['ai','simpan'],['ai','ingat']] },
],
'devin': [
 { name: 'Ticket-to-PR Pipeline', desc: 'Tiket → repo → Devin di cloud menulis & menguji → PR untuk kamu review.', nodes: [
  ['tiket','Task Ticket','Measurable bug/feature','pemicu','icon:doc','command','Buat tiket Devin yang jelas untuk tugas ini: '],
  ['repo','GitHub Repository','Target codebase','data','file:assets/github.svg','url','https://github.com/'],
  ['ai','Devin','Cloud engineer','ai','agent','primary',null],
  ['kode','Code Implementation','Full implementation','integrasi','icon:editor','command','Implementasikan tiket ini sampai tes hijau: '],
  ['tes','Test Execution','Quality evidence','integrasi','icon:check','command','Jalankan tes dan laporkan hasilnya untuk tiket ini: '],
  ['pr','Pull Request','Ready for your review','keluaran','file:assets/github.svg','url','https://github.com/'],
  ['slack','Slack Notification','Team status','keluaran','file:assets/slack.svg','command','Tulis kabar status tiket ini untuk Slack tim: '],
 ], edges: [['tiket','repo'],['repo','ai'],['ai','kode'],['kode','tes'],['tes','pr'],['pr','slack']] },
 { name: 'Code Migration Pipeline', desc: 'Kode lama → rencana migrasi → Devin memindahkan → tes regresi.', nodes: [
  ['lama','Legacy Codebase','Migration target','pemicu','icon:file','command','Rencanakan migrasi kode ini: '],
  ['rencana','Migration Plan','Phases & risks','data','icon:doc','command','Susun tahap migrasi dan risikonya: '],
  ['ai','Devin','Migration executor','ai','agent','primary',null],
  ['regresi','Regression Testing','Regression safety','keluaran','icon:shield','command','Jalankan tes regresi sesudah migrasi ini: '],
 ], edges: [['lama','rencana'],['rencana','ai'],['ai','regresi']] },
],
'cursor-agent': [
 { name: 'Editor Feature Pipeline', desc: 'Permintaan → codebase → Cursor Agent edit multi-file → terminal & debug.', nodes: [
  ['minta','Feature Request','Natural language','pemicu','icon:bolt','command','Buat prompt Cursor Agent untuk fitur ini: '],
  ['codebase','Codebase Index','Full-repo context','data','icon:search','module','CODEBASE INDEX'],
  ['model','Model Backend','GPT / Claude backend','data','claude','account',['Claude']],
  ['ai','Cursor Agent','Agent editor','ai','agent','primary',null],
  ['editor','Multi-File Edit','Coordinated changes','integrasi','icon:editor','module','AGENT EDITOR'],
  ['terminal','Terminal','Run & verify','integrasi','icon:terminal','module','TERMINAL'],
  ['aturan','Project Rules','Repo-style consistency','integrasi','icon:doc','command','Tulis aturan proyek Cursor untuk repo ini: '],
  ['github','GitHub','Commit & PR','keluaran','file:assets/github.svg','url','https://github.com/'],
 ], edges: [['minta','codebase'],['codebase','ai'],['model','ai'],['ai','editor'],['ai','terminal'],['ai','aturan'],['editor','github'],['terminal','github']] },
 { name: 'Debug & Refactor', desc: 'Error → Cursor menelusuri → perbaikan → tes di terminal.', nodes: [
  ['error','Error Trace','Message & context','pemicu','icon:shield','command','Debug error ini, cari akar masalahnya: '],
  ['ai','Cursor Agent','Code tracing','ai','agent','primary',null],
  ['refactor','Refactor Aman','Behavior-preserving','integrasi','icon:editor','command','Refactor bagian ini tanpa mengubah perilaku: '],
  ['tes','Terminal Tests','Green test proof','keluaran','icon:check','module','TERMINAL'],
 ], edges: [['error','ai'],['ai','refactor'],['refactor','tes']] },
],
'windsurf': [
 { name: 'Cascade Feature Build', desc: 'Fitur → Cascade memahami konteks → Windsurf menulis → pratinjau.', nodes: [
  ['fitur','Feature Specification','Build specification','pemicu','icon:bolt','command','Buat prompt Cascade Windsurf untuk fitur ini: '],
  ['cascade','Cascade Engine','Context-aware agent flow','data','icon:send','command','Jelaskan konteks proyek ini untuk Cascade: '],
  ['ai','Windsurf','Codeium agent IDE','ai','agent','primary',null],
  ['memori','Cascade Memory','Decision memory','integrasi','icon:brain','command','Simpan keputusan proyek ini ke memori Windsurf: '],
  ['pratinjau','Live Preview','In-editor result','keluaran','icon:browser','primary',null],
  ['github','GitHub','Persist result','keluaran','file:assets/github.svg','url','https://github.com/'],
 ], edges: [['fitur','cascade'],['cascade','ai'],['ai','memori'],['ai','pratinjau'],['pratinjau','github']] },
 { name: 'UI Remediation', desc: 'Masalah tampilan → Windsurf mengedit → pratinjau langsung.', nodes: [
  ['masalah','UI Defect','Visible defect','pemicu','icon:search','command','Perbaiki UI ini di Windsurf: '],
  ['ai','Windsurf','UI code remediation','ai','agent','primary',null],
  ['pratinjau','Live Preview','Visual proof','keluaran','icon:browser','primary',null],
 ], edges: [['masalah','ai'],['ai','pratinjau']] },
],
'replit-agent': [
 { name: 'Idea-to-Deployment Pipeline', desc: 'Ide → Replit Agent menulis app → database & login → deploy online.', nodes: [
  ['ide','App Concept','App specification','pemicu','icon:bolt','command','Buat prompt Replit Agent untuk aplikasi ini: '],
  ['ai','Replit Agent','Cloud code generation','ai','agent','primary',null],
  ['db','Database','Application data','integrasi','icon:database','command','Rancang database untuk aplikasi Replit ini: '],
  ['login','Auth Integration','User accounts','integrasi','icon:shield','command','Tambahkan login pengguna ke aplikasi ini: '],
  ['deploy','Cloud Deployment','Live application','keluaran','icon:globe','command','Checklist deploy aplikasi Replit ini sampai online: '],
  ['github','GitHub','Code backup','keluaran','file:assets/github.svg','url','https://github.com/'],
 ], edges: [['ide','ai'],['ai','db'],['ai','login'],['db','deploy'],['login','deploy'],['deploy','github']] },
 { name: 'Rapid MVP', desc: 'MVP → fitur inti → perbaiki error → bagikan tautan.', nodes: [
  ['mvp','MVP Scope','Core features only','pemicu','icon:bolt','command','Buat MVP aplikasi ini, fitur inti dulu: '],
  ['ai','Replit Agent','Rapid build','ai','agent','primary',null],
  ['error','Error Remediation','Until green','integrasi','icon:shield','command','Perbaiki error aplikasi Replit ini: '],
  ['bagikan','Share Deployment','Ready for testing','keluaran','icon:send','primary',null],
 ], edges: [['mvp','ai'],['ai','error'],['error','bagikan']] },
],
'crewai': [
 { name: 'Research & Content Crew', desc: 'Tujuan → peneliti + penulis + reviewer bekerja sama → hasil akhir.', nodes: [
  ['tujuan','Crew Objective','Requested outcome','pemicu','icon:bolt','command','Susun crew CrewAI untuk tujuan ini: '],
  ['peneliti','Research Agent','Fact gathering','data','icon:search','command','Tulis peran dan tugas peneliti crew untuk: '],
  ['penulis','Writer Agent','Draft synthesis','data','icon:editor','command','Tulis peran dan tugas penulis crew untuk: '],
  ['ai','CrewAI','Crew orchestrator','ai','agent','cli-run',null],
  ['reviewer','Review Agent','Quality review','integrasi','icon:shield','command','Tulis peran reviewer crew untuk memeriksa: '],
  ['hasil','Final Deliverable','Ready content','keluaran','icon:doc','command','Gabungkan hasil crew jadi dokumen akhir: '],
  ['jadwal','n8n Cron Schedule','Recurring crew','jadwal','icon:check','schedule','Buat otomasi n8n terjadwal menjalankan crew ini berkala: '],
 ], edges: [['tujuan','peneliti'],['tujuan','penulis'],['peneliti','ai'],['penulis','ai'],['ai','reviewer'],['reviewer','hasil'],['jadwal','ai']] },
 { name: 'Business Crew', desc: 'Masalah bisnis → analis + strategi + eksekutor → rencana aksi.', nodes: [
  ['masalah','Business Problem','Problem definition','pemicu','icon:chart','command','Susun crew bisnis CrewAI untuk masalah ini: '],
  ['analis','Analyst Agent','Data & market','data','icon:chart','command','Tugas analis crew untuk masalah ini: '],
  ['strategi','Strategy Agent','Strategic options','data','icon:doc','command','Tugas strategi crew untuk masalah ini: '],
  ['ai','CrewAI','Crew coordination','ai','agent','cli-run',null],
  ['aksi','Execution Plan','Concrete actions','keluaran','icon:check','command','Ubah hasil crew jadi rencana aksi mingguan: '],
 ], edges: [['masalah','analis'],['masalah','strategi'],['analis','ai'],['strategi','ai'],['ai','aksi']] },
],
'autogen': [
 { name: 'Multi-Agent Deliberation', desc: 'Masalah → agen-agen berdebat → kesimpulan → eksekusi terarah.', nodes: [
  ['masalah','Problem Statement','Problem definition','pemicu','icon:bolt','command','Team builder AutoGen untuk memecahkan masalah ini: '],
  ['agenA','Proposer Agent','Ideas & solutions','data','icon:send','command','Tulis peran agen pengusul AutoGen untuk: '],
  ['agenB','Critic Agent','Weakness testing','data','icon:shield','command','Tulis peran agen pengkritik AutoGen untuk: '],
  ['ai','AutoGen','Multi-agent conversation','ai','agent','command','Jalankan diskusi tim AutoGen untuk masalah ini, akhiri dengan kesimpulan: '],
  ['studio','AutoGen Studio','Visual team builder','integrasi','icon:editor','docs',null],
  ['kesimpulan','Consensus','Final decision','keluaran','icon:doc','command','Ringkas diskusi agen jadi keputusan dan langkah: '],
  ['pasang','Official Install','AutoGen package','integrasi','icon:terminal','cli-install',null],
 ], edges: [['masalah','agenA'],['masalah','agenB'],['agenA','ai'],['agenB','ai'],['ai','studio'],['ai','kesimpulan'],['pasang','ai']] },
 { name: 'Solution Debate', desc: 'Dua pendekatan → debat terstruktur → pilihan terbaik.', nodes: [
  ['pilihan','Option A vs B','Approach A vs B','pemicu','icon:doc','command','Debatkan dua pendekatan ini dengan tim AutoGen: '],
  ['ai','AutoGen','Debate moderator','ai','agent','command','Moderasi debat solusi ini sampai ada pemenang beralasan: '],
  ['keputusan','Decision','Choice + rationale','keluaran','icon:check','command','Tulis keputusan akhir debat ini beserta alasannya: '],
 ], edges: [['pilihan','ai'],['ai','keputusan']] },
],
'langgraph': [
 { name: 'Structured Agent Graph', desc: 'Input → node rencana → cabang kondisi → persetujuan manusia → hasil terlacak.', nodes: [
  ['input','Task Input','Initial data','pemicu','icon:bolt','command','Rancang graf LangGraph untuk tugas ini: '],
  ['rencana','Planning Node','Steps & state','data','icon:doc','command','Tulis node rencana dan state LangGraph untuk: '],
  ['ai','LangGraph','Graph orchestration','ai','agent','cli-run',null],
  ['cabang','Conditional Branch','Conditional paths','integrasi','icon:git','command','Tambahkan cabang kondisi ke graf ini: '],
  ['setuju','Human-in-the-Loop','Approval gate','integrasi','icon:shield','command','Tambahkan titik persetujuan manusia di graf ini: '],
  ['smith','LangSmith','Step tracing','integrasi','icon:search','url','https://smith.langchain.com/'],
  ['hasil','Final Deliverable','Structured output','keluaran','icon:check','command','Tulis format hasil akhir graf ini: '],
 ], edges: [['input','rencana'],['rencana','ai'],['ai','cabang'],['cabang','setuju'],['ai','smith'],['setuju','hasil']] },
 { name: 'Research Graph', desc: 'Pertanyaan → cari → nilai sumber → tulis jawaban bersumber.', nodes: [
  ['tanya','Research Query','Research topic','pemicu','icon:search','command','Rancang graf riset LangGraph untuk pertanyaan ini: '],
  ['cari','Search Node','Source gathering','data','icon:globe','command','Tulis node pencarian graf riset ini: '],
  ['ai','LangGraph','Research flow','ai','agent','cli-run',null],
  ['nilai','Source Scoring','Weak-source filtering','integrasi','icon:shield','command','Nilai kualitas sumber riset ini: '],
  ['jawab','Cited Answer','Reader-ready','keluaran','icon:doc','command','Tulis jawaban akhir bersumber dari riset ini: '],
 ], edges: [['tanya','cari'],['cari','ai'],['ai','nilai'],['nilai','jawab']] },
],
'browser-use': [
 { name: 'Autonomous Web Task', desc: 'Tugas → Chrome sungguhan → buka situs, isi form, ekstrak → verifikasi.', nodes: [
  ['tugas','Web Task','Site & objective','pemicu','icon:bolt','command','Kerjakan tugas web ini dengan Browser Use, berhenti sebelum pembayaran/kirim final: '],
  ['chrome','Real Chrome','Controlled browser','data','icon:browser','url','https://www.google.com/chrome/'],
  ['model','Model Backend','Vision + inference backend','data','openai','account',['ChatGPT','OpenAI']],
  ['ai','Browser Use','Browser runtime agent','ai','agent','cli-run',null],
  ['form','Form Automation','Click & type','integrasi','icon:editor','command','Isi form ini langkah demi langkah, tunjukkan sebelum kirim: '],
  ['ekstrak','Data Extraction','Page capture','integrasi','icon:doc','command','Ekstrak data dari halaman ini jadi tabel: '],
  ['verifikasi','Result Verification','Pre-completion check','keluaran','icon:shield','command','Test verification hasil tugas web ini benar: '],
  ['simpan','Sheets Export','Result recap','keluaran','icon:chart','command','Persist result ekstraksi ini ke spreadsheet: '],
 ], edges: [['tugas','ai'],['chrome','ai'],['model','ai'],['ai','form'],['ai','ekstrak'],['form','verifikasi'],['ekstrak','simpan'],['verifikasi','simpan']] },
 { name: 'Price Monitoring', desc: 'Jadwal → buka halaman harga → bandingkan → kabari perubahan.', nodes: [
  ['jadwal','Monitoring Cron','Recurring check','jadwal','icon:check','schedule','Buat otomasi n8n terjadwal memantau harga dengan Browser Use: '],
  ['halaman','Pricing Page','Monitored site','data','icon:globe','command','Pantau harga di halaman ini: '],
  ['ai','Browser Use','Page reader','ai','agent','cli-run',null],
  ['kabari','Change Alert','Email / WhatsApp','keluaran','file:assets/gmail.svg','account',['Gmail']],
 ], edges: [['jadwal','ai'],['halaman','ai'],['ai','kabari']] },
],
'openhands': [
 { name: 'Issue-to-Code Pipeline', desc: 'Issue GitHub → sandbox Docker → OpenHands menulis & menguji → PR.', nodes: [
  ['issue','GitHub Issue','Defined task','pemicu','file:assets/github.svg','url','https://github.com/'],
  ['sandbox','Docker Sandbox','Isolated workspace','data','file:assets/providers/docker.svg','url','https://www.docker.com/'],
  ['model','Model Backend','Inference backend','data','claude','account',['Claude']],
  ['ai','OpenHands','Open engineer','ai','agent','cli-run',null],
  ['kode','Code Implementation','Issue implementation','integrasi','icon:editor','command','Kerjakan issue ini sampai tes hijau: '],
  ['tes','Test Execution','Sandbox evidence','integrasi','icon:check','command','Jalankan tes repo ini dan laporkan: '],
  ['pr','Pull Request','Ready for review','keluaran','file:assets/github.svg','url','https://github.com/'],
 ], edges: [['issue','ai'],['sandbox','ai'],['model','ai'],['ai','kode'],['kode','tes'],['tes','pr']] },
 { name: 'Repo Remediation', desc: 'Repo bermasalah → diagnosis → perbaikan → tes ulang.', nodes: [
  ['repo','Failing Repository','Observed error','pemicu','icon:shield','command','Diagnosis repo ini, cari penyebab error: '],
  ['ai','OpenHands','Sandbox remediation','ai','agent','cli-run',null],
  ['tes','Regression Retest','Recovery verification','keluaran','icon:check','command','Tes ulang sesudah perbaikan ini: '],
 ], edges: [['repo','ai'],['ai','tes']] },
],
'aider': [
 { name: 'Pair Coding Terminal', desc: 'Permintaan edit → repo git + model → Aider mengedit → commit rapi.', nodes: [
  ['minta','Edit Request','Natural-language chat','pemicu','icon:send','command','Edit kode ini dengan Aider, jelaskan rencananya: '],
  ['repo','Git Repository','File context','data','icon:git','url','https://github.com/'],
  ['model','Model Selection','Claude / DeepSeek / GPT','data','file:assets/providers/deepseek.svg','account',['DeepSeek']],
  ['ai','Aider','Pair programmer','ai','agent','cli-run',null],
  ['edit','File Edit','Targeted changes','integrasi','icon:editor','command','Terapkan edit ini ke file terkait saja: '],
  ['commit','Git Commit','Clean history','keluaran','icon:git','command','Buat pesan commit untuk perubahan ini: '],
  ['tes','Quick Test','Regression check','keluaran','icon:check','command','Jalankan tes cepat sesudah edit ini: '],
 ], edges: [['minta','ai'],['repo','ai'],['model','ai'],['ai','edit'],['edit','commit'],['edit','tes']] },
 { name: 'Incremental Refactor', desc: 'Kode kusut → Aider merapikan → commit per langkah.', nodes: [
  ['kusut','Legacy Code','Refactor target','pemicu','icon:file','command','Refactor bagian kode ini jadi lebih sederhana: '],
  ['ai','Aider','Incremental refactor','ai','agent','cli-run',null],
  ['commit','Incremental Commits','Reversible steps','keluaran','icon:git','command','Pecah refactor ini jadi commit kecil: '],
 ], edges: [['kusut','ai'],['ai','commit']] },
],
'cline': [
 { name: 'Plan → Act Pipeline', desc: 'Tugas → Mode Plan menyusun → kamu setujui → Mode Act mengeksekusi di VS Code.', nodes: [
  ['tugas','Coding Task','End goal','pemicu','icon:bolt','command','Susun rencana Cline Mode Plan untuk tugas ini: '],
  ['plan','Plan Mode','Transparent plan','data','icon:doc','command','Tulis rencana langkah Cline untuk tugas ini: '],
  ['model','Model Backend','Claude / GPT / Gemini','data','claude','account',['Claude']],
  ['ai','Cline','VS Code agent','ai','agent','primary',null],
  ['act','Act Mode','Approval-gated execution','integrasi','icon:editor','command','Jalankan rencana ini dengan Mode Act, minta izin tiap langkah berisiko: '],
  ['vscode','VS Code','Workspace editor','integrasi','file:assets/vscode.svg','url','https://code.visualstudio.com/'],
  ['mcp','MCP Tools','MCP tool servers','integrasi','icon:mcp','docs',null],
  ['github','GitHub','Final output','keluaran','file:assets/github.svg','url','https://github.com/'],
 ], edges: [['tugas','plan'],['plan','ai'],['model','ai'],['ai','act'],['ai','vscode'],['ai','mcp'],['act','github']] },
 { name: 'Supervised Fix Pipeline', desc: 'Bug → Cline menunjukkan langkah → kamu setujui → perbaikan.', nodes: [
  ['bug','Bug Report','Error symptoms','pemicu','icon:shield','command','Perbaiki bug ini dengan Cline, tunjukkan langkah dulu: '],
  ['ai','Cline','Trace & propose','ai','agent','primary',null],
  ['setuju','Approval Gate','You decide','keluaran','icon:check','command','Ringkas usulan perbaikan ini untuk saya setujui: '],
 ], edges: [['bug','ai'],['ai','setuju']] },
],
'autogpt': [
 { name: 'Autonomous Agent Pipeline', desc: 'Tujuan → blok agent AutoGPT → jalan bertahap di Docker → hasil.', nodes: [
  ['tujuan','Objective','Final output','pemicu','icon:bolt','command','Rancang agent AutoGPT untuk tujuan ini: '],
  ['blok','Agent Blocks','Step chain','data','icon:doc','command','Susun blok-blok agent AutoGPT untuk tujuan ini: '],
  ['model','Model Backend','Agent inference backend','data','openai','account',['ChatGPT','OpenAI']],
  ['ai','AutoGPT','Agent platform','ai','agent','primary',null],
  ['docker','Docker Self-Host','Agent runtime','integrasi','file:assets/providers/docker.svg','cli-install',null],
  ['jalan','Staged Execution','Monitored execution','integrasi','icon:send','command','Jalankan agent ini bertahap, laporkan tiap tahap: '],
  ['hasil','Final Deliverable','Objective output','keluaran','icon:check','command','Ringkas hasil akhir agent ini: '],
  ['jadwal','n8n Cron Schedule','Recurring agent','jadwal','icon:check','schedule','Buat otomasi n8n terjadwal menjalankan agent AutoGPT berkala: '],
 ], edges: [['tujuan','blok'],['blok','ai'],['model','ai'],['ai','docker'],['ai','jalan'],['jalan','hasil'],['jadwal','ai']] },
 { name: 'Block Automation', desc: 'Proses berulang → blok otomasi → jalan sendiri → laporan.', nodes: [
  ['proses','Recurring Process','Automation target','pemicu','icon:gear','command','Ubah proses berulang ini jadi otomasi blok AutoGPT: '],
  ['ai','AutoGPT','Block composer','ai','agent','primary',null],
  ['laporan','Execution Report','Execution evidence','keluaran','icon:doc','command','Buat laporan eksekusi otomasi ini: '],
 ], edges: [['proses','ai'],['ai','laporan']] },
],
'open-interpreter': [
 { name: 'Chat-to-System Execution', desc: 'Chat → model terbuka → Open Interpreter di terminal → file & git seizinmu.', nodes: [
  ['chat','Chat Command','Natural language','pemicu','icon:send','command','Kerjakan perintah komputer ini, minta konfirmasi sebelum mengubah file: '],
  ['model','Open Model','Inference backend','data','openai','account',['ChatGPT','OpenAI']],
  ['ai','Open Interpreter','Terminal agent','ai','agent','cli-run',null],
  ['terminal','Terminal','Real commands','integrasi','icon:terminal','cli-run',null],
  ['file','File Operations','Documents & folders','integrasi','icon:file','command','File operations ini seizin saya, jelaskan dulu: '],
  ['git','Git','Repository & history','integrasi','icon:git','url','https://github.com/'],
  ['konfirmasi','Approval Gate','Your approval','keluaran','icon:shield','command','Ringkas aksi yang akan dijalankan untuk saya setujui: '],
 ], edges: [['chat','ai'],['model','ai'],['ai','terminal'],['ai','file'],['ai','git'],['terminal','konfirmasi']] },
 { name: 'File & Data Operations', desc: 'Folder berantakan → rencana rapi → eksekusi terkonfirmasi.', nodes: [
  ['folder','Unorganized Folder','Organization target','pemicu','icon:file','command','Buat rencana merapikan folder ini: '],
  ['ai','Open Interpreter','Local executor','ai','agent','cli-run',null],
  ['hasil','Organized Structure','Clear structure','keluaran','icon:check','command','Laporkan struktur folder sesudah dirapikan: '],
 ], edges: [['folder','ai'],['ai','hasil']] },
],
};
