/* Katalog layanan AkunHub — Windows.
 * Urutan dan URL mengikuti prototipe web yang sudah disetujui user:
 * Media Sosial: YouTube, Instagram, Threads, Facebook, TikTok (setelah Facebook).
 * Akun: Gmail, Outlook, Proton Mail, Shopee, Chrome (paling bawah, setelah Shopee).
 * Chrome memakai URL umum https://www.google.com/chrome/ dan logo Chrome
 * umum full-colour (lihat logos.js), bukan varian lain.
 * Tiap layanan: maksimal 100 akun. */
'use strict';

window.SERVICES = [
  { id: 'muse', tab: 'ai', name: 'Muse AI', url: 'https://muse.ai' },
  { id: 'flow', tab: 'ai', name: 'Flow', url: 'https://labs.google/fx/tools/flow' },
  { id: 'suno', tab: 'ai', name: 'Suno', url: 'https://suno.com' },
  { id: 'elevenlabs', tab: 'ai', name: 'ElevenLabs', url: 'https://elevenlabs.io' },
  { id: 'claude', tab: 'ai', name: 'Claude', url: 'https://claude.ai' },
  { id: 'chatgpt', tab: 'ai', name: 'ChatGPT', url: 'https://chatgpt.com' },
  { id: 'gemini', tab: 'ai', name: 'Gemini', url: 'https://gemini.google.com' },
  { id: 'dola', tab: 'ai', name: 'Dola', url: 'https://www.dola.com' },
  { id: 'manus', tab: 'ai', name: 'Cue by Manus', url: 'https://manus.im' },
  { id: 'n8n', tab: 'ai', name: 'n8n', url: 'https://app.n8n.cloud' },
  { id: 'youtube', tab: 'sosial', name: 'YouTube', url: 'https://www.youtube.com' },
  { id: 'instagram', tab: 'sosial', name: 'Instagram', url: 'https://www.instagram.com' },
  { id: 'threads', tab: 'sosial', name: 'Threads', url: 'https://www.threads.net' },
  { id: 'facebook', tab: 'sosial', name: 'Facebook', url: 'https://www.facebook.com' },
  { id: 'tiktok', tab: 'sosial', name: 'TikTok', url: 'https://www.tiktok.com' },
  { id: 'gmail', tab: 'akun', name: 'Gmail', url: 'https://mail.google.com/mail/u/0/#inbox' },
  { id: 'outlook', tab: 'akun', name: 'Outlook', url: 'https://outlook.live.com' },
  { id: 'proton', tab: 'akun', name: 'Proton Mail', url: 'https://mail.proton.me' },
  { id: 'shopee', tab: 'akun', name: 'Shopee', url: 'https://shopee.co.id' },
  { id: 'chrome', tab: 'akun', name: 'Chrome', url: 'https://www.google.com/chrome/' },
];

window.MAX_ACCOUNTS = 100;

/* Akun awal: 11 akun Muse AI, sesuai screenshot user.
 * id stabil (muse-01..muse-11) — id inilah yang menentukan partition,
 * jadi jangan diubah setelah akun dibuat. */
window.SEED_ACCOUNTS = Array.from({ length: 11 }, (_, i) => ({
  id: `muse-${String(i + 1).padStart(2, '0')}`,
  serviceId: 'muse',
  name: `${i + 1} Muse AI`,
  email: '',
  note: '',
  fav: false,
  lastOpened: '',
  createdAt: '2026-12-08T00:00:00.000Z',
}));
