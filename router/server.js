// server.js — Router AI lokal AkunHub (modul staging v1.1.35).
// Diadaptasi dari prototipe ~/workspace/akunhub-router-prototype/server.js
// (14/14 tes mock lolos). BUKAN standalone lagi: diekspor sebagai factory
// createRouter() supaya main.js AkunHub yang mengendalikan lifecycle.
// Hanya modul bawaan Node.js (http/https/fs/path/crypto). Listen HANYA di
// 127.0.0.1. Semua endpoint /v1/* wajib token lokal (Authorization: Bearer
// atau x-api-key — Claude Code mengirim key lewat x-api-key).
//
// Perubahan dari prototipe:
//  - Config/token/usageFile/port masuk lewat options (bukan argv/env/file).
//  - API key TIDAK PERNAH dicatat di log dan tidak pernah dikembalikan
//    lewat endpoint mana pun. Key hanya dipakai di header upstream.
//  - Header auth upstream SESUAI format: x-api-key + anthropic-version
//    untuk anthropic-compatible (Bearer ditolak 401 oleh api.anthropic.com),
//    Authorization: Bearer untuk openai-compatible.
//  - POST /v1/messages/count_tokens (passthrough ke provider
//    anthropic-compatible) + alias POST /responses (Codex).
//  - Konvensi baseUrl = prefix sebelum /chat/completions|/messages|
//    /models (sama seperti PROVIDER_ENDPOINTS di AkunHub, mis.
//    'https://api.openai.com/v1' atau 'https://open.bigmodel.cn/api/paas/v4'),
//    BUKAN origin polos seperti prototipe. Path upstream dibangun relatif:
//    baseUrl + '/chat/completions' | '/messages' | '/responses' | '/models'.
//  - start()/stop()/setProviders() — tanpa process.exit, tanpa listen
//    otomatis; port dipakai -> start() menolak dengan EADDRINUSE jujur.

'use strict';

const http = require('http');
const https = require('https');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const T = require('./translate');

