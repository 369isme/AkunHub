/* AkunHub v1.5.26 — Sinkronisasi + Pengelola Sandi (brankas login).
 *
 * Modul murni Node (tanpa Electron) supaya bisa diuji langsung:
 *  - Enkripsi AES-256-GCM, kunci turunan kata sandi utama (scrypt).
 *  - File brankas / file sinkron TIDAK PERNAH plaintext: yang terbaca
 *    dari luar hanya metadata format + cap waktu, isinya ciphertext.
 *  - Kata sandi utama salah = dekripsi gagal (tag GCM tidak cocok),
 *    tidak ada jalan pintas.
 *  - Parser CSV ekspor Chrome Password Manager (name,url,username,
 *    password) — dibaca lokal saja, tidak diunggah ke mana pun.
 *  - Pencocokan entri ke akun/layanan AkunHub mana pun (Shopee, X,
 *    Instagram, Facebook, Threads, TikTok, YouTube, Gmail, Outlook,
 *    Proton, semua AI/AI agent/n8n, layanan tambahan user).
 *
 * Jujur batasnya: password Gmail/Google tidak bisa diambil otomatis
 * dari Google/Chrome, dan sesi/cookie login tidak dipindah antar
 * perangkat. Yang disinkronkan: daftar akun + pengaturan + login
 * tersimpan (terenkripsi). Di perangkat lain user login sekali lagi,
 * dibantu isi otomatis dari brankas.
 */
'use strict';

const crypto = require('node:crypto');

const FORMAT = 'akunhub-sinkronisasi';
const FORMAT_VERSION = 1;
const SCRYPT = { N: 16384, r: 8, p: 1, keylen: 32, maxmem: 64 * 1024 * 1024 };

function deriveKey(masterPassword, salt) {
  return crypto.scryptSync(String(masterPassword), salt, SCRYPT.keylen, {
    N: SCRYPT.N, r: SCRYPT.r, p: SCRYPT.p, maxmem: SCRYPT.maxmem,
  });
}

/* Enkripsi payload JSON -> objek file terenkripsi (aman ditulis disk /
 * folder sinkron). updatedAt di luar ciphertext hanya untuk konflik
 * "versi terbaru menang" — tidak membocorkan isi apa pun. */
function encryptPayload(payload, masterPassword, updatedAt) {
  const salt = crypto.randomBytes(16);
  const iv = crypto.randomBytes(12);
  const key = deriveKey(masterPassword, salt);
  try {
    const cipher = crypto.createCipheriv('aes-256-gcm', key, iv);
    const data = Buffer.concat([cipher.update(JSON.stringify(payload), 'utf8'), cipher.final()]);
    return {
      format: FORMAT,
      version: FORMAT_VERSION,
      updatedAt: updatedAt || new Date().toISOString(),
      kdf: { name: 'scrypt', N: SCRYPT.N, r: SCRYPT.r, p: SCRYPT.p, keylen: SCRYPT.keylen, salt: salt.toString('base64') },
      cipher: { name: 'aes-256-gcm', iv: iv.toString('base64'), tag: cipher.getAuthTag().toString('base64'), data: data.toString('base64') },
    };
  } finally {
    key.fill(0);
  }
}

/* Enkripsi ulang dengan kunci yang sudah dibuka (brankas tidak
 * terkunci): salt dipertahankan supaya kunci yang sama tetap berlaku. */
function encryptPayloadWithKey(payload, key, salt, updatedAt) {
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv('aes-256-gcm', key, iv);
  const data = Buffer.concat([cipher.update(JSON.stringify(payload), 'utf8'), cipher.final()]);
  return {
    format: FORMAT,
    version: FORMAT_VERSION,
    updatedAt: updatedAt || new Date().toISOString(),
    kdf: { name: 'scrypt', N: SCRYPT.N, r: SCRYPT.r, p: SCRYPT.p, keylen: SCRYPT.keylen, salt: Buffer.from(salt).toString('base64') },
    cipher: { name: 'aes-256-gcm', iv: iv.toString('base64'), tag: cipher.getAuthTag().toString('base64'), data: data.toString('base64') },
  };
}

function isEncryptedFile(obj) {
  return !!(obj && obj.format === FORMAT && obj.kdf && obj.cipher
    && typeof obj.kdf.salt === 'string' && typeof obj.cipher.data === 'string');
}

