'use strict';
/* Menu Perintah universal + daftar otomasi n8n (v1.1.59).
 *
 * SEMBUNYI di balik pill kecil bintang + tulisan (user
 * 2026-12-12 06:38: wajah robot tidak cocok; label layanan
 * "Suruh AI", hub agent "Suruh AI Agent"): default hanya
 * pill ramping itu yang terlihat di SEMUA tempat (21 hub
 * agent, Dashboard layanan, Providers); dipencet, bar
 * ramping + chip contoh muncul;
 * diklik lagi, tenggelam/sembunyi. Bar-nya sendiri tetap
 * ramping satu baris: chip contoh kecil di atas bar, kotak
 * ketik perintah, pilihan akun/agen ringkas, tombol Jalankan. Contoh perintah menyesuaikan
 * kategori: AI/agent = tugas, Email = cek/ringkas/cari/draf,
 * Medsos = caption/cek komentar/jadwal, Shopee & marketplace
 * = cari/banding/pantau harga, Video = prompt render.
 *
 * Eksekusi NYATA lewat akun layanan itu sendiri:
 * - AI chat: kirim/panen mekanisme Group Room yang sama.
 * - Email/medsos/marketplace: halaman akun dibaca di tab latar
 *   partisi akun itu (command:read-account), lalu diringkas AI
 *   yang ada; tanpa AI, baris aslinya ditampilkan apa adanya.
 * - Agent: CLI prompt / akun web agent / n8n jadi kartu otomasi.
 * - Video: dikirim ke Render Video (job tercatat di Tracker).
 * Gagal = jujur + tawaran Group Room. Gerbang persetujuan:
 * kirim email / posting / beli / bayar / hapus TIDAK PERNAH
 * otomatis — hasilnya draf/rencana + tombol Buka Akun.
 * Status hasil: SUCCESS / PARTIAL / FAILED / UNKNOWN + bukti.
 *
 * automations + commandHistory dideklarasikan di renderer.js
 * (urutan muat script). Bar dirender lazy hanya saat dibuka —
 * Dashboard dan buka akun tetap seketika. */

let commandOpenServiceId = ''; /* panel Dashboard yang terbuka */
const commandPanelState = new Map(); /* key -> {text, accountId, agentId, executor, running, resultId} */
let automationExpandedId = '';
let automationRunningId = '';
let commandTimer = null;

function commandUid(prefix) {
  return prefix + '-' + Date.now() + '-' + Math.random().toString(36).slice(2, 7);
}
function commandState(key) {
  if (!commandPanelState.has(key)) {
    commandPanelState.set(key, { text: '', accountId: '', agentId: '', executor: 'target', running: false, resultId: '', open: false });
  }
  return commandPanelState.get(key);
}

/* ---------------- Kategori + contoh perintah ---------------- */
const COMMAND_MARKETPLACES = ['shopee', 'tokopedia', 'lazada', 'blibli', 'bukalapak', 'carousell', 'olx', 'ebay', 'aliexpress', 'temu', 'zalora', 'tiktok shop', 'facebook marketplace'];
const COMMAND_VIDEO = ['flow', 'kling', 'runway', 'capcut', 'suno', 'elevenlabs', 'pika', 'luma', 'hailuo', 'minimax video'];
function commandCategory(svc) {
  if (!svc) return 'generic';
  const n = String(svc.name || '').toLowerCase();
  if (/(gmail|outlook|proton mail|yahoo mail|mail)/.test(n) && !n.includes('manus')) return 'email';
  if (COMMAND_MARKETPLACES.some((m) => n.includes(m))) return 'marketplace';
  if (COMMAND_VIDEO.some((v) => n === v || n.startsWith(v + ' '))) return 'video';
  if (svc.tab === 'sosial') return 'social';
  if (svc.tab === 'ai') return 'ai';
  return 'generic';
}
function commandExamples(category, name) {
  const map = {
    ai: ['Buatkan rencana konten 7 hari', 'Riset tren terbaru lalu ringkas', 'Tulis skrip video 60 detik'],
    agent: ['Buatkan aplikasi kasir sederhana', 'Perbaiki bug dan tes hasilnya', 'Buat otomasi: tiap email baru masuk, ringkas pakai Gemini'],
    email: ['Cek email baru dari siapa saja', 'Ringkas email hari ini', 'Cari email dari Shopee', 'Buatkan draf balasan email terakhir'],
    social: ['Buatkan caption untuk foto produk', 'Cek komentar terbaru', 'Jadwalkan posting jam 19.00: promo minggu ini'],
    marketplace: ['Cari sepatu lari di bawah 300 ribu', 'Bandingkan harga earbuds bluetooth', 'Pantau harga beras 5 kg'],
    video: ['Diorama miniatur pasar pagi, kamera melayang pelan, cahaya pagi hangat', 'Video vertikal 9:16: kucing kurir mengantar paket di kota mini'],
    generic: ['Ringkas isi halaman ' + name, 'Cari informasi terbaru di ' + name],
  };
  return map[category] || map.generic;
}
function commandPlaceholder(category, name) {
  const map = {
    ai: 'Ketik tugas untuk ' + name + '…',
    agent: 'Perintah untuk agent ini… (mis. buatkan aplikasi kasir sederhana)',
    email: 'Perintah email… (mis. ringkas email hari ini)',
    social: 'Perintah ' + name + '… (mis. buatkan caption, cek komentar terbaru)',
    marketplace: 'Perintah belanja… (mis. cari sepatu lari di bawah 300 ribu)',
    video: 'Prompt render untuk ' + name + '…',
    generic: 'Ketik perintah untuk ' + name + '…',
  };
  return map[category] || map.generic;
}

/* ---------------- Bar perintah ramping ---------------- */
function commandContextInfo(key) {
  if (key.startsWith('agent:')) {
    const agent = window.agentById(key.slice(6)) || window.agentById('n8n');
    return { key, type: 'agent', agent, name: agent.name, category: 'agent', svc: null };
  }
  const svc = svcById(key.slice(4));
  return { key, type: 'service', svc, name: svc ? svc.name : 'Layanan', category: commandCategory(svc), agent: null };
}
function commandResultById(id) {
  return (commandHistory || []).find((r) => r.id === id) || null;
}
const COMMAND_STATUS_LABEL = {
  SUCCESS: 'SUCCESS — berhasil', PARTIAL: 'PARTIAL — sebagian',
  FAILED: 'FAILED — gagal', UNKNOWN: 'UNKNOWN — belum pasti',
};
function commandResultHTML(result) {
  if (!result) return '';
  const st = COMMAND_STATUS_LABEL[result.status] ? result.status : 'UNKNOWN';
  return '<article class="cmd-result" id="cmd-result-' + esc(result.id) + '">'
    + '<div class="cmd-result-head"><span class="cmd-status st-' + st.toLowerCase() + '">' + esc(COMMAND_STATUS_LABEL[st]) + '</span>'
    + '<b>' + esc(result.title || result.command) + '</b>'
    + '<span class="work-meta">' + esc(fmtLast(result.time)) + (result.via ? ' • via ' + esc(result.via) : '') + '</span></div>'
    + (result.note ? '<p class="cmd-result-note">' + esc(result.note) + '</p>' : '')
    + (result.text ? '<div class="cmd-result-text">' + esc(result.text) + '</div>' : '')
    + '<div class="media-row-actions">'
    + '<button type="button" class="prov-btn" data-cmd-act="to-catatan" data-id="' + esc(result.id) + '">Simpan ke Catatan</button>'
    + '<button type="button" class="prov-btn" data-cmd-act="to-tugas" data-id="' + esc(result.id) + '">Jadi Tugas</button>'
    + '<button type="button" class="prov-btn" data-cmd-act="to-group" data-id="' + esc(result.id) + '">Kirim ke Group Room</button>'
    + '<button type="button" class="prov-btn" data-cmd-act="to-render" data-id="' + esc(result.id) + '">Kirim ke Render</button>'
    + '<button type="button" class="prov-btn" data-cmd-act="copy" data-id="' + esc(result.id) + '">Salin</button>'
    + (result.accountId ? '<button type="button" class="prov-btn primary" data-cmd-act="open-account" data-id="' + esc(result.id) + '">Buka Akun</button>' : '')
    + (result.status !== 'SUCCESS' ? '<button type="button" class="prov-btn primary" data-cmd-act="to-group" data-id="' + esc(result.id) + '">Coba via Group Room</button>' : '')
    + '</div></article>';
}
/* Pill kecil pemicu Menu Perintah (revisi v1.1.60, user
 * 06:34-06:38: wajah robot tidak cocok ditempel di menu
 * perintah): bintang + tulisan, label per konteks —
 * layanan/AI biasa "Suruh AI", hub AI Agent "Suruh AI
 * Agent". Kecil, rapi, tidak terlalu kelihatan. Dipencet =
 * bar muncul, klik lagi = tenggelam/sembunyi. */