// Factory: options = {
//   providers: [{ name, format, baseUrl, apiKey, models, enabled }],
//   token: string (bila kosong: dibangkitkan acak),
//   usageFile: string (path absolut file usage.jsonl),
//   port: number (default 8317), timeoutMs, cooldownSeconds,
//   onLog: function (...args) — log router (main meneruskan ke Console Log),
// }
function createRouter(options) {
  const opts = options || {};
  const PORT = parseInt(opts.port || 8317, 10);
  const HOST = '127.0.0.1';
  let token = typeof opts.token === 'string' && opts.token ? opts.token : crypto.randomBytes(24).toString('hex');
  const USAGE_FILE = opts.usageFile || path.join(__dirname, 'usage.jsonl');
  const MAX_BODY_BYTES = 10 * 1024 * 1024;
  const UPSTREAM_TIMEOUT_MS = parseInt(opts.timeoutMs || '120000', 10);
  const COOLDOWN = Object.assign({ rateLimit: 60, transient: 30, network: 15 }, opts.cooldownSeconds || {});
  const log = typeof opts.onLog === 'function' ? opts.onLog : (...a) => console.error(...a);

// Provider runtime: { name, format, baseUrl, apiKey, enabled, weight,
// cooledUntil, modelMap: [{ client, upstream }] }
function resolveApiKey(p) {
  if (typeof p.apiKey === 'string' && p.apiKey.startsWith('$env:')) {
    const name = p.apiKey.slice(5);
    return process.env[name] || '';
  }
  return p.apiKey || '';
}

function buildProviders(list) {
  return (list || []).map((p) => ({
    name: p.name,
    format: p.format, // 'openai-compatible' | 'anthropic-compatible'
    baseUrl: (p.baseUrl || '').replace(/\/+$/, ''),
    apiKey: resolveApiKey(p),
    enabled: p.enabled !== false,
    weight: p.weight || 1,
    cooledUntil: 0,
    // models: string, atau { name, aliases: [] } — aliases = nama yang boleh diminta client
    modelMap: (p.models || []).flatMap((m) => {
      if (typeof m === 'string') return [{ client: m, upstream: m }];
      const aliases = Array.isArray(m.aliases) ? m.aliases : [];
      return [{ client: m.name, upstream: m.name }, ...aliases.map((a) => ({ client: a, upstream: m.name }))];
    }),
  }));
}

let providers = buildProviders(opts.providers);

// Indeks model client -> daftar provider (dengan nama model upstream-nya)
let modelIndex = new Map(); // clientModel -> [{ provider, upstreamModel }]
let rrPointer = new Map(); // clientModel -> index round-robin berikutnya

function buildIndex() {
  modelIndex = new Map();
  rrPointer = new Map();
  for (const p of providers) {
    for (const m of p.modelMap) {
      if (!modelIndex.has(m.client)) modelIndex.set(m.client, []);
      modelIndex.get(m.client).push({ provider: p, upstreamModel: m.upstream });
    }
  }
}
buildIndex();

// Ganti daftar provider saat aplikasi jalan (tanpa restart router).
// Dipanggil main.js saat user menambah/mengubah API key atau toggle kartu.
function setProviders(list) {
  providers = buildProviders(list);
  buildIndex();
  return getStatus();
}

function selectCandidates(clientModel) {
  const all = (modelIndex.get(clientModel) || []).filter((c) => c.provider.enabled);
  if (all.length === 0) return [];
  const now = Date.now();
  const fresh = all.filter((c) => c.provider.cooledUntil <= now);
  const pool = fresh.length ? fresh : all; // kalau semua sedang cooldown: coba juga (last resort)
  const start = rrPointer.get(clientModel) || 0;
  const ordered = [];
  for (let i = 0; i < pool.length; i++) ordered.push(pool[(start + i) % pool.length]);
  rrPointer.set(clientModel, (start + 1) % pool.length);
  return ordered;
}

function coolDown(provider, status, isNetwork) {
  const secs = status === 429 ? COOLDOWN.rateLimit
    : isNetwork ? COOLDOWN.network : COOLDOWN.transient;
  provider.cooledUntil = Date.now() + secs * 1000;
}

// ---------------------------------------------------------------------------
// Usage log (JSONL) — GET /usage mengagregasi dari file ini, bukan dari angka
// ---------------------------------------------------------------------------

function logUsage(entry) {
  try {
    fs.appendFileSync(USAGE_FILE, JSON.stringify(entry) + '\n');
  } catch (e) {
    log('[router] gagal menulis usage.jsonl:', e.message);
  }
}

function readUsageAggregate() {
  const agg = { totalRequests: 0, todayRequests: 0, todayInputTokens: 0, todayOutputTokens: 0, todayErrors: 0, byProvider: {}, byModel: {} };
  let raw = '';
  try { raw = fs.readFileSync(USAGE_FILE, 'utf8'); } catch { return agg; }
  for (const line of raw.split('\n')) {
    if (!line.trim()) continue;
    let e;
    try { e = JSON.parse(line); } catch { continue; }
    agg.totalRequests += 1;
    /* v1.1.44: pemakaian HARI INI (tanggal lokal) untuk Ringkasan Harian. */
    const tsDate = e.ts ? new Date(e.ts) : null;
    const nowDate = new Date();
    if (tsDate && tsDate.getFullYear() === nowDate.getFullYear() && tsDate.getMonth() === nowDate.getMonth() && tsDate.getDate() === nowDate.getDate()) {
      agg.todayRequests += 1;
      agg.todayInputTokens += e.inputTokens || 0;
      agg.todayOutputTokens += e.outputTokens || 0;
      if (e.status >= 400) agg.todayErrors += 1;
    }
    const p = (agg.byProvider[e.provider] ||= { requests: 0, inputTokens: 0, outputTokens: 0, errors: 0, totalLatencyMs: 0 });
    p.requests += 1;
    p.inputTokens += e.inputTokens || 0;
    p.outputTokens += e.outputTokens || 0;
    if (e.status >= 400) p.errors += 1;
    p.totalLatencyMs += e.latencyMs || 0;
    const m = (agg.byModel[e.model] ||= { requests: 0, inputTokens: 0, outputTokens: 0, errors: 0 });
    m.requests += 1;
    m.inputTokens += e.inputTokens || 0;
    m.outputTokens += e.outputTokens || 0;
    if (e.status >= 400) m.errors += 1;
  }
  for (const p of Object.values(agg.byProvider)) {
    p.avgLatencyMs = p.requests ? Math.round(p.totalLatencyMs / p.requests) : 0;
    delete p.totalLatencyMs;
  }
  return agg;
}

// ---------------------------------------------------------------------------
// HTTP upstream (bawaan http/https)
// ---------------------------------------------------------------------------

function upstreamRequest(provider, pathName, payload, stream) {
  return new Promise((resolve, reject) => {
    const url = new URL(provider.baseUrl + pathName);
    const lib = url.protocol === 'https:' ? https : http;
    const data = JSON.stringify(payload);
    // Header auth SESUAI format upstream — ini yang bikin permintaan
    // nyata terkirim: Anthropic mewajibkan x-api-key (Bearer ditolak
    // 401), sedangkan format OpenAI-compatible memakai Bearer.
    const authHeaders = provider.format === 'anthropic-compatible'
      ? { 'x-api-key': provider.apiKey, 'anthropic-version': '2023-06-01' }
      : { Authorization: `Bearer ${provider.apiKey}` };
    const req = lib.request(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...authHeaders,
        Accept: stream ? 'text/event-stream' : 'application/json',
        'Content-Length': Buffer.byteLength(data),
      },
      timeout: UPSTREAM_TIMEOUT_MS,
    }, (res) => resolve({ res, status: res.statusCode, headers: res.headers }));
    req.on('timeout', () => { const err = new Error('timeout upstream ' + provider.name); err.isNetwork = true; req.destroy(err); });
    req.on('error', (err) => reject(Object.assign(err, { isNetwork: true })));
    req.write(data);
    req.end();
  });
}

