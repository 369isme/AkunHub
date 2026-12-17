/* v1.3.0 VIDEO ASLI Pengendali Pusat (perintah user 2026-12-17).
 * File MP4 asli dipakai langsung: visual + audio identik 100%,
 * tanpa gambar ulang, tanpa crop, tanpa kompres ulang, tanpa TTS
 * menimpa. Arsitektur modular siap 10 video: satu menu, satu
 * pemutar, konfigurasi overlay per video.
 * v1.3.4 (user: masih kepotong itu): counter-zoom lebih awal
 * dan lebih kuat (frame lebih kecil sejak awal, ruang aman
 * besar) + lapisan judul lengkap yang menyatu natural di area
 * judul video 1, memudar masuk sebelum huruf P keluar frame
 * sumber (~detik 4,2-5,4), jadi tidak ada tulisan kepotong
 * yang terlihat. Jujur: huruf P itu sudah tidak ada di frame
 * sumber sejak ~detik 5,5; yang menutupinya lapisan judul
 * aplikasi dengan kata yang sama persis, file MP4-nya sendiri
 * tidak diubah sama sekali (checksum sama, audio asli utuh).
 * v1.3.3 (user: atur zoom sampai sebelum tulisan kepotong):
 * zoom bawaan video 1 dibatasi counter-zoom bertahap — frame
 * ditampilkan makin kecil dengan ruang aman di sekelilingnya
 * seiring zoom di dalam videonya, jadi ukuran tampak dashboard
 * berhenti di titik sebelum tulisan kepotong tepi. File video
 * tidak disentuh (checksum sama); jujur: huruf yang sudah
 * keluar frame di sumbernya tidak bisa dikembalikan tanpa
 * mengubah isi video. Video 2-9 tidak berzoom keluar frame,
 * tampil penuh seperti sebelumnya.
 * v1.3.2 (user bilang lanjut): 9 video unik terpasang semua,
 * bergiliran satu-satu tiap membuka Pengendali Pusat (1->2->...->9->1).
 * Dobel dicek dari checksum isi file, dihitung satu. Slot 10 kosong.
 * Overlay tiap video diperiksa sendiri dari frame awalnya (detik ~2):
 * tata letak kartu ketujuh video sama, jadi koordinat terukur yang
 * sama dipakai per video. Koordinat persen dari frame asli 1280x720,
 * jadi tetap akurat saat jendela berubah ukuran. */