const COMMAND_SPARKLE_SVG = '<svg class="cmd-pill-ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2l1.9 6.6L20.5 10l-6.6 1.9L12 18.5l-1.9-6.6L3.5 10l6.6-1.4z"/><path d="M19 15.5l.8 2.7 2.7.8-2.7.8L19 22.5l-.8-2.7-2.7-.8 2.7-.8z"/></svg>';
function commandPillLabel(isAgent) { return isAgent ? 'Suruh AI Agent' : 'Suruh AI'; }
function commandPillButtonHTML(attrs, name, open, isAgent, small) {
  const label = commandPillLabel(isAgent);
  return '<button type="button" class="cmd-pill-btn' + (small ? ' sm' : '') + (open ? ' on' : '') + '" ' + attrs
    + ' aria-expanded="' + (open ? 'true' : 'false') + '" aria-label="' + label + ' — Menu Perintah ' + esc(name) + '"'
    + ' title="' + label + ' (' + esc(name) + ') — pencet untuk ' + (open ? 'menyembunyikan' : 'memunculkan') + ' bar perintah">'
    + COMMAND_SPARKLE_SVG + '<span>' + label + '</span></button>';
}
function commandToggleButtonHTML(key, name, open, isAgent) {
  return commandPillButtonHTML('data-cmd-toggle="' + esc(key) + '"', name, open, isAgent, false);
}
/* Bar perintah ramping satu baris, SEMBUNYI default: yang
 * dirender hanya pill kecil Suruh AI / Suruh AI Agent; chip
 * contoh + bar + pilihan + hasil baru dirender saat dipencet
 * (lazy — Dashboard/hub tetap seketika dan bersih). Enter
 * ikut menjalankan. */
function commandPanelHTML(key) {
  const info = commandContextInfo(key);
  const st = commandState(key);
  const pill = commandToggleButtonHTML(key, info.name, st.open, info.type === 'agent');
  if (!st.open) {
    return '<section class="cmd-bar cmd-hidden" id="cmd-panel-' + esc(key.replace(/[^a-z0-9]/gi, '-')) + '" data-cmd-key="' + esc(key) + '">'
      + pill + '</section>';
  }
  const examples = commandExamples(info.category, info.name);
  let picker = '';
  if (info.type === 'agent') {
    if (!st.agentId) st.agentId = info.agent.id;
    picker = '<select class="cmd-pick" title="Agen tujuan" aria-label="Agen tujuan" data-cmd-field="agentId" data-key="' + esc(key) + '">'
      + (window.AGENTS || []).map((a) => '<option value="' + esc(a.id) + '"' + (st.agentId === a.id ? ' selected' : '') + '>' + esc(a.name) + '</option>').join('')
      + '</select>'
      + '<select class="cmd-pick" title="Pelaksana: agent itu sendiri atau Group Room Semua AI" aria-label="Pelaksana" data-cmd-field="executor" data-key="' + esc(key) + '">'
      + '<option value="target"' + (st.executor === 'target' ? ' selected' : '') + '>Agent itu sendiri</option>'
      + '<option value="group"' + (st.executor === 'group' ? ' selected' : '') + '>Group Room (Semua AI)</option>'
      + '</select>';
  } else {
    const list = info.svc ? accounts.filter((a) => a.serviceId === info.svc.id) : [];
    if (!list.some((a) => a.id === st.accountId)) st.accountId = list.length ? list[0].id : '';
    picker = '<select class="cmd-pick" title="Akun pelaksana" aria-label="Akun pelaksana" data-cmd-field="accountId" data-key="' + esc(key) + '"' + (list.length ? '' : ' disabled') + '>'
      + (list.length
        ? list.map((a) => '<option value="' + esc(a.id) + '"' + (st.accountId === a.id ? ' selected' : '') + '>' + esc(a.name) + '</option>').join('')
        : '<option value="">Belum ada akun ' + esc(info.name) + '</option>')
      + '</select>';
  }
  const result = st.resultId ? commandResultById(st.resultId) : null;
  return '<section class="cmd-bar" id="cmd-panel-' + esc(key.replace(/[^a-z0-9]/gi, '-')) + '" data-cmd-key="' + esc(key) + '">'
    + pill
    + '<div class="cmd-collapse">'
    + '<div class="cmd-examples">' + examples.map((ex) =>
      '<button type="button" class="cmd-example" data-cmd-act="example" data-key="' + esc(key) + '" data-text="' + esc(ex) + '">' + esc(ex) + '</button>').join('') + '</div>'
    + '<div class="cmd-bar-row">'
    + '<span class="cmd-bar-ico" aria-hidden="true" title="Menu Perintah ' + esc(info.name) + ' — kirim email, posting, dan beli tidak pernah otomatis">⌘</span>'
    + '<input type="text" class="cmd-input" data-cmd-field="text" data-key="' + esc(key) + '" value="' + esc(st.text) + '" placeholder="' + esc(commandPlaceholder(info.category, info.name)) + '" />'
    + picker
    + '<button type="button" class="prov-add-btn cmd-run" data-cmd-act="run" data-key="' + esc(key) + '"' + (st.running ? ' disabled' : '') + '>'
    + (st.running ? 'Menjalankan…' : '▶ Jalankan') + '</button></div>'
    + (st.running ? '<div class="cmd-live"><span class="cmd-live-status">' + esc(st.progress || 'Menjalankan…') + '</span>'
      + '<div class="cmd-live-text">' + esc(st.partial || '') + '</div></div>' : '')
    + (result ? commandResultHTML(result) : '')
    + '</div></section>';
}
/* Pencet pill = bar muncul; klik lagi = tenggelam/sembunyi.
 * State per key tersimpan, jadi hasil/teks tidak hilang. */
function commandTogglePanel(key) {
  const st = commandState(key);
  st.open = !st.open;
  commandRerenderPanel(key);
  if (st.open) {
    const input = document.querySelector('#cmd-panel-' + key.replace(/[^a-z0-9]/gi, '-') + ' .cmd-input');
    if (input) input.focus();
  }
  return st.open;
}
function commandRerenderPanel(key) {
  const el = document.getElementById('cmd-panel-' + key.replace(/[^a-z0-9]/gi, '-'));
  if (!el) return;
  const tmp = document.createElement('div');
  tmp.innerHTML = commandPanelHTML(key);
  el.replaceWith(tmp.firstElementChild);
  bindCustomLogoFallbacks();
}

