'use strict';
/* Pengendali Pusat (v1.1.62 visual mockup; fungsi v1.1.61) — mockup disetujui user
 * 2026-12-12 06:50: lingkar pengendali di tengah, kartu
 * Group Room / AI Agent / Render Video / Otomasi n8n / Kuota /
 * Email / Skill terhubung di sekelilingnya, kotak perintah di
 * bawah, status tugas berjalan. Angka mockup TIDAK dipakai:
 * semua status kartu dari store asli (jumlah akun/agent/
 * otomasi aktif/render berjalan), kuota jujur tidak terbaca
 * tanpa API key, Skill jujur belum ada Pusat Skill.
 *
 * Satu perintah -> pengendali membagi kerja NYATA:
 * Group Room (semua AI, dispatch seketika + parsial mengalir
 * jalur v1.1.60 + failover), Render Video (job tercatat di
 * Tracker), medsos/email lewat Menu Perintah akun itu sendiri,
 * otomasi n8n jadi kartu otomasi, Catatan/Tugas tersimpan.
 * Rencana langkah tampil sebelum jalan (saat mengetik) dan
 * progres tiap langkah hidup saat berjalan. Gerbang
 * persetujuan: posting/kirim email/beli TIDAK PERNAH otomatis
 * — langkahnya berhenti sebagai PARTIAL + Buka Akun.
 * controllerRuns dideklarasikan di renderer.js (urutan muat). */

const controllerState = { text: '', mode: 'semua', running: false, runId: '', tab: 'pusat', convo: [], listening: false, emotion: 'idle', armsUp: false, jumping: false, phone: false }; /* v1.1.72 emosi + tangan */ /* v1.1.67: tab Pengendali/Analitik/Riwayat/Pengaturan */
let controllerCtx = null; /* {stopped, groupCtx} run yang berjalan */
/* Suara pengendali (user 16:01-16:02): suara COWOK Bahasa
 * Indonesia yang enak didengar, bisa dimatikan, tersimpan.
 * Default ON tapi hanya bicara saat perintah diterima/selesai/
 * gagal — tidak berisik. */
const controllerVoice = {
  on: (() => { try { return localStorage.getItem('akunhub-ctrl-voice') !== 'off'; } catch (e) { return true; } })(),
  speaking: false, lastText: '', voiceName: '', timer: null, blinkTimer: null, blinkCount: 0,
};
/* v1.1.71: kedip digerakkan JS (user 16:57 "gak kedip dia") —
 * kelopak gelap menutup mata aset robot 300ms tiap ~3 detik,
 * sesekali kedip ganda. CSS opacity saja terlalu singkat/
 * jarang sehingga mudah terlewat di ukuran asli. */
function controllerBlinkOnce(double) {
  const page = document.querySelector('.ctrl-page');
  if (!page) return;
  page.classList.add('ctrl-blinking');
  controllerVoice.blinkCount += 1;
  setTimeout(() => {
    page.classList.remove('ctrl-blinking');
    if (double) setTimeout(() => controllerBlinkOnce(false), 170);
  }, 300);
}
function controllerStartBlink() {
  if (controllerVoice.blinkTimer) return;
  const tick = () => {
    controllerVoice.blinkTimer = setTimeout(() => {
      controllerBlinkOnce(Math.random() < 0.22);
      tick();
    }, 2600 + Math.random() * 1400);
  };
  tick();
}
/* v1.1.72 EMOTION seperti orang (user 17:08): mikir gaya
 * mikir, bingung gaya bingung, senang angkat tangan. Emosi
 * mengikuti keadaan nyata: jalan = mikir, gagal/sebagian =
 * bingung, sukses = senang, dengar mic = mikir. Tangan
 * biasanya tidak tampil (tampilan biasa), sesekali terangkat
 * bergerak seperti gambar user, lalu turun lagi. */
const controllerLife = { emoTimer: null, armTimer: null, lifeTimer: null };
function controllerApplyLife() {
  const page = document.querySelector('.ctrl-page');
  if (!page) return;
  page.classList.remove('ctrl-emo-idle', 'ctrl-emo-thinking', 'ctrl-emo-confused', 'ctrl-emo-happy', 'ctrl-emo-laughing', 'ctrl-emo-surprised', 'ctrl-emo-serious', 'ctrl-emo-angry', 'ctrl-emo-frustrated', 'ctrl-emo-idea');
  page.classList.add('ctrl-emo-' + controllerState.emotion);
  page.classList.toggle('ctrl-arms-up', !!controllerState.armsUp);
  /* v1.1.74 gerakan mengikuti isi ucapan (user 17:49): tangan
   * tidak statis terangkat terus — sapa melambai, mikir tangan
   * ke dagu, bingung angkat bahu, senang/tertawa/kaget angkat
   * tangan, menjelaskan gerak tangan bergantian saat bicara. */
  /* v1.1.77 gerakan natural seperti video humanoid emosi:
   * kerja = tangan di depan badan siku menekuk, ide = telunjuk
   * naik, marah = tangan mengepal naik, kaget = lengan rentang,
   * mikir (tidak sedang jalan) = tangan ke pipi, bicara =
   * menjelaskan, diam = tangan rileks di depan badan. */
  const gesture = controllerState.emotion === 'angry' ? 'fist'
    : controllerState.emotion === 'idea' ? 'idea'
    : controllerState.emotion === 'surprised' ? 'spread'
    : controllerState.emotion === 'frustrated' ? 'work'
    : controllerState.running ? 'work'
    : controllerState.emotion === 'thinking' ? 'chin'
    : controllerState.emotion === 'confused' ? 'shrug'
    : controllerState.emotion === 'happy' || controllerState.emotion === 'laughing' ? 'celebrate'
    : controllerState.armsUp ? 'wave'
    : (typeof controllerVoice !== 'undefined' && controllerVoice.speaking) ? 'explain' : 'rest';
  controllerState.gesture = gesture;
  page.classList.remove('ctrl-gesture-rest', 'ctrl-gesture-wave', 'ctrl-gesture-chin', 'ctrl-gesture-shrug', 'ctrl-gesture-celebrate', 'ctrl-gesture-explain', 'ctrl-gesture-work', 'ctrl-gesture-idea', 'ctrl-gesture-fist', 'ctrl-gesture-spread');
  page.classList.add('ctrl-gesture-' + gesture);
  page.classList.toggle('ctrl-jumping', !!controllerState.jumping);
  const mark = page.querySelector('.ctrl-emo-mark');
  if (mark) mark.textContent = controllerState.emotion === 'thinking' ? '…' : controllerState.emotion === 'confused' ? '?' : controllerState.emotion === 'happy' ? '✦' : controllerState.emotion === 'laughing' ? '😂' : controllerState.emotion === 'surprised' ? '!' : controllerState.emotion === 'serious' ? '◆' : controllerState.emotion === 'angry' ? '💢' : controllerState.emotion === 'frustrated' ? '⏳' : controllerState.emotion === 'idea' ? '💡' : '';
  const label = page.querySelector('.ctrl-emo-label');
  if (label) label.textContent = controllerState.emotion === 'thinking' ? '— Berpikir —'
    : controllerState.emotion === 'confused' ? '— Bingung —'
    : controllerState.emotion === 'happy' ? '— Senang —'
    : controllerState.emotion === 'laughing' ? '— Tertawa —'
    : controllerState.emotion === 'surprised' ? '— Kaget —'
    : controllerState.emotion === 'serious' ? '— Serius —'
    : controllerState.emotion === 'angry' ? '— Marah —'
    : controllerState.emotion === 'frustrated' ? '— Frustrasi —'
    : controllerState.emotion === 'idea' ? '— Ide —'
    : (controllerState.running ? '— Bekerja —' : '— Siap & Aktif —');
}
function controllerSetEmotion(emo, holdMs) {
  controllerState.emotion = emo;
  controllerApplyLife();
  if (controllerLife.emoTimer) clearTimeout(controllerLife.emoTimer);
  if (holdMs) controllerLife.emoTimer = setTimeout(() => {
    controllerState.emotion = controllerState.running ? 'thinking' : 'idle';
    controllerApplyLife();
  }, holdMs);
}
function controllerRaiseArms(holdMs) {
  controllerState.armsUp = true;
  controllerApplyLife();
  if (controllerLife.armTimer) clearTimeout(controllerLife.armTimer);
  controllerLife.armTimer = setTimeout(() => { controllerState.armsUp = false; controllerApplyLife(); }, holdMs || 3400);
}
/* v1.1.73 lincah (user 17:31): sesekali loncat kecil +
 * goyang lincah saat idle/senang; ringan (transform saja). */
function controllerJump(holdMs) {
  controllerState.jumping = true;
  controllerApplyLife();
  if (controllerLife.jumpTimer) clearTimeout(controllerLife.jumpTimer);
  controllerLife.jumpTimer = setTimeout(() => { controllerState.jumping = false; controllerApplyLife(); }, holdMs || 1500);
}
/* v1.1.73 tertawa (user 17:26): jawaban/percakapan lucu ->
 * bahu goyang, mata menyipit senang, mulut tertawa. */
function controllerLooksFunny(text) {
  return /(lucu|haha+|wkwk+|ngakak|ketawa|tertawa|😂|🤣|😆)/i.test(String(text || ''));
}
function controllerMaybeLaugh(text) {
  if (!controllerLooksFunny(text)) return false;
  controllerSetEmotion('laughing', 4200);
  controllerJump(1500);
  return true;
}
function controllerStartLife() {
  controllerStartBlink();
  if (controllerLife.lifeTimer) return;
  const tick = () => {
    controllerLife.lifeTimer = setTimeout(() => {
      /* Sesekali hidup: hanya saat diam + halaman terlihat. */
      if (!controllerState.running && controllerState.emotion === 'idle' && !document.hidden && document.querySelector('.ctrl-page')) {
        controllerSetEmotion('happy', 3400);
        if (Math.random() < 0.5) controllerJump(1500); else controllerRaiseArms(3400);
      }
      tick();
    }, 17000 + Math.random() * 9000);
  };
  tick();
}
/* v1.1.72 SAPAAN (user 17:20): buka Central Controller robot
 * langsung menyapa suara + angkat tangan, sekali per buka
 * halaman. Tombol Suara OFF = tidak menyapa suara. */
let controllerGreetTimer = null;
/* Sapaan A/B/C bergantian persis urutan tiap buka (user
 * 17:28): A lalu B lalu C lalu A lagi, urutan persisten. */
const CONTROLLER_GREETINGS = [
  'Bro, pasukan AI sudah baris. Kita taklukkan apa hari ini?',
  'Selamat datang kembali, Komandan. Semua sistem hijau.',
  'Halo bro, ide liar apa yang mau kita wujudkan sekarang?',
];
/* Sesudah sambutan robot nanya lanjutan (user 17:23), rotasi. */
const CONTROLLER_FOLLOWUPS = [
  'Atau lu butuh ide, gagasan?',
  'Mau bikin konten, render video, atau cek email dulu?',
  'Ada tugas yang mau dibagi ke semua AI?',
  'Mau saya carikan tren hari ini?',
  'Mau saya bacakan email baru yang masuk?',
  'Ada video yang mau di-render hari ini?',
  'Mau semua AI mikir bareng buat satu tugas?',
  'Butuh caption buat posting hari ini?',
  'Lanjut proyek kemarin, bro?',
];
function controllerGreetSoon() {
  if (controllerGreetTimer) clearTimeout(controllerGreetTimer);
  controllerGreetTimer = setTimeout(() => {
    controllerGreetTimer = null;
    if (typeof homePage !== 'undefined' && homePage !== 'pengendali') return;
    if (controllerState.running) return;
    let idx = 0; let fidx = 0;
    try {
      idx = Number(localStorage.getItem('akunhub-ctrl-greet-abc') || 0) % CONTROLLER_GREETINGS.length;
      localStorage.setItem('akunhub-ctrl-greet-abc', String(idx + 1));
      fidx = Number(localStorage.getItem('akunhub-ctrl-follow') || 0) % CONTROLLER_FOLLOWUPS.length;
      localStorage.setItem('akunhub-ctrl-follow', String(fidx + 1));
    } catch (e) { idx = 0; fidx = 0; }
    controllerSetEmotion('happy', 3800);
    controllerRaiseArms(3800);
    controllerJump(1500);
    controllerSpeak(CONTROLLER_GREETINGS[idx] + ' ' + CONTROLLER_FOLLOWUPS[fidx]);
  }, 700);
}
function controllerSetSpeaking(on) {
  controllerVoice.speaking = !!on;
  const page = document.querySelector('.ctrl-page');
  if (page) page.classList.toggle('ctrl-speaking', !!on);
  controllerApplyLife(); /* gerak tangan menjelaskan saat bicara */
}
/* v1.1.74 ekspresi mengikuti isi ucapan seperti manusia
 * (user 17:49): lucu tertawa, wow kaget, penting serius,
 * berhasil senang, ragu bingung, analisis mikir. */
