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

const controllerState = { text: '', mode: 'semua', running: false, runId: '', tab: 'pusat', convo: [], listening: false, emotion: 'idle', armsUp: false, jumping: false, phone: false,
  /* v1.5.20 Telepon Pengendali satu menu (Bicara + Telepon jadi
   * satu panel kanan): panel terbuka, AI pilihan user untuk
   * menjawab (id peserta Group Room, '' = otomatis failover),
   * tersimpan supaya pilihan tidak hilang tutup-buka aplikasi. */
  phonePanel: false,
  phoneAi: (() => { try { return localStorage.getItem('akunhub-ctrl-phone-ai') || ''; } catch (e) { return ''; } })() }; /* v1.1.72 emosi + tangan */ /* v1.1.67: tab Pengendali/Analitik/Riwayat/Pengaturan */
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
  return false; /* v1.3.0 audio asli video, ucapan bundel/TTS tidak menimpa */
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
      greetVideo.muted = true; greetVideo.volume = 0; greetVideo.playbackRate = 1; /* v1.1.99 klip tanpa suara */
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
/* v1.2.0 KOREKSI SUARA (user 2026-12-14: suara yang
 * dipakai malah yang tidak dia mau; yang dia mau suara
 * di video targetnya, kunci untuk keseluruhan):
 * analisis YIN rekaman user — suara TARGET F0 median
 * ~235 Hz, centroid ~1230 Hz, terang/muda, bicara
 * aktif ~3,9 dtk; suara v1.1.99 yang DITOLAK user F0
 * median ~138 Hz, centroid ~890 Hz, dalam/rendah.
 * Kesalahan lama: pitch 0,95 di atas suara cowok
 * Windows yang dasarnya rendah menghasilkan suara
 * dalam ~138 Hz itu, jauh dari target. Pitch dinaikkan
 * ke 1,5 (estimasi linear F0 ~138x1,5/0,95 = ~219 Hz,
 * dekat target 235 Hz) dan rate 1,02 mengikuti tempo
 * target yang lincah. Ini pendekatan setelan mendekati
 * karakter target, bukan kloning suara persis —
 * timbre tetap suara Windows terinstal, dan bunyi
 * aslinya tetap perlu didengar user di PC-nya. */
const CONTROLLER_VOICE_PROFILE = { pitch: 1.5, rate: 1.02 };
function controllerPickVoice() {
  /* v1.2.0: KESELURUHAN suara dikunci ke suara target
   * user — pilihan tersimpan diabaikan total supaya
   * tidak ada suara lain yang bisa menyelinap. Urutan
   * tetap: Andika, lalu Ardi, lalu cowok Indonesia
   * lain; satu suara yang sama terus untuk semua
   * ucapan di dalam dan luar Central Controller. */
  const voices = controllerVoiceList();
  if (!voices.length) { controllerVoice.voiceName = ''; return null; }
  const female = /(gadis|siti|damayanti|female|wanita|perempuan|zira|aria|sara)/i;
  const idMale = voices.filter((v) => /^id/i.test(v.lang || '') && !female.test(v.name));
  const pick = idMale.find((v) => /andika/i.test(v.name))
    || idMale.find((v) => /ardi/i.test(v.name))
    || idMale.find((v) => /(male|laki|pria)/i.test(v.name))
    || idMale[0] || voices[0] || null;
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
  if ('speechSynthesis' in window) window.speechSynthesis.cancel(); /* TTS sambutan ikut berhenti */
  controllerStopFixedAudio(); /* audio bundel sambutan ikut berhenti */
  controllerVoice.lastEndedAt = Date.now();
  controllerSetSpeaking(false);
  const cb = controllerGreetingClip.onDone;
  controllerGreetingClip.onDone = null;
  if (cb) cb();
}
/* v1.2.0 SUARA COWOK TERKUNCI (keputusan user: pakai
 * suara cowok tes pilihannya untuk keseluruhan):
 * SEMUA ucapan tetap — naskah 202 + saran menu 900 +
 * frasa tetap — digenerate dengan suara itu dan
 * dibundel satu berkas opus + indeks waktu
 * (renderer/voice-index.js, assets/controller-voice.opus).
 * Sambutan/naskah/saran/klik kartu memutar audio bundel
 * ini, BUKAN TTS Windows. Perintah bebas dinamis tetap
 * TTS Windows profil mendekati (pitch 1,5 rate 1,02) —
 * jujur, itu pendekatan, bukan suara yang sama persis.
 * Ucapan kartu: audio kalimat dasar tanpa angka status
 * live (angka asli tetap tampil di kartu). */