/* ---------------- Mesin eksekusi perintah ---------------- */
function commandRecord(result) {
  const entry = {
    id: commandUid('cmd'),
    time: new Date().toISOString(),
    status: COMMAND_STATUS_LABEL[result.status] ? result.status : 'UNKNOWN',
    title: String(result.title || result.command || '').slice(0, 160),
    command: String(result.command || '').slice(0, 2000),
    text: String(result.text || '').slice(0, 8000),
    note: String(result.note || '').slice(0, 600),
    via: String(result.via || ''),
    contextKey: String(result.contextKey || ''),
    serviceId: String(result.serviceId || ''),
    accountId: String(result.accountId || ''),
    agentId: String(result.agentId || ''),
  };
  commandHistory = [entry, ...(commandHistory || [])].slice(0, 100);
  persist();
  logEvent('Menu Perintah [' + entry.status + '] ' + entry.title);
  return entry;
}
/* Gerbang persetujuan: aksi yang mengubah dunia luar tidak
 * pernah otomatis. Draf/jadwal pengingat/cek boleh jalan. */
function commandNeedsApproval(text) {
  const t = ' ' + String(text || '').toLowerCase() + ' ';
  if (/(draf|draft|buatkan caption|jadwalkan|ingatkan|cek|ringkas|cari|bandingkan|pantau)/.test(t)
    && !/(kirim sekarang|posting sekarang|post sekarang|publish sekarang|beli sekarang|checkout|bayar sekarang)/.test(t)) return '';
  if (/(kirim email|kirimkan email|balas email ini|send email)/.test(t)) return 'mengirim email';
  if (/(posting|post|publish|unggah|upload).*(sekarang|langsung|ke instagram|ke threads|ke facebook|ke tiktok|ke youtube)/.test(t)) return 'posting ke media sosial';
  if (/(beli|checkout|bayar|transfer|pesan sekarang|order sekarang)/.test(t)) return 'membeli/membayar';
  if (/(hapus akun|delete account|tutup akun)/.test(t)) return 'menghapus akun';
  return '';
}
function commandAiParticipant() {
  const pref = ['muse', 'gemini', 'chatgpt', 'claude', 'deepseek'];
  const { ai } = groupParticipants();
  for (const id of pref) {
    const p = ai.find((x) => x.serviceId === id);
    if (p) return p;
  }
  return ai[0] || null;
}
/* v1.1.60: progres HIDUP menu perintah — dulu tombol hanya
 * "Menjalankan…" menit-menitan tanpa kabar (bukti user: caption
 * Facebook macet). Status peserta (Antre/Mengirim/Menunggu/
 * Menulis…) + teks parsial mengalir ditampilkan di panel,
 * update teks saja tiap 250ms tanpa render ulang panel. */
