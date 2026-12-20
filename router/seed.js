// seed.js — Config awal router dari 50 preset provider AkunHub (v1.1.35,
// disinkronkan ulang dengan daftar preset pasca-v1.1.34: 30 didukung,
// 20 jujur tidak didukung dengan alasan yang jelas).
//
// Sumber data: renderer/presets.js (nama, seksi, URL resmi) +
// PROVIDER_ENDPOINTS di renderer/renderer.js (base URL API).
//
// ATURAN JUJUR yang dipakai seed ini:
//  - format 'openai-compatible' / 'anthropic-compatible' HANYA untuk
//    provider yang memang memakai format itu. Router v1.1.35 TIDAK
//    menerjemahkan format Gemini (v1beta) atau API suara — provider
//    seperti itu ditandai supported:false dengan alasan yang jelas,
//    BUKAN dimasukkan lalu gagal diam-diam.
//  - models: [] (kosong) — daftar model TIDAK dikarang. Model diisi
//    dari jawaban nyata GET {baseUrl}/models saat user menekan
//    "Hubungkan" dengan API key (lihat server.js: upstreamGetModels).
//  - enabled: false — tidak ada provider yang aktif sebelum user
//    menghubungkan API key-nya sendiri. Tanpa key, router tidak bisa
//    mengirim permintaan nyata ke provider itu.
//  - OAuth/CLI (Claude Code, Codex, dsb.) TIDAK PUNYA jalur API key di
//    v1.1.35 — login OAuth adalah tahap berikutnya. Kartunya harus
//    berstatus jujur "Belum dihubungkan (OAuth — tahap berikutnya)".

'use strict';