function controllerEmotionForText(text) {
  const t = String(text || '');
  if (controllerLooksFunny(t)) return 'laughing';
  if (/(marah|kesal|jengkel|gagal|error|bermasalah)/i.test(t)) return 'angry';
  if (/(frustrasi|lama sekali|menunggu lama|capek menunggu|kok lama)/i.test(t)) return 'frustrated';
  if (/(wow|wah+|astaga|kaget|luar biasa|hebat sekali|tidak menyangka)/i.test(t)) return 'surprised';
  if (/(ide|gagasan|solusi|caranya begini|begini caranya)/i.test(t)) return 'idea';
  if (/(serius|penting|hati-hati|peringatan)/i.test(t)) return 'serious';
  if (/(berhasil|sukses|selamat|mantap|bagus sekali|siap & aktif|semua sistem hijau)/i.test(t)) return 'happy';
  if (/(bingung|tidak tahu|kurang jelas|maksudnya|ragu)/i.test(t)) return 'confused';
  if (/(pikir|mikir|pertimbangkan|analisis|renungkan)/i.test(t)) return 'thinking';
  return '';
}
function controllerPickVoice() {
  if (!('speechSynthesis' in window)) return null;
  const voices = window.speechSynthesis.getVoices() || [];
  const id = voices.filter((v) => /^id/i.test(v.lang || ''));
  const male = /(ardi|male|laki|pria|david|daniel|george|ryan|brian)/i;
  const pick = id.find((v) => male.test(v.name)) || id[0]
    || voices.find((v) => male.test(v.name)) || voices[0] || null;
  controllerVoice.voiceName = pick ? pick.name : '';
  return pick;
}
function controllerSpeak(text, onDone) {
  /* Balasan suara untuk perintah KETIK maupun bicara (user
   * 16:57): tidak menunggu user ngomong dulu. Kepala balasan
   * "[Nama AI]" dan markdown dibuang supaya enak didengar. */
  const clean = String(text || '').replace(/^\[[^\]]+\]\s*/gm, '')
    .replace(/[#>*_`]/g, '').replace(/\s+/g, ' ').trim().slice(0, 700);
  controllerVoice.lastText = clean;
  const emo = controllerEmotionForText(clean);
  if (emo === 'laughing') controllerMaybeLaugh(clean);
  else if (emo) { controllerSetEmotion(emo, 4200); if (emo === 'happy') controllerRaiseArms(3400); }
  if (!controllerVoice.on || !clean || !('speechSynthesis' in window)) { if (onDone) setTimeout(onDone, 0); return false; }
  try {
    window.speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(clean);
    u.lang = 'id-ID'; u.pitch = 0.9; u.rate = 0.95; u.volume = 1;
    const v = controllerPickVoice(); if (v) u.voice = v;
    /* Mulut bergerak sejak suara antre (bukan menunggu onstart
     * yang di sebagian Windows tidak pernah datang), berhenti
     * di onend/onerror atau batas waktu perkiraan durasi. */
    controllerSetSpeaking(true);
    if (controllerVoice.timer) clearTimeout(controllerVoice.timer);
    let finished = false;
    const done = () => { if (finished) return; finished = true; if (controllerVoice.timer) clearTimeout(controllerVoice.timer); controllerSetSpeaking(false); if (onDone) onDone(); };
    controllerVoice.timer = setTimeout(done, Math.min(60000, 2500 + clean.length * 95));
    u.onstart = () => controllerSetSpeaking(true);
    u.onboundary = () => controllerSetSpeaking(true);
    u.onend = done; u.onerror = done;
    window.speechSynthesis.speak(u);
    return true;
  } catch (e) { controllerSetSpeaking(false); if (onDone) setTimeout(onDone, 0); return false; }
}
function controllerSetVoice(on) {
  controllerVoice.on = !!on;
  try { localStorage.setItem('akunhub-ctrl-voice', on ? 'on' : 'off'); } catch (e) {}
  if (!on) { if ('speechSynthesis' in window) window.speechSynthesis.cancel(); controllerSetSpeaking(false); }
}

const CONTROLLER_EXAMPLE_ICONS = ['✦', '▶', '✉', '⬡'];
const CONTROLLER_EXAMPLES = [
  'Buat ringkasan grup marketing',
  'Jalankan render video onboarding',
  'Kirim email laporan mingguan',
  'Aktifkan otomasi n8n backup data',
];
const CONTROLLER_STEP_LABEL = {
  queued: 'Siap jalan', running: 'Berjalan…', done: 'Selesai',
  partial: 'Sebagian', failed: 'Gagal', stopped: 'Dihentikan',
};

/* ---------------- Rencana langkah (deterministik, jujur) ----------------
 * Pengendali lokal membagi perintah berdasarkan isi perintahnya;
 * bukan AI palsu yang mengaku berpikir. Langkah yang tidak
 * disebut perintah tidak dibuat-buat. */
function controllerPlan(text) {
  const t = ' ' + String(text || '').toLowerCase() + ' ';
  const steps = [];
  const video = /(video|render|animasi|diorama|klip|reels)/.test(t);
  const social = /(caption|hashtag|posting|postingan|\bpost\b|instagram|threads|facebook|tiktok|medsos|media sosial|komentar|dm\b)/.test(t);
  const email = /(email|gmail|outlook|proton|inbox)/.test(t);
  const automation = /(otomasi|n8n|setiap hari|tiap hari|tiap email|setiap email|harian)/.test(t);
  const task = /(tugas|ingatkan|pengingat|jadwalkan|jadwal posting|tindak lanjut|to-?do)/.test(t);
  const note = /(catatan|simpan ke catatan|simpan hasil|laporan)/.test(t);
  const think = video || social || /(riset|rencana|ide|skrip|script|analisis|buatkan|buat|tulis|ringkas|susun|bandingkan)/.test(t);
  /* Otomasi langsung jadi kartu (tanpa ronde Group Room);
   * email dibaca dulu, baru AI meringkas (urutan di bawah). */
  if (!automation && (think || (!video && !social && !email && !automation))) {
    steps.push({ kind: 'group', title: 'Group Room — semua AI mengerjakan',
      desc: 'Perintah dibagikan ke akun AI yang ada; yang gagal dialihkan ke AI lain (failover).' });
  }
  if (video) steps.push({ kind: 'render', title: 'Render Video',
    desc: 'Prompt dikirim ke akun layanan video yang ada; pekerjaan tercatat di Render Tracker.' });
  if (social) steps.push({ kind: 'social', title: 'Media sosial — draf via Menu Perintah',
    desc: 'Caption/draf dibuat lewat akun medsosmu; postingnya tetap persetujuanmu.' });
  if (email && !automation) steps.push({ kind: 'email', title: 'Email — baca + ringkas',
    desc: 'Halaman akun email dibaca di partisi akun itu, lalu diringkas AI.' });
  if (automation) steps.push({ kind: 'automation', title: 'Otomasi n8n',
    desc: 'Perintah jadi kartu otomasi di hub n8n dengan jadwal lokalnya.' });
  if (task) steps.push({ kind: 'task', title: 'Tugas / pengingat',
    desc: 'Pengingat tersimpan di Tugas supaya tindak lanjutnya tidak hilang.' });
  if (note) steps.push({ kind: 'note', title: 'Simpan ke Catatan',
    desc: 'Hasil akhir langkah sebelumnya tersimpan ke Catatan.' });
  const approval = (typeof commandNeedsApproval === 'function' ? commandNeedsApproval(text) : '')
    || (/(posting|publish)/.test(t) ? 'posting ke media sosial' : '');
  if (approval) steps.push({ kind: 'approval', title: 'Persetujuanmu — ' + approval,
    desc: 'Tidak pernah otomatis: pengendali berhenti di draf/rencana, eksekusi akhir olehmu lewat Buka Akun.' });
  const rank = { automation: 0, email: 1, group: 2, render: 3, social: 4, task: 5, note: 6, approval: 7 };
  return steps.sort((a, b) => rank[a.kind] - rank[b.kind]);
}
function controllerRunById(id) {
  return (controllerRuns || []).find((r) => r.id === id) || null;
}
function controllerCurrentRun() {
  return controllerRunById(controllerState.runId) || (controllerRuns || [])[0] || null;
}
async function controllerPersistRun(run) {
  controllerRuns = [run, ...(controllerRuns || []).filter((r) => r.id !== run.id)].slice(0, 30);
  await persist();
}

/* ---------------- Status nyata kartu sekeliling ---------------- */
function controllerCardStats() {
  const { ai, agents } = groupParticipants();
  if (typeof automationEnsureDefaults === 'function') automationEnsureDefaults();
  const autoActive = (automations || []).filter((a) => a.enabled).length;
  const renderRunning = (renderJobs || []).filter((j) => ['mengirim', 'terkirim', 'menunggu'].includes(j.status)).length;
  const emailAccounts = accounts.filter((a) => ['gmail', 'outlook', 'proton'].includes(a.serviceId)).length;
  const connected = (compatConfigs || []).filter((c) => c.status === 'connected').length;
  return {
    group: ai.length + ' akun AI siap • ' + (groupSessions || []).length + ' sesi aktif',
    agents: agents.length + ' agen online',
    render: renderRunning ? 'Antrian: ' + renderRunning + ' proyek' : 'Antrian: 0 proyek',
    automation: autoActive + ' alur berjalan',
    quota: connected
      ? connected + ' endpoint API terhubung'
      : 'Tidak terbaca tanpa API key',
    email: emailAccounts ? emailAccounts + ' akun • ' + (typeof emailUnreadCount === 'function' ? emailUnreadCount() : 0) + ' belum dibaca' : 'Belum ada akun email',
    skill: (promptLibrary || []).length + ' prompt • Skill belum terpasang',
  };
}
function controllerNodeHTML(kind, icon, title, sub, page) {
  return '<button type="button" class="ctrl-node ctrl-node-' + kind + '" data-ctrl-act="goto" data-page="' + esc(page) + '"'
    + ' title="Buka ' + esc(title) + '"><span class="ctrl-node-ico" aria-hidden="true">' + icon + '</span>'
    + '<span class="ctrl-node-text"><b>' + esc(title) + '</b><span>' + esc(sub) + '</span></span></button>';
}
const CONTROLLER_ICONS = {
  group: '<svg viewBox="0 0 24 24"><circle cx="9" cy="8" r="3.2"/><path d="M3.5 19c.6-3 2.8-4.5 5.5-4.5S13.9 16 14.5 19"/><circle cx="17" cy="9" r="2.6"/><path d="M15.5 14.6c2.4.1 4.4 1.5 5 4.4"/></svg>',
  agents: '<svg class="ctrl-agent-bot" viewBox="0 0 24 24"><path d="M12 6.2V3.6"/><circle class="bot-antenna" cx="12" cy="2.6" r="1.25"/><rect x="4.6" y="6.2" width="14.8" height="10.6" rx="4.6"/><path d="M4.6 10.2H2.8M21.2 10.2h-1.8"/><circle class="bot-eye" cx="9.2" cy="11.4" r="1.25"/><circle class="bot-eye" cx="14.8" cy="11.4" r="1.25"/><path d="M9.8 14.6c.7.6 3.7.6 4.4 0"/><path d="M8.2 16.8v2.4M15.8 16.8v2.4M6.4 21.4h11.2M9.4 19.2h5.2"/></svg>',
  render: '<svg viewBox="0 0 24 24"><rect x="2.5" y="6" width="13" height="12" rx="2.5"/><path d="M15.5 10.5 21 7v10l-5.5-3.5z"/><path d="M9 9.8v4.4L12.8 12z"/></svg>',
  automation: '<svg class="ctrl-auto-ico" viewBox="0 0 24 24"><circle cx="6" cy="6" r="2.6"/><circle cx="18" cy="12" r="2.6"/><circle cx="6" cy="18" r="2.6"/><path d="M8.3 7.3 15.7 11M8.3 16.7 15.7 13"/></svg>',
  quota: '<svg viewBox="0 0 24 24"><path d="M4 14a8 8 0 1 1 16 0"/><path class="quota-needle" d="M12 14l4-5"/><circle cx="12" cy="14" r="1.2"/><path d="M3 20h18"/></svg>',
  email: '<svg viewBox="0 0 24 24"><rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3.5 7 8.5 6 8.5-6"/></svg>',
  skill: '<svg viewBox="0 0 24 24"><path d="M9 4a3 3 0 0 0-3 3 3.5 3.5 0 0 0-2 3.2A3.5 3.5 0 0 0 6 17a3 3 0 0 0 3 3z"/><path d="M15 4a3 3 0 0 1 3 3 3.5 3.5 0 0 1 2 3.2A3.5 3.5 0 0 1 18 17a3 3 0 0 1-3 3z"/><path d="M12 4v16"/></svg>',
};

/* ---------------- Halaman Pengendali ---------------- */
function controllerStepsHTML(run) {
  if (!run || !run.steps || !run.steps.length) {
    return '<p class="ctrl-empty">Belum ada tugas pengendali. Tulis perintah di kotak di atas — rencana langkahnya muncul sebelum dijalankan.</p>';
  }
  return run.steps.map((s, i) =>
    '<div class="ctrl-step st-' + esc(s.status) + '" data-ctrl-step="' + i + '">'
    + '<div class="ctrl-step-head"><b>' + esc(s.title) + '</b>'
    + '<span class="ctrl-step-status">• ' + esc(CONTROLLER_STEP_LABEL[s.status] || s.status) + (s.status === 'done' ? ' • 100%' : s.status === 'queued' ? ' • 0%' : '') + '</span></div>'
    + '<div class="ctrl-bar"><span></span></div>'
    + (s.desc ? '<p class="ctrl-step-desc">' + esc(s.desc) + '</p>' : '')
    + (s.note ? '<p class="ctrl-step-note">' + esc(s.note) + '</p>' : '')
    + '<div class="ctrl-step-partial">' + esc(s.partial || '') + '</div>'
    + (s.text ? '<div class="ctrl-step-text">' + esc(s.text) + '</div>' : '')
    + '</div>').join('');
}
function controllerPlanPreviewHTML(text) {
  const plan = controllerPlan(text);
  if (!String(text || '').trim()) {
    return '<p class="ctrl-plan-hint">Rencana langkah muncul di sini saat kamu mengetik — pengendali membagi kerja ke Group Room, Render, medsos/email, otomasi, Catatan/Tugas sesuai isi perintah.</p>';
  }
  return '<div class="ctrl-plan"><b>Rencana pengendali (' + plan.length + ' langkah):</b>'
    + plan.map((s, i) => '<span class="ctrl-plan-chip">' + (i + 1) + '. ' + esc(s.title) + '</span>').join('')
    + '</div>';
}
function controllerRobotSVG() {
  /* v1.1.68: wajah robot PERSIS mockup user 16:12 — aset lokal
   * potongan robot dari mockup itu sendiri (helm putih-ungu,
   * headphone, mata cyan bercahaya, senyum cyan, sirkuit helm).
   * Mata tetap berkedip lewat overlay kelopak gelap di posisi
   * mata; mulut bergerak lewat glow senyum saat bicara. */
  const arm = (side) => {
    /* v1.1.77 lengan natural dua segmen seperti video humanoid
     * emosi (user 20:30): badan menyatu, pivot bahu di sisi
     * torso (202,332), siku menekuk (202,218), pergelangan
     * (202,126). Segmen atas + segmen bawah berputar sendiri
     * dengan easing bertahap di CSS, jadi pose kerja di depan
     * badan, telunjuk naik, kepal marah, rentang kaget semua
     * dari sendi yang sama — bukan satu kapsul kaku berputar.
     * Wajah robot pengendali user tidak diganti. */
    const g = 'armG-' + side;
    const finger = (d, dots) => '<path d="' + d + '" fill="none" stroke="#131a4a" stroke-width="19" stroke-linecap="round"/>'
      + '<path d="' + d + '" fill="none" stroke="url(#' + g + ')" stroke-width="14.5" stroke-linecap="round"/>'
      + '<path d="' + d + '" fill="none" stroke="#e0f2fe" stroke-width="4" stroke-linecap="round" opacity=".65"/>'
      + dots.map((c) => '<circle cx="' + c[0] + '" cy="' + c[1] + '" r="4.2" fill="#0b1030" stroke="#22d3ee" stroke-width="2"/>'
        + '<circle cx="' + c[0] + '" cy="' + c[1] + '" r="1.6" fill="#a5f3fc"/>').join('');
    const joint = (cx, cy, r) => '<circle cx="' + cx + '" cy="' + cy + '" r="' + r + '" fill="url(#' + g + 'j)" stroke="#67e8f9" stroke-width="2.6"/>'
      + '<circle cx="' + cx + '" cy="' + cy + '" r="' + (r * 0.72).toFixed(1) + '" fill="none" stroke="#1e1b4b" stroke-width="3" opacity=".7"/>'
      + '<circle cx="' + cx + '" cy="' + cy + '" r="' + (r * 0.54).toFixed(1) + '" fill="#141038" stroke="#22d3ee" stroke-width="2.4"/>'
      + '<circle cx="' + cx + '" cy="' + cy + '" r="' + (r * 0.28).toFixed(1) + '" fill="none" stroke="#67e8f9" stroke-width="2.2"/>'
      + '<circle cx="' + cx + '" cy="' + cy + '" r="' + (r * 0.14).toFixed(1) + '" fill="#cffafe"/>'
      + [0, 60, 120, 180, 240, 300].map((a) => { const rad = a * Math.PI / 180;
          return '<circle cx="' + (cx + r * 0.86 * Math.cos(rad)).toFixed(1) + '" cy="' + (cy + r * 0.86 * Math.sin(rad)).toFixed(1) + '" r="2.1" fill="#a5f3fc" opacity=".9"/>'; }).join('');
    const rivets = (pts) => pts.map((c) => '<circle cx="' + c[0] + '" cy="' + c[1] + '" r="2.3" fill="#0b1030" stroke="#a5f3fc" stroke-width="1.2"/>').join('');
    /* Telapak + tiga bentuk tangan: terbuka, telunjuk, kepal. */
    const palm = '<path d="M172 124 Q164 84 176 64 Q184 50 202 50 Q220 50 228 64 Q240 84 232 124 Q218 138 202 138 Q186 138 172 124 Z" fill="url(#' + g + ')" stroke="#a5f3fc" stroke-width="2.6" stroke-linejoin="round"/>'
      + '<path d="M184 112 Q182 84 192 66 L212 66 Q222 84 220 112 Q202 122 184 112 Z" fill="none" stroke="#22d3ee" stroke-width="2.6" opacity=".85"/>'
      + '<circle cx="202" cy="92" r="10" fill="#0b1030" stroke="#22d3ee" stroke-width="2.4"/>'
      + '<circle cx="202" cy="92" r="4.6" fill="#67e8f9"><animate attributeName="opacity" values="1;.45;1" dur="2.2s" repeatCount="indefinite"/></circle>';
    const handOpen = '<g class="ctrl-hand ctrl-hand-open">' + palm
      + finger('M180 62 Q166 44 156 26', [[172, 50], [163, 37]])
      + finger('M194 56 Q188 34 184 14', [[191, 42], [187, 27]])
      + finger('M207 55 Q207 32 208 10', [[207, 40], [208, 24]])
      + finger('M220 60 Q228 40 234 24', [[224, 47], [230, 35]])
      + finger('M232 98 Q250 88 258 68', [[244, 86]])
      + '</g>';
    const handIndex = '<g class="ctrl-hand ctrl-hand-index">' + palm
      + finger('M207 55 Q207 30 208 6', [[207, 38], [208, 21]])
      + '<circle cx="182" cy="58" r="10" fill="url(#' + g + ')" stroke="#a5f3fc" stroke-width="2.4"/>'
      + '<circle cx="196" cy="52" r="10" fill="url(#' + g + ')" stroke="#a5f3fc" stroke-width="2.4"/>'
      + '<circle cx="222" cy="58" r="10" fill="url(#' + g + ')" stroke="#a5f3fc" stroke-width="2.4"/>'
      + finger('M230 104 Q246 96 252 78', [[242, 94]])
      + '</g>';
    const handFist = '<g class="ctrl-hand ctrl-hand-fist">'
      + '<path d="M168 118 Q160 74 178 58 Q202 46 226 58 Q244 74 236 118 Q220 136 202 136 Q184 136 168 118 Z" fill="url(#' + g + ')" stroke="#a5f3fc" stroke-width="2.8" stroke-linejoin="round"/>'
      + '<path d="M176 84 Q202 72 228 84 M178 104 Q202 94 226 104" fill="none" stroke="#22d3ee" stroke-width="2.8" opacity=".85"/>'
      + '<circle cx="184" cy="66" r="9" fill="url(#' + g + 'j)" stroke="#67e8f9" stroke-width="2.2"/>'
      + '<circle cx="202" cy="60" r="9" fill="url(#' + g + 'j)" stroke="#67e8f9" stroke-width="2.2"/>'
      + '<circle cx="220" cy="66" r="9" fill="url(#' + g + 'j)" stroke="#67e8f9" stroke-width="2.2"/>'
      + finger('M232 108 Q248 100 254 84', [[244, 98]])
      + '</g>';
    return '<svg class="ctrl-arm ctrl-arm-' + side + '" viewBox="0 0 260 380" aria-hidden="true">'
      + '<defs>'
      + '<linearGradient id="' + g + '" x1="0" y1="0" x2="1" y2="0">'
      + '<stop offset="0" stop-color="#120e42"/><stop offset=".24" stop-color="#3730a3"/>'
      + '<stop offset=".44" stop-color="#a5b4fc"/><stop offset=".58" stop-color="#6366f1"/>'
      + '<stop offset=".8" stop-color="#241d6e"/><stop offset="1" stop-color="#0d0a30"/></linearGradient>'
      + '<radialGradient id="' + g + 'j" cx=".35" cy=".3" r=".9">'
      + '<stop offset="0" stop-color="#e0f2fe"/><stop offset=".35" stop-color="#818cf8"/>'
      + '<stop offset=".72" stop-color="#312e81"/><stop offset="1" stop-color="#0b1030"/></radialGradient>'
      + '<linearGradient id="' + g + 'p" x1="0" y1="0" x2="1" y2="1">'
      + '<stop offset="0" stop-color="#c7d2fe"/><stop offset=".3" stop-color="#6366f1"/>'
      + '<stop offset=".62" stop-color="#2e2a7a"/><stop offset="1" stop-color="#100c38"/></linearGradient></defs>'
      + '<g class="ctrl-upper">'
      /* lengan atas bahu (202,332) -> siku (202,218), berotot */
      + '<path d="M164 352 Q158 284 172 224 L232 224 Q246 284 240 352 Q202 368 164 352 Z" fill="url(#' + g + ')"/>'
      + '<path d="M188 336 Q182 284 190 238" fill="none" stroke="#f0f9ff" stroke-width="9" stroke-linecap="round" opacity=".5"/>'
      + '<path d="M222 340 Q230 288 224 242" fill="none" stroke="#0b1030" stroke-width="9" stroke-linecap="round" opacity=".45"/>'
      + '<path d="M172 268 Q202 280 232 268 M170 306 Q202 318 234 306" fill="none" stroke="#22d3ee" stroke-width="2.6" opacity=".8"/>'
      + '<path d="M182 322 l26 4 M180 288 l24 4" stroke="#a5f3fc" stroke-width="3.6" stroke-linecap="round" opacity=".85"/>'
      + rivets([[182, 248], [222, 248], [180, 330], [224, 330]])
      /* bola bahu menyatu torso di titik pivot (202,332):
       * lingkaran tidak berubah bentuk saat lengan berputar,
       * jadi bahu selalu menempel badan di semua pose */
      + '<circle class="ctrl-deltoid" cx="202" cy="332" r="36" fill="url(#' + g + 'p)"/>'
      + '<circle cx="202" cy="332" r="36" fill="none" stroke="#67e8f9" stroke-width="2.6" opacity=".75"/>'
      + '<path d="M172 316 Q202 302 232 316" fill="none" stroke="#a5f3fc" stroke-width="3" stroke-linecap="round" opacity=".8"/>'
      + '<g class="ctrl-fore">'
      /* lengan bawah siku (202,218) -> pergelangan (202,126) */
      + '<path d="M174 230 Q178 178 182 130 L222 130 Q226 178 230 230 Q202 244 174 230 Z" fill="url(#' + g + ')" stroke="#67e8f9" stroke-width="2.4" stroke-linejoin="round"/>'
      + '<path d="M192 220 Q194 180 196 142" fill="none" stroke="#f0f9ff" stroke-width="8" stroke-linecap="round" opacity=".5"/>'
      + '<path d="M216 222 Q218 182 216 144" fill="none" stroke="#0b1030" stroke-width="8" stroke-linecap="round" opacity=".45"/>'
      + '<path d="M180 196 Q202 206 224 196 M182 164 Q202 173 222 164" fill="none" stroke="#22d3ee" stroke-width="2.6" opacity=".8"/>'
      + '<path d="M188 214 l26 3 M190 182 l24 3" stroke="#a5f3fc" stroke-width="3.6" stroke-linecap="round" opacity=".85"/>'
      + rivets([[188, 152], [216, 152], [186, 222], [218, 222]])
      + handOpen + handIndex + handFist
      + joint(202, 126, 18)
      + '</g>'
      + joint(202, 218, 25)
      + '</g>'
      + '</svg>';
  };
  return '<span class="ctrl-robot-imgwrap">' + arm('l') + arm('r')
    + '<img class="ctrl-robot-img" src="assets/controller-robot.png" alt="" />'
    + '<span class="ctrl-brows" aria-hidden="true"><i class="ctrl-brow brow-l"></i><i class="ctrl-brow brow-r"></i></span>'
    + '<span class="ctrl-eye-glow" aria-hidden="true"><i class="glow-l"></i><i class="glow-r"></i></span>'
    + '<span class="ctrl-eyes" aria-hidden="true"><i class="ctrl-lid lid-l"></i><i class="ctrl-lid lid-r"></i></span>'
    + '<span class="ctrl-steam steam-l" aria-hidden="true"><i></i><i></i><i></i></span>'
    + '<span class="ctrl-steam steam-r" aria-hidden="true"><i></i><i></i><i></i></span>'
    + '<i class="ctrl-mouth" aria-hidden="true"></i>'
    + '<span class="ctrl-cheeks" aria-hidden="true"><i></i><i></i></span>'
    + '<span class="ctrl-emo-mark" aria-hidden="true"></span></span>';
}
function controllerRingSVG() {
  /* Lingkar sirkuit berlapis seperti mockup: cincin ganda,
   * segmen busur cyan/ungu, tick, jejak sirkuit + simpul. */
  let ticks = '';
  for (let i = 0; i < 72; i += 1) {
    const a = (i * 5 * Math.PI) / 180;
    const r1 = i % 6 === 0 ? 238 : 246;
    ticks += '<line x1="' + (280 + r1 * Math.cos(a)).toFixed(1) + '" y1="' + (280 + r1 * Math.sin(a)).toFixed(1)
      + '" x2="' + (280 + 254 * Math.cos(a)).toFixed(1) + '" y2="' + (280 + 254 * Math.sin(a)).toFixed(1)
      + '" stroke="' + (i % 6 === 0 ? '#67e8f9' : '#6366f1') + '" stroke-width="' + (i % 6 === 0 ? 2.4 : 1.4) + '" opacity=".8"/>';
  }
  const arc = (r, dash, color, w, op, rot) => '<circle cx="280" cy="280" r="' + r + '" fill="none" stroke="' + color
    + '" stroke-width="' + w + '" stroke-dasharray="' + dash + '" opacity="' + op
    + '" transform="rotate(' + rot + ' 280 280)" stroke-linecap="round"/>';
  return '<svg class="ctrl-ring-svg" viewBox="0 0 560 560" aria-hidden="true">'
    + '<g class="ring-spin-a">' + arc(272, '420 90 180 60 520 140', '#22d3ee', 5, .95, -30)
    + arc(272, '200 700 260 548', '#a855f7', 5, .8, 120)
    + arc(262, '90 26 340 40 120 30 700 60', '#818cf8', 2, .75, 10) + '</g>'
    + '<g class="ring-spin-b">' + ticks + '</g>'
    + '<g class="ring-spin-c">' + arc(232, '560 120 240 90 300 148', '#2dd4bf', 7, .9, 200)
    + arc(232, '180 900 220 158', '#c084fc', 7, .75, 40)
    + arc(220, '60 18 420 30 90 22 640 40', '#67e8f9', 1.8, .7, 0)
    + arc(208, '300 80 140 60 500 80 200 110', '#6366f1', 3, .65, 75) + '</g>'
    + '<g class="ring-electric" fill="none" stroke="#22d3ee" stroke-width="2" opacity=".75">'
    + '<path d="M92 210h44l18 18h40"/><path d="M468 210h-44l-18 18h-40"/>'
    + '<path d="M84 356h52l20-20h34"/><path d="M476 356h-52l-20-20h-34"/>'
    + '<path d="M180 96l24 24v34"/><path d="M380 96l-24 24v34"/>'
    + '<path d="M196 468l20-20h38"/><path d="M364 468l-20-20h-38"/></g>'
    + '<g class="ring-nodes" fill="#a5f3fc"><circle cx="92" cy="210" r="4"/><circle cx="468" cy="210" r="4"/>'
    + '<circle cx="84" cy="356" r="4"/><circle cx="476" cy="356" r="4"/>'
    + '<circle cx="180" cy="96" r="3.5"/><circle cx="380" cy="96" r="3.5"/></g>'
    + '<g fill="#e9d5ff"><circle cx="280" cy="8" r="4"/><circle cx="280" cy="552" r="4"/>'
    + '<circle cx="8" cy="280" r="4"/><circle cx="552" cy="280" r="4"/></g>'
    + '</svg>';
}
function controllerHeaderHTML() {
  const unread = (notifications || []).filter((n) => !n.read).length;
  const tabs = [['pusat', 'Pengendali Pusat'], ['analitik', 'Analitik'], ['riwayat', 'Riwayat'], ['pengaturan', 'Pengaturan']];
  return '<header class="ctrl-topbar">'
    + '<button type="button" class="ctrl-brand" data-ctrl-act="goto" data-page="dashboard" title="Ke Dashboard">'
    + '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2.5 20 7v10l-8 4.5L4 17V7z"/><path d="M12 7.5 16 9.8v4.4L12 16.5 8 14.2V9.8z"/></svg><b>AkunHub</b></button>'
    + '<nav class="ctrl-tabs" aria-label="Tab Pengendali">' + tabs.map(([id, label]) =>
      '<button type="button" class="ctrl-tab' + (controllerState.tab === id ? ' active' : '') + '" data-ctrl-act="tab" data-tab="' + id + '">' + label + '</button>').join('') + '</nav>'
    + '<div class="ctrl-top-right"><span class="ctrl-admin">Admin • AkunPro</span><button type="button" class="ctrl-voice-btn' + (controllerVoice.on ? ' on' : '') + '" data-ctrl-act="voice" title="Suara pengendali ' + (controllerVoice.on ? 'nyala' : 'mati') + '">' + (controllerVoice.on ? '🔊' : '🔇') + '</button>'
    + '<button type="button" class="ctrl-bell" data-ctrl-act="goto" data-page="notifications" title="Notifikasi" aria-label="Notifikasi">'
    + '<svg viewBox="0 0 24 24"><path d="M6 16v-5a6 6 0 0 1 12 0v5l1.5 3h-15z"/><path d="M10 21a2.2 2.2 0 0 0 4 0"/></svg>'
    + (unread ? '<span class="ctrl-bell-badge">' + unread + '</span>' : '') + '</button>'
    + '<button type="button" class="ctrl-avatar" data-ctrl-act="tab" data-tab="pengaturan" title="Pengaturan">A</button></div></header>';
}
function controllerAnalitikHTML() {
  const { ai, agents } = groupParticipants();
  if (typeof automationEnsureDefaults === 'function') automationEnsureDefaults();
  const runs = controllerRuns || [];
  const byStatus = (st) => runs.filter((r) => r.status === st).length;
  const renderRun = (renderJobs || []).filter((j) => ['mengirim', 'terkirim', 'menunggu'].includes(j.status)).length;
  const autoActive = (automations || []).filter((a) => a.enabled).length;
  const emailUnread = typeof emailUnreadCount === 'function' ? emailUnreadCount() : 0;
  const rows = [
    ['Akun AI siap Group Room', ai.length, Math.max(ai.length, 1)],
    ['AI agent', agents.length, Math.max(agents.length, 1)],
    ['Sesi Group Room tersimpan', (groupSessions || []).length, Math.max((groupSessions || []).length, 20)],
    ['Otomasi aktif', autoActive, Math.max((automations || []).length, 1)],
    ['Render berjalan', renderRun, Math.max((renderJobs || []).length, 1)],
    ['Email belum dibaca', emailUnread, Math.max(emailUnread, 10)],
    ['Prompt tersimpan', (promptLibrary || []).length, Math.max((promptLibrary || []).length, 10)],
    ['Tugas belum selesai', (tugasList || []).filter((x) => !x.done).length, Math.max((tugasList || []).length, 1)],
  ];
  return '<section class="ctrl-panel"><h3>Analitik — angka nyata dari AkunHub kamu</h3>'
    + '<p class="ctrl-panel-sub">Dihitung langsung dari data tersimpan. Kuota provider tidak ditampilkan sebagai angka karena tidak terbaca tanpa API key — setting-nya di Providers/Endpoint.</p>'
    + '<div class="ctrl-stat-grid">'
    + [['Total akun', accounts.length], ['Tugas pengendali', runs.length], ['Selesai (SUCCESS)', byStatus('SUCCESS')],
       ['Sebagian (PARTIAL)', byStatus('PARTIAL')], ['Gagal (FAILED)', byStatus('FAILED')], ['Catatan', (catatanList || []).length]]
      .map(([k, v]) => '<div class="ctrl-stat"><b>' + v + '</b><span>' + k + '</span></div>').join('')
    + '</div>'
    + rows.map(([k, v, max]) => '<div class="ctrl-ana-row"><span>' + k + '</span><div class="ctrl-bar"><span style="width:'
      + Math.round(Math.min(100, (v / max) * 100)) + '%"></span></div><b>' + v + '</b></div>').join('')
    + '<div class="media-row-actions"><button type="button" class="prov-btn" data-ctrl-act="goto" data-page="usage">Buka Usage</button>'
    + '<button type="button" class="prov-btn" data-ctrl-act="goto" data-page="quota">Buka Quota Tracker</button>'
    + '<button type="button" class="prov-btn" data-ctrl-act="goto" data-page="providers">Setting API key di Providers</button></div></section>';
}
function controllerRiwayatHTML() {
  const runs = controllerRuns || [];
  const sessions = [...(groupSessions || [])].reverse().slice(0, 10);
  return '<section class="ctrl-panel"><h3>Riwayat pengendali</h3>'
    + '<p class="ctrl-panel-sub">Klik satu riwayat untuk membuka langkah + hasil akhirnya di tab Pengendali Pusat.</p>'
    + (runs.length ? runs.map((r) =>
      '<button type="button" class="ctrl-history-row" data-ctrl-act="open-run" data-id="' + esc(r.id) + '">'
      + '<b>' + esc(r.command) + '</b><span>' + esc(r.status) + ' • ' + esc(fmtLast(r.time)) + ' • ' + (r.steps || []).length + ' langkah</span></button>').join('')
      : '<p class="ctrl-empty">Belum ada riwayat pengendali. Jalankan satu perintah di tab Pengendali Pusat.</p>')
    + '<h3 style="margin-top:18px">Sesi Group Room terakhir</h3>'
    + (sessions.length ? sessions.map((g) =>
      '<div class="ctrl-history-row static"><b>' + esc(g.text || '') + '</b><span>' + esc(g.status || '') + ' • ' + esc(fmtLast(g.time)) + '</span></div>').join('')
      : '<p class="ctrl-empty">Belum ada sesi Group Room tersimpan.</p>')
    + '<div class="media-row-actions"><button type="button" class="prov-btn" data-ctrl-act="goto" data-page="riwayat">Buka Riwayat Percakapan</button>'
    + '<button type="button" class="prov-btn" data-ctrl-act="goto" data-page="log">Buka Console Log</button></div></section>';
}
function controllerPengaturanHTML() {
  const row = (title, desc, controls) => '<div class="ctrl-set-row"><div><b>' + title + '</b><span>' + desc + '</span></div><div class="ctrl-set-ctl">' + controls + '</div></div>';
  return '<section class="ctrl-panel"><h3>Pengaturan</h3>'
    + '<p class="ctrl-panel-sub">Pengaturan yang sama dengan halaman Settings — diubah di sini langsung berlaku dan tersimpan.</p>'
    + row('Tema', 'Gelap adalah bawaan; halaman Pengendali tetap navy di kedua tema.',
      '<button type="button" class="prov-btn" data-ctrl-act="set-theme">' + (theme === 'dark' ? '☀ Terang' : '☾ Gelap') + '</button>')
    + row('Baris kartu', 'Kartu per kolom ke bawah di Dashboard.',
      '<button type="button" class="prov-btn" data-ctrl-act="set-rows" data-d="-1">−</button><b>' + rowsPerColumn + '</b><button type="button" class="prov-btn" data-ctrl-act="set-rows" data-d="1">+</button>')
    + row('Zoom menu', 'Zoom semua halaman menu, 50–150%.',
      '<button type="button" class="prov-btn" data-ctrl-act="set-zoom" data-d="-10">−</button><b>' + zoomLevel + '%</b><button type="button" class="prov-btn" data-ctrl-act="set-zoom" data-d="10">+</button>')
    + row('Tab Tidur', 'Tab latar tidur setelah sekian menit tidak aktif; login tetap tersimpan.',
      SLEEP_MINUTES_OPTIONS.map((m) => '<button type="button" class="prov-btn' + (tabSleepMinutes === m ? ' primary' : '') + '" data-ctrl-act="set-sleep" data-min="' + m + '">' + (m === 0 ? 'Mati' : m + ' mnt') + '</button>').join(''))
    + row('Bahasa Providers', 'Bahasa layar Providers saja; Dashboard tetap Bahasa Indonesia.',
      '<button type="button" class="prov-btn' + (providersLang === 'en' ? ' primary' : '') + '" data-ctrl-act="set-lang" data-lang="en">English</button>'
      + '<button type="button" class="prov-btn' + (providersLang === 'id' ? ' primary' : '') + '" data-ctrl-act="set-lang" data-lang="id">Bahasa Indonesia</button>')
    + row('Email Terpadu otomatis', 'Cek kotak masuk semua akun email tiap 5 menit + notifikasi email baru.',
      '<button type="button" class="prov-btn' + (emailState.autoCheck ? ' primary' : '') + '" data-ctrl-act="set-email-auto">' + (emailState.autoCheck ? '● ON' : 'OFF') + '</button>')
    + row('Suara pengendali', 'Robot bicara Bahasa Indonesia suara cowok saat perintah diterima, selesai, atau gagal. Mulutnya bergerak saat bicara.',
      '<button type="button" class="prov-btn' + (controllerVoice.on ? ' primary' : '') + '" data-ctrl-act="voice">' + (controllerVoice.on ? '🔊 ON' : '🔇 OFF') + '</button>')
    + row('Kuota / API key', 'Sisa kuota provider hanya terbaca dengan API key. Setting-nya di Providers dan Endpoint.',
      '<button type="button" class="prov-btn" data-ctrl-act="goto" data-page="providers">Providers</button>'
      + '<button type="button" class="prov-btn" data-ctrl-act="goto" data-page="endpoint">Endpoint</button>')
    + row('Skill', 'Pusat Skill belum terpasang. Prompt tersimpan dikelola di Prompt Library.',
      '<button type="button" class="prov-btn" data-ctrl-act="goto" data-page="prompts">Prompt Library</button>')
    + '<div class="media-row-actions"><button type="button" class="prov-btn primary" data-ctrl-act="goto" data-page="settings">Buka Pengaturan lengkap</button></div></section>';
}
function renderControllerPage() {
  if (typeof groupPrewarm === 'function') groupPrewarm(groupParticipants().ai); /* v1.1.61 prewarm */
  const el = $('#page-pengendali');
  if (!el) return;
  const stats = controllerCardStats();
  const run = controllerCurrentRun();
  const today = new Date().toISOString().slice(0, 10);
  const doneToday = (controllerRuns || []).filter((r) => String(r.time || '').slice(0, 10) === today && r.status === 'SUCCESS').length;
  const stepsDone = run ? (run.steps || []).filter((x) => x.status === 'done').length : 0;
  const stepsTotal = run ? (run.steps || []).length : 0;
  let body = '';
  if (controllerState.tab === 'analitik') body = controllerAnalitikHTML();
  else if (controllerState.tab === 'riwayat') body = controllerRiwayatHTML();
  else if (controllerState.tab === 'pengaturan') body = controllerPengaturanHTML();
  else body = '<section class="ctrl-stage" aria-label="Pengendali dan menu yang terhubung">'
    + '<svg class="ctrl-wires" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">'
    + '<line class="hot" x1="50" y1="34" x2="50" y2="10"/><line x1="42" y1="36" x2="16" y2="24"/>'
    + '<line class="hot" x1="38" y1="52" x2="14" y2="52"/><line x1="42" y1="68" x2="16" y2="82"/>'
    + '<line x1="58" y1="36" x2="84" y2="24"/><line class="hot" x1="62" y1="52" x2="86" y2="52"/>'
    + '<line x1="58" y1="68" x2="84" y2="82"/>'
    + '<line x1="16" y1="24" x2="29" y2="38"/><line x1="29" y1="38" x2="14" y2="52"/>'
    + '<line x1="84" y1="24" x2="71" y2="38"/><line x1="71" y1="38" x2="86" y2="52"/>'
    + '<line x1="29" y1="38" x2="37" y2="22"/><line x1="71" y1="38" x2="63" y2="22"/>'
    + '<line x1="16" y1="82" x2="30" y2="68"/><line x1="84" y1="82" x2="70" y2="68"/>'
    + '<circle cx="29" cy="38" r=".55"/><circle class="vio" cx="71" cy="38" r=".55"/>'
    + '<circle cx="37" cy="22" r=".45"/><circle class="vio" cx="63" cy="22" r=".45"/>'
    + '<circle class="vio" cx="30" cy="68" r=".5"/><circle cx="70" cy="68" r=".5"/>'
    + '<circle cx="50" cy="22" r=".5"/><circle class="vio" cx="24" cy="52" r=".45"/>'
    + '<circle cx="76" cy="52" r=".45"/>'
    + '<line x1="29" y1="38" x2="22" y2="30"/><line x1="22" y1="30" x2="16" y2="24"/>'
    + '<line x1="71" y1="38" x2="78" y2="30"/><line x1="78" y1="30" x2="84" y2="24"/>'
    + '<line x1="24" y1="52" x2="29" y2="62"/><line x1="29" y1="62" x2="30" y2="68"/>'
    + '<line x1="76" y1="52" x2="71" y2="62"/><line x1="71" y1="62" x2="70" y2="68"/>'
    + '<line x1="37" y1="22" x2="43" y2="30"/><line x1="63" y1="22" x2="57" y2="30"/>'
    + '<line x1="30" y1="68" x2="40" y2="76"/><line x1="70" y1="68" x2="60" y2="76"/>'
    + '<circle cx="22" cy="30" r=".4"/><circle class="vio" cx="78" cy="30" r=".4"/>'
    + '<circle class="vio" cx="29" cy="62" r=".4"/><circle cx="71" cy="62" r=".4"/>'
    + '<circle cx="43" cy="30" r=".35"/><circle class="vio" cx="57" cy="30" r=".35"/>'
    + '<circle cx="40" cy="76" r=".4"/><circle class="vio" cx="60" cy="76" r=".4"/></svg>'
    + controllerNodeHTML('group', CONTROLLER_ICONS.group, 'Group Room', stats.group, 'group')
    + controllerNodeHTML('skill', CONTROLLER_ICONS.skill, 'Skill', stats.skill, 'prompts')
    + controllerNodeHTML('quota', CONTROLLER_ICONS.quota, 'Kuota', stats.quota, 'quota')
    + controllerNodeHTML('email', CONTROLLER_ICONS.email, 'Email', stats.email, 'email')
    + '<div class="ctrl-center"><div class="ctrl-ring">' + controllerRingSVG() + '<span class="ctrl-orbit o1" aria-hidden="true"></span><span class="ctrl-orbit o2" aria-hidden="true"></span>'
    + '<span class="ctrl-circuit" aria-hidden="true"></span>'
    + '<span class="ctrl-robot">' + controllerRobotSVG() + '</span>'
    + '<b>AI Pengendali</b><span class="ctrl-emo-label">' + (controllerState.emotion === 'thinking' ? '— Berpikir —' : controllerState.emotion === 'confused' ? '— Bingung —' : controllerState.emotion === 'happy' ? '— Senang —' : controllerState.emotion === 'laughing' ? '— Tertawa —' : controllerState.running ? '— Bekerja —' : '— Siap &amp; Aktif —') + '</span>'
    + '</div></div>'
    + controllerNodeHTML('agents', CONTROLLER_ICONS.agents, 'AI Agent', stats.agents, 'agents')
    + controllerNodeHTML('render', CONTROLLER_ICONS.render, 'Render Video', stats.render, 'render')
    + controllerNodeHTML('automation', CONTROLLER_ICONS.automation, 'Otomasi n8n', stats.automation, 'agent-n8n')
    + '</section>'
    + '<section class="ctrl-command"><h3>⚡ Kotak Perintah</h3><p>Tulis perintah untuk pengendali — posting, kirim email, dan beli tidak pernah otomatis.</p>'
    + '<div class="ctrl-command-row"><input type="text" id="ctrlInput" value="' + esc(controllerState.text) + '"'
    + ' placeholder="Contoh: &quot;Buat ringkasan percakapan grup marketing minggu ini dan kirim ke email tim&quot;…" autocomplete="off" />'
    + '<button type="button" class="ctrl-mic' + (controllerState.listening ? ' listening' : '') + '" data-ctrl-act="mic" title="Bicara ke pengendali (mikrofon bila tersedia)">' + (controllerState.listening ? '🔴 Mendengar…' : '🎤 Bicara') + '</button>'
    + '<button type="button" class="ctrl-phone' + (controllerState.phone ? ' on' : '') + '" data-ctrl-act="phone" title="Mode telepon: bicara, AI menjawab suara, lanjut tanpa klik">' + (controllerState.phone ? '🔴 Tutup Telepon' : '📞 Telepon') + '</button>'
    + '<select id="ctrlMode" title="Peserta Group Room" aria-label="Peserta Group Room">'
    + '<option value="semua"' + (controllerState.mode === 'semua' ? ' selected' : '') + '>Semua AI</option>'
    + '<option value="satu"' + (controllerState.mode === 'satu' ? ' selected' : '') + '>Satu AI + failover</option></select>'
    + (controllerState.running
      ? '<button type="button" class="ctrl-run danger" data-ctrl-act="stop">Stop</button>'
      : '<button type="button" class="ctrl-run" data-ctrl-act="run">Jalankan →</button>')
    + '</div>'
    + (controllerState.phone ? '<p class="ctrl-phone-status">📞 Mode telepon aktif — bicara saja, jawaban dari akun AI kamu dibacakan, lalu saya dengarkan lagi. Bilang "berhenti" atau tekan Tutup Telepon untuk selesai.</p>' : '')
    + '<div class="ctrl-examples">' + CONTROLLER_EXAMPLES.map((ex, i) =>
      '<button type="button" class="cmd-example" data-ctrl-act="example" data-text="' + esc(ex) + '"><span aria-hidden="true">' + CONTROLLER_EXAMPLE_ICONS[i] + '</span> ' + esc(ex) + '</button>').join('') + '</div>'
    + '<div id="ctrlPlanPreview">' + controllerPlanPreviewHTML(controllerState.text) + '</div>'
    + '</section>'
    + '<section class="ctrl-tasks"><h3>Status Tugas Berjalan</h3>'
    + (run ? '<p class="ctrl-run-meta"><b>' + esc(run.command) + '</b> • ' + esc(fmtLast(run.time))
      + ' • <span class="cmd-status st-' + esc(String(run.status || 'UNKNOWN').toLowerCase()) + '">' + esc(run.status || 'UNKNOWN') + '</span></p>' : '')
    + '<div id="ctrlSteps">' + controllerStepsHTML(run) + '</div>'
    + (run && run.resultText
      ? '<div class="ctrl-final"><h4>Hasil akhir pengendali</h4><div class="ctrl-final-text">' + esc(run.resultText) + '</div>'
        + '<div class="media-row-actions">'
        + '<button type="button" class="prov-btn" data-ctrl-act="to-catatan">Simpan ke Catatan</button>'
        + '<button type="button" class="prov-btn" data-ctrl-act="to-tugas">Jadi Tugas</button>'
        + '<button type="button" class="prov-btn" data-ctrl-act="copy">Salin</button>'
        + '<button type="button" class="prov-btn" data-ctrl-act="goto" data-page="group">Buka Group Room</button>'
        + '<button type="button" class="prov-btn" data-ctrl-act="goto" data-page="tracker">Render Tracker</button>'
        + (run.approvalAccountId ? '<button type="button" class="prov-btn primary" data-ctrl-act="open-approval">Buka Akun (persetujuan)</button>' : '')
        + '</div></div>' : '')
    + '</section>';
  el.innerHTML = '<div class="ctrl-page ctrl-emo-' + controllerState.emotion + (controllerVoice.speaking ? ' ctrl-speaking' : '') + (controllerState.armsUp ? ' ctrl-arms-up' : '') + (controllerState.jumping ? ' ctrl-jumping' : '') + (document.hidden ? ' ctrl-paused' : '') + '">'
    + controllerHeaderHTML()
    + '<div class="ctrl-head"><div><span class="ctrl-dots" aria-hidden="true"><i></i><i></i><i></i></span>'
    + '<h2>Pengendali Pusat</h2>'
    + '<p>Pusat kendali AI — pantau, atur, dan jalankan otomatisasi dari satu tempat</p></div>'
    + '<span class="ctrl-live">Pengendali: ' + (controllerState.running ? 'Sedang bekerja…' : 'Siap') + ' <i class="ctrl-dot"></i> ' + (controllerState.running ? 'Berjalan' : 'Online') + '</span></div>'
    + body
    + '<footer class="ctrl-footer"><span>Total tugas: ' + (controllerRuns || []).length
    + ' • Sedang berjalan: ' + (controllerState.running ? 1 : 0) + ' • Selesai hari ini: ' + doneToday + '</span>'
    + '<span>Kuota: tidak terbaca tanpa API key</span>'
    + '<span>Langkah selesai: ' + stepsDone + '/' + stepsTotal + '</span></footer>'
    + '</div>';
  bindCustomLogoFallbacks();
  controllerStartLife();
  controllerApplyLife();
}
function controllerRefreshSteps() {
  const box = document.getElementById('ctrlSteps');
  const run = controllerCurrentRun();
  if (box && run) box.innerHTML = controllerStepsHTML(run);
}
function controllerSetPartial(stepIdx, text) {
  const run = controllerCurrentRun();
  if (!run || !run.steps[stepIdx]) return;
  run.steps[stepIdx].partial = text;
  const node = document.querySelector('[data-ctrl-step="' + stepIdx + '"] .ctrl-step-partial');
  if (node && node.textContent !== text) node.textContent = text;
}

/* ---------------- Langkah Group Room + failover ---------------- */
async function controllerGroupStep(run, step, stepIdx) {
  const { ai } = groupParticipants();
  if (!ai.length) {
    step.status = 'failed';
    step.note = 'Belum ada akun AI di AkunHub — tambahkan akun AI di Dashboard, login di halaman resminya, lalu jalankan lagi.';
    return '';
  }
  /* v1.1.65: cek kesiapan dulu — Pengendali hanya mengirim ke
   * akun yang terbukti siap (kolom chat ketemu), sisanya
   * dilaporkan alasannya, bukan dikirim lalu gagal semua. */
  step.note = 'Mengecek kesiapan ' + ai.length + ' akun AI sebelum kirim…';
  controllerRefreshSteps();
  if (typeof groupCheckReadiness === 'function') await groupCheckReadiness(ai, true);
  const gate = typeof groupReadyParticipants === 'function' ? groupReadyParticipants(ai) : { ready: ai, skipped: [] };
  if (!gate.ready.length) {
    step.status = 'failed';
    step.note = 'Tidak ada akun AI yang siap: ' + gate.skipped.map((s) => s.p.name + ' (' + s.reason + ')').join('; ').slice(0, 400);
    return '';
  }
  const pref = ['muse', 'gemini', 'chatgpt', 'claude', 'deepseek'];
  const ordered = [...gate.ready].sort((a, b) => {
    const ia = pref.indexOf(a.serviceId); const ib = pref.indexOf(b.serviceId);
    return (ia < 0 ? 99 : ia) - (ib < 0 ? 99 : ib);
  });
  const promptFor = (p, extra) => 'Kamu peserta Group Room AkunHub yang dikoordinasikan Pengendali Pusat. Peranmu: '
    + groupRole(p) + '.\n\nPertanyaan/perintah user:\n' + run.command
    + (controllerState.convo.length ? '\n\nKonteks percakapan sebelumnya:\n' + controllerState.convo.slice(-4).map((c) => 'User: ' + c.q + '\nPengendali: ' + String(c.a).slice(0, 400)).join('\n') : '')
    + '\n\nJawab pertanyaan/perintah itu langsung dan tuntas dalam Bahasa Indonesia (pertanyaan apa pun dijawab nyata, bukan ditolak). Kerjakan bagianmu sebaik mungkin dan jawab hasilnya (bahan siap pakai untuk langkah berikutnya: render/caption/tugas).'
    + (extra ? '\n\n' + extra : '');
  const ctx = groupNewRun('pengendali');
  if (controllerCtx) controllerCtx.groupCtx = ctx;
  /* Parsial mengalir: baca state peserta (cache observer v1.1.60)
   * tiap 250ms, tampilkan teks yang sedang ditulis di langkah. */
  const watcher = setInterval(() => {
    for (const p of ordered) {
      const st = groupRunState.get(p.id);
      if (st && st.status === 'writing' && st.result) {
        controllerSetPartial(stepIdx, st.result);
        step.note = 'Menulis… — ' + p.name + ' (parsial mengalir)';
        const noteEl = document.querySelector('[data-ctrl-step="' + stepIdx + '"] .ctrl-step-note');
        if (noteEl && noteEl.textContent !== step.note) noteEl.textContent = step.note;
        break;
      }
    }
  }, 250);
  const replies = new Map();
  const sessionResults = [];
  let failoverNote = '';
  try {
    if (controllerState.mode === 'satu') {
      /* Satu AI + failover berurutan ke AI lain bila gagal. */
      const tried = [];
      for (const p of ordered) {
        if (controllerCtx && controllerCtx.stopped) break;
        tried.push(p.name);
        step.note = 'Mengirim ke ' + p.name + (tried.length > 1 ? ' (failover dari ' + tried[tried.length - 2] + ')' : '') + '…';
        controllerRefreshSteps();
        const r = await groupSendWithRetry(p, promptFor(p), ctx, 2);
        sessionResults.push({ participantId: p.id, name: p.name, status: r.ok ? 'done' : 'failed', result: r.ok ? r.text : '', error: r.ok ? '' : r.error, time: new Date().toISOString() });
        if (r.ok) { replies.set(p.name, r.text); break; }
        if (r.stopped) break;
      }
      if (replies.size && tried.length > 1) failoverNote = 'Failover berhasil: ' + tried.slice(0, -1).join(', ') + ' gagal, diambil alih ' + tried[tried.length - 1] + '.';
    } else {
      /* Semua AI: dispatch seketika, gagal tidak menahan yang lain,
       * lalu gelombang failover ke peserta yang berhasil. */
      step.note = 'Mengirim ke ' + ordered.length + ' akun AI SIAP bersamaan…' + (gate.skipped.length ? ' (' + gate.skipped.length + ' tidak siap tidak dikirimi)' : '');
      controllerRefreshSteps();
      const results = await groupPool(ordered, ordered.length, ctx, async (p) => {
        const r = await groupSendWithRetry(p, promptFor(p), ctx, 2);
        if (r.ok) replies.set(p.name, r.text);
        sessionResults.push({ participantId: p.id, name: p.name, status: r.ok ? 'done' : (r.stopped ? 'stopped' : 'failed'), result: r.ok ? r.text : '', error: r.ok ? '' : r.error, time: new Date().toISOString() });
        return { p, r };
      });
      const failures = results.filter((x) => x && !x.r.ok && !x.r.stopped);
      const reserves = ordered.filter((p) => replies.has(p.name));
      if (!(controllerCtx && controllerCtx.stopped) && failures.length && reserves.length) {
        const assignments = failures.slice(0, reserves.length).map((f, i) => ({ failed: f.p, reserve: reserves[i] }));
        failoverNote = failures.length + ' peserta gagal — failover: bagiannya dialihkan ke peserta yang berhasil.';
        step.note = failoverNote;
        controllerRefreshSteps();
        await groupPool(assignments, assignments.length, ctx, async (a) => {
          const fr = await groupSendWithRetry(a.reserve,
            promptFor(a.reserve, 'Failover Pengendali: peserta ' + a.failed.name + ' gagal/tidak merespons. Ambil alih bagian kerjanya (' + groupRole(a.failed) + ').'), ctx, 2);
          if (fr.ok) replies.set(a.reserve.name + ' (failover ' + a.failed.name + ')', fr.text);
          return fr;
        });
      }
    }
  } finally {
    clearInterval(watcher);
    if (window.istana && window.istana.groupReleaseTabs) {
      window.istana.groupReleaseTabs(ordered.filter((p) => p.account)
        .map((p) => ({ serviceId: p.account.serviceId, accountId: p.account.id }))).catch(() => {});
    }
  }
  groupSessions = [...groupSessions, {
    id: 'group-' + Date.now(), text: run.command, mode: controllerState.mode === 'satu' ? 'personal' : 'semua-ai',
    source: 'pengendali', time: new Date().toISOString(),
    status: (controllerCtx && controllerCtx.stopped) ? 'dihentikan' : 'selesai', results: sessionResults,
  }].slice(-20);
  await persist();
  if (controllerCtx && controllerCtx.stopped) {
    step.status = 'stopped'; step.note = 'Dihentikan user.';
    return '';
  }
  if (!replies.size) {
    step.status = 'failed';
    step.note = 'Tidak ada akun AI yang berhasil membalas — periksa login akun AI di Dashboard, lalu coba lagi. Kegagalan tiap peserta terlihat di Group Room.';
    return '';
  }
  const text = [...replies.entries()].map(([name, t]) => '[' + name + ']\n' + String(t).slice(0, 2500)).join('\n\n').slice(0, 8000);
  step.status = 'done';
  step.via = [...replies.keys()].join(', ');
  step.note = replies.size + ' balasan asli masuk dari Group Room.' + (failoverNote ? ' ' + failoverNote : '');
  step.text = text;
  return text;
}

/* ---------------- Langkah lain ---------------- */
function controllerPickService(names, tab) {
  for (const n of names) {
    const svc = SERVICES.find((s) => s.name.toLowerCase().includes(n));
    if (svc && accounts.some((a) => a.serviceId === svc.id)) return svc;
  }
  if (tab) {
    const svc = SERVICES.find((s) => s.tab === tab && accounts.some((a) => a.serviceId === s.id));
    if (svc) return svc;
  }
  for (const n of names) {
    const svc = SERVICES.find((s) => s.name.toLowerCase().includes(n));
    if (svc) return svc;
  }
  return null;
}
async function controllerServiceStep(run, step, kind, groupText) {
  const svc = kind === 'social'
    ? controllerPickService(['instagram', 'threads', 'facebook', 'tiktok', 'youtube'], 'sosial')
    : controllerPickService(['gmail', 'outlook', 'proton'], null);
  if (!svc) {
    step.status = 'failed';
    step.note = kind === 'social' ? 'Belum ada layanan media sosial yang bisa dipakai.' : 'Belum ada layanan email yang bisa dipakai.';
    return '';
  }
  const acc = accounts.find((a) => a.serviceId === svc.id);
  if (acc) commandState('svc:' + svc.id).accountId = acc.id;
  let text = run.command;
  if (kind === 'social' && /(caption|hashtag|posting|postingan|\bpost\b|ide konten)/i.test(run.command)
    && !/(cek komentar|cek dm|balas dm)/i.test(run.command)) {
    text = 'Buatkan caption siap posting untuk ' + svc.name + ' berdasarkan perintah ini: ' + run.command
      + (groupText ? '\n\nBahan dari Group Room:\n' + groupText.slice(0, 2000) : '')
      + '\nTulis HANYA caption-nya (boleh hashtag), bahasa Indonesia.';
  }
  step.note = 'Menjalankan lewat Menu Perintah ' + svc.name + (acc ? ' (' + acc.name + ')' : '') + '…';
  controllerRefreshSteps();
  const entry = await commandExecuteService(commandContextInfo('svc:' + svc.id), text);
  step.status = entry.status === 'SUCCESS' ? 'done' : entry.status === 'PARTIAL' ? 'partial' : 'failed';
  step.note = entry.note || '';
  step.via = entry.via || '';
  step.text = entry.text || '';
  if (acc) run.approvalAccountId = acc.id;
  return entry.text || '';
}
async function controllerRenderStep(run, step, groupText) {
  let chosen = null;
  for (const cat of (typeof MEDIA_SERVICES !== 'undefined' ? MEDIA_SERVICES : [])) {
    const svc = mediaSvcOf(cat);
    const acc = svc ? accounts.find((a) => a.serviceId === svc.id) : null;
    if (svc && acc) { chosen = { cat, svc, acc }; break; }
  }
  if (!chosen) {
    step.status = 'partial';
    step.note = 'Belum ada akun layanan video (Flow/Kling/Runway/CapCut) di AkunHub — prompt siap di hasil akhir, tambahkan akunnya di Render Video lalu kirim dari sana.';
    step.text = run.command;
    return '';
  }
  const prompt = run.command + (groupText ? '\n\nDetail bahan dari Group Room: ' + groupText.replace(/\s+/g, ' ').slice(0, 500) : '');
  step.note = 'Mengirim prompt render ke ' + chosen.acc.name + ' (' + chosen.cat.name + ')…';
  controllerRefreshSteps();
  const job = await sendRenderJob({ cat: chosen.cat, account: chosen.acc, prompt, ratio: '', duration: '', style: '' });
  if (!job) { step.status = 'failed'; step.note = 'Render gagal dibuat.'; return ''; }
  step.status = job.status === 'terkirim' ? 'done' : job.status === 'manual' ? 'partial' : 'failed';
  step.note = 'Pekerjaan render tercatat di Render Tracker — status: ' + job.status + '. ' + (job.note || '');
  step.via = chosen.acc.name;
  step.text = prompt;
  return prompt;
}
function controllerTaskStep(run, step) {
  const lower = run.command.toLowerCase();
  const timeMatch = lower.match(/jam\s*(\d{1,2})[.:](\d{2})/) || lower.match(/jam\s*(\d{1,2})\b/);
  const hh = timeMatch ? String(Math.min(23, Number(timeMatch[1]))).padStart(2, '0') : '';
  const mm = timeMatch && timeMatch[2] ? timeMatch[2] : '00';
  const now = new Date();
  let dueStr = '';
  if (hh) {
    const due = new Date(now.getFullYear(), now.getMonth(), now.getDate(), Number(hh), Number(mm));
    if (due <= now) due.setDate(due.getDate() + 1);
    dueStr = due.getFullYear() + '-' + String(due.getMonth() + 1).padStart(2, '0') + '-' + String(due.getDate()).padStart(2, '0');
  }
  const title = (hh ? 'Jam ' + hh + '.' + mm + ' — ' : '') + run.command.slice(0, 130);
  tugasList = [{ id: commandUid('tugas'), title, priority: 'sedang', due: dueStr, done: false, fav: false,
    createdAt: now.toISOString(), updatedAt: now.toISOString() }, ...tugasList];
  if (typeof checkTugasNotifications === 'function') checkTugasNotifications();
  step.status = 'done';
  step.note = 'Pengingat tersimpan di Tugas' + (dueStr ? ' untuk ' + dueStr + ' jam ' + hh + '.' + mm : '') + '.';
  step.text = title;
  return title;
}

/* ---------------- Mesin pengendali ---------------- */
async function controllerRun() {
  const text = String(controllerState.text || '').trim();
  if (!text) { toast('Tulis perintah untuk pengendali dulu.'); return; }
  if (controllerState.running) return;
  const plan = controllerPlan(text);
  const run = {
    id: commandUid('ctrl'), time: new Date().toISOString(), command: text,
    status: 'UNKNOWN', resultText: '', approvalAccountId: '',
    steps: plan.map((s) => ({ ...s, status: 'queued', note: '', text: '', via: '', partial: '' })),
  };
  controllerState.running = true;
  controllerSetEmotion('thinking');
  /* v1.1.77: proses lama (>30 dtk) = frustrasi, mata kuning,
   * asap bahu overheat seperti video humanoid emosi. */
  if (controllerLife.longTimer) clearTimeout(controllerLife.longTimer);
  controllerLife.longTimer = setTimeout(() => {
    if (controllerState.running) controllerSetEmotion('frustrated');
  }, 30000);
  controllerState.runId = run.id;
  controllerCtx = { stopped: false, groupCtx: null };
  await controllerPersistRun(run);
  logEvent('Pengendali Pusat: ' + text.slice(0, 120) + ' (' + plan.length + ' langkah)');
  controllerSpeak('Siap, perintah diterima. Saya kerjakan sekarang.');
  renderControllerPage();
  let groupText = '';
  const outputs = [];
  try {
    for (let i = 0; i < run.steps.length; i += 1) {
      const step = run.steps[i];
      if (controllerCtx.stopped) { step.status = 'stopped'; step.note = 'Dihentikan user.'; continue; }
      step.status = 'running';
      controllerRefreshSteps();
      try {
        if (step.kind === 'group') groupText = await controllerGroupStep(run, step, i);
        else if (step.kind === 'render') await controllerRenderStep(run, step, groupText);
        else if (step.kind === 'social' || step.kind === 'email') await controllerServiceStep(run, step, step.kind, groupText);
        else if (step.kind === 'automation') {
          const auto = automationCreateFromCommand(text);
          step.status = 'done';
          step.note = 'Otomasi "' + auto.name + '" dibuat di hub n8n (jadwal: ' + automationScheduleLabel(auto) + '). '
            + automationRequirementNote(auto);
          step.text = auto.flow;
          step.via = 'n8n';
        } else if (step.kind === 'task') controllerTaskStep(run, step);
        else if (step.kind === 'note') {
          const body = outputs.filter(Boolean).join('\n\n') || groupText || text;
          const now = new Date().toISOString();
          catatanList = [{ id: commandUid('catatan'), title: 'Pengendali: ' + text.slice(0, 90), body,
            fav: false, createdAt: now, updatedAt: now }, ...catatanList];
          step.status = 'done';
          step.note = 'Hasil tersimpan ke Catatan.';
          step.text = body.slice(0, 2000);
        } else if (step.kind === 'approval') {
          step.status = 'partial';
          step.note = 'Berhenti di gerbang persetujuan — draf/rencana siap di hasil akhir. Eksekusi akhir (posting/kirim/beli) kamu lakukan sendiri lewat Buka Akun; pengendali tidak pernah melakukannya otomatis.';
        }
      } catch (e) {
        step.status = (controllerCtx && controllerCtx.stopped) ? 'stopped' : 'failed';
        step.note = e.message;
      }
      step.partial = '';
      if (step.text) outputs.push('## ' + step.title + '\n' + step.text);
      await controllerPersistRun(run);
      controllerRefreshSteps();
    }
  } finally {
    const done = run.steps.filter((s) => s.status === 'done').length;
    const partial = run.steps.filter((s) => s.status === 'partial').length;
    const failed = run.steps.filter((s) => s.status === 'failed' || s.status === 'stopped').length;
    run.status = controllerCtx && controllerCtx.stopped ? 'PARTIAL'
      : failed && !done && !partial ? 'FAILED'
      : (partial || failed) ? 'PARTIAL' : 'SUCCESS';
    run.resultText = outputs.join('\n\n').slice(0, 12000)
      || run.steps.map((s) => '## ' + s.title + '\n' + (s.note || CONTROLLER_STEP_LABEL[s.status])).join('\n\n');
    controllerState.running = false;
    if (controllerLife.longTimer) { clearTimeout(controllerLife.longTimer); controllerLife.longTimer = null; }
    controllerCtx = null;
    await controllerPersistRun(run);
    controllerState.convo = [...controllerState.convo, { q: text, a: run.resultText || '' }].slice(-8);
    const speakFinal = () => controllerSpeak(run.status === 'SUCCESS' ? (controllerState.phone ? String(run.resultText || '').slice(0, 650) : 'Selesai. ' + String(run.resultText || '').slice(0, 200))
      : run.status === 'FAILED' ? 'Maaf, perintah gagal dikerjakan. Alasannya tampil di layar.'
      : 'Selesai sebagian. ' + String(run.resultText || '').slice(0, 400),
      () => { controllerVoice.speechDoneAt = Date.now(); });
    if (typeof notifyEvent === 'function') {
      notifyEvent('perintah',
        run.status === 'SUCCESS' ? 'Pengendali selesai' : run.status === 'FAILED' ? 'Pengendali gagal' : 'Pengendali sebagian',
        text.slice(0, 160), 'pengendali');
    }
    if (!controllerMaybeLaugh(text + ' ' + (run.resultText || ''))) {
      controllerSetEmotion(run.status === 'SUCCESS' ? 'happy' : run.status === 'FAILED' ? 'angry' : 'confused', 6000);
      if (run.status === 'SUCCESS') { controllerRaiseArms(4200); controllerJump(1500); }
    }
    if (homePage === 'pengendali') renderControllerPage();
    speakFinal(); /* perintah ketik pun dibalas suara + mulut bergerak */
  }
  return run;
}
function controllerStop() {
  if (!controllerCtx) return;
  controllerCtx.stopped = true;
  controllerSetEmotion('confused', 5000);
  if (controllerCtx.groupCtx) groupCancelRun(controllerCtx.groupCtx);
  toast('Pengendali dihentikan — langkah yang sudah selesai tetap tersimpan.');
}

/* v1.1.72 MODE TELEPON (user 17:22 "kaitkan ke AI biar bisa
 * ngomong kayak telepon di Muse"): bicara -> jawaban dari
 * akun AI user dibacakan suara cowok -> dengar lagi, tanpa
 * klik, konteks percakapan berlanjut (convo), berhenti kapan
 * saja (tombol / bilang "berhenti"). Satu AI + failover
 * supaya jawaban cepat; gerbang persetujuan tetap berlaku. */
let controllerPhoneRec = null;
let controllerPhoneSilence = 0;
function controllerPhoneStop(silent) {
  controllerState.phone = false;
  controllerState.listening = false;
  if (controllerPhoneRec) { try { controllerPhoneRec.abort(); } catch (e) {} controllerPhoneRec = null; }
  if ('speechSynthesis' in window) window.speechSynthesis.cancel();
  controllerSetSpeaking(false);
  controllerSetEmotion('idle');
  if (!silent) toast('Mode telepon ditutup.');
  if (homePage === 'pengendali') renderControllerPage();
}
function controllerPhoneListen() {
  if (!controllerState.phone) return;
  if (homePage !== 'pengendali') { controllerPhoneStop(true); return; }
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!SR) { controllerPhoneStop(true); toast('Pengenalan suara tidak tersedia di perangkat ini — mode telepon butuh mikrofon + SpeechRecognition.'); return; }
  const rec = new SR();
  controllerPhoneRec = rec;
  rec.lang = 'id-ID'; rec.interimResults = false;
  controllerState.listening = true; controllerSetEmotion('thinking');
  if (homePage === 'pengendali') renderControllerPage();
  let handled = false;
  rec.onresult = async (ev) => {
    if (handled) return; handled = true;
    const said = ev.results && ev.results[0] && ev.results[0][0] ? String(ev.results[0][0].transcript || '').trim() : '';
    controllerState.listening = false; controllerPhoneRec = null;
    if (!controllerState.phone) return;
    if (!said) { controllerPhoneListen(); return; }
    controllerPhoneSilence = 0;
    if (/^(berhenti|stop|selesai|tutup telepon|udah|udahan)\b/i.test(said)) {
      controllerSpeak('Siap bro, telepon ditutup. Sampai jumpa.', () => controllerPhoneStop(true));
      controllerState.phone = false;
      if (homePage === 'pengendali') renderControllerPage();
      return;
    }
    controllerState.text = said;
    controllerState.mode = 'satu'; /* telepon: satu AI + failover, cepat */
    if (homePage === 'pengendali') renderControllerPage();
    controllerVoice.speechDoneAt = 0;
    await controllerRun();
    /* Tunggu bacaan jawaban selesai, lalu dengar lagi. */
    const waitSpeech = () => {
      if (!controllerState.phone) return;
      if (controllerVoice.speechDoneAt || !controllerVoice.speaking) { controllerPhoneListen(); return; }
      setTimeout(waitSpeech, 400);
    };
    setTimeout(waitSpeech, 600);
  };
  rec.onerror = (ev) => {
    if (handled) return; handled = true;
    controllerState.listening = false; controllerPhoneRec = null;
    if (!controllerState.phone) return;
    const err = ev && ev.error ? String(ev.error) : '';
    if (err === 'not-allowed' || err === 'service-not-allowed') {
      controllerPhoneStop(true);
      toast('Izin mikrofon ditolak — izinkan mikrofon untuk AkunHub, lalu coba lagi.');
      return;
    }
    controllerPhoneSilence += 1;
    if (controllerPhoneSilence >= 6) {
      controllerSpeak('Saya tidak mendengar suara. Telepon saya tutup dulu ya bro.', () => controllerPhoneStop(true));
      controllerState.phone = false;
      return;
    }
    setTimeout(controllerPhoneListen, 500);
  };
  rec.onend = () => {
    if (handled || !controllerState.phone) return;
    handled = true;
    controllerState.listening = false; controllerPhoneRec = null;
    setTimeout(controllerPhoneListen, 400);
  };
  try { rec.start(); } catch (e) { setTimeout(controllerPhoneListen, 800); }
}
function controllerPhoneStart() {
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!SR) { toast('Mode telepon butuh pengenalan suara — tidak tersedia di perangkat ini. Ketik saja, tetap dijawab + dibacakan.'); return; }
  if (!controllerVoice.on) controllerSetVoice(true);
  controllerState.phone = true;
  controllerPhoneSilence = 0;
  controllerSetEmotion('happy', 3800);
  controllerRaiseArms(3800);
  if (homePage === 'pengendali') renderControllerPage();
  controllerSpeak('Mode telepon aktif bro. Bicara saja, saya dengarkan.', () => controllerPhoneListen());
}