function commandWatchParticipant(key, p) {
  if (!key || !p) return () => {};
  const st = commandState(key);
  st.progress = 'Menjalankan…'; st.partial = '';
  const iv = setInterval(() => {
    const gst = (typeof groupRunState !== 'undefined' && groupRunState.get(p.id)) || null;
    if (!gst) return;
    const label = (typeof groupStatusLabel === 'function' ? groupStatusLabel(gst.status) : gst.status) + ' — ' + p.name;
    st.progress = label;
    if (gst.result) st.partial = gst.result;
    const panel = document.getElementById('cmd-panel-' + key.replace(/[^a-z0-9]/gi, '-'));
    if (!panel) return;
    const statusEl = panel.querySelector('.cmd-live-status');
    const textEl = panel.querySelector('.cmd-live-text');
    if (statusEl && statusEl.textContent !== label) statusEl.textContent = label;
    if (textEl && gst.result && textEl.textContent !== gst.result) textEl.textContent = gst.result;
  }, 500); /* v1.1.82 ringan: progres tetap hidup, watcher lebih longgar */
  return () => clearInterval(iv);
}
async function commandAskAi(prompt, ctx, key) {
  const p = commandAiParticipant();
  if (!p) return { ok: false, error: 'Belum ada akun AI di AkunHub untuk membantu perintah ini.' };
  const unwatch = commandWatchParticipant(key, p);
  try {
    const r = await groupSendParticipant(p, prompt, ctx || groupNewRun('perintah'));
    return { ...r, participant: p };
  } finally { unwatch(); }
}
function commandSearchUrl(svc, acc, query) {
  const q = encodeURIComponent(query);
  const custom = acc && acc.url && /^https:\/\//i.test(acc.url) ? acc.url : '';
  let host = '';
  try { host = new URL(custom || svc.url).host; } catch (e) { host = ''; }
  let svcHost = '';
  try { svcHost = new URL(svc.url).host; } catch (e) { svcHost = ''; }
  /* Akun dengan URL khusus (mis. stub uji / self-host): cari di
   * alamat akun itu sendiri, bukan host bawaan layanan. */
  if (custom && host !== svcHost) {
    const u = new URL(custom);
    u.searchParams.set('q', query);
    return u.toString();
  }
  const n = String(svc.name || '').toLowerCase();
  if (n.includes('shopee')) return 'https://shopee.co.id/search?keyword=' + q;
  if (n.includes('tokopedia')) return 'https://www.tokopedia.com/search?q=' + q;
  if (n.includes('lazada')) return 'https://www.lazada.co.id/catalog/?q=' + q;
  if (n.includes('blibli')) return 'https://www.blibli.com/cari/' + q;
  if (n.includes('bukalapak')) return 'https://www.bukalapak.com/products?search%5Bkeywords%5D=' + q;
  if (n.includes('ebay')) return 'https://www.ebay.com/sch/i.html?_nkw=' + q;
  if (n.includes('aliexpress')) return 'https://www.aliexpress.com/wholesale?SearchText=' + q;
  if (n.includes('temu')) return 'https://www.temu.com/search_result.html?search_key=' + q;
  if (n.includes('carousell')) return 'https://www.carousell.co.id/search/' + q;
  if (n.includes('olx')) return 'https://www.olx.co.id/items/q-' + q;
  if (n.includes('zalora')) return 'https://www.zalora.co.id/catalog/?q=' + q;
  const u = new URL(svc.url);
  u.searchParams.set('q', query);
  return u.toString();
}
function commandExtractQuery(text) {
  return String(text || '')
    .replace(/^(tolong\s+)?(cari|carikan|bandingkan|pantau|cek|lihat)\s+(harga\s+)?/i, '')
    .replace(/\s+di\s+(shopee|tokopedia|lazada|blibli|bukalapak|ebay|aliexpress|temu|carousell|olx|zalora)\s*$/i, '')
    .trim();
}
async function commandReadAndAnswer(info, acc, text, readKind, readUrl) {
  const st = commandState(info.key); st.progress = 'Membaca halaman ' + acc.name + '…'; st.partial = '';
  commandRerenderPanel(info.key);
  const read = await window.istana.commandReadAccount({
    serviceId: info.svc.id, accountId: acc.id, name: acc.name,
    serviceName: info.svc.name, url: readUrl, proxy: effectiveProxyOf(acc), kind: readKind,
  }).catch((e) => ({ ok: false, error: e.message }));
  if (window.istana.groupReleaseTabs) {
    window.istana.groupReleaseTabs([{ serviceId: info.svc.id, accountId: acc.id }]).catch(() => {});
  }
  if (!read || !read.ok) {
    return {
      status: 'FAILED', via: acc.name,
      note: (read && read.error) || 'Gagal membaca halaman akun.',
      text: '',
    };
  }
  const rowsText = (read.rows || []).map((r, i) => (i + 1) + '. ' + r.text).join('\n');
  const prompt = 'Kamu membantu perintah user di AkunHub untuk layanan ' + info.name + ' (akun ' + acc.name + ').\n'
    + 'Perintah user: ' + text + '\n\n'
    + 'Isi halaman asli yang terbaca dari akun itu (judul: ' + (read.title || '-') + ', alamat: ' + (read.url || '-') + '):\n'
    + rowsText.slice(0, 6000) + '\n\n'
    + 'Jawab perintah user HANYA berdasarkan isi di atas. Sebutkan pengirim/harga/nama persis seperti tertulis bila ada. '
    + 'Kalau isinya tidak cukup untuk menjawab, katakan apa adanya bagian mana yang tidak terbaca. Bahasa Indonesia, ringkas dan jelas.';
  const ai = await commandAskAi(prompt, null, 'agent:n8n');
  if (ai.ok) {
    return {
      status: 'SUCCESS', via: acc.name + ' + ' + ai.participant.name,
      note: 'Dibaca dari halaman asli ' + acc.name + ' (' + (read.rows || []).length + ' baris), diringkas ' + ai.participant.name + '.',
      text: ai.text,
    };
  }
  return {
    status: 'PARTIAL', via: acc.name,
    note: 'Halaman akun berhasil dibaca, tapi ringkasan AI gagal: ' + ai.error + ' Baris asli dari halaman ditampilkan apa adanya di bawah.',
    text: rowsText,
  };
}
async function commandExecuteService(info, text) {
  const st = commandState(info.key);
  const list = info.svc ? accounts.filter((a) => a.serviceId === info.svc.id) : [];
  const acc = list.find((a) => a.id === st.accountId) || list[0] || null;
  const base = { command: text, contextKey: info.key, serviceId: info.svc ? info.svc.id : '', accountId: acc ? acc.id : '' };
  if (!acc) {
    return commandRecord({ ...base, status: 'FAILED', title: text,
      note: 'Belum ada akun ' + info.name + ' di AkunHub — tambahkan akunnya dulu (tombol + di Dashboard), login di halaman resminya, lalu jalankan perintah lagi.' });
  }
  const approval = commandNeedsApproval(text);
  if (approval) {
    return commandRecord({ ...base, status: 'PARTIAL', title: text, via: acc.name,
      note: 'Perintah ini berarti ' + approval + ' — tidak pernah otomatis di AkunHub. Periksa dan lakukan sendiri lewat Buka Akun, atau ubah perintahnya jadi draf/rencana.' });
  }
  const cat = info.category;
  const lower = text.toLowerCase();
  /* Jadwal posting = pengingat lokal + draf caption; postingnya
   * sendiri tetap persetujuan user di akun medsosnya. */
  if (cat === 'social' && /(jadwal|ingatkan).*(posting|post)/.test(lower)) {
    const timeMatch = lower.match(/jam\s*(\d{1,2})[.:](\d{2})/) || lower.match(/jam\s*(\d{1,2})\b/);
    const hh = timeMatch ? String(Math.min(23, Number(timeMatch[1]))).padStart(2, '0') : '19';
    const mm = timeMatch && timeMatch[2] ? timeMatch[2] : '00';
    const now = new Date();
    const due = new Date(now.getFullYear(), now.getMonth(), now.getDate(), Number(hh), Number(mm));
    if (due <= now) due.setDate(due.getDate() + 1);
    const dueStr = due.getFullYear() + '-' + String(due.getMonth() + 1).padStart(2, '0') + '-' + String(due.getDate()).padStart(2, '0');
    tugasList = [{ id: commandUid('tugas'), title: 'Posting ' + info.name + ' jam ' + hh + '.' + mm + ': ' + text.slice(0, 100), priority: 'sedang', due: dueStr, done: false, fav: false, createdAt: now.toISOString(), updatedAt: now.toISOString() }, ...tugasList];
    await persist();
    if (typeof checkTugasNotifications === 'function') checkTugasNotifications();
    const ai = await commandAskAi('Buatkan caption siap posting untuk ' + info.name + ' berdasarkan perintah ini: ' + text + '\nTulis HANYA caption-nya (boleh hashtag), bahasa Indonesia.', null, info.key);
    return commandRecord({ ...base, status: ai.ok ? 'SUCCESS' : 'PARTIAL', title: text, via: acc.name + (ai.ok ? ' + ' + ai.participant.name : ''),
      note: 'Pengingat posting dibuat di Tugas untuk ' + dueStr + ' jam ' + hh + '.' + mm + '. Postingnya sendiri tetap kamu lakukan/ setujui di akun ' + info.name + ' — tidak otomatis.',
      text: ai.ok ? ai.text : ('Draf caption gagal dibuat: ' + ai.error) });
  }
  if (cat === 'social' && /(caption|hashtag|ide konten|buatkan postingan|tulis postingan)/.test(lower)) {
    const ai = await commandAskAi('Kamu membantu akun ' + info.name + ' (' + acc.name + ') di AkunHub. Perintah user: ' + text + '\nKerjakan langsung hasilnya (caption/hashtag/ide), bahasa Indonesia, siap salin. Jangan mengaku sudah memposting apa pun.', null, info.key);
    return commandRecord({ ...base, status: ai.ok ? 'SUCCESS' : 'FAILED', title: text,
      via: ai.ok ? ai.participant.name : acc.name, note: ai.ok ? 'Draf dibuat AI — posting tetap persetujuanmu di akun ' + info.name + '.' : ai.error,
      text: ai.ok ? ai.text : '' });
  }
  if (cat === 'ai') {
    const p = { id: 'acc:' + acc.id, kind: 'ai', name: acc.name, serviceName: info.svc.name, serviceId: info.svc.id, accountId: acc.id, account: acc, logoName: info.svc.name };
    const unwatch = commandWatchParticipant(info.key, p);
    const r = await groupSendParticipant(p, text, groupNewRun('perintah')).finally(unwatch);
    return commandRecord({ ...base, status: r.ok ? 'SUCCESS' : 'FAILED', title: text, via: acc.name,
      note: r.ok ? 'Balasan asli dari akun ' + acc.name + '.' : r.error, text: r.ok ? r.text : '' });
  }
  if (cat === 'video') {
    const mediaCat = (typeof MEDIA_SERVICES !== 'undefined' ? MEDIA_SERVICES : [])
      .find((c) => c.name.toLowerCase() === info.name.toLowerCase());
    if (mediaCat && typeof sendRenderJob === 'function') {
      const job = await sendRenderJob({ cat: mediaCat, account: acc, prompt: text, ratio: '', duration: '', style: '' });
      const ok = job && (job.status === 'terkirim' || job.status === 'manual');
      return commandRecord({ ...base, status: ok ? (job.status === 'terkirim' ? 'SUCCESS' : 'PARTIAL') : 'FAILED', title: text, via: acc.name,
        note: job ? ('Pekerjaan render tercatat di Render Tracker — status: ' + job.status + '. ' + (job.note || '')) : 'Render gagal dibuat.',
        text: text });
    }
    mediaPrefill = { prompt: text };
    showHomePage('render');
    return commandRecord({ ...base, status: 'PARTIAL', title: text, via: acc.name,
      note: 'Prompt dibawa ke menu Render Video — pilih layanan/akunnya lalu tekan Kirim Render.', text });
  }
  if (cat === 'marketplace') {
    const query = commandExtractQuery(text) || text;
    const r = await commandReadAndAnswer(info, acc, text, 'marketplace', commandSearchUrl(info.svc, acc, query));
    return commandRecord({ ...base, ...r, title: text });
  }
  if (cat === 'email') {
    const r = await commandReadAndAnswer(info, acc, text, 'email', accountUrl(acc));
    return commandRecord({ ...base, ...r, title: text });
  }
  /* Medsos cek komentar/DM + layanan umum: baca halaman akun. */
  const r = await commandReadAndAnswer(info, acc, text, cat === 'social' ? 'social' : 'generic', accountUrl(acc));
  return commandRecord({ ...base, ...r, title: text });
}
async function commandExecuteAgent(info, text) {
  const st = commandState(info.key);
  const agent = window.agentById(st.agentId) || info.agent;
  const base = { command: text, contextKey: info.key, agentId: agent.id };
  const approval = commandNeedsApproval(text);
  if (approval) {
    return commandRecord({ ...base, status: 'PARTIAL', title: text, via: agent.name,
      note: 'Perintah ini berarti ' + approval + ' — tidak pernah otomatis. Agent hanya menyiapkan draf/rencananya; eksekusi akhir persetujuanmu.' });
  }
  if (st.executor === 'group') {
    groupMode = 'semua-ai'; groupTarget = 'all';
    showHomePage('group');
    const input = $('#groupInput');
    if (input) input.value = text;
    const entry = commandRecord({ ...base, status: 'PARTIAL', title: text, via: 'Group Room (Semua AI)',
      note: 'Perintah dikirim ke Group Room — semua AI mengerjakannya di sana, hasil asli tampil di kartu peserta.' });
    groupRun(text);
    return entry;
  }
  if (agent.id === 'n8n') {
    const auto = automationCreateFromCommand(text);
    return commandRecord({ ...base, status: 'SUCCESS', title: text, via: 'n8n',
      note: 'Otomasi baru "' + auto.name + '" dibuat di daftar otomasi hub n8n (jadwal: ' + automationScheduleLabel(auto) + '). '
        + automationRequirementNote(auto),
      text: auto.flow });
  }
  const p = { id: 'agent:' + agent.id, kind: 'agent', name: agent.name, agentId: agent.id, logoName: agent.name, sub: agent.sub || '' };
  const unwatch = commandWatchParticipant(info.key, p);
  const r = await groupSendParticipant(p, text, groupNewRun('perintah-agent')).finally(unwatch);
  return commandRecord({ ...base, status: r.ok ? 'SUCCESS' : 'FAILED', title: text, via: agent.name,
    note: r.ok ? 'Hasil asli dari ' + agent.name + '.' : (r.error + ' Coba pelaksana Group Room (Semua AI) di pilihan di atas.'),
    text: r.ok ? r.text : '' });
}
async function commandRun(key) {
  const info = commandContextInfo(key);
  const st = commandState(key);
  const text = String(st.text || '').trim();
  if (!text) { toast('Ketik perintahnya dulu.'); return; }
  if (st.running) return;
  st.running = true; st.progress = 'Menjalankan…'; st.partial = '';
  commandRerenderPanel(key);
  try {
    const entry = info.type === 'agent'
      ? await commandExecuteAgent(info, text)
      : await commandExecuteService(info, text);
    st.resultId = entry.id;
    if (typeof notifyEvent === 'function' && entry.status === 'FAILED') {
      notifyEvent('perintah', 'Perintah gagal: ' + info.name, entry.note || entry.title, info.type === 'agent' ? 'agent' : 'dashboard');
    }
  } catch (e) {
    const entry = commandRecord({ command: text, contextKey: key, status: 'FAILED', title: text, note: e.message });
    st.resultId = entry.id;
  } finally {
    st.running = false; st.progress = ''; st.partial = '';
    commandRerenderPanel(key);
    if (info.agent && info.agent.id === 'n8n' && homePage === 'agent') renderAgentHubPage(currentAgent);
  }
}

