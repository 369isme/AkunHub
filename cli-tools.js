'use strict';
/* CLI Tools fungsional (v1.1.39): katalog otoritatif di main process.
 * Renderer hanya mengirim NAMA tool — perintah tidak pernah datang dari
 * renderer. Deteksi = jalankan "<bin> --version" beneran. Install/run =
 * terminal yang TERLIHAT, hanya setelah persetujuan eksplisit user di UI
 * (perintah persis ditampilkan sebelum persetujuan). */
const { spawn, execFile } = require('node:child_process');
const fs = require('node:fs');

const CLI_CATALOG = [
  { name: 'Claude Code', bin: 'claude', install: 'npm install -g @anthropic-ai/claude-code', docs: 'https://code.claude.com/docs/en/overview', promptArgs: ['-p'], router: 'anthropic' },
  { name: 'OpenAI Codex', bin: 'codex', install: 'npm install -g @openai/codex', docs: 'https://developers.openai.com/codex/', promptArgs: ['exec'], router: 'openai' },
  { name: 'Gemini CLI', bin: 'gemini', install: 'npm install -g @google/gemini-cli', docs: 'https://geminicli.com/docs/', promptArgs: ['-p'] },
  { name: 'Qwen Code', bin: 'qwen', install: 'npm install -g @qwen-code/qwen-code', docs: 'https://github.com/QwenLM/qwen-code', promptArgs: ['-p'] },
  { name: 'Kilo Code', bin: null, install: '', docs: 'https://kilocode.ai/docs', note: 'Ekstensi VS Code — pasang dari Marketplace VS Code (cari "Kilo Code").' },
  { name: 'Cline', bin: null, install: '', docs: 'https://docs.cline.bot/', note: 'Ekstensi VS Code — pasang dari Marketplace VS Code (cari "Cline").' },
  { name: 'OpenCode', bin: 'opencode', install: 'npm install -g opencode-ai', docs: 'https://opencode.ai/docs/', promptArgs: ['run'] },
  { name: 'Aider', bin: 'aider', install: 'powershell -ExecutionPolicy ByPass -c "irm https://aider.chat/install.ps1 | iex"', installPosix: 'curl -LsSf https://aider.chat/install.sh | sh', docs: 'https://aider.chat/docs/install.html' },
  { name: 'OpenClaw', bin: 'openclaw', install: 'curl -fsSL https://openclaw.ai/install.sh | bash', docs: 'https://openclaw.ai/' },
  { name: 'Hermes Agent', bin: 'hermes', install: 'curl -fsSL https://raw.githubusercontent.com/NousResearch/hermes-agent/main/scripts/install.sh | bash', docs: 'https://hermesagents.net/' },
  { name: 'Open Interpreter', bin: 'interpreter', install: 'curl -fsSL https://www.openinterpreter.com/install | sh', docs: 'https://docs.openinterpreter.com/' },
  { name: 'Browser Use', bin: 'browser-use', install: 'pip install browser-use', docs: 'https://docs.browser-use.com/' },
  { name: 'OpenHands', bin: 'openhands', install: 'pip install openhands-ai', docs: 'https://docs.all-hands.dev/' },
  { name: 'CrewAI', bin: 'crewai', install: 'pip install crewai', docs: 'https://docs.crewai.com/' },
  { name: 'AutoGen', bin: null, install: 'pip install -U "autogen-agentchat" "autogen-ext[openai]"', docs: 'https://microsoft.github.io/autogen/', note: 'Framework Python (library) — tidak ada perintah CLI tunggal untuk dideteksi/dijalankan.' },
  { name: 'LangGraph', bin: 'langgraph', install: 'pip install -U langgraph', docs: 'https://langchain-ai.github.io/langgraph/' },
  { name: 'AutoGPT', bin: null, install: 'docker pull significantgravitas/autogpt:latest', docs: 'https://agpt.co/docs/platform/self-hosting/single-container.md', note: 'Jalan sebagai container Docker — setup lengkap di dokumentasi resminya.' },
];
function toolByName(name) { return CLI_CATALOG.find((c) => c.name === name) || null; }
function installCommand(tool, platform) {
  if (!tool) return '';
  if (platform !== 'win32' && tool.installPosix) return tool.installPosix;
  return tool.install || '';
}
function detectTool(tool, env) {
  return new Promise((resolve) => {
    if (!tool || !tool.bin) { resolve({ name: tool ? tool.name : '', status: 'unknown', version: '', error: tool && tool.note ? tool.note : 'Tidak ada perintah CLI untuk dideteksi.' }); return; }
    const done = (status, version, error) => resolve({ name: tool.name, status, version: version || '', error: error || '' });
    const opts = { timeout: 6000, env: env || process.env, windowsHide: true };
    const cb = (err, stdout, stderr) => {
      const out = String(stdout || stderr || '').trim().split(/\r?\n/)[0].slice(0, 120);
      if (!err) { done('installed', out || '(versi tidak terbaca)'); return; }
      if (err.code === 'ENOENT' || /not recognized|not found|no such file/i.test(String(stderr || err.message))) { done('missing', '', 'Perintah "' + tool.bin + '" tidak ditemukan di PATH.'); return; }
      if (out) { done('installed', out); return; }
      done('unknown', '', 'Tidak bisa dicek: ' + String(err.message || err).slice(0, 160));
    };
    try {
      if (process.platform === 'win32') execFile('cmd.exe', ['/d', '/s', '/c', '"' + tool.bin + '" --version'], opts, cb);
      else execFile(tool.bin, ['--version'], opts, cb);
    } catch (e) { done('unknown', '', 'Tidak bisa dicek: ' + e.message); }
  });
}
async function detectAll(env) {
  const out = [];
  for (const tool of CLI_CATALOG) out.push(await detectTool(tool, env));
  return out;
}
/* Buka terminal yang terlihat menjalankan perintah shell persis.
 * Env tambahan (mis. router) diwariskan lewat proses terminal —
 * token tidak pernah ditulis di baris perintah yang terlihat. */