const controllerFixedAudio = { el: null, timer: null, playing: false, onDone: null, cat: '', idx: -1 };
function controllerStopFixedAudio() {
  if (!controllerFixedAudio.playing && !controllerFixedAudio.el) return;
  controllerFixedAudio.playing = false;
  if (controllerFixedAudio.timer) clearTimeout(controllerFixedAudio.timer);
  controllerFixedAudio.timer = null;
  if (controllerFixedAudio.el) controllerFixedAudio.el.pause();
  if (!controllerGreetingClip.playing) controllerSetSpeaking(false);
  const cb = controllerFixedAudio.onDone; controllerFixedAudio.onDone = null;
  if (cb) cb();
}
function controllerPlayFixed(cat, idx, text, onDone, emotion) {
  const index = (typeof window !== 'undefined' && window.CONTROLLER_VOICE_INDEX) || null;
  const seg = index && index[cat] && index[cat][idx];
  if (!seg || !controllerVoice.on) return false;
  if ('speechSynthesis' in window) window.speechSynthesis.cancel();
  controllerStopFixedAudio();
  if (!controllerFixedAudio.el) {
    controllerFixedAudio.el = new Audio('assets/controller-voice.opus');
    controllerFixedAudio.el.preload = 'auto';
  }
  const el = controllerFixedAudio.el;
  controllerVoice.lastText = String(text || '');
  if (emotion) controllerSetEmotion(emotion, 4200);
  controllerFixedAudio.playing = true;
  const token = {}; controllerFixedAudio.token = token;
  controllerFixedAudio.cat = cat; controllerFixedAudio.idx = idx;
  controllerFixedAudio.onDone = onDone || null;
  let finished = false;
  const finish = () => {
    if (finished) return; finished = true;
    controllerFixedAudio.playing = false;
    if (controllerFixedAudio.timer) clearTimeout(controllerFixedAudio.timer);
    controllerFixedAudio.timer = null;
    el.pause();
    if (!controllerGreetingClip.playing) { controllerVoice.lastEndedAt = Date.now(); controllerSetSpeaking(false); }
    const cb = controllerFixedAudio.onDone; controllerFixedAudio.onDone = null;
    if (cb) cb();
  };
  controllerSetSpeaking(true);
  const startPlay = () => {
    try { el.currentTime = seg[0]; } catch (e) {}
    const p = el.play();
    if (p && p.catch) p.catch(() => { /* autoplay ditolak: jatuh ke TTS profil mendekati; play() yang terputus pause/disela BUKAN kegagalan */ if (!finished && controllerFixedAudio.token === token && controllerFixedAudio.playing) { finished = true; controllerFixedAudio.playing = false; const cb = controllerFixedAudio.onDone; controllerFixedAudio.onDone = null; controllerSpeak(text, cb, { emotion }); } });
  };
  if (el.readyState >= 1) startPlay();
  else { el.addEventListener('loadedmetadata', startPlay, { once: true }); el.load(); }
  /* Berhenti tepat di akhir segmen; jeda diam 10 detik
   * dihitung dari audio ini selesai (lastEndedAt). */
  controllerFixedAudio.timer = setTimeout(finish, Math.round(seg[1] * 1000) + 200);
  return true;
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
    /* TTS sambutan sudah jalan bersama klip; rantai lanjut
     * sesudah jeda dari sekarang, tanpa ucapan dobel. */
    controllerVoice.lastEndedAt = Date.now();
    if (cb) cb();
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
  greetVideo.muted = true; greetVideo.volume = 0; greetVideo.playbackRate = 1; /* v1.1.99 klip tanpa suara */
  try { greetVideo.currentTime = 0; } catch (e) {}
  controllerSetSpeaking(true);
  /* v1.1.99 KUNCI SATU SUARA (user: suara masih ganti2,
   * pakai suara video terakhir untuk keseluruhan, kunci):
   * trek audio klip sambutan dibuang dari berkas dan klip
   * selalu muted — gerakan klip tetap jalan, sambutan
   * diucapkan TTS profil tunggal yang sama seperti semua
   * ucapan lain. v1.2.0 target suara = suara di video
   * target user (F0 median terukur ~235 Hz, centroid
   * ~1230 Hz), BUKAN suara dalam v1.1.99 (~138 Hz)
   * yang ditolak user; disetel lewat
   * CONTROLLER_VOICE_PROFILE pitch 1,5 rate 1,02.
   * Rantai jeda 10 detik tetap dari klip selesai.
   * v1.2.0: sambutan diucapkan audio bundel suara cowok
   * terkunci bersama gerakan klip; TTS hanya cadangan
   * bila audio bundel gagal. */
  if (!controllerPlayFixed('sambutan', idx, text, null, emotion)) {
    controllerSpeak(text, null, { emotion, fromGreetingClip: true });
  }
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
  if (controllerGreetingClip.playing && !(opts && opts.fromGreetingClip)) controllerStopGreetingClip();
  else if (controllerFixedAudio.playing) controllerStopFixedAudio(); /* tidak ada dua suara bersamaan */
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
    /* v1.2.0: satu profil suara terkunci sama untuk
     * semua ucapan, mendekati suara target user (lihat
     * CONTROLLER_VOICE_PROFILE). */
    u.lang = 'id-ID'; u.pitch = CONTROLLER_VOICE_PROFILE.pitch; u.rate = CONTROLLER_VOICE_PROFILE.rate; u.volume = 1;
    const v = controllerPickVoice(); if (v) u.voice = v;
    /* Mulut bergerak sejak suara antre (bukan menunggu onstart
     * yang di sebagian Windows tidak pernah datang), berhenti
     * di onend/onerror atau batas waktu perkiraan durasi. */
    controllerSetSpeaking(true);
    if (controllerVoice.timer) clearTimeout(controllerVoice.timer);
    let finished = false;
    const done = () => { if (finished) return; finished = true; if (controllerVoice.timer) clearTimeout(controllerVoice.timer); if (!controllerGreetingClip.playing) { controllerVoice.lastEndedAt = Date.now(); controllerSetSpeaking(false); } if (onDone) onDone(); };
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
    controllerStopFixedAudio();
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
    (st) => 'Provider tanpa biaya dan berbayar semua terpantau. ' + st.quota + '',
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

/* v1.1.98 SARAN TIAP BUKA MENU (user 2026-12-14: suara
 * di luar Central Controller boleh sering keluar, tapi
 * harus sama suaranya dengan Central Controller terbaru;
 * tiap buka menu kasih 1 saran/ide menarik random, list
 * sebanyak-banyaknya biar ganti-ganti, masing-masing menu
 * simpan 100 saran, tiap buka 1 saran saja).
 * Sembilan menu utama x 100 saran = 900 saran Bahasa
 * Indonesia yang bisa langsung dikerjakan (ide, usulan
 * buat sesuatu baru, pertanyaan memancing). Saran ini
 * MENGGANTIKAN ucapan buka halaman v1.1.92 (20/halaman)
 * supaya tidak dobel: tiap buka menu tepat 1 saran.
 * Random terkontrol lewat mesin yang sama: kantong per
 * menu dihabiskan dulu sebelum ulang, tidak berulang
 * berdekatan, riwayat tersimpan persisten. Suara lewat
 * controllerSpeak yang sama: satu profil terkunci
 * v1.2.0 (pitch 1,5 rate 1,02, cowok Indonesia, eai
 * menyatu) mendekati suara target user.
 * Jeda diam 10 detik antarucapan tetap dihormati, suara
 * OFF tidak bicara. Pengendali: sambutan klip -> diam
 * 10 detik -> 1 saran pengendali -> diam 10 detik ->
 * lanjutan -> berkala (naskah 202 tetap utuh). */
const CONTROLLER_MENU_IDEAS = {
  pengendali: [
    "Ide: ketik satu perintah, biar saya bagi jadi riset tren di Group Room, skrip di catatan, lalu render video pendeknya.",
    "Gimana kalau hari ini kita buat rencana konten 7 hari sekaligus, dari ide sampai jadwal postingnya?",
    "Coba suruh saya: buatkan 10 hook video tentang pasar pagi, pilih 3 terbaik, lalu siapkan prompt render-nya.",
    "Usulan: satu perintah untuk merangkum email penting hari ini dan mengubahnya jadi daftar tugas yang jelas.",
    "Mau saya siapkan alur n8n yang tiap pagi mengumpulkan tren, merangkumnya, lalu mengirim ringkasannya ke catatan?",
    "Ide: perintah singkat saja, misalnya \"bedah ide bisnis ini\", nanti saya bagi ke AI riset, AI keuangan, dan AI pemasaran.",
    "Gimana kalau kita ubah satu topik jadi paket lengkap: skrip, caption, thumbnail, dan jadwal tayang?",
    "Coba minta saya membuat kalender belajar 30 hari, lalu tiap hari saya ingatkan lewat tugas harian.",
    "Usulan: suruh saya bandingkan tiga ide produk digital, hitung modal dan risikonya, lalu rekomendasikan satu.",
    "Ide: satu kotak perintah ini bisa jadi manajer proyek: pecah target besar jadi langkah kecil per hari.",
    "Gimana kalau kita audit semua akun AI dan tandai mana yang paling cocok untuk video, tulisan, dan riset?",
    "Coba perintah: \"buat skrip 60 detik, versi lucu dan versi serius\", biar Group Room yang mengadu hasilnya.",
    "Usulan: minta saya susun daftar belanja hemat seminggu dari menu masakan yang disiapkan AI dapur.",
    "Ide: ubah catatan suara atau teks acak jadi rencana kerja rapi dengan prioritas dan tenggat.",
    "Gimana kalau kita buat seri video edukasi 5 episode, saya siapkan outline dan prompt gambarnya sekaligus?",
    "Coba suruh saya memantau topik favoritmu dan membuat ringkasan tren tiap Senin pagi lewat n8n.",
    "Usulan: satu perintah untuk menyiapkan bahan presentasi: poin utama, contoh, dan pertanyaan antisipasi.",
    "Ide: minta saya buat 20 judul video yang memancing klik tanpa clickbait menipu.",
    "Gimana kalau kita rancang otomasi balas DM yang sopan, tapi tetap kamu setujui sebelum terkirim?",
    "Coba perintah gabungan: riset kompetitor di Group Room, simpulkan di catatan, lalu buat ide konten balasannya.",
    "Usulan: suruh saya membuat rencana menabung 90 hari yang realistis dari penghasilan dan pengeluaranmu.",
    "Ide: ketik \"siapkan hari produktif\", saya susun jadwal, tugas terpenting, dan waktu istirahatnya.",
    "Gimana kalau satu ide cerita kita kembangkan jadi naskah, storyboard, dan daftar prompt render per adegan?",
    "Coba minta saya terjemahkan satu konten jadi tiga bahasa untuk menjangkau penonton baru.",
    "Usulan: buat sistem arsip ide, tiap ide masuk langsung dikategorikan: video, bisnis, belajar, atau rumah.",
    "Ide: suruh saya siapkan pertanyaan wawancara untuk narasumber, lalu buat versi caption promosinya.",
    "Gimana kalau kita buat tantangan 14 hari posting konsisten, saya yang siapkan tema hariannya?",
    "Coba perintah: \"cek email, ambil yang mendesak, buat draf balasannya\", kamu tinggal setujui.",
    "Usulan: minta saya buat peta belajar bahasa Inggris dari nol dengan latihan 15 menit per hari.",
    "Ide: satu perintah untuk mengubah artikel panjang jadi thread, carousel, dan skrip video pendek.",
    "Gimana kalau kita hitung ulang harga jual produkmu supaya margin sehat dan tetap laku?",
    "Coba suruh saya membuat daftar pertanyaan riset pasar sebelum kamu meluncurkan produk baru.",
    "Usulan: siapkan template laporan mingguan otomatis dari catatan tugas yang sudah selesai.",
    "Ide: minta saya rancang rutinitas pagi ringan yang menyehatkan dan tidak mengganggu jadwal kerja.",
    "Gimana kalau kita buat bank hook 100 kalimat pembuka untuk semua niche kontenmu?",
    "Coba perintah berantai: cari tren, buat skrip, render klip, lalu simpan caption-nya di catatan.",
    "Usulan: suruh saya bedah channel kompetitor dan temukan celah topik yang belum mereka garap.",
    "Ide: ubah satu foto produk jadi lima gaya promosi berbeda untuk diuji mana paling menarik.",
    "Gimana kalau kita siapkan rencana cadangan saat satu AI kehabisan kuota, biar kerja tidak berhenti?",
    "Coba minta saya susun silabus mini untuk mengajarkan keahlianmu jadi kelas online.",
    "Usulan: satu perintah untuk membuat checklist persiapan live streaming dari alat sampai naskah pembuka.",
    "Ide: suruh saya buat simulasi tanya jawab pelanggan yang cerewet, untuk melatih balasan admin.",
    "Gimana kalau kita rapikan folder proyek dan beri nama file yang konsisten lewat daftar tugas?",
    "Coba perintah: \"buatkan menu sehat seminggu plus daftar belanjanya\", lalu kirim ke catatan.",
    "Usulan: minta saya rancang seri konten tanya jawab dari pertanyaan pengikut yang paling sering muncul.",
    "Ide: ketik target bulan ini, saya pecah jadi target mingguan dan tugas harian yang terukur.",
    "Gimana kalau kita buat n8n pengingat tagihan dan jadwal penting supaya tidak ada yang terlewat?",
    "Coba suruh saya menulis ulang bio profilmu dalam tiga gaya: profesional, santai, dan berani.",
    "Usulan: satu perintah untuk menyiapkan riset liburan hemat: rute, estimasi biaya, dan daftar bawaan.",
    "Ide: minta saya buat rencana renovasi sudut kerja dengan anggaran bertahap yang masuk akal.",
    "Gimana kalau kita ubah pengalamanmu jadi e-book mini, saya bantu outline dan bab pertamanya?",
    "Coba perintah: \"audit judul video terakhirku\", biar AI memberi skor dan usulan perbaikan.",
    "Usulan: suruh saya siapkan kalender promosi sebulan untuk produkmu tanpa terasa memaksa.",
    "Ide: satu kotak ini bisa memicu rapat Group Room, lalu hasilnya langsung jadi tugas untukmu.",
    "Gimana kalau kita buat daftar 30 ide konten dari satu keahlian yang paling kamu kuasai?",
    "Coba minta saya menyusun rencana latihan fisik ringan di rumah, 20 menit, tanpa alat.",
    "Usulan: ketik \"rapikan keuangan minggu ini\", saya kelompokkan pengeluaran dan cari kebocorannya.",
    "Ide: suruh saya buat skrip podcast 10 menit lengkap dengan pertanyaan pemantik diskusi.",
    "Gimana kalau kita siapkan versi teks, audio, dan video dari satu materi yang sama?",
    "Coba perintah gabungan ke email dan catatan: kirim ringkasan rapat ke semua pihak yang perlu.",
    "Usulan: minta saya buat peta jalan belajar AI agent dari pemula sampai bisa bikin otomasi sendiri.",
    "Ide: satu perintah untuk menguji lima gaya thumbnail dan memilih yang paling terbaca di layar kecil.",
    "Gimana kalau kita rancang sistem poin untuk tim kecilmu supaya tugas selesai tepat waktu?",
    "Coba suruh saya menulis deskripsi produk yang menjual manfaat, bukan sekadar fitur.",
    "Usulan: siapkan daftar topik cadangan saat ide konten habis, biar posting tidak pernah kosong.",
    "Ide: ketik \"buat rencana konten Ramadan atau hari besar\", saya sesuaikan tema dan jadwalnya.",
    "Gimana kalau kita bedah komentar penonton dan ubah keluhannya jadi ide produk baru?",
    "Coba minta saya membuat template balasan email untuk penawaran kerja sama yang masuk.",
    "Usulan: satu perintah untuk menyusun portofolio karyamu jadi halaman yang enak dibaca calon klien.",
    "Ide: suruh saya siapkan latihan negosiasi harga, saya jadi lawan bicara yang alot.",
    "Gimana kalau kita buat jadwal bersih-bersih rumah bergilir yang ringan tapi tuntas?",
    "Coba perintah: \"ringkas buku ini jadi 10 pelajaran\", lalu simpan sebagai catatan belajar.",
    "Usulan: minta saya rancang otomasi n8n untuk memindahkan lead dari formulir ke spreadsheet.",
    "Ide: ubah satu webinar jadi ringkasan, kutipan menarik, dan tiga ide konten turunan.",
    "Gimana kalau kita siapkan rencana darurat konten saat listrik atau internet bermasalah?",
    "Coba suruh saya membuat daftar periksa kualitas sebelum video tayang: suara, teks, dan hak musik.",
    "Usulan: satu perintah untuk membandingkan dua strategi pemasaran beserta risiko masing-masing.",
    "Ide: minta saya buat cerita bersambung untuk konten, tiap episode ditutup cliffhanger ringan.",
    "Gimana kalau kita susun anggaran produksi konten sebulan agar tidak boros kuota dan waktu?",
    "Coba perintah: \"carikan celah pasar di kotaku\", biar AI riset dan AI bisnis berdebat dulu.",
    "Usulan: siapkan bank caption siap pakai untuk 30 hari, tinggal sesuaikan dengan fotonya.",
    "Ide: suruh saya buat rencana pindah karier bertahap tanpa mengorbankan penghasilan sekarang.",
    "Gimana kalau kita ubah testimoni pelanggan jadi materi promosi yang jujur dan meyakinkan?",
    "Coba minta saya menyusun daftar bacaan mingguan sesuai target belajarmu.",
    "Usulan: satu perintah untuk membuat simulasi anggaran acara kecil sampai ke rincian konsumsi.",
    "Ide: ketik \"siapkan pitch 1 menit\", saya buat versi lisan dan versi tertulisnya.",
    "Gimana kalau kita buat sistem penamaan akun dan folder supaya semua proyek gampang dicari?",
    "Coba suruh saya merancang tantangan hemat 30 hari yang tetap menyenangkan.",
    "Usulan: minta saya buat outline kursus kilat dari pertanyaan yang paling sering ditanyakan orang.",
    "Ide: satu perintah memicu riset, penulisan, dan render sekaligus untuk video edukasi pertamamu.",
    "Gimana kalau kita siapkan daftar pertanyaan survei untuk tahu maunya audiensmu sebenarnya?",
    "Coba perintah: \"buat rencana konten tanpa wajah\", cocok kalau kamu malu tampil di kamera.",
    "Usulan: suruh saya susun jadwal perawatan kendaraan dan rumah dalam satu pengingat rapi.",
    "Ide: minta saya ubah data penjualan jadi cerita visual yang mudah dipahami tim.",
    "Gimana kalau kita buat perpustakaan prompt pribadi untuk tugas yang paling sering kamu ulang?",
    "Coba satu perintah penutup hari: ringkas yang selesai, catat yang tertunda, siapkan besok.",
    "Usulan: ketik tujuan terbesarmu tahun ini, saya bantu pecah jadi langkah minggu ini.",
    "Ide: suruh saya siapkan tiga versi rencana: hemat, seimbang, dan ambisius, kamu yang pilih.",
    "Gimana kalau mulai sekarang tiap ide liar langsung kamu lempar ke sini biar saya yang mengolahnya?",
    "Coba satu perintah untuk mengubah satu topik jadi seri konten seminggu lengkap dengan jadwalnya.",
  ],
  dashboard: [
    "Ide: tandai akun AI favoritmu untuk video, tulisan, dan riset, biar sekali klik langsung ketemu.",
    "Gimana kalau kita kelompokkan akun berdasarkan tugas: konten, bisnis, belajar, dan pribadi?",
    "Coba buat combo akun untuk produksi video: satu riset, satu skrip, satu render, satu caption.",
    "Usulan: periksa akun mana yang belum login dan selesaikan satu per satu hari ini.",
    "Ide: beri label kerja pada tiap kartu akun supaya tidak tertukar saat buru-buru.",
    "Gimana kalau akun email utama dan email cadangan dipisah jelas di dashboard?",
    "Coba susun urutan akun dari yang paling sering dipakai, yang jarang geser ke bawah.",
    "Usulan: buat daftar akun medsos per platform dan cek mana yang profilnya belum lengkap.",
    "Ide: satu akun khusus eksperimen, jadi akun utama tetap bersih dari uji coba.",
    "Gimana kalau kita buat combo pagi: email, kalender tugas, dan AI perencana dalam sekali buka?",
    "Coba tandai akun dengan kuota besar untuk proyek berat dan akun ringan untuk tanya cepat.",
    "Usulan: rapikan nama kartu akun memakai nama emailnya supaya gampang dikenali.",
    "Ide: siapkan akun cadangan untuk tiap layanan penting, jaga-jaga kalau satu bermasalah.",
    "Gimana kalau kita audit foto profil dan bio semua akun medsos biar seragam dan profesional?",
    "Coba buat kelompok akun klien terpisah dari akun pribadi supaya tidak salah posting.",
    "Usulan: cek akun yang lama tidak dibuka, mungkin ada notifikasi penting yang terlewat.",
    "Ide: pasangkan tiap akun AI dengan peran tetapnya, misalnya penulis, editor, dan periset.",
    "Gimana kalau dashboard diurutkan per warna label supaya mata cepat menemukan akun tujuan?",
    "Coba buat combo belajar: AI tutor, catatan, dan akun video edukasi dalam satu baris favorit.",
    "Usulan: tandai akun yang sedang dipakai proyek aktif dengan label kerja terbaru.",
    "Ide: siapkan satu akun email khusus pendaftaran layanan, biar kotak masuk utama tetap rapi.",
    "Gimana kalau kita buat daftar periksa keamanan: kata sandi kuat dan verifikasi dua langkah tiap akun?",
    "Coba buka tiga akun AI sekaligus untuk membandingkan jawaban atas pertanyaan yang sama.",
    "Usulan: kelompokkan akun marketplace dan pembayaran terpisah dari akun hiburan.",
    "Ide: beri bintang pada lima akun terpentingmu, sisanya biar jadi pendukung.",
    "Gimana kalau tiap akun konten punya pasangan akun analitik untuk membaca performanya?",
    "Coba buat combo riset tren: akun medsos, AI perangkum, dan catatan ide berdampingan.",
    "Usulan: perbarui label akun yang pekerjaannya sudah selesai supaya dashboard tidak menyesatkan.",
    "Ide: siapkan akun khusus menerima order dan akun khusus promosi, jangan dicampur.",
    "Gimana kalau kita petakan akun mana yang terhubung ke n8n dan mana yang masih manual?",
    "Coba tandai akun AI yang paling jago bahasa Indonesia untuk tugas penulisan lokal.",
    "Usulan: buat urutan buka akun harian: email dulu, lalu tugas, baru medsos.",
    "Ide: kelompokkan akun berdasarkan bahasa audiensnya, Indonesia dan Inggris terpisah.",
    "Gimana kalau akun yang kuotanya hampir habis diberi tanda khusus biar tidak kaget?",
    "Coba siapkan combo malam: AI perangkum hari, jurnal, dan perencana besok.",
    "Usulan: cek kembali akun duplikat dan putuskan mana yang dipertahankan.",
    "Gimana kalau tiap platform medsos punya satu akun utama yang jelas, bukan banyak yang setengah jalan?",
    "Coba pasangkan akun render video dengan akun penyimpanan hasil rendernya.",
    "Usulan: tandai akun yang boleh dipakai tim dan akun yang khusus pribadi.",
    "Gimana kalau kita buat combo jualan: marketplace, AI deskripsi produk, dan email order?",
    "Coba periksa akun lama yang mungkin masih menyimpan file atau kredit yang bisa dipakai.",
    "Ide: siapkan satu baris favorit berisi akun yang dibuka setiap hari tanpa kecuali.",
    "Gimana kalau akun belajar dan akun hiburan dipisah supaya fokus tidak gampang buyar?",
    "Coba buat peta akun: mana sumber ide, mana tempat produksi, mana tempat posting.",
    "Usulan: tandai akun AI yang cocok untuk gambar dan mana yang kuat di teks panjang.",
    "Ide: kelompokkan email berdasarkan fungsi: kerja, keuangan, pendaftaran, dan keluarga.",
    "Gimana kalau kita jadwalkan hari khusus merapikan dashboard tiap akhir bulan?",
    "Coba buat combo untuk live: akun streaming, AI naskah, dan catatan pertanyaan penonton.",
    "Usulan: periksa tautan di bio semua akun medsos, pastikan mengarah ke tempat yang benar.",
    "Ide: beri label prioritas pada akun yang menghasilkan uang supaya selalu terpantau.",
    "Gimana kalau akun cadangan disiapkan sebelum akun utama bermasalah, bukan sesudahnya?",
    "Usulan: buat kelompok akun untuk tiap brand atau channel yang kamu kelola.",
    "Ide: pasangkan akun AI penulis dengan akun AI editor sebagai pasangan tetap.",
    "Gimana kalau dashboard menampilkan akun berdasarkan jam pakai: pagi, siang, dan malam?",
    "Coba siapkan combo riset produk: marketplace, AI analisis, dan spreadsheet harga.",
    "Usulan: rapikan akun yang namanya mirip supaya tidak salah klik saat lelah.",
    "Ide: buat daftar akun yang wajib dicek saat ada promo atau kredit tanpa biaya.",
    "Gimana kalau tiap akun email punya aturan label otomatis untuk pesan penting?",
    "Coba kelompokkan akun agent berdasarkan keahliannya: kode, data, dan otomasi.",
    "Usulan: tandai akun yang sedang menunggu verifikasi supaya tidak terlupakan.",
    "Ide: siapkan satu akun khusus menyimpan prompt dan template terbaikmu.",
    "Gimana kalau kita buat combo akhir pekan: AI ide liburan, peta, dan catatan anggaran?",
    "Coba periksa pengaturan notifikasi tiap akun, matikan yang cuma mengganggu.",
    "Usulan: beri warna label berbeda untuk akun klien, pribadi, dan eksperimen.",
    "Ide: buat urutan akun cadangan berjenjang kalau layanan utama sedang gangguan.",
    "Gimana kalau akun medsos yang performanya bagus diberi label untuk digandakan strateginya?",
    "Coba pasangkan tiap channel dengan email pengelolanya supaya jelas tanggung jawabnya.",
    "Usulan: tandai akun AI yang paling cepat menjawab untuk kebutuhan mendesak.",
    "Ide: siapkan combo belajar bahasa: AI tutor, kamus, dan akun latihan bicara.",
    "Gimana kalau kita buat inventaris akun lengkap dengan tanggal dibuat dan kegunaannya?",
    "Coba kelompokkan akun berdasarkan perangkat: yang sering dibuka di PC dan di ponsel.",
    "Usulan: perbarui foto dan nama tampilan akun yang masih bawaan pabrik.",
    "Ide: buat label \"siap posting\" untuk akun medsos yang kontennya sudah antre.",
    "Gimana kalau akun keuangan dipisah jauh dari akun hiburan demi keamanan dan fokus?",
    "Coba siapkan combo untuk menulis e-book: AI outline, dokumen, dan akun desain sampul.",
    "Usulan: tandai akun yang terhubung ke metode pembayaran supaya ekstra hati-hati.",
    "Ide: buat kelompok akun musiman yang hanya aktif saat kampanye tertentu.",
    "Gimana kalau tiap akun AI diberi catatan kekuatan dan kelemahannya di label kerja?",
    "Coba audit akun yang memakai email sama dan pastikan tidak saling mengganggu.",
    "Usulan: siapkan combo pagi produktif tanpa medsos dulu, fokus email dan tugas.",
    "Ide: beri tanda pada akun yang bisa diotomasi lewat n8n dalam waktu dekat.",
    "Gimana kalau dashboard dirapikan jadi tiga zona: harian, proyek, dan arsip?",
    "Coba buat daftar akun yang harus login ulang setelah ganti perangkat.",
    "Usulan: tandai akun favorit untuk tiap anggota tim supaya tidak berebut.",
    "Ide: pasangkan akun riset tren dengan akun penjadwal posting sebagai alur tetap.",
    "Gimana kalau kita cek akun mana yang belum punya cadangan pemulihan?",
    "Coba siapkan combo untuk podcast: AI skrip, perekam, dan akun distribusi.",
    "Usulan: kelompokkan akun berdasarkan tingkat risiko: aman, hati-hati, dan sangat pribadi.",
    "Ide: buat label tanggal terakhir audit pada tiap kelompok akun.",
    "Gimana kalau akun yang jarang dipakai tapi penting tetap diberi tempat yang mudah ditemukan?",
    "Coba tandai akun AI yang cocok diajak brainstorming liar tanpa menghakimi.",
    "Usulan: siapkan urutan buka akun saat memulai proyek baru dari nol.",
    "Ide: buat combo khusus akhir bulan: laporan, keuangan, dan evaluasi konten.",
    "Gimana kalau tiap brand punya warna label sendiri di seluruh dashboard?",
    "Coba periksa akun yang profilnya belum ada tautan kontak untuk kerja sama.",
    "Usulan: beri bintang ganda pada akun yang tidak boleh sampai terkunci.",
    "Ide: kelompokkan akun agent yang bisa bekerja sama dalam satu alur otomasi.",
    "Gimana kalau kita buat peta jalan menambah akun baru hanya bila ada kebutuhan nyata?",
    "Coba siapkan combo darurat: email pemulihan, catatan sandi aman, dan AI bantuan.",
    "Ide: jadikan dashboard peta kekuatanmu, tiap akun jelas peran dan gilirannya.",
  ],
  group: [
    "Ide: adakan rapat AI, satu jadi penulis skrip, satu pengkritik, satu penyunting akhir.",
    "Gimana kalau beberapa AI berdebat soal ide bisnis ini sampai ketemu risiko terbesarnya?",
    "Coba ronde cepat: tiap AI memberi satu hook video, lalu voting mana paling kuat.",
    "Usulan: bagi peran jelas, periset mencari data, penulis menyusun, pengkritik menyerang kelemahannya.",
    "Ide: minta semua AI menjawab pertanyaan yang sama, lalu bandingkan mana paling masuk akal.",
    "Gimana kalau AI yang kehabisan kuota langsung digantikan AI cadangan tanpa mengulang dari nol?",
    "Coba debat dua kubu: pro dan kontra membuka channel baru, biar keputusanmu berdasar.",
    "Usulan: satu AI jadi moderator yang merangkum kesimpulan rapat jadi daftar tindakan.",
    "Ide: ronde brainstorming tanpa kritik dulu, ronde berikutnya baru penyaringan ketat.",
    "Gimana kalau tiap AI mewakili sudut pandang pelanggan berbeda: hemat, mewah, dan praktis?",
    "Coba minta AI saling memperbaiki draf sampai tidak ada kalimat yang lemah.",
    "Usulan: tetapkan batas ronde, misalnya tiga putaran, lalu moderator mengunci keputusan.",
    "Ide: AI periset mengumpulkan tren, AI penulis mengubahnya jadi sepuluh ide konten.",
    "Gimana kalau kita simulasikan rapat redaksi untuk menentukan topik minggu ini?",
    "Coba peran penulis dan pengkritik bergantian tiap ronde supaya tidak berat sebelah.",
    "Usulan: minta tiap AI memberi skor pada ide yang sama beserta alasannya.",
    "Ide: satu AI khusus mencari celah dan kesalahan, yang lain fokus membangun solusi.",
    "Gimana kalau AI agent membagi tugas riset pasar per wilayah lalu menggabungkan laporannya?",
    "Coba ronde tanya jawab: AI pemula bertanya, AI ahli menjawab, AI lain menyederhanakan.",
    "Usulan: buat panel AI untuk menilai judul video dari sisi klik, kejelasan, dan kejujuran.",
    "Ide: minta beberapa AI menulis pembuka cerita berbeda, pilih yang paling bikin penasaran.",
    "Gimana kalau kita adakan sidang ide produk, tiap AI membela satu konsep berbeda?",
    "Coba failover terencana: siapkan urutan AI pengganti sebelum rapat dimulai.",
    "Usulan: moderator AI wajib menyebut titik sepakat dan titik beda pendapat di akhir.",
    "Ide: ronde khusus mencari contoh nyata, bukan teori, untuk memperkuat argumen.",
    "Gimana kalau tiap AI diberi persona profesi: guru, pedagang, desainer, dan akuntan?",
    "Coba minta AI mengkritik rencana keuanganmu seperti auditor yang cerewet tapi adil.",
    "Usulan: bagi naskah panjang per bab ke AI berbeda, lalu satu editor menyatukan gayanya.",
    "Ide: rapat AI untuk menyusun kalender konten, tiap AI pegang satu minggu.",
    "Gimana kalau kita uji satu prompt ke semua AI dan catat siapa paling konsisten?",
    "Coba debat soal harga jual: AI pemasaran ingin murah, AI keuangan menjaga margin.",
    "Usulan: satu AI jadi pencatat yang hanya menulis keputusan, bukan ikut berdebat.",
    "Ide: ronde perbaikan thumbnail, tiap AI mengusulkan teks dan komposisi berbeda.",
    "Gimana kalau AI saling mewawancarai untuk menggali ide konten yang belum terpikir?",
    "Coba minta panel AI menilai risiko otomasi sebelum kamu memasangnya di n8n.",
    "Usulan: tetapkan kriteria pemenang sebelum voting supaya tidak asal suka.",
    "Ide: AI penulis membuat draf, AI pengkritik menandai bagian membosankan, penulis revisi.",
    "Gimana kalau kita buat turnamen ide, 16 ide diadu berpasangan sampai juara satu?",
    "Coba peran devil advocate: satu AI wajib menolak semua usulan dengan alasan masuk akal.",
    "Usulan: rapat singkat lima AI untuk memilih nama brand dari daftar calon.",
    "Ide: tiap AI merancang menu seminggu, lalu panel memilih yang paling hemat dan sehat.",
    "Gimana kalau AI agent berkolaborasi membuat laporan tren dengan pembagian sumber yang jelas?",
    "Coba ronde cek fakta: satu AI menulis klaim, AI lain wajib memverifikasi sebelum dipakai.",
    "Usulan: minta AI memberi versi jawaban singkat, sedang, dan mendalam lalu pilih kebutuhanmu.",
    "Ide: panel AI untuk latihan presentasi, mereka jadi audiens yang banyak bertanya.",
    "Gimana kalau kita simulasikan negosiasi, AI pembeli menekan harga, AI penjual mempertahankan nilai?",
    "Coba bagi riset kompetitor: tiap AI memantau satu kompetitor dan melapor bergiliran.",
    "Gimana kalau AI yang gagal menjawab ditandai alasannya dan tugasnya dialihkan otomatis?",
    "Coba minta tiap AI menulis caption dengan gaya berbeda: lucu, puitis, dan to the point.",
    "Usulan: buat tim AI kecil dulu untuk uji, baru naik ke semua AI kalau hasilnya rapi.",
    "Ide: rapat AI membahas komentar penonton dan mengelompokkan tema keluhannya.",
    "Gimana kalau satu AI jadi pelatih, AI lain jadi murid yang sengaja banyak salah?",
    "Coba ronde sintesis: gabungkan jawaban terbaik dari semua AI jadi satu versi final.",
    "Usulan: beri tiap AI batas kata supaya jawaban rapat tidak bertele-tele.",
    "Ide: panel AI menilai ide aplikasi dari sisi pengguna, bisnis, dan teknis.",
    "Gimana kalau AI berdebat soal strategi posting: tiap hari atau tiga kali seminggu berkualitas?",
    "Coba minta AI saling memberi pertanyaan lanjutan, bukan langsung jawaban akhir.",
    "Usulan: satu AI khusus menjaga bahasa tetap sederhana untuk audiens pemula.",
    "Ide: ronde perbaikan email penawaran sampai terdengar profesional dan hangat.",
    "Gimana kalau kita buat dewan AI untuk memilih niche channel berdasarkan data dan minatmu?",
    "Coba failover diam-diam: peserta yang belum siap dilewati, yang siap jalan duluan.",
    "Usulan: moderator AI membacakan ulang keputusan sebelum rapat dibubarkan.",
    "Ide: tiap AI mengusulkan satu eksperimen konten minggu ini beserta cara mengukurnya.",
    "Gimana kalau AI agent membagi pembuatan e-book: outline, isi, contoh, dan latihan?",
    "Coba debat sehat soal investasi waktu: belajar skill baru atau memperdalam yang sudah bisa?",
    "Usulan: panel AI untuk memeriksa skrip dari sisi alur, humor, dan kejelasan pesan.",
    "Ide: ronde kilat 60 detik, tiap AI hanya boleh memberi satu kalimat terbaik.",
    "Gimana kalau satu AI jadi juri yang tidak ikut menulis, khusus menilai hasil akhir?",
    "Coba minta AI membuat daftar pro kontra lalu memberi rekomendasi bersyarat.",
    "Usulan: bagi tugas riset tren per platform, hasilnya disatukan moderator.",
    "Ide: rapat AI menyusun rencana liburan hemat dengan peran transportasi, penginapan, dan kuliner.",
    "Gimana kalau AI saling mengoreksi terjemahan supaya tidak kaku dan tetap akurat?",
    "Coba peran penulis naskah, sutradara, dan penonton kritis untuk satu video pendek.",
    "Usulan: tetapkan satu AI penanggung jawab kualitas akhir sebelum hasil dipakai.",
    "Ide: ronde mencari sudut pandang yang belum dipakai kompetitor sama sekali.",
    "Gimana kalau kita adakan rapat evaluasi bulanan, AI membaca data dan mengusulkan perbaikan?",
    "Coba minta tiap AI memberi satu peringatan dini tentang rencana yang akan kamu jalankan.",
    "Usulan: moderator memisahkan fakta, opini, dan tebakan dalam ringkasan rapat.",
    "Ide: panel AI membantu memilih warna dan gaya visual yang konsisten untuk brand-mu.",
    "Gimana kalau AI berlatih jadi pelanggan marah dan AI lain melatih balasan yang menenangkan?",
    "Coba bagi pembuatan kursus: AI kurikulum, AI contoh soal, AI penjelasan sederhana.",
    "Usulan: ronde akhir khusus menyederhanakan kesimpulan jadi bahasa sehari-hari.",
    "Ide: tiap AI membawa satu ide liar, lalu panel mencari cara membuatnya realistis.",
    "Gimana kalau kita uji ketahanan rencana dengan skenario terburuk versi panel AI?",
    "Coba minta AI agent menyusun otomasi bersama, satu merancang alur, satu menguji celahnya.",
    "Usulan: voting berbobot, AI ahli di bidangnya suaranya dihitung lebih besar.",
    "Ide: rapat AI untuk menentukan prioritas minggu ini dari daftar tugas yang menumpuk.",
    "Gimana kalau satu AI bertugas mengingat keputusan lama supaya rapat tidak mengulang bahasan?",
    "Coba ronde perbandingan alat: tiap AI membela satu alat tanpa biaya untuk kebutuhanmu.",
    "Usulan: panel AI menilai portofolio dan menunjuk karya yang paling layak ditonjolkan.",
    "Ide: minta AI menulis ulang satu materi untuk anak, remaja, dan orang dewasa.",
    "Gimana kalau kita buat simulasi kelas, AI guru mengajar dan AI murid bertanya hal sulit?",
    "Coba failover peran: kalau penulis gagal, pengkritik naik jadi penulis cadangan.",
    "Usulan: moderator menutup dengan pertanyaan terbuka untuk rapat berikutnya.",
    "Ide: ronde khusus mencari judul seri yang enak diingat dan gampang dicari.",
    "Gimana kalau tiap AI mengusulkan cara menghemat kuota tanpa menurunkan kualitas hasil?",
    "Coba panel AI untuk bedah satu video viral: hook, ritme, dan alasan orang menonton sampai habis.",
    "Usulan: bagi penulisan laporan per bagian, editor AI menjaga satu suara penulisan.",
    "Ide: rapat AI menentukan eksperimen terkecil yang bisa dicoba besok juga.",
    "Gimana kalau mulai rapat pertamamu sekarang, cukup tiga AI dan satu topik yang jelas?",
  ],
  agents: [
    "Ide: buat rantai tiga agent, satu riset, satu menulis, satu memeriksa fakta sebelum hasil akhir ditampilkan.",
    "Gimana kalau Claude Code menulis kode lalu Codex khusus mereview keamanan dan bug-nya?",
    "Coba tugaskan Gemini CLI membaca folder proyek dan membuat peta file yang paling sering berubah.",
    "Usulan: buat agent n8n yang merangkum email penting setiap pagi lalu menyimpannya sebagai catatan harian.",
    "Pernah kepikiran agent khusus berburu error log, lalu agent lain yang mengusulkan perbaikan paling aman?",
    "Ide: CrewAI berisi peneliti, penulis, dan editor untuk membuat satu artikel utuh dari satu topik.",
    "Gimana kalau satu agent jadi manajer tugas yang membagi kerja ke agent coding, desain, dan dokumentasi?",
    "Coba buat agent penjaga repo yang mengecek file besar, duplikat, dan nama file yang membingungkan.",
    "Usulan: agent riset membandingkan lima sumber, lalu agent sintesis membuat tabel pro dan kontra.",
    "Apa jadinya kalau agent review hanya boleh mengkritik, tidak boleh menulis ulang, biar hasilnya jujur?",
    "Ide: rantai agent untuk mengubah ide kasar jadi spesifikasi, lalu jadi daftar tugas kecil yang jelas.",
    "Gimana kalau n8n memicu agent setiap ada file baru di folder unduhan untuk diberi nama rapi otomatis?",
    "Coba buat agent khusus menulis pesan commit yang menjelaskan alasan perubahan, bukan cuma isinya.",
    "Usulan: satu agent membuat tes, agent lain menjalankan tes, agent ketiga menjelaskan kegagalan dengan bahasa sederhana.",
    "Pernah coba agent penerjemah yang menjaga istilah teknis tetap konsisten di seluruh dokumen?",
    "Ide: agent arsip yang mengelompokkan tangkapan layar berdasarkan proyek dan tanggal secara otomatis.",
    "Gimana kalau agent coding dibatasi hanya boleh mengubah satu file per tugas biar mudah diawasi?",
    "Coba buat tim agent untuk audit logo, satu mengecek ketajaman, satu warna, satu keterbacaan ukuran kecil.",
    "Usulan: agent riset tren mengumpulkan topik viral hari ini, lalu agent ide mengubahnya jadi konsep video.",
    "Apa kalau agent khusus bertugas bertanya balik sebelum bekerja, supaya perintah kabur jadi jelas dulu?",
    "Ide: rantai agent untuk membuat README, mulai dari membaca kode sampai menulis contoh pemakaian.",
    "Gimana kalau Codex jadi pemburu regresi yang membandingkan perilaku lama dan baru sebelum rilis?",
    "Coba buat agent n8n yang mengingatkan jadwal, lalu menyiapkan bahan rapat dari catatan terakhir.",
    "Usulan: agent dokumentasi yang mengubah percakapan panjang jadi keputusan, alasan, dan tindak lanjut.",
    "Pernah kepikiran agent khusus membersihkan data duplikat di daftar akun tanpa menghapus yang penting?",
    "Ide: CrewAI untuk riset pasar, satu mencari kompetitor, satu menganalisis harga, satu menyusun strategi.",
    "Gimana kalau agent pertama membuat draf kasar cepat, agent kedua memoles gaya, agent ketiga memotong yang bertele-tele?",
    "Coba tugaskan agent membuat daftar pertanyaan wawancara dari profil tokoh yang akan dibahas.",
    "Usulan: agent pemantau kuota yang memberi tahu akun mana yang masih punya jatah tanpa biaya hari ini.",
    "Apa jadinya kalau setiap agent wajib menyertakan bukti, seperti file, tautan, atau hasil tes?",
    "Ide: agent khusus mengubah bug report jadi langkah reproduksi yang bisa diikuti siapa pun.",
    "Gimana kalau n8n menghubungkan formulir, spreadsheet, dan agent perangkum dalam satu alur tanpa biaya?",
    "Coba buat agent yang membaca changelog lalu menulis pengumuman rilis versi bahasa santai dan versi resmi.",
    "Usulan: rantai agent untuk belajar topik baru, satu menjelaskan dasar, satu memberi contoh, satu membuat kuis.",
    "Pernah coba agent penjaga gaya bahasa yang memastikan semua tombol aplikasi memakai istilah yang sama?",
    "Ide: agent coding membuat prototipe kecil dulu, agent review menilai, baru lanjut ke versi penuh.",
    "Gimana kalau Gemini CLI merangkum banyak file log jadi tiga penyebab masalah paling mungkin?",
    "Coba buat agent khusus mencari fungsi yang sama di banyak repo supaya tidak dibuat duplikat lagi.",
    "Usulan: agent riset membuat garis waktu peristiwa dari berbagai sumber, lengkap dengan tanggalnya.",
    "Apa kalau agent otomasi hanya berjalan setelah persetujuanmu, tapi semua langkahnya disiapkan otomatis?",
    "Ide: tim agent untuk membuat presentasi, satu menyusun alur, satu menulis teks, satu memilih visual.",
    "Gimana kalau Claude Code fokus arsitektur, Codex fokus implementasi kecil, lalu keduanya saling review?",
    "Coba buat agent yang mengubah catatan suara jadi daftar tugas dengan prioritas dan tenggat.",
    "Usulan: agent n8n yang memindahkan lampiran email ke folder proyek yang tepat berdasarkan kata kunci.",
    "Pernah kepikiran agent khusus mengecek tautan mati di semua dokumen dan README milikmu?",
    "Ide: rantai agent untuk menerjemahkan video, satu transkrip, satu terjemah, satu sesuaikan timing subtitle.",
    "Gimana kalau agent riset tidak boleh menyimpulkan sebelum menemukan minimal tiga sumber berbeda?",
    "Coba buat agent pembuat nama, khusus nama proyek, menu, dan fitur yang pendek dan mudah diingat.",
    "Usulan: agent review antarmuka yang menilai dari sudut pandang pengguna baru yang belum tahu apa-apa.",
    "Apa jadinya kalau agent khusus simulasi pengguna galak yang mencoba semua tombol dan melaporkan yang membingungkan?",
    "Ide: CrewAI penulis naskah, peneliti fakta, dan penata adegan untuk seri video pendek mingguan.",
    "Gimana kalau n8n mengirim ringkasan hasil agent ke satu tempat, bukan berserakan di banyak chat?",
    "Coba buat agent yang membandingkan dua versi dokumen dan menyorot perubahan makna, bukan cuma kata.",
    "Usulan: agent coding khusus refactor kecil, satu fungsi per giliran, selalu disertai tes sebelum dan sesudah.",
    "Pernah coba agent yang membuat daftar risiko sebelum proyek dimulai, lengkap dengan rencana cadangannya?",
    "Ide: agent arsip pengetahuan yang menjawab dari catatanmu sendiri dan menyebut sumber catatannya.",
    "Gimana kalau satu agent jadi detektif performa, mencari bagian aplikasi yang paling lambat dibuka?",
    "Coba tugaskan agent membuat contoh data palsu yang realistis untuk menguji tampilan tanpa data asli.",
    "Usulan: rantai agent untuk mengubah artikel panjang jadi utas pendek, carousel, dan naskah video sekaligus.",
    "Apa kalau agent khusus hanya bertugas menghapus yang tidak perlu, fitur, file, dan teks yang mubazir?",
    "Ide: agent n8n pemantau folder render yang memberi tahu saat video selesai dan siap diperiksa.",
    "Gimana kalau agent riset membuat peta pendapat, siapa setuju, siapa menolak, dan alasannya apa?",
    "Coba buat agent pelatih coding yang memberi petunjuk bertahap, bukan langsung jawaban penuh.",
    "Usulan: agent review keamanan yang memeriksa izin, token yang bocor, dan file sensitif di repo.",
    "Pernah kepikiran agent khusus menyusun jadwal konten sebulan dari stok ide yang sudah kamu punya?",
    "Ide: tim agent penerjemah istilah, satu menjaga glosarium, satu menerjemahkan, satu memeriksa konsistensi.",
    "Gimana kalau agent pertama wajib membuat rencana, agent kedua menantang rencana itu, baru eksekusi dimulai?",
    "Coba buat agent yang mengubah daftar belanja proyek jadi perbandingan opsi tanpa biaya dan berbayar.",
    "Usulan: agent dokumentasi API yang membuat contoh permintaan dan jawaban dari kode yang sudah ada.",
    "Apa jadinya kalau agent khusus bertugas mengingat keputusan lama dan mengingatkan saat ada yang bertentangan?",
    "Ide: rantai agent untuk audit aksesibilitas, satu cek kontras, satu cek ukuran teks, satu cek navigasi keyboard.",
    "Gimana kalau n8n menjadi jembatan antara agent riset dan spreadsheet ide yang selalu terbarui?",
    "Coba buat agent pembuat skenario tes manual, langkah demi langkah, untuk fitur yang baru selesai.",
    "Usulan: agent coding yang hanya menulis komentar penjelasan di bagian kode paling rumit.",
    "Pernah coba agent yang menilai judul video dari rasa penasaran, kejelasan, dan kejujuran isinya?",
    "Ide: CrewAI untuk membuat kursus mini, peneliti materi, penulis pelajaran, pembuat latihan, dan penguji.",
    "Gimana kalau agent khusus memantau perubahan harga alat AI dan melaporkan yang masih tanpa biaya?",
    "Coba tugaskan agent menyusun daftar pertanyaan yang belum terjawab dari sebuah proyek panjang.",
    "Usulan: agent review yang memeriksa apakah fitur baru benar-benar menyelesaikan masalah awalnya.",
    "Apa kalau setiap agent punya kartu peran jelas, tugas, batasan, dan format hasil yang wajib diikuti?",
    "Ide: rantai agent untuk mengubah rekaman rapat jadi notulen, tugas, dan draf pesan tindak lanjut.",
    "Gimana kalau agent riset mengumpulkan contoh desain bagus lalu agent lain mengekstrak polanya?",
    "Coba buat agent n8n yang mencadangkan daftar konfigurasi penting ke folder bertanggal secara berkala.",
    "Usulan: agent khusus migrasi data yang memvalidasi hasil pindahan baris demi baris.",
    "Pernah kepikiran agent yang berperan sebagai editor galak untuk memotong naskah jadi separuhnya?",
    "Ide: tim agent untuk menyiapkan rilis, satu cek versi, satu tulis catatan, satu buat daftar uji.",
    "Gimana kalau Codex dan Claude Code bergantian jadi penulis dan peninjau di tugas yang sama?",
    "Coba buat agent yang mencari pola pertanyaan berulang dari pengguna lalu mengusulkan halaman bantuan.",
    "Usulan: agent otomasi pembersih unduhan yang mengelompokkan installer, gambar, video, dan dokumen.",
    "Apa jadinya kalau agent khusus hanya mencari jalan tanpa biaya dulu sebelum menyarankan alat berbayar?",
    "Ide: rantai agent untuk membuat peta belajar, dari pemula sampai mahir, dengan proyek kecil tiap tahap.",
    "Gimana kalau agent riset membuat ringkasan satu halaman dari laporan seratus halaman?",
    "Coba tugaskan agent memeriksa konsistensi nama menu di aplikasi, dokumen, dan video panduan.",
    "Usulan: agent review performa yang mengukur waktu buka halaman sebelum dan sesudah perubahan.",
    "Pernah coba agent yang membuat versi sederhana dari penjelasan rumit untuk anak sekolah?",
    "Ide: CrewAI analis data, satu membersihkan data, satu mencari pola, satu membuat cerita dari angka.",
    "Gimana kalau n8n memicu agent perangkum hanya saat ada berita yang benar-benar relevan dengan proyekmu?",
    "Coba buat agent penjaga janji, yang mencatat komitmen dari chat dan mengingatkan sebelum tenggat.",
    "Usulan: agent khusus membuat daftar periksa rilis yang disesuaikan dengan jenis proyeknya.",
    "Apa kalau agent terakhir dalam rantai bertugas bilang jujur, berhasil, sebagian, atau gagal, beserta buktinya?",
  ],
  render: [
    "Ide: diorama pasar pagi miniatur, pedagang sayur membuka lapak saat matahari terbit, kamera meluncur perlahan.",
    "Gimana kalau seri masak mini, telur mata sapi sebesar koin dimasak di wajan mungil di atas lilin?",
    "Coba buat hook tiga detik, robot kecil membuka pintu raksasa lalu kota miniatur menyala di baliknya.",
    "Usulan: sejarah tiga puluh detik, pembangunan candi ditampilkan sebagai diorama yang tumbuh lapis demi lapis.",
    "Pernah kepikiran video fakta, kenapa menguap menular, diperankan tokoh stickman yang sama tiap episode?",
    "Ide: diorama stasiun kereta mini di malam hujan, lampu kuning memantul di rel basah.",
    "Gimana kalau satu tokoh robot yang sama berkeliling dapur raksasa dan belajar satu hal tiap video?",
    "Coba render shorts vertikal tentang semut yang mengangkut remah roti melewati kota kardus.",
    "Usulan: thumbnail dengan satu wajah kaget besar dan tiga kata saja, biar terbaca di layar kecil.",
    "Apa jadinya kalau dubbing Bahasa Indonesia diisi suara hangat yang sama untuk semua seri robotmu?",
    "Ide: musik latar dari Suno bergaya gamelan lembut untuk diorama desa, tanpa lirik agar narasi jelas.",
    "Gimana kalau video satu menit tanpa potongan, kamera mengelilingi diorama pelabuhan mini yang hidup?",
    "Coba buat seri sebelum dan sesudah, ruangan kosong berubah jadi bengkel miniatur dalam lima belas detik.",
    "Usulan: Flow untuk gerakan halus tokoh, CapCut untuk subtitle besar dan potongan ritme cepat.",
    "Pernah coba hook pertanyaan di detik pertama, misalnya kenapa bulan selalu menghadap sisi yang sama?",
    "Ide: diorama warung kopi miniatur, uap naik dari cangkir mungil, pelanggan kecil mengobrol.",
    "Gimana kalau Kling dipakai untuk adegan air, ombak mini menghantam mercusuar diorama?",
    "Coba buat seri tokoh sama, kucing oren mini yang tiap hari membuka satu pintu misterius.",
    "Usulan: video fakta dapur, kenapa bawang membuat menangis, dengan bawang raksasa yang berakting.",
    "Apa kalau render dua versi hook untuk video sama, lalu bandingkan mana yang lebih menahan penonton?",
    "Ide: diorama sawah bertingkat mini, petani kecil menanam padi mengikuti irama musik tradisional.",
    "Gimana kalau Runway dipakai untuk transisi mimpi, kota berubah jadi lautan dalam satu gerakan kamera?",
    "Coba buat shorts tentang jam raksasa yang jarumnya digerakkan pekerja miniatur dengan tali.",
    "Usulan: seri sejarah tokoh, satu tokoh satu menit, mulai dari penemu yang jarang dibahas.",
    "Pernah kepikiran diorama perpustakaan mini di dalam buku terbuka, tokoh kecil memanjat tangga huruf?",
    "Ide: masak mini nasi goreng di sendok, lengkap dengan taburan bawang goreng mungil.",
    "Gimana kalau thumbnail memakai kontras warna kuat, latar gelap, tokoh terang, tanpa teks ramai?",
    "Coba dubbing dua suara, narator tenang dan tokoh robot lucu, untuk membedakan penjelasan dan lelucon.",
    "Usulan: musik Suno versi instrumental tiga puluh detik yang loop-nya mulus untuk seri harian.",
    "Apa jadinya kalau video dibuka dengan hasil akhir dulu, baru mundur menunjukkan cara membuatnya?",
    "Ide: diorama bengkel robot mini, robot rusak diperbaiki teman-temannya sampai menyala lagi.",
    "Gimana kalau satu adegan diorama difilmkan dari tiga sudut, lalu dipilih yang paling bercerita?",
    "Coba buat seri fakta tubuh, kenapa perut berbunyi, diperankan dapur mini di dalam perut.",
    "Usulan: shorts vertikal sembilan belas, tokoh di tengah, teks aman dari tombol dan judul platform.",
    "Pernah coba video tanpa kata, hanya gerakan dan musik, untuk penonton lintas bahasa?",
    "Ide: diorama pasar malam mini, lampu warna-warni, kincir kecil berputar, asap sate mengepul.",
    "Gimana kalau Flow membuat robot melambai mengikuti kata sambutan, gerakannya sinkron dengan suara?",
    "Coba buat seri masak mini dari bahan sisa, satu bahan aneh jadi hidangan mungil yang menggoda.",
    "Usulan: hook visual benda raksasa dibanding tokoh mini, perbedaan ukuran langsung menarik mata.",
    "Apa kalau tiap video diakhiri pertanyaan pilihan, supaya penonton menjawab di komentar?",
    "Ide: sejarah tiga puluh detik tentang uang, dari kerang sampai dompet digital, dalam diorama berurutan.",
    "Gimana kalau Kling menggerakkan awan dan hujan di atas kota miniatur yang kekeringan?",
    "Coba buat diorama akuarium mini, ikan kecil berenang melewati reruntuhan kapal mungil.",
    "Usulan: thumbnail seri memakai bingkai dan warna sama, nomor episode besar di pojok.",
    "Pernah kepikiran dubbing ulang video lama dengan naskah lebih padat dan suara yang lebih jernih?",
    "Ide: musik latar dibuat dua versi, ceria untuk pembuka dan tenang untuk penutup, dari tema sama.",
    "Gimana kalau video satu menit dibagi lima adegan, tiap adegan satu kalimat narasi saja?",
    "Coba render robot penjelajah yang menemukan taman miniatur tersembunyi di balik rak buku.",
    "Usulan: CapCut untuk teks karaoke per kata, biar penonton mengikuti narasi tanpa suara.",
    "Apa jadinya kalau tokoh yang sama menua, berubah, dan belajar dari episode ke episode?",
    "Ide: diorama gunung berapi mini yang meletus jadi popcorn, lucu tapi tetap informatif.",
    "Gimana kalau hook tiga detik memakai suara unik dulu, baru gambarnya muncul?",
    "Coba buat seri fakta hewan, kenapa gurita punya tiga jantung, dengan diorama laut mini.",
    "Usulan: video masak mini edisi jajanan pasar, klepon mungil direbus sampai mengapung.",
    "Pernah coba render latar belakang saja untuk dipakai ulang di banyak video seri yang sama?",
    "Ide: diorama kota masa depan mini, kendaraan terbang kecil melewati menara hijau.",
    "Gimana kalau Runway membuat gerakan kamera menembus jendela masuk ke dunia miniatur?",
    "Coba buat shorts tentang perpustakaan rahasia di bawah tangga, tokoh mini menyalakan lampu lentera.",
    "Usulan: thumbnail jangan meniru isi video persis, tampilkan momen paling penasaran sebelum jawabannya.",
    "Apa kalau dubbing direkam per kalimat pendek, supaya mudah diganti tanpa mengulang semua?",
    "Ide: musik Suno dengan bunyi alat dapur untuk seri masak mini, ritmenya mengikuti potongan gambar.",
    "Gimana kalau video fakta dibuka mitosnya dulu, lalu dibantah dengan bukti visual sederhana?",
    "Coba buat diorama kebun binatang mini di pagi hari, penjaga kecil memberi makan jerapah mungil.",
    "Usulan: seri robot belajar emosi, satu emosi per video, ekspresi dan gerakan mengikuti kata.",
    "Pernah kepikiran membuat versi tanpa watermark dan versi arsip master untuk tiap render penting?",
    "Ide: sejarah tiga puluh detik tentang sepeda, dari kayu sampai listrik, tokoh yang sama mengendarainya.",
    "Gimana kalau Flow dipakai khusus adegan wajah dekat, sisanya diorama lebar dari alat lain?",
    "Coba buat hook perbandingan, dulu dan sekarang dalam satu layar terbelah yang bergerak.",
    "Usulan: video vertikal dengan gerakan utama di tengah, aman saat dipotong jadi format lain.",
    "Apa jadinya kalau penonton memilih adegan berikutnya lewat komentar untuk episode besok?",
    "Ide: diorama dapur nenek mini, tungku menyala, ketel berbunyi, kucing tidur di dekat jendela.",
    "Gimana kalau thumbnail diuji ukuran sangat kecil dulu, kalau masih terbaca berarti aman?",
    "Coba dubbing Bahasa Jawa ringan untuk satu seri, lalu bandingkan respons penontonnya.",
    "Usulan: musik latar jangan lebih keras dari suara, turunkan saat narasi masuk.",
    "Pernah coba seri satu benda raksasa, sendok, kunci, dan koin jadi dunia petualangan mini?",
    "Ide: video fakta langit, kenapa senja oranye, dengan matahari mini yang turun ke cangkir teh.",
    "Gimana kalau Kling membuat kain dan bendera berkibar realistis di diorama festival desa?",
    "Coba buat masak mini sup dalam kulit telur, disajikan dengan roti sebesar ibu jari.",
    "Usulan: hook angka spesifik, tiga alasan, lima detik, satu trik, supaya janji videonya jelas.",
    "Apa kalau tiap seri punya lagu pembuka dua detik yang sama, jadi ciri khas kanalmu?",
    "Ide: diorama laboratorium mini, ilmuwan kecil mencampur cairan warna sampai berbusa bintang.",
    "Gimana kalau render adegan penutup yang mengajak menonton episode sebelumnya dalam seri?",
    "Coba buat video sejarah tokoh perempuan penemu yang jarang muncul di buku sekolah.",
    "Usulan: CapCut untuk menstabilkan, memotong jeda kosong, dan menyamakan volume semua klip.",
    "Pernah kepikiran membuat papan cerita enam kotak sebelum render, biar kredit tidak boros iterasi?",
    "Ide: robot kecil merawat tanaman raksasa, menyiram daun sebesar payung di pagi hari.",
    "Gimana kalau diorama dibuat musim berbeda, kota yang sama saat hujan, kemarau, dan festival?",
    "Coba buat shorts fakta makanan, kenapa cabai terasa pedas, dengan lidah mini yang berlari.",
    "Usulan: thumbnail memakai ekspresi tokoh yang sama dengan hook, bukan gambar acak dari tengah video.",
    "Apa jadinya kalau dubbing dan subtitle dibuat bersamaan dari naskah yang sama persis?",
    "Ide: musik Suno bertema lo-fi untuk diorama kamar mini saat hujan di luar jendela.",
    "Gimana kalau video satu menit hanya satu lokasi, tapi kameranya terus menemukan detail baru?",
    "Coba render seri masak mini edisi sarapan, roti bakar mungil dengan selai stroberi berkilau.",
    "Usulan: simpan prompt render yang berhasil sebagai resep, lengkap alat, durasi, dan gaya visualnya.",
    "Pernah coba hook diam satu detik sebelum ledakan warna, kontrasnya bikin orang berhenti menggulir?",
    "Ide: diorama pelabuhan nelayan mini, perahu pulang membawa ikan sebesar perahunya sendiri.",
    "Gimana kalau tokoh seri sama muncul sebagai cameo di seri lain, penonton setia pasti senang?",
    "Coba buat video fakta bahasa, asal kata sehari-hari yang ternyata dari bahasa lain.",
    "Usulan: akhir video tampilkan judul episode berikutnya, bukan layar kosong yang membosankan.",
    "Apa kalau render batch tiga hook sekaligus memakai jatah tanpa biaya hari ini, lalu pilih terbaik besok?",
  ],
  prompts: [
    "Ide: template prompt review kode, minta temuan diurutkan dari paling berbahaya beserta bukti barisnya.",
    "Gimana kalau prompt riset wajib menyebut sumber, tanggal, dan bagian yang masih belum pasti?",
    "Coba buat template prompt menulis judul video, sepuluh pilihan, tanpa janji berlebihan.",
    "Usulan: kelompokkan skill berdasarkan pekerjaan, coding, riset, video, desain, dan otomasi.",
    "Pernah kepikiran prompt yang meminta AI bertanya dulu sebelum menjawab kalau datanya kurang?",
    "Ide: template prompt ringkasan rapat, keputusan, pemilik tugas, dan tenggat dalam tabel rapi.",
    "Gimana kalau setiap skill bersama punya contoh masukan dan keluaran yang sudah terverifikasi?",
    "Coba buat prompt penerjemah yang menjaga istilah, nada, dan panjang kalimat tetap mirip aslinya.",
    "Usulan: template prompt debugging, gejala, dugaan penyebab, tes pembeda, lalu perbaikan terkecil.",
    "Apa jadinya kalau prompt brainstorming melarang ide pertama yang paling umum, biar lebih segar?",
    "Ide: skill baru untuk membuat daftar periksa rilis yang menyesuaikan jenis proyek otomatis.",
    "Gimana kalau template prompt naskah video memuat hook, isi, penutup, dan ajakan komentar?",
    "Coba buat prompt audit antarmuka dari sudut pengguna baru, sebut yang membingungkan dulu.",
    "Usulan: beri label skill terverifikasi hanya setelah diuji di akun dan alat yang berbeda.",
    "Pernah coba prompt yang meminta tiga versi jawaban, singkat, lengkap, dan versi untuk pemula?",
    "Ide: template prompt belajar, jelaskan seperti guru, beri contoh, lalu kuis lima soal.",
    "Gimana kalau prompt penulisan email menyediakan versi sopan, tegas, dan santai sekaligus?",
    "Coba buat skill pembersih prompt, mengubah perintah kabur jadi spesifikasi yang jelas.",
    "Usulan: kelompokkan template berdasarkan hasil, tabel, naskah, kode, gambar, dan rencana.",
    "Apa kalau setiap prompt punya kolom variabel yang jelas, topik, audiens, gaya, dan batasan?",
    "Ide: template prompt riset kompetitor, fitur, harga, kelebihan, kekurangan, dan celah pasar.",
    "Gimana kalau prompt gambar mengunci tokoh, gaya, warna, dan komposisi agar seri konsisten?",
    "Coba buat prompt thumbnail yang meminta tiga konsep berbeda, bukan tiga variasi mirip.",
    "Usulan: skill bersama untuk memeriksa logo, ketajaman, kontras, dan keterbacaan ukuran kecil.",
    "Pernah kepikiran prompt yang meminta AI mengkritik jawabannya sendiri sebelum final?",
    "Ide: template prompt rencana proyek, tujuan, tahapan, risiko, dan bukti selesai tiap tahap.",
    "Gimana kalau prompt coding mewajibkan rencana file yang diubah sebelum menulis kode apa pun?",
    "Coba buat template prompt dokumentasi, fungsi, cara pakai, contoh, dan kesalahan umum.",
    "Usulan: buat variasi prompt yang sama untuk model cepat dan model mendalam, beri label jelas.",
    "Apa jadinya kalau perpustakaan prompt punya pencarian berdasarkan masalah, bukan cuma kata kunci?",
    "Ide: skill baru penata nama file, mengubah nama acak jadi pola tanggal, proyek, dan isi.",
    "Gimana kalau template prompt fakta video mewajibkan satu sumber tepercaya per klaim?",
    "Coba buat prompt editor naskah yang memotong tiga puluh persen tanpa menghilangkan makna.",
    "Usulan: tandai prompt favorit dan prompt yang belum pernah diuji dengan warna berbeda.",
    "Pernah coba prompt peran ganda, satu AI jadi penulis, satu jadi pembaca kritis dalam satu perintah?",
    "Ide: template prompt membuat carousel, satu ide per slide, hook di slide pertama.",
    "Gimana kalau skill bersama dilengkapi peringatan keamanan, data apa yang jangan dimasukkan?",
    "Coba buat prompt analisis data yang mulai dari membersihkan data sebelum menyimpulkan.",
    "Usulan: kelompokkan skill menurut tingkat kesulitan, pemula, menengah, dan mahir.",
    "Apa kalau template prompt punya versi Bahasa Indonesia dan Inggris yang saling terhubung?",
    "Ide: prompt pembuat nama menu aplikasi, pendek, jelas, dan konsisten dengan istilah lain.",
    "Gimana kalau prompt riset tren meminta bukti tren, bukan sekadar daftar yang sedang ramai?",
    "Coba buat skill pengubah artikel jadi naskah video, utas, dan caption dalam sekali jalan.",
    "Usulan: setiap skill wajib punya pemilik, versi, dan catatan perubahan terakhir.",
    "Pernah kepikiran prompt yang meminta jawaban dalam format tetap supaya mudah disalin ke aplikasi?",
    "Ide: template prompt wawancara, pertanyaan pembuka, pendalaman, dan penutup yang hangat.",
    "Gimana kalau prompt desain meminta alasan di balik tiap pilihan warna dan tata letak?",
    "Coba buat prompt pembanding alat tanpa biaya, fitur, batas tanpa biaya, dan risiko privasinya.",
    "Usulan: buat koleksi prompt khusus diorama, pasar, dapur, kota, alam, dan robot.",
    "Apa jadinya kalau skill yang mirip digabung jadi satu skill kuat, bukan diduplikat banyak?",
    "Ide: template prompt menulis README, masalah, solusi, cara pasang, dan contoh cepat.",
    "Gimana kalau prompt belajar bahasa memberi dialog harian plus koreksi pengucapan tertulis?",
    "Coba buat skill pemeriksa konsistensi istilah di seluruh dokumen dan antarmuka.",
    "Usulan: beri skor prompt berdasarkan hasil uji nyata, bukan sekadar terasa bagus.",
    "Pernah coba prompt yang melarang jawaban mengarang, wajib bilang tidak tahu bila ragu?",
    "Ide: template prompt ide konten sebulan, pilar topik, format, dan hook tiap hari.",
    "Gimana kalau prompt otomasi n8n selalu menyertakan langkah persetujuan sebelum kirim atau posting?",
    "Coba buat prompt ringkasan buku per bab, ide utama, contoh, dan penerapan praktis.",
    "Usulan: kelompokkan prompt berdasarkan akun atau alat yang paling cocok menjalankannya.",
    "Apa kalau setiap template punya contoh hasil buruk dan cara memperbaikinya?",
    "Ide: skill baru pembuat papan cerita video dari satu paragraf cerita.",
    "Gimana kalau prompt masak mini mengunci skala, bahan, alat mungil, dan urutan adegan?",
    "Coba buat template prompt negosiasi yang sopan, jelas batasnya, dan tetap menjaga hubungan.",
    "Usulan: arsipkan prompt lama yang sudah diganti, jangan dihapus, beri tanda versi usang.",
    "Pernah kepikiran prompt yang meminta tabel keputusan, pilihan, biaya, risiko, dan rekomendasi?",
    "Ide: template prompt menulis deskripsi produk tanpa kata berlebihan yang tidak terbukti.",
    "Gimana kalau skill bersama diuji isolasinya, satu akun tidak boleh bocor ke akun lain?",
    "Coba buat prompt pembuat kuis dari materi apa pun, lengkap kunci dan penjelasan jawaban.",
    "Usulan: buat label butuh login, dan butuh alat tertentu di tiap skill.",
    "Apa jadinya kalau prompt riset sejarah meminta garis waktu dan tokoh kunci secara terpisah?",
    "Ide: template prompt perbaikan teks, ejaan, kejelasan, nada, tanpa mengubah maksud penulis.",
    "Gimana kalau prompt coding meminta tes ditulis dulu sebelum fitur dibuat?",
    "Coba buat skill penilai judul, kejelasan, rasa penasaran, dan kejujuran isi.",
    "Usulan: sediakan tombol salin prompt beserta variabelnya dalam satu klik.",
    "Pernah coba prompt yang menghasilkan daftar pertanyaan lanjutan di akhir jawaban?",
    "Ide: template prompt membuat presentasi, satu pesan per slide dan catatan pembicara.",
    "Gimana kalau koleksi prompt diurutkan dari yang paling sering dipakai minggu ini?",
    "Coba buat prompt analisis tangkapan layar, masalah terlihat, dugaan sebab, dan saran perbaikan.",
    "Usulan: setiap skill baru wajib melewati uji kecil sebelum masuk koleksi bersama.",
    "Apa kalau template prompt punya batas panjang keluaran yang bisa dipilih, pendek atau rinci?",
    "Ide: skill pembuat glosarium proyek, istilah, arti sederhana, dan contoh pemakaian.",
    "Gimana kalau prompt dubbing mengatur jeda, penekanan kata, dan pelafalan istilah asing?",
    "Coba buat template prompt musik Suno, genre, suasana, tempo, instrumen, dan tanpa lirik.",
    "Usulan: kelompokkan prompt render berdasarkan alat, Flow, Kling, Runway, CapCut, dan Suno.",
    "Pernah kepikiran prompt yang meminta alternatif tanpa biaya untuk setiap saran berbayar?",
    "Ide: template prompt audit keamanan sederhana untuk repo dan folder proyek.",
    "Gimana kalau skill bersama punya halaman contoh hasil nyata, bukan cuma penjelasan?",
    "Coba buat prompt pembuat daftar tugas dari tujuan besar, dipecah jadi langkah lima belas menit.",
    "Usulan: tandai prompt yang cocok untuk banyak akun sekaligus dan yang khusus satu akun.",
    "Apa jadinya kalau perpustakaan prompt bisa diekspor dan diimpor tanpa kehilangan labelnya?",
    "Ide: template prompt menulis caption, hook baris pertama, isi singkat, dan ajakan simpan.",
    "Gimana kalau prompt riset meminta pendapat berlawanan agar kesimpulan tidak berat sebelah?",
    "Coba buat skill pengubah catatan kasar jadi dokumen rapi dengan judul dan subjudul.",
    "Usulan: buat variasi prompt formal dan santai untuk pekerjaan yang sama.",
    "Pernah coba prompt yang menilai risiko sebelum memberi langkah eksekusi?",
    "Ide: template prompt membuat karakter seri, wajah, pakaian, sifat, dan gaya bicara terkunci.",
    "Gimana kalau setiap skill mencantumkan alat tanpa biaya yang dibutuhkan dan cara memasangnya?",
    "Coba buat prompt pemeriksa duplikat ide, skill, dan file sebelum membuat yang baru.",
    "Usulan: beri ruang catatan hasil uji di tiap prompt, berhasil di mana dan gagal karena apa.",
    "Apa kalau koleksi prompt mingguan dipilihkan lima yang paling berguna untuk proyekmu saat ini?",
  ],
  email: [
    "Ide: buat ringkasan pagi Email Terpadu yang mengelompokkan pesan penting dari semua Gmail, Outlook, dan Proton dalam satu daftar prioritas.",
    "Gimana kalau setiap pagi AI menyusun 10 email terpenting hari ini lengkap dengan alasan kenapa harus dibaca duluan?",
    "Coba aktifkan ringkasan satu kalimat per email supaya inbox ratusan pesan bisa dipindai dalam hitungan menit.",
    "Usulan: pisahkan ringkasan harian jadi tiga bagian, yaitu perlu dibalas, cukup dibaca, dan aman diarsipkan.",
    "Ide: minta AI menandai email yang mengandung tenggat waktu dan menyusunnya urut dari yang paling dekat.",
    "Gimana kalau email dari pengirim yang sama diringkas jadi satu utas cerita, bukan ditampilkan berulang-ulang?",
    "Coba buat mode baca cepat yang hanya menampilkan pengirim, subjek, inti pesan, dan tindakan yang disarankan.",
    "Usulan: tampilkan perubahan terpenting sejak terakhir membuka Email Terpadu, misalnya balasan baru dan undangan rapat.",
    "Ide: buat ringkasan mingguan berisi keputusan, janji, dan pekerjaan yang muncul dari email selama tujuh hari.",
    "Gimana kalau AI membuat daftar pertanyaan yang belum terjawab dari semua percakapan email aktif?",
    "Coba buat filter khusus email berisi kode verifikasi agar mudah ditemukan saat login dan tidak tenggelam oleh promosi.",
    "Usulan: saring email promosi ke folder Promo, tetapi tetap tampilkan kupon yang masa berlakunya hampir habis.",
    "Ide: buat aturan otomatis untuk memisahkan tagihan, struk pembayaran, dan pemberitahuan bank ke label Keuangan.",
    "Gimana kalau email lowongan dan tawaran proyek dikumpulkan dalam satu papan peluang yang bisa diurutkan berdasarkan tenggat?",
    "Coba tandai email yang meminta dokumen, persetujuan, atau pembayaran dengan warna berbeda agar tidak terlewat.",
    "Usulan: buat filter pengirim VIP untuk keluarga, klien, dan layanan penting supaya pesannya selalu naik ke atas.",
    "Ide: kelompokkan notifikasi media sosial jadi satu ringkasan harian, bukan puluhan email terpisah.",
    "Gimana kalau email berbahasa Inggris diterjemahkan ringkas ke Bahasa Indonesia langsung di pratinjau?",
    "Coba buat filter email berukuran besar untuk menemukan lampiran yang paling banyak memakan ruang penyimpanan.",
    "Usulan: saring email yang tidak dibuka selama 90 hari lalu tampilkan daftarnya untuk kamu putuskan sendiri.",
    "Ide: beri warna dan ikon berbeda untuk Gmail, Outlook, dan Proton agar asal setiap email langsung dikenali.",
    "Gimana kalau satu kotak pencarian bisa mencari subjek, pengirim, dan isi pesan di semua akun sekaligus?",
    "Coba buat tampilan gabungan untuk melihat semua inbox, plus tombol cepat untuk fokus ke satu akun saja.",
    "Usulan: tampilkan jumlah belum dibaca per akun di kartu Email Terpadu supaya akun yang menumpuk langsung terlihat.",
    "Ide: samakan label penting di Gmail, Outlook, dan Proton, misalnya Penting, Tagihan, Proyek, dan Arsip.",
    "Gimana kalau AI mendeteksi email duplikat yang masuk ke beberapa akun lalu menyarankan satu salinan utama?",
    "Coba tetapkan akun utama untuk urusan kerja, akun kedua untuk layanan AI, dan Proton untuk pesan yang lebih pribadi.",
    "Usulan: buat daftar akun yang belum tersambung atau perlu login ulang, tanpa menandai status terhubung sebelum benar-benar terverifikasi.",
    "Ide: tambahkan catatan kecil di tiap akun email, misalnya dipakai untuk GitHub, Flow, atau media sosial.",
    "Gimana kalau perpindahan antar akun email cukup satu klik dan posisi gulir inbox terakhir tetap diingat?",
    "Coba minta AI membuat draf balasan sopan untuk email penawaran, lalu kamu periksa sebelum memutuskan mengirim.",
    "Usulan: sediakan tiga gaya draf balasan, yaitu singkat, ramah, dan formal, untuk dipilih sesuai penerima.",
    "Ide: buat draf balasan yang menjawab semua pertanyaan pengirim satu per satu agar tidak ada yang terlewat.",
    "Gimana kalau AI menyiapkan draf tindak lanjut untuk email yang belum dibalas lebih dari tiga hari?",
    "Coba buat templat balasan untuk menolak tawaran dengan halus tanpa menutup peluang kerja sama berikutnya.",
    "Usulan: saat membalas email berbahasa Inggris, tampilkan draf Inggris dan terjemahan Indonesianya berdampingan untuk dicek.",
    "Ide: minta AI memeriksa nada draf balasan agar tetap tegas tetapi tidak terdengar kasar.",
    "Gimana kalau setiap draf otomatis mencantumkan lampiran yang disebut di teks, lalu mengingatkan bila berkasnya belum dipilih?",
    "Coba buat tombol ringkas lalu balas, sehingga AI memahami utas panjang sebelum menyusun jawaban.",
    "Usulan: simpan draf yang belum selesai di satu daftar lintas akun supaya tidak hilang saat berpindah inbox.",
    "Ide: cari email lama berdasarkan nama proyek dan minta AI menyusun kronologi keputusannya.",
    "Gimana kalau pencarian bisa memakai bahasa alami, misalnya email tagihan internet bulan lalu dari semua akun?",
    "Coba buat arsip per proyek yang mengumpulkan email, lampiran, dan catatan tindak lanjut dalam satu tempat.",
    "Usulan: tandai email yang sudah selesai dengan status Beres agar inbox hanya berisi pekerjaan yang masih hidup.",
    "Ide: buat daftar email bintang yang belum ditindaklanjuti lebih dari seminggu untuk ditinjau ulang.",
    "Gimana kalau AI menyarankan label berdasarkan isi pesan, tetapi label baru hanya dibuat setelah kamu menyetujuinya?",
    "Coba kelompokkan lampiran berdasarkan jenisnya, seperti PDF, gambar, spreadsheet, dan dokumen presentasi.",
    "Usulan: tampilkan riwayat percakapan dengan satu pengirim dari semua akun dalam satu garis waktu.",
    "Ide: buat pencarian tersimpan untuk kata kunci penting seperti invoice, kontrak, undangan, dan persetujuan.",
    "Gimana kalau email yang sudah diarsipkan tetap bisa ditemukan lewat pencarian global tanpa harus membuka tiap akun?",
    "Coba aktifkan peringatan untuk email yang meniru bank, layanan AI, atau marketplace dan meminta kata sandi.",
    "Usulan: tampilkan alamat pengirim asli dengan jelas, bukan hanya nama tampilan, untuk membantu mengenali penipuan.",
    "Ide: buat daftar tautan mencurigakan di email masuk dan jangan buka tautannya sebelum kamu memeriksanya sendiri.",
    "Gimana kalau AI menandai email yang mendesak secara berlebihan, misalnya ancaman akun ditutup dalam satu jam?",
    "Coba pisahkan email keamanan seperti login baru, perubahan kata sandi, dan perangkat baru ke label Keamanan.",
    "Usulan: buat pengingat untuk mengganti kata sandi bila ada pemberitahuan login dari lokasi yang tidak dikenal.",
    "Ide: periksa lampiran yang tidak biasa dan tampilkan peringatan sebelum berkas diunduh atau dibuka.",
    "Gimana kalau kode verifikasi disembunyikan sebagian di pratinjau agar tidak mudah terlihat orang lain?",
    "Coba buat daftar layanan yang mengirim email ke tiap akun supaya mudah melacak akun mana yang terdaftar di mana.",
    "Usulan: tandai email yang meminta data pribadi sensitif dan sarankan verifikasi lewat situs resmi secara manual.",
    "Ide: kumpulkan semua email langganan berbayar dan tanpa biaya dalam satu daftar beserta tanggal perpanjangan berikutnya.",
    "Gimana kalau AI mendeteksi kenaikan harga langganan dari email tagihan dan menampilkannya sebagai peringatan?",
    "Coba buat ringkasan pengeluaran bulanan hanya dari struk dan invoice yang masuk lewat email.",
    "Usulan: tandai uji coba yang akan berubah jadi berbayar agar kamu bisa memutuskan sebelum tanggal penagihan.",
    "Ide: pisahkan email kupon, cashback, dan poin loyalitas supaya manfaat yang hampir kedaluwarsa tidak terbuang.",
    "Gimana kalau setiap invoice diringkas jadi nama layanan, nominal, tanggal, dan status pembayarannya?",
    "Coba buat label khusus untuk email dari layanan AI agar pemberitahuan kuota dan tagihan mudah dipantau.",
    "Usulan: tampilkan daftar pengirim promosi terbanyak dan beri pilihan berhenti berlangganan satu per satu.",
    "Ide: arsipkan struk pembelian berdasarkan toko dan bulan untuk memudahkan klaim garansi nanti.",
    "Gimana kalau email perjalanan seperti tiket, hotel, dan jadwal dikumpulkan jadi satu kartu perjalanan?",
    "Coba ubah email berisi jadwal menjadi draf acara kalender, lalu simpan hanya setelah kamu memeriksanya.",
    "Usulan: buat pengingat tindak lanjut dengan pilihan besok, tiga hari lagi, atau minggu depan langsung dari email.",
    "Ide: tandai email yang menunggu balasan orang lain dan tampilkan sudah berapa hari belum ada jawaban.",
    "Gimana kalau AI menyusun daftar janji yang kamu buat lewat email, lengkap dengan tanggal dan penerimanya?",
    "Coba buat mode tunda untuk email yang belum bisa dikerjakan hari ini agar muncul lagi pada waktu yang dipilih.",
    "Usulan: kelompokkan undangan rapat berdasarkan hari ini, besok, dan minggu ini di bagian atas inbox.",
    "Ide: minta AI membandingkan dua email jadwal yang berubah dan menunjukkan perbedaan waktunya.",
    "Gimana kalau email berisi tenggat otomatis masuk daftar tugas setelah kamu menekan tombol setuju?",
    "Coba buat ringkasan akhir hari berisi email yang sudah dibalas, yang tertunda, dan yang perlu dilanjutkan besok.",
    "Usulan: tampilkan zona waktu pengirim pada email undangan agar jadwal lintas negara tidak salah dibaca.",
    "Ide: minta AI membaca lampiran PDF lalu membuat ringkasan poin penting dan daftar tindakan.",
    "Gimana kalau semua lampiran dari satu proyek bisa diunduh sebagai satu paket setelah kamu memilihnya?",
    "Coba beri nama ulang lampiran secara rapi berdasarkan tanggal, pengirim, dan topik sebelum disimpan.",
    "Usulan: deteksi lampiran versi terbaru dalam utas panjang agar kamu tidak membuka berkas lama.",
    "Ide: ubah tabel di lampiran spreadsheet menjadi ringkasan angka terpenting untuk dibaca cepat.",
    "Gimana kalau gambar lampiran dikelompokkan sebagai tangkapan layar, foto produk, dan dokumen pindai?",
    "Coba buat daftar berkas yang sering dikirim ulang supaya mudah dilampirkan lagi tanpa mencari folder.",
    "Usulan: peringatkan bila lampiran mengandung data pribadi sebelum kamu meneruskannya ke orang lain.",
    "Ide: simpan salinan lampiran penting ke folder proyek pilihanmu, bukan menumpuk di folder unduhan.",
    "Gimana kalau AI membuat daftar isi untuk dokumen panjang yang dilampirkan di email?",
    "Coba buat templat email untuk perkenalan proyek, penawaran jasa, dan permintaan kerja sama.",
    "Usulan: simpan tanda tangan berbeda untuk akun kerja, akun pribadi, dan akun layanan AI.",
    "Ide: minta beberapa AI memberi masukan pada satu draf penting, lalu kamu pilih gabungan terbaiknya.",
    "Gimana kalau Email Terpadu menampilkan saran tindakan berikutnya, misalnya balas, arsipkan, atau buat pengingat?",
    "Coba buat papan tindak lanjut email dengan kolom Baru, Menunggu, Dikerjakan, dan Selesai.",
    "Usulan: catat keputusan penting dari email ke catatan proyek agar tidak perlu membuka utas lama lagi.",
    "Ide: buat mode fokus yang menyembunyikan promosi dan notifikasi, hanya menyisakan email yang butuh keputusan.",
    "Gimana kalau kamu bisa menandai email sebagai bahan konten, riset, atau ide aplikasi langsung dari inbox?",
    "Coba buat laporan mingguan tentang pengirim tersibuk, topik terbanyak, dan email yang paling lama menunggu.",
    "Usulan: akhiri hari dengan tombol bersihkan inbox yang hanya mengarsipkan kategori yang sudah kamu setujui.",
  ],
  quota: [
    "Ide: buat papan Kuota yang menampilkan sisa jatah tanpa biaya dan berbayar tiap provider dalam satu pandangan.",
    "Gimana kalau setiap provider diberi indikator hijau, kuning, dan merah berdasarkan sisa kuota yang benar-benar terverifikasi?",
    "Coba tampilkan tanggal dan jam reset kuota berikutnya untuk tiap layanan AI agar jadwal kerja bisa direncanakan.",
    "Usulan: pisahkan kuota harian, mingguan, dan bulanan supaya jatah yang cepat hangus tidak tertukar dengan jatah jangka panjang.",
    "Ide: buat daftar provider tanpa biaya yang masih punya sisa jatah hari ini, diurutkan dari yang paling banyak.",
    "Gimana kalau kartu kuota menunjukkan pemakaian terakhir, sisa sekarang, dan perkiraan habis berdasarkan pola pakai?",
    "Coba tandai provider yang kuotanya belum diketahui sebagai Belum Dicek, bukan mengarang angka sisa.",
    "Usulan: tampilkan sumber data kuota, misalnya dari halaman akun, email pemberitahuan, atau catatan manualmu.",
    "Ide: buat ringkasan kuota pagi yang menyarankan layanan mana yang sebaiknya dipakai lebih dulu hari ini.",
    "Gimana kalau kuota semua akun AI milikmu digabung per provider, tetapi tetap bisa dibuka rinciannya per akun?",
    "Coba buat aturan failover: bila satu AI kehabisan kuota, tugas berikutnya diarahkan ke provider tanpa biaya lain yang masih tersedia.",
    "Usulan: siapkan urutan cadangan provider untuk chat, gambar, video, dan coding karena kebutuhan kuotanya berbeda.",
    "Ide: saat provider utama gagal karena batas pemakaian, tampilkan pilihan pindah manual sebelum tugas dikirim ulang.",
    "Gimana kalau Group Room otomatis melewati peserta yang kuotanya habis dan memberi alasan yang jelas?",
    "Coba buat daftar provider cadangan yang setara kualitasnya untuk tugas penting agar pekerjaan tidak berhenti di tengah jalan.",
    "Usulan: catat setiap perpindahan failover beserta penyebabnya supaya pola provider yang sering habis mudah terlihat.",
    "Ide: bagi tugas besar ke beberapa provider tanpa biaya secara bergantian agar satu akun tidak cepat terkuras.",
    "Gimana kalau tugas ringan diarahkan ke model hemat, sedangkan model kuat hanya dipakai untuk pekerjaan sulit?",
    "Coba buat mode hemat yang memilih provider tanpa biaya dulu dan hanya menyarankan berbayar bila kamu menyetujuinya.",
    "Usulan: tampilkan perkiraan konsumsi sebelum menjalankan tugas besar, lalu minta persetujuan bila diperkirakan boros.",
    "Ide: manfaatkan jatah Flow harian lebih dulu untuk klip prioritas karena sisa harian tidak menumpuk ke besok.",
    "Gimana kalau kamu membuat antrean klip Flow berdasarkan urutan penting, lalu kerjakan sebanyak jatah hari itu?",
    "Coba kunci prompt video sebelum render agar iterasi gagal dan penolakan tidak membakar kredit Flow percuma.",
    "Usulan: buat daftar cek prompt, rasio, durasi, dan referensi gambar sebelum menekan tombol buat video.",
    "Ide: simpan variasi prompt yang berhasil supaya klip berikutnya tidak perlu mengulang percobaan mahal.",
    "Gimana kalau klip pendek uji gerak dibuat dulu sebelum memakai kredit untuk versi final yang lebih panjang?",
    "Coba catat kredit Flow yang terpakai per klip, termasuk percobaan yang ditolak, agar biaya sebenarnya terlihat.",
    "Usulan: buat pengingat sore bila jatah Flow harian masih tersisa dan ada antrean video yang belum dikerjakan.",
    "Ide: pisahkan anggaran kredit Flow untuk sambutan robot, konten harian, dan eksperimen agar satu proyek tidak menghabiskan semuanya.",
    "Gimana kalau sisa kredit bulanan Pro disimpan untuk revisi penting, sedangkan pekerjaan rutin memakai jatah harian?",
    "Coba buat peringatan saat kuota provider turun di bawah 20 persen agar kamu sempat menyiapkan cadangan.",
    "Usulan: kirim ringkasan peringatan kuota ke satu tempat saja, bukan notifikasi berulang yang mengganggu.",
    "Ide: tandai akun yang kuotanya akan reset malam ini supaya besok pagi bisa dipakai lebih dulu.",
    "Gimana kalau kalender kuota menampilkan reset harian, mingguan, dan bulanan dalam warna berbeda?",
    "Coba buat hitung mundur reset untuk provider yang paling sering kamu pakai.",
    "Usulan: tampilkan jam reset dalam zona waktu Indonesia agar tidak salah membaca jadwal provider luar negeri.",
    "Ide: buat daftar tugas yang menunggu reset kuota, lengkap dengan provider tujuan dan prioritasnya.",
    "Gimana kalau setelah reset, AkunHub menyarankan tugas tertunda yang paling layak dikerjakan duluan?",
    "Coba catat riwayat kehabisan kuota per provider untuk mengetahui jam berapa biasanya jatah mulai menipis.",
    "Usulan: beri label Kuota Menipis pada kartu akun AI yang sisanya rendah, tanpa mengubah status loginnya.",
    "Ide: gunakan model kecil untuk ringkasan, klasifikasi, dan draf awal agar model besar tersimpan untuk analisis mendalam.",
    "Gimana kalau prompt panjang dipadatkan dulu sebelum dikirim ke provider dengan batas token ketat?",
    "Coba buat templat prompt ringkas untuk tugas berulang supaya tidak mengirim instruksi panjang setiap kali.",
    "Usulan: simpan hasil jawaban AI yang bagus sebagai templat agar pertanyaan yang sama tidak ditanyakan berulang kali.",
    "Ide: gabungkan beberapa pertanyaan kecil menjadi satu permintaan terstruktur bila provider menghitung per panggilan.",
    "Gimana kalau konteks percakapan lama diringkas sebelum melanjutkan chat panjang yang boros token?",
    "Coba batasi jumlah peserta Group Room untuk topik sederhana dan gunakan peserta lengkap hanya untuk keputusan penting.",
    "Usulan: buat mode satu AI dulu, lalu tambahkan AI lain hanya bila jawaban pertama belum cukup.",
    "Ide: hindari mengirim lampiran besar yang sama ke banyak provider; kirim ringkasannya dulu untuk penilaian awal.",
    "Gimana kalau gambar diuji dalam ukuran kecil sebelum meminta versi resolusi tinggi yang lebih mahal kuotanya?",
    "Coba buat anggaran token per proyek, misalnya AkunHub, video, riset, dan konten media sosial.",
    "Usulan: tampilkan proyek yang paling boros kuota minggu ini beserta jenis tugas penyebabnya.",
    "Ide: beri batas pemakaian harian untuk eksperimen supaya kuota pekerjaan utama tetap aman.",
    "Gimana kalau setiap tugas besar wajib memilih kategori anggaran sebelum dijalankan?",
    "Coba buat laporan biaya peluang: berapa tugas tanpa biaya yang berhasil diselesaikan tanpa memakai layanan berbayar.",
    "Usulan: pisahkan catatan kuota tanpa biaya, kredit bonus, dan paket berbayar agar tidak tercampur.",
    "Ide: tandai kredit bonus yang masa berlakunya pendek dan prioritaskan pemakaiannya sebelum kedaluwarsa.",
    "Gimana kalau provider berbayar hanya muncul sebagai pilihan setelah semua jalur tanpa biaya yang layak habis?",
    "Coba buat daftar tanggal kedaluwarsa kredit untuk semua layanan agar tidak ada jatah hangus tanpa disadari.",
    "Usulan: hitung rata-rata pemakaian per hari untuk memperkirakan apakah paket sekarang cukup sampai akhir siklus.",
    "Ide: buat kartu kuota per akun Muse, ChatGPT, Gemini, dan provider lain dengan sisa serta reset masing-masing.",
    "Gimana kalau akun yang jarang dipakai disarankan untuk tugas ringan agar akun utama tetap punya jatah besar?",
    "Coba beri peran pada tiap akun, misalnya riset, coding, gambar, video, dan cadangan darurat.",
    "Usulan: tampilkan akun dengan sisa kuota terbanyak untuk provider yang sama sebelum membuka sesi baru.",
    "Ide: catat kapan terakhir tiap akun dipakai agar akun yang sudah reset tidak terlewat.",
    "Gimana kalau AkunHub menyarankan rotasi akun secara adil, bukan selalu memakai akun pertama sampai habis?",
    "Coba buat catatan manual cepat untuk kuota yang tidak bisa dibaca otomatis, lengkap dengan waktu pencatatannya.",
    "Usulan: tandai data kuota lama sebagai perlu dicek ulang bila sudah lewat waktu resetnya.",
    "Ide: samakan nama provider dan akun di menu Kuota dengan nama kartu akun agar tidak membingungkan.",
    "Gimana kalau pencarian kuota bisa memakai nama layanan, email akun, atau jenis tugas?",
    "Coba buat grafik pemakaian tujuh hari untuk melihat hari apa kuota paling cepat habis.",
    "Usulan: bandingkan pemakaian minggu ini dan minggu lalu tanpa membuat kesimpulan dari data yang belum lengkap.",
    "Ide: tampilkan tugas yang paling banyak menghabiskan kredit, misalnya render video atau analisis dokumen panjang.",
    "Gimana kalau laporan kuota mingguan menyertakan saran penghematan yang spesifik, bukan sekadar angka?",
    "Coba buat daftar provider tanpa biaya yang paling stabil berdasarkan riwayat gagal dan batas pemakaiannya.",
    "Usulan: catat perubahan batas tanpa biaya provider dari waktu ke waktu agar strategi failover tetap akurat.",
    "Ide: buat skor keandalan sederhana dari keberhasilan tugas, kecepatan, dan sisa kuota tiap provider.",
    "Gimana kalau kamu meninjau provider yang tidak pernah dipakai lalu memutuskan tetap disimpan atau diarsipkan?",
    "Coba ekspor laporan kuota ke berkas untuk arsip bulanan dan perbandingan antar siklus.",
    "Usulan: tampilkan total tugas selesai, gagal karena kuota, dan berhasil lewat failover dalam satu ringkasan.",
    "Ide: buat jadwal pemakaian provider tanpa biaya berdasarkan jam reset agar jatah tidak terbuang di akhir hari.",
    "Gimana kalau pekerjaan video dijadwalkan saat jatah Flow baru reset, sedangkan riset memakai provider chat tanpa biaya?",
    "Coba buat daftar tugas fleksibel yang bisa dikerjakan kapan pun ada kuota tanpa biaya tersisa.",
    "Usulan: siapkan antrean malam untuk tugas yang tidak mendesak, tetapi jalankan hanya setelah kamu menyetujui daftarnya.",
    "Ide: bagi hari jadi sesi riset, produksi, dan revisi agar pemakaian kuota lebih terkendali.",
    "Gimana kalau pengingat reset muncul sekali saja dan langsung menawarkan tugas berikutnya dari antrean?",
    "Coba buat mode akhir bulan untuk menghabiskan kredit yang akan kedaluwarsa pada tugas yang memang bermanfaat.",
    "Usulan: jangan memaksakan pemakaian kuota hanya karena akan hangus; simpan daftar ide berguna sebagai cadangan.",
    "Ide: buat kalender konten yang menyesuaikan jumlah klip dengan jatah Flow harian yang realistis.",
    "Gimana kalau satu hari khusus dipakai menguji provider tanpa biaya baru dengan tugas kecil yang aman?",
    "Coba dokumentasikan batas tanpa biaya tiap provider yang kamu temukan sendiri beserta tanggal pemeriksaannya.",
    "Usulan: buat tombol cek kuota yang membuka halaman resmi provider, bukan menebak sisa dari data lama.",
    "Ide: hubungkan pemberitahuan email tentang kuota ke menu Kuota setelah kamu meninjau isinya.",
    "Gimana kalau AI membantu membaca tangkapan layar halaman kuota dan mengubahnya jadi catatan terstruktur?",
    "Coba buat templat catatan kuota berisi provider, akun, sisa, reset, dan catatan khusus.",
    "Usulan: tampilkan peringatan bila dua catatan kuota untuk akun yang sama saling bertentangan.",
    "Ide: buat daftar provider yang mendukung ekspor data pemakaian agar laporan lebih mudah dibuat.",
    "Gimana kalau menu Kuota memberi rekomendasi provider berdasarkan jenis tugas dan sisa jatah saat ini?",
    "Coba buat simulasi sederhana: bila tugas ini dijalankan sekarang, provider mana yang paling hemat?",
    "Usulan: akhiri minggu dengan meninjau kuota terbuang, failover berhasil, dan rencana penghematan minggu berikutnya.",
  ],
  automation: [
    "Ide: buat workflow n8n perangkum email pagi yang mengumpulkan pesan penting lalu menyiapkan ringkasannya untuk kamu baca.",
    "Gimana kalau ringkasan email otomatis dipisah jadi perlu dibalas, tagihan, dan informasi biasa?",
    "Coba buat perangkum email per akun Gmail, Outlook, dan Proton agar sumber setiap pesan tetap jelas.",
    "Usulan: jalankan perangkum email dua kali sehari dan simpan hasilnya sebagai draf laporan, bukan langsung diteruskan.",
    "Ide: buat workflow yang menandai email berisi tenggat lalu menyusun daftar tugas untuk kamu setujui.",
    "Gimana kalau email tagihan diringkas jadi tabel layanan, nominal, dan tanggal jatuh tempo?",
    "Coba buat workflow pencari email lama berdasarkan kata kunci proyek dan ringkas kronologinya.",
    "Usulan: saring email promosi sebelum diringkas agar laporan pagi tidak dipenuhi iklan.",
    "Ide: buat perangkum utas panjang yang menampilkan keputusan terakhir dan pertanyaan yang masih terbuka.",
    "Gimana kalau hasil ringkasan email disimpan ke catatan harian agar mudah dicari kembali?",
    "Coba buat workflow auto-post yang menyiapkan draf caption, hashtag, dan jadwal, lalu menunggu persetujuanmu sebelum terbit.",
    "Usulan: buat antrean konten media sosial dengan status ide, draf, siap cek, dan sudah disetujui.",
    "Ide: ubah satu video panjang menjadi daftar usulan klip pendek beserta judul dan caption drafnya.",
    "Gimana kalau n8n memeriksa ukuran, rasio, dan durasi video sebelum konten masuk antrean posting?",
    "Coba buat kalender konten mingguan dari ide yang sudah kamu setujui, bukan dari topik acak.",
    "Usulan: siapkan versi caption berbeda untuk TikTok, Instagram, Facebook, dan Threads dari satu materi yang sama.",
    "Ide: buat workflow pengingat posting manual bila jalur tanpa biaya belum mendukung penerbitan otomatis.",
    "Gimana kalau setiap draf postingan dilengkapi daftar cek hak cipta, watermark, dan izin pemilik materi?",
    "Coba simpan riwayat konten yang sudah terbit agar topik yang sama tidak diulang terlalu cepat.",
    "Usulan: buat laporan performa konten sederhana dari data yang kamu masukkan sendiri untuk menentukan ide berikutnya.",
    "Ide: buat workflow riset tren harian yang mengumpulkan topik AI, aplikasi, dan video pendek dari sumber pilihanmu.",
    "Gimana kalau laporan tren pagi hanya menampilkan lima topik terkuat beserta alasan kenapa menarik?",
    "Coba pisahkan tren yang cocok untuk konten, tren untuk fitur AkunHub, dan tren yang cukup dipantau.",
    "Usulan: simpan tren harian ke arsip mingguan agar perubahan topik dari hari ke hari terlihat.",
    "Ide: buat workflow yang membandingkan tren hari ini dengan kemarin dan menandai topik yang sedang naik.",
    "Gimana kalau setiap tren dilengkapi usulan sudut konten dan perkiraan kesulitan produksinya?",
    "Coba batasi sumber riset ke situs yang kamu percaya agar laporan tidak dipenuhi kabar tidak jelas.",
    "Usulan: minta AI memberi label fakta, opini, dan rumor pada hasil riset tren.",
    "Ide: buat daftar kata kunci tren untuk niche robot AI, akun AI, dan aplikasi produktivitas.",
    "Gimana kalau laporan tren diakhiri tiga ide konten yang bisa dibuat dengan jalur tanpa biaya?",
    "Coba buat workflow balas DM yang hanya menyusun draf jawaban dan menunggu kamu menekan setuju.",
    "Usulan: kelompokkan DM masuk jadi pertanyaan harga, kerja sama, dukungan, dan spam.",
    "Ide: buat templat draf balasan untuk pertanyaan yang sering muncul, dengan ruang untuk menyesuaikan nama pengirim.",
    "Gimana kalau DM berisi tautan mencurigakan ditandai dan tidak dibalas otomatis?",
    "Coba buat ringkasan DM belum dibalas setiap sore agar percakapan penting tidak tenggelam.",
    "Usulan: tandai DM dari calon klien atau mitra sebagai prioritas dan tampilkan di bagian atas antrean.",
    "Ide: buat workflow yang mengubah pertanyaan DM menjadi daftar FAQ untuk konten berikutnya.",
    "Gimana kalau balasan DM berbahasa Inggris disiapkan dalam dua versi untuk kamu periksa artinya?",
    "Coba simpan riwayat draf yang kamu ubah agar templat balasan berikutnya makin sesuai gaya bicaramu.",
    "Usulan: buat pengingat tindak lanjut DM yang sudah dibaca tetapi belum dijawab lebih dari sehari.",
    "Ide: buat workflow laporan kuota harian yang merangkum sisa jatah provider tanpa biaya dan berbayar.",
    "Gimana kalau laporan kuota menyoroti provider yang akan reset malam ini dan yang hampir habis?",
    "Coba buat laporan kredit Flow yang mencatat pemakaian harian, sisa jatah, dan antrean klip berikutnya.",
    "Usulan: kirim laporan kuota sebagai draf ringkasan di AkunHub agar kamu bisa memeriksanya sebelum dibagikan.",
    "Ide: buat workflow yang memperingatkan saat kuota provider turun di bawah batas yang kamu tentukan.",
    "Gimana kalau laporan mingguan menunjukkan provider paling boros dan tugas penyebabnya?",
    "Coba gabungkan data kuota manual dan pemberitahuan email ke satu tabel laporan yang rapi.",
    "Usulan: tandai data kuota yang sudah kedaluwarsa agar laporan tidak memakai angka lama.",
    "Ide: buat workflow pengingat memakai jatah harian yang akan hangus untuk tugas dari antrean prioritas.",
    "Gimana kalau laporan kuota memberi saran failover untuk besok berdasarkan sisa jatah hari ini?",
    "Coba buat jadwal n8n pagi untuk ringkasan email, siang untuk riset tren, dan sore untuk laporan kuota.",
    "Usulan: tampilkan jadwal semua workflow dalam satu kalender agar tidak ada proses berat berjalan bersamaan.",
    "Ide: buat tombol jeda semua otomasi untuk hari libur atau saat kamu ingin memeriksa sistem secara manual.",
    "Gimana kalau workflow penting hanya berjalan pada hari kerja, sedangkan riset tren tetap harian?",
    "Coba atur jeda antar workflow agar provider tanpa biaya tidak terkena batas pemakaian karena permintaan beruntun.",
    "Usulan: buat jadwal khusus akhir bulan untuk laporan kuota, arsip email, dan peninjauan konten.",
    "Ide: tambahkan pengingat sebelum workflow besar berjalan agar kamu bisa membatalkannya bila perlu.",
    "Gimana kalau jadwal otomasi menyesuaikan zona waktu Indonesia dan menampilkan waktu jalan berikutnya?",
    "Coba buat mode uji jadwal yang menjalankan workflow dengan data contoh tanpa mengirim apa pun.",
    "Usulan: catat waktu mulai, selesai, dan hasil tiap workflow agar jadwal yang bermasalah mudah ditemukan.",
    "Ide: buat workflow persetujuan berjenjang: AI menyiapkan draf, kamu memeriksa, lalu proses lanjut hanya setelah disetujui.",
    "Gimana kalau setiap hasil otomasi punya tombol setujui, ubah, dan tolak yang jelas?",
    "Coba buat antrean persetujuan tunggal untuk draf email, postingan, balasan DM, dan laporan.",
    "Usulan: tampilkan ringkasan perubahan sebelum workflow mengubah label email atau memindahkan berkas.",
    "Ide: batasi otomasi awal hanya membaca dan merangkum, belum menghapus atau mengirim apa pun.",
    "Gimana kalau workflow yang gagal berhenti dengan aman dan menyimpan draf terakhir untuk diperiksa?",
    "Coba buat catatan audit sederhana berisi workflow, waktu jalan, data yang diproses, dan hasil akhirnya.",
    "Usulan: beri nama workflow yang jelas dalam Bahasa Indonesia agar mudah dikenali saat jumlahnya bertambah.",
    "Ide: buat folder workflow berdasarkan fungsi: Email, Konten, Riset, DM, dan Kuota.",
    "Gimana kalau setiap workflow dilengkapi deskripsi tujuan, pemicu, dan batas tindakan yang boleh dilakukan?",
    "Coba buat workflow pemantau kesalahan yang mengumpulkan kegagalan n8n jadi satu laporan harian.",
    "Usulan: atur percobaan ulang terbatas untuk kegagalan sementara, lalu berhenti dan beri peringatan bila tetap gagal.",
    "Ide: tampilkan pesan kesalahan asli dalam bahasa yang mudah dipahami, bukan hanya kode teknis.",
    "Gimana kalau workflow yang sering gagal otomatis dijeda dan ditandai perlu diperbaiki?",
    "Coba buat daftar cek sebelum mengaktifkan workflow baru: sumber data, izin, jadwal, dan hasil uji.",
    "Usulan: uji workflow dengan satu email, satu DM, atau satu konten dulu sebelum memakai data banyak.",
    "Ide: buat salinan cadangan konfigurasi workflow penting sebelum mengubah node atau jadwalnya.",
    "Gimana kalau perubahan workflow dicatat versinya agar mudah kembali ke pengaturan yang sebelumnya bekerja?",
    "Coba pisahkan kredensial tiap layanan dan jangan tampilkan token atau kata sandi di laporan otomasi.",
    "Usulan: tinjau izin workflow secara berkala dan cabut akses layanan yang sudah tidak dipakai.",
    "Ide: hubungkan n8n dengan daftar tugas AkunHub agar hasil riset tren berubah jadi ide yang bisa dipilih.",
    "Gimana kalau ringkasan email otomatis membuat usulan tugas, tetapi tugas baru aktif setelah kamu menyetujuinya?",
    "Coba buat workflow yang mengubah ide konten terpilih menjadi naskah, caption, dan daftar bahan visual.",
    "Usulan: simpan hasil otomasi ke folder proyek yang sesuai agar tidak tercecer di banyak tempat.",
    "Ide: buat workflow arsip mingguan untuk laporan tren, kuota, dan ringkasan email.",
    "Gimana kalau n8n menyiapkan bahan rapat atau laporan proyek dari email dan catatan yang kamu pilih?",
    "Coba buat workflow pengingat tenggat proyek berdasarkan tanggal yang kamu masukkan sendiri.",
    "Usulan: gabungkan laporan kuota dan antrean konten untuk menyarankan jadwal produksi yang realistis.",
    "Ide: buat dashboard otomasi yang menampilkan workflow aktif, terakhir jalan, dan yang menunggu persetujuan.",
    "Gimana kalau kamu meninjau semua otomasi sebulan sekali dan mematikan workflow yang tidak lagi memberi manfaat?",
    "Ide: buat workflow penyusun bahan video dari tren terpilih, lengkap dengan naskah draf dan daftar klip yang dibutuhkan.",
    "Gimana kalau n8n mengumpulkan komentar yang sering muncul lalu menyusun usulan topik konten berikutnya?",
    "Coba buat workflow pengingat memeriksa draf postingan yang sudah menunggu persetujuan lebih dari dua hari.",
    "Usulan: buat laporan otomasi mingguan berisi workflow teraktif, kegagalan terbanyak, dan waktu yang berhasil dihemat.",
    "Ide: buat workflow pembersih antrean yang menandai draf lama untuk kamu arsipkan atau hapus sendiri.",
    "Gimana kalau setiap workflow punya batas jumlah data per jalan agar tidak membebani layanan tanpa biaya?",
    "Coba buat templat workflow siap pakai untuk perangkum email, riset tren, dan laporan kuota.",
    "Usulan: beri label prioritas pada antrean persetujuan agar draf mendesak diperiksa lebih dulu.",
    "Ide: buat workflow pencatat ide cepat dari catatan suara atau teks yang kamu kirim ke satu folder masuk.",
    "Gimana kalau hasil otomasi yang bagus disimpan sebagai contoh agar workflow berikutnya menjaga gaya yang sama?",
  ],
};
function controllerMenuIdeaCounts() {
  return Object.fromEntries(Object.entries(CONTROLLER_MENU_IDEAS).map(([k, v]) => [k, v.length]));
}
let controllerPageTimer = null;
function controllerPageKind(page) {
  if (page === 'agent') return (typeof currentAgent !== 'undefined' && currentAgent === 'n8n') ? 'automation' : 'agents';
  return CONTROLLER_MENU_IDEAS[page] ? page : '';
}

/* ---------------- Mesin naskah 202 ucapan (v1.1.93) ----------------
 * Registri persis naskah lengkap user: sambutan 3 + lanjutan
 * 9 + berkala 50 + tujuh kategori kartu masing-masing 20 =
 * 202. Saran buka menu v1.1.98 dalam kategori
 * 'saran-<menu>' lewat mesin yang sama: random
 * terkontrol, riwayat, jeda diam 10 detik. */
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
  if (String(cat || '').startsWith('saran-')) return CONTROLLER_MENU_IDEAS[cat.slice(6)] || [];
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
  if (/(\bide\b|\bgagasan\b|\busulan\b|\bsaran\b|gimana kalau|coba )/i.test(t)) return { emotion: 'idea', arms: false };
  if (/^(mau|ada tugas|ada video|lanjut proyek|atau lu)/i.test(t)) return { emotion: 'idle', arms: true };
  if (t.includes('?')) return { emotion: 'thinking', arms: false };
  if (/(berhasil|sukses|selamat|mantap|siap & aktif|sistem hijau|aman terkendali|siap gas|gas otomasi)/i.test(t)) return { emotion: 'happy', arms: true };
  return { emotion: 'idle', arms: false }; /* penjelasan: gestur explain saat bicara */
}
function controllerScriptSpeak(cat, onDone) {
  if (!controllerVoice.on) { if (onDone) onDone(); return ''; }
  const drawn = controllerScriptDraw(cat);
  if (!drawn) { if (onDone) onDone(); return ''; }
  const gesture = controllerScriptGestureFor(cat, drawn.text);
  if (gesture.arms) controllerRaiseArms(3800);
  if (gesture.jump) controllerJump(1500);
  /* v1.2.0: sambutan = gerakan klip + audio bundel suara
   * cowok terkunci; lanjutan/berkala/kartu/saran menu =
   * audio bundel yang sama, bukan TTS Windows. */
  if (cat === 'sambutan'
    && controllerPlayGreetingClip(drawn.idx, drawn.text, onDone, gesture.emotion)) {
    return drawn.text;
  }
  if (controllerPlayFixed(cat, drawn.idx, drawn.text, onDone, gesture.emotion)) {
    return drawn.text;
  }
  controllerSpeak(drawn.text, onDone, { emotion: gesture.emotion }); /* cadangan bila audio bundel hilang */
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
  /* v1.1.98: sesudah sambutan + jeda 10 detik, tepat 1
   * saran pengendali, lalu jeda 10 detik, lanjutan, berkala. */
  controllerScriptSpeak(stage, () => controllerAmbientScheduleNext(
    stage === 'sambutan' ? 'saran-pengendali' : stage === 'saran-pengendali' ? 'lanjutan' : 'berkala'));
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
/* v1.2.1: tombol saran per menu di sidebar (user 2026-12-14:
 * "bagian sidebar ini kasih menu/pilihan mau dikasih saran atau
 * tidak. Kecuali saat klik Central Controller tetap ngomong").
 * Menu saran bisa dinyalakan/dimatikan per menu dan tersimpan;
 * Pengendali/Central Controller tidak ada tombol mati. */
const CONTROLLER_IDEA_TOGGLE_KEY = 'akunhub-saran-menu-v1';
function controllerIdeaEnabled(kind) {
  if (!kind || kind === 'pengendali') return true;
  try {
    const map = JSON.parse(localStorage.getItem(CONTROLLER_IDEA_TOGGLE_KEY) || '{}');
    return map[kind] !== false;
  } catch (e) { return true; }
}
function controllerIdeaSetEnabled(kind, on) {
  if (!kind || kind === 'pengendali') return true;
  let map = {};
  try { map = JSON.parse(localStorage.getItem(CONTROLLER_IDEA_TOGGLE_KEY) || '{}') || {}; } catch (e) { map = {}; }
  map[kind] = !!on;
  try { localStorage.setItem(CONTROLLER_IDEA_TOGGLE_KEY, JSON.stringify(map)); } catch (e) { /* abaikan */ }
  return !!on;
}
function controllerIdeaToggleHTML(kind) {
  const on = controllerIdeaEnabled(kind);
  return '<span class="idea-toggle' + (on ? ' on' : '') + '" data-idea-toggle="' + kind + '" role="switch" aria-checked="' + on + '"'
    + ' title="Saran ' + (on ? 'nyala — klik untuk matikan' : 'mati — klik untuk nyalakan') + '">' + (on ? '💡' : '○') + '</span>';
}
function controllerIdeaRenderToggles() {
  document.querySelectorAll('#sideNav .side-item').forEach((b) => {
    const kind = controllerPageKind(b.dataset.page);
    const old = b.querySelector('.idea-toggle');
    if (!kind || kind === 'pengendali') { if (old) old.remove(); return; }
    if (old) old.outerHTML = controllerIdeaToggleHTML(kind);
    else b.insertAdjacentHTML('beforeend', controllerIdeaToggleHTML(kind));
  });
}
function controllerPageSpeakSoon(page) {
  const kind = controllerPageKind(page);
  if (!kind || !controllerIdeaEnabled(kind)) return;
  if (controllerPageTimer) clearTimeout(controllerPageTimer);
  const attempt = () => {
    controllerPageTimer = null;
    if (controllerPageKind(typeof homePage !== 'undefined' ? homePage : '') !== kind) return;
    if (!controllerIdeaEnabled(kind)) return;
    if (!controllerVoice.on || controllerState.running || controllerState.phone || controllerState.listening) return;
    /* Klik kartu barusan sudah bicara: saran menu tetap
     * tepat 1, tapi menunggu jeda diam sesudahnya supaya
     * tidak dobel/tumpang tindih. */
    /* Jeda diam 10 detik berlaku juga antarucapan menu:
     * tunggu sisa jeda, lalu ucapkan tepat 1 saran menu
     * ini dengan profil suara yang sama v1.1.97. */
    const wait = controllerVoice.speaking ? 1000 : controllerScriptPauseRemaining();
    if (wait > 0) { controllerPageTimer = setTimeout(attempt, wait); return; }
    controllerScriptSpeak('saran-' + kind);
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
    + '<video class="ctrl-greet-video" muted playsinline preload="none"></video>'
    + '</span>';
}
/* v1.4.5 ikon expand/compress tombol layar penuh. */
function controllerFullscreenIconHTML() {
  const on = !!document.fullscreenElement;
  return '<svg viewBox="0 0 24 24" aria-hidden="true">'
    + (on
      ? '<path d="M9 4v5H4M15 4v5h5M9 20v-5H4M15 20v-5h5"/>'
      : '<path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/>')
    + '</svg>';
}
function controllerFullscreenSync() {
  const btn = document.querySelector('.ctrl-fullscreen-btn');
  if (!btn) return;
  const on = !!document.fullscreenElement;
  btn.innerHTML = controllerFullscreenIconHTML() + '<span>' + (on ? 'Keluar Layar Penuh' : 'Layar Penuh') + '</span>';
  btn.setAttribute('aria-pressed', String(on));
  btn.setAttribute('aria-label', on ? 'Keluar layar penuh Pengendali' : 'Layar penuh Pengendali');
  btn.classList.toggle('is-on', on);
}
/* Full satu layar: seluruh aplikasi (bukan hanya elemen
 * Pengendali) supaya modal VPN Semua Akun tetap bisa dibuka
 * dari status kanan atas saat layar penuh. Esc bawaan browser/
 * Electron keluar; suara video tetap bunyi. */
async function controllerFullscreenToggle() {
  try {
    if (document.fullscreenElement) await document.exitFullscreen();
    else await document.documentElement.requestFullscreen();
  } catch (e) {
    toast('Layar penuh tidak bisa dimulai di jendela ini — coba F11.');
  }
  controllerFullscreenSync();
}
document.addEventListener('fullscreenchange', controllerFullscreenSync);

function controllerHeaderHTML() {
  const tabs = [['pusat', 'Pengendali Pusat'], ['analitik', 'Analitik'], ['riwayat', 'Riwayat'], ['pengaturan', 'Pengaturan']];
  return '<header class="ctrl-topbar">'
    + '<button type="button" class="ctrl-brand" data-ctrl-act="goto" data-page="dashboard" title="Ke Dashboard">'
    + '<img class="app-logo" src="assets/akunhub-logo.png" alt="" /><b>AkunHub</b></button>'
    + '<nav class="ctrl-tabs" aria-label="Tab Pengendali">' + tabs.map(([id, label]) =>
      '<button type="button" class="ctrl-tab' + (controllerState.tab === id ? ' active' : '') + '" data-ctrl-act="tab" data-tab="' + id + '">' + label + '</button>').join('') + '</nav>'
    /* v1.1.87 (user 10:02-10:05): Admin, lonceng, avatar A
     * dihilangkan. */
    /* v1.4.5 (user: tombol speaker diganti tombol layar penuh
     * Pengendali): di tempat bekas tombol speaker (kanan atas
     * topbar). Pencet = full satu layar, pencet lagi/Esc balik.
     * Suara tetap bunyi (video tidak disentuh). */
    /* v1.5.0 (user): menu Layar Penuh dihilangkan, layar
     * tetap penuh; tempatnya diganti VPN/Proxy. */
    + (typeof controllerVideoHeaderPillHTML === 'function' ? controllerVideoHeaderPillHTML() : '')
    + '</header>';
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
        return 'KESELURUHAN ucapan tetap (naskah 202 + saran menu 900) memakai suara cowok terkunci pilihanmu dari audio bundel di aplikasi, sama di semua menu; klip sambutan gerakannya saja, suaranya dari audio bundel itu. Perintah bebas dinamis dibacakan suara Windows ' + (cur ? cur.name : '-') + ' profil mendekati (pitch 1,5 rate 1,02) — jujur, itu pendekatan, bukan suara yang sama persis.';
      })(),
      '<button type="button" class="prov-btn" data-ctrl-act="voice-test">Tes Suara</button>')
    + row('Kuota / API key', 'Sisa kuota provider hanya terbaca dengan API key. Setting-nya di Providers dan Endpoint.',
      '<button type="button" class="prov-btn" data-ctrl-act="goto" data-page="providers">Providers</button>'
      + '<button type="button" class="prov-btn" data-ctrl-act="goto" data-page="endpoint">Endpoint</button>')
    + row('Skill', 'Pusat Skill belum terpasang. Prompt tersimpan dikelola di Prompt Library.',
      '<button type="button" class="prov-btn" data-ctrl-act="goto" data-page="prompts">Prompt Library</button>')
    + '<div class="media-row-actions"><button type="button" class="prov-btn primary" data-ctrl-act="goto" data-page="settings">Buka Pengaturan lengkap</button></div></section>';
}
/* v1.5.20 TELEPON PENGENDALI — satu menu Bicara + Telepon,
 * tampilan panel kanan. Jujur di muka: ini BUKAN telepon Muse
 * asli dan bukan panggilan ke nomor mana pun; ini mode suara
 * AkunHub sendiri: mikrofon mendengar suara user -> perintah/
 * pertanyaan dikirim ke AI pilihan user di AkunHub (akun AI
 * yang sudah login, lewat mesin Pengendali/Group Room yang
 * sama, gerbang persetujuan kirim/posting tetap berlaku) ->
 * jawaban dibacakan suara robot Pengendali -> dengar lagi.
 * Ide/saran perintah AkunHub bisa diklik atau diucapkan. */