// GET {baseUrl}/models dengan key provider — dipakai alur "Hubungkan":
// model yang dikembalikan upstream inilah yang disimpan ke config dan
// menjadi model yang bisa di-routing. Bila upstream menolak / tidak
// menyediakan /v1/models, provider tetap tersimpan tapi tanpa model
// (status jujur: belum ada model yang bisa dipakai).
function upstreamGetModels(provider) {
  return new Promise((resolve) => {
    const url = new URL(provider.baseUrl + '/models');
    const lib = url.protocol === 'https:' ? https : http;
    const authHeaders = provider.format === 'anthropic-compatible'
      ? { 'x-api-key': provider.apiKey, 'anthropic-version': '2023-06-01' }
      : { Authorization: `Bearer ${provider.apiKey}` };
    const req = lib.request(url, {
      method: 'GET',
      headers: { ...authHeaders, Accept: 'application/json' },
      timeout: 12000,
    }, (res) => {
      const chunks = [];
      res.on('data', (c) => chunks.push(c));
      res.on('end', () => {
        let json = null;
        try { json = JSON.parse(Buffer.concat(chunks).toString('utf8')); } catch { /* bukan JSON */ }
        const models = json && Array.isArray(json.data) ? json.data.map((m) => m.id).filter(Boolean) : [];
        resolve({ ok: res.statusCode === 200 && !!json, status: res.statusCode, models });
      });
    });
    req.on('timeout', () => { req.destroy(new Error('timeout')); resolve({ ok: false, status: 0, models: [], error: 'timeout' }); });
    req.on('error', (err) => resolve({ ok: false, status: 0, models: [], error: err.message }));
    req.end();
  });
}

function readBody(res) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    res.on('data', (c) => chunks.push(c));
    res.on('end', () => resolve(Buffer.concat(chunks).toString('utf8')));
    res.on('error', reject);
  });
}

// Parser SSE sederhana: kembalikan daftar event { event, data } dari teks buffer.
function parseSseBuffer(text) {
  const events = [];
  const parts = text.split(/\n\n/);
  for (const part of parts) {
    if (!part.trim()) continue;
    let event = 'message';
    const dataLines = [];
    for (const line of part.split('\n')) {
      if (line.startsWith('event:')) event = line.slice(6).trim();
      else if (line.startsWith('data:')) dataLines.push(line.slice(5).trimStart());
    }
    if (dataLines.length) events.push({ event, data: dataLines.join('\n') });
  }
  return events;
}

const RETRYABLE_STATUSES = new Set([408, 429, 500, 502, 503, 504]);

function isRetryable(status, err) {
  if (err && err.isNetwork) return true;
  return RETRYABLE_STATUSES.has(status);
}

// ---------------------------------------------------------------------------
// Dispatch: pilih provider, terjemahkan, coba berurutan sampai berhasil
// ---------------------------------------------------------------------------

function buildUpstreamCall(sourceFormat, providerFormat, body, upstreamModel) {
  // Mengembalikan { path, payload, translateResponse(json)->json, streamTranslator }
  // streamTranslator: null (passthrough) atau instance translator stateful.
  if (sourceFormat === 'anthropic') {
    if (providerFormat === 'anthropic-compatible') {
      return { path: '/messages', payload: { ...body, model: upstreamModel }, toClient: (j) => j, streamKind: 'anthropic-passthrough' };
    }
    return {
      path: '/chat/completions',
      payload: { ...T.anthropicToOpenAI(body), model: upstreamModel },
      toClient: (j) => T.openAIChatToAnthropic(j, upstreamModel),
      streamKind: 'openai-to-anthropic',
    };
  }
  if (sourceFormat === 'openai') {
    if (providerFormat === 'openai-compatible') {
      return { path: '/chat/completions', payload: { ...body, model: upstreamModel }, toClient: (j) => j, streamKind: 'openai-passthrough' };
    }
    return {
      path: '/messages',
      payload: { ...T.openAIToAnthropic(body), model: upstreamModel },
      toClient: (j) => T.anthropicToOpenAIChat(j, upstreamModel),
      streamKind: 'anthropic-to-openai',
    };
  }
  // sourceFormat === 'responses'
  if (providerFormat === 'openai-compatible') {
    return { path: '/responses', payload: { ...body, model: upstreamModel }, toClient: (j) => j, streamKind: 'responses-passthrough' };
  }
  return {
    path: '/messages',
    payload: { ...T.openAIToAnthropic(T.responsesToOpenAIChat(body)), model: upstreamModel },
    toClient: (j) => T.anthropicToResponses(j, upstreamModel),
    streamKind: 'anthropic-to-responses',
  };
}

