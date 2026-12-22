/* AkunHub v1.5.51 — Sinkronisasi + Pengelola Sandi (brankas login) + Mode Gali.
 * v1.5.28: SEMUA akun AkunHub disatukan ke Pengelola Sandi,
 * berkelompok per layanan/situs (mis. semua akun Facebook di
 * kelompok Facebook, semua Gmail di accounts.google.com), kartu
 * per akun gaya Chrome Password Manager. Duplikat username tanpa
 * domain vs Gmail lengkap (nama vs nama@gmail.com) dikenali akun
 * yang sama dan digabung, tidak dobel.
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
    throw new Error('Kata sandi salah');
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
    note: head.indexOf('note'),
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
      note: String(idx.note >= 0 ? r[idx.note] || '' : '').trim(),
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
    && names.some((n) => identitiesEquivalent(n, a.email)));
  if (!found && serviceId) {
    /* Satu-satunya akun layanan itu + username mirip email labelnya. */
    const same = list.filter((a) => a && a.serviceId === serviceId);
    if (same.length === 1 && names.length > 0) found = same[0];
  }
  if (!found) {
    found = list.find((a) => a && names.some((n) => identitiesEquivalent(n, a.email)));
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


/* ---------------- Identitas & penggabungan duplikat (v1.5.28) ----------------
 * Username tanpa domain dan Gmail lengkapnya adalah akun yang sama:
 * "7achfauzi7" == "7achfauzi7@gmail.com" == "7achfauzi7@googlemail.com".
 * Penggabungan hanya di dalam kelompok layanan/situs yang sama (atau
 * akun AkunHub yang sama), jadi username Shopee "budi" tidak pernah
 * tertukar dengan budi@gmail.com di kelompok Gmail. */
function normIdentity(v) { return String(v || '').trim().toLowerCase(); }
function gmailLocal(v) {
  const m = normIdentity(v).match(/^([^@\s]+)@(gmail\.com|googlemail\.com)$/);
  return m ? m[1] : '';
}
function identitiesEquivalent(a, b) {
  const x = normIdentity(a); const y = normIdentity(b);
  if (!x || !y) return false;
  if (x === y) return true;
  const lx = gmailLocal(x); const ly = gmailLocal(y);
  if (lx && ly) return lx === ly;
  if (lx && !y.includes('@')) return lx === y;
  if (ly && !x.includes('@')) return ly === x;
  return false;
}
function entryIdentities(e) {
  return [e && e.gmail, e && e.username].map(normIdentity).filter(Boolean);
}
function entriesSameIdentity(a, b) {
  return entryIdentities(a).some((x) => entryIdentities(b).some((y) => identitiesEquivalent(x, y)));
}
/* Nama pengguna yang ditampilkan: Gmail lengkap menang atas nama
 * tanpa domain yang setara. */
function displayUsernameOf(e) {
  const username = String((e && e.username) || '').trim();
  const gmail = String((e && e.gmail) || '').trim();
  if (gmail && (!username || identitiesEquivalent(username, gmail))) return gmail;
  return username || gmail;
}
function groupKeyOfEntry(e) {
  return String((e && e.serviceId) || '') || hostOf(e && e.url)
    || String((e && e.site) || 'situs').trim().toLowerCase();
}
/* Gabung dua entri duplikat jadi satu: Gmail lengkap ditampilkan,
 * password dari yang terbaru, catatan digabung tanpa dobel,
 * kaitan akun AkunHub tidak hilang. */
function mergeTwoEntries(a, b) {
  const newer = String(b.updatedAt || '') >= String(a.updatedAt || '') ? b : a;
  const older = newer === b ? a : b;
  const gmail = [a.gmail, b.gmail, a.username, b.username]
    .map((v) => String(v || '').trim()).find((v) => gmailLocal(v)) || '';
  const notes = [older.note, newer.note].map((v) => String(v || '').trim()).filter(Boolean);
  const note = Array.from(new Set(notes)).join('\n');
  const merged = {
    ...older, ...newer,
    id: a.id || b.id,
    accountId: a.accountId || b.accountId || '',
    serviceId: a.serviceId || b.serviceId || '',
    site: newer.site || older.site || '',
    url: newer.url || older.url || '',
    gmail,
    note,
    password: newer.password || older.password || '',
    updatedAt: newer.updatedAt || older.updatedAt || '',
  };
  merged.username = displayUsernameOf({ username: newer.username || older.username, gmail })
    || merged.username || '';
  return merged;
}
/* Satukan daftar entri brankas: duplikat di kelompok yang sama
 * (layanan/situs sama + identitas setara, atau akun AkunHub sama)
 * digabung jadi satu — tidak ada kartu dobel nama vs Gmail lengkap. */
function mergeDuplicateEntries(entries) {
  const out = [];
  let merged = 0;
  for (const raw of Array.isArray(entries) ? entries : []) {
    const e = { ...raw };
    const idx = out.findIndex((o) => groupKeyOfEntry(o) === groupKeyOfEntry(e)
      && (entriesSameIdentity(o, e)
        || (o.accountId && e.accountId && o.accountId === e.accountId)));
    if (idx >= 0) { out[idx] = mergeTwoEntries(out[idx], e); merged += 1; }
    else out.push(e);
  }
  return { entries: out, merged };
}
/* Label situs kelompok: Gmail tampil accounts.google.com seperti
 * Chrome Password Manager, layanan lain host URL-nya. */
function siteLabelOf(serviceId, url, services) {
  if (serviceId === 'gmail') return 'accounts.google.com';
  const host = hostOf(url);
  if (host) return host;
  const svc = (services || []).find((s) => s.id === serviceId);
  return (svc && hostOf(svc.url)) || (svc ? svc.name : 'Situs');
}
/* Kartu terpadu Pengelola Sandi: SEMUA akun AkunHub masuk kelompok
 * layanannya (yang belum ada login tersimpan tetap tampil Belum
 * disimpan), ditambah entri brankas yang tidak ada akun AkunHub-nya
 * tetap masuk kelompok situsnya. Tidak ada akun tertinggal. */
function unifiedCards(accounts, entries, services) {
  const merged = mergeDuplicateEntries(entries).entries;
  const used = new Set();
  const cards = [];
  for (const a of Array.isArray(accounts) ? accounts : []) {
    if (!a || !a.id) continue;
    const svc = (services || []).find((s) => s.id === a.serviceId);
    let entry = merged.find((e) => !used.has(e.id) && e.accountId && e.accountId === a.id);
    if (!entry) {
      entry = merged.find((e) => !used.has(e.id) && e.serviceId === a.serviceId
        && String(a.email || '').trim()
        && entryIdentities(e).some((v) => identitiesEquivalent(v, a.email)));
    }
    if (entry) used.add(entry.id);
    const label = String(a.email || '').trim();
    const username = entry ? displayUsernameOf(entry)
      : (gmailLocal(label) ? label : label);
    cards.push({
      key: 'akun-' + a.id,
      accountId: a.id,
      entryId: entry ? entry.id : '',
      serviceId: a.serviceId || (entry && entry.serviceId) || '',
      serviceName: svc ? svc.name : (a.serviceId || ''),
      site: siteLabelOf(a.serviceId, entry ? entry.url : (svc && svc.url), services),
      url: entry ? (entry.url || '') : (svc ? svc.url : ''),
      accountName: a.name || '',
      username,
      gmail: entry ? (entry.gmail || (gmailLocal(username) ? username : ''))
        : (gmailLocal(label) ? label : ''),
      note: entry ? String(entry.note || '') : String(a.note || ''),
      saved: !!entry,
      hasPassword: !!(entry && entry.password),
    });
  }
  for (const e of merged) {
    if (used.has(e.id)) continue;
    const svc = (services || []).find((s) => s.id === e.serviceId);
    cards.push({
      key: 'login-' + e.id,
      accountId: e.accountId || '',
      entryId: e.id,
      serviceId: e.serviceId || '',
      serviceName: svc ? svc.name : (e.site || ''),
      site: siteLabelOf(e.serviceId, e.url, services),
      url: e.url || '',
      accountName: '',
      username: displayUsernameOf(e),
      gmail: e.gmail || '',
      note: String(e.note || ''),
      saved: true,
      hasPassword: !!e.password,
    });
  }
  return cards;
}


/* ---------------- Mode Gali (v1.5.51) ----------------
 * Menggali berantai identitas (Gmail lama, email lain, username
 * layanan/sosmed) dari entri brankas yang SUDAH tersimpan: tiap
 * username/Gmail entri adalah petunjuk akun yang mungkin sudah
 * terlupa. Hasilnya hanya identitas + situs pemakai + status
 * password tersimpan + tanda BARU (belum ada di daftar akun
 * AkunHub) + jumlah akun yang memakai password yang sama.
 * Password plaintext TIDAK PERNAH ikut keluar dari fungsi ini —
 * penghitungan password berulang terjadi di sini (sisi main yang
 * memang memegang entri), yang kembali hanya angkanya.
 * Jujur batasnya: password yang tidak pernah tersimpan di mana
 * pun tidak bisa dimunculkan; Mode Gali hanya mengumpulkan yang
 * tersimpan dan menandai yang belum ketemu. */
function galiKindOf(identity) {
  const v = normIdentity(identity);
  if (gmailLocal(v)) return 'gmail';
  if (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v)) return 'email';
  return 'username';
}
function galiKeyOf(identity) {
  const local = gmailLocal(identity);
  return local ? local + '@gmail.com' : normIdentity(identity);
}
function galiCandidatesOf(entry) {
  const out = [];
  const push = (v) => {
    const t = String(v || '').trim();
    if (!t) return;
    if (out.some((x) => identitiesEquivalent(x, t))) {
      /* Gmail lengkap menang atas nama tanpa domain yang setara. */
      const i = out.findIndex((x) => identitiesEquivalent(x, t));
      if (gmailLocal(t) && !gmailLocal(out[i])) out[i] = t;
      return;
    }
    out.push(t);
  };
  push(entry && entry.gmail);
  const username = String((entry && entry.username) || '').trim();
  const host = hostOf(entry && entry.url);
  if (username && !username.includes('@')
    && ((entry && entry.serviceId) === 'gmail'
      || host === 'accounts.google.com' || host === 'mail.google.com')) {
    /* Baris accounts.google.com di Pengelola Sandi Google: username
     * tanpa domain adalah Gmail lama itu sendiri. */
    push(username + '@gmail.com');
  } else {
    push(username);
  }
  return out;
}
function galiIdentities(entries, accounts) {
  const list = Array.isArray(entries) ? entries : [];
  const accs = Array.isArray(accounts) ? accounts : [];
  const passwordCounts = new Map();
  for (const e of list) {
    const pw = String((e && e.password) || '');
    if (pw) passwordCounts.set(pw, (passwordCounts.get(pw) || 0) + 1);
  }
  const map = new Map();
  for (const e of list) {
    if (!e) continue;
    const site = siteLabelOf(e.serviceId, e.url, []) || String(e.site || 'Situs');
    for (const identity of galiCandidatesOf(e)) {
      const key = galiKeyOf(identity);
      if (!key) continue;
      let rec = map.get(key);
      if (!rec) {
        rec = {
          key, identity, kind: galiKindOf(identity),
          sites: [], entryIds: [], hasPassword: false, reusedCount: 0,
        };
        map.set(key, rec);
      }
      if (gmailLocal(identity) && !gmailLocal(rec.identity)) rec.identity = identity;
      const siteKey = (e.serviceId || '') + '|' + site.toLowerCase();
      if (!rec.sites.some((x) => x.key === siteKey)) {
        rec.sites.push({ key: siteKey, site, serviceId: e.serviceId || '', url: e.url || '' });
      }
      if (e.id && !rec.entryIds.includes(e.id)) rec.entryIds.push(e.id);
      if (e.password) {
        rec.hasPassword = true;
        rec.reusedCount = Math.max(rec.reusedCount, passwordCounts.get(String(e.password)) || 0);
      }
    }
  }
  const kindOrder = { gmail: 0, email: 1, username: 2 };
  return Array.from(map.values()).map((rec) => {
    const known = rec.kind === 'username'
      ? accs.some((a) => a && normIdentity(a.email) === rec.key)
      : accs.some((a) => a && identitiesEquivalent(rec.identity, a.email));
    return {
      key: rec.key,
      identity: rec.identity,
      kind: rec.kind,
      sites: rec.sites.map(({ site, serviceId, url }) => ({ site, serviceId, url })),
      entryCount: rec.entryIds.length,
      hasPassword: rec.hasPassword,
      reusedCount: rec.reusedCount > 1 ? rec.reusedCount : 0,
      isNew: !known,
    };
  }).sort((a, b) => (kindOrder[a.kind] - kindOrder[b.kind])
    || a.identity.localeCompare(b.identity));
}

