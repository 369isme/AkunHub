// store.js — Penyimpanan config router terenkripsi (staging v1.1.35).
//
// Di AkunHub (main.js), adapter enkripsi = Electron safeStorage (DPAPI di
// Windows) — pola yang sama seperti accounts.json. Di staging/tes ini,
// adapter DISUNTIK dari luar; modul ini TIDAK PERNAH berpura-pura menjadi
// DPAPI dan TIDAK PERNAH menyimpan API key sebagai plaintext bila adapter
// tersedia.
//
// Format file (sama seperti accounts.json):
//   { encrypted: true, data: "<base64>" }   — bila enkripsi tersedia
//   { encrypted: false, data: {...} }       — hanya bila enkripsi TIDAK
//     tersedia di OS (dicatat di hasil load/save supaya UI bisa jujur).
// Format lama (objek config mentah tanpa pembungkus) tetap dibaca untuk
// migrasi, tapi save() berikutnya selalu mengenkripsi bila bisa.
//
// Isi config:
//   { version: 1,
//     token: "<token lokal router — dibuat sekali, bisa diregenerasi>",
//     enabled: true,               // router jalan saat app start
//     port: 8317,
//     providers: [ { name, format, baseUrl, apiKey, models: [], enabled,
//                    lastStatus: 'connected'|'failed'|'untested'|null,
//                    lastTested: string|null } ] }

'use strict';

const fs = require('fs');
const path = require('path');

// cryptoAdapter: { isEncryptionAvailable(), encryptString(plain)->Buffer,
//                 decryptString(buffer)->string }
// Di produksi: Electron safeStorage. Di tes staging: adapter AES-GCM
// (test-only) yang disuntik test-staged.js.
function createRouterStore({ filePath, cryptoAdapter }) {
  const adapter = cryptoAdapter || null;

  function load() {
    let raw;
    try {
      raw = fs.readFileSync(filePath, 'utf8');
    } catch (e) {
      if (e.code === 'ENOENT') return { ok: true, data: null, encrypted: false, missing: true };
      return { ok: false, error: 'gagal membaca config router: ' + e.message, data: null, encrypted: false };
    }
    let data;
    try {
      data = JSON.parse(raw);
    } catch (e) {
      return { ok: false, error: 'config router rusak (bukan JSON): ' + e.message, data: null, encrypted: false };
    }
    if (data && data.encrypted === true && typeof data.data === 'string') {
      if (!adapter || !adapter.isEncryptionAvailable()) {
        return { ok: false, error: 'file router terenkripsi tapi enkripsi OS tidak tersedia di perangkat ini', data: null, encrypted: true };
      }
      try {
        const plain = adapter.decryptString(Buffer.from(data.data, 'base64'));
        return { ok: true, data: JSON.parse(plain), encrypted: true };
      } catch (e) {
        return { ok: false, error: 'gagal mendekripsi config router: ' + e.message, data: null, encrypted: true };
      }
    }
    if (data && typeof data === 'object') {
      // Format lama / plaintext: dibaca untuk migrasi.
      const inner = data.data && typeof data.data === 'object' ? data.data : data;
      return { ok: true, data: inner, encrypted: false, legacyPlaintext: true };
    }
    return { ok: false, error: 'format config router tidak dikenal', data: null, encrypted: false };
  }

  function save(config) {
    fs.mkdirSync(path.dirname(filePath), { recursive: true });
    let text;
    let encrypted = false;
    try {
      if (adapter && adapter.isEncryptionAvailable()) {
        text = JSON.stringify({ encrypted: true, data: adapter.encryptString(JSON.stringify(config)).toString('base64') });
        encrypted = true;
      }
    } catch (e) {
      // Enkripsi gagal -> jatuh ke plaintext + laporkan (jangan diam-diam).
      encrypted = false;
    }
    if (!encrypted) {
      text = JSON.stringify({ encrypted: false, data: config }, null, 2);
    }
    fs.writeFileSync(filePath, text, 'utf8');
    return { ok: true, encrypted };
  }

  return { load, save };
}

module.exports = { createRouterStore };
