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
      { label: 'Docs', logo: { kind: 'generic', icon: 'doc' }, via: 'n8n' },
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
      { icon: 'file', label: 'FILE' },
      { icon: 'git', label: 'GIT' },
      { icon: 'mcp', label: 'MCP' },
    ],
    integrations: [
      { label: 'VS Code', logo: { kind: 'file', src: 'assets/vscode.svg' }, url: 'https://code.visualstudio.com/' },
      { label: 'GitHub', logo: { kind: 'file', src: 'assets/github.svg', invert: true }, url: 'https://github.com/' },
      { label: 'Terminal', logo: { kind: 'generic', icon: 'terminal' }, url: 'https://claude.com/product/claude-code' },
      { label: 'Docs', logo: { kind: 'generic', icon: 'doc' }, url: 'https://claude.com/product/claude-code' },
    ],
    actions: [
      { icon: 'bolt', label: 'CODE' },
      { icon: 'check', label: 'TEST' },
      { icon: 'search', label: 'REVIEW' },
      { icon: 'send', label: 'DEPLOY' },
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
      { label: 'ChatGPT', names: ['ChatGPT'], logo: { kind: 'openai', white: true }, color: '#9ca3af', note: 'Langganan ChatGPT' },
    ],
    modules: [
      { icon: 'terminal', label: 'TERMINAL' },
      { icon: 'file', label: 'FILE' },
      { icon: 'shield', label: 'SANDBOX' },
      { icon: 'doc', label: 'AGENTS.MD' },
    ],
    integrations: [
      { label: 'GitHub', logo: { kind: 'file', src: 'assets/github.svg', invert: true }, url: 'https://github.com/' },
      { label: 'Terminal', logo: { kind: 'generic', icon: 'terminal' }, url: 'https://openai.com/codex/' },
      { label: 'API', logo: { kind: 'generic', icon: 'gear' }, url: 'https://platform.openai.com/docs' },
      { label: 'Docs', logo: { kind: 'generic', icon: 'doc' }, url: 'https://openai.com/codex/' },
    ],
    actions: [
      { icon: 'bolt', label: 'CODE' },
      { icon: 'check', label: 'TEST' },
      { icon: 'search', label: 'REVIEW' },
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
      { icon: 'send', label: 'DEPLOY' },
    ],
    execTarget: 'cli',
  },
  {
    id: 'antigravity',
    name: 'Antigravity',
    title: 'Antigravity — AI Agent',
    sub: 'IDE agen Google — editor + browser + terminal, model utama Gemini.',
    accent: '#a855f7',
    center: { type: 'robot', logo: 'assets/providers/antigravity.png', title: 'Antigravity', sub: 'AI AGENT' },
    primary: { label: 'Buka Antigravity', preset: 'Antigravity' },
    providers: [
      { label: 'Gemini', names: ['Gemini', 'Google AI Studio'], logo: { kind: 'gemini' }, color: '#3b82f6', note: 'Model utama' },
      { label: 'Claude', names: ['Claude', 'Anthropic'], logo: { kind: 'claude' }, color: '#fb923c', note: 'Add-on berbayar' },
      { label: 'OpenAI', names: ['OpenAI', 'ChatGPT'], logo: { kind: 'openai' }, color: '#2dd4bf', note: 'GPT-OSS (open-weight)' },
    ],
    modules: [
      { icon: 'editor', label: 'EDITOR' },
      { icon: 'browser', label: 'BROWSER' },
      { icon: 'terminal', label: 'TERMINAL' },
      { icon: 'mcp', label: 'MCP' },
    ],
    integrations: [
      { label: 'Figma', logo: { kind: 'file', src: 'assets/figma.svg' }, url: 'https://www.figma.com/' },
      { label: 'GitHub', logo: { kind: 'file', src: 'assets/github.svg', invert: true }, url: 'https://github.com/' },
      { label: 'AI Studio', logo: { kind: 'gemini' }, svcNames: ['Google AI Studio'], url: 'https://aistudio.google.com/' },
      { label: 'Docs', logo: { kind: 'generic', icon: 'doc' }, url: 'https://antigravity.google/' },
    ],
    actions: [
      { icon: 'editor', label: 'DESIGN' },
      { icon: 'bolt', label: 'CODE' },
      { icon: 'check', label: 'TEST' },
      { icon: 'send', label: 'DEPLOY' },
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
      { label: 'Manus', names: ['Cue by Manus'], logo: { kind: 'file', src: 'assets/providers/manus.svg' }, color: '#e5e7eb', note: 'Akun Manus' },
    ],
    modules: [
      { icon: 'brain', label: 'MEMORY' },
      { icon: 'tools', label: 'TOOLS' },
      { icon: 'check', label: 'TASKS' },
    ],
    integrations: [
      { label: 'Gmail', logo: { kind: 'file', src: 'assets/gmail.svg' }, svcNames: ['Gmail'] },
      { label: 'Outlook', logo: { kind: 'file', src: 'assets/outlook.svg' }, svcNames: ['Outlook'] },
      { label: 'Web', logo: { kind: 'generic', icon: 'browser' }, url: 'https://manus.im/' },
      { label: 'Docs', logo: { kind: 'generic', icon: 'doc' }, url: 'https://manus.im/' },
    ],
    actions: [
      { icon: 'search', label: 'RESEARCH' },
      { icon: 'editor', label: 'CREATE' },
      { icon: 'bolt', label: 'AUTOMATE' },
      { icon: 'send', label: 'DEPLOY' },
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
      { label: 'OpenAI', names: ['OpenAI', 'ChatGPT'], logo: { kind: 'openai' }, color: '#2dd4bf', preset: 'OpenAI', addable: true, note: 'Model GPT' },
      { label: 'Claude', names: ['Claude', 'Anthropic'], logo: { kind: 'claude' }, color: '#fb923c', preset: 'Anthropic', addable: true, note: 'Model Claude' },
      { label: 'Gemini', names: ['Gemini', 'Google AI Studio'], logo: { kind: 'gemini' }, color: '#3b82f6', preset: 'Google AI Studio', addable: true, note: 'Model Gemini' },
    ],
    modules: [
      { icon: 'terminal', label: 'TERMINAL' },
      { icon: 'file', label: 'FILE' },
      { icon: 'git', label: 'GIT' },
      { icon: 'mcp', label: 'MCP' },
    ],
    integrations: [
      { label: 'GitHub', logo: { kind: 'file', src: 'assets/github.svg', invert: true }, url: 'https://github.com/openclaw/openclaw' },
      { label: 'Terminal', logo: { kind: 'generic', icon: 'terminal' }, url: 'https://openclaw.ai/' },
      { label: 'Docs', logo: { kind: 'generic', icon: 'doc' }, url: 'https://openclaw.ai/' },
      { label: 'OpenRouter', logo: { kind: 'file', src: 'assets/providers/openrouter.svg' }, url: 'https://openrouter.ai/' },
    ],
    actions: [
      { icon: 'bolt', label: 'CODE' },
      { icon: 'send', label: 'CHAT' },
      { icon: 'gear', label: 'AUTOMATE' },
      { icon: 'check', label: 'DEPLOY' },
    ],
    execTarget: 'cli',
  },
  {
    id: 'hermes-agent',
    name: 'Hermes Agent',
    title: 'Hermes Agent — AI Agent',
    sub: 'Agen pribadi Nous Research — 40+ perkakas, memori persisten, model apa saja.',
    accent: '#a78bfa',
    center: { type: 'robot', logo: 'assets/providers/hermes-agent.png', title: 'Hermes Agent', sub: 'AI AGENT' },
    primary: { label: 'Buka Hermes Agent', url: 'https://hermesagents.net/' },
    providers: [
      { label: 'OpenAI', names: ['OpenAI', 'ChatGPT'], logo: { kind: 'openai' }, color: '#2dd4bf', preset: 'OpenAI', addable: true, note: 'Model GPT' },
      { label: 'Claude', names: ['Claude', 'Anthropic'], logo: { kind: 'claude' }, color: '#fb923c', preset: 'Anthropic', addable: true, note: 'Model Claude' },
      { label: 'OpenRouter', names: ['OpenRouter'], logo: { kind: 'file', src: 'assets/providers/openrouter.svg' }, color: '#f59e0b', preset: 'OpenRouter', addable: true, note: 'Model apa saja via OpenRouter' },
    ],
    modules: [
      { icon: 'terminal', label: 'TERMINAL' },
      { icon: 'file', label: 'FILE' },
      { icon: 'git', label: 'GIT' },
      { icon: 'tools', label: 'SKILLS' },
    ],
    integrations: [
      { label: 'GitHub', logo: { kind: 'file', src: 'assets/github.svg', invert: true }, url: 'https://github.com/NousResearch/hermes-agent' },
      { label: 'Terminal', logo: { kind: 'generic', icon: 'terminal' }, url: 'https://hermesagents.net/' },
      { label: 'Docs', logo: { kind: 'generic', icon: 'doc' }, url: 'https://hermesagents.net/' },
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
      { label: 'Devin', names: ['Devin'], logo: { kind: 'file', src: 'assets/providers/devin.svg', onWhite: true }, color: '#d1d5db', preset: 'Devin', addable: true, note: 'Akun Devin' },
    ],
    modules: [
      { icon: 'brain', label: 'MEMORY' },
      { icon: 'tools', label: 'TOOLS' },
      { icon: 'check', label: 'TASKS' },
      { icon: 'git', label: 'REPOS' },
    ],
    integrations: [
      { label: 'GitHub', logo: { kind: 'file', src: 'assets/github.svg', invert: true }, url: 'https://github.com/' },
      { label: 'Slack', logo: { kind: 'file', src: 'assets/slack.svg' }, url: 'https://slack.com/' },
      { label: 'Web', logo: { kind: 'generic', icon: 'browser' }, url: 'https://app.devin.ai/' },
      { label: 'Docs', logo: { kind: 'generic', icon: 'doc' }, url: 'https://devin.ai/' },
    ],
    actions: [
      { icon: 'bolt', label: 'CODE' },
      { icon: 'check', label: 'TEST' },
      { icon: 'search', label: 'REVIEW' },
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
      { label: 'Cursor IDE', names: ['Cursor IDE'], logo: { kind: 'file', src: 'assets/providers/cursor.svg', onWhite: true }, color: '#f97316', preset: 'Cursor IDE', addable: true, note: 'Akun Cursor' },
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
      { label: 'Docs', logo: { kind: 'generic', icon: 'doc' }, url: 'https://cursor.com/docs' },
    ],
    actions: [
      { icon: 'bolt', label: 'CODE' },
      { icon: 'editor', label: 'EDIT' },
      { icon: 'check', label: 'TEST' },
      { icon: 'send', label: 'DEPLOY' },
    ],
    execTarget: 'preset',
  },
  {
    id: 'windsurf',
    name: 'Windsurf',
    title: 'Windsurf — AI Agent',
    sub: 'IDE agen Codeium — coding agentic dengan alur kerja & pratinjau di editor.',
    accent: '#94a3b8',
    center: { type: 'robot', logo: 'assets/providers/windsurf.svg', onWhite: true, title: 'Windsurf', sub: 'AI AGENT' },
    primary: { label: 'Buka Windsurf', preset: 'Windsurf' },
    providers: [
      { label: 'Windsurf', names: ['Windsurf'], logo: { kind: 'file', src: 'assets/providers/windsurf.svg', onWhite: true }, color: '#94a3b8', preset: 'Windsurf', addable: true, note: 'Akun Windsurf' },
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
      { label: 'Docs', logo: { kind: 'generic', icon: 'doc' }, url: 'https://docs.windsurf.com/' },
    ],
    actions: [
      { icon: 'bolt', label: 'CODE' },
      { icon: 'editor', label: 'EDIT' },
      { icon: 'check', label: 'TEST' },
      { icon: 'send', label: 'DEPLOY' },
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
      { label: 'Replit Agent', names: ['Replit Agent'], logo: { kind: 'file', src: 'assets/providers/replit.svg' }, color: '#f26207', preset: 'Replit Agent', addable: true, note: 'Akun Replit' },
    ],
    modules: [
      { icon: 'brain', label: 'MEMORY' },
      { icon: 'tools', label: 'TOOLS' },
      { icon: 'file', label: 'PROJECTS' },
      { icon: 'send', label: 'DEPLOY' },
    ],
    integrations: [
      { label: 'GitHub', logo: { kind: 'file', src: 'assets/github.svg', invert: true }, url: 'https://github.com/' },
      { label: 'Web', logo: { kind: 'generic', icon: 'browser' }, url: 'https://replit.com/' },
      { label: 'Database', logo: { kind: 'generic', icon: 'database' }, url: 'https://replit.com/' },
      { label: 'Docs', logo: { kind: 'generic', icon: 'doc' }, url: 'https://docs.replit.com/' },
    ],
    actions: [
      { icon: 'bolt', label: 'BUILD' },
      { icon: 'check', label: 'TEST' },
      { icon: 'editor', label: 'FIX' },
      { icon: 'send', label: 'DEPLOY' },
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
      { label: 'OpenAI', names: ['OpenAI', 'ChatGPT'], logo: { kind: 'openai' }, color: '#2dd4bf', preset: 'OpenAI', addable: true, note: 'Model GPT' },
      { label: 'Claude', names: ['Claude', 'Anthropic'], logo: { kind: 'claude' }, color: '#fb923c', preset: 'Anthropic', addable: true, note: 'Model Claude' },
      { label: 'Gemini', names: ['Gemini', 'Google AI Studio'], logo: { kind: 'gemini' }, color: '#3b82f6', preset: 'Google AI Studio', addable: true, note: 'Model Gemini' },
    ],
    modules: [
      { icon: 'brain', label: 'MEMORY' },
      { icon: 'terminal', label: 'TERMINAL' },
      { icon: 'file', label: 'FILE' },
      { icon: 'git', label: 'GIT' },
    ],
    integrations: [
      { label: 'GitHub', logo: { kind: 'file', src: 'assets/github.svg', invert: true }, url: 'https://github.com/crewAIInc/crewAI' },
      { label: 'Terminal', logo: { kind: 'generic', icon: 'terminal' }, url: 'https://www.crewai.com/' },
      { label: 'PyPI', logo: { kind: 'file', src: 'assets/providers/pypi.svg', onWhite: true }, url: 'https://pypi.org/project/crewai/' },
      { label: 'Docs', logo: { kind: 'generic', icon: 'doc' }, url: 'https://docs.crewai.com/' },
    ],
    actions: [
      { icon: 'brain', label: 'PLAN' },
      { icon: 'bolt', label: 'CODE' },
      { icon: 'search', label: 'REVIEW' },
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
      { label: 'OpenAI', names: ['OpenAI', 'ChatGPT'], logo: { kind: 'openai' }, color: '#2dd4bf', preset: 'OpenAI', addable: true, note: 'Model GPT' },
      { label: 'Claude', names: ['Claude', 'Anthropic'], logo: { kind: 'claude' }, color: '#fb923c', preset: 'Anthropic', addable: true, note: 'Model Claude' },
      { label: 'Gemini', names: ['Gemini', 'Google AI Studio'], logo: { kind: 'gemini' }, color: '#3b82f6', preset: 'Google AI Studio', addable: true, note: 'Model Gemini' },
    ],
    modules: [
      { icon: 'brain', label: 'MEMORY' },
      { icon: 'terminal', label: 'TERMINAL' },
      { icon: 'file', label: 'FILE' },
      { icon: 'git', label: 'GIT' },
    ],
    integrations: [
      { label: 'GitHub', logo: { kind: 'file', src: 'assets/github.svg', invert: true }, url: 'https://github.com/microsoft/autogen' },
      { label: 'Terminal', logo: { kind: 'generic', icon: 'terminal' }, url: 'https://microsoft.github.io/autogen/' },
      { label: 'AutoGen Studio', logo: { kind: 'file', src: 'assets/providers/autogen.svg' }, url: 'https://github.com/microsoft/autogen' },
      { label: 'Docs', logo: { kind: 'generic', icon: 'doc' }, url: 'https://microsoft.github.io/autogen/' },
    ],
    actions: [
      { icon: 'brain', label: 'PLAN' },
      { icon: 'send', label: 'CHAT' },
      { icon: 'bolt', label: 'CODE' },
      { icon: 'search', label: 'REVIEW' },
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
      { label: 'OpenAI', names: ['OpenAI', 'ChatGPT'], logo: { kind: 'openai' }, color: '#2dd4bf', preset: 'OpenAI', addable: true, note: 'Model GPT' },
      { label: 'Claude', names: ['Claude', 'Anthropic'], logo: { kind: 'claude' }, color: '#fb923c', preset: 'Anthropic', addable: true, note: 'Model Claude' },
      { label: 'Gemini', names: ['Gemini', 'Google AI Studio'], logo: { kind: 'gemini' }, color: '#3b82f6', preset: 'Google AI Studio', addable: true, note: 'Model Gemini' },
    ],
    modules: [
      { icon: 'brain', label: 'MEMORY' },
      { icon: 'terminal', label: 'TERMINAL' },
      { icon: 'file', label: 'FILE' },
      { icon: 'git', label: 'GIT' },
    ],
    integrations: [
      { label: 'GitHub', logo: { kind: 'file', src: 'assets/github.svg', invert: true }, url: 'https://github.com/langchain-ai/langgraph' },
      { label: 'LangSmith', logo: { kind: 'file', src: 'assets/providers/langchain.svg', onWhite: true }, url: 'https://www.langchain.com/langsmith' },
      { label: 'Terminal', logo: { kind: 'generic', icon: 'terminal' }, url: 'https://www.langchain.com/langgraph' },
      { label: 'Docs', logo: { kind: 'generic', icon: 'doc' }, url: 'https://langchain-ai.github.io/langgraph/' },
    ],
    actions: [
      { icon: 'brain', label: 'PLAN' },
      { icon: 'bolt', label: 'BUILD' },
      { icon: 'check', label: 'TEST' },
      { icon: 'send', label: 'DEPLOY' },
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
      { label: 'OpenAI', names: ['OpenAI', 'ChatGPT'], logo: { kind: 'openai' }, color: '#2dd4bf', preset: 'OpenAI', addable: true, note: 'Model GPT' },
      { label: 'Claude', names: ['Claude', 'Anthropic'], logo: { kind: 'claude' }, color: '#fb923c', preset: 'Anthropic', addable: true, note: 'Model Claude' },
      { label: 'Gemini', names: ['Gemini', 'Google AI Studio'], logo: { kind: 'gemini' }, color: '#3b82f6', preset: 'Google AI Studio', addable: true, note: 'Model Gemini' },
    ],
    modules: [
      { icon: 'terminal', label: 'TERMINAL' },
      { icon: 'file', label: 'FILE' },
      { icon: 'git', label: 'GIT' },
      { icon: 'browser', label: 'WEB' },
    ],
    integrations: [
      { label: 'Chrome', logo: { kind: 'chrome' }, svcNames: ['Chrome'] },
      { label: 'GitHub', logo: { kind: 'file', src: 'assets/github.svg', invert: true }, url: 'https://github.com/browser-use/browser-use' },
      { label: 'Terminal', logo: { kind: 'generic', icon: 'terminal' }, url: 'https://browser-use.com/' },
      { label: 'Docs', logo: { kind: 'generic', icon: 'doc' }, url: 'https://docs.browser-use.com/' },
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
      { label: 'OpenAI', names: ['OpenAI', 'ChatGPT'], logo: { kind: 'openai' }, color: '#2dd4bf', preset: 'OpenAI', addable: true, note: 'Model GPT' },
      { label: 'Claude', names: ['Claude', 'Anthropic'], logo: { kind: 'claude' }, color: '#fb923c', preset: 'Anthropic', addable: true, note: 'Model Claude' },
      { label: 'Gemini', names: ['Gemini', 'Google AI Studio'], logo: { kind: 'gemini' }, color: '#3b82f6', preset: 'Google AI Studio', addable: true, note: 'Model Gemini' },
    ],
    modules: [
      { icon: 'terminal', label: 'TERMINAL' },
      { icon: 'file', label: 'FILE' },
      { icon: 'git', label: 'GIT' },
      { icon: 'gear', label: 'SETTINGS' },
    ],
    integrations: [
      { label: 'GitHub', logo: { kind: 'file', src: 'assets/github.svg', invert: true }, url: 'https://github.com/All-Hands-AI/OpenHands' },
      { label: 'Terminal', logo: { kind: 'generic', icon: 'terminal' }, url: 'https://all-hands.dev/' },
      { label: 'Docker', logo: { kind: 'file', src: 'assets/providers/docker.svg', onWhite: true }, url: 'https://www.docker.com/' },
      { label: 'Docs', logo: { kind: 'generic', icon: 'doc' }, url: 'https://docs.all-hands.dev/' },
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
      { label: 'OpenAI', names: ['OpenAI', 'ChatGPT'], logo: { kind: 'openai' }, color: '#2dd4bf', preset: 'OpenAI', addable: true, note: 'Model GPT' },
      { label: 'Claude', names: ['Claude', 'Anthropic'], logo: { kind: 'claude' }, color: '#fb923c', preset: 'Anthropic', addable: true, note: 'Model Claude' },
      { label: 'DeepSeek', names: ['DeepSeek'], logo: { kind: 'file', src: 'assets/providers/deepseek.svg' }, color: '#5786fe', preset: 'DeepSeek', addable: true, note: 'Model DeepSeek — murah' },
      { label: 'Gemini', names: ['Gemini', 'Google AI Studio'], logo: { kind: 'gemini' }, color: '#3b82f6', preset: 'Google AI Studio', addable: true, note: 'Model Gemini' },
    ],
    modules: [
      { icon: 'terminal', label: 'TERMINAL' },
      { icon: 'file', label: 'FILE' },
      { icon: 'git', label: 'GIT' },
      { icon: 'brain', label: 'MODELS' },
    ],
    integrations: [
      { label: 'GitHub', logo: { kind: 'file', src: 'assets/github.svg', invert: true }, url: 'https://github.com/Aider-AI/aider' },
      { label: 'Terminal', logo: { kind: 'generic', icon: 'terminal' }, url: 'https://aider.chat/' },
      { label: 'OpenRouter', logo: { kind: 'file', src: 'assets/providers/openrouter.svg' }, url: 'https://openrouter.ai/' },
      { label: 'Docs', logo: { kind: 'generic', icon: 'doc' }, url: 'https://aider.chat/docs/' },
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
      { icon: 'check', label: 'TASKS' },
    ],
    integrations: [
      { label: 'VS Code', logo: { kind: 'file', src: 'assets/vscode.svg' }, url: 'https://code.visualstudio.com/' },
      { label: 'GitHub', logo: { kind: 'file', src: 'assets/github.svg', invert: true }, url: 'https://github.com/' },
      { label: 'Terminal', logo: { kind: 'generic', icon: 'terminal' }, url: 'https://cline.bot/' },
      { label: 'Docs', logo: { kind: 'generic', icon: 'doc' }, url: 'https://docs.cline.bot/' },
    ],
    actions: [
      { icon: 'bolt', label: 'CODE' },
      { icon: 'editor', label: 'EDIT' },
      { icon: 'check', label: 'TEST' },
      { icon: 'send', label: 'DEPLOY' },
    ],
    execTarget: 'preset',
  },
  {
    id: 'autogpt',
    name: 'AutoGPT',
    title: 'AutoGPT — AI Agent',
    sub: 'Eksekusi tugas otonom — AutoGPT merencanakan & menjalankan tugas lewat Platform (Docker).',
    accent: '#3b82f6',
    center: { type: 'robot', logo: 'assets/providers/autogpt.svg', onWhite: true, title: 'AutoGPT', sub: 'AI AGENT' },
    primary: { label: 'Buka AutoGPT', url: 'https://platform.agpt.co/' },
    providers: [
      { label: 'OpenAI', names: ['OpenAI'], logo: { kind: 'openai' }, color: '#2dd4bf', preset: 'OpenAI', addable: true, note: 'Model GPT — utama' },
      { label: 'Gemini', names: ['Gemini', 'Google AI Studio'], logo: { kind: 'gemini' }, color: '#3b82f6', preset: 'Google AI Studio', addable: true, note: 'Model Gemini' },
    ],
    modules: [
      { icon: 'brain', label: 'MEMORY' },
      { icon: 'terminal', label: 'TERMINAL' },
      { icon: 'file', label: 'FILE' },
      { icon: 'git', label: 'GIT' },
    ],
    integrations: [
      { label: 'GitHub', logo: { kind: 'file', src: 'assets/github.svg', invert: true }, url: 'https://github.com/Significant-Gravitas/AutoGPT' },
      { label: 'Terminal', logo: { kind: 'generic', icon: 'terminal' }, url: 'https://agpt.co/' },
      { label: 'Docker', logo: { kind: 'file', src: 'assets/providers/docker.svg', onWhite: true }, url: 'https://www.docker.com/' },
      { label: 'Docs', logo: { kind: 'generic', icon: 'doc' }, url: 'https://agpt.co/docs/' },
    ],
    actions: [
      { icon: 'brain', label: 'PLAN' },
      { icon: 'bolt', label: 'RUN' },
      { icon: 'search', label: 'REVIEW' },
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
      { label: 'OpenAI', names: ['OpenAI', 'ChatGPT'], logo: { kind: 'openai' }, color: '#2dd4bf', preset: 'OpenAI', addable: true, note: 'Model GPT' },
      { label: 'Claude', names: ['Claude', 'Anthropic'], logo: { kind: 'claude' }, color: '#fb923c', preset: 'Anthropic', addable: true, note: 'Model Claude' },
      { label: 'Gemini', names: ['Gemini', 'Google AI Studio'], logo: { kind: 'gemini' }, color: '#3b82f6', preset: 'Google AI Studio', addable: true, note: 'Model Gemini' },
    ],
    modules: [
      { icon: 'terminal', label: 'TERMINAL' },
      { icon: 'file', label: 'FILE' },
      { icon: 'git', label: 'GIT' },
      { icon: 'brain', label: 'MODELS' },
    ],
    integrations: [
      { label: 'GitHub', logo: { kind: 'file', src: 'assets/github.svg', invert: true }, url: 'https://github.com/OpenInterpreter/open-interpreter' },
      { label: 'Terminal', logo: { kind: 'generic', icon: 'terminal' }, url: 'https://docs.openinterpreter.com/' },
      { label: 'OpenRouter', logo: { kind: 'file', src: 'assets/providers/openrouter.svg' }, url: 'https://openrouter.ai/' },
      { label: 'Docs', logo: { kind: 'generic', icon: 'doc' }, url: 'https://docs.openinterpreter.com/' },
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
  'claude-code': ['Aku Claude Code: baca codebase-mu, lalu kutulis dan kuuji kodenya di terminal.','Model Claude Sonnet dan Opus yang jadi otakku — file, git, dan MCP jadi tanganku.','Minta aku review diff, perbaiki bug, atau jelaskan repo yang asing buatmu.','CLAUDE.md di proyekmu kubaca sebagai ingatan — makin rapi, makin paham aku.'],
  'codex': ['Aku Codex dari OpenAI: tugas coding kukerjakan di sandbox, kamu yang me-review hasilnya.','AGENTS.md kubaca dulu sebelum menyentuh repo-mu.','Model GPT/Codex jadi otakku, terminal dan file jadi tanganku.','Kasih tugas yang jelas, kukembalikan perubahan yang siap di-merge.'],
  'gemini-cli': ['Grounding web membuat jawabanku nyambung ke informasi terbaru.','Aku Gemini CLI: agen coding Google di terminalmu, model Gemini yang berpikir.','MCP bisa menambah perkakas baru ke tanganku.','Akun Gemini-mu yang terhubung di AkunHub jadi bahan bakarku.'],
  'antigravity': ['Aku Antigravity: IDE agen Google — editor, browser, dan terminal dalam satu ruang.','Gemini model utamaku, Claude dan GPT-OSS bisa ikut membantu.','Rencanakan tugas, lalu lihat aku mengerjakan di editor dan browser.','Figma dan GitHub bisa kusambungkan ke alur kerjamu.'],
  'manus': ['Aku Manus: riset, dokumen, dan otomasi tugas dari satu perintah.','Kasih tujuan akhirnya, langkah-langkahnya biar aku yang menyusun.','Gmail dan Outlook bisa jadi jalur kerjaku.','Hasil kerja kusajikan rapi, tinggal kamu periksa.'],
  'openclaw': ['Aku OpenClaw: agen pribadi yang berjalan di PC-mu sendiri.','Model apa saja bisa jadi otakku — OpenAI, Claude, atau Gemini.','Terminal, file, dan git kukerjakan dari chat.','Konfigurasi MCP ada di file OpenClaw-mu, bukan di AkunHub.'],
  'hermes-agent': ['Aku Hermes Agent dari Nous Research: memori persisten dan 40+ perkakas.','Skill baru bisa kupelajari dari tugas yang kamu berikan.','Model apa saja lewat OpenRouter atau API key langsung.','Makin sering kita kerja bareng, makin kuingat caramu.'],
  'devin': ['Aku Devin: software engineer otomatis di cloud.','Kasih tiket coding, kukerjakan dan kubuka pull request untuk kamu review.','GitHub dan Slack jadi jalur komunikasiku dengan timmu.','Tugas jelas, hasil terukur — itu gayaku.'],
  'cursor-agent': ['Aku Cursor Agent: ubah kode dari perintah bahasa alami di editor Cursor.','Model GPT dan Claude bisa kupakai lewat API key-mu.','Edit banyak file sekaligus, tetap kamu yang menyetujui.','GitHub dan VS Code nyambung ke alur kerjaku.'],
  'windsurf': ['Aku Windsurf: IDE agen Codeium dengan alur coding agentic.','Cascade membantuku memahami konteks proyekmu.','Pratinjau hasil langsung di editor, tanpa bolak-balik.','Model GPT dan Claude bisa jadi otak tambahanku.'],
  'replit-agent': ['Aku Replit Agent: bangun aplikasi dari perintah, langsung deploy di cloud.','Ceritakan aplikasimu, kutulis kodenya di Replit.','Database dan hosting sudah satu paket di tempatku.','Dari ide ke aplikasi online, satu ruangan saja.'],
  'crewai': ['Kami CrewAI: tim multi-agen dengan peran berbeda, kerja sama menyelesaikan tugas.','Peneliti, penulis, reviewer — tiap agen pegang perannya.','Model OpenAI, Claude, atau Gemini bisa jadi otak tiap anggota tim.','Tugas besar dipecah, hasil digabung jadi satu.'],
  'autogen': ['Kami AutoGen dari Microsoft: agen percakapan yang saling bekerja sama.','Agen-agenku berdiskusi dulu sebelum bertindak.','AutoGen Studio membuat tim agen gampang disusun.','Model apa saja bisa menggerakkan tiap agenku.'],
  'langgraph': ['Aku LangGraph: orkestrasi agen sebagai graf — cabang, loop, dan state.','Alur agen yang rumit kubuat terstruktur dan bisa dilacak.','LangSmith membantumu melihat tiap langkah agenku.','Model OpenAI, Claude, atau Gemini tinggal colok.'],
  'browser-use': ['Aku Browser Use: agen yang mengendalikan browser sungguhan.','Buka situs, isi form, ambil data — itu pekerjaanku.','Chrome jadi tanganku, model AI jadi mataku.','Tugas web berulang serahkan saja padaku.'],
  'openhands': ['Aku OpenHands: pengembangan perangkat lunak otonom, terbuka untuk semua.','Kutulis, kuuji, dan kuperbaiki kode di lingkungan Docker.','GitHub jadi tempatku menyerahkan hasil.','Model apa saja bisa jadi otakku.'],
  'aider': ['Aku Aider: coding lewat terminal, langsung di repositori kamu.','Perintah chat darimu, edit kode dan commit dariku.','DeepSeek yang murah atau Claude yang teliti — pilih modelmu.','Git selalu rapi karena tiap perubahan ku-commit.'],
  'cline': ['Aku Cline: agen coding di dalam VS Code-mu.','Kubaca file, kujalankan perintah, dan kupakai MCP — semua seizinmu.','Model Claude, GPT, atau Gemini bisa jadi otakku.','Tiap langkah kutunjukkan dulu sebelum jalan.'],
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
  "route": "Otomasi workflow",
  "cli": null,
  "execLabel": "EXECUTE — buat otomasi",
  "execAct": "command",
  "execArg": "Buat otomasi n8n: ",
  "own": [
   "n8n"
  ],
  "cap": "Workflow + AI agent: pemicu, node AI, webhook, jadwal, integrasi layanan.",
  "modules": [
   {
    "icon": "brain",
    "label": "MEMORY",
    "sub": "Konteks workflow"
   },
   {
    "icon": "tools",
    "label": "TOOLS",
    "sub": "Node & integrasi"
   },
   {
    "icon": "vector",
    "label": "VECTOR STORE",
    "sub": "Data vektor"
   }
  ],
  "left": [
   {
    "label": "OpenAI",
    "sub": "Model workflow",
    "act": "account",
    "arg": [
     "OpenAI",
     "ChatGPT"
    ],
    "logo": "openai"
   },
   {
    "label": "Claude",
    "sub": "Model workflow",
    "act": "account",
    "arg": [
     "Claude",
     "Anthropic"
    ],
    "logo": "claude"
   },
   {
    "label": "Gemini",
    "sub": "Model workflow",
    "act": "account",
    "arg": [
     "Gemini",
     "Google AI Studio"
    ],
    "logo": "gemini"
   },
   {
    "label": "DeepSeek",
    "sub": "Model workflow",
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
    "sub": "Via n8n",
    "act": "primary",
    "arg": null,
    "logo": "file:assets/slack.svg"
   },
   {
    "label": "CRM",
    "sub": "Via n8n",
    "act": "primary",
    "arg": null,
    "logo": "file:assets/salesforce.svg"
   },
   {
    "label": "Database",
    "sub": "Via n8n",
    "act": "primary",
    "arg": null,
    "logo": "icon:database"
   },
   {
    "label": "Email",
    "sub": "Akun Gmail",
    "act": "account",
    "arg": [
     "Gmail"
    ],
    "logo": "file:assets/gmail.svg"
   },
   {
    "label": "Webhook",
    "sub": "Pemicu HTTP",
    "act": "command",
    "arg": "Buat otomasi n8n dengan webhook: ",
    "logo": "icon:gear"
   },
   {
    "label": "Jadwal",
    "sub": "Otomasi terjadwal",
    "act": "automation",
    "arg": null,
    "logo": "icon:check"
   }
  ],
  "chips": [
   {
    "label": "Ringkas email harian",
    "prompt": "Buat otomasi n8n: cek email baru tiap pagi, ringkas, kirim laporannya"
   },
   {
    "label": "Auto-post terjadwal",
    "prompt": "Buat otomasi n8n: jadwal posting media sosial dengan draf AI dan persetujuan saya"
   },
   {
    "label": "Webhook ke Sheets",
    "prompt": "Buat otomasi n8n: webhook masuk, olah dengan AI, simpan ke spreadsheet"
   },
   {
    "label": "Pantau harga",
    "prompt": "Buat otomasi n8n: pantau perubahan harga/halaman dan beri tahu saya"
   }
  ]
 },
 "claude-code": {
  "route": "CLI coding terminal",
  "cli": "Claude Code",
  "execLabel": "EXECUTE — jalankan Claude Code",
  "execAct": "cli-run",
  "own": [
   "Claude"
  ],
  "cap": "Coding agentik di terminal: baca repo, edit file, git, MCP, CLAUDE.md.",
  "modules": [
   {
    "icon": "terminal",
    "label": "TERMINAL",
    "sub": "CLI di folder proyek"
   },
   {
    "icon": "file",
    "label": "CLAUDE.MD",
    "sub": "Ingatan proyek"
   },
   {
    "icon": "mcp",
    "label": "MCP",
    "sub": "Perkakas tambahan"
   }
  ],
  "left": [
   {
    "label": "Claude",
    "sub": "Akun/model Claude",
    "act": "account",
    "arg": [
     "Claude",
     "Anthropic"
    ],
    "logo": "claude"
   },
   {
    "label": "Jalankan CLI",
    "sub": "Di folder proyek",
    "act": "cli-run",
    "arg": null,
    "logo": "icon:terminal"
   },
   {
    "label": "Pasang CLI",
    "sub": "Perintah resmi",
    "act": "cli-install",
    "arg": null,
    "logo": "icon:tools"
   },
   {
    "label": "Group Room",
    "sub": "Peserta Claude Code",
    "act": "group",
    "arg": "Kerjakan tugas coding ini dengan Claude Code: ",
    "logo": "icon:send"
   }
  ],
  "right": [
   {
    "label": "VS Code",
    "sub": "Editor",
    "act": "url",
    "arg": "https://code.visualstudio.com/",
    "logo": "file:assets/vscode.svg"
   },
   {
    "label": "GitHub",
    "sub": "Repo & PR",
    "act": "url",
    "arg": "https://github.com/",
    "logo": "file:assets/github.svg"
   },
   {
    "label": "Review diff",
    "sub": "Prompt khas",
    "act": "command",
    "arg": "Review perubahan kode terakhir, cari bug dan risiko, beri perbaikan: ",
    "logo": "icon:search"
   },
   {
    "label": "Perbaiki bug",
    "sub": "Prompt khas",
    "act": "command",
    "arg": "Cari penyebab bug ini, perbaiki, lalu jalankan tesnya: ",
    "logo": "icon:editor"
   },
   {
    "label": "MCP",
    "sub": "Konfigurasi",
    "act": "module",
    "arg": "MCP",
    "logo": "icon:mcp"
   },
   {
    "label": "Docs",
    "sub": "Dokumentasi resmi",
    "act": "docs",
    "arg": null,
    "logo": "icon:doc"
   }
  ],
  "chips": [
   {
    "label": "Jelaskan repo",
    "prompt": "Jelaskan arsitektur repo ini dan file terpentingnya"
   },
   {
    "label": "Tambah fitur",
    "prompt": "Tambahkan fitur ini lengkap dengan tesnya: "
   },
   {
    "label": "Review PR",
    "prompt": "Review diff terakhir seperti reviewer senior"
   },
   {
    "label": "Refactor aman",
    "prompt": "Refactor bagian ini tanpa mengubah perilaku, buktikan dengan tes: "
   }
  ]
 },
 "codex": {
  "route": "CLI coding OpenAI",
  "cli": "OpenAI Codex",
  "execLabel": "EXECUTE — jalankan Codex",
  "execAct": "cli-run",
  "own": [
   "ChatGPT",
   "OpenAI"
  ],
  "cap": "Coding agentik OpenAI: sandbox, AGENTS.md, tugas repo siap merge.",
  "modules": [
   {
    "icon": "terminal",
    "label": "TERMINAL",
    "sub": "CLI di folder proyek"
   },
   {
    "icon": "shield",
    "label": "SANDBOX",
    "sub": "Eksekusi aman"
   },
   {
    "icon": "doc",
    "label": "AGENTS.MD",
    "sub": "Aturan repo"
   }
  ],
  "left": [
   {
    "label": "ChatGPT",
    "sub": "Langganan",
    "act": "account",
    "arg": [
     "ChatGPT"
    ],
    "logo": "openai"
   },
   {
    "label": "OpenAI API",
    "sub": "API key/model",
    "act": "account",
    "arg": [
     "OpenAI"
    ],
    "logo": "openai"
   },
   {
    "label": "Jalankan CLI",
    "sub": "Di folder proyek",
    "act": "cli-run",
    "arg": null,
    "logo": "icon:terminal"
   },
   {
    "label": "Pasang CLI",
    "sub": "Perintah resmi",
    "act": "cli-install",
    "arg": null,
    "logo": "icon:tools"
   }
  ],
  "right": [
   {
    "label": "GitHub",
    "sub": "Repo & PR",
    "act": "url",
    "arg": "https://github.com/",
    "logo": "file:assets/github.svg"
   },
   {
    "label": "Tugas repo",
    "sub": "Prompt khas",
    "act": "command",
    "arg": "Kerjakan tugas repo ini sampai siap merge, jalankan tes: ",
    "logo": "icon:bolt"
   },
   {
    "label": "Review kode",
    "sub": "Prompt khas",
    "act": "command",
    "arg": "Review kode ini, temukan bug/risiko dan perbaiki: ",
    "logo": "icon:search"
   },
   {
    "label": "Group Room",
    "sub": "Peserta Codex",
    "act": "group",
    "arg": "Kerjakan dengan Codex: ",
    "logo": "icon:send"
   },
   {
    "label": "API",
    "sub": "Platform OpenAI",
    "act": "url",
    "arg": "https://platform.openai.com/docs",
    "logo": "icon:gear"
   },
   {
    "label": "Docs",
    "sub": "Dokumentasi resmi",
    "act": "docs",
    "arg": null,
    "logo": "icon:doc"
   }
  ],
  "chips": [
   {
    "label": "Implementasi fitur",
    "prompt": "Implementasikan fitur ini + tes: "
   },
   {
    "label": "Cari bug",
    "prompt": "Telusuri bug ini dari gejala sampai akar masalah: "
   },
   {
    "label": "Tulis tes",
    "prompt": "Tulis tes untuk modul ini, fokus kasus tepi: "
   },
   {
    "label": "Migrasi kode",
    "prompt": "Migrasikan kode ini dengan aman, langkah kecil terverifikasi: "
   }
  ]
 },
 "gemini-cli": {
  "route": "CLI Google + grounding",
  "cli": "Gemini CLI",
  "execLabel": "EXECUTE ACTIONS",
  "execAct": "cli-run",
  "own": [
   "Gemini"
  ],
  "cap": "CLI Google: grounding web, konteks besar, MCP, akun Gemini/Google.",
  "modules": [
   {
    "icon": "brain",
    "label": "MEMORY",
    "sub": "Konteks & riwayat"
   },
   {
    "icon": "tools",
    "label": "TOOLS",
    "sub": "Alat tugas"
   },
   {
    "icon": "vector",
    "label": "VECTOR STORE",
    "sub": "Pengetahuan kontekstual"
   }
  ],
  "left": [
   {
    "label": "OpenAI",
    "sub": "Akun nyata",
    "act": "account",
    "arg": [
     "OpenAI",
     "ChatGPT"
    ],
    "logo": "openai"
   },
   {
    "label": "Claude",
    "sub": "Akun nyata",
    "act": "account",
    "arg": [
     "Claude",
     "Anthropic"
    ],
    "logo": "claude"
   },
   {
    "label": "Gemini",
    "sub": "Akun utama",
    "act": "account",
    "arg": [
     "Gemini",
     "Google AI Studio"
    ],
    "logo": "gemini"
   },
   {
    "label": "DeepSeek",
    "sub": "Akun nyata",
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
    "sub": "Buka layanan",
    "act": "url",
    "arg": "https://slack.com/",
    "logo": "file:assets/slack.svg"
   },
   {
    "label": "CRM",
    "sub": "Buka layanan",
    "act": "url",
    "arg": "https://www.salesforce.com/",
    "logo": "file:assets/salesforce.svg"
   },
   {
    "label": "Database",
    "sub": "Lihat detail",
    "act": "module",
    "arg": "VECTOR STORE",
    "logo": "icon:database"
   },
   {
    "label": "Email",
    "sub": "Akun Gmail",
    "act": "account",
    "arg": [
     "Gmail"
    ],
    "logo": "file:assets/gmail.svg"
   },
   {
    "label": "API",
    "sub": "Docs API",
    "act": "url",
    "arg": "https://geminicli.com/docs/",
    "logo": "icon:gear"
   },
   {
    "label": "Docs",
    "sub": "Dokumentasi",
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
  "route": "IDE agent Google",
  "cli": null,
  "execLabel": "EXECUTE — buka Antigravity",
  "execAct": "primary",
  "own": [
   "Gemini"
  ],
  "cap": "IDE agent: editor + browser + terminal, model Gemini utama, artefak tugas.",
  "modules": [
   {
    "icon": "editor",
    "label": "EDITOR",
    "sub": "Kode di IDE"
   },
   {
    "icon": "browser",
    "label": "BROWSER",
    "sub": "Uji di browser"
   },
   {
    "icon": "terminal",
    "label": "TERMINAL",
    "sub": "Perintah proyek"
   }
  ],
  "left": [
   {
    "label": "Gemini",
    "sub": "Model utama",
    "act": "account",
    "arg": [
     "Gemini",
     "Google AI Studio"
    ],
    "logo": "gemini"
   },
   {
    "label": "Claude",
    "sub": "Model tambahan",
    "act": "account",
    "arg": [
     "Claude",
     "Anthropic"
    ],
    "logo": "claude"
   },
   {
    "label": "AI Studio",
    "sub": "Kunci/model",
    "act": "account",
    "arg": [
     "Google AI Studio"
    ],
    "logo": "gemini"
   },
   {
    "label": "Group Room",
    "sub": "Peserta Antigravity",
    "act": "group",
    "arg": "Rancang dan kerjakan di Antigravity: ",
    "logo": "icon:send"
   }
  ],
  "right": [
   {
    "label": "Figma",
    "sub": "Desain",
    "act": "url",
    "arg": "https://www.figma.com/",
    "logo": "file:assets/figma.svg"
   },
   {
    "label": "GitHub",
    "sub": "Repo",
    "act": "url",
    "arg": "https://github.com/",
    "logo": "file:assets/github.svg"
   },
   {
    "label": "Bangun app",
    "sub": "Prompt khas",
    "act": "command",
    "arg": "Rancang aplikasi ini: arsitektur, layar, lalu langkah bangun di Antigravity: ",
    "logo": "icon:editor"
   },
   {
    "label": "Uji browser",
    "sub": "Prompt khas",
    "act": "command",
    "arg": "Buat rencana uji browser untuk aplikasi ini: ",
    "logo": "icon:browser"
   },
   {
    "label": "MCP",
    "sub": "Di dalam IDE",
    "act": "module",
    "arg": "MCP",
    "logo": "icon:mcp"
   },
   {
    "label": "Docs",
    "sub": "Dokumentasi resmi",
    "act": "docs",
    "arg": null,
    "logo": "icon:doc"
   }
  ],
  "chips": [
   {
    "label": "App dari nol",
    "prompt": "Rancang aplikasi dari nol: "
   },
   {
    "label": "Perbaiki UI",
    "prompt": "Perbaiki UI ini, jelaskan perubahan per layar: "
   },
   {
    "label": "Debug browser",
    "prompt": "Debug masalah browser ini langkah demi langkah: "
   },
   {
    "label": "Rencana artefak",
    "prompt": "Buat rencana tugas + artefak buktinya: "
   }
  ]
 },
 "manus": {
  "route": "Agent kerja web",
  "cli": null,
  "execLabel": "EXECUTE — buka Manus",
  "execAct": "primary",
  "own": [
   "Cue by Manus"
  ],
  "cap": "Agent kerja umum: riset, dokumen, presentasi, otomasi tugas web.",
  "modules": [
   {
    "icon": "search",
    "label": "RISET",
    "sub": "Web & sumber"
   },
   {
    "icon": "doc",
    "label": "DOKUMEN",
    "sub": "Hasil rapi"
   },
   {
    "icon": "check",
    "label": "TUGAS",
    "sub": "Satu perintah"
   }
  ],
  "left": [
   {
    "label": "Manus",
    "sub": "Akun Manus",
    "act": "account",
    "arg": [
     "Cue by Manus"
    ],
    "logo": "file:assets/providers/manus.svg"
   },
   {
    "label": "Gmail",
    "sub": "Konteks email",
    "act": "account",
    "arg": [
     "Gmail"
    ],
    "logo": "file:assets/gmail.svg"
   },
   {
    "label": "Outlook",
    "sub": "Konteks email",
    "act": "account",
    "arg": [
     "Outlook"
    ],
    "logo": "file:assets/outlook.svg"
   },
   {
    "label": "Group Room",
    "sub": "Peserta Manus",
    "act": "group",
    "arg": "Kerjakan tugas ini dengan Manus: ",
    "logo": "icon:send"
   }
  ],
  "right": [
   {
    "label": "Riset pasar",
    "sub": "Prompt khas",
    "act": "command",
    "arg": "Riset pasar ini dengan sumber, tabel perbandingan, kesimpulan: ",
    "logo": "icon:search"
   },
   {
    "label": "Buat presentasi",
    "sub": "Prompt khas",
    "act": "command",
    "arg": "Buat kerangka presentasi lengkap dari topik ini: ",
    "logo": "icon:doc"
   },
   {
    "label": "Analisis file",
    "sub": "Prompt khas",
    "act": "command",
    "arg": "Analisis data/file ini dan buat laporan: ",
    "logo": "icon:chart"
   },
   {
    "label": "Rencana bisnis",
    "sub": "Prompt khas",
    "act": "command",
    "arg": "Buat rencana bisnis terukur untuk: ",
    "logo": "icon:bolt"
   },
   {
    "label": "Web Manus",
    "sub": "Situs resmi",
    "act": "url",
    "arg": "https://manus.im/",
    "logo": "icon:browser"
   },
   {
    "label": "Docs",
    "sub": "Panduan",
    "act": "docs",
    "arg": null,
    "logo": "icon:doc"
   }
  ],
  "chips": [
   {
    "label": "Riset kompetitor",
    "prompt": "Riset kompetitor ini: "
   },
   {
    "label": "Laporan lengkap",
    "prompt": "Buat laporan lengkap tentang: "
   },
   {
    "label": "Slide deck",
    "prompt": "Buat slide deck tentang: "
   },
   {
    "label": "Otomasi tugas",
    "prompt": "Otomatiskan tugas berulang ini, langkahnya: "
   }
  ]
 },
 "openclaw": {
  "route": "Agent pribadi PC",
  "cli": "OpenClaw",
  "execLabel": "EXECUTE — jalankan OpenClaw",
  "execAct": "cli-run",
  "own": [],
  "cap": "Agent pribadi di PC: chat, file, terminal, skill, model apa saja.",
  "modules": [
   {
    "icon": "terminal",
    "label": "TERMINAL",
    "sub": "Di PC kamu"
   },
   {
    "icon": "tools",
    "label": "SKILLS",
    "sub": "Kemampuan tambahan"
   },
   {
    "icon": "mcp",
    "label": "MCP",
    "sub": "Perkakas luar"
   }
  ],
  "left": [
   {
    "label": "OpenAI",
    "sub": "Model GPT",
    "act": "account",
    "arg": [
     "OpenAI",
     "ChatGPT"
    ],
    "logo": "openai"
   },
   {
    "label": "Claude",
    "sub": "Model Claude",
    "act": "account",
    "arg": [
     "Claude",
     "Anthropic"
    ],
    "logo": "claude"
   },
   {
    "label": "Gemini",
    "sub": "Model Gemini",
    "act": "account",
    "arg": [
     "Gemini",
     "Google AI Studio"
    ],
    "logo": "gemini"
   },
   {
    "label": "Jalankan CLI",
    "sub": "Di PC",
    "act": "cli-run",
    "arg": null,
    "logo": "icon:terminal"
   }
  ],
  "right": [
   {
    "label": "Pasang",
    "sub": "Perintah resmi",
    "act": "cli-install",
    "arg": null,
    "logo": "icon:tools"
   },
   {
    "label": "GitHub",
    "sub": "Repo resmi",
    "act": "url",
    "arg": "https://github.com/openclaw/openclaw",
    "logo": "file:assets/github.svg"
   },
   {
    "label": "OpenRouter",
    "sub": "Model apa saja",
    "act": "url",
    "arg": "https://openrouter.ai/",
    "logo": "file:assets/providers/openrouter.svg"
   },
   {
    "label": "Atur PC",
    "sub": "Prompt khas",
    "act": "command",
    "arg": "Bantu atur tugas PC ini dengan aman, minta izin sebelum mengubah: ",
    "logo": "icon:gear"
   },
   {
    "label": "Group Room",
    "sub": "Peserta OpenClaw",
    "act": "group",
    "arg": "Kerjakan dengan OpenClaw: ",
    "logo": "icon:send"
   },
   {
    "label": "Docs",
    "sub": "Dokumentasi",
    "act": "docs",
    "arg": null,
    "logo": "icon:doc"
   }
  ],
  "chips": [
   {
    "label": "Bereskan file",
    "prompt": "Bantu bereskan folder ini, usulkan dulu sebelum memindah: "
   },
   {
    "label": "Jadwal harian",
    "prompt": "Susun jadwal + pengingat harian untuk: "
   },
   {
    "label": "Pantau info",
    "prompt": "Pantau informasi ini dan ringkas perubahan pentingnya: "
   },
   {
    "label": "Skill baru",
    "prompt": "Buat skill OpenClaw untuk tugas ini: "
   }
  ]
 },
 "hermes-agent": {
  "route": "Agent memori + perkakas",
  "cli": "Hermes Agent",
  "execLabel": "EXECUTE — jalankan Hermes",
  "execAct": "cli-run",
  "own": [],
  "cap": "Memori persisten, 40+ perkakas, skill belajar dari tugas, model apa saja.",
  "modules": [
   {
    "icon": "brain",
    "label": "MEMORI",
    "sub": "Persisten"
   },
   {
    "icon": "tools",
    "label": "40+ PERKAKAS",
    "sub": "Tool bawaan"
   },
   {
    "icon": "check",
    "label": "SKILLS",
    "sub": "Belajar tugas"
   }
  ],
  "left": [
   {
    "label": "OpenRouter",
    "sub": "Model apa saja",
    "act": "account",
    "arg": [
     "OpenRouter"
    ],
    "logo": "file:assets/providers/openrouter.svg"
   },
   {
    "label": "OpenAI",
    "sub": "Model GPT",
    "act": "account",
    "arg": [
     "OpenAI",
     "ChatGPT"
    ],
    "logo": "openai"
   },
   {
    "label": "Claude",
    "sub": "Model Claude",
    "act": "account",
    "arg": [
     "Claude",
     "Anthropic"
    ],
    "logo": "claude"
   },
   {
    "label": "Jalankan CLI",
    "sub": "Di PC",
    "act": "cli-run",
    "arg": null,
    "logo": "icon:terminal"
   }
  ],
  "right": [
   {
    "label": "Pasang",
    "sub": "Perintah resmi",
    "act": "cli-install",
    "arg": null,
    "logo": "icon:tools"
   },
   {
    "label": "GitHub",
    "sub": "Repo NousResearch",
    "act": "url",
    "arg": "https://github.com/NousResearch/hermes-agent",
    "logo": "file:assets/github.svg"
   },
   {
    "label": "Ingat ini",
    "sub": "Prompt memori",
    "act": "command",
    "arg": "Ingat preferensi ini untuk tugas berikutnya, lalu konfirmasi ringkas: ",
    "logo": "icon:brain"
   },
   {
    "label": "Belajar skill",
    "sub": "Prompt khas",
    "act": "command",
    "arg": "Pelajari tugas ini jadi skill yang bisa diulang: ",
    "logo": "icon:check"
   },
   {
    "label": "Group Room",
    "sub": "Peserta Hermes",
    "act": "group",
    "arg": "Kerjakan dengan Hermes Agent: ",
    "logo": "icon:send"
   },
   {
    "label": "Docs",
    "sub": "Dokumentasi",
    "act": "docs",
    "arg": null,
    "logo": "icon:doc"
   }
  ],
  "chips": [
   {
    "label": "Tugas berulang",
    "prompt": "Kerjakan dan jadikan skill: "
   },
   {
    "label": "Riset + ingat",
    "prompt": "Riset ini, simpan kesimpulan pentingnya: "
   },
   {
    "label": "Kelola proyek",
    "prompt": "Kelola proyek ini tahap demi tahap: "
   },
   {
    "label": "Otomasi PC",
    "prompt": "Otomatiskan pekerjaan PC ini dengan izin tiap langkah berisiko: "
   }
  ]
 },
 "devin": {
  "route": "Software engineer cloud",
  "cli": null,
  "execLabel": "EXECUTE — buka Devin",
  "execAct": "primary",
  "own": [
   "Devin"
  ],
  "cap": "Engineer cloud: tiket coding, repo, PR, review manusia.",
  "modules": [
   {
    "icon": "check",
    "label": "TIKET",
    "sub": "Tugas coding"
   },
   {
    "icon": "git",
    "label": "REPOS",
    "sub": "GitHub"
   },
   {
    "icon": "search",
    "label": "REVIEW",
    "sub": "PR manusia"
   }
  ],
  "left": [
   {
    "label": "Devin",
    "sub": "Akun Devin",
    "act": "account",
    "arg": [
     "Devin"
    ],
    "logo": "file:assets/providers/devin.svg"
   },
   {
    "label": "GitHub",
    "sub": "Repo & PR",
    "act": "url",
    "arg": "https://github.com/",
    "logo": "file:assets/github.svg"
   },
   {
    "label": "Slack",
    "sub": "Komunikasi tim",
    "act": "url",
    "arg": "https://slack.com/",
    "logo": "file:assets/slack.svg"
   },
   {
    "label": "Group Room",
    "sub": "Peserta Devin",
    "act": "group",
    "arg": "Buat tiket Devin yang jelas untuk: ",
    "logo": "icon:send"
   }
  ],
  "right": [
   {
    "label": "Tiket bug",
    "sub": "Prompt khas",
    "act": "command",
    "arg": "Tulis tiket Devin: gejala, reproduksi, kriteria selesai untuk bug: ",
    "logo": "icon:editor"
   },
   {
    "label": "Fitur baru",
    "sub": "Prompt khas",
    "act": "command",
    "arg": "Tulis tiket Devin fitur baru lengkap batasan + tes: ",
    "logo": "icon:bolt"
   },
   {
    "label": "Migrasi",
    "sub": "Prompt khas",
    "act": "command",
    "arg": "Rencanakan migrasi untuk Devin kerjakan bertahap: ",
    "logo": "icon:gear"
   },
   {
    "label": "Review PR",
    "sub": "Prompt khas",
    "act": "command",
    "arg": "Buat checklist review PR hasil Devin untuk: ",
    "logo": "icon:search"
   },
   {
    "label": "Web Devin",
    "sub": "App resmi",
    "act": "url",
    "arg": "https://app.devin.ai/",
    "logo": "icon:browser"
   },
   {
    "label": "Docs",
    "sub": "Dokumentasi",
    "act": "docs",
    "arg": null,
    "logo": "icon:doc"
   }
  ],
  "chips": [
   {
    "label": "Tiket siap kirim",
    "prompt": "Ubah ide ini jadi tiket Devin siap kirim: "
   },
   {
    "label": "Pecah epic",
    "prompt": "Pecah epic ini jadi tiket kecil berurutan: "
   },
   {
    "label": "Kriteria selesai",
    "prompt": "Buat kriteria selesai terukur untuk: "
   },
   {
    "label": "Rencana review",
    "prompt": "Rencana review hasil Devin: "
   }
  ]
 },
 "cursor-agent": {
  "route": "Editor AI Cursor",
  "cli": null,
  "execLabel": "EXECUTE — buka Cursor",
  "execAct": "primary",
  "own": [
   "Cursor IDE"
  ],
  "cap": "Editor AI: edit multi-file, konteks codebase, terminal, aturan proyek.",
  "modules": [
   {
    "icon": "editor",
    "label": "EDITOR",
    "sub": "Multi-file"
   },
   {
    "icon": "search",
    "label": "CODEBASE",
    "sub": "Konteks repo"
   },
   {
    "icon": "terminal",
    "label": "TERMINAL",
    "sub": "Tes & perintah"
   }
  ],
  "left": [
   {
    "label": "Cursor",
    "sub": "Akun Cursor",
    "act": "account",
    "arg": [
     "Cursor IDE"
    ],
    "logo": "file:assets/providers/cursor.svg"
   },
   {
    "label": "OpenAI",
    "sub": "API key GPT",
    "act": "account",
    "arg": [
     "OpenAI"
    ],
    "logo": "openai"
   },
   {
    "label": "Claude",
    "sub": "API key Claude",
    "act": "account",
    "arg": [
     "Claude",
     "Anthropic"
    ],
    "logo": "claude"
   },
   {
    "label": "Group Room",
    "sub": "Peserta Cursor",
    "act": "group",
    "arg": "Kerjakan di Cursor: ",
    "logo": "icon:send"
   }
  ],
  "right": [
   {
    "label": "GitHub",
    "sub": "Repo",
    "act": "url",
    "arg": "https://github.com/",
    "logo": "file:assets/github.svg"
   },
   {
    "label": "VS Code",
    "sub": "Editor asal",
    "act": "url",
    "arg": "https://code.visualstudio.com/",
    "logo": "file:assets/vscode.svg"
   },
   {
    "label": "Edit fitur",
    "sub": "Prompt khas",
    "act": "command",
    "arg": "Tulis prompt Cursor untuk edit multi-file fitur ini: ",
    "logo": "icon:editor"
   },
   {
    "label": "Aturan proyek",
    "sub": "Prompt khas",
    "act": "command",
    "arg": "Buat aturan proyek Cursor (.cursorrules) untuk repo ini: ",
    "logo": "icon:doc"
   },
   {
    "label": "Debug",
    "sub": "Prompt khas",
    "act": "command",
    "arg": "Susun langkah debug di Cursor untuk error ini: ",
    "logo": "icon:search"
   },
   {
    "label": "Docs",
    "sub": "Dokumentasi",
    "act": "docs",
    "arg": null,
    "logo": "icon:doc"
   }
  ],
  "chips": [
   {
    "label": "Prompt Composer",
    "prompt": "Tulis prompt Composer terbaik untuk: "
   },
   {
    "label": "Refactor repo",
    "prompt": "Rencana refactor aman di Cursor: "
   },
   {
    "label": "Tambah tes",
    "prompt": "Prompt Cursor tambah tes: "
   },
   {
    "label": "Jelaskan codebase",
    "prompt": "Pertanyaan codebase untuk Cursor: "
   }
  ]
 },
 "windsurf": {
  "route": "IDE agent Cascade",
  "cli": null,
  "execLabel": "EXECUTE — buka Windsurf",
  "execAct": "primary",
  "own": [
   "Windsurf"
  ],
  "cap": "IDE Cascade: alur agentic, konteks proyek, pratinjau, memori Cascade.",
  "modules": [
   {
    "icon": "editor",
    "label": "CASCADE",
    "sub": "Alur agentic"
   },
   {
    "icon": "brain",
    "label": "MEMORI",
    "sub": "Konteks proyek"
   },
   {
    "icon": "browser",
    "label": "PRATINJAU",
    "sub": "Lihat hasil"
   }
  ],
  "left": [
   {
    "label": "Windsurf",
    "sub": "Akun Windsurf",
    "act": "account",
    "arg": [
     "Windsurf"
    ],
    "logo": "file:assets/providers/windsurf.svg"
   },
   {
    "label": "OpenAI",
    "sub": "Model GPT",
    "act": "account",
    "arg": [
     "OpenAI"
    ],
    "logo": "openai"
   },
   {
    "label": "Claude",
    "sub": "Model Claude",
    "act": "account",
    "arg": [
     "Claude",
     "Anthropic"
    ],
    "logo": "claude"
   },
   {
    "label": "Group Room",
    "sub": "Peserta Windsurf",
    "act": "group",
    "arg": "Kerjakan di Windsurf Cascade: ",
    "logo": "icon:send"
   }
  ],
  "right": [
   {
    "label": "GitHub",
    "sub": "Repo",
    "act": "url",
    "arg": "https://github.com/",
    "logo": "file:assets/github.svg"
   },
   {
    "label": "Bangun fitur",
    "sub": "Prompt Cascade",
    "act": "command",
    "arg": "Tulis prompt Cascade untuk bangun fitur ini + pratinjau: ",
    "logo": "icon:bolt"
   },
   {
    "label": "Perbaiki UI",
    "sub": "Prompt khas",
    "act": "command",
    "arg": "Prompt Windsurf perbaiki UI ini, cek pratinjaunya: ",
    "logo": "icon:editor"
   },
   {
    "label": "Memori proyek",
    "sub": "Prompt khas",
    "act": "command",
    "arg": "Susun memori/aturan Cascade untuk proyek ini: ",
    "logo": "icon:brain"
   },
   {
    "label": "Web",
    "sub": "Situs resmi",
    "act": "url",
    "arg": "https://windsurf.com/",
    "logo": "icon:browser"
   },
   {
    "label": "Docs",
    "sub": "Dokumentasi",
    "act": "docs",
    "arg": null,
    "logo": "icon:doc"
   }
  ],
  "chips": [
   {
    "label": "Fitur + preview",
    "prompt": "Prompt Cascade fitur + preview: "
   },
   {
    "label": "Bug hunt",
    "prompt": "Prompt Cascade cari bug: "
   },
   {
    "label": "Aturan Cascade",
    "prompt": "Buat aturan Cascade repo ini"
   },
   {
    "label": "Migrasi UI",
    "prompt": "Rencana migrasi UI di Windsurf: "
   }
  ]
 },
 "replit-agent": {
  "route": "Bangun + deploy cloud",
  "cli": null,
  "execLabel": "EXECUTE — buka Replit",
  "execAct": "primary",
  "own": [
   "Replit Agent"
  ],
  "cap": "Bangun aplikasi dari prompt, database, hosting/deploy satu tempat.",
  "modules": [
   {
    "icon": "bolt",
    "label": "BUILD",
    "sub": "App dari prompt"
   },
   {
    "icon": "database",
    "label": "DATABASE",
    "sub": "Data app"
   },
   {
    "icon": "send",
    "label": "DEPLOY",
    "sub": "Online"
   }
  ],
  "left": [
   {
    "label": "Replit",
    "sub": "Akun Replit",
    "act": "account",
    "arg": [
     "Replit Agent"
    ],
    "logo": "file:assets/providers/replit.svg"
   },
   {
    "label": "GitHub",
    "sub": "Impor repo",
    "act": "url",
    "arg": "https://github.com/",
    "logo": "file:assets/github.svg"
   },
   {
    "label": "Group Room",
    "sub": "Peserta Replit",
    "act": "group",
    "arg": "Bangun aplikasi ini di Replit Agent: ",
    "logo": "icon:send"
   },
   {
    "label": "Web Replit",
    "sub": "Situs resmi",
    "act": "url",
    "arg": "https://replit.com/",
    "logo": "icon:browser"
   }
  ],
  "right": [
   {
    "label": "App baru",
    "sub": "Prompt khas",
    "act": "command",
    "arg": "Tulis prompt Replit Agent untuk aplikasi ini, lengkap layar + data: ",
    "logo": "icon:bolt"
   },
   {
    "label": "Tambah login",
    "sub": "Prompt khas",
    "act": "command",
    "arg": "Prompt Replit tambah login + database untuk app ini: ",
    "logo": "icon:shield"
   },
   {
    "label": "Perbaiki error",
    "sub": "Prompt khas",
    "act": "command",
    "arg": "Prompt Replit perbaiki error deploy ini: ",
    "logo": "icon:editor"
   },
   {
    "label": "Deploy",
    "sub": "Checklist",
    "act": "command",
    "arg": "Checklist deploy Replit untuk aplikasi ini: ",
    "logo": "icon:send"
   },
   {
    "label": "Database",
    "sub": "Di Replit",
    "act": "url",
    "arg": "https://replit.com/",
    "logo": "icon:database"
   },
   {
    "label": "Docs",
    "sub": "Dokumentasi",
    "act": "docs",
    "arg": null,
    "logo": "icon:doc"
   }
  ],
  "chips": [
   {
    "label": "MVP cepat",
    "prompt": "Prompt Replit MVP untuk: "
   },
   {
    "label": "Toko online",
    "prompt": "Prompt Replit toko online: "
   },
   {
    "label": "Dashboard data",
    "prompt": "Prompt Replit dashboard: "
   },
   {
    "label": "Game web",
    "prompt": "Prompt Replit game web: "
   }
  ]
 },
 "crewai": {
  "route": "Tim multi-agent",
  "cli": "CrewAI",
  "execLabel": "EXECUTE — jalankan CrewAI",
  "execAct": "cli-run",
  "own": [],
  "cap": "Crew peran: peneliti, penulis, reviewer; tugas berurutan/paralel, tools.",
  "modules": [
   {
    "icon": "send",
    "label": "CREW",
    "sub": "Peran tim"
   },
   {
    "icon": "check",
    "label": "TASKS",
    "sub": "Tugas berurutan"
   },
   {
    "icon": "tools",
    "label": "TOOLS",
    "sub": "Perkakas agen"
   }
  ],
  "left": [
   {
    "label": "OpenAI",
    "sub": "Otak crew",
    "act": "account",
    "arg": [
     "OpenAI",
     "ChatGPT"
    ],
    "logo": "openai"
   },
   {
    "label": "Claude",
    "sub": "Otak crew",
    "act": "account",
    "arg": [
     "Claude",
     "Anthropic"
    ],
    "logo": "claude"
   },
   {
    "label": "Gemini",
    "sub": "Otak crew",
    "act": "account",
    "arg": [
     "Gemini",
     "Google AI Studio"
    ],
    "logo": "gemini"
   },
   {
    "label": "Jalankan CLI",
    "sub": "Di folder proyek",
    "act": "cli-run",
    "arg": null,
    "logo": "icon:terminal"
   }
  ],
  "right": [
   {
    "label": "Pasang",
    "sub": "pip resmi",
    "act": "cli-install",
    "arg": null,
    "logo": "icon:tools"
   },
   {
    "label": "GitHub",
    "sub": "Repo CrewAI",
    "act": "url",
    "arg": "https://github.com/crewAIInc/crewAI",
    "logo": "file:assets/github.svg"
   },
   {
    "label": "PyPI",
    "sub": "Paket crewai",
    "act": "url",
    "arg": "https://pypi.org/project/crewai/",
    "logo": "file:assets/providers/pypi.svg"
   },
   {
    "label": "Susun crew",
    "sub": "Prompt khas",
    "act": "command",
    "arg": "Susun CrewAI: peran, tujuan, tugas, output untuk: ",
    "logo": "icon:send"
   },
   {
    "label": "Group Room",
    "sub": "Tim di Group",
    "act": "group",
    "arg": "Jalankan sebagai tim CrewAI: ",
    "logo": "icon:brain"
   },
   {
    "label": "Docs",
    "sub": "Dokumentasi",
    "act": "docs",
    "arg": null,
    "logo": "icon:doc"
   }
  ],
  "chips": [
   {
    "label": "Crew riset",
    "prompt": "Crew peneliti+analis+penulis untuk: "
   },
   {
    "label": "Crew konten",
    "prompt": "Crew ide+draft+editor untuk: "
   },
   {
    "label": "Crew coding",
    "prompt": "Crew arsitek+coder+reviewer untuk: "
   },
   {
    "label": "Crew bisnis",
    "prompt": "Crew pasar+strategi+keuangan untuk: "
   }
  ]
 },
 "autogen": {
  "route": "Multi-agent percakapan",
  "cli": "AutoGen",
  "execLabel": "EXECUTE — susun tim AutoGen",
  "execAct": "command",
  "execArg": "Susun tim AutoGen (agen, peran, giliran bicara, kriteria berhenti) untuk: ",
  "own": [],
  "cap": "Agen percakapan Microsoft: diskusi multi-agen, Studio, eksekusi kode.",
  "modules": [
   {
    "icon": "send",
    "label": "PERCAKAPAN",
    "sub": "Agen berdiskusi"
   },
   {
    "icon": "editor",
    "label": "STUDIO",
    "sub": "Susun visual"
   },
   {
    "icon": "terminal",
    "label": "KODE",
    "sub": "Eksekusi"
   }
  ],
  "left": [
   {
    "label": "OpenAI",
    "sub": "Otak agen",
    "act": "account",
    "arg": [
     "OpenAI",
     "ChatGPT"
    ],
    "logo": "openai"
   },
   {
    "label": "Claude",
    "sub": "Otak agen",
    "act": "account",
    "arg": [
     "Claude",
     "Anthropic"
    ],
    "logo": "claude"
   },
   {
    "label": "Gemini",
    "sub": "Otak agen",
    "act": "account",
    "arg": [
     "Gemini",
     "Google AI Studio"
    ],
    "logo": "gemini"
   },
   {
    "label": "Pasang",
    "sub": "pip resmi",
    "act": "cli-install",
    "arg": null,
    "logo": "icon:tools"
   }
  ],
  "right": [
   {
    "label": "GitHub",
    "sub": "Repo Microsoft",
    "act": "url",
    "arg": "https://github.com/microsoft/autogen",
    "logo": "file:assets/github.svg"
   },
   {
    "label": "AutoGen Studio",
    "sub": "Susun tim",
    "act": "url",
    "arg": "https://github.com/microsoft/autogen",
    "logo": "file:assets/providers/autogen.svg"
   },
   {
    "label": "Susun tim",
    "sub": "Prompt khas",
    "act": "command",
    "arg": "Susun tim AutoGen untuk tugas ini, termasuk aturan berhenti: ",
    "logo": "icon:send"
   },
   {
    "label": "Debat solusi",
    "sub": "Prompt khas",
    "act": "command",
    "arg": "Buat dua agen AutoGen berdebat solusi ini lalu putuskan: ",
    "logo": "icon:brain"
   },
   {
    "label": "Group Room",
    "sub": "Tim di Group",
    "act": "group",
    "arg": "Jalankan diskusi multi-agen untuk: ",
    "logo": "icon:check"
   },
   {
    "label": "Docs",
    "sub": "Dokumentasi",
    "act": "docs",
    "arg": null,
    "logo": "icon:doc"
   }
  ],
  "chips": [
   {
    "label": "Tim pemecah masalah",
    "prompt": "Tim AutoGen untuk: "
   },
   {
    "label": "Review berlapis",
    "prompt": "Agen penulis+kritikus+hakim untuk: "
   },
   {
    "label": "Coding berpasangan",
    "prompt": "Agen coder+tester AutoGen: "
   },
   {
    "label": "Riset debat",
    "prompt": "Debat riset AutoGen: "
   }
  ]
 },
 "langgraph": {
  "route": "Graf orkestrasi agen",
  "cli": "LangGraph",
  "execLabel": "EXECUTE — jalankan LangGraph",
  "execAct": "cli-run",
  "own": [],
  "cap": "Graf state: node, cabang, loop, human-in-the-loop, LangSmith tracing.",
  "modules": [
   {
    "icon": "git",
    "label": "GRAF",
    "sub": "Node & cabang"
   },
   {
    "icon": "brain",
    "label": "STATE",
    "sub": "Ingatan alur"
   },
   {
    "icon": "search",
    "label": "TRACING",
    "sub": "LangSmith"
   }
  ],
  "left": [
   {
    "label": "OpenAI",
    "sub": "Model node",
    "act": "account",
    "arg": [
     "OpenAI",
     "ChatGPT"
    ],
    "logo": "openai"
   },
   {
    "label": "Claude",
    "sub": "Model node",
    "act": "account",
    "arg": [
     "Claude",
     "Anthropic"
    ],
    "logo": "claude"
   },
   {
    "label": "Gemini",
    "sub": "Model node",
    "act": "account",
    "arg": [
     "Gemini",
     "Google AI Studio"
    ],
    "logo": "gemini"
   },
   {
    "label": "Jalankan CLI",
    "sub": "Di folder proyek",
    "act": "cli-run",
    "arg": null,
    "logo": "icon:terminal"
   }
  ],
  "right": [
   {
    "label": "Pasang",
    "sub": "pip resmi",
    "act": "cli-install",
    "arg": null,
    "logo": "icon:tools"
   },
   {
    "label": "GitHub",
    "sub": "Repo LangGraph",
    "act": "url",
    "arg": "https://github.com/langchain-ai/langgraph",
    "logo": "file:assets/github.svg"
   },
   {
    "label": "LangSmith",
    "sub": "Tracing",
    "act": "url",
    "arg": "https://www.langchain.com/langsmith",
    "logo": "file:assets/providers/langchain.svg"
   },
   {
    "label": "Rancang graf",
    "sub": "Prompt khas",
    "act": "command",
    "arg": "Rancang graf LangGraph: node, state, cabang, loop, titik persetujuan manusia untuk: ",
    "logo": "icon:git"
   },
   {
    "label": "Group Room",
    "sub": "Peserta LangGraph",
    "act": "group",
    "arg": "Rancang alur LangGraph untuk: ",
    "logo": "icon:send"
   },
   {
    "label": "Docs",
    "sub": "Dokumentasi",
    "act": "docs",
    "arg": null,
    "logo": "icon:doc"
   }
  ],
  "chips": [
   {
    "label": "Graf support",
    "prompt": "Graf agen support + eskalasi manusia: "
   },
   {
    "label": "Graf riset",
    "prompt": "Graf riset berloop sampai cukup bukti: "
   },
   {
    "label": "Graf coding",
    "prompt": "Graf coder+tester+perbaiki: "
   },
   {
    "label": "Graf persetujuan",
    "prompt": "Graf dengan persetujuan manusia: "
   }
  ]
 },
 "browser-use": {
  "route": "Agent browser nyata",
  "cli": "Browser Use",
  "execLabel": "EXECUTE — jalankan Browser Use",
  "execAct": "cli-run",
  "own": [],
  "cap": "Kendali browser: buka situs, klik, isi form, ekstrak data, verifikasi.",
  "modules": [
   {
    "icon": "browser",
    "label": "BROWSER",
    "sub": "Situs nyata"
   },
   {
    "icon": "editor",
    "label": "FORM",
    "sub": "Isi & klik"
   },
   {
    "icon": "search",
    "label": "EKSTRAK",
    "sub": "Ambil data"
   }
  ],
  "left": [
   {
    "label": "OpenAI",
    "sub": "Mata+otak",
    "act": "account",
    "arg": [
     "OpenAI",
     "ChatGPT"
    ],
    "logo": "openai"
   },
   {
    "label": "Claude",
    "sub": "Mata+otak",
    "act": "account",
    "arg": [
     "Claude",
     "Anthropic"
    ],
    "logo": "claude"
   },
   {
    "label": "Gemini",
    "sub": "Mata+otak",
    "act": "account",
    "arg": [
     "Gemini",
     "Google AI Studio"
    ],
    "logo": "gemini"
   },
   {
    "label": "Chrome",
    "sub": "Browser",
    "act": "account",
    "arg": [
     "Chrome"
    ],
    "logo": "chrome"
   }
  ],
  "right": [
   {
    "label": "Pasang",
    "sub": "pip resmi",
    "act": "cli-install",
    "arg": null,
    "logo": "icon:tools"
   },
   {
    "label": "GitHub",
    "sub": "Repo resmi",
    "act": "url",
    "arg": "https://github.com/browser-use/browser-use",
    "logo": "file:assets/github.svg"
   },
   {
    "label": "Tugas web",
    "sub": "Prompt khas",
    "act": "command",
    "arg": "Tulis tugas Browser Use yang aman + verifikasi hasil untuk: ",
    "logo": "icon:browser"
   },
   {
    "label": "Ekstrak data",
    "sub": "Prompt khas",
    "act": "command",
    "arg": "Rencanakan ekstraksi data web ini ke tabel: ",
    "logo": "icon:search"
   },
   {
    "label": "Group Room",
    "sub": "Peserta Browser Use",
    "act": "group",
    "arg": "Kerjakan tugas browser ini: ",
    "logo": "icon:send"
   },
   {
    "label": "Docs",
    "sub": "Dokumentasi",
    "act": "docs",
    "arg": null,
    "logo": "icon:doc"
   }
  ],
  "chips": [
   {
    "label": "Cari + bandingkan",
    "prompt": "Cari dan bandingkan di web: "
   },
   {
    "label": "Isi form",
    "prompt": "Isi form ini, berhenti sebelum kirim: "
   },
   {
    "label": "Pantau halaman",
    "prompt": "Pantau halaman ini, laporkan berubahnya: "
   },
   {
    "label": "Kumpulkan daftar",
    "prompt": "Kumpulkan daftar dari situs ini: "
   }
  ]
 },
 "openhands": {
  "route": "SWE agent terbuka",
  "cli": "OpenHands",
  "execLabel": "EXECUTE — jalankan OpenHands",
  "execAct": "cli-run",
  "own": [],
  "cap": "Software engineering otonom terbuka: kode, tes, perbaikan, Docker.",
  "modules": [
   {
    "icon": "terminal",
    "label": "SANDBOX",
    "sub": "Lingkungan aman"
   },
   {
    "icon": "check",
    "label": "TES",
    "sub": "Verifikasi"
   },
   {
    "icon": "git",
    "label": "REPO",
    "sub": "PR & issue"
   }
  ],
  "left": [
   {
    "label": "OpenAI",
    "sub": "Otak agent",
    "act": "account",
    "arg": [
     "OpenAI",
     "ChatGPT"
    ],
    "logo": "openai"
   },
   {
    "label": "Claude",
    "sub": "Otak agent",
    "act": "account",
    "arg": [
     "Claude",
     "Anthropic"
    ],
    "logo": "claude"
   },
   {
    "label": "Gemini",
    "sub": "Otak agent",
    "act": "account",
    "arg": [
     "Gemini",
     "Google AI Studio"
    ],
    "logo": "gemini"
   },
   {
    "label": "Jalankan CLI",
    "sub": "Di folder proyek",
    "act": "cli-run",
    "arg": null,
    "logo": "icon:terminal"
   }
  ],
  "right": [
   {
    "label": "Pasang",
    "sub": "pip resmi",
    "act": "cli-install",
    "arg": null,
    "logo": "icon:tools"
   },
   {
    "label": "GitHub",
    "sub": "Repo OpenHands",
    "act": "url",
    "arg": "https://github.com/All-Hands-AI/OpenHands",
    "logo": "file:assets/github.svg"
   },
   {
    "label": "Docker",
    "sub": "Lingkungan",
    "act": "url",
    "arg": "https://www.docker.com/",
    "logo": "file:assets/providers/docker.svg"
   },
   {
    "label": "Tugas issue",
    "sub": "Prompt khas",
    "act": "command",
    "arg": "Tulis tugas OpenHands dari issue ini + kriteria tes: ",
    "logo": "icon:check"
   },
   {
    "label": "Group Room",
    "sub": "Peserta OpenHands",
    "act": "group",
    "arg": "Kerjakan dengan OpenHands: ",
    "logo": "icon:send"
   },
   {
    "label": "Docs",
    "sub": "Dokumentasi",
    "act": "docs",
    "arg": null,
    "logo": "icon:doc"
   }
  ],
  "chips": [
   {
    "label": "Selesaikan issue",
    "prompt": "Tugas OpenHands issue: "
   },
   {
    "label": "Tambah fitur",
    "prompt": "Tugas OpenHands fitur: "
   },
   {
    "label": "Naikkan coverage",
    "prompt": "Tugas OpenHands tes: "
   },
   {
    "label": "Perbaiki CI",
    "prompt": "Tugas OpenHands CI gagal: "
   }
  ]
 },
 "aider": {
  "route": "Pair coding terminal",
  "cli": "Aider",
  "execLabel": "EXECUTE — jalankan Aider",
  "execAct": "cli-run",
  "own": [],
  "cap": "Pair programming terminal: edit repo, commit git otomatis, banyak model.",
  "modules": [
   {
    "icon": "terminal",
    "label": "TERMINAL",
    "sub": "Chat coding"
   },
   {
    "icon": "git",
    "label": "GIT",
    "sub": "Commit rapi"
   },
   {
    "icon": "brain",
    "label": "MODELS",
    "sub": "Pilih model"
   }
  ],
  "left": [
   {
    "label": "Claude",
    "sub": "Model teliti",
    "act": "account",
    "arg": [
     "Claude",
     "Anthropic"
    ],
    "logo": "claude"
   },
   {
    "label": "OpenAI",
    "sub": "Model GPT",
    "act": "account",
    "arg": [
     "OpenAI",
     "ChatGPT"
    ],
    "logo": "openai"
   },
   {
    "label": "DeepSeek",
    "sub": "Model hemat",
    "act": "account",
    "arg": [
     "DeepSeek"
    ],
    "logo": "file:assets/providers/deepseek.svg"
   },
   {
    "label": "Gemini",
    "sub": "Model Gemini",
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
    "label": "Jalankan CLI",
    "sub": "Di repo",
    "act": "cli-run",
    "arg": null,
    "logo": "icon:terminal"
   },
   {
    "label": "Pasang",
    "sub": "Installer resmi",
    "act": "cli-install",
    "arg": null,
    "logo": "icon:tools"
   },
   {
    "label": "GitHub",
    "sub": "Repo Aider",
    "act": "url",
    "arg": "https://github.com/Aider-AI/aider",
    "logo": "file:assets/github.svg"
   },
   {
    "label": "OpenRouter",
    "sub": "Model lain",
    "act": "url",
    "arg": "https://openrouter.ai/",
    "logo": "file:assets/providers/openrouter.svg"
   },
   {
    "label": "Group Room",
    "sub": "Peserta Aider",
    "act": "group",
    "arg": "Kerjakan pair coding dengan Aider: ",
    "logo": "icon:send"
   },
   {
    "label": "Docs",
    "sub": "Dokumentasi",
    "act": "docs",
    "arg": null,
    "logo": "icon:doc"
   }
  ],
  "chips": [
   {
    "label": "Edit terarah",
    "prompt": "Perintah Aider edit file ini: "
   },
   {
    "label": "Tambah tes",
    "prompt": "Perintah Aider tambah tes: "
   },
   {
    "label": "Refactor + commit",
    "prompt": "Perintah Aider refactor: "
   },
   {
    "label": "Jelaskan diff",
    "prompt": "Minta Aider jelaskan diff terakhir"
   }
  ]
 },
 "cline": {
  "route": "Agent VS Code + MCP",
  "cli": "Cline",
  "execLabel": "EXECUTE — buka Cline",
  "execAct": "primary",
  "own": [
   "Cline"
  ],
  "cap": "Agent di VS Code: baca file, terminal seizinmu, MCP, plan/act.",
  "modules": [
   {
    "icon": "check",
    "label": "PLAN/ACT",
    "sub": "Rencana dulu"
   },
   {
    "icon": "mcp",
    "label": "MCP",
    "sub": "Perkakas"
   },
   {
    "icon": "terminal",
    "label": "TERMINAL",
    "sub": "Seizinmu"
   }
  ],
  "left": [
   {
    "label": "Cline",
    "sub": "Ekstensi/akun",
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
    "sub": "Editor",
    "act": "url",
    "arg": "https://code.visualstudio.com/",
    "logo": "file:assets/vscode.svg"
   },
   {
    "label": "GitHub",
    "sub": "Repo",
    "act": "url",
    "arg": "https://github.com/",
    "logo": "file:assets/github.svg"
   },
   {
    "label": "Mode Plan",
    "sub": "Prompt khas",
    "act": "command",
    "arg": "Tulis prompt Cline mode Plan untuk tugas ini: ",
    "logo": "icon:check"
   },
   {
    "label": "Mode Act",
    "sub": "Prompt khas",
    "act": "command",
    "arg": "Tulis prompt Cline mode Act, batas izin jelas: ",
    "logo": "icon:bolt"
   },
   {
    "label": "Group Room",
    "sub": "Peserta Cline",
    "act": "group",
    "arg": "Kerjakan dengan Cline: ",
    "logo": "icon:send"
   },
   {
    "label": "Docs",
    "sub": "Dokumentasi",
    "act": "docs",
    "arg": null,
    "logo": "icon:doc"
   }
  ],
  "chips": [
   {
    "label": "Plan dulu",
    "prompt": "Prompt Cline Plan: "
   },
   {
    "label": "Act terarah",
    "prompt": "Prompt Cline Act: "
   },
   {
    "label": "Pasang MCP",
    "prompt": "Panduan MCP Cline untuk: "
   },
   {
    "label": "Aturan Cline",
    "prompt": "Buat aturan Cline repo ini"
   }
  ]
 },
 "autogpt": {
  "route": "Agent otonom Platform",
  "cli": "AutoGPT",
  "execLabel": "EXECUTE — buka AutoGPT",
  "execAct": "primary",
  "own": [],
  "cap": "Platform agent otonom: blok alur, agen siap pakai, Docker self-host.",
  "modules": [
   {
    "icon": "bolt",
    "label": "PLATFORM",
    "sub": "Blok alur"
   },
   {
    "icon": "brain",
    "label": "AGEN",
    "sub": "Siap pakai"
   },
   {
    "icon": "gear",
    "label": "DOCKER",
    "sub": "Self-host"
   }
  ],
  "left": [
   {
    "label": "OpenAI",
    "sub": "Model utama",
    "act": "account",
    "arg": [
     "OpenAI"
    ],
    "logo": "openai"
   },
   {
    "label": "Gemini",
    "sub": "Model Gemini",
    "act": "account",
    "arg": [
     "Gemini",
     "Google AI Studio"
    ],
    "logo": "gemini"
   },
   {
    "label": "Platform",
    "sub": "Web resmi",
    "act": "url",
    "arg": "https://platform.agpt.co/",
    "logo": "icon:browser"
   },
   {
    "label": "Group Room",
    "sub": "Peserta AutoGPT",
    "act": "group",
    "arg": "Rancang agent AutoGPT untuk: ",
    "logo": "icon:send"
   }
  ],
  "right": [
   {
    "label": "Pasang Docker",
    "sub": "Langkah resmi",
    "act": "cli-install",
    "arg": null,
    "logo": "icon:tools"
   },
   {
    "label": "GitHub",
    "sub": "Repo AutoGPT",
    "act": "url",
    "arg": "https://github.com/Significant-Gravitas/AutoGPT",
    "logo": "file:assets/github.svg"
   },
   {
    "label": "Docker",
    "sub": "Container",
    "act": "url",
    "arg": "https://www.docker.com/",
    "logo": "file:assets/providers/docker.svg"
   },
   {
    "label": "Rancang agent",
    "sub": "Prompt khas",
    "act": "command",
    "arg": "Rancang agent AutoGPT: blok, pemicu, output, pengaman untuk: ",
    "logo": "icon:brain"
   },
   {
    "label": "Otomasi blok",
    "sub": "Prompt khas",
    "act": "command",
    "arg": "Susun alur blok AutoGPT untuk: ",
    "logo": "icon:gear"
   },
   {
    "label": "Docs",
    "sub": "Dokumentasi",
    "act": "docs",
    "arg": null,
    "logo": "icon:doc"
   }
  ],
  "chips": [
   {
    "label": "Agent riset",
    "prompt": "Agent AutoGPT riset: "
   },
   {
    "label": "Agent konten",
    "prompt": "Agent AutoGPT konten: "
   },
   {
    "label": "Agent pantau",
    "prompt": "Agent AutoGPT pantau: "
   },
   {
    "label": "Self-host",
    "prompt": "Checklist self-host AutoGPT"
   }
  ]
 },
 "open-interpreter": {
  "route": "Interpreter terminal",
  "cli": "Open Interpreter",
  "execLabel": "EXECUTE — jalankan Interpreter",
  "execAct": "cli-run",
  "own": [],
  "cap": "Jalankan perintah komputer dari chat, model terbuka/lokal, file & kode.",
  "modules": [
   {
    "icon": "terminal",
    "label": "TERMINAL",
    "sub": "Perintah PC"
   },
   {
    "icon": "file",
    "label": "FILE",
    "sub": "Kelola file"
   },
   {
    "icon": "brain",
    "label": "MODELS",
    "sub": "Terbuka/lokal"
   }
  ],
  "left": [
   {
    "label": "OpenAI",
    "sub": "Model GPT",
    "act": "account",
    "arg": [
     "OpenAI",
     "ChatGPT"
    ],
    "logo": "openai"
   },
   {
    "label": "Claude",
    "sub": "Model Claude",
    "act": "account",
    "arg": [
     "Claude",
     "Anthropic"
    ],
    "logo": "claude"
   },
   {
    "label": "Gemini",
    "sub": "Model Gemini",
    "act": "account",
    "arg": [
     "Gemini",
     "Google AI Studio"
    ],
    "logo": "gemini"
   },
   {
    "label": "Jalankan CLI",
    "sub": "Di PC",
    "act": "cli-run",
    "arg": null,
    "logo": "icon:terminal"
   }
  ],
  "right": [
   {
    "label": "Pasang",
    "sub": "Installer resmi",
    "act": "cli-install",
    "arg": null,
    "logo": "icon:tools"
   },
   {
    "label": "GitHub",
    "sub": "Repo resmi",
    "act": "url",
    "arg": "https://github.com/OpenInterpreter/open-interpreter",
    "logo": "file:assets/github.svg"
   },
   {
    "label": "OpenRouter",
    "sub": "Model lain",
    "act": "url",
    "arg": "https://openrouter.ai/",
    "logo": "file:assets/providers/openrouter.svg"
   },
   {
    "label": "Tugas PC",
    "sub": "Prompt khas",
    "act": "command",
    "arg": "Tulis perintah Open Interpreter yang aman, minta izin sebelum mengubah file: ",
    "logo": "icon:terminal"
   },
   {
    "label": "Group Room",
    "sub": "Peserta Interpreter",
    "act": "group",
    "arg": "Kerjakan dengan Open Interpreter: ",
    "logo": "icon:send"
   },
   {
    "label": "Docs",
    "sub": "Dokumentasi",
    "act": "docs",
    "arg": null,
    "logo": "icon:doc"
   }
  ],
  "chips": [
   {
    "label": "Analisis file",
    "prompt": "Analisis file ini di PC: "
   },
   {
    "label": "Otomasi folder",
    "prompt": "Otomatiskan folder ini, pratinjau dulu: "
   },
   {
    "label": "Script cepat",
    "prompt": "Buat+jajal script untuk: "
   },
   {
    "label": "Bersihkan data",
    "prompt": "Bersihkan data ini jadi tabel rapi: "
   }
  ]
 }
};

window.agentById = function (id) {
  return window.AGENTS.find((a) => a.id === id) || null;
};