/* Dekripsi -> { payload, key, salt }. Kata sandi salah melempar Error
 * dengan pesan jujur; pemanggil menampilkan alasan aslinya. */
function decryptPayload(fileObj, masterPassword) {
  if (!isEncryptedFile(fileObj)) {
    throw new Error('File ini bukan file sinkronisasi AkunHub yang terenkripsi.');
  }
  const salt = Buffer.from(fileObj.kdf.salt, 'base64');
  const key = deriveKey(masterPassword, salt);
  try {
    const decipher = crypto.createDecipheriv('aes-256-gcm', key, Buffer.from(fileObj.cipher.iv, 'base64'));
    decipher.setAuthTag(Buffer.from(fileObj.cipher.tag, 'base64'));
    const plain = Buffer.concat([
      decipher.update(Buffer.from(fileObj.cipher.data, 'base64')),
      decipher.final(),
    ]).toString('utf8');
    return { payload: JSON.parse(plain), key, salt };
  } catch (err) {
    key.fill(0);
    throw new Error('Kata sandi utama salah atau file rusak — tidak bisa dibuka.');
  }
}

/* ---------------- CSV ekspor Chrome Password Manager ----------------
 * Format Chrome: name,url,username,password[,note]
 * Parser menangani BOM, CRLF, field berkutip, koma & baris baru di
 * dalam kutip, dan kutip ganda (""). Password tidak pernah dicatat. */
function parseCsvRows(text) {
  const rows = [];
  let row = [];
  let field = '';
  let inQuotes = false;
  const s = String(text || '').replace(/^﻿/, '');
  for (let i = 0; i < s.length; i += 1) {
    const c = s[i];
    if (inQuotes) {
      if (c === '"') {
        if (s[i + 1] === '"') { field += '"'; i += 1; } else inQuotes = false;
      } else field += c;
    } else if (c === '"') {
      inQuotes = true;
    } else if (c === ',') {
      row.push(field); field = '';
    } else if (c === '\n' || c === '\r') {
      if (c === '\r' && s[i + 1] === '\n') i += 1;
      row.push(field); field = '';
      rows.push(row); row = [];
    } else field += c;
  }
  if (field !== '' || row.length > 0) { row.push(field); rows.push(row); }
  return rows.filter((r) => r.some((v) => String(v).trim() !== ''));
}

function parseChromeCsv(text) {
  const rows = parseCsvRows(text);
  if (rows.length < 2) return { entries: [], skipped: 0 };
  const head = rows[0].map((h) => String(h).trim().toLowerCase());
  const idx = {
    name: head.indexOf('name'),
    url: head.indexOf('url'),
    username: head.indexOf('username'),
    password: head.indexOf('password'),
  };
  if (idx.url < 0 || idx.username < 0 || idx.password < 0) {
    throw new Error('File CSV ini bukan ekspor sandi Chrome (kolom name/url/username/password tidak ketemu).');
  }
  const entries = [];
  let skipped = 0;
  for (const r of rows.slice(1)) {
    const url = String(r[idx.url] || '').trim();
    const username = String(r[idx.username] || '').trim();
    const password = String(r[idx.password] || '');
    if (!url || !username || !password) { skipped += 1; continue; }
    entries.push({
      site: String(idx.name >= 0 ? r[idx.name] || '' : '').trim(),
      url,
      username,
      gmail: /@gmail\.com$/i.test(username) || /@googlemail\.com$/i.test(username) ? username : '',
      password,
    });
  }
  return { entries, skipped };
}

/* ---------------- Pencocokan layanan & akun ---------------- */
function hostOf(url) {
  try { return new URL(String(url || '')).hostname.toLowerCase().replace(/^www\./, ''); } catch (e) { return ''; }
}

/* Domain login yang dikenal -> id layanan bawaan AkunHub. Layanan
 * tambahan user dicocokkan dari host URL layanannya sendiri. */