const CONTROLLER_VIDEOS = [
  {
    id: 'video-1',
    src: 'assets/controller-video-1.mp4',
    sha256: 'fcf5f42a1b5d3c5d94b5de7f7c595e817b3e2bd8f049beba57c8453acca8edb6',
    width: 1280, height: 720,
    /* Counter-zoom: [detik, skala tampil]. Zoom di dalam video 1
     * mulai ~detik 2, huruf P menyentuh tepi ~detik 5 dan keluar
     * frame ~detik 5,5 (diukur dari frame sumber). Skala tampil
     * diturunkan seiring zoom itu supaya ukuran tampak berhenti
     * di titik sebelum kepotong dan frame punya ruang aman. */
    zoomCap: [[0, 0.97], [2, 0.945], [4, 0.90], [5, 0.865], [6, 0.84], [10, 0.80], [20, 0.77], [30, 0.76]],
    titleRepair: { from: 4.2, to: 5.4 },
    overlay: [
      { act: 'goto', page: 'group', kind: 'group', label: 'Group Room', x: 41.0, y: 4.4, w: 17.2, h: 10.0 },
      { act: 'goto', page: 'prompts', kind: 'skill', label: 'Skill', x: 15.8, y: 16.9, w: 16.4, h: 9.2 },
      { act: 'goto', page: 'quota', kind: 'quota', label: 'Kuota', x: 11.3, y: 33.1, w: 17.2, h: 9.2 },
      { act: 'goto', page: 'email', kind: 'email', label: 'Email', x: 12.5, y: 48.9, w: 17.2, h: 9.2 },
      { act: 'goto', page: 'agents', kind: 'agents', label: 'AI Agent', x: 67.8, y: 16.9, w: 16.6, h: 9.2 },
      { act: 'goto', page: 'render', kind: 'render', label: 'Render Video', x: 71.3, y: 33.1, w: 17.2, h: 9.2 },
      { act: 'goto', page: 'agent-n8n', kind: 'automation', label: 'Otomasi n8n', x: 70.3, y: 48.9, w: 17.2, h: 9.2 },
    ],
    command: { x: 18.1, y: 69.0, w: 50.2, h: 4.4 },
    run: { x: 69.5, y: 69.0, w: 12.9, h: 4.4 },
  },
  {
    id: 'video-2',
    src: 'assets/controller-video-2.mp4',
    sha256: '825b6fb36ba803dd158a52c547d13e413d25c0df0458b0ce8da31ad25fc0b207',
    width: 1280, height: 720,
    overlay: [
      { act: 'goto', page: 'group', kind: 'group', label: 'Group Room', x: 41.0, y: 4.4, w: 17.2, h: 10.0 },
      { act: 'goto', page: 'prompts', kind: 'skill', label: 'Skill', x: 15.8, y: 16.9, w: 16.4, h: 9.2 },
      { act: 'goto', page: 'quota', kind: 'quota', label: 'Kuota', x: 11.3, y: 33.1, w: 17.2, h: 9.2 },
      { act: 'goto', page: 'email', kind: 'email', label: 'Email', x: 12.5, y: 48.9, w: 17.2, h: 9.2 },
      { act: 'goto', page: 'agents', kind: 'agents', label: 'AI Agent', x: 67.8, y: 16.9, w: 16.6, h: 9.2 },
      { act: 'goto', page: 'render', kind: 'render', label: 'Render Video', x: 71.3, y: 33.1, w: 17.2, h: 9.2 },
      { act: 'goto', page: 'agent-n8n', kind: 'automation', label: 'Otomasi n8n', x: 70.3, y: 48.9, w: 17.2, h: 9.2 },
    ],
    command: { x: 18.1, y: 69.0, w: 50.2, h: 4.4 },
    run: { x: 69.5, y: 69.0, w: 12.9, h: 4.4 },
  },
  {
    id: 'video-3',
    src: 'assets/controller-video-3.mp4',
    sha256: 'd1731738a5ee0811bebd186793a801c8f200749d9018a4dcf7f6e87ecc4624ca',
    width: 1280, height: 720,
    overlay: [
      { act: 'goto', page: 'group', kind: 'group', label: 'Group Room', x: 41.0, y: 4.4, w: 17.2, h: 10.0 },
      { act: 'goto', page: 'prompts', kind: 'skill', label: 'Skill', x: 15.8, y: 16.9, w: 16.4, h: 9.2 },
      { act: 'goto', page: 'quota', kind: 'quota', label: 'Kuota', x: 11.3, y: 33.1, w: 17.2, h: 9.2 },
      { act: 'goto', page: 'email', kind: 'email', label: 'Email', x: 12.5, y: 48.9, w: 17.2, h: 9.2 },
      { act: 'goto', page: 'agents', kind: 'agents', label: 'AI Agent', x: 67.8, y: 16.9, w: 16.6, h: 9.2 },
      { act: 'goto', page: 'render', kind: 'render', label: 'Render Video', x: 71.3, y: 33.1, w: 17.2, h: 9.2 },
      { act: 'goto', page: 'agent-n8n', kind: 'automation', label: 'Otomasi n8n', x: 70.3, y: 48.9, w: 17.2, h: 9.2 },
    ],
    command: { x: 18.1, y: 69.0, w: 50.2, h: 4.4 },
    run: { x: 69.5, y: 69.0, w: 12.9, h: 4.4 },
  },
  {
    id: 'video-4',
    src: 'assets/controller-video-4.mp4',
    sha256: '09ea14da79e8dc67c9c3954aa56da19b3a9db6ce1ba0e4ac36972c832b9d4dd7',
    width: 1280, height: 720,
    overlay: [
      { act: 'goto', page: 'group', kind: 'group', label: 'Group Room', x: 41.0, y: 4.4, w: 17.2, h: 10.0 },
      { act: 'goto', page: 'prompts', kind: 'skill', label: 'Skill', x: 15.8, y: 16.9, w: 16.4, h: 9.2 },
      { act: 'goto', page: 'quota', kind: 'quota', label: 'Kuota', x: 11.3, y: 33.1, w: 17.2, h: 9.2 },
      { act: 'goto', page: 'email', kind: 'email', label: 'Email', x: 12.5, y: 48.9, w: 17.2, h: 9.2 },
      { act: 'goto', page: 'agents', kind: 'agents', label: 'AI Agent', x: 67.8, y: 16.9, w: 16.6, h: 9.2 },
      { act: 'goto', page: 'render', kind: 'render', label: 'Render Video', x: 71.3, y: 33.1, w: 17.2, h: 9.2 },
      { act: 'goto', page: 'agent-n8n', kind: 'automation', label: 'Otomasi n8n', x: 70.3, y: 48.9, w: 17.2, h: 9.2 },
    ],
    command: { x: 18.1, y: 69.0, w: 50.2, h: 4.4 },
    run: { x: 69.5, y: 69.0, w: 12.9, h: 4.4 },
  },
  {
    id: 'video-5',
    src: 'assets/controller-video-5.mp4',
    sha256: '7af0d1233e2d172d43150a832c74258883cde089dd929bd5375ff3c195c9d2a3',
    width: 1280, height: 720,
    overlay: [
      { act: 'goto', page: 'group', kind: 'group', label: 'Group Room', x: 41.0, y: 4.4, w: 17.2, h: 10.0 },
      { act: 'goto', page: 'prompts', kind: 'skill', label: 'Skill', x: 15.8, y: 16.9, w: 16.4, h: 9.2 },
      { act: 'goto', page: 'quota', kind: 'quota', label: 'Kuota', x: 11.3, y: 33.1, w: 17.2, h: 9.2 },
      { act: 'goto', page: 'email', kind: 'email', label: 'Email', x: 12.5, y: 48.9, w: 17.2, h: 9.2 },
      { act: 'goto', page: 'agents', kind: 'agents', label: 'AI Agent', x: 67.8, y: 16.9, w: 16.6, h: 9.2 },
      { act: 'goto', page: 'render', kind: 'render', label: 'Render Video', x: 71.3, y: 33.1, w: 17.2, h: 9.2 },
      { act: 'goto', page: 'agent-n8n', kind: 'automation', label: 'Otomasi n8n', x: 70.3, y: 48.9, w: 17.2, h: 9.2 },
    ],
    command: { x: 18.1, y: 69.0, w: 50.2, h: 4.4 },
    run: { x: 69.5, y: 69.0, w: 12.9, h: 4.4 },
  },
  {
    id: 'video-6',
    src: 'assets/controller-video-6.mp4',
    sha256: 'b4536e85164b1511cc9fa4fde5e76f10bf36f196d71b99e52075b5b75e4d69f1',
    width: 1280, height: 720,
    overlay: [
      { act: 'goto', page: 'group', kind: 'group', label: 'Group Room', x: 41.0, y: 4.4, w: 17.2, h: 10.0 },
      { act: 'goto', page: 'prompts', kind: 'skill', label: 'Skill', x: 15.8, y: 16.9, w: 16.4, h: 9.2 },
      { act: 'goto', page: 'quota', kind: 'quota', label: 'Kuota', x: 11.3, y: 33.1, w: 17.2, h: 9.2 },
      { act: 'goto', page: 'email', kind: 'email', label: 'Email', x: 12.5, y: 48.9, w: 17.2, h: 9.2 },
      { act: 'goto', page: 'agents', kind: 'agents', label: 'AI Agent', x: 67.8, y: 16.9, w: 16.6, h: 9.2 },
      { act: 'goto', page: 'render', kind: 'render', label: 'Render Video', x: 71.3, y: 33.1, w: 17.2, h: 9.2 },
      { act: 'goto', page: 'agent-n8n', kind: 'automation', label: 'Otomasi n8n', x: 70.3, y: 48.9, w: 17.2, h: 9.2 },
    ],
    command: { x: 18.1, y: 69.0, w: 50.2, h: 4.4 },
    run: { x: 69.5, y: 69.0, w: 12.9, h: 4.4 },
  },
  {
    id: 'video-7',
    src: 'assets/controller-video-7.mp4',
    sha256: '762c6a90e6127fb4f5caf603d781f097fac1b7a27f311779d2d1cf85a0d2b9c1',
    width: 1280, height: 720,
    overlay: [
      { act: 'goto', page: 'group', kind: 'group', label: 'Group Room', x: 41.0, y: 4.4, w: 17.2, h: 10.0 },
      { act: 'goto', page: 'prompts', kind: 'skill', label: 'Skill', x: 15.8, y: 16.9, w: 16.4, h: 9.2 },
      { act: 'goto', page: 'quota', kind: 'quota', label: 'Kuota', x: 11.3, y: 33.1, w: 17.2, h: 9.2 },
      { act: 'goto', page: 'email', kind: 'email', label: 'Email', x: 12.5, y: 48.9, w: 17.2, h: 9.2 },
      { act: 'goto', page: 'agents', kind: 'agents', label: 'AI Agent', x: 67.8, y: 16.9, w: 16.6, h: 9.2 },
      { act: 'goto', page: 'render', kind: 'render', label: 'Render Video', x: 71.3, y: 33.1, w: 17.2, h: 9.2 },
      { act: 'goto', page: 'agent-n8n', kind: 'automation', label: 'Otomasi n8n', x: 70.3, y: 48.9, w: 17.2, h: 9.2 },
    ],
    command: { x: 18.1, y: 69.0, w: 50.2, h: 4.4 },
    run: { x: 69.5, y: 69.0, w: 12.9, h: 4.4 },
  },
  {
    id: 'video-8',
    src: 'assets/controller-video-8.mp4',
    sha256: 'dd2e64413287a9ea63542dc8983a614e49aeed30e43f8ada38b9e4a90c4e0fa9',
    width: 1280, height: 720,
    overlay: [
      { act: 'goto', page: 'group', kind: 'group', label: 'Group Room', x: 41.0, y: 4.4, w: 17.2, h: 10.0 },
      { act: 'goto', page: 'prompts', kind: 'skill', label: 'Skill', x: 15.8, y: 16.9, w: 16.4, h: 9.2 },
      { act: 'goto', page: 'quota', kind: 'quota', label: 'Kuota', x: 11.3, y: 33.1, w: 17.2, h: 9.2 },
      { act: 'goto', page: 'email', kind: 'email', label: 'Email', x: 12.5, y: 48.9, w: 17.2, h: 9.2 },
      { act: 'goto', page: 'agents', kind: 'agents', label: 'AI Agent', x: 67.8, y: 16.9, w: 16.6, h: 9.2 },
      { act: 'goto', page: 'render', kind: 'render', label: 'Render Video', x: 71.3, y: 33.1, w: 17.2, h: 9.2 },
      { act: 'goto', page: 'agent-n8n', kind: 'automation', label: 'Otomasi n8n', x: 70.3, y: 48.9, w: 17.2, h: 9.2 },
    ],
    command: { x: 18.1, y: 69.0, w: 50.2, h: 4.4 },
    run: { x: 69.5, y: 69.0, w: 12.9, h: 4.4 },
  },
  {
    id: 'video-9',
    src: 'assets/controller-video-9.mp4',
    sha256: 'fa2d32caa7ce47368bd32e30b34b4ecd4fe7154f5b1a6614b3788c54f0b1b6ca',
    width: 1280, height: 720,
    overlay: [
      { act: 'goto', page: 'group', kind: 'group', label: 'Group Room', x: 41.0, y: 4.4, w: 17.2, h: 10.0 },
      { act: 'goto', page: 'prompts', kind: 'skill', label: 'Skill', x: 15.8, y: 16.9, w: 16.4, h: 9.2 },
      { act: 'goto', page: 'quota', kind: 'quota', label: 'Kuota', x: 11.3, y: 33.1, w: 17.2, h: 9.2 },
      { act: 'goto', page: 'email', kind: 'email', label: 'Email', x: 12.5, y: 48.9, w: 17.2, h: 9.2 },
      { act: 'goto', page: 'agents', kind: 'agents', label: 'AI Agent', x: 67.8, y: 16.9, w: 16.6, h: 9.2 },
      { act: 'goto', page: 'render', kind: 'render', label: 'Render Video', x: 71.3, y: 33.1, w: 17.2, h: 9.2 },
      { act: 'goto', page: 'agent-n8n', kind: 'automation', label: 'Otomasi n8n', x: 70.3, y: 48.9, w: 17.2, h: 9.2 },
    ],
    command: { x: 18.1, y: 69.0, w: 50.2, h: 4.4 },
    run: { x: 69.5, y: 69.0, w: 12.9, h: 4.4 },
  },
  /* Slot video 10: kosong, menunggu file + instruksi user. */
  null,
];
const CONTROLLER_VIDEO_COUNT = CONTROLLER_VIDEOS.filter(Boolean).length;
const CONTROLLER_VIDEO_NEXT_KEY = 'akunhub-ctrl-video-next-v1';
let controllerVideoIndex = 0;
let controllerVideoSoundOn = false;