function extractUsage(sourceFormat, clientJson) {
  if (!clientJson) return { inputTokens: 0, outputTokens: 0 };
  const u = clientJson.usage || {};
  return {
    inputTokens: u.input_tokens || u.prompt_tokens || 0,
    outputTokens: u.output_tokens || u.completion_tokens || 0,
  };
}

async function dispatchNonStream(sourceFormat, body, clientModel) {
  const candidates = selectCandidates(clientModel);
  if (!candidates.length) {
    const err = new Error(`model tidak dikenal / tidak ada provider: ${clientModel}`);
    err.status = 404; err.isClientError = true; throw err;
  }
  let lastError = null;
  for (const { provider, upstreamModel } of candidates) {
    const started = Date.now();
    const call = buildUpstreamCall(sourceFormat, provider.format, body, upstreamModel);
    try {
      const { res, status } = await upstreamRequest(provider, call.path, call.payload, false);
      const text = await readBody(res);
      let upstreamJson = null;
      try { upstreamJson = JSON.parse(text); } catch { /* bukan JSON */ }
      if (status >= 400) {
        logUsage({ ts: new Date().toISOString(), provider: provider.name, model: clientModel, inputTokens: 0, outputTokens: 0, status, latencyMs: Date.now() - started, stream: false, error: (upstreamJson && upstreamJson.error && (upstreamJson.error.message || upstreamJson.error.type)) || text.slice(0, 200) });
        if (isRetryable(status)) {
          coolDown(provider, status, false);
          lastError = Object.assign(new Error(`upstream ${provider.name} gagal (${status})`), { status, upstreamJson, retryable: true });
          continue;
        }
        const err = Object.assign(new Error(`upstream ${provider.name} menolak (${status})`), { status, upstreamJson, retryable: false });
        throw err;
      }
      const clientJson = call.toClient(upstreamJson);
      const usage = extractUsage(sourceFormat, clientJson);
      logUsage({ ts: new Date().toISOString(), provider: provider.name, model: clientModel, inputTokens: usage.inputTokens, outputTokens: usage.outputTokens, status, latencyMs: Date.now() - started, stream: false });
      return { status: 200, json: clientJson };
    } catch (e) {
      if (e.retryable) { lastError = e; continue; }
      if (e.isClientError) throw e;
      if (e.isNetwork || isRetryable(e.status)) {
        coolDown(provider, e.status || 0, !!e.isNetwork);
        logUsage({ ts: new Date().toISOString(), provider: provider.name, model: clientModel, inputTokens: 0, outputTokens: 0, status: e.status || 0, latencyMs: Date.now() - started, stream: false, error: e.message.slice(0, 200) });
        lastError = Object.assign(new Error(`upstream ${provider.name} tidak bisa dihubungi: ${e.message}`), { status: 502, retryable: true });
        continue;
      }
      throw e;
    }
  }
  const err = Object.assign(new Error(lastError ? lastError.message : 'semua provider gagal'), { status: 502, retryable: false, upstreamJson: lastError && lastError.upstreamJson });
  throw err;
}