function publicEntry(e) {
  return {
    id: e.id,
    accountId: e.accountId || '',
    serviceId: e.serviceId || '',
    site: e.site || '',
    url: e.url || '',
    username: displayUsernameOf(e),
    gmail: e.gmail || '',
    note: e.note || '',
    hasPassword: !!e.password,
    updatedAt: e.updatedAt || '',
  };
}

/* v1.5.46 pemulihan Gmail: rahasia brankas dibungkus kunci pemulihan
 * acak saat Gmail ditunjuk selagi brankas terbuka. Tanpa bungkusan
 * ini brankas lama tetap tidak bisa dibuka — tidak ada jalan pintas. */
function wrapRecoverySecret(secret) {
  const recoveryKey = crypto.randomBytes(32).toString('base64');
  return { recoveryKey, wrapped: encryptPayload({ secret: String(secret) }, recoveryKey) };
}
function unwrapRecoverySecret(wrapped, recoveryKey) {
  const opened = decryptPayload(wrapped, recoveryKey);
  return String(opened.payload.secret || '');
}
function hashRecoveryCode(code, salt) {
  return crypto.createHash('sha256').update(String(salt) + ':' + String(code)).digest('hex');
}
function recoveryCodeValid(rec, code, nowMs) {
  if (!rec || !rec.codeHash || !rec.codeSalt) return { ok: false, error: 'Kode pemulihan belum dikirim.' };
  if (Number(rec.expiresAt || 0) < (nowMs || Date.now())) return { ok: false, error: 'Kode pemulihan sudah kedaluwarsa — kirim ulang.' };
  if (Number(rec.attempts || 0) >= 5) return { ok: false, error: 'Kode pemulihan terkunci — kirim ulang.' };
  const got = Buffer.from(hashRecoveryCode(code, rec.codeSalt), 'hex');
  const want = Buffer.from(String(rec.codeHash), 'hex');
  const ok = got.length === want.length && crypto.timingSafeEqual(got, want);
  return ok ? { ok: true } : { ok: false, error: 'Kode pemulihan salah.' };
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
  identitiesEquivalent,
  displayUsernameOf,
  mergeDuplicateEntries,
  unifiedCards,
  siteLabelOf,
  groupKeyOfEntry,
  publicEntry,
  galiIdentities,
  galiKindOf,
  wrapRecoverySecret,
  unwrapRecoverySecret,
  hashRecoveryCode,
  recoveryCodeValid,
  HOST_SERVICE,
};