const HOST_SERVICE = {
  'shopee.co.id': 'shopee', 'shopee.com': 'shopee', 'seller.shopee.co.id': 'shopee',
  'x.com': 'x', 'twitter.com': 'x',
  'instagram.com': 'instagram',
  'facebook.com': 'facebook', 'fb.com': 'facebook', 'm.facebook.com': 'facebook',
  'threads.net': 'threads', 'threads.com': 'threads',
  'tiktok.com': 'tiktok',
  'youtube.com': 'youtube', 'youtu.be': 'youtube',
  'mail.google.com': 'gmail', 'accounts.google.com': 'gmail', 'myaccount.google.com': 'gmail',
  'outlook.live.com': 'outlook', 'login.live.com': 'outlook', 'outlook.office.com': 'outlook',
  'mail.proton.me': 'proton', 'account.proton.me': 'proton', 'proton.me': 'proton',
  'muse.ai': 'muse',
  'labs.google': 'flow',
  'suno.com': 'suno',
  'elevenlabs.io': 'elevenlabs',
  'claude.ai': 'claude', 'claude.com': 'claude',
  'chatgpt.com': 'chatgpt', 'chat.openai.com': 'chatgpt', 'auth.openai.com': 'chatgpt',
  'gemini.google.com': 'gemini',
  'dola.com': 'dola',
  'manus.im': 'manus',
  'app.n8n.cloud': 'n8n', 'n8n.cloud': 'n8n',
};

function serviceIdForUrl(url, services) {
  const host = hostOf(url);
  if (!host) return '';
  /* Layanan yang benar-benar ada di AkunHub (termasuk tambahan user,
   * mis. X id custom-x) menang atas peta bawaan. */
  for (const svc of services || []) {
    const sh = hostOf(svc && svc.url);
    if (sh && (host === sh || host.endsWith('.' + sh) || sh.endsWith('.' + host))) return svc.id;
  }
  if (HOST_SERVICE[host]) return HOST_SERVICE[host];
  for (const h of Object.keys(HOST_SERVICE)) {
    if (host.endsWith('.' + h)) return HOST_SERVICE[h];
  }
  return '';
}

/* Cocokkan satu entri login ke akun AkunHub: prioritas akun layanan
 * yang sama + label email sama dengan username/Gmail entri; kalau
 * tidak ada, akun mana pun yang label emailnya sama. */
function matchAccount(entry, accounts, services) {
  const serviceId = entry.serviceId || serviceIdForUrl(entry.url, services);
  const names = [entry.gmail, entry.username].map((v) => String(v || '').trim().toLowerCase()).filter(Boolean);
  const list = Array.isArray(accounts) ? accounts : [];
  let found = list.find((a) => a && a.serviceId === serviceId
    && names.includes(String(a.email || '').trim().toLowerCase()));
  if (!found && serviceId) {
    /* Satu-satunya akun layanan itu + username mirip email labelnya. */
    const same = list.filter((a) => a && a.serviceId === serviceId);
    if (same.length === 1 && names.length > 0) found = same[0];
  }
  if (!found) {
    found = list.find((a) => a && names.includes(String(a.email || '').trim().toLowerCase()));
  }
  return {
    serviceId: serviceId || (found ? found.serviceId : ''),
    accountId: found ? found.id : '',
  };
}

/* Boleh isi otomatis? Hanya domain yang cocok dengan entri/layanan
 * akun itu. Google login (accounts.google.com) boleh untuk entri
 * Gmail/Google; domain lain tidak pernah diisi. */
function autofillAllowed(entry, pageUrl, services) {
  const pageHost = hostOf(pageUrl);
  if (!pageHost || !entry) return false;
  const entryHost = hostOf(entry.url);
  if (entryHost && (pageHost === entryHost || pageHost.endsWith('.' + entryHost) || entryHost.endsWith('.' + pageHost))) return true;
  const pageService = serviceIdForUrl(pageUrl, services);
  if (pageService && entry.serviceId && pageService === entry.serviceId) return true;
  if (pageHost === 'accounts.google.com'
    && (entry.serviceId === 'gmail' || entryHost.endsWith('google.com') || /@gmail\.com$/i.test(String(entry.gmail || entry.username || '')))) return true;
  return false;
}

function publicEntry(e) {
  return {
    id: e.id,
    accountId: e.accountId || '',
    serviceId: e.serviceId || '',
    site: e.site || '',
    url: e.url || '',
    username: e.username || '',
    gmail: e.gmail || '',
    hasPassword: !!e.password,
    updatedAt: e.updatedAt || '',
  };
}

module.exports = {
  FORMAT,
  FORMAT_VERSION,
  deriveKey,
  encryptPayload,
  encryptPayloadWithKey,
  decryptPayload,
  isEncryptedFile,
  parseChromeCsv,
  parseCsvRows,
  hostOf,
  serviceIdForUrl,
  matchAccount,
  autofillAllowed,
  publicEntry,
  HOST_SERVICE,
};