/* Giliran berikutnya tiap membuka Pengendali Pusat. Dipanggil hanya
 * saat pindah masuk ke menu (showHomePage), bukan tiap render ulang,
 * jadi ganti tab Analitik/Riwayat/Pengaturan tidak mengganti video.
 * Giliran tersimpan: tutup-buka aplikasi tetap lanjut urutannya. */
function controllerVideoAdvanceOnOpen() {
  let next = 0;
  try { next = parseInt(localStorage.getItem(CONTROLLER_VIDEO_NEXT_KEY), 10) || 0; } catch (e) {}
  if (!(next >= 0 && next < CONTROLLER_VIDEO_COUNT)) next = 0;
  controllerVideoIndex = next;
  try { localStorage.setItem(CONTROLLER_VIDEO_NEXT_KEY, String((next + 1) % CONTROLLER_VIDEO_COUNT)); } catch (e) {}
  return controllerVideoIndex;
}

function controllerVideoHTML() {
  const cfg = CONTROLLER_VIDEOS[controllerVideoIndex];
  if (!cfg) return '';
  const hot = cfg.overlay.map((o) =>
    '<button type="button" class="ctrl-vid-hot" data-ctrl-act="' + o.act + '" data-page="' + esc(o.page) + '" data-kind="' + esc(o.kind) + '"'
    + ' title="Buka ' + esc(o.label) + '" aria-label="Buka ' + esc(o.label) + '"'
    + ' style="left:' + o.x + '%;top:' + o.y + '%;width:' + o.w + '%;height:' + o.h + '%"></button>').join('');
  return '<section class="ctrl-vid-stage" data-video-index="' + controllerVideoIndex + '" aria-label="Pengendali Pusat video asli ' + (controllerVideoIndex + 1) + ' dari ' + CONTROLLER_VIDEO_COUNT + '">'
    + '<div class="ctrl-vid-wrap">'
    + '<video class="ctrl-vid" src="' + cfg.src + '" autoplay loop playsinline preload="auto"'
    + (controllerVideoSoundOn && controllerVoice.on ? '' : ' muted') + '></video>'
    + (cfg.titleRepair
      ? '<div class="ctrl-vid-title-repair" aria-hidden="true"><div class="ctrl-vid-dots"><span></span><span></span><span></span></div>'
        + '<div class="ctrl-vid-title">Pengendali Pusat</div>'
        + '<div class="ctrl-vid-subtitle">Pusat kendali AI — pantau, atur, dan jalankan otomatsasi<br />dari satu tempat</div></div>'
        + '<div class="ctrl-vid-server-repair" aria-hidden="true">Server: Online • Latensi 18ms • <span class="ctrl-vid-online">Online</span></div>'
        + '<div class="ctrl-vid-bottom-fade" aria-hidden="true"></div>'
      : '')
    + hot
    + '<input type="text" id="ctrlInput" class="ctrl-vid-input" value="' + esc(controllerState.text) + '"'
    + ' placeholder="Contoh: “Buat ringkasan grup marketing minggu ini…”" autocomplete="off" aria-label="Kotak Perintah"'
    + ' style="left:' + cfg.command.x + '%;top:' + cfg.command.y + '%;width:' + cfg.command.w + '%;height:' + cfg.command.h + '%" />'
    + (controllerState.running
      ? '<button type="button" class="ctrl-vid-hot ctrl-vid-run" data-ctrl-act="stop" title="Stop" aria-label="Stop"'
      : '<button type="button" class="ctrl-vid-hot ctrl-vid-run" data-ctrl-act="run" title="Jalankan" aria-label="Jalankan"')
    + ' style="left:' + cfg.run.x + '%;top:' + cfg.run.y + '%;width:' + cfg.run.w + '%;height:' + cfg.run.h + '%"></button>'
    + '</div></section>';
}

