/* Preset Tambah Layanan (v1.1.26, +2 di v1.1.28, +10 di v1.1.34) — 50 provider dari screenshot Providers MAAM + Top 20 AI / Top 20 AI Agent.
 * SATU sumber data: nama, grup, URL resmi, slug Simple Icons, dan
 * logo lokal (renderer/assets/providers/ — v1.1.28, SEMUA preset
 * berlogo asli: 16 dari Simple Icons, 17 dari situs resmi provider,
 * OpenAI dari glyph resmi yang sudah ada di logos.js).
 * slug: null = TIDAK ada logo Simple Icons — logonya dari aset lokal.
 * Kategori preset selalu AI.
 * Data ini disalin dari ~/workspace/akunhub-preset-providers.json
 * (katalog terverifikasi 2026-12-10). Jangan edit manual per nama di
 * tempat lain — ubah di sini, sisanya mengikuti. */
'use strict';

window.PRESET_SECTIONS = ['OAuth', 'Tanpa Biaya', 'API Key', 'Kompatibel API Key'];

window.PRESET_PROVIDERS = [
  { name: "Claude Code", section: "OAuth", url: "https://claude.com/product/claude-code", slug: "claudecode", logo: "claudecode.png" },
  { name: "Antigravity", section: "OAuth", url: "https://antigravity.google/", slug: null, logo: "antigravity.png" },
  { name: "OpenAI Codex", section: "OAuth", url: "https://openai.com/codex/", slug: null, logo: "codex.png" },
  { name: "GitHub Copilot", section: "OAuth", url: "https://github.com/features/copilot", slug: "githubcopilot", logo: "githubcopilot.svg" },
  { name: "Cursor IDE", section: "OAuth", url: "https://cursor.com/", slug: "cursor", logo: "cursor.svg" },
  { name: "Kilo Code", section: "OAuth", url: "https://kilocode.ai/", slug: null, logo: "kilocode.png" },
  { name: "Cline", section: "OAuth", url: "https://cline.bot/", slug: "cline", logo: "cline.svg" },
  { name: "Devin", section: "OAuth", url: "https://devin.ai/", slug: null, logo: "devin.svg" },
  { name: "Windsurf", section: "OAuth", url: "https://windsurf.com/", slug: "windsurf", logo: "windsurf.svg" },
  { name: "Replit Agent", section: "OAuth", url: "https://replit.com/", slug: "replit", logo: "replit.svg" },
  { name: "iFlow AI", section: "Tanpa Biaya", url: "https://www.iflow.cn/", slug: null, logo: "iflow.png" },
  { name: "Qwen Code", section: "Tanpa Biaya", url: "https://qwen.ai/", slug: "qwen", logo: "qwen.svg" },
  { name: "Gemini CLI", section: "Tanpa Biaya", url: "https://github.com/google-gemini/gemini-cli", slug: "googlegemini", logo: "googlegemini.png" },
  { name: "Kiro AI", section: "Tanpa Biaya", url: "https://kiro.dev/", slug: null, logo: "kiro.png" },
  { name: "Microsoft Copilot", section: "Tanpa Biaya", url: "https://copilot.microsoft.com/", slug: null, logo: "microsoft-copilot.svg" },
  { name: "Inflection Pi", section: "Tanpa Biaya", url: "https://pi.ai/", slug: null, logo: "pi.png" },
  { name: "OpenRouter", section: "API Key", url: "https://openrouter.ai/", slug: "openrouter", logo: "openrouter.svg" },
  { name: "GLM Coding", section: "API Key", url: "https://www.bigmodel.cn/", slug: null, logo: "glm.png" },
  { name: "GLM (China)", section: "API Key", url: "https://open.bigmodel.cn/", slug: null, logo: "glm.png" },
  { name: "Kimi", section: "API Key", url: "https://www.kimi.com/", slug: "kimi", logo: "kimi.svg" },
  { name: "Minimax Coding", section: "API Key", url: "https://www.minimax.io/", slug: "minimax", logo: "minimax.svg" },
  { name: "Minimax (China)", section: "API Key", url: "https://platform.minimax.cn/", slug: "minimax", logo: "minimax.svg" },
  { name: "DeepSeek", section: "API Key", url: "https://platform.deepseek.com/", slug: "deepseek", logo: "deepseek.svg" },
  { name: "Alibaba", section: "API Key", url: "https://bailian.console.aliyun.com/", slug: "alibabacloud", logo: "alibabacloud.svg" },
  { name: "Alibaba Intl", section: "API Key", url: "https://modelstudio.console.alibabacloud.com/", slug: "alibabacloud", logo: "alibabacloud.svg" },
  { name: "Anthropic", section: "API Key", url: "https://console.anthropic.com/", slug: "anthropic", logo: "anthropic.svg" },
  { name: "OpenAI", section: "API Key", url: "https://platform.openai.com/", slug: null, logo: "openai.svg" },
  { name: "Google AI Studio", section: "API Key", url: "https://aistudio.google.com/", slug: "googlegemini", logo: "googlegemini.png" },
  { name: "Groq", section: "API Key", url: "https://console.groq.com/", slug: null, logo: "groq.png" },
  { name: "xAI (Grok)", section: "API Key", url: "https://console.x.ai/", slug: null, logo: "xai.svg" },
  { name: "Mistral", section: "API Key", url: "https://console.mistral.ai/", slug: "mistralai", logo: "mistralai.svg" },
  { name: "Perplexity", section: "API Key", url: "https://www.perplexity.ai/", slug: "perplexity", logo: "perplexity.svg" },
  { name: "Together AI", section: "API Key", url: "https://api.together.ai/", slug: null, logo: "together.png" },
  { name: "Fireworks AI", section: "API Key", url: "https://fireworks.ai/", slug: null, logo: "fireworks.png" },
  { name: "Cerebras", section: "API Key", url: "https://cloud.cerebras.ai/", slug: null, logo: "cerebras.png" },
  { name: "Cohere", section: "API Key", url: "https://dashboard.cohere.com/", slug: null, logo: "cohere.png" },
  { name: "NVIDIA NIM", section: "API Key", url: "https://build.nvidia.com/", slug: "nvidia", logo: "nvidia.svg" },
  { name: "Nebius AI", section: "API Key", url: "https://nebius.com/", slug: null, logo: "nebius.png" },
  { name: "SiliconFlow", section: "API Key", url: "https://www.siliconflow.cn/", slug: null, logo: "siliconflow.png" },
  { name: "Hyperbolic", section: "API Key", url: "https://hyperbolic.xyz/", slug: null, logo: "hyperbolic.png" },
  { name: "Deepgram", section: "API Key", url: "https://console.deepgram.com/", slug: "deepgram", logo: "deepgram.svg" },
  { name: "AssemblyAI", section: "API Key", url: "https://www.assemblyai.com/", slug: null, logo: "assemblyai.png" },
  { name: "NanoBanana", section: "API Key", url: "https://aistudio.google.com/", slug: "googlegemini", logo: "googlegemini.png" },
  { name: "Chutes AI", section: "API Key", url: "https://chutes.ai/", slug: null, logo: "chutes.png" },
  { name: "Llama", section: "API Key", url: "https://www.llama.com/", slug: null, logo: "llama.png" },
  { name: "Yi", section: "API Key", url: "https://platform.01.ai/", slug: null, logo: "yi.svg" },
  { name: "ERNIE", section: "API Key", url: "https://qianfan.cloud.baidu.com/", slug: "baidu", logo: "baidu.svg" },
  { name: "Amazon Nova", section: "API Key", url: "https://aws.amazon.com/nova/", slug: null, logo: "amazon.svg" },
  { name: "AI21 Jamba", section: "API Key", url: "https://studio.ai21.com/", slug: null, logo: "ai21.svg" },
  { name: "Alibaba Chat", section: "Kompatibel API Key", url: "https://www.alibabacloud.com/", slug: "alibabacloud", logo: "alibabacloud.svg" },
];

/* Id stabil per preset, dari NAMA (bukan slug): dua preset bisa berbagi
 * slug logo yang sama (cth. Google AI Studio & NanoBanana sama-sama
 * pakai logo Gemini), tapi namanya selalu beda — jadi id tidak bentrok. */
function presetServiceId(name) {
  return 'custom-' + String(name || '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
}
window.presetServiceId = presetServiceId;
