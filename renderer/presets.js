/* Preset Tambah Layanan (v1.1.26) — 38 provider dari video MAAM.
 * SATU sumber data: nama, grup, URL resmi, dan slug Simple Icons
 * HANYA kalau sudah terverifikasi ada (slugStatus 200 saat katalog dibuat).
 * slug: null = TIDAK ada logo Simple Icons — tampil ubin huruf awal,
 * jangan ditebak URL logonya. Kategori preset selalu AI.
 * Data ini disalin dari ~/workspace/akunhub-preset-providers.json
 * (katalog terverifikasi 2026-12-10). Jangan edit manual per nama di
 * tempat lain — ubah di sini, sisanya mengikuti. */
'use strict';

window.PRESET_SECTIONS = ['OAuth', 'Gratis', 'API Key', 'Kompatibel API Key'];

window.PRESET_PROVIDERS = [
  { name: "Claude Code", section: "OAuth", url: "https://claude.com/product/claude-code", slug: "claudecode" },
  { name: "Antigravity", section: "OAuth", url: "https://antigravity.google/", slug: null },
  { name: "OpenAI Codex", section: "OAuth", url: "https://openai.com/codex/", slug: null },
  { name: "GitHub Copilot", section: "OAuth", url: "https://github.com/features/copilot", slug: "githubcopilot" },
  { name: "Cursor IDE", section: "OAuth", url: "https://cursor.com/", slug: "cursor" },
  { name: "Kilo Code", section: "OAuth", url: "https://kilocode.ai/", slug: null },
  { name: "Cline", section: "OAuth", url: "https://cline.bot/", slug: "cline" },
  { name: "iFlow AI", section: "Gratis", url: "https://www.iflow.cn/", slug: null },
  { name: "Qwen Code", section: "Gratis", url: "https://qwen.ai/", slug: "qwen" },
  { name: "Gemini CLI", section: "Gratis", url: "https://github.com/google-gemini/gemini-cli", slug: "googlegemini" },
  { name: "Kiro AI", section: "Gratis", url: "https://kiro.dev/", slug: null },
  { name: "OpenRouter", section: "API Key", url: "https://openrouter.ai/", slug: "openrouter" },
  { name: "GLM Coding", section: "API Key", url: "https://www.bigmodel.cn/", slug: null },
  { name: "GLM (China)", section: "API Key", url: "https://open.bigmodel.cn/", slug: null },
  { name: "Kimi", section: "API Key", url: "https://www.kimi.com/", slug: "kimi" },
  { name: "Minimax Coding", section: "API Key", url: "https://www.minimax.io/", slug: "minimax" },
  { name: "DeepSeek", section: "API Key", url: "https://platform.deepseek.com/", slug: "deepseek" },
  { name: "Alibaba Intl", section: "API Key", url: "https://modelstudio.console.alibabacloud.com/", slug: "alibabacloud" },
  { name: "Anthropic", section: "API Key", url: "https://console.anthropic.com/", slug: "anthropic" },
  { name: "OpenAI", section: "API Key", url: "https://platform.openai.com/", slug: null },
  { name: "Google AI Studio", section: "API Key", url: "https://aistudio.google.com/", slug: "googlegemini" },
  { name: "Groq", section: "API Key", url: "https://console.groq.com/", slug: null },
  { name: "xAI (Grok)", section: "API Key", url: "https://console.x.ai/", slug: null },
  { name: "Mistral", section: "API Key", url: "https://console.mistral.ai/", slug: "mistralai" },
  { name: "Perplexity", section: "API Key", url: "https://www.perplexity.ai/", slug: "perplexity" },
  { name: "Together AI", section: "API Key", url: "https://api.together.ai/", slug: null },
  { name: "Fireworks AI", section: "API Key", url: "https://fireworks.ai/", slug: null },
  { name: "Cerebras", section: "API Key", url: "https://cloud.cerebras.ai/", slug: null },
  { name: "Cohere", section: "API Key", url: "https://dashboard.cohere.com/", slug: null },
  { name: "NVIDIA NIM", section: "API Key", url: "https://build.nvidia.com/", slug: "nvidia" },
  { name: "Nebius AI", section: "API Key", url: "https://nebius.com/", slug: null },
  { name: "SiliconFlow", section: "API Key", url: "https://www.siliconflow.cn/", slug: null },
  { name: "Hyperbolic", section: "API Key", url: "https://hyperbolic.xyz/", slug: null },
  { name: "Deepgram", section: "API Key", url: "https://console.deepgram.com/", slug: "deepgram" },
  { name: "AssemblyAI", section: "API Key", url: "https://www.assemblyai.com/", slug: null },
  { name: "NanoBanana", section: "API Key", url: "https://aistudio.google.com/", slug: "googlegemini" },
  { name: "Chutes AI", section: "API Key", url: "https://chutes.ai/", slug: null },
  { name: "Alibaba Chat", section: "Kompatibel API Key", url: "https://www.alibabacloud.com/", slug: "alibabacloud" },
];

/* Id stabil per preset, dari NAMA (bukan slug): dua preset bisa berbagi
 * slug logo yang sama (cth. Google AI Studio & NanoBanana sama-sama
 * pakai logo Gemini), tapi namanya selalu beda — jadi id tidak bentrok. */
function presetServiceId(name) {
  return 'custom-' + String(name || '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
}
window.presetServiceId = presetServiceId;