// Streaming: bootstrap-buffering — tahan sampai frame konten pertama tiba.
// Kalau upstream gagal SEBELUM konten pertama, masih bisa failover.
async function dispatchStream(sourceFormat, body, clientModel, onCommitted) {
  const candidates = selectCandidates(clientModel);
  if (!candidates.length) {
    const err = new Error(`model tidak dikenal / tidak ada provider: ${clientModel}`);
    err.status = 404; err.isClientError = true; throw err;
  }
  let lastError = null;
  for (const { provider, upstreamModel } of candidates) {
    const started = Date.now();
    const call = buildUpstreamCall(sourceFormat, provider.format, body, upstreamModel);
    try {
      const { res, status } = await upstreamRequest(provider, call.path, call.payload, true);
      if (status >= 400) {
        const text = await readBody(res);
        let upstreamJson = null;
        try { upstreamJson = JSON.parse(text); } catch { /* abaikan */ }
        logUsage({ ts: new Date().toISOString(), provider: provider.name, model: clientModel, inputTokens: 0, outputTokens: 0, status, latencyMs: Date.now() - started, stream: true, error: (upstreamJson && upstreamJson.error && (upstreamJson.error.message || upstreamJson.error.type)) || text.slice(0, 200) });
        if (isRetryable(status)) {
          coolDown(provider, status, false);
          lastError = Object.assign(new Error(`upstream ${provider.name} gagal (${status})`), { status, retryable: true });
          continue;
        }
        const err = Object.assign(new Error(`upstream ${provider.name} menolak (${status})`), { status, upstreamJson, retryable: false });
        throw err;
      }

      // Kumpulkan event sampai frame konten pertama (atau stream selesai / error).
      const buffered = [];
      let committed = false;
      let bufferText = '';
      let firstContentSeen = false;
      let streamDone = false;
      let streamError = null;

      const translateEvent = (evt) => {
        // Mengembalikan array string SSE siap kirim ke client.
        if (call.streamKind === 'openai-passthrough' || call.streamKind === 'responses-passthrough' || call.streamKind === 'anthropic-passthrough') {
          return [evt.raw];
        }
        if (evt.data === '[DONE]') return ['data: [DONE]\n\n'];
        let data;
        try { data = JSON.parse(evt.data); } catch { return []; }
        if (call.streamKind === 'openai-to-anthropic') {
          if (!translateEvent._t) translateEvent._t = new T.OpenAIStreamToAnthropic(upstreamModel);
          return translateEvent._t.feed(data).map((e) => `event: ${e.event}\ndata: ${JSON.stringify(e.data)}\n\n`);
        }
        if (call.streamKind === 'anthropic-to-openai') {
          if (!translateEvent._t) translateEvent._t = new T.AnthropicStreamToOpenAI(upstreamModel);
          const chunks = translateEvent._t.feed(evt.event, data);
          return chunks.map((c) => `data: ${JSON.stringify(c)}\n\n`);
        }
        if (call.streamKind === 'anthropic-to-responses') {
          return anthropicEventToResponses(evt, upstreamModel, translateEvent);
        }
        return [];
      };

      const hasContent = (evt) => {
        if (evt.data === '[DONE]') return false;
        let data;
        try { data = JSON.parse(evt.data); } catch { return false; }
        if (call.streamKind === 'openai-to-anthropic' || call.streamKind === 'openai-passthrough') {
          const ch = (data.choices && data.choices[0]) || {};
          return !!(ch.delta && (ch.delta.content || ch.delta.tool_calls)) || !!ch.finish_reason;
        }
        if (call.streamKind === 'anthropic-to-openai' || call.streamKind === 'anthropic-passthrough' || call.streamKind === 'anthropic-to-responses') {
          return evt.event === 'content_block_delta' || evt.event === 'message_delta' || evt.event === 'message_stop';
        }
        return true;
      };

      const waitFirstContent = () => new Promise((resolve) => {
        res.on('data', (chunk) => {
          bufferText += chunk.toString('utf8');
          const idx = bufferText.lastIndexOf('\n\n');
          if (idx === -1) return;
          const complete = bufferText.slice(0, idx + 2);
          bufferText = bufferText.slice(idx + 2);
          for (const evt of parseSseBuffer(complete)) {
            const raw = reconstructRaw(evt);
            const full = { ...evt, raw };
            buffered.push(full);
            if (hasContent(full)) firstContentSeen = true;
          }
          if (firstContentSeen || streamDone) resolve();
        });
        res.on('end', () => { streamDone = true; resolve(); });
        res.on('close', () => { streamDone = true; resolve(); });
        res.on('error', (e) => { streamError = e; resolve(); });
      });

      await waitFirstContent();
      // Lepas listener penunggu — listener pengirim di onCommitted yang mengambil alih.
      res.removeAllListeners('data');
      res.removeAllListeners('end');
      res.removeAllListeners('error');
      // Sisa buffer yang belum lengkap ikut diproses sebagai event terakhir bila stream selesai.
      if (streamDone && bufferText.trim()) {
        for (const evt of parseSseBuffer(bufferText + '\n\n')) {
          buffered.push({ ...evt, raw: reconstructRaw(evt) });
        }
        bufferText = '';
      }

      if (streamError && !firstContentSeen) {
        coolDown(provider, 0, true);
        logUsage({ ts: new Date().toISOString(), provider: provider.name, model: clientModel, inputTokens: 0, outputTokens: 0, status: 502, latencyMs: Date.now() - started, stream: true, error: streamError.message.slice(0, 200) });
        lastError = Object.assign(new Error(`upstream ${provider.name} putus sebelum konten pertama: ${streamError.message}`), { status: 502, retryable: true });
        continue;
      }
      if (!firstContentSeen && streamDone) {
        // Stream selesai tanpa konten (mis. error di dalam stream / kosong) — jangan failover buta;
        // kirim apa adanya bila ada event, kalau tidak ada event sama sekali anggap gagal.
        if (!buffered.length) {
          coolDown(provider, 0, true);
          lastError = Object.assign(new Error(`upstream ${provider.name} mengembalikan stream kosong`), { status: 502, retryable: true });
          continue;
        }
      }

      // Commit: kirim header + semua event yang tertahan.
      committed = true;
      onCommitted(provider, upstreamModel, started, buffered, translateEvent, res, bufferText, streamDone);
      return { committed: true };
    } catch (e) {
      if (e.retryable) { lastError = e; continue; }
      if (e.isClientError) throw e;
      if (e.isNetwork || isRetryable(e.status)) {
        coolDown(provider, e.status || 0, !!e.isNetwork);
        logUsage({ ts: new Date().toISOString(), provider: provider.name, model: clientModel, inputTokens: 0, outputTokens: 0, status: e.status || 0, latencyMs: Date.now() - started, stream: true, error: e.message.slice(0, 200) });
        lastError = Object.assign(new Error(`upstream ${provider.name} tidak bisa dihubungi: ${e.message}`), { status: 502, retryable: true });
        continue;
      }
      throw e;
    }
  }
  const err = Object.assign(new Error(lastError ? lastError.message : 'semua provider gagal'), { status: 502, retryable: false });
  throw err;
}

