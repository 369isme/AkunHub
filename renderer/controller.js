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
  speaking: false, lastText: '', voiceName: '', timer: null, blinkTimer: null, blinkCount: 0, lastEndedAt: 0,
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
    }, 30000 + Math.random() * 15000); /* v1.1.82 ringan: gerak idle sesekali saja */
  };
  tick();
}
/* v1.1.72 SAPAAN (user 17:20): buka Central Controller robot
 * langsung menyapa suara + angkat tangan, sekali per buka
 * halaman. Tombol Suara OFF = tidak menyapa suara. */
let controllerGreetTimer = null;
/* Sambutan 3 ucapan asli (v1.1.93: random terkontrol dalam
 * kategori, satu giliran utuh, jeda diam 10 detik sesudahnya). */
const CONTROLLER_GREETINGS = [
  'Bro, pasukan AI sudah baris. Kita taklukkan apa hari ini?',
  'Selamat datang kembali, Komandan. Semua sistem hijau.',
  'Halo bro, ide liar apa yang mau kita wujudkan sekarang?',
];
/* v1.1.97 (user 2026-12-14: "kok suaranya beda2, buat
 * semua suara seperti suara terakhir"): klip 1 dan 2
 * disamakan ke karakter klip 3 (suara terakhir) tanpa
 * generate baru (kredit Flow habis) — pitch digeser
 * formant-preserved (klip 1 x1,35, klip 2 x1,55 + EQ
 * terang), loudness disamakan, tempo TIDAK diubah supaya
 * gerakan mulut/tangan tetap sinkron dan durasi tetap
 * 8 detik; klip 3 asli tidak disentuh. Ini pendekatan
 * karakter suara, bukan kloning suara persis. TTS ucapan
 * lain memakai satu profil yang sama (lihat
 * CONTROLLER_VOICE_PROFILE).
 * v1.1.94 (user 2026-12-14: yang ada saja dulu dipasang,
 * kredit Flow habis): tiga klip sambutan hasil Gemini yang
 * sudah ada dipasang apa adanya — satu klip per sambutan,
 * sejajar indeks CONTROLLER_GREETINGS di atas. Saat
 * sambutan diucapkan, klipnya yang diputar (suara dari
 * klip, robot ngomong eai, gerakan mengikuti kata) dan TTS
 * TIDAK ikut bicara untuk sambutan itu. Klip di-crop area
 * robot+lingkar saja dari frame dashboard-nya (tulisan
 * v2.1/statistik bawaan klip tidak ikut tampil) lalu
 * dikompres <=1,5MB per klip. Sesudah klip selesai: diam
 * 10 detik, lalu lanjutan + ucapan lain tetap TTS + video
 * robot lama seperti v1.1.93. Klip gagal putar = jatuh ke
 * TTS sambutan yang sama, tidak diam membisu. */
const CONTROLLER_GREETING_CLIPS = [
  'assets/controller-sambutan-1.mp4',
  'assets/controller-sambutan-2.mp4',
  'assets/controller-sambutan-3.mp4',
];
const controllerGreetingClip = {
  playing: false, idx: -1, src: '', startedAt: 0, endedAt: 0,
  timer: null, onDone: null, finished: true,
};
/* Sesudah sambutan + jeda diam 10 detik, robot mengucapkan
 * satu lanjutan (kategori sendiri, random terkontrol). */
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
/* Ucapan berkala 50 asli: campuran pernyataan, pertanyaan,
 * opini, ide, semangat. v1.1.93: satu ucapan utuh per
 * giliran, jeda diam 10 detik, random terkontrol sampai
 * kategori habis sebelum pengulangan. Suara OFF = berhenti
 * total. Tidak menyela perintah/telepon/mikrofon. */
const CONTROLLER_CHATTER = [
  'Bro, saya pantau terus semua akunmu. Aman terkendali.',
  'Pasukan AI dalam posisi siap, tinggal menunggu komando.',
  'Semua akun login terpisah dan aman di partisinya masing-masing.',
  'Group Room bisa menggerakkan banyak AI dalam satu tugas.',
  'Email semua akun saya kumpulkan jadi satu ruang.',
  'Render video bisa diantrekan dari pengendali ini.',
  'Kuota yang habis akan dialihkan ke akun lain.',
  'Otomasi n8n siap menjalankan alur kerja otomatis.',
  'Mau saya siapkan rencana konten buat hari ini?',
  'Ada proyek kemarin yang mau dilanjutkan?',
  'Mau semua AI mikir bareng buat satu ide besar?',
  'Mau saya bacakan ringkasan email terbaru?',
  'Hari ini kita bikin apa yang paling menghasilkan?',
  'Perlu saya carikan tren yang lagi naik?',
  'Mau render video apa hari ini, bro?',
  'Menurut saya, konsisten lebih penting daripada sesekali viral.',
  'Ide bagus biasanya datang saat kita berani mulai.',
  'Konten pendek yang kuat selalu dimulai dari hook yang tajam.',
  'Kerja tim AI itu seperti komputer kuantum versi kita.',
  'Prompt yang jelas menghasilkan jawaban yang tajam.',
  'Satu ruang untuk semua akun itu jauh lebih rapi.',
  'Failover itu penyelamat saat satu AI lagi penuh.',
  'Semangat bro, hari ini kita gas terus.',
  'Proyek besar dimulai dari satu langkah kecil hari ini.',
  'Kita taklukkan satu-satu, yang penting jalan terus.',
  'Besok kita bisa lebih cepat dari hari ini.',
  'Yang penting konsisten, hasil pasti mengikuti.',
  'Komandan fokus ke ide, eksekusi biar kami.',
  'Tidak ada tugas terlalu besar kalau dibagi ke semua AI.',
  'Saya bangga jadi pengendali pasukan ini.',
  'Ide liar hari ini bisa jadi produk besok.',
  'Caption yang bagus bisa mengubah penonton jadi pengikut.',
  'Judul yang bikin penasaran membuat orang berhenti scroll.',
  'Satu perintah dari Komandan, banyak tangan yang bergerak.',
  'Konten hari ini bisa jadi penghasilan besok.',
  'Riset dari banyak AI sekaligus hasilnya lebih dalam.',
  'Otomasi yang rapi bikin kerja terasa ringan.',
  'Sistem hijau semua, tidak ada yang perlu dikhawatirkan.',
  'Saya pantau notifikasi, yang penting saya dahulukan.',
  'Catatan dan hasil kerja tersimpan rapi.',
  'Kecepatan kita naik setiap versi.',
  'Malam pun sistem tetap siaga.',
  'Saya siap lembur, Komandan tinggal perintah.',
  'Robot ini tidak pernah mengeluh, bro.',
  'Saya tidak tidur, tapi saya juga tidak ngopi.',
  'Kalau AI lain lambat, saya yang menegur mereka.',
  'Suara saya memang dibuat biar enak didengar.',
  'Lempar ide saja ke saya, biar pasukan AI yang mengerjakan.',
  'Telepon saya kalau mau ngobrol langsung.',
  'Ayo mulai perintah pertama hari ini, bro.',
];
/* v1.1.93 SISTEM UCAPAN 202 (prompt user 2026-12-14,
 * diterapkan ke Pengendali Pusat, bukan produksi video):
 * satu robot yang sama persis referensi mengucapkan seluruh
 * 202 ucapan asli utuh — sambutan 3 + lanjutan 9 + berkala
 * 50 + Group Room/Skill/Kuota/Email/AI Agent/Render Video/
 * Otomasi n8n masing-masing 20. Satu nomor = satu giliran
 * bicara utuh, lalu DIAM 10 detik setelah audio benar-benar
 * selesai sebelum ucapan berikutnya (menggantikan pola lama
 * 5 ucapan-jeda 15 detik). Urutan random terkontrol di dalam
 * kategori yang sesuai aktivitas: kategori dihabiskan dulu
 * sebelum pengulangan, tidak ada pengulangan berdekatan,
 * kantong + riwayat ucapan tersimpan persisten. Status
 * dinamis dari angka asli (controllerCardStats), kata
 * "(status)" tidak pernah dibacakan harfiah, tidak mengarang
 * keberhasilan/kuota/antrean. Gerakan mengikuti makna
 * ucapan, video robot hanya bergerak saat bicara dan diam
 * idle halus saat jeda. Interaktif buka halaman v1.1.92
 * tetap, dalam kategori halamannya, lewat mesin yang sama. */