/* v1.3.3 counter-zoom: skala tampil frame mengikuti kurva
 * zoomCap video yang sedang jalan (hanya video 1). Overlay +
 * kotak perintah di dalam wrap ikut berskala, jadi tetap pas
 * di kartu/baris perintah video. Tanpa zoomCap: skala 1. */
function controllerVideoZoomScale(cfg, t) {
  if (!cfg || !cfg.zoomCap) return 1;
  const k = cfg.zoomCap;
  if (t <= k[0][0]) return k[0][1];
  for (let i = 1; i < k.length; i++) {
    if (t <= k[i][0]) {
      const a = k[i - 1], b = k[i];
      return a[1] + (b[1] - a[1]) * ((t - a[0]) / (b[0] - a[0]));
    }
  }
  return k[k.length - 1][1];
}
let controllerVideoZoomRaf = 0;
function controllerVideoZoomApply() {
  const v = document.querySelector('.ctrl-vid');
  const wrap = document.querySelector('.ctrl-vid-wrap');
  if (!v || !wrap) return;
  const cfg = CONTROLLER_VIDEOS[controllerVideoIndex];
  const t = v.currentTime || 0;
  const scale = controllerVideoZoomScale(cfg, t);
  wrap.style.transform = scale < 1 ? 'scale(' + scale.toFixed(4) + ')' : '';
  wrap.dataset.zoomScale = scale.toFixed(4);
  /* v1.3.4 lapisan judul lengkap: memudar masuk sebelum zoom
   * bawaan video 1 memotong judul di frame sumber, supaya
   * tidak ada tulisan kepotong yang terlihat. Di awal video
   * (judul asli masih utuh) lapisan ini transparan. */
  const repair = cfg && cfg.titleRepair ? Math.max(0, Math.min(1, (t - cfg.titleRepair.from) / (cfg.titleRepair.to - cfg.titleRepair.from))) : 0;
  wrap.querySelectorAll('.ctrl-vid-title-repair,.ctrl-vid-subtitle-repair,.ctrl-vid-server-repair').forEach((el) => { el.style.opacity = repair.toFixed(3); });
  const fade = wrap.querySelector('.ctrl-vid-bottom-fade');
  if (fade) fade.style.opacity = (0.55 + repair * 0.45).toFixed(3);
  wrap.dataset.titleRepair = repair.toFixed(3);
  /* Kotak perintah mengikuti baris perintah video yang ikut
   * membesar karena zoom bawaan (top naik seiring counter-zoom),
   * jadi tetap natural menyatu, tidak melayang di depan video.
   * Lewat ~detik 9 baris perintah asli sudah keluar frame
   * sumber; input pindah ke baris kontrol di bawah video
   * (fungsi sama) daripada menumpuk di atas robot. Saat user
   * sedang mengetik / ada isi, input tidak dipindah. */
  const input = document.getElementById('ctrlInput');
  if (input && cfg) {
    const runBtn = wrap.querySelector('.ctrl-vid-run');
    const busy = document.activeElement === input || input.value;
    if (cfg.zoomCap && t > 9 && !busy && input.parentElement === wrap) {
      const row = document.querySelector('.ctrl-command-row');
      const anchor = row && row.querySelector('.ctrl-run');
      if (row) { input.classList.add('ctrl-vid-input-below'); input.removeAttribute('style'); row.insertBefore(input, anchor || null); }
    } else if ((!cfg.zoomCap || t <= 9) && input.parentElement !== wrap && !busy) {
      input.classList.remove('ctrl-vid-input-below');
      wrap.appendChild(input);
    }
    if (input.parentElement === wrap) {
      /* Baris perintah video ikut membesar/menurun karena zoom
       * bawaan; posisi+ukuran input & hotspot Jalankan mengikuti
       * (terukur di detik 6) supaya tetap menyatu natural. */
      /* v1.3.4: posisi mengikuti waktu zoom bawaan (terukur
       * detik 2 baris perintah y69%, detik 6 y~83%), bukan
       * skala tampil, supaya input tetap persis di baris
       * perintah video walau counter-zoom lebih kuat. */
      const dz = cfg.zoomCap ? Math.max(0, Math.min(4.5, t - 2)) : 0;
      const top = cfg.command.y + dz * 3.4;
      input.style.left = (cfg.command.x - dz * 2).toFixed(2) + '%';
      input.style.top = top.toFixed(2) + '%';
      input.style.width = (cfg.command.w + dz * 3).toFixed(2) + '%';
      input.style.height = (cfg.command.h + dz * 0.9) + '%';
      if (runBtn) {
        runBtn.style.left = (cfg.run.x + dz * 0.8).toFixed(2) + '%';
        runBtn.style.top = top.toFixed(2) + '%';
        runBtn.style.width = (cfg.run.w + dz * 1.5).toFixed(2) + '%';
      }
    }
  }
}
function controllerVideoZoomLoop() {
  if (controllerVideoZoomRaf) return;
  const step = () => {
    controllerVideoZoomRaf = 0;
    const v = document.querySelector('.ctrl-vid');
    if (!v || v.paused || document.hidden) return;
    controllerVideoZoomApply();
    controllerVideoZoomRaf = requestAnimationFrame(step);
  };
  controllerVideoZoomRaf = requestAnimationFrame(step);
}
function controllerVideoSync() {
  const v = document.querySelector('.ctrl-vid');
  if (!v) return;
  const active = typeof homePage !== 'undefined' && homePage === 'pengendali' && controllerState.tab === 'pusat' && !document.hidden;
  if (!active) { try { v.pause(); } catch (e) {} return; }
  v.muted = !(controllerVideoSoundOn && controllerVoice.on);
  controllerVideoZoomApply();
  controllerVideoZoomLoop();
  const p = v.play();
  if (p && p.catch) p.catch(() => { v.muted = true; v.play().catch(() => {}); });
}
function controllerVideoStop() {
  const v = document.querySelector('.ctrl-vid');
  if (v) { try { v.pause(); } catch (e) {} }
}
/* Interaksi pertama mengaktifkan audio asli (kebijakan autoplay). */
document.addEventListener('pointerdown', function ctrlVidUnlock() {
  if (controllerVideoSoundOn) return;
  controllerVideoSoundOn = true;
  controllerVideoSync();
}, true);
document.addEventListener('visibilitychange', () => controllerVideoSync());