function reconstructRaw(evt) {
  let raw = '';
  if (evt.event && evt.event !== 'message') raw += `event: ${evt.event}\n`;
  for (const line of String(evt.data).split('\n')) raw += `data: ${line}\n`;
  return raw + '\n';
}

// Anthropic event -> Responses SSE events (streaming Responses dari upstream Anthropic)
function anthropicEventToResponses(evt, model, state) {
  if (!state._r) state._r = { created: false, itemId: `msg_${Date.now()}`, text: '', usage: null, done: false };
  const st = state._r;
  const out = [];
  let data;
  try { data = JSON.parse(evt.data); } catch { return []; }
  if (!st.created) {
    st.created = true;
    out.push(`event: response.created\ndata: ${JSON.stringify({ type: 'response.created', response: { id: `resp_${Date.now()}`, object: 'response', status: 'in_progress', model } })}\n\n`);
    out.push(`event: response.output_item.added\ndata: ${JSON.stringify({ type: 'response.output_item.added', output_index: 0, item: { type: 'message', id: st.itemId, status: 'in_progress', role: 'assistant', content: [] } })}\n\n`);
  }
  if (evt.event === 'content_block_delta' && data.delta && data.delta.type === 'text_delta' && data.delta.text) {
    st.text += data.delta.text;
    out.push(`event: response.output_text.delta\ndata: ${JSON.stringify({ type: 'response.output_text.delta', item_id: st.itemId, output_index: 0, content_index: 0, delta: data.delta.text })}\n\n`);
  }
  if (evt.event === 'message_delta' && data.usage) st.usage = data.usage;
  if (evt.event === 'message_stop') {
    const u = st.usage || { input_tokens: 0, output_tokens: 0 };
    out.push(`event: response.output_text.done\ndata: ${JSON.stringify({ type: 'response.output_text.done', item_id: st.itemId, output_index: 0, content_index: 0, text: st.text })}\n\n`);
    out.push(`event: response.completed\ndata: ${JSON.stringify({ type: 'response.completed', response: { id: `resp_${Date.now()}`, object: 'response', status: 'completed', model, output: [{ type: 'message', id: st.itemId, status: 'completed', role: 'assistant', content: [{ type: 'output_text', text: st.text, annotations: [] }] }], usage: { input_tokens: u.input_tokens || 0, output_tokens: u.output_tokens || 0, total_tokens: (u.input_tokens || 0) + (u.output_tokens || 0) } } })}\n\n`);
  }
  return out;
}

// ---------------------------------------------------------------------------
// POST /v1/messages/count_tokens — passthrough ke provider
// anthropic-compatible yang menyediakan model itu. Claude Code memakai
// endpoint ini untuk manajemen konteks; bila tidak ada provider yang
// mendukung, jawab 501 JUJUR (bukan angka karangan).
// ---------------------------------------------------------------------------

async function handleCountTokens(body, res) {
  const clientModel = body && body.model;
  if (!clientModel || typeof clientModel !== 'string') {
    return sendJson(res, 400, { error: { message: 'field "model" wajib diisi', type: 'invalid_request_error' } });
  }
  const candidates = selectCandidates(clientModel).filter((c) => c.provider.format === 'anthropic-compatible');
  if (!candidates.length) {
    return sendJson(res, 501, { error: { message: 'count_tokens tidak didukung untuk model ini — tidak ada provider anthropic-compatible yang menyediakan model tersebut', type: 'not_supported' } });
  }
  for (const { provider } of candidates) {
    try {
      const { res: upRes, status } = await upstreamRequest(provider, '/messages/count_tokens', body, false);
      const text = await readBody(upRes);
      let j = null;
      try { j = JSON.parse(text); } catch { /* bukan JSON */ }
      if (status >= 400) {
        if (isRetryable(status)) continue;
        return sendJson(res, status, j || { error: { message: text.slice(0, 200), type: 'upstream_error' } });
      }
      return sendJson(res, 200, j || {});
    } catch (e) { continue; }
  }
  return sendJson(res, 502, { error: { message: 'semua provider count_tokens gagal', type: 'upstream_error' } });
}

// ---------------------------------------------------------------------------
// Server HTTP
// ---------------------------------------------------------------------------

function sendJson(res, status, obj) {
  const body = JSON.stringify(obj);
  res.writeHead(status, { 'Content-Type': 'application/json', 'Content-Length': Buffer.byteLength(body) });
  res.end(body);
}