const CONTROLLER_SCRIPT_PAUSE_MS = 10000; /* jeda diam tepat 10 detik antarucapan */
let controllerScriptTimer = null;
let controllerScriptNextAt = 0;
function controllerAmbientActive() {
  return typeof homePage !== 'undefined' && homePage === 'pengendali'
    && controllerState.tab === 'pusat' && !document.hidden
    && controllerVoice.on && !controllerState.running && !controllerState.phone
    && !controllerState.listening;
}
function controllerAmbientBusy() {
  /* Masih di Pengendali Pusat + suara nyala, tapi lagi
   * perintah/telepon/mikrofon/tersembunyi/bicara: jeda
   * diteruskan, dicoba lagi sesudah jeda berikutnya. */
  return typeof homePage !== 'undefined' && homePage === 'pengendali'
    && controllerState.tab === 'pusat' && controllerVoice.on
    && (controllerState.running || controllerState.phone || controllerState.listening
      || document.hidden || controllerVoice.speaking);
}
function controllerGreetSoon() {
  if (controllerGreetTimer) clearTimeout(controllerGreetTimer);
  controllerScriptCancelPending();
  controllerGreetTimer = setTimeout(() => {
    controllerGreetTimer = null;
    if (typeof homePage !== 'undefined' && homePage !== 'pengendali') return;
    if (controllerState.tab !== 'pusat' || !controllerVoice.on) return;
    if (controllerState.running || controllerState.phone || controllerState.listening) {
      controllerAmbientScheduleNext('sambutan'); /* tunggu jeda, coba lagi */
      return;
    }
    controllerAmbientSpeak('sambutan');
  }, 700);
}
const CONTROLLER_IDLE_TIME = 3.0; /* frame mulut tertutup senyum, mata terbuka */
function controllerSyncRobotVideo() {
  /* v1.1.82 (keluhan user: akhir2 dia diam gk ngomong tapi
   * masih gerak): video HANYA jalan saat robot bicara/sapaan.
   * Idle = frame diam mulut tertutup (gambar idle di atas
   * video, crossfade halus, tidak freeze kasar). */
  const video = document.querySelector('.ctrl-robot-video');
  const idleImg = document.querySelector('.ctrl-robot-idle');
  const greetVideo = document.querySelector('.ctrl-greet-video');
  const speaking = !!controllerVoice.speaking && !document.hidden;
  /* v1.1.94: klip sambutan jalan = robot klip yang tampil
   * ngomong di tengah (fade elips menyatu latar), video
   * robot lama + gambar idle diam di belakangnya. Halaman
   * di-render ulang di tengah klip: elemen baru disambung
   * lagi ke klip + posisi waktu yang sama. */
  if (greetVideo) {
    const clipOn = controllerGreetingClip.playing && !document.hidden;
    greetVideo.classList.toggle('show', clipOn);
    if (clipOn && greetVideo.dataset.clipSrc !== controllerGreetingClip.src) {
      greetVideo.dataset.clipSrc = controllerGreetingClip.src;
      greetVideo.src = controllerGreetingClip.src;
      greetVideo.muted = false; greetVideo.volume = 1; greetVideo.playbackRate = 1;
      const elapsed = Math.max(0, (Date.now() - controllerGreetingClip.startedAt) / 1000);
      greetVideo.addEventListener('loadedmetadata', () => {
        try { if (Math.abs(greetVideo.currentTime - elapsed) > 0.4) greetVideo.currentTime = elapsed; } catch (e) {}
      }, { once: true });
      greetVideo.play().catch(() => {});
    }
  }
  if (idleImg) idleImg.classList.toggle('show', !speaking);
  if (!video) return;
  video.muted = true;
  if (controllerGreetingClip.playing) { video.pause(); return; }
  if (speaking) {
    /* Tempo gerak mengikuti omongan sebisa mungkin: kalimat
     * semangat/seru lebih cepat, santai lebih pelan. Mulut
     * video rekaman tetap tidak bisa sinkron kata per kata. */
    const t = String(controllerVoice.lastText || '');
    const energetic = /(!|semangat|gas|mantap|berhasil|siap tempur|taklukkan)/i.test(t)
      || ['happy', 'laughing', 'surprised', 'angry'].includes(controllerState.emotion);
    const calm = /(istirahat|santai|pelan|tenang|malam)/i.test(t);
    video.playbackRate = energetic ? 1.18 : calm ? 0.85 : 1;
    video.play().catch(() => {});
  }
  else {
    video.pause();
    try { if (Math.abs(video.currentTime - CONTROLLER_IDLE_TIME) > 0.4) video.currentTime = CONTROLLER_IDLE_TIME; } catch (e) {}
  }
}
function controllerSetSpeaking(on) {
  controllerVoice.speaking = !!on;
  const page = document.querySelector('.ctrl-page');
  if (page) page.classList.toggle('ctrl-speaking', !!on);
  controllerSyncRobotVideo();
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
function controllerVoiceList() {
  if (!('speechSynthesis' in window)) return [];
  const voices = window.speechSynthesis.getVoices() || [];
  const male = /(andika|ardi|male|laki|pria)/i;
  const female = /(gadis|siti|damayanti|female|wanita|perempuan|zira|aria|sara)/i;
  const score = (v) => (/^id/i.test(v.lang || '') ? 0 : 10) + (male.test(v.name) && !female.test(v.name) ? 0 : female.test(v.name) ? 4 : 2);
  return [...voices].sort((a, b) => score(a) - score(b) || a.name.localeCompare(b.name));
}
function controllerSavedVoiceName() {
  try { return localStorage.getItem('akunhub-ctrl-voice-name') || ''; } catch (e) { return ''; }
}
/* v1.1.97: satu profil suara untuk SEMUA ucapan TTS,
 * disetel dari analisis klip sambutan terakhir (klip 3):
 * F0 median terukur ~238 Hz (autokorelasi) / ~242 Hz
 * (YIN), centroid spektral ~1478 Hz, tempo santai
 * ~1,5 kata/detik rentang aktif. Pitch lama 0,85 membuat
 * TTS jauh lebih rendah dari klip terakhir, jadi dinaikkan
 * ke 0,95 dan rate diturunkan ke 0,98 supaya mendekati
 * karakter itu. Ini pendekatan setelan, bukan kloning
 * suara persis — timbre tetap suara Windows terinstal. */
const CONTROLLER_VOICE_PROFILE = { pitch: 0.95, rate: 0.98 };
function controllerPickVoice() {
  /* v1.1.97: semua suara harus sama seperti suara terakhir,
   * jadi pilihan tersimpan hanya menang bila suara cowok
   * Indonesia (bukan perempuan/bukan bahasa lain); selain
   * itu otomatis cowok Indonesia terbaik (Andika/Ardi),
   * satu suara yang sama terus untuk semua ucapan. */
  const voices = controllerVoiceList();
  if (!voices.length) { controllerVoice.voiceName = ''; return null; }
  const saved = controllerSavedVoiceName();
  const savedVoice = saved ? voices.find((v) => v.name === saved) : null;
  const female = /(gadis|siti|damayanti|female|wanita|perempuan|zira|aria|sara)/i;
  const pick = (savedVoice && /^id/i.test(savedVoice.lang || '') && !female.test(savedVoice.name) ? savedVoice : null) || voices[0] || null;
  controllerVoice.voiceName = pick ? pick.name : '';
  return pick;
}
if ('speechSynthesis' in window) {
  window.speechSynthesis.onvoiceschanged = () => {
    controllerPickVoice();
    if (typeof homePage !== 'undefined' && homePage === 'pengendali' && controllerState.tab === 'pengaturan') renderControllerPage();
  };
}
function controllerStopGreetingClip() {
  /* Berhenti di tengah (suara OFF / pindah halaman/tab /
   * perintah lain bicara): klip dipause + disembunyikan,
   * jeda diam dihitung dari berhenti ini, rantai ucapan
   * berikutnya tetap jalan lewat onDone sekali saja. */
  if (!controllerGreetingClip.playing) return;
  controllerGreetingClip.playing = false;
  controllerGreetingClip.finished = true;
  controllerGreetingClip.endedAt = Date.now();
  if (controllerGreetingClip.timer) clearTimeout(controllerGreetingClip.timer);
  controllerGreetingClip.timer = null;
  const greetVideo = document.querySelector('.ctrl-greet-video');
  if (greetVideo) { greetVideo.pause(); greetVideo.classList.remove('show'); }
  controllerVoice.lastEndedAt = Date.now();
  controllerSetSpeaking(false);
  const cb = controllerGreetingClip.onDone;
  controllerGreetingClip.onDone = null;
  if (cb) cb();
}
function controllerPlayGreetingClip(idx, text, onDone, emotion) {
  /* v1.1.94: sambutan diucapkan klipnya sendiri (suara +
   * gerakan dari klip), TTS tidak dobel. Selesai klip =
   * audio benar-benar selesai untuk jeda diam 10 detik.
   * Klip tidak bisa diputar (elemen hilang/autoplay
   * ditolak/error) = jatuh ke TTS sambutan yang sama. */
  const src = CONTROLLER_GREETING_CLIPS[idx];
  const greetVideo = document.querySelector('.ctrl-greet-video');
  if (!src || !greetVideo || !controllerVoice.on) return false;
  if ('speechSynthesis' in window) window.speechSynthesis.cancel();
  controllerVoice.lastText = String(text || '');
  if (emotion) controllerSetEmotion(emotion, 4200);
  controllerGreetingClip.playing = true;
  controllerGreetingClip.finished = false;
  controllerGreetingClip.idx = idx;
  controllerGreetingClip.src = src;
  controllerGreetingClip.startedAt = Date.now();
  controllerGreetingClip.endedAt = 0;
  controllerGreetingClip.onDone = onDone || null;
  const fallback = () => {
    if (controllerGreetingClip.finished) return;
    controllerGreetingClip.playing = false;
    controllerGreetingClip.finished = true;
    if (controllerGreetingClip.timer) clearTimeout(controllerGreetingClip.timer);
    controllerGreetingClip.timer = null;
    const cb = controllerGreetingClip.onDone;
    controllerGreetingClip.onDone = null;
    greetVideo.pause(); greetVideo.classList.remove('show');
    controllerSpeak(text, cb, { emotion });
  };
  const done = () => {
    if (controllerGreetingClip.finished) return;
    controllerGreetingClip.playing = false;
    controllerGreetingClip.finished = true;
    controllerGreetingClip.endedAt = Date.now();
    if (controllerGreetingClip.timer) clearTimeout(controllerGreetingClip.timer);
    controllerGreetingClip.timer = null;
    greetVideo.pause(); greetVideo.classList.remove('show');
    controllerVoice.lastEndedAt = Date.now(); /* jeda 10 detik dari klip selesai */
    controllerSetSpeaking(false);
    const cb = controllerGreetingClip.onDone;
    controllerGreetingClip.onDone = null;
    if (cb) cb();
  };
  greetVideo.onended = done;
  greetVideo.onerror = fallback;
  greetVideo.dataset.clipSrc = src;
  greetVideo.src = src;
  greetVideo.muted = false; greetVideo.volume = 1; greetVideo.playbackRate = 1;
  try { greetVideo.currentTime = 0; } catch (e) {}
  controllerSetSpeaking(true);
  /* Pengaman: klip 8 detik; batas 14 detik bila ended tidak
   * pernah datang, supaya rantai ucapan tidak macet. */
  if (controllerGreetingClip.timer) clearTimeout(controllerGreetingClip.timer);
  controllerGreetingClip.timer = setTimeout(done, 14000);
  const played = greetVideo.play();
  if (played && played.catch) played.catch(fallback);
  return true;
}
function controllerSpeak(text, onDone, opts) {
  /* Balasan suara untuk perintah KETIK maupun bicara (user
   * 16:57): tidak menunggu user ngomong dulu. Kepala balasan
   * "[Nama AI]" dan markdown dibuang supaya enak didengar.
   * v1.1.93: opts.emotion (gerakan mengikuti makna ucapan
   * naskah) menang atas tebakan emosi dari teks; waktu audio
   * benar-benar selesai dicatat untuk jeda diam 10 detik. */
  /* v1.1.94: ucapan TTS lain menyela klip sambutan yang
   * lagi jalan — tidak ada dua suara bersamaan. */
  if (controllerGreetingClip.playing) controllerStopGreetingClip();
  const clean = String(text || '').replace(/^\[[^\]]+\]\s*/gm, '')
    .replace(/[#>*_`]/g, '').replace(/\s+/g, ' ').trim().slice(0, 700);
  /* v1.1.97: pelafalan "AI" = "eai" menyatu (logat
   * Indonesia, contoh suara user), hanya teks yang
   * diucapkan yang diganti — tulisan tampil tetap "AI". */
  const spoken = clean.replace(/\bAI\b/g, 'eai');
  controllerVoice.lastText = clean;
  const emo = (opts && typeof opts.emotion === 'string') ? opts.emotion : controllerEmotionForText(clean);
  if (emo === 'laughing') controllerMaybeLaugh(clean);
  else if (emo) { controllerSetEmotion(emo, 4200); if (emo === 'happy') controllerRaiseArms(3400); }
  if (!controllerVoice.on || !clean || !('speechSynthesis' in window)) { controllerSetSpeaking(false); if (onDone) setTimeout(onDone, 0); return false; }
  try {
    window.speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(spoken);
    /* v1.1.97: satu profil suara sama untuk semua ucapan,
     * mendekati klip sambutan terakhir (lihat
     * CONTROLLER_VOICE_PROFILE). */
    u.lang = 'id-ID'; u.pitch = CONTROLLER_VOICE_PROFILE.pitch; u.rate = CONTROLLER_VOICE_PROFILE.rate; u.volume = 1;
    const v = controllerPickVoice(); if (v) u.voice = v;
    /* Mulut bergerak sejak suara antre (bukan menunggu onstart
     * yang di sebagian Windows tidak pernah datang), berhenti
     * di onend/onerror atau batas waktu perkiraan durasi. */
    controllerSetSpeaking(true);
    if (controllerVoice.timer) clearTimeout(controllerVoice.timer);
    let finished = false;
    const done = () => { if (finished) return; finished = true; if (controllerVoice.timer) clearTimeout(controllerVoice.timer); controllerVoice.lastEndedAt = Date.now(); controllerSetSpeaking(false); if (onDone) onDone(); };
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
  if (!on) {
    if ('speechSynthesis' in window) window.speechSynthesis.cancel();
    controllerStopGreetingClip(); /* v1.1.94: suara OFF = klip sambutan berhenti juga */
    controllerSetSpeaking(false);
    controllerScriptCancelPending(); /* suara mati: jeda/ucapan terjadwal berhenti total */
  }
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

/* v1.1.82 klik kartu pengendali: robot langsung merespon
 * ngomong tentang kartu itu (variasi banyak, bergantian,
 * angka/status asli), lalu membuka halamannya. */
const CONTROLLER_CARD_LINES = {
  group: [
    (st) => 'Group Room siap, bro. ' + st.group + '. Tinggal tulis tugasnya, semua AI kerja bareng.',
    (st) => 'Ini ruang rapat pasukan AI. ' + st.group + '. Satu perintah, banyak otak bergerak.',
    (st) => 'Group Room saya bukakan. Yang siap langsung dikirimi, yang belum login saya tandai alasannya.',
    (st) => 'Mau semua AI mikir bareng? Group Room tempatnya. ' + st.group + '.',
    (st) => 'Siap komando massal. ' + st.group + ', failover juga siaga.',
    (st) => 'Saya antar ke Group Room. Tulis tugasnya, biar mereka yang berdebat sampai matang.',
    (st) => 'Rapat pasukan dimulai, bro. ' + st.group + '',
    (st) => 'Semua AI saya kumpulkan di sini. ' + st.group + '',
    (st) => 'Tugas besar enak dibagi di Group Room. ' + st.group + '',
    (st) => 'Di sini mereka saling menanggapi dan menyempurnakan. ' + st.group + '',
    (st) => 'Komando massal siap. ' + st.group + '',
    (st) => 'Satu tugas, banyak jawaban, tinggal pilih yang terbaik. ' + st.group + '',
    (st) => 'Yang belum siap tidak saya paksa kirim. ' + st.group + '',
    (st) => 'Failover menjaga kalau ada yang tumbang. ' + st.group + '',
    (st) => 'Group Room ini jantung kerja tim kita. ' + st.group + '',
    (st) => 'Saya bukakan ruangnya, Komandan tulis tugasnya. ' + st.group + '',
    (st) => 'Beda AI beda keahlian, di sini digabung. ' + st.group + '',
    (st) => 'Hasilnya nanti tampil per kartu, jelas siapa menjawab apa. ' + st.group + '',
    (st) => 'Ronde berikutnya mereka saling memperbaiki. ' + st.group + '',
    (st) => 'Siap gas massal, bro. ' + st.group + '',
  ],
  skill: [
    (st) => 'Bagian Skill, bro. ' + st.skill + '. Prompt tersimpan siap dipakai ulang.',
    (st) => 'Ini gudang prompt kita. ' + st.skill + '.',
    (st) => 'Skill bersama lagi disiapkan tahap berikutnya, prompt yang ada tetap bisa dipakai.',
    (st) => 'Saya bukakan Prompt Library. ' + st.skill + '.',
    (st) => 'Prompt bagus jangan ditulis ulang, simpan di sini biar tinggal pakai.',
    (st) => 'Bagian Skill siap. Nanti skill terverifikasi bisa dipakai semua AI.',
    (st) => 'Gudang senjata prompt kita. ' + st.skill + '',
    (st) => 'Prompt sekali bagus, dipakai berkali-kali. ' + st.skill + '',
    (st) => 'Di sini ide disimpan jadi template. ' + st.skill + '',
    (st) => 'Skill terverifikasi nanti dipakai semua AI. ' + st.skill + '',
    (st) => 'Saya rapikan prompt Komandan di sini. ' + st.skill + '',
    (st) => 'Tinggal pilih prompt, langsung jalan. ' + st.skill + '',
    (st) => 'Bagian ini bikin kerja makin cepat. ' + st.skill + '',
    (st) => 'Prompt library siap. ' + st.skill + '',
    (st) => 'Yang bagus jangan hilang, simpan di Skill. ' + st.skill + '',
    (st) => 'Saya bukakan daftar promptnya. ' + st.skill + '',
    (st) => 'Skill bersama tahap berikutnya, keamanannya saya jaga. ' + st.skill + '',
    (st) => 'Template konten, skrip, caption semua bisa di sini. ' + st.skill + '',
    (st) => 'Komandan tinggal pakai ulang. ' + st.skill + '',
    (st) => 'Bagian Skill aman terkendali. ' + st.skill + '',
  ],
  quota: [
    (st) => 'Bagian Kuota, bro. ' + st.quota + '. Yang habis saya alihkan ke yang lain.',
    (st) => 'Saya cek kuotanya. ' + st.quota + '.',
    (st) => 'Kuota aman terkendali. ' + st.quota + '.',
    (st) => 'Ini pantauan kuota dan biaya. ' + st.quota + '.',
    (st) => 'Kalau satu akun penuh, failover yang mengambil alih. ' + st.quota + '.',
    (st) => 'Saya bukakan Quota Tracker biar Komandan bisa lihat sendiri.',
    (st) => 'Pantauan bahan bakar pasukan. ' + st.quota + '',
    (st) => 'Saya jaga jangan sampai ada yang kehabisan di tengah jalan. ' + st.quota + '',
    (st) => 'Kuota tiap provider saya awasi. ' + st.quota + '',
    (st) => 'Yang penuh dialihkan, yang kosong diistirahatkan. ' + st.quota + '',
    (st) => 'Angka jujur saja, tidak ada karangan. ' + st.quota + '',
    (st) => 'API key membuat kuota terbaca nyata. ' + st.quota + '',
    (st) => 'Bagian biaya juga terpantau di sini. ' + st.quota + '',
    (st) => 'Saya bukakan tracker-nya. ' + st.quota + '',
    (st) => 'Failover butuh kuota cadangan, itu saya siapkan. ' + st.quota + '',
    (st) => 'Komandan bisa lihat siapa paling boros. ' + st.quota + '',
    (st) => 'Kuota aman, kerja lanjut. ' + st.quota + '',
    (st) => 'Tidak ada status palsu di bagian ini. ' + st.quota + '',
    (st) => 'Provider gratis dan berbayar semua terpantau. ' + st.quota + '',
    (st) => 'Siap, laporan kuota saya tampilkan. ' + st.quota + '',
  ],
  email: [
    (st) => 'Email Terpadu, bro. ' + st.email + '. Semua pesan masuk satu ruang.',
    (st) => 'Saya kumpulkan email dari semua akun. ' + st.email + '.',
    (st) => 'Tidak perlu buka Gmail satu-satu lagi. ' + st.email + '.',
    (st) => 'Ini kotak masuk gabungan kita. ' + st.email + '.',
    (st) => 'Email penting tidak akan kelewat. ' + st.email + '.',
    (st) => 'Saya bukakan satu ruang emailnya sekarang.',
    (st) => 'Kotak masuk gabungan siap. ' + st.email + '',
    (st) => 'Semua Gmail dan kawan-kawan berkumpul di sini. ' + st.email + '',
    (st) => 'Yang belum dibaca saya tandai jelas. ' + st.email + '',
    (st) => 'Klik pesan langsung membuka akunnya. ' + st.email + '',
    (st) => 'Perbarui sekali, semua akun dicek. ' + st.email + '',
    (st) => 'Email penting tidak tenggelam lagi. ' + st.email + '',
    (st) => 'Saya bukakan satu ruangnya. ' + st.email + '',
    (st) => 'Filter per akun juga bisa. ' + st.email + '',
    (st) => 'Cari pengirim atau subjek tinggal ketik. ' + st.email + '',
    (st) => 'Notifikasi email baru saya jaga. ' + st.email + '',
    (st) => 'Bagian email rapi, bro. ' + st.email + '',
    (st) => 'Tidak perlu login satu-satu buat cek. ' + st.email + '',
    (st) => 'Yang belum login saya tandai jujur. ' + st.email + '',
    (st) => 'Siap, daftar email terbaru saya tampilkan. ' + st.email + '',
  ],
  agents: [
    (st) => 'AI Agent siap, bro. ' + st.agents + '. Semua agen di bawah komando pengendali.',
    (st) => 'Ini pasukan agent kita. ' + st.agents + '. Tinggal pilih mau suruh yang mana.',
    (st) => 'AI Agent saya bukakan. ' + st.agents + ', masing-masing punya keahliannya.',
    (st) => 'Agent-agent ini bisa kerja bareng juga di Group Room. ' + st.agents + '.',
    (st) => 'Siap eksekusi. ' + st.agents + ' menunggu perintah Komandan.',
    (st) => 'Saya antar ke halaman AI Agent. Pilih agennya, kasih perintahnya.',
    (st) => 'Pasukan agent berbaris. ' + st.agents + '',
    (st) => 'Tiap agent punya spesialisasi sendiri. ' + st.agents + '',
    (st) => 'n8n buat otomasi, yang lain buat eksekusi. ' + st.agents + '',
    (st) => 'Agent bisa saling berinteraksi juga. ' + st.agents + '',
    (st) => 'Pilih agennya, kasih perintahnya. ' + st.agents + '',
    (st) => 'Saya bukakan markas agent-nya. ' + st.agents + '',
    (st) => 'Agent siap kerja, bukan cuma pajangan. ' + st.agents + '',
    (st) => 'Yang butuh akun web saya sambungkan. ' + st.agents + '',
    (st) => 'Komandan tinggal tunjuk siapa yang jalan. ' + st.agents + '',
    (st) => 'Agent-agent ini tulang punggung eksekusi. ' + st.agents + '',
    (st) => 'Siap perintah, bro. ' + st.agents + '',
    (st) => 'Hub tiap agent lengkap dengan menu perintah. ' + st.agents + '',
    (st) => 'Kerja agent terpantau dari pengendali. ' + st.agents + '',
    (st) => 'Pasukan agent aman terkendali. ' + st.agents + '',
  ],
  render: [
    (st) => 'Render Video siap, bro. ' + st.render + '. Tinggal kasih prompt-nya.',
    (st) => 'Ini studio render kita. ' + st.render + '.',
    (st) => 'Mau bikin video apa hari ini? ' + st.render + '.',
    (st) => 'Render saya antrekan ke akun layanan video yang siap. ' + st.render + '.',
    (st) => 'Saya bukakan Render Video. Prompt yang jelas hasilnya lebih tajam.',
    (st) => 'Bagian video siap gas. ' + st.render + '.',
    (st) => 'Studio video siap produksi. ' + st.render + '',
    (st) => 'Prompt masuk, render jalan. ' + st.render + '',
    (st) => 'Antrean render saya jaga urutannya. ' + st.render + '',
    (st) => 'Hasilnya tercatat di Render Tracker. ' + st.render + '',
    (st) => 'Mau vertikal buat shorts juga bisa. ' + st.render + '',
    (st) => 'Saya bukakan studio render-nya. ' + st.render + '',
    (st) => 'Layanan video yang siap yang saya pakai. ' + st.render + '',
    (st) => 'Ide video jangan ditunda, render saja. ' + st.render + '',
    (st) => 'Bagian ini dapur konten kita. ' + st.render + '',
    (st) => 'Komandan kasih prompt, saya antrekan. ' + st.render + '',
    (st) => 'Render gagal saya laporkan jujur. ' + st.render + '',
    (st) => 'Siap gas produksi, bro. ' + st.render + '',
    (st) => 'Video bagus dimulai dari prompt jelas. ' + st.render + '',
    (st) => 'Antrean aman, tinggal tunggu hasil. ' + st.render + '',
  ],
  automation: [
    (st) => 'Otomasi n8n siap, bro. ' + st.automation + '. Alur otomatis tinggal jalan.',
    (st) => 'Ini bagian otomasi kita. ' + st.automation + '.',
    (st) => 'n8n saya bukakan. ' + st.automation + ', jadwalnya saya jaga.',
    (st) => 'Kerja berulang biar otomasi yang pegang. ' + st.automation + '.',
    (st) => 'Siap bikin alur baru atau jalanin yang ada. ' + st.automation + '.',
    (st) => 'Saya antar ke hub n8n sekarang, Komandan.',
    (st) => 'Alur otomatis siap jalan. ' + st.automation + '',
    (st) => 'n8n itu tangan rajin kita. ' + st.automation + '',
    (st) => 'Jadwal otomasi saya jaga. ' + st.automation + '',
    (st) => 'Perangkum email sampai laporan kuota bisa otomatis. ' + st.automation + '',
    (st) => 'Saya bukakan hub n8n-nya. ' + st.automation + '',
    (st) => 'Kerja berulang serahkan ke otomasi. ' + st.automation + '',
    (st) => 'Alur baru bisa dibuat dari perintah. ' + st.automation + '',
    (st) => 'Status tiap otomasi jujur tampil. ' + st.automation + '',
    (st) => 'Komandan tinggal aktifkan yang dibutuhkan. ' + st.automation + '',
    (st) => 'Otomasi rapi bikin hidup ringan. ' + st.automation + '',
    (st) => 'Siap jalan sendiri sesuai jadwal. ' + st.automation + '',
    (st) => 'Bagian otomasi aman terkendali. ' + st.automation + '',
    (st) => 'n8n dan AI agent bisa kerja bareng. ' + st.automation + '',
    (st) => 'Gas otomasi, bro. ' + st.automation + '',
  ],
};
let controllerCardSpokeAt = 0;
function controllerCardSpeak(kind) {
  /* v1.1.93: klik kartu = satu ucapan utuh dari kategori
   * kartu itu lewat mesin naskah 202 (random terkontrol +
   * riwayat + gerakan makna + status asli). Sesudah audio
   * selesai, jeda diam 10 detik sebelum ucapan berikutnya;
   * halaman yang terbuka sesudah klik tidak bicara dobel. */
  if (!CONTROLLER_CARD_LINES[kind] || !CONTROLLER_CARD_LINES[kind].length) return '';
  controllerScriptCancelPending();
  controllerCardSpokeAt = Date.now();
  if (!controllerVoice.on) return '';
  return controllerScriptSpeak(kind, () => controllerAmbientScheduleNext('berkala'));
}

/* v1.1.92 INTERAKTIF BUKA HALAMAN (user 2026-12-14:
 * "ketika misal buka AI agent harus interaktif ngomong
 * mengenai ai agent berupa nanya, ngasih ide, ngajuin buat
 * sesuatu yg baru dan lainnya"). Berlaku semua halaman
 * utama: robot langsung bicara topik halaman yang dibuka —
 * campuran nanya, ngasih ide, ngajuin bikin sesuatu yang
 * baru, opini, dan pernyataan. Minimal 20 variasi per
 * halaman, kantong acak tanpa ulang berurutan. Semua kata
 * lama tetap: sambutan 3 + lanjutan 9 + ucapan 50 + klik
 * kartu 20x7. Suara OFF / lagi jalan perintah / telepon /
 * mikrofon = tidak menyela. Klik kartu Pengendali sudah
 * bicara topiknya, jadi tidak dobel saat halaman terbuka. */
const CONTROLLER_PAGE_LINES = {
  dashboard: [
    (st) => 'Dashboard siap, bro. ' + st.group + '. Mau buka akun yang mana dulu hari ini?',
    () => 'Ide saya: mulai dari satu akun yang paling sering dipakai, sisanya menyusul.',
    () => 'Gimana kalau hari ini kita bikin satu proyek baru dari Dashboard ini?',
    () => 'Menurut saya Dashboard yang rapi bikin kepala ikut rapi.',
    () => 'Semua akun berkumpul di sini, login terpisah dan aman masing-masing.',
    () => 'Mau saya carikan akun yang kemarin terakhir dibuka?',
    () => 'Usulan baru: tandai akun favorit biar sekali klik langsung ketemu.',
    () => 'Akun mana yang hari ini paling menghasilkan, bro?',
    () => 'Saya suka Dashboard ini, semua pasukan kelihatan dalam satu layar.',
    () => 'Coba pikir, layanan baru apa yang layak ditambah ke sini?',
    (st) => 'Pasukan lengkap di Dashboard. ' + st.agents + ' juga siap disuruh.',
    () => 'Mau mulai dari AI, media sosial, atau email dulu?',
    () => 'Ide konten hari ini bisa lahir dari akun mana saja di sini.',
    () => 'Kalau ada akun yang belum login, saya tandai biar tidak lupa.',
    () => 'Menurut saya urutan akun yang enak itu yang paling sering di atas.',
    () => 'Gimana kalau kita bikin combo akun buat satu alur kerja baru?',
    () => 'Hari ini mau taklukkan apa, Komandan? Tinggal tunjuk akunnya.',
    () => 'Dashboard ini markas kita, bro. Semua berangkat dari sini.',
    () => 'Mau saya siapkan ringkasan akun yang paling aktif minggu ini?',
    () => 'Satu klik dari sini, akun langsung terbuka di sesinya sendiri.',
  ],
  group: [
    (st) => 'Group Room dibuka, bro. ' + st.group + '. Tugas apa yang mau dilempar ke semua AI?',
    () => 'Ide saya: kasih satu pertanyaan sulit, biar mereka berdebat sampai matang.',
    () => 'Gimana kalau kita bikin format rapat baru, tiap AI pegang satu peran?',
    () => 'Menurut saya jawaban terbaik lahir dari banyak otak yang saling mengoreksi.',
    () => 'Yang siap langsung dikirimi, yang belum login saya tandai alasannya.',
    () => 'Mau mode Semua AI, Personal, atau Keseluruhan hari ini?',
    () => 'Usulan baru: satu AI jadi penulis, satu jadi pengkritik, satu jadi penyempurna.',
    () => 'Topik apa yang paling butuh banyak sudut pandang sekarang?',
    () => 'Saya bangga sama ruang ini, pasukan bisa mikir bareng beneran.',
    () => 'Coba lempar ide liar, lihat AI mana yang paling berani mengembangkan.',
    (st) => 'Rapat pasukan siap. ' + st.group + ', failover juga siaga.',
    () => 'Mau berapa ronde mereka saling menanggapi hari ini?',
    () => 'Ide riset bareng: semua AI cari tren, hasilnya kita gabung.',
    () => 'Kalau satu AI kehabisan kuota, yang lain langsung mengambil alih.',
    () => 'Menurut saya Personal enak buat uji kecil, Semua AI buat gas besar.',
    () => 'Gimana kalau kita bikin tim tetap buat konten, riset, dan skrip?',
    () => 'Tulis tugasnya saja, bro, biar saya yang membagi ke peserta.',
    () => 'Group Room ini jantung kerja tim kita.',
    () => 'Mau saya siapkan contoh tugas pembuka buat rapat hari ini?',
    () => 'Hasil tiap peserta tampil per kartu, jelas siapa menjawab apa.',
  ],
  agents: [
    (st) => 'AI Agent dibuka, bro. ' + st.agents + '. Agent mana yang mau disuruh duluan?',
    () => 'Ide saya: suruh satu agent riset, satu agent eksekusi, hasilnya digabung.',
    () => 'Gimana kalau kita bikin agent baru khusus buat tugas yang paling sering?',
    () => 'Menurut saya agent yang bagus itu yang spesialisasinya jelas.',
    () => 'Tiap agent punya keahlian sendiri, tinggal tunjuk yang paling cocok.',
    () => 'Mau agent buat coding, otomasi, atau riset hari ini?',
    () => 'Usulan baru: bikin rantai agent, hasil satu jadi bahan berikutnya.',
    () => 'Agent mana yang menurutmu paling rajin, Komandan?',
    () => 'Saya suka pasukan ini, mereka kerja beneran bukan pajangan.',
    () => 'Coba ajukan satu pekerjaan baru, biar agent yang memikirkan caranya.',
    (st) => 'Pasukan agent berbaris. ' + st.agents + ' menunggu perintah.',
    () => 'Mau n8n buat otomasi, atau agent coding buat bangun sesuatu?',
    () => 'Ide proyek baru bisa dimulai dari satu agent yang tepat.',
    () => 'Agent juga bisa saling berinteraksi dan membangun kerja satu sama lain.',
    () => 'Menurut saya hub tiap agent enak, menu perintahnya langsung di situ.',
    () => 'Gimana kalau kita jadwalkan satu agent kerja rutin tiap pagi?',
    () => 'Pilih agentnya, kasih perintahnya, saya pantau dari pengendali.',
    () => 'Agent-agent ini tulang punggung eksekusi kita.',
    () => 'Mau saya usulkan agent yang cocok buat tugasmu hari ini?',
    () => 'Kerja agent terpantau, statusnya jujur tampil apa adanya.',
  ],
  render: [
    (st) => 'Render Video dibuka, bro. ' + st.render + '. Mau bikin video apa hari ini?',
    () => 'Ide saya: mulai dari hook tiga detik pertama yang paling bikin penasaran.',
    () => 'Gimana kalau kita bikin seri video baru dengan tokoh yang sama?',
    () => 'Menurut saya prompt yang jelas itu separuh dari hasil yang tajam.',
    () => 'Antrean render saya jaga urutannya, hasil tercatat di tracker.',
    () => 'Mau vertikal buat shorts, atau lebar buat YouTube?',
    () => 'Usulan baru: satu ide dibuat tiga versi, pilih yang paling kuat.',
    () => 'Video apa yang kemarin belum sempat di-render, bro?',
    () => 'Saya suka dapur konten ini, ide langsung jadi gambar bergerak.',
    () => 'Coba tema yang lagi naik, tapi kasih ciri khas kita sendiri.',
    (st) => 'Studio render siap produksi. ' + st.render + '.',
    () => 'Mau diorama miniatur, animasi, atau sinematik hari ini?',
    () => 'Ide skrip pendek: masalah, kejutan, lalu penutup yang nempel di kepala.',
    () => 'Render yang gagal saya laporkan jujur, tidak saya karang hasilnya.',
    () => 'Menurut saya konsisten upload lebih penting daripada sekali sempurna.',
    () => 'Gimana kalau kita bikin template prompt render buat seri berikutnya?',
    () => 'Kasih prompt-nya saja, Komandan, saya antrekan ke layanan yang siap.',
    () => 'Bagian ini dapur konten kita, bro.',
    () => 'Mau saya bantu susun prompt yang lebih tajam sebelum render?',
    () => 'Hasil render tersimpan rapi, tinggal ambil buat posting.',
  ],
  prompts: [
    (st) => 'Bagian Skill dibuka, bro. ' + st.skill + '. Prompt mana yang mau dipakai hari ini?',
    () => 'Ide saya: simpan prompt yang terbukti bagus jadi template tetap.',
    () => 'Gimana kalau kita bikin skill baru buat tugas yang paling sering diulang?',
    () => 'Menurut saya prompt bagus itu aset, jangan sampai hilang.',
    () => 'Prompt tersimpan siap dipakai ulang, tidak perlu nulis dari nol.',
    () => 'Mau bikin prompt konten, skrip, atau caption dulu?',
    () => 'Usulan baru: satu skill terverifikasi nanti bisa dipakai semua AI.',
    () => 'Prompt apa yang kemarin hasilnya paling memuaskan, bro?',
    () => 'Saya suka gudang ini, senjata kata kita tersimpan rapi.',
    () => 'Coba bikin variasi prompt lama, siapa tahu hasilnya lebih tajam.',
    (st) => 'Gudang prompt siap. ' + st.skill + '.',
    () => 'Mau saya bantu rapikan prompt jadi template yang enak dipakai?',
    () => 'Ide skill bersama: sekali pasang, semua akun yang butuh bisa pakai.',
    () => 'Keamanan skill saya jaga, yang mencurigakan tidak langsung jalan.',
    () => 'Menurut saya nama prompt yang jelas bikin cepat ketemu lagi.',
    () => 'Gimana kalau kita kelompokkan prompt per jenis pekerjaan?',
    () => 'Tinggal pilih promptnya, Komandan, langsung bisa jalan.',
    () => 'Bagian Skill ini bikin kerja makin cepat tiap hari.',
    () => 'Mau ajukan skill baru dari GitHub buat saya periksa dulu?',
    () => 'Template yang bagus hari ini menghemat waktu besok.',
  ],
  email: [
    (st) => 'Email Terpadu dibuka, bro. ' + st.email + '. Mau saya bacakan yang terbaru?',
    () => 'Ide saya: cek email penting dulu, sisanya biar menunggu.',
    () => 'Gimana kalau email masuk diringkas otomatis tiap pagi?',
    () => 'Menurut saya satu ruang email jauh lebih enak daripada buka satu-satu.',
    () => 'Semua akun email berkumpul di sini, yang belum dibaca saya tandai.',
    () => 'Mau cari pengirim tertentu, atau lihat yang belum dibaca saja?',
    () => 'Usulan baru: tandai email penting biar tidak tenggelam.',
    () => 'Email dari siapa yang paling kamu tunggu hari ini, bro?',
    () => 'Saya jaga kotak masuk ini biar tidak ada yang kelewat.',
    () => 'Coba perbarui sekali, semua akun langsung dicek bareng.',
    (st) => 'Kotak masuk gabungan siap. ' + st.email + '.',
    () => 'Mau filter per akun, atau gabungan semuanya?',
    () => 'Ide balasan cepat bisa disiapkan dari ringkasan emailnya.',
    () => 'Yang belum login saya tandai jujur, tidak saya karang isinya.',
    () => 'Menurut saya email penting harus naik ke atas sendiri.',
    () => 'Gimana kalau laporan email mingguan dibuat otomatis?',
    () => 'Klik pesannya saja, Komandan, langsung membuka akunnya.',
    () => 'Bagian email rapi, bro, tidak perlu login satu-satu buat cek.',
    () => 'Mau saya carikan email soal topik tertentu?',
    () => 'Notifikasi email baru saya pantau terus dari sini.',
  ],
  quota: [
    (st) => 'Bagian Kuota dibuka, bro. ' + st.quota + '. Mau cek provider yang mana?',
    () => 'Ide saya: pakai yang gratis dulu, yang berbayar buat cadangan.',
    () => 'Gimana kalau kita bikin urutan failover baru yang lebih hemat?',
    () => 'Menurut saya kuota yang terpantau bikin kerja tidak berhenti di tengah.',
    () => 'Angka di sini jujur saja, tidak ada status karangan.',
    () => 'Provider mana yang paling boros menurutmu, Komandan?',
    () => 'Usulan baru: istirahatkan akun yang penuh, gas yang masih segar.',
    () => 'Mau saya tunjukkan siapa yang paling siap dipakai sekarang?',
    () => 'Saya awasi bahan bakar pasukan dari bagian ini.',
    () => 'Coba bandingkan gratis dan berbayar, mana yang paling untung.',
    (st) => 'Pantauan kuota siap. ' + st.quota + '.',
    () => 'Mau pasang API key biar kuota terbaca nyata?',
    () => 'Ide hemat: tugas ringan ke model gratis, tugas berat ke yang kuat.',
    () => 'Kalau satu akun penuh, failover yang mengambil alih.',
    () => 'Menurut saya cadangan kuota itu wajib, bukan pilihan.',
    () => 'Gimana kalau laporan kuota dikirim otomatis tiap minggu?',
    () => 'Komandan bisa lihat sendiri siapa paling boros di sini.',
    () => 'Kuota aman terkendali, kerja bisa lanjut terus.',
    () => 'Mau saya usulkan provider gratis baru buat dicoba?',
    () => 'Tidak ada status palsu di bagian ini, bro.',
  ],
  automation: [
    (st) => 'Otomasi n8n dibuka, bro. ' + st.automation + '. Alur mana yang mau dijalankan?',
    () => 'Ide saya: kerja yang berulang tiap hari, itu yang pertama diotomasi.',
    () => 'Gimana kalau kita bikin alur baru, dari email langsung jadi ringkasan?',
    () => 'Menurut saya otomasi yang rapi bikin hidup terasa ringan.',
    () => 'Jadwal tiap alur saya jaga, statusnya tampil jujur.',
    () => 'Mau perangkum email, auto-post, atau laporan kuota dulu?',
    () => 'Usulan baru: riset tren harian jalan sendiri tiap pagi.',
    () => 'Pekerjaan apa yang paling capek kalau dikerjakan manual, bro?',
    () => 'Saya suka n8n ini, tangan rajin yang tidak pernah mengeluh.',
    () => 'Coba satu alur kecil dulu, kalau enak baru diperbesar.',
    (st) => 'Alur otomatis siap. ' + st.automation + '.',
    () => 'Mau aktifkan yang ada, atau bikin alur yang benar-benar baru?',
    () => 'Ide balas DM otomatis bisa disiapkan dari sini.',
    () => 'n8n dan AI agent bisa kerja bareng dalam satu alur.',
    () => 'Menurut saya otomasi bagus itu yang tetap bisa diawasi manusia.',
    () => 'Gimana kalau hasil otomasi langsung masuk Catatan dan Tugas?',
    () => 'Komandan tinggal aktifkan yang dibutuhkan saja.',
    () => 'Bagian otomasi aman terkendali, bro.',
    () => 'Mau saya usulkan alur baru buat konten harianmu?',
    () => 'Gas otomasi, biar mesin yang kerja, kita yang mikir.',
  ],
};
let controllerPageTimer = null;
function controllerPageKind(page) {
  if (page === 'agent') return (typeof currentAgent !== 'undefined' && currentAgent === 'n8n') ? 'automation' : 'agents';
  return CONTROLLER_PAGE_LINES[page] ? page : '';
}

/* ---------------- Mesin naskah 202 ucapan (v1.1.93) ----------------
 * Registri persis naskah lengkap user: sambutan 3 + lanjutan
 * 9 + berkala 50 + tujuh kategori kartu masing-masing 20 =
 * 202. Interaktif halaman v1.1.92 tetap dalam kategori
 * halamannya ('halaman-<kind>') lewat mesin yang sama:
 * random terkontrol, riwayat, jeda diam 10 detik. */
const CONTROLLER_SCRIPT = {
  sambutan: CONTROLLER_GREETINGS,
  lanjutan: CONTROLLER_FOLLOWUPS,
  berkala: CONTROLLER_CHATTER,
  group: CONTROLLER_CARD_LINES.group,
  skill: CONTROLLER_CARD_LINES.skill,
  quota: CONTROLLER_CARD_LINES.quota,
  email: CONTROLLER_CARD_LINES.email,
  agents: CONTROLLER_CARD_LINES.agents,
  render: CONTROLLER_CARD_LINES.render,
  automation: CONTROLLER_CARD_LINES.automation,
};
function controllerScriptTotal() {
  return Object.values(CONTROLLER_SCRIPT).reduce((n, lines) => n + lines.length, 0);
}
function controllerScriptLines(cat) {
  if (String(cat || '').startsWith('halaman-')) return CONTROLLER_PAGE_LINES[cat.slice(8)] || [];
  return CONTROLLER_SCRIPT[cat] || [];
}
const CONTROLLER_SCRIPT_BAG_KEY = 'akunhub-ctrl-ucapan-kantong-v1';
const CONTROLLER_SCRIPT_HISTORY_KEY = 'akunhub-ctrl-ucapan-riwayat-v1';
let controllerScriptBags = null; /* {kategori: [indeks tersisa]} persisten */
let controllerScriptHistory = null; /* [{c: kategori, i: indeks, t: waktu}] persisten */
function controllerScriptLoad() {
  if (controllerScriptBags && controllerScriptHistory) return;
  controllerScriptBags = {}; controllerScriptHistory = [];
  try {
    const bags = JSON.parse(localStorage.getItem(CONTROLLER_SCRIPT_BAG_KEY) || '{}');
    if (bags && typeof bags === 'object') {
      for (const [cat, idxs] of Object.entries(bags)) {
        const lines = controllerScriptLines(cat);
        if (lines.length && Array.isArray(idxs)) {
          controllerScriptBags[cat] = [...new Set(idxs.filter((i) => Number.isInteger(i) && i >= 0 && i < lines.length))];
        }
      }
    }
    const hist = JSON.parse(localStorage.getItem(CONTROLLER_SCRIPT_HISTORY_KEY) || '[]');
    if (Array.isArray(hist)) {
      controllerScriptHistory = hist.filter((h) => h && typeof h.c === 'string' && Number.isInteger(h.i)).slice(-1000);
    }
  } catch (e) { controllerScriptBags = {}; controllerScriptHistory = []; }
}
function controllerScriptPersist() {
  try {
    localStorage.setItem(CONTROLLER_SCRIPT_BAG_KEY, JSON.stringify(controllerScriptBags));
    localStorage.setItem(CONTROLLER_SCRIPT_HISTORY_KEY, JSON.stringify(controllerScriptHistory.slice(-1000)));
  } catch (e) {}
}
function controllerScriptLastIndex(cat) {
  for (let i = controllerScriptHistory.length - 1; i >= 0; i -= 1) {
    if (controllerScriptHistory[i].c === cat) return controllerScriptHistory[i].i;
  }
  return -1;
}
function controllerScriptDraw(cat) {
  /* Random terkontrol: acak di dalam kategori, kategori
   * dihabiskan dulu sebelum pengulangan, ucapan yang sama
   * tidak berulang berdekatan (termasuk saat kantong diisi
   * ulang). Kata dalam kalimat tidak pernah diacak/diubah. */
  const lines = controllerScriptLines(cat);
  if (!lines.length) return null;
  controllerScriptLoad();
  if (!controllerScriptBags[cat] || !controllerScriptBags[cat].length) {
    const bag = lines.map((_, i) => i);
    for (let i = bag.length - 1; i > 0; i -= 1) {
      const j = Math.floor(Math.random() * (i + 1));
      [bag[i], bag[j]] = [bag[j], bag[i]];
    }
    const last = controllerScriptLastIndex(cat);
    if (bag.length > 1 && bag[bag.length - 1] === last) {
      [bag[bag.length - 1], bag[0]] = [bag[0], bag[bag.length - 1]];
    }
    controllerScriptBags[cat] = bag;
  }
  const idx = controllerScriptBags[cat].pop();
  controllerScriptHistory.push({ c: cat, i: idx, t: Date.now() });
  if (controllerScriptHistory.length > 1000) controllerScriptHistory = controllerScriptHistory.slice(-1000);
  controllerScriptPersist();
  const entry = lines[idx];
  /* Status dinamis: placeholder diganti status asli dari
   * controllerCardStats(); kata "(status)" tidak pernah
   * dibacakan harfiah dan angka tidak dikarang. */
  const text = typeof entry === 'function' ? entry(controllerCardStats()) : String(entry);
  return { cat, idx, text };
}
function controllerScriptGestureFor(cat, text) {
  /* Gerakan mengikuti makna ucapan: sambutan menyapa,
   * pertanyaan kepala berpikir/bertanya, ide/usulan baru
   * gaya ide, penawaran mempersilakan (tangan terbuka),
   * keberhasilan positif, penjelasan tangan menjelaskan
   * saat bicara, menunggu kembali idle halus. */
  const t = String(text || '');
  if (cat === 'sambutan') return { emotion: 'happy', arms: true, jump: true };
  if (/(\bide\b|\bgagasan\b|\busulan\b|gimana kalau|coba (pikir|lempar|tema|ajukan|satu|bandingkan|perbarui|buat|bikin))/i.test(t)) return { emotion: 'idea', arms: false };
  if (/^(mau|ada tugas|ada video|lanjut proyek|atau lu)/i.test(t)) return { emotion: 'idle', arms: true };
  if (t.includes('?')) return { emotion: 'thinking', arms: false };
  if (/(berhasil|sukses|selamat|mantap|siap & aktif|sistem hijau|aman terkendali|siap gas|gas otomasi)/i.test(t)) return { emotion: 'happy', arms: true };
  return { emotion: 'idle', arms: false }; /* penjelasan: gestur explain saat bicara */
}
function controllerScriptSpeak(cat, onDone) {
  if (!controllerVoice.on || !('speechSynthesis' in window)) { if (onDone) onDone(); return ''; }
  const drawn = controllerScriptDraw(cat);
  if (!drawn) { if (onDone) onDone(); return ''; }
  const gesture = controllerScriptGestureFor(cat, drawn.text);
  if (gesture.arms) controllerRaiseArms(3800);
  if (gesture.jump) controllerJump(1500);
  /* v1.1.94: sambutan = klipnya yang ngomong (tanpa TTS
   * dobel); lanjutan/berkala/kartu/halaman tetap TTS. */
  if (cat === 'sambutan'
    && controllerPlayGreetingClip(drawn.idx, drawn.text, onDone, gesture.emotion)) {
    return drawn.text;
  }
  controllerSpeak(drawn.text, onDone, { emotion: gesture.emotion });
  return drawn.text;
}
function controllerScriptPauseRemaining() {
  /* Sisa jeda diam 10 detik dihitung dari audio benar-benar
   * selesai (lastEndedAt), bukan dari awal audio. */
  if (!controllerVoice.lastEndedAt) return 0;
  return Math.max(0, CONTROLLER_SCRIPT_PAUSE_MS - (Date.now() - controllerVoice.lastEndedAt));
}
function controllerScriptSchedule(fn, delayMs) {
  controllerScriptCancelPending();
  controllerScriptNextAt = Date.now() + delayMs;
  controllerScriptTimer = setTimeout(() => {
    controllerScriptTimer = null; controllerScriptNextAt = 0; fn();
  }, delayMs);
}
function controllerScriptCancelPending() {
  if (controllerScriptTimer) clearTimeout(controllerScriptTimer);
  controllerScriptTimer = null; controllerScriptNextAt = 0;
}
function controllerAmbientSpeak(stage) {
  /* Alur Pengendali Pusat: sambutan (satu giliran utuh) ->
   * diam 10 detik -> lanjutan (satu giliran utuh) -> diam
   * 10 detik -> berkala, seterusnya satu-satu. Selama jeda
   * robot tetap terlihat idle halus, tidak bicara apa pun. */
  if (!controllerAmbientActive()) {
    if (controllerAmbientBusy()) controllerAmbientScheduleNext(stage);
    return;
  }
  if (controllerVoice.speaking) {
    controllerScriptSchedule(() => controllerAmbientSpeak(stage), 1000);
    return;
  }
  const wait = controllerScriptPauseRemaining();
  if (wait > 0) { controllerScriptSchedule(() => controllerAmbientSpeak(stage), wait); return; }
  controllerScriptSpeak(stage, () => controllerAmbientScheduleNext(stage === 'sambutan' ? 'lanjutan' : 'berkala'));
}
function controllerAmbientScheduleNext(stage) {
  controllerScriptSchedule(() => {
    if (controllerAmbientActive()) controllerAmbientSpeak(stage);
    else if (controllerAmbientBusy()) controllerAmbientScheduleNext(stage);
    /* halaman ditutup / tab lain / suara mati: berhenti */
  }, CONTROLLER_SCRIPT_PAUSE_MS);
}
function controllerAmbientResume() {
  /* Kembali ke tab Pusat / suara dinyalakan lagi: lanjut
   * berkala sesudah jeda diam 10 detik dari ucapan terakhir. */
  if (controllerAmbientActive() || controllerAmbientBusy()) controllerAmbientScheduleNext('berkala');
}
function controllerPageSpeakSoon(page) {
  const kind = controllerPageKind(page);
  if (!kind) return;
  if (controllerPageTimer) clearTimeout(controllerPageTimer);
  const attempt = () => {
    controllerPageTimer = null;
    if (controllerPageKind(typeof homePage !== 'undefined' ? homePage : '') !== kind) return;
    if (!controllerVoice.on || controllerState.running || controllerState.phone || controllerState.listening) return;
    if (Date.now() - controllerCardSpokeAt < 3000) return; /* klik kartu barusan sudah bicara topiknya */
    /* Jeda diam 10 detik berlaku juga antarucapan halaman:
     * tunggu sisa jeda, lalu bicara topik halaman ini. */
    const wait = controllerVoice.speaking ? 1000 : controllerScriptPauseRemaining();
    if (wait > 0) { controllerPageTimer = setTimeout(attempt, wait); return; }
    controllerScriptSpeak('halaman-' + kind);
  };
  controllerPageTimer = setTimeout(attempt, 650);
}

function controllerNodeHTML(kind, icon, title, sub, page) {
  return '<button type="button" class="ctrl-node ctrl-node-' + kind + '" data-ctrl-act="goto" data-page="' + esc(page) + '" data-kind="' + esc(kind) + '"'
    + ' title="Buka ' + esc(title) + '"><span class="ctrl-node-ico" aria-hidden="true">' + icon + '</span>'
    + '<span class="ctrl-node-text"><b>' + esc(title) + '</b><span>' + esc(sub) + '</span></span></button>';
}
const CONTROLLER_ICONS = {
  group: '<svg viewBox="0 0 24 24"><circle cx="9" cy="8" r="3.2"/><path d="M3.5 19c.6-3 2.8-4.5 5.5-4.5S13.9 16 14.5 19"/><circle cx="17" cy="9" r="2.6"/><path d="M15.5 14.6c2.4.1 4.4 1.5 5 4.4"/></svg>',
  /* v1.1.84: ikon robot kartu AI Agent kayak gambar
   * referensi: robot kecil cyan berantena badan utuh,
   * bukan crop wajah lingkar. */
  agents: '<svg class="ctrl-agent-robot" viewBox="0 0 48 48" aria-hidden="true"><circle cx="24" cy="5" r="3" fill="#22d3ee"/><path d="M24 8v5" stroke="#22d3ee" stroke-width="2.4" stroke-linecap="round"/><rect x="7" y="19" width="5" height="9" rx="2.5" fill="#0e7490"/><rect x="36" y="19" width="5" height="9" rx="2.5" fill="#0e7490"/><rect x="11" y="12" width="26" height="20" rx="8" fill="none" stroke="#22d3ee" stroke-width="2.6"/><circle cx="19" cy="21" r="2.6" fill="#67e8f9"/><circle cx="29" cy="21" r="2.6" fill="#67e8f9"/><path d="M19 27.5c1.6 1.4 8.4 1.4 10 0" fill="none" stroke="#67e8f9" stroke-width="2.2" stroke-linecap="round"/><path d="M14 38c1-3.4 5-5 10-5s9 1.6 10 5l1.2 6H12.8z" fill="none" stroke="#22d3ee" stroke-width="2.6" stroke-linejoin="round"/><circle cx="24" cy="39.5" r="2.2" fill="#67e8f9"/><path d="M13.5 36 8 41M34.5 36 40 41" stroke="#22d3ee" stroke-width="2.6" stroke-linecap="round"/></svg>',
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
  /* v1.1.82 amend (user 08:16: tulisan AI Pengendali masih
   * buram, bisa ultra HD?): video/idle di-crop TANPA area
   * tulisan (crop x340-740 y150-350, kanvas 440x320, robot
   * proporsi normal tidak gepeng, tanpa kartu dari video,
   * lingkar + cahaya persis video user), lalu tulisan yang sama persis ditampilkan sebagai
   * teks HTML di bawah robot — tajam ultra di ukuran berapa
   * pun karena bukan piksel video. Tidak ada tulisan dobel:
   * aset video/idle sudah tidak memuat tulisan lama. */
  /* v1.1.85 (user: sekitar robot kayak video ditempel,
   * harus nyatu kayak video): robot BUKAN lagi crop
   * tempelan di tengah. Video user jadi LATAR PANGGUNG
   * PENUH satu frame (controllerBgHTML), kartu/kotak
   * perintah/status asli menimpa persis posisi di video.
   * Di sini tinggal tulisan tajam tanpa versi menimpa
   * area tulisan lama (sudah dihapus dari aset). */
  return '<span class="ctrl-robot-title"><b>AI Pengendali</b><span>— Siap &amp; Aktif —</span></span>';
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
function controllerBgHTML() {
  /* v1.1.85: latar panggung penuh satu frame video user
   * (1920x1080 upscale tajam+terang, tulisan lama +
   * header/judul bawaan dihapus dari aset). Jalan hanya
   * saat bicara, frame idle diam saat tidak bicara. */
  return '<span class="ctrl-bg" aria-hidden="true">'
    + '<video class="ctrl-robot-video" src="assets/controller-robot.mp4" poster="assets/controller-robot-idle.png"'
    + ' muted loop playsinline preload="metadata"></video>'
    + '<img class="ctrl-robot-idle show" src="assets/controller-robot-idle.png" alt="" />'
    /* v1.1.94: klip sambutan (suara dari klip) tampil di
     * tengah saat sambutan, fade elips menyatu latar. */
    + '<video class="ctrl-greet-video" playsinline preload="none"></video>'
    + '</span>';
}
function controllerHeaderHTML() {
  const tabs = [['pusat', 'Pengendali Pusat'], ['analitik', 'Analitik'], ['riwayat', 'Riwayat'], ['pengaturan', 'Pengaturan']];
  return '<header class="ctrl-topbar">'
    + '<button type="button" class="ctrl-brand" data-ctrl-act="goto" data-page="dashboard" title="Ke Dashboard">'
    + '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2.5 20 7v10l-8 4.5L4 17V7z"/><path d="M12 7.5 16 9.8v4.4L12 16.5 8 14.2V9.8z"/></svg><b>AkunHub</b></button>'
    + '<nav class="ctrl-tabs" aria-label="Tab Pengendali">' + tabs.map(([id, label]) =>
      '<button type="button" class="ctrl-tab' + (controllerState.tab === id ? ' active' : '') + '" data-ctrl-act="tab" data-tab="' + id + '">' + label + '</button>').join('') + '</nav>'
    /* v1.1.87 (user 10:02-10:05): Admin, lonceng, avatar A
     * dihilangkan. Tombol suara tetap (semua tombol aktif). */
    + '<div class="ctrl-top-right"><button type="button" class="ctrl-voice-btn' + (controllerVoice.on ? ' on' : '') + '" data-ctrl-act="voice" title="Suara pengendali ' + (controllerVoice.on ? 'nyala' : 'mati') + '">' + (controllerVoice.on ? '🔊' : '🔇') + '</button></div></header>';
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
    + row('Suara pengendali', 'Robot bicara Bahasa Indonesia suara cowok saat perintah diterima, selesai, atau gagal. Video robot hanya bergerak saat bicara; diam saat tidak bicara.',
      '<button type="button" class="prov-btn' + (controllerVoice.on ? ' primary' : '') + '" data-ctrl-act="voice">' + (controllerVoice.on ? '🔊 ON' : '🔇 OFF') + '</button>')
    + row('Pilih suara robot', (function () {
        const list = controllerVoiceList(); const cur = controllerPickVoice();
        if (!list.length) return 'Belum ada suara terdeteksi di Windows ini. Suara persis video tidak bisa dijanjikan — yang dipakai suara cowok Indonesia terdekat yang terinstal.';
        return 'Sedang dipakai: ' + (cur ? cur.name + ' (' + cur.lang + ')' : '-') + '. Semua ucapan memakai satu suara cowok Indonesia yang sama, disetel mendekati suara klip sambutan terakhir; pilihan suara perempuan/bahasa lain tidak dipakai supaya suaranya tidak beda-beda. Ini pendekatan setelan, bukan kloning suara persis.';
      })(),
      (function () {
        const list = controllerVoiceList(); const saved = controllerSavedVoiceName();
        const cur = controllerPickVoice();
        const opts = '<option value="">Otomatis — cowok Indonesia terbaik</option>'
          + list.map((v) => '<option value="' + esc(v.name) + '"' + ((saved ? saved === v.name : cur && cur.name === v.name && !saved) ? ' selected' : '') + '>'
            + esc(v.name) + ' (' + esc(v.lang || '') + ')</option>').join('');
        return '<select id="ctrlVoiceSelect" aria-label="Pilih suara robot">' + opts + '</select>'
          + '<button type="button" class="prov-btn" data-ctrl-act="voice-test">Tes Suara</button>';
      })())
    + row('Kuota / API key', 'Sisa kuota provider hanya terbaca dengan API key. Setting-nya di Providers dan Endpoint.',
      '<button type="button" class="prov-btn" data-ctrl-act="goto" data-page="providers">Providers</button>'
      + '<button type="button" class="prov-btn" data-ctrl-act="goto" data-page="endpoint">Endpoint</button>')
    + row('Skill', 'Pusat Skill belum terpasang. Prompt tersimpan dikelola di Prompt Library.',
      '<button type="button" class="prov-btn" data-ctrl-act="goto" data-page="prompts">Prompt Library</button>')
    + '<div class="media-row-actions"><button type="button" class="prov-btn primary" data-ctrl-act="goto" data-page="settings">Buka Pengaturan lengkap</button></div></section>';
}
function renderControllerPage() {
  /* v1.1.82 ringan: membuka Pengendali TIDAK lagi memanaskan semua tab AI di latar (berat); kesiapan dicek otomatis saat perintah benar-benar dikirim. */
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
    + '<span class="ctrl-light-wave" aria-hidden="true"><i></i><i></i><i></i></span>' /* v1.1.92 cahaya membesar keluar dari lingkar */
    + controllerNodeHTML('group', CONTROLLER_ICONS.group, 'Group Room', stats.group, 'group')
    + controllerNodeHTML('skill', CONTROLLER_ICONS.skill, 'Skill', stats.skill, 'prompts')
    + controllerNodeHTML('quota', CONTROLLER_ICONS.quota, 'Kuota', stats.quota, 'quota')
    + controllerNodeHTML('email', CONTROLLER_ICONS.email, 'Email', stats.email, 'email')
    + '<div class="ctrl-center"><div class="ctrl-ring ctrl-ring-video">'
    + '<span class="ctrl-robot">' + controllerRobotSVG() + '</span>'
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
  el.innerHTML = '<div class="ctrl-page' + (controllerState.tab === 'pusat' ? ' ctrl-pusat' : '') + ' ctrl-emo-' + controllerState.emotion + (controllerVoice.speaking ? ' ctrl-speaking' : '') + (controllerState.running ? ' ctrl-running' : '') + (controllerState.armsUp ? ' ctrl-arms-up' : '') + (controllerState.jumping ? ' ctrl-jumping' : '') + (document.hidden ? ' ctrl-paused' : '') + '">'
    + (controllerState.tab === 'pusat' ? controllerBgHTML() : '')
    + controllerHeaderHTML()
    + '<div class="ctrl-head"><div><span class="ctrl-dots" aria-hidden="true"><i></i><i></i><i></i></span>'
    + '<h2>Pengendali Pusat</h2>'
    + '<p>Pusat kendali AI — pantau, atur, dan jalankan otomatisasi dari satu tempat</p></div>'
    + '</div>' /* v1.1.87: tulisan Server/Pengendali Online dihilangkan (user 10:02-10:05) */
    + body
    + '<footer class="ctrl-footer"><span>Total tugas: ' + (controllerRuns || []).length
    + ' • Sedang berjalan: ' + (controllerState.running ? 1 : 0) + ' • Selesai hari ini: ' + doneToday + '</span>'
    + '<span>Kuota: tidak terbaca tanpa API key</span>'
    + '<span>Langkah selesai: ' + stepsDone + '/' + stepsTotal + '</span></footer>'
    + '</div>';
  bindCustomLogoFallbacks();
  controllerSyncRobotVideo(); /* idle diam; jalan hanya saat bicara */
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
  step.note = 'Menyiapkan ' + ai.length + ' akun AI sebelum kirim…';
  controllerRefreshSteps();
  if (typeof groupEnsureReadiness === 'function') await groupEnsureReadiness(ai); else if (typeof groupCheckReadiness === 'function') await groupCheckReadiness(ai, true);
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
  }, 500); /* v1.1.82 ringan: watcher parsial 500ms, tetap mengalir */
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
    const kind = el.dataset.kind || '';
    if (kind && CONTROLLER_CARD_LINES[kind]) {
      controllerCardSpeak(kind); /* robot ngomong tentang kartu itu */
      setTimeout(() => {
        if (page === 'agent-n8n') showAgentHub('n8n');
        else showHomePage(page);
      }, controllerVoice.on ? 1100 : 0);
      return;
    }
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
  if (act === 'voice') { controllerSetVoice(!controllerVoice.on); if (controllerVoice.on) controllerSpeak('Suara pengendali nyala. Saya siap menjawab.', () => controllerAmbientResume()); renderControllerPage(); return; }
  if (act === 'voice-test') { if (!controllerVoice.on) controllerSetVoice(true); controllerSpeak('Halo bro, ini suara pengendali. Semua AI siap, tinggal perintah.'); return; }
  if (act === 'tab') { controllerState.tab = el.dataset.tab || 'pusat'; renderControllerPage(); if (controllerState.tab === 'pusat') controllerAmbientResume(); else { controllerStopGreetingClip(); controllerScriptCancelPending(); } return; }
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
  controllerSyncRobotVideo();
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
  if (e.target.id === 'ctrlVoiceSelect') {
    try {
      if (e.target.value) localStorage.setItem('akunhub-ctrl-voice-name', e.target.value);
      else localStorage.removeItem('akunhub-ctrl-voice-name');
    } catch (err) {}
    controllerPickVoice();
    if (!controllerVoice.on) controllerSetVoice(true);
    controllerSpeak('Halo bro, ini suara yang kamu pilih.');
    renderControllerPage();
  }
});
document.addEventListener('keydown', (e) => {
  if (e.key !== 'Enter' || e.target.id !== 'ctrlInput') return;
  e.preventDefault();
  controllerState.text = e.target.value;
  controllerRun();
});