/* ---------------- Daftar otomasi n8n ----------------
 * 5 otomasi bawaan seperti mockup yang disetujui user + otomasi
 * sendiri dari menu perintah n8n. Jadwal lokal NYATA (timer
 * aplikasi selama AkunHub terbuka). Yang butuh akun/n8n cloud
 * yang belum ada: status jujur "Belum terhubung" + Buka n8n —
 * tidak pernah pura-pura jalan. Posting/kirim/beli tidak pernah
 * otomatis: otomasi menyiapkan draf/laporan + notifikasi. */
const AUTOMATION_DEFAULTS = [
  { id: 'auto-email', name: 'Perangkum Email', icon: '✉', flow: 'Gmail → Gemini → Docs', trigger: 'Harian — cek email baru',
    schedule: { type: 'daily', time: '08:00' }, enabled: true, kind: 'email-summary',
    command: 'Cek email baru dari siapa saja lalu ringkas email hari ini' },
  { id: 'auto-post', name: 'Auto-Post Medsos', icon: '◎', flow: 'Jadwal → AI buat draf → persetujuanmu → Instagram / Threads', trigger: 'Penjadwal waktu',
    schedule: { type: 'daily', time: '19:00' }, enabled: true, kind: 'social-draft',
    command: 'Buatkan caption posting hari ini untuk media sosial saya' },
  { id: 'auto-riset', name: 'Riset Tren Harian', icon: '▶', flow: 'YouTube → Gemini → Notion', trigger: 'Pemicu harian 08:00',
    schedule: { type: 'daily', time: '08:00' }, enabled: true, kind: 'trend-research',
    command: 'Riset tren video dan topik yang sedang naik hari ini, ringkas peluang kontennya' },
  { id: 'auto-dm', name: 'Balas DM Otomatis', icon: '✎', flow: 'Instagram → AI buat draf balasan → persetujuanmu', trigger: 'DM masuk (dicek berkala)',
    schedule: { type: 'interval', minutes: 60 }, enabled: false, kind: 'dm-draft',
    command: 'Cek DM dan komentar terbaru, buatkan draf balasannya' },
  { id: 'auto-kuota', name: 'Laporan Kuota', icon: '▦', flow: 'Semua Akun → Catatan', trigger: 'Harian 23:00',
    schedule: { type: 'daily', time: '23:00' }, enabled: true, kind: 'quota-report',
    command: 'Buat laporan akun dan pemakaian hari ini' },
];
function automationEnsureDefaults() {
  let changed = false;
  if (!Array.isArray(automations)) { automations = []; changed = true; }
  for (const d of AUTOMATION_DEFAULTS) {
    if (!automations.some((a) => a.id === d.id)) {
      automations.push({ ...d, schedule: { ...d.schedule }, lastRun: '', lastStatus: '', lastNote: '', lastScheduledDate: '', custom: false });
      changed = true;
    }
  }
  return changed;
}
function automationScheduleLabel(a) {
  const s = a.schedule || { type: 'manual' };
  if (s.type === 'daily') return 'Harian ' + String(s.time || '08:00').replace(':', '.');
  if (s.type === 'interval') return 'Tiap ' + (s.minutes || 60) + ' menit';
  return 'Manual (Jalankan Sekarang)';
}
function automationAccountsFor(a) {
  const bySvc = (ids) => accounts.filter((x) => ids.includes(x.serviceId));
  if (a.kind === 'email-summary') return bySvc(['gmail', 'outlook', 'proton']);
  if (a.kind === 'social-draft' || a.kind === 'dm-draft') return accounts.filter((x) => { const s = svcById(x.serviceId); return s && s.tab === 'sosial'; });
  return [];
}
function automationRequirement(a) {
  if (a.kind === 'email-summary' && !automationAccountsFor(a).length) return 'Belum ada akun email (Gmail/Outlook/Proton) di AkunHub.';
  if ((a.kind === 'social-draft' || a.kind === 'dm-draft') && !automationAccountsFor(a).length) return 'Belum ada akun media sosial di AkunHub.';
  if ((a.kind === 'trend-research' || a.kind === 'social-draft' || a.kind === 'custom') && !commandAiParticipant()) return 'Belum ada akun AI di AkunHub untuk mengerjakannya.';
  return '';
}
function automationRequirementNote(a) {
  const req = automationRequirement(a);
  return req ? 'Status jujur: Belum terhubung — ' + req : 'Siap jalan dengan akun yang ada; jadwal lokal berjalan selama AkunHub terbuka.';
}
function automationStatusChip(a) {
  const req = automationRequirement(a);
  if (automationRunningId === a.id) return '<span class="cmd-status st-running">Menjalankan…</span>';
  if (!a.enabled) return '<span class="cmd-status st-off">Nonaktif</span>';
  if (req) return '<span class="cmd-status st-partial">Belum terhubung</span>';
  if (a.lastStatus) return '<span class="cmd-status st-' + a.lastStatus.toLowerCase() + '">' + esc(a.lastStatus) + '</span>';
  return '<span class="cmd-status st-success">Aktif</span>';
}
function automationCardHTML(a) {
  const expanded = automationExpandedId === a.id;
  const req = automationRequirement(a);
  const last = a.lastRun
    ? 'Terakhir jalan: ' + fmtLast(a.lastRun) + (a.lastNote ? ' • ' + a.lastNote : '')
    : 'Belum pernah jalan';
  let detail = '';
  if (expanded) {
    const s = a.schedule || { type: 'manual' };
    detail = '<div class="auto-detail">'
      + '<p><b>Perintah:</b> ' + esc(a.command) + '</p>'
      + '<p><b>Pemicu:</b> ' + esc(a.trigger) + ' • <b>Jadwal lokal:</b> ' + esc(automationScheduleLabel(a))
      + ' (timer di aplikasi ini selama AkunHub terbuka; workflow n8n cloud diatur di n8n sendiri).</p>'
      + (req ? '<p class="auto-req">Belum terhubung: ' + esc(req) + '</p>' : '<p>Siap jalan dengan akun yang ada.</p>')
      + '<div class="cmd-row"><label>Jadwal<select data-auto-field="scheduleType" data-id="' + esc(a.id) + '">'
      + '<option value="manual"' + (s.type === 'manual' ? ' selected' : '') + '>Manual</option>'
      + '<option value="daily"' + (s.type === 'daily' ? ' selected' : '') + '>Harian (jam)</option>'
      + '<option value="interval"' + (s.type === 'interval' ? ' selected' : '') + '>Berkala (menit)</option></select></label>'
      + '<label>Jam / menit<input type="text" data-auto-field="scheduleValue" data-id="' + esc(a.id) + '" value="'
      + esc(s.type === 'daily' ? (s.time || '08:00') : s.type === 'interval' ? String(s.minutes || 60) : '') + '" placeholder="08:00 atau 60" /></label>'
      + '<button type="button" class="prov-btn" data-cmd-act="auto-schedule-save" data-id="' + esc(a.id) + '">Simpan Jadwal</button>'
      + (a.custom ? '<button type="button" class="prov-btn danger" data-cmd-act="auto-delete" data-id="' + esc(a.id) + '">Hapus Otomasi</button>' : '')
      + '</div></div>';
  }
  return '<article class="auto-card' + (a.enabled ? '' : ' off') + '" data-automation="' + esc(a.id) + '">'
    + '<span class="auto-ico" aria-hidden="true">' + esc(a.icon || '⚙') + '</span>'
    + '<div class="auto-main"><div class="auto-title"><b>' + esc(a.name) + '</b>' + automationStatusChip(a) + '</div>'
    + '<div class="auto-flow">' + esc(a.flow) + '</div>'
    + '<div class="auto-meta">Pemicu: ' + esc(a.trigger) + ' • ' + esc(automationScheduleLabel(a)) + '</div>'
    + '<div class="auto-meta">' + esc(last) + '</div>' + detail + '</div>'
    + '<div class="auto-actions">'
    + '<button type="button" class="prov-btn" data-cmd-act="auto-open" data-id="' + esc(a.id) + '">' + (expanded ? 'Tutup' : 'Buka') + '</button>'
    + '<button type="button" class="prov-btn primary" data-cmd-act="auto-run" data-id="' + esc(a.id) + '"'
    + (automationRunningId === a.id ? ' disabled' : '') + '>▶ Jalankan Sekarang</button>'
    + '<button type="button" class="auto-toggle' + (a.enabled ? ' on' : '') + '" data-cmd-act="auto-toggle" data-id="' + esc(a.id) + '"'
    + ' role="switch" aria-checked="' + (a.enabled ? 'true' : 'false') + '" title="' + (a.enabled ? 'Matikan otomasi' : 'Nyalakan otomasi') + '"></button>'
    + '</div></article>';
}
function automationListHTML() {
  automationEnsureDefaults();
  const active = automations.filter((a) => a.enabled).length;
  const history = (commandHistory || []).slice(0, 5);
  return '<section class="auto-section"><div class="auto-head"><div><h3>Daftar Otomasi (' + automations.length + ')</h3>'
    + '<p>' + active + ' aktif • ' + (automations.length - active) + ' nonaktif — jadwal lokal berjalan selama AkunHub terbuka. '
    + 'Yang butuh akun/n8n cloud yang belum ada berstatus jujur <b>Belum terhubung</b>.</p></div>'
    + '<button type="button" class="prov-btn" data-cmd-act="auto-open-n8n">Buka n8n</button>'
    + '<button type="button" class="prov-add-btn" data-cmd-act="auto-add">+ Tambah Otomasi</button></div>'
    + automations.map(automationCardHTML).join('')
    + (history.length
      ? '<h3 class="auto-history-title">Hasil perintah terakhir</h3>' + history.map(commandResultHTML).join('')
      : '')
    + '</section>';
}
function automationCreateFromCommand(text) {
  automationEnsureDefaults();
  const timeMatch = String(text).toLowerCase().match(/jam\s*(\d{1,2})[.:](\d{2})/) || String(text).toLowerCase().match(/jam\s*(\d{1,2})\b/);
  const schedule = timeMatch
    ? { type: 'daily', time: String(Math.min(23, Number(timeMatch[1]))).padStart(2, '0') + ':' + (timeMatch[2] || '00') }
    : { type: 'manual' };
  const name = String(text).replace(/\s+/g, ' ').trim().slice(0, 48) || 'Otomasi baru';
  const auto = {
    id: commandUid('auto'), name, icon: '⚙', flow: 'Perintah n8n → AI/agent → hasil di AkunHub',
    trigger: 'Dari Menu Perintah n8n', schedule, enabled: true, kind: 'custom',
    command: String(text), lastRun: '', lastStatus: '', lastNote: '', lastScheduledDate: '', custom: true,
  };
  automations = [...automations, auto];
  persist();
  return auto;
}
async function automationExecute(a) {
  const req = automationRequirement(a);
  if (req) {
    return { status: 'PARTIAL', note: 'Belum terhubung — ' + req, text: '' };
  }
  if (a.kind === 'quota-report') {
    const perSvc = SERVICES.map((s) => [s.name, accounts.filter((x) => x.serviceId === s.id).length]).filter(([, n]) => n > 0);
    const text = 'Laporan AkunHub ' + new Date().toLocaleString('id-ID') + '\n'
      + 'Total layanan: ' + SERVICES.length + ' • Total akun: ' + accounts.length + '\n'
      + perSvc.map(([n, c]) => '- ' + n + ': ' + c + ' akun').join('\n') + '\n'
      + 'Pekerjaan render tercatat: ' + renderJobs.length + ' • Sesi Group Room: ' + groupSessions.length
      + ' • Otomasi aktif: ' + automations.filter((x) => x.enabled).length + '/' + automations.length + '\n'
      + 'Jujur: kuota/kredit tiap provider tidak terbaca AkunHub tanpa API key — angka di atas hanya data nyata aplikasi ini.';
    const now = new Date().toISOString();
    catatanList = [{ id: commandUid('catatan'), title: 'Laporan Kuota ' + now.slice(0, 10), body: text, fav: false, createdAt: now, updatedAt: now }, ...catatanList];
    await persist();
    return { status: 'SUCCESS', note: 'Laporan tersimpan ke Catatan.', text };
  }
  if (a.kind === 'email-summary' || a.kind === 'dm-draft') {
    const acc = automationAccountsFor(a)[0];
    const svc = svcById(acc.serviceId);
    const info = { key: 'svc:' + svc.id, type: 'service', svc, name: svc.name, category: commandCategory(svc) };
    commandState(info.key).accountId = acc.id;
    const r = await commandReadAndAnswer(info, acc, a.command, a.kind === 'email-summary' ? 'email' : 'social', accountUrl(acc));
    if (r.text) {
      const now = new Date().toISOString();
      catatanList = [{ id: commandUid('catatan'), title: a.name + ' ' + now.slice(0, 10), body: r.text, fav: false, createdAt: now, updatedAt: now }, ...catatanList];
      await persist();
    }
    return { status: r.status, note: r.note, text: r.text };
  }
  /* social-draft / trend-research / custom: dikerjakan AI yang ada. */
  const prompt = a.kind === 'social-draft'
    ? 'Buatkan draf caption posting hari ini untuk media sosial user. Tulis HANYA caption siap salin (boleh hashtag), bahasa Indonesia. Jangan mengaku sudah memposting.'
    : a.kind === 'trend-research'
      ? 'Riset tren video dan topik yang sedang naik hari ini untuk kreator Indonesia. Ringkas: tren teratas, kenapa naik, dan 5 peluang konten konkret. Jujur bila data terkinimu terbatas.'
      : 'Kamu menjalankan otomasi AkunHub bernama "' + a.name + '". Perintah otomasi: ' + a.command + '\nKerjakan dan tulis hasilnya langsung, bahasa Indonesia. Jangan mengaku sudah mengirim/memposting/membeli apa pun.';
  const ai = await commandAskAi(prompt, null, info.key);
  if (!ai.ok) return { status: 'FAILED', note: ai.error, text: '' };
  const now = new Date().toISOString();
  catatanList = [{ id: commandUid('catatan'), title: a.name + ' ' + now.slice(0, 10), body: ai.text, fav: false, createdAt: now, updatedAt: now }, ...catatanList];
  await persist();
  return {
    status: 'SUCCESS',
    note: 'Dikerjakan ' + ai.participant.name + ', hasil tersimpan ke Catatan.'
      + (a.kind === 'social-draft' ? ' Posting tetap persetujuanmu.' : ''),
    text: ai.text,
  };
}
async function automationRun(id, scheduled) {
  const a = automations.find((x) => x.id === id);
  if (!a || automationRunningId === id) return null;
  automationRunningId = id;
  if (homePage === 'agent' && currentAgent === 'n8n') renderAgentHubPage('n8n');
  let outcome;
  try {
    outcome = await automationExecute(a);
  } catch (e) {
    outcome = { status: 'FAILED', note: e.message, text: '' };
  }
  automationRunningId = '';
  a.lastRun = new Date().toISOString();
  a.lastStatus = outcome.status;
  a.lastNote = String(outcome.note || '').slice(0, 220);
  if (scheduled) a.lastScheduledDate = a.lastRun.slice(0, 10) + 'T' + a.lastRun.slice(11, 16);
  const entry = commandRecord({
    command: a.command, contextKey: 'agent:n8n', agentId: 'n8n',
    status: outcome.status, title: 'Otomasi: ' + a.name, via: 'Otomasi n8n',
    note: outcome.note, text: outcome.text,
  });
  await persist();
  if (typeof notifyEvent === 'function') {
    notifyEvent('otomasi',
      outcome.status === 'SUCCESS' ? 'Otomasi selesai: ' + a.name
        : outcome.status === 'FAILED' ? 'Otomasi gagal: ' + a.name : 'Otomasi sebagian: ' + a.name,
      outcome.note || a.name, 'agent');
  }
  if (homePage === 'agent' && currentAgent === 'n8n') renderAgentHubPage('n8n');
  return entry;
}
function automationTick() {
  const now = new Date();
  const hhmm = String(now.getHours()).padStart(2, '0') + ':' + String(now.getMinutes()).padStart(2, '0');
  const today = now.getFullYear() + '-' + String(now.getMonth() + 1).padStart(2, '0') + '-' + String(now.getDate()).padStart(2, '0');
  for (const a of automations || []) {
    if (!a.enabled || automationRunningId === a.id) continue;
    const s = a.schedule || {};
    if (s.type === 'daily' && s.time === hhmm && String(a.lastScheduledDate || '').slice(0, 10) !== today) {
      automationRun(a.id, true);
    } else if (s.type === 'interval') {
      const mins = Math.max(5, Number(s.minutes) || 60);
      const last = a.lastRun ? new Date(a.lastRun).getTime() : 0;
      if (!last || now.getTime() - last >= mins * 60000) automationRun(a.id, true);
    }
  }
}
function commandInit() {
  if (automationEnsureDefaults()) persist();
  if (commandTimer) clearInterval(commandTimer);
  commandTimer = setInterval(automationTick, 60000); /* v1.1.82 ringan: cek otomasi per menit cukup (jadwal harian/interval menit) */
}