// format: 'openai-compatible' | 'anthropic-compatible' | 'gemini'
//         | 'speech' | 'oauth' | 'free-cli' | 'aws-sigv4'
const SEED = [
  // --- OAuth / CLI tools: tidak ada jalur API key di v1.1.35 ---
  { name: 'Claude Code', section: 'OAuth', url: 'https://claude.com/product/claude-code', baseUrl: '', format: 'oauth', supported: false, supportNote: 'Login OAuth (Claude Pro/Max) — tahap berikutnya setelah API key stabil.' },
  { name: 'Antigravity', section: 'OAuth', url: 'https://antigravity.google/', baseUrl: '', format: 'oauth', supported: false, supportNote: 'Login OAuth (akun Google/Gemini) — tahap berikutnya.' },
  { name: 'OpenAI Codex', section: 'OAuth', url: 'https://openai.com/codex/', baseUrl: '', format: 'oauth', supported: false, supportNote: 'Login OAuth (ChatGPT Plus/Pro) — tahap berikutnya. Codex CLI sendiri BISA memakai router lewat Responses API bila diarahkan ke endpoint lokal.' },
  { name: 'GitHub Copilot', section: 'OAuth', url: 'https://github.com/features/copilot', baseUrl: '', format: 'oauth', supported: false, supportNote: 'Login OAuth (GitHub) — tahap berikutnya.' },
  { name: 'Cursor IDE', section: 'OAuth', url: 'https://cursor.com/', baseUrl: '', format: 'oauth', supported: false, supportNote: 'Login OAuth (akun Cursor) — tahap berikutnya.' },
  { name: 'Kilo Code', section: 'OAuth', url: 'https://kilocode.ai/', baseUrl: '', format: 'oauth', supported: false, supportNote: 'Login OAuth (akun Kilo) — tahap berikutnya.' },
  { name: 'Cline', section: 'OAuth', url: 'https://cline.bot/', baseUrl: '', format: 'oauth', supported: false, supportNote: 'Login OAuth / API key lewat pengaturan Cline sendiri — tahap berikutnya.' },
  // --- v1.1.34: Top 20 AI Agent (OAuth, tanpa endpoint API publik) ---
  { name: 'Devin', section: 'OAuth', url: 'https://devin.ai/', baseUrl: '', format: 'oauth', supported: false, supportNote: 'Login OAuth (akun Devin) — tahap berikutnya.' },
  { name: 'Windsurf', section: 'OAuth', url: 'https://windsurf.com/', baseUrl: '', format: 'oauth', supported: false, supportNote: 'Login OAuth (akun Windsurf) — tahap berikutnya.' },
  { name: 'Replit Agent', section: 'OAuth', url: 'https://replit.com/', baseUrl: '', format: 'oauth', supported: false, supportNote: 'Login OAuth (akun Replit) — tahap berikutnya.' },
  // --- Tanpa Biaya / CLI: tidak ada endpoint API key umum ---
  { name: 'iFlow AI', section: 'Tanpa Biaya', url: 'https://www.iflow.cn/', baseUrl: '', format: 'free-cli', supported: false, supportNote: 'Belum ada endpoint API key umum yang stabil — belum didukung router.' },
  { name: 'Qwen Code', section: 'Tanpa Biaya', url: 'https://qwen.ai/', baseUrl: 'https://dashscope-intl.aliyuncs.com/compatible-mode/v1', format: 'openai-compatible', supported: true, supportNote: '' },
  { name: 'Gemini CLI', section: 'Tanpa Biaya', url: 'https://github.com/google-gemini/gemini-cli', baseUrl: '', format: 'free-cli', supported: false, supportNote: 'Login OAuth (akun Google) — tahap berikutnya. API key Google AI Studio bisa dipakai lewat provider Google AI Studio di bawah.' },
  { name: 'Kiro AI', section: 'Tanpa Biaya', url: 'https://kiro.dev/', baseUrl: '', format: 'free-cli', supported: false, supportNote: 'Belum ada endpoint API key umum yang stabil — belum didukung router.' },
  // --- v1.1.34: Top 20 AI (Tanpa Biaya, tanpa endpoint API key publik) ---
  { name: 'Microsoft Copilot', section: 'Tanpa Biaya', url: 'https://copilot.microsoft.com/', baseUrl: '', format: 'oauth', supported: false, supportNote: 'Login akun Microsoft — tidak ada endpoint API key publik.' },
  { name: 'Inflection Pi', section: 'Tanpa Biaya', url: 'https://pi.ai/', baseUrl: '', format: 'oauth', supported: false, supportNote: 'Login akun Pi — tidak ada endpoint API key publik.' },
  // --- API Key: format OpenAI-compatible ---
  { name: 'OpenRouter', section: 'API Key', url: 'https://openrouter.ai/', baseUrl: 'https://openrouter.ai/api/v1', format: 'openai-compatible', supported: true, supportNote: '' },
  { name: 'GLM Coding', section: 'API Key', url: 'https://www.bigmodel.cn/', baseUrl: 'https://open.bigmodel.cn/api/paas/v4', format: 'openai-compatible', supported: true, supportNote: '' },
  { name: 'GLM (China)', section: 'API Key', url: 'https://open.bigmodel.cn/', baseUrl: 'https://open.bigmodel.cn/api/paas/v4', format: 'openai-compatible', supported: true, supportNote: '' },
  { name: 'Kimi', section: 'API Key', url: 'https://www.kimi.com/', baseUrl: 'https://api.moonshot.ai/v1', format: 'openai-compatible', supported: true, supportNote: '' },
  { name: 'Minimax Coding', section: 'API Key', url: 'https://www.minimax.io/', baseUrl: 'https://api.minimax.chat/v1', format: 'openai-compatible', supported: true, supportNote: '' },
  { name: 'Minimax (China)', section: 'API Key', url: 'https://platform.minimax.cn/', baseUrl: 'https://api.minimax.chat/v1', format: 'openai-compatible', supported: true, supportNote: '' },
  { name: 'DeepSeek', section: 'API Key', url: 'https://platform.deepseek.com/', baseUrl: 'https://api.deepseek.com/v1', format: 'openai-compatible', supported: true, supportNote: '' },
  { name: 'Alibaba', section: 'API Key', url: 'https://bailian.console.aliyun.com/', baseUrl: 'https://dashscope.aliyuncs.com/compatible-mode/v1', format: 'openai-compatible', supported: true, supportNote: '' },
  { name: 'Alibaba Intl', section: 'API Key', url: 'https://modelstudio.console.alibabacloud.com/', baseUrl: 'https://dashscope-intl.aliyuncs.com/compatible-mode/v1', format: 'openai-compatible', supported: true, supportNote: '' },
  { name: 'Anthropic', section: 'API Key', url: 'https://console.anthropic.com/', baseUrl: 'https://api.anthropic.com/v1', format: 'anthropic-compatible', supported: true, supportNote: '' },
  { name: 'OpenAI', section: 'API Key', url: 'https://platform.openai.com/', baseUrl: 'https://api.openai.com/v1', format: 'openai-compatible', supported: true, supportNote: '' },
  { name: 'Google AI Studio', section: 'API Key', url: 'https://aistudio.google.com/', baseUrl: 'https://generativelanguage.googleapis.com/v1beta', format: 'gemini', supported: false, supportNote: 'API Gemini (v1beta) formatnya bukan OpenAI/Anthropic — router v1.1.35 belum menerjemahkannya. Dukungan Gemini adalah pekerjaan lanjutan.' },
  { name: 'Groq', section: 'API Key', url: 'https://console.groq.com/', baseUrl: 'https://api.groq.com/openai/v1', format: 'openai-compatible', supported: true, supportNote: '' },
  { name: 'xAI (Grok)', section: 'API Key', url: 'https://console.x.ai/', baseUrl: 'https://api.x.ai/v1', format: 'openai-compatible', supported: true, supportNote: '' },
  { name: 'Mistral', section: 'API Key', url: 'https://console.mistral.ai/', baseUrl: 'https://api.mistral.ai/v1', format: 'openai-compatible', supported: true, supportNote: '' },
  { name: 'Perplexity', section: 'API Key', url: 'https://www.perplexity.ai/', baseUrl: 'https://api.perplexity.ai', format: 'openai-compatible', supported: true, supportNote: '' },
  { name: 'Together AI', section: 'API Key', url: 'https://api.together.ai/', baseUrl: 'https://api.together.xyz/v1', format: 'openai-compatible', supported: true, supportNote: '' },
  { name: 'Fireworks AI', section: 'API Key', url: 'https://fireworks.ai/', baseUrl: 'https://api.fireworks.ai/inference/v1', format: 'openai-compatible', supported: true, supportNote: '' },
  { name: 'Cerebras', section: 'API Key', url: 'https://cloud.cerebras.ai/', baseUrl: 'https://api.cerebras.ai/v1', format: 'openai-compatible', supported: true, supportNote: '' },
  { name: 'Cohere', section: 'API Key', url: 'https://dashboard.cohere.com/', baseUrl: 'https://api.cohere.com/v1', format: 'openai-compatible', supported: true, supportNote: '' },
  { name: 'NVIDIA NIM', section: 'API Key', url: 'https://build.nvidia.com/', baseUrl: 'https://integrate.api.nvidia.com/v1', format: 'openai-compatible', supported: true, supportNote: '' },
  { name: 'Nebius AI', section: 'API Key', url: 'https://nebius.com/', baseUrl: 'https://api.studio.nebius.com/v1', format: 'openai-compatible', supported: true, supportNote: '' },
  { name: 'SiliconFlow', section: 'API Key', url: 'https://www.siliconflow.cn/', baseUrl: 'https://api.siliconflow.cn/v1', format: 'openai-compatible', supported: true, supportNote: '' },
  { name: 'Hyperbolic', section: 'API Key', url: 'https://hyperbolic.xyz/', baseUrl: 'https://api.hyperbolic.xyz/v1', format: 'openai-compatible', supported: true, supportNote: '' },
  { name: 'Deepgram', section: 'API Key', url: 'https://console.deepgram.com/', baseUrl: 'https://api.deepgram.com/v1', format: 'speech', supported: false, supportNote: 'API suara (speech-to-text), bukan chat — router hanya meneruskan permintaan chat/completions.' },
  { name: 'AssemblyAI', section: 'API Key', url: 'https://www.assemblyai.com/', baseUrl: 'https://api.assemblyai.com/v2', format: 'speech', supported: false, supportNote: 'API suara (transkripsi), bukan chat — router hanya meneruskan permintaan chat/completions.' },
  { name: 'NanoBanana', section: 'API Key', url: 'https://aistudio.google.com/', baseUrl: 'https://generativelanguage.googleapis.com/v1beta', format: 'gemini', supported: false, supportNote: 'API Gemini (v1beta) formatnya bukan OpenAI/Anthropic — router v1.1.35 belum menerjemahkannya.' },
  { name: 'Chutes AI', section: 'API Key', url: 'https://chutes.ai/', baseUrl: 'https://llm.chutes.ai/v1', format: 'openai-compatible', supported: true, supportNote: '' },
  // --- v1.1.34: Top 20 AI (API Key) ---
  { name: 'Llama', section: 'API Key', url: 'https://www.llama.com/', baseUrl: 'https://api.llama.com/v1', format: 'openai-compatible', supported: true, supportNote: '' },
  { name: 'Yi', section: 'API Key', url: 'https://platform.01.ai/', baseUrl: 'https://api.01.ai/v1', format: 'openai-compatible', supported: true, supportNote: '' },
  { name: 'ERNIE', section: 'API Key', url: 'https://qianfan.cloud.baidu.com/', baseUrl: 'https://qianfan.baidubce.com/v2', format: 'openai-compatible', supported: true, supportNote: '' },
  { name: 'Amazon Nova', section: 'API Key', url: 'https://aws.amazon.com/nova/', baseUrl: 'https://bedrock-runtime.us-east-1.amazonaws.com', format: 'aws-sigv4', supported: false, supportNote: 'Butuh AWS SigV4 + region — API key biasa tidak cukup.' },
  { name: 'AI21 Jamba', section: 'API Key', url: 'https://studio.ai21.com/', baseUrl: 'https://api.ai21.com/studio/v1', format: 'openai-compatible', supported: true, supportNote: '' },
  // --- Kompatibel API Key ---
  { name: 'Alibaba Chat', section: 'Kompatibel API Key', url: 'https://www.alibabacloud.com/', baseUrl: 'https://dashscope-intl.aliyuncs.com/compatible-mode/v1', format: 'openai-compatible', supported: true, supportNote: '' },
];

// Config awal untuk disimpan ke router-providers.json:
// - provider yang supported:true masuk dengan models: [] dan enabled: false
//   (aktif hanya setelah user menghubungkan API key).
// - provider yang supported:false masuk dengan enabled: false dan alasan
//   yang jujur — UI menampilkannya, bukan menyembunyikannya.
function seedProviders() {
  return SEED.map((p) => ({
    name: p.name,
    section: p.section,
    consoleUrl: p.url,
    baseUrl: p.baseUrl,
    format: p.format,
    supported: p.supported,
    supportNote: p.supportNote,
    apiKey: '',
    models: [],
    enabled: false,
    lastStatus: null,
    lastTested: null,
  }));
}

module.exports = { SEED, seedProviders };