/* ---------------- Kejadian halaman pengendali ---------------- */
document.addEventListener('click', async (e) => {
  const el = e.target.closest('[data-ctrl-act]');
  if (!el) return;
  const act = el.dataset.ctrlAct;
  if (act === 'goto') {
    const page = el.dataset.page;
    if (page === 'agent-n8n') showAgentHub('n8n');
    else showHomePage(page);
    return;
  }
  if (act === 'mic') {
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SR) { toast('Mikrofon pengenalan suara tidak tersedia di perangkat ini — ketik pertanyaanmu, tetap dijawab + dibacakan.'); return; }
    if (controllerState.listening) return;
    if ('speechSynthesis' in window) window.speechSynthesis.cancel();
    const rec = new SR();
    rec.lang = 'id-ID'; rec.interimResults = false;
    controllerState.listening = true; controllerSetEmotion('thinking'); renderControllerPage();
    rec.onresult = (ev) => {
      const said = ev.results && ev.results[0] && ev.results[0][0] ? ev.results[0][0].transcript : '';
      controllerState.listening = false;
      if (said) { controllerState.text = said; renderControllerPage(); controllerRun(); }
      else renderControllerPage();
    };
    rec.onerror = () => { controllerState.listening = false; renderControllerPage(); toast('Mikrofon tidak menangkap suara — coba lagi atau ketik.'); };
    rec.onend = () => { if (controllerState.listening) { controllerState.listening = false; renderControllerPage(); } };
    try { rec.start(); } catch (e) { controllerState.listening = false; renderControllerPage(); }
    return;
  }
  if (act === 'phone') { if (controllerState.phone) controllerPhoneStop(); else controllerPhoneStart(); return; }
  if (act === 'voice') { controllerSetVoice(!controllerVoice.on); if (controllerVoice.on) controllerSpeak('Suara pengendali nyala. Saya siap menjawab.'); renderControllerPage(); return; }
  if (act === 'tab') { controllerState.tab = el.dataset.tab || 'pusat'; renderControllerPage(); return; }
  if (act === 'set-theme') { await setTheme(theme === 'dark' ? 'light' : 'dark'); applyTheme(); renderControllerPage(); return; }
  if (act === 'set-rows') { await setRows(rowsPerColumn + Number(el.dataset.d || 0)); renderControllerPage(); return; }
  if (act === 'set-zoom') { setZoom(zoomLevel + Number(el.dataset.d || 0)); renderControllerPage(); return; }
  if (act === 'set-sleep') { const m = Math.round(Number(el.dataset.min)); tabSleepMinutes = Number.isFinite(m) ? Math.min(120, Math.max(0, m)) : 5; await persist(); renderControllerPage(); return; }
  if (act === 'set-lang') { providersLang = el.dataset.lang === 'id' ? 'id' : 'en'; applySidebarLabels(); await persist(); renderControllerPage(); return; }
  if (act === 'set-email-auto') { emailState.autoCheck = !emailState.autoCheck; await persist(); if (typeof emailScheduleAuto === 'function') emailScheduleAuto(); renderControllerPage(); return; }
  if (act === 'example') {
    controllerState.text = el.dataset.text || '';
    renderControllerPage();
    const input = document.getElementById('ctrlInput');
    if (input) input.focus();
    return;
  }
  if (act === 'run') {
    const input = document.getElementById('ctrlInput');
    if (input) controllerState.text = input.value;
    const mode = document.getElementById('ctrlMode');
    if (mode) controllerState.mode = mode.value;
    await controllerRun();
    return;
  }
  if (act === 'stop') { controllerStop(); return; }
  if (act === 'open-run') {
    controllerState.runId = el.dataset.id || '';
    controllerState.tab = 'pusat';
    renderControllerPage();
    return;
  }
  const run = controllerCurrentRun();
  if (!run) return;
  if (act === 'to-catatan') {
    const now = new Date().toISOString();
    catatanList = [{ id: commandUid('catatan'), title: 'Pengendali: ' + run.command.slice(0, 90),
      body: run.resultText || run.command, fav: false, createdAt: now, updatedAt: now }, ...catatanList];
    await persist();
    toast('Hasil pengendali tersimpan ke Catatan.');
  } else if (act === 'to-tugas') {
    const now = new Date().toISOString();
    tugasList = [{ id: commandUid('tugas'), title: run.command.slice(0, 140), priority: 'sedang', due: '',
      done: false, fav: false, createdAt: now, updatedAt: now }, ...tugasList];
    await persist();
    toast('Hasil pengendali jadi Tugas baru.');
  } else if (act === 'copy') {
    toast(await copyText(run.resultText || run.command) ? 'Hasil pengendali tersalin.' : 'Gagal menyalin hasil.');
  } else if (act === 'open-approval') {
    const acc = accounts.find((x) => x.id === run.approvalAccountId);
    if (acc) await openAccount(acc);
    else toast('Akun persetujuan itu sudah tidak ada.');
  }
});
document.addEventListener('visibilitychange', () => {
  const page = document.querySelector('.ctrl-page');
  if (page) page.classList.toggle('ctrl-paused', document.hidden); /* animasi berhenti saat tidak terlihat: ringan */
});
document.addEventListener('input', (e) => {
  if (e.target.id !== 'ctrlInput') return;
  if ('speechSynthesis' in window && window.speechSynthesis.speaking) window.speechSynthesis.cancel(); /* berhenti bicara saat user mengetik */
  controllerState.text = e.target.value;
  const box = document.getElementById('ctrlPlanPreview');
  if (box) box.innerHTML = controllerPlanPreviewHTML(controllerState.text);
});
document.addEventListener('change', (e) => {
  if (e.target.id === 'ctrlMode') controllerState.mode = e.target.value;
});
document.addEventListener('keydown', (e) => {
  if (e.key !== 'Enter' || e.target.id !== 'ctrlInput') return;
  e.preventDefault();
  controllerState.text = e.target.value;
  controllerRun();
});