const CONTROLLER_PHONE_IDEAS = [
  'Kasih saya ide konten hari ini',
  'Buat ringkasan grup marketing',
  'Cek akun AI mana yang siap sekarang',
  'Jalankan render video onboarding',
  'Aktifkan otomasi n8n backup data',
  'Kirim email laporan mingguan',
];
function controllerPhonePanelHTML() {
  if (!controllerState.phonePanel) return '';
  const srOk = !!(window.SpeechRecognition || window.webkitSpeechRecognition);
  const status = controllerState.listening ? '🔴 Mendengar… bicara sekarang'
    : controllerState.running ? '⏳ AI pilihanmu sedang menjawab…'
    : (typeof controllerVoice !== 'undefined' && controllerVoice.speaking) ? '🔊 Pengendali sedang bicara…'
    : controllerState.phone ? '📞 Telepon aktif — giliranmu bicara'
    : 'Siap — tekan Bicara sekali atau Mulai Telepon';
  let aiOptions = '<option value="">Otomatis — AI siap pertama + failover</option>';
  try {
    const { ai } = groupParticipants();
    aiOptions += ai.map((p) => '<option value="' + esc(p.id) + '"' + (controllerState.phoneAi === p.id ? ' selected' : '') + '>'
      + esc(p.name) + ' (' + esc(p.serviceName || '') + ')</option>').join('');
  } catch (e) {}
  const last = controllerState.convo.length ? controllerState.convo[controllerState.convo.length - 1] : null;
  return '<aside class="ctrl-phone-panel" aria-label="Telepon Pengendali">'
    + '<div class="ctrl-phone-head"><b>📞 Telepon Pengendali</b>'
    + '<button type="button" class="ctrl-phone-close" data-ctrl-act="phone-panel" aria-label="Tutup panel telepon">×</button></div>'
    + '<p class="ctrl-phone-honest">Jujur: ini <b>bukan telepon Muse asli</b> dan bukan panggilan ke nomor mana pun. Mode suara AkunHub: suaramu didengar, dijawab AI pilihanmu, dibacakan robot.</p>'
    + '<p class="ctrl-phone-status2">' + esc(status) + '</p>'
    + (srOk ? '' : '<p class="ctrl-phone-warn">Pengenalan suara tidak tersedia di perangkat ini — mikrofon tidak bisa dipakai di sini. Ketik perintah di kotak Pengendali, tetap dijawab + dibacakan.</p>')
    + '<label class="ctrl-phone-label" for="ctrlPhoneAi">AI yang menjawab</label>'
    + '<select id="ctrlPhoneAi" class="ctrl-phone-ai">' + aiOptions + '</select>'
    + '<p class="ctrl-phone-note">AI pilihan dicoba duluan; gagal/belum login = failover jujur. Pilihan tersimpan.</p>'
    + '<div class="ctrl-phone-actions">'
    + '<button type="button" class="ctrl-mic' + (controllerState.listening && !controllerState.phone ? ' listening' : '') + '" data-ctrl-act="mic">' + (controllerState.listening && !controllerState.phone ? '🔴 Mendengar…' : '🎤 Bicara sekali') + '</button>'
    + '<button type="button" class="ctrl-phone ' + (controllerState.phone ? 'ctrl-phone-end on' : 'ctrl-phone-start') + '" data-ctrl-act="phone">' + (controllerState.phone ? '🔴 Akhiri Telepon' : '📞 Mulai Telepon') + '</button>'
    + '</div>'
    + '<p class="ctrl-phone-note">Dengar → jawab suara → dengar lagi tanpa klik. Bilang “berhenti” untuk menutup; kirim/posting tetap butuh persetujuanmu.</p>'
    + '<h4>Ide &amp; saran perintah AkunHub</h4>'
    + '<div class="ctrl-phone-ideas">' + CONTROLLER_PHONE_IDEAS.map((t) =>
      '<button type="button" class="ctrl-phone-idea" data-ctrl-act="example" data-text="' + esc(t) + '">' + esc(t) + '</button>').join('') + '</div>'
    + '<p class="ctrl-phone-note">Klik ide untuk menjalankan, atau ucapkan saja saat telepon aktif.</p>'
    + (last ? '<h4>Percakapan terakhir</h4><div class="ctrl-phone-convo"><p><b>Kamu:</b> ' + esc(last.q) + '</p><p><b>Pengendali:</b> ' + esc(String(last.a).slice(0, 500)) + '</p></div>' : '')
    + '</aside>';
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
  else body = controllerVideoHTML()
    + '<section class="ctrl-command ctrl-vid-controls">'
    + '<div class="ctrl-command-row">'
    /* v1.5.20 satu menu Bicara + Telepon (panel kanan), bukan
     * dua tombol terpisah lagi. */
    + '<button type="button" class="ctrl-phone' + (controllerState.phone || controllerState.listening ? ' on' : '') + '" data-ctrl-act="phone-panel" title="Telepon Pengendali: bicara, AI pilihan menjawab dengan suara (bukan telepon Muse asli)">' + (controllerState.phone ? '📞 Telepon aktif' : controllerState.listening ? '🔴 Mendengar…' : '📞 Bicara + Telepon') + '</button>'
    + '<select id="ctrlMode" title="Peserta Group Room" aria-label="Peserta Group Room">'
    + '<option value="semua"' + (controllerState.mode === 'semua' ? ' selected' : '') + '>Semua AI</option>'
    + '<option value="satu"' + (controllerState.mode === 'satu' ? ' selected' : '') + '>Satu AI + failover</option></select>'
    + (controllerState.running
      ? '<button type="button" class="ctrl-run danger" data-ctrl-act="stop">Stop</button>'
      : '<button type="button" class="ctrl-run" data-ctrl-act="run">Jalankan →</button>')
    + '</div>'
    + (controllerState.phone ? '<p class="ctrl-phone-status">📞 Telepon Pengendali aktif — bicara saja, jawaban AI pilihanmu dibacakan, lalu saya dengarkan lagi. Bilang "berhenti" untuk selesai. (Mode suara AkunHub, bukan telepon Muse asli.)</p>' : '')
    + controllerPhonePanelHTML()
    /* v1.3.3 chip contoh perintah ("Buat ringkasan…") dihilangkan
     * dari depan video atas permintaan user — mengganggu
     * penglihatan, terasa menumpuk di depan video. Contoh yang
     * sama sudah ada di dalam video aslinya dan sebagai
     * placeholder kotak perintah; data + handler example tetap
     * ada, fungsi perintah tidak berubah. */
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
    + controllerHeaderHTML()
    + (controllerState.tab === 'pusat' ? '' : '<div class="ctrl-head"><div><span class="ctrl-dots" aria-hidden="true"><i></i><i></i><i></i></span>'
    + '<h2>Pengendali Pusat</h2>'
    + '<p>Pusat kendali AI — pantau, atur, dan jalankan otomatisasi dari satu tempat</p></div>'
    + '</div>') /* v1.3.0 pusat: judul dari video asli, tanpa head ganda */
    + body
    + '<footer class="ctrl-footer"><span>Total tugas: ' + (controllerRuns || []).length
    + ' • Sedang berjalan: ' + (controllerState.running ? 1 : 0) + ' • Selesai hari ini: ' + doneToday + '</span>'
    + '<span>Kuota: tidak terbaca tanpa API key</span>'
    + '<span>Langkah selesai: ' + stepsDone + '/' + stepsTotal + '</span></footer>'
    + '</div>';
  bindCustomLogoFallbacks();
  controllerVideoSync(); /* v1.3.0 video asli autoplay+loop+audio asli */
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
    /* v1.5.20 AI pilihan user (panel Telepon) dicoba duluan;
     * sisanya urutan pref + failover seperti sebelumnya. */
    if (controllerState.phoneAi) {
      if (a.id === controllerState.phoneAi) return -1;
      if (b.id === controllerState.phoneAi) return 1;
    }
    const ia = pref.indexOf(a.serviceId); const ib = pref.indexOf(b.serviceId);
    return (ia < 0 ? 99 : ia) - (ib < 0 ? 99 : ib);
  });
  if (controllerState.phoneAi && !ordered.some((p) => p.id === controllerState.phoneAi)) {
    const skippedChosen = gate.skipped.find((s) => s.p.id === controllerState.phoneAi);
    if (skippedChosen) step.note = 'AI pilihanmu belum siap (' + skippedChosen.p.name + ': ' + skippedChosen.reason + ') — failover ke AI siap lain.';
  }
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
  if (!controllerPlayFixed('tetap', 5, 'Siap, perintah diterima. Saya kerjakan sekarang.')) controllerSpeak('Siap, perintah diterima. Saya kerjakan sekarang.');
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
      if (!controllerPlayFixed('tetap', 3, 'Siap bro, telepon ditutup. Sampai jumpa.', () => controllerPhoneStop(true))) controllerSpeak('Siap bro, telepon ditutup. Sampai jumpa.', () => controllerPhoneStop(true));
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
      if (!controllerPlayFixed('tetap', 4, 'Saya tidak mendengar suara. Telepon saya tutup dulu ya bro.', () => controllerPhoneStop(true))) controllerSpeak('Saya tidak mendengar suara. Telepon saya tutup dulu ya bro.', () => controllerPhoneStop(true));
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
  controllerState.phonePanel = true; /* panel kanan tetap tampil selama telepon */
  controllerPhoneSilence = 0;
  controllerSetEmotion('happy', 3800);
  controllerRaiseArms(3800);
  if (homePage === 'pengendali') renderControllerPage();
  if (!controllerPlayFixed('tetap', 2, 'Mode telepon aktif bro. Bicara saja, saya dengarkan.', () => controllerPhoneListen())) controllerSpeak('Mode telepon aktif bro. Bicara saja, saya dengarkan.', () => controllerPhoneListen());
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
  if (act === 'fullscreen') { await controllerFullscreenToggle(); return; }
  if (act === 'net-panel') { if (typeof controllerVideoPanelSet === 'function') controllerVideoPanelSet(!controllerVideoPanelOpen); return; }
  if (act === 'net-panel-close') { if (typeof controllerVideoPanelSet === 'function') controllerVideoPanelSet(false); return; }
  if (act === 'vpn-panel-toggle') {
    /* v1.5.12: tidak ada nyalakan semua akun; arahkan ke cara per akun. */
    if (typeof controllerVideoPanelSet === 'function') controllerVideoPanelSet(false);
    if (typeof openVpnAllModal === 'function') openVpnAllModal();
    return;
  }
  if (act === 'vpn-all') { if (typeof controllerVideoPanelSet === 'function') controllerVideoPanelSet(false); if (typeof openVpnAllModal === 'function') openVpnAllModal(); return; }
  if (act === 'vpn-provider') { if (typeof controllerVideoPanelSet === 'function') controllerVideoPanelSet(false); if (typeof openVpnAllModal === 'function') openVpnAllModal(); return; }
  if (act === 'proxy-test') { if (typeof proxyAllTestNow === 'function') await proxyAllTestNow(); if (typeof controllerVideoStatusRefresh === 'function') controllerVideoStatusRefresh(); return; }
  if (act === 'proxy-toggle') { if (typeof controllerVideoPanelSet === 'function') controllerVideoPanelSet(false); if (typeof openVpnAllModal === 'function') openVpnAllModal(); return; }
  if (act === 'phone-panel') { controllerState.phonePanel = !controllerState.phonePanel; renderControllerPage(); return; }
  if (act === 'phone') { if (controllerState.phone) controllerPhoneStop(); else controllerPhoneStart(); return; }
  if (act === 'voice') { controllerSetVoice(!controllerVoice.on); if (controllerVoice.on && !controllerPlayFixed('tetap', 0, 'Suara pengendali nyala. Saya siap menjawab.', () => controllerAmbientResume())) controllerSpeak('Suara pengendali nyala. Saya siap menjawab.', () => controllerAmbientResume()); renderControllerPage(); return; }
  if (act === 'voice-test') { if (!controllerVoice.on) controllerSetVoice(true); if (!controllerPlayFixed('tetap', 1, 'Halo bro, ini suara pengendali. Semua AI siap, tinggal perintah.')) controllerSpeak('Halo bro, ini suara pengendali. Semua AI siap, tinggal perintah.'); return; }
  if (act === 'tab') { controllerState.tab = el.dataset.tab || 'pusat'; renderControllerPage(); if (controllerState.tab === 'pusat') controllerAmbientResume(); else { controllerStopGreetingClip(); controllerScriptCancelPending(); } return; }
  if (act === 'set-theme') { await setTheme(theme === 'dark' ? 'light' : 'dark'); applyTheme(); renderControllerPage(); return; }
  if (act === 'set-rows') { await setRows(rowsPerColumn + Number(el.dataset.d || 0)); renderControllerPage(); return; }
  if (act === 'set-zoom') { setZoom(zoomLevel + Number(el.dataset.d || 0)); renderControllerPage(); return; }
  if (act === 'set-sleep') { const m = Math.round(Number(el.dataset.min)); tabSleepMinutes = Number.isFinite(m) ? Math.min(120, Math.max(0, m)) : 5; await persist(); renderControllerPage(); return; }
  if (act === 'set-lang') { providersLang = el.dataset.lang === 'id' ? 'id' : 'en'; applySidebarLabels(); await persist(); renderControllerPage(); return; }
  if (act === 'set-email-auto') { emailState.autoCheck = !emailState.autoCheck; await persist(); if (typeof emailScheduleAuto === 'function') emailScheduleAuto(); renderControllerPage(); return; }
  if (act === 'example') {
    /* v1.4.3 (user: aktifkan tombol chip ini juga): klik chip
     * langsung menjalankan perintahnya ke fungsi nyata lewat
     * mesin Pengendali yang sama (Group Room / Render / Email /
     * n8n), bukan hanya mengisi kotak. Gerbang persetujuan
     * kirim/posting tetap berlaku di controllerPlan: chip email
     * berhenti di draf + persetujuan, tidak pernah terkirim
     * otomatis. */
    if (controllerState.running) { toast('Pengendali masih menjalankan perintah sebelumnya — tunggu selesai atau tekan Stop.'); return; }
    controllerState.text = el.dataset.text || '';
    renderControllerPage();
    await controllerRun();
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
document.addEventListener('change', async (e) => {
  if (e.target.id === 'ctrlMode') controllerState.mode = e.target.value;
  if (e.target.id === 'ctrlPhoneAi') {
    controllerState.phoneAi = e.target.value || '';
    try { localStorage.setItem('akunhub-ctrl-phone-ai', controllerState.phoneAi); } catch (err) {}
    toast(controllerState.phoneAi ? 'AI pilihan tersimpan — dicoba duluan saat Bicara/Telepon, failover tetap jalan.' : 'AI otomatis — AI siap pertama + failover.');
  }
  if ((e.target.id === 'ctrlVpnCountry' || e.target.id === 'ctrlVpnRegion')
    && typeof vpnAll !== 'undefined' && typeof vpnAllEntry === 'function') {
    const entry = vpnAllEntry(vpnAll.provider || 'bawaan');
    if (e.target.id === 'ctrlVpnCountry') { entry.country = e.target.value || ''; entry.region = ''; }
    else entry.region = entry.country ? (e.target.value || '') : '';
    await persist();
    if (typeof fillVpnAllModal === 'function') fillVpnAllModal();
    if (typeof controllerVideoPanelSet === 'function') controllerVideoPanelSet(true);
  }
});
document.addEventListener('keydown', (e) => {
  if (e.key !== 'Enter' || e.target.id !== 'ctrlInput') return;
  e.preventDefault();
  controllerState.text = e.target.value;
  controllerRun();
});
