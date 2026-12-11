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
window.AGENT_IDS = ['n8n', 'claude-code', 'codex', 'gemini-cli', 'antigravity'];
/* Preset Providers yang punya halaman agen (tombol 🤖 di kartu Providers). */
window.AGENT_PRESET_IDS = {
  'Claude Code': 'claude-code',
  'OpenAI Codex': 'codex',
  'Gemini CLI': 'gemini-cli',
  Antigravity: 'antigravity',
};
window.AGENTS = [
  {
    id: 'n8n',
    name: 'n8n',
    title: 'n8n AI Agent',
    sub: 'Workflow automation + AI Agent — bangun agen di n8n dari akun yang kamu punya.',
    accent: '#8b5cf6',
    center: { type: 'robot', title: 'n8n', sub: 'AI AGENT' },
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
    center: { type: 'logo', src: 'assets/providers/claudecode.png', title: 'Claude Code', sub: 'AI AGENT' },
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
    center: { type: 'logo', src: 'assets/providers/codex.png', title: 'Codex', sub: 'AI AGENT' },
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
    title: 'Gemini CLI — AI Agent',
    sub: 'Agen coding Google di terminal — model Gemini, grounding web, MCP.',
    accent: '#3b82f6',
    center: { type: 'logo', src: 'assets/gemini.png', title: 'Gemini CLI', sub: 'AI AGENT' },
    primary: { label: 'Buka Gemini CLI', preset: 'Gemini CLI' },
    providers: [
      { label: 'Gemini', names: ['Gemini'], logo: { kind: 'gemini' }, color: '#3b82f6', note: 'Model Gemini 2.5 Pro / Flash' },
      { label: 'Google AI Studio', names: ['Google AI Studio'], logo: { kind: 'gemini' }, color: '#8b5cf6', preset: 'Google AI Studio', note: 'API key AI Studio' },
    ],
    modules: [
      { icon: 'terminal', label: 'TERMINAL' },
      { icon: 'file', label: 'FILE' },
      { icon: 'search', label: 'WEB SEARCH' },
      { icon: 'mcp', label: 'MCP' },
    ],
    integrations: [
      { label: 'AI Studio', logo: { kind: 'gemini' }, svcNames: ['Google AI Studio'], url: 'https://aistudio.google.com/' },
      { label: 'GitHub', logo: { kind: 'file', src: 'assets/github.svg', invert: true }, url: 'https://github.com/' },
      { label: 'Terminal', logo: { kind: 'generic', icon: 'terminal' }, url: 'https://github.com/google-gemini/gemini-cli' },
      { label: 'Docs', logo: { kind: 'generic', icon: 'doc' }, url: 'https://github.com/google-gemini/gemini-cli' },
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
    center: { type: 'logo', src: 'assets/providers/antigravity.png', title: 'Antigravity', sub: 'AI AGENT' },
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
];
window.agentById = function (id) {
  return window.AGENTS.find((a) => a.id === id) || null;
};