function readRequestBody(req) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    let size = 0;
    req.on('data', (c) => {
      size += c.length;
      if (size > MAX_BODY_BYTES) { reject(Object.assign(new Error('body terlalu besar'), { status: 413 })); req.destroy(); return; }
      chunks.push(c);
    });
    req.on('end', () => resolve(Buffer.concat(chunks).toString('utf8')));
    req.on('error', reject);
  });
}

function checkAuth(req, res) {
  // Token lokal diterima lewat Authorization: Bearer (Codex, curl)
  // ATAU x-api-key (Claude Code mengirim key lewat x-api-key saat
  // ANTHROPIC_API_KEY diisi token router). Keduanya HANYA berlaku di
  // localhost — server tidak pernah listen di interface lain.
  const h = req.headers.authorization || '';
  const bearer = h.startsWith('Bearer ') ? h.slice(7) : '';
  const xKey = req.headers['x-api-key'] || '';
  if ((bearer && bearer === token) || (xKey && xKey === token)) return true;
  sendJson(res, 401, { error: { message: 'token lokal tidak valid atau tidak ada — pakai Authorization: Bearer <token>', type: 'authentication_error' } });
  return false;
}

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, `http://${req.headers.host || '127.0.0.1'}`);
  const p = url.pathname;

  try {
    if ((p === '/health' || p === '/healthz') && req.method === 'GET') {
      return sendJson(res, 200, {
        status: 'ok',
        uptimeSeconds: Math.round(process.uptime()),
        providers: providers.map((pr) => ({
          name: pr.name,
          format: pr.format,
          enabled: pr.enabled,
          models: [...new Set(pr.modelMap.map((m) => m.client))],
          cooled: pr.cooledUntil > Date.now(),
        })),
      });
    }

    if (p === '/v1/models' && req.method === 'GET') {
      if (!checkAuth(req, res)) return;
      const seen = new Set();
      const data = [];
      for (const pr of providers) {
        if (!pr.enabled) continue;
        for (const m of pr.modelMap) {
          if (seen.has(m.client)) continue;
          seen.add(m.client);
          data.push({ id: m.client, object: 'model', created: 0, owned_by: pr.name });
        }
      }
      return sendJson(res, 200, { object: 'list', data });
    }

    if (p === '/usage' && req.method === 'GET') {
      if (!checkAuth(req, res)) return;
      return sendJson(res, 200, readUsageAggregate());
    }

    if (req.method === 'POST' && p === '/v1/messages/count_tokens') {
      if (!checkAuth(req, res)) return;
      const raw = await readRequestBody(req);
      let body;
      try { body = JSON.parse(raw); } catch { return sendJson(res, 400, { error: { message: 'body bukan JSON yang valid', type: 'invalid_request_error' } }); }
      return handleCountTokens(body, res);
    }

    if (req.method === 'POST' && (p === '/v1/messages' || p === '/v1/chat/completions' || p === '/v1/responses' || p === '/responses')) {
      if (!checkAuth(req, res)) return;
      const raw = await readRequestBody(req);
      let body;
      try { body = JSON.parse(raw); } catch { return sendJson(res, 400, { error: { message: 'body bukan JSON yang valid', type: 'invalid_request_error' } }); }
      const sourceFormat = p === '/v1/messages' ? 'anthropic' : p === '/v1/chat/completions' ? 'openai' : 'responses';
      const clientModel = body.model;
      if (!clientModel || typeof clientModel !== 'string') {
        return sendJson(res, 400, { error: { message: 'field "model" wajib diisi', type: 'invalid_request_error' } });
      }
      const started = Date.now();

      if (body.stream) {
        // Streaming: commit hanya setelah frame konten pertama (bootstrap buffering).
        let settled = false;
        try {
          await dispatchStream(sourceFormat, body, clientModel, (provider, upstreamModel, attemptStarted, buffered, translateEvent, upstreamRes, leftover, alreadyEnded) => {
            settled = true;
            res.writeHead(200, {
              'Content-Type': 'text/event-stream',
              'Cache-Control': 'no-cache',
              Connection: 'keep-alive',
              'X-Accel-Buffering': 'no',
            });
            let tailText = leftover || '';
            let usageFromStream = null;
            const finishStream = () => {
              if (tailText.trim()) {
                flushEvents(parseSseBuffer(tailText + '\n\n').map((evt) => ({ ...evt, raw: reconstructRaw(evt) })));
                tailText = '';
              }
              if (sourceFormat === 'openai') res.write('data: [DONE]\n\n');
              const u = usageFromStream || {};
              logUsage({
                ts: new Date().toISOString(), provider: provider.name, model: clientModel,
                inputTokens: u.input_tokens || u.prompt_tokens || 0,
                outputTokens: u.output_tokens || u.completion_tokens || 0,
                status: 200, latencyMs: Date.now() - attemptStarted, stream: true,
              });
              res.end();
            };
            const flushEvents = (events) => {
              for (const evt of events) {
                const lines = translateEvent(evt);
                for (const line of lines) res.write(line);
                // Lacak usage dari event penutup untuk log (bentuk: usage / message.usage / response.usage)
                if (evt.data && evt.data !== '[DONE]') {
                  try {
                    const d = JSON.parse(evt.data);
                    const u = d.usage || (d.message && d.message.usage) || (d.response && d.response.usage);
                    if (u) usageFromStream = { ...(usageFromStream || {}), ...u };
                  } catch { /* abaikan */ }
                }
              }
            };
            flushEvents(buffered);
            if (alreadyEnded) {
              // Upstream sudah selesai saat bootstrap — tidak ada 'end' lagi yang
              // akan datang, jadi tutup stream client sekarang juga.
              finishStream();
              return;
            }
            upstreamRes.on('data', (chunk) => {
              tailText += chunk.toString('utf8');
              const idx = tailText.lastIndexOf('\n\n');
              if (idx === -1) return;
              const complete = tailText.slice(0, idx + 2);
              tailText = tailText.slice(idx + 2);
              flushEvents(parseSseBuffer(complete).map((evt) => ({ ...evt, raw: reconstructRaw(evt) })));
            });
            upstreamRes.on('end', finishStream);
            upstreamRes.on('close', () => { if (!res.writableEnded) finishStream(); });
            upstreamRes.on('error', () => {
              if (!res.writableEnded) res.end();
            });
          });
        } catch (e) {
          if (settled) return; // sudah commit, tidak bisa kirim error JSON lagi
          if (e.isClientError || e.status === 404) {
            return sendJson(res, e.status || 400, { error: { message: e.message, type: 'invalid_request_error' } });
          }
          const status = e.status || 502;
          return sendJson(res, status, { error: { message: e.message, type: 'upstream_error', upstream: e.upstreamJson || undefined } });
        }
        return;
      }

      // Non-streaming
      try {
        const result = await dispatchNonStream(sourceFormat, body, clientModel);
        return sendJson(res, result.status, result.json);
      } catch (e) {
        if (e.isClientError || e.status === 404) {
          return sendJson(res, e.status || 400, { error: { message: e.message, type: 'invalid_request_error' } });
        }
        const status = e.status || 502;
        return sendJson(res, status, { error: { message: e.message, type: 'upstream_error', upstream: e.upstreamJson || undefined } });
      }
    }

    return sendJson(res, 404, { error: { message: `route tidak dikenal: ${req.method} ${p}`, type: 'not_found_error' } });
  } catch (e) {
    if (!res.headersSent) {
      sendJson(res, e.status || 500, { error: { message: e.message || 'kesalahan server', type: 'internal_error' } });
    }
  }
});

  // -- API lifecycle untuk main.js ---------------------------------------

  let running = false;

  function getStatus() {
    return {
      running,
      host: HOST,
      port: PORT,
      url: `http://${HOST}:${PORT}`,
      uptimeSeconds: Math.round(process.uptime()),
      // Token TIDAK PERNAH dikembalikan di status — hanya lewat
      // getToken() saat UI Endpoint memintanya untuk ditampilkan/disalin.
      providers: providers.map((pr) => ({
        name: pr.name,
        format: pr.format,
        enabled: pr.enabled,
        models: [...new Set(pr.modelMap.map((m) => m.client))],
        cooled: pr.cooledUntil > Date.now(),
      })),
    };
  }

  function start() {
    if (running) return Promise.resolve(getStatus());
    return new Promise((resolve, reject) => {
      const onErr = (err) => {
        server.removeListener('listening', onListen);
        reject(Object.assign(new Error(err.code === 'EADDRINUSE'
          ? `port ${PORT} sudah dipakai — router tidak bisa jalan (mungkin AkunHub lain masih berjalan)`
          : `router gagal start: ${err.message}`), { code: err.code || 'E_START' }));
      };
      const onListen = () => {
        server.removeListener('error', onErr);
        running = true;
        log(`[router] berjalan di http://${HOST}:${PORT} | provider: ${providers.map((p) => p.name).join(', ') || '(belum ada)'}`);
        resolve(getStatus());
      };
      server.once('error', onErr);
      server.once('listening', onListen);
      server.listen(PORT, HOST);
    });
  }

  function stop() {
    return new Promise((resolve) => {
      if (!running) return resolve(getStatus());
      server.close(() => {
        running = false;
        log('[router] berhenti.');
        resolve(getStatus());
      });
      // Paksa tutup bila ada koneksi menggantung (max 2 detik).
      setTimeout(() => {
        if (running) {
          running = false;
          try { server.closeAllConnections(); } catch { /* abaikan */ }
          resolve(getStatus());
        }
      }, 2000).unref();
    });
  }

  function regenerateToken() {
    token = crypto.randomBytes(24).toString('hex');
    return token;
  }

  return {
    start,
    stop,
    getStatus,
    setProviders,
    getToken: () => token,
    regenerateToken,
    getUsage: readUsageAggregate,
    testProviderModels: upstreamGetModels,
  };
}

module.exports = { createRouter };