function openVisibleTerminal(command, cwd, extraEnv) {
  const env = { ...process.env, ...(extraEnv || {}) };
  const workdir = cwd && fs.existsSync(cwd) ? cwd : undefined;
  try {
    if (process.platform === 'win32') {
      const child = spawn('cmd.exe', ['/c', 'start', 'AkunHub CLI', 'cmd.exe', '/k', command], { cwd: workdir, env, detached: true, windowsHide: false });
      child.unref();
      return { ok: true, terminal: 'Windows Command Prompt' };
    }
    if (process.platform === 'darwin') {
      const script = 'tell application "Terminal" to do script ' + JSON.stringify((workdir ? 'cd ' + JSON.stringify(workdir) + ' && ' : '') + command);
      const child = spawn('osascript', ['-e', script], { env, detached: true });
      child.unref();
      return { ok: true, terminal: 'Terminal (macOS)' };
    }
    const candidates = [
      ['x-terminal-emulator', ['-e', 'bash', '-lc', command + '; exec bash']],
      ['gnome-terminal', ['--', 'bash', '-lc', command + '; exec bash']],
      ['konsole', ['-e', 'bash', '-lc', command + '; exec bash']],
      ['xterm', ['-e', 'bash', '-lc', command + '; exec bash']],
    ];
    for (const [bin, args] of candidates) {
      const found = (env.PATH || '').split(':').some((d) => { try { return d && fs.existsSync(d + '/' + bin); } catch (e) { return false; } });
      if (found) { const child = spawn(bin, args, { cwd: workdir, env, detached: true }); child.unref(); return { ok: true, terminal: bin }; }
    }
    return { ok: false, error: 'Terminal tidak ditemukan di komputer ini. Salin perintahnya dan jalankan di terminal kamu sendiri.' };
  } catch (e) {
    return { ok: false, error: 'Gagal membuka terminal: ' + e.message };
  }
}
/* Jalankan CLI mode prompt non-interaktif (Group Room agent) — hanya
 * allowlist promptArgs, tanpa shell, cwd wajib folder pilihan user. */
function runPrompt(tool, prompt, cwd, extraEnv, timeoutMs) {
  return new Promise((resolve) => {
    if (!tool || !tool.bin || !tool.promptArgs) { resolve({ ok: false, error: 'Tool ini tidak punya mode prompt non-interaktif yang aman untuk Group Room.' }); return; }
    if (!cwd || !fs.existsSync(cwd)) { resolve({ ok: false, error: 'Folder proyek belum dipilih untuk agent CLI.' }); return; }
    const args = [...tool.promptArgs, String(prompt || '').slice(0, 20000)];
    const opts = { cwd, env: { ...process.env, ...(extraEnv || {}) }, timeout: timeoutMs || 180000, windowsHide: true, maxBuffer: 1024 * 1024 };
    const cb = (err, stdout, stderr) => {
      const out = String(stdout || '').trim();
      if (out) { resolve({ ok: true, text: out.slice(0, 30000) }); return; }
      resolve({ ok: false, error: (err && err.code === 'ENOENT') ? 'Perintah "' + tool.bin + '" tidak ditemukan — tool belum terpasang.' : 'CLI tidak menghasilkan output: ' + String(stderr || (err && err.message) || '').slice(0, 300) });
    };
    try {
      if (process.platform === 'win32') {
        const quoted = args.map((a) => '"' + String(a).replace(/"/g, '\\"') + '"').join(' ');
        execFile('cmd.exe', ['/d', '/s', '/c', '"' + tool.bin + '" ' + quoted], opts, cb);
      } else execFile(tool.bin, args, opts, cb);
    } catch (e) { resolve({ ok: false, error: e.message }); }
  });
}
module.exports = { CLI_CATALOG, toolByName, installCommand, detectTool, detectAll, openVisibleTerminal, runPrompt };