/* ---------------- Kejadian panel + kartu otomasi ---------------- */
async function commandOpenServicePanel(serviceId) {
  const svc = svcById(serviceId);
  if (!svc) return;
  /* v1.1.63: Dashboard tanpa Suruh AI — panel perintah layanan
   * dibuka di halaman Providers (tetap di Tanpa Biaya/Berbayar bila
   * dipencet dari sana), tidak pernah di Dashboard. */
  if (commandOpenServiceId === serviceId
    && ['providers', 'tanpa-biaya', 'berbayar'].includes(homePage)
    && commandState('svc:' + serviceId).open) {
    commandState('svc:' + serviceId).open = false;
    commandOpenServiceId = '';
    showHomePage(homePage);
    return;
  }
  commandOpenServiceId = serviceId;
  commandState('svc:' + serviceId).open = true;
  showHomePage(['tanpa-biaya', 'berbayar'].includes(homePage) ? homePage : 'providers');
  const panel = document.getElementById('cmd-panel-svc-' + serviceId);
  if (panel) {
    panel.scrollIntoView({ block: 'nearest' });
    const input = panel.querySelector('.cmd-input');
    if (input) input.focus();
  }
}
function commandOpenResult(id) {
  const r = commandResultById(id);
  if (!r) { toast('Hasil perintah itu sudah tidak ada.'); return; }
  if (r.contextKey && r.contextKey.startsWith('agent:')) {
    const agentId = r.contextKey.slice(6);
    commandState(r.contextKey).resultId = id;
    commandState(r.contextKey).open = true;
    showAgentHub(window.agentById(agentId) ? agentId : 'n8n');
    return;
  }
  if (r.serviceId && svcById(r.serviceId)) {
    commandState('svc:' + r.serviceId).resultId = id;
    commandState('svc:' + r.serviceId).open = true;
    commandOpenServiceId = '';
    commandOpenServicePanel(r.serviceId);
    return;
  }
  showAgentHub('n8n');
}
document.addEventListener('click', async (e) => {
  const pillBtn = e.target.closest('[data-cmd-toggle]');
  if (pillBtn) { e.stopPropagation(); commandTogglePanel(pillBtn.dataset.cmdToggle); return; }
  const openBtn = e.target.closest('[data-cmd-open]');
  if (openBtn) { e.stopPropagation(); await commandOpenServicePanel(openBtn.dataset.cmdOpen); return; }
  const provBtn = e.target.closest('[data-cmd-provider]');
  if (provBtn) {
    e.stopPropagation();
    const name = provBtn.dataset.cmdProvider;
    let svc = SERVICES.find((s) => s.name.toLowerCase() === name.toLowerCase())
      || SERVICES.find((s) => s.id === window.presetServiceId(name));
    if (!svc) {
      await addPresetService(name);
      svc = SERVICES.find((s) => s.name.toLowerCase() === name.toLowerCase())
        || SERVICES.find((s) => s.id === window.presetServiceId(name));
    }
    if (svc) { commandOpenServiceId = ''; await commandOpenServicePanel(svc.id); }
    return;
  }
  const el = e.target.closest('[data-cmd-act]');
  if (!el) return;
  const act = el.dataset.cmdAct;
  const key = el.dataset.key || '';
  const id = el.dataset.id || '';
  if (act === 'example') {
    commandState(key).text = el.dataset.text || '';
    commandRerenderPanel(key);
    const input = document.querySelector('#cmd-panel-' + key.replace(/[^a-z0-9]/gi, '-') + ' .cmd-input');
    if (input) input.focus();
    return;
  }
  if (act === 'run') { await commandRun(key); return; }
  if (act === 'auto-toggle') {
    const a = automations.find((x) => x.id === id);
    if (a) {
      a.enabled = !a.enabled;
      await persist();
      toast('Otomasi "' + a.name + '" ' + (a.enabled ? 'dinyalakan — ' + automationRequirementNote(a) : 'dimatikan.'));
      if (homePage === 'agent') renderAgentHubPage(currentAgent);
    }
    return;
  }
  if (act === 'auto-open') {
    automationExpandedId = automationExpandedId === id ? '' : id;
    if (homePage === 'agent') renderAgentHubPage(currentAgent);
    return;
  }
  if (act === 'auto-run') { await automationRun(id, false); return; }
  if (act === 'auto-add') {
    commandState('agent:n8n').open = true;
    commandRerenderPanel('agent:n8n');
    const input = document.querySelector('#cmd-panel-agent-n8n .cmd-input');
    if (input) {
      input.value = 'Buat otomasi: ';
      commandState('agent:n8n').text = input.value;
      input.focus();
      input.scrollIntoView({ block: 'center' });
    }
    toast('Ketik otomasinya di Menu Perintah n8n, lalu Jalankan — kartu otomasi baru dibuat.');
    return;
  }
  if (act === 'auto-open-n8n') {
    const a = window.agentById('n8n');
    if (a) await openAgentPrimary(a);
    return;
  }
  if (act === 'auto-schedule-save') {
    const a = automations.find((x) => x.id === id);
    if (!a) return;
    const typeEl = document.querySelector('[data-auto-field="scheduleType"][data-id="' + CSS.escape(id) + '"]');
    const valEl = document.querySelector('[data-auto-field="scheduleValue"][data-id="' + CSS.escape(id) + '"]');
    const type = typeEl ? typeEl.value : 'manual';
    const val = valEl ? valEl.value.trim() : '';
    if (type === 'daily') {
      const m = val.match(/^(\d{1,2})[.:](\d{2})$/);
      if (!m) { toast('Format jam harus HH:MM, mis. 08:00.'); return; }
      a.schedule = { type: 'daily', time: String(Math.min(23, Number(m[1]))).padStart(2, '0') + ':' + m[2] };
    } else if (type === 'interval') {
      const mins = Math.round(Number(val));
      if (!Number.isFinite(mins) || mins < 5) { toast('Interval minimal 5 menit.'); return; }
      a.schedule = { type: 'interval', minutes: mins };
    } else {
      a.schedule = { type: 'manual' };
    }
    a.lastScheduledDate = '';
    await persist();
    toast('Jadwal "' + a.name + '" disimpan: ' + automationScheduleLabel(a) + '.');
    if (homePage === 'agent') renderAgentHubPage(currentAgent);
    return;
  }
  if (act === 'auto-delete') {
    const a = automations.find((x) => x.id === id);
    if (!a || !a.custom) return;
    const ok = await window.istana.confirm('Hapus otomasi "' + a.name + '"?');
    if (!ok || !ok.confirmed) return;
    automations = automations.filter((x) => x.id !== id);
    await persist();
    if (homePage === 'agent') renderAgentHubPage(currentAgent);
    return;
  }
  /* Aksi hasil: saling berhubungan ke Catatan/Tugas/Group/Render. */
  const result = commandResultById(id);
  if (!result) return;
  const body = result.text || result.note || result.command;
  if (act === 'to-catatan') {
    const now = new Date().toISOString();
    catatanList = [{ id: commandUid('catatan'), title: result.title.slice(0, 100), body, fav: false, createdAt: now, updatedAt: now }, ...catatanList];
    await persist();
    toast('Hasil tersimpan ke Catatan.');
  } else if (act === 'to-tugas') {
    const now = new Date().toISOString();
    tugasList = [{ id: commandUid('tugas'), title: result.title.slice(0, 140), priority: 'sedang', due: '', done: false, fav: false, createdAt: now, updatedAt: now }, ...tugasList];
    await persist();
    toast('Hasil jadi Tugas baru.');
  } else if (act === 'to-group') {
    groupMode = 'semua-ai'; groupTarget = 'all';
    showHomePage('group');
    const input = $('#groupInput');
    if (input) input.value = result.command + (result.text ? '\n\nHasil sebelumnya:\n' + result.text.slice(0, 1500) : '');
    toast('Perintah dibawa ke Group Room — tekan Kirim ke peserta.');
  } else if (act === 'to-render') {
    mediaPrefill = { prompt: result.text || result.command };
    showHomePage('render');
    toast('Hasil dibawa ke Render Video sebagai prompt.');
  } else if (act === 'copy') {
    toast(await copyText(body) ? 'Hasil tersalin.' : 'Gagal menyalin hasil.');
  } else if (act === 'open-account') {
    const acc = accounts.find((x) => x.id === result.accountId);
    if (acc) await openAccount(acc);
    else toast('Akun hasil ini sudah tidak ada.');
  }
});
document.addEventListener('input', (e) => {
  const f = e.target.closest ? e.target.closest('[data-cmd-field]') : null;
  if (!f) return;
  commandState(f.dataset.key)[f.dataset.cmdField] = f.value;
});
document.addEventListener('keydown', (e) => {
  if (e.key !== 'Enter') return;
  const f = e.target.closest ? e.target.closest('.cmd-bar .cmd-input') : null;
  if (!f) return;
  e.preventDefault();
  commandState(f.dataset.key).text = f.value;
  commandRun(f.dataset.key);
});
document.addEventListener('change', (e) => {
  const f = e.target.closest ? e.target.closest('[data-cmd-field]') : null;
  if (!f) return;
  commandState(f.dataset.key)[f.dataset.cmdField] = f.value;
  /* Ganti agen tujuan: contoh perintah tetap kategori agent,
   * panel digambar ulang supaya pilihan terlihat tersimpan. */
  if (f.dataset.cmdField === 'agentId') commandRerenderPanel(f.dataset.key);
});
