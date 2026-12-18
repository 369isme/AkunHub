/* v1.4.4 (user: tombol bagian-bagian ini satuin, saat diklik
 * tidak muncul kolom lain, satukan jadi kayak kartunya; jangan
 * ubah karakter, jangan ubah warna): overlay klik menyatu persis
 * bentuk kartu asli — garis hover/klik menempel di tepi kartu
 * (bukan kotak kedua di dalamnya), tanpa efek mengecil yang
 * memisahkan kolom, tanpa tooltip title yang muncul sebagai
 * kolom lain. Karakter + warna video tidak diubah sama sekali.
 * v1.3.9 (user: tombol-tombolnya buat versi interaktif):
 * kartu + Jalankan + 4 chip contoh interaktif: hover glow
 * mengikuti bentuk kartu + warna aksen, pointer, efek tekan,
 * transisi halus (CSS murni). Chip lapisan klik di atas chip
 * bawaan video, klik mengisi kotak perintah. Transparan,
 * mengikuti zoom, video asli tidak diubah.
 * v1.3.8 (user: kolom overlay meleset saat video ke-zoom,
 * contoh perintah dobel/misah, pinggir kosong, hapus tombol
 * speaker tapi suara tetap ada): overlay tiap kartu + kotak
 * perintah + Jalankan mengikuti zoom bawaan video detik ke
 * detik (zoomTrack terukur dari frame tiap video, interpolasi
 * tiap frame), satu kolom perintah transparan tanpa placeholder
 * dobel (contoh di dalam video yang terlihat), stage full ke
 * pinggir tanpa counter-zoom mengecilkan, audio asli bunyi
 * otomatis/klik pertama di mana saja tanpa tombol speaker.
 * File MP4 tidak diubah, checksum sama.
 * v1.3.0 VIDEO ASLI Pengendali Pusat (perintah user 2026-12-17).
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
    /* zoomTrack terukur frame: [detik,sx,ox%,sy,oy%] */
    zoomTrack: [[0.0, 1.0, 0.0, 1.0, 0.0], [2.0, 1.009, -0.47, 1.01, 0.0], [3.0, 1.046, -2.34, 1.055, -0.56], [4.0, 1.109, -5.47, 1.135, -1.67], [5.0, 1.18, -9.06, 1.227, -2.78], [6.0, 1.241, -12.03, 1.282, -2.78], [7.0, 1.27, -13.44, 1.317, -3.33], [10.0, 1.26, -12.97, 1.317, -3.33], [15.0, 1.275, -13.59, 1.337, -2.78], [20.0, 1.285, -14.38, 1.337, -2.78], [25.0, 1.27, -13.44, 1.337, -2.78], [29.5, 1.28, -13.91, 1.337, -2.78]],
    commandExitAt: 9,
    titleRepair: { from: 4.2, to: 5.4 },
    overlay: [
      { act: 'goto', page: 'group', kind: 'group', label: 'Group Room', x: 41.1, y: 4.2, w: 17.1, h: 10.4 },
      { act: 'goto', page: 'prompts', kind: 'skill', label: 'Skill', x: 15.7, y: 17.0, w: 16.5, h: 10.4 },
      { act: 'goto', page: 'quota', kind: 'quota', label: 'Kuota', x: 11.2, y: 32.8, w: 17.4, h: 10.5 },
      { act: 'goto', page: 'email', kind: 'email', label: 'Email', x: 12.3, y: 48.3, w: 17.4, h: 10.5 },
      { act: 'goto', page: 'agents', kind: 'agents', label: 'AI Agent', x: 67.7, y: 16.7, w: 16.6, h: 10.4 },
      { act: 'goto', page: 'render', kind: 'render', label: 'Render Video', x: 71.3, y: 32.8, w: 17.3, h: 10.4 },
      { act: 'goto', page: 'agent-n8n', kind: 'automation', label: 'Otomasi n8n', x: 70.1, y: 48.3, w: 17.5, h: 10.5 },
    ],
    command: { x: 17.6, y: 68.4, w: 50.7, h: 5.2 },
    run: { x: 69.4, y: 68.4, w: 12.9, h: 5.2 },
  },
  {
    id: 'video-2',
    src: 'assets/controller-video-2.mp4',
    sha256: '825b6fb36ba803dd158a52c547d13e413d25c0df0458b0ce8da31ad25fc0b207',
    width: 1280, height: 720,
    /* zoomTrack terukur frame: [detik,sx,ox%,sy,oy%] */
    zoomTrack: [[0, 1, 0, 1, 0], [30, 1, 0, 1, 0]],
    overlay: [
      { act: 'goto', page: 'group', kind: 'group', label: 'Group Room', x: 41.1, y: 4.2, w: 17.1, h: 10.4 },
      { act: 'goto', page: 'prompts', kind: 'skill', label: 'Skill', x: 15.7, y: 17.0, w: 16.5, h: 10.4 },
      { act: 'goto', page: 'quota', kind: 'quota', label: 'Kuota', x: 11.2, y: 32.8, w: 17.4, h: 10.5 },
      { act: 'goto', page: 'email', kind: 'email', label: 'Email', x: 12.3, y: 48.3, w: 17.4, h: 10.5 },
      { act: 'goto', page: 'agents', kind: 'agents', label: 'AI Agent', x: 67.7, y: 16.7, w: 16.6, h: 10.4 },
      { act: 'goto', page: 'render', kind: 'render', label: 'Render Video', x: 71.3, y: 32.8, w: 17.3, h: 10.4 },
      { act: 'goto', page: 'agent-n8n', kind: 'automation', label: 'Otomasi n8n', x: 70.1, y: 48.3, w: 17.5, h: 10.5 },
    ],
    command: { x: 17.6, y: 68.4, w: 50.7, h: 5.2 },
    run: { x: 69.4, y: 68.4, w: 12.9, h: 5.2 },
  },
  {
    id: 'video-3',
    src: 'assets/controller-video-3.mp4',
    sha256: 'd1731738a5ee0811bebd186793a801c8f200749d9018a4dcf7f6e87ecc4624ca',
    width: 1280, height: 720,
    /* zoomTrack terukur frame: [detik,sx,ox%,sy,oy%] */
    zoomTrack: [[0, 1, 0, 1, 0], [30, 1, 0, 1, 0]],
    overlay: [
      { act: 'goto', page: 'group', kind: 'group', label: 'Group Room', x: 41.1, y: 4.2, w: 17.1, h: 10.4 },
      { act: 'goto', page: 'prompts', kind: 'skill', label: 'Skill', x: 15.7, y: 17.0, w: 16.5, h: 10.4 },
      { act: 'goto', page: 'quota', kind: 'quota', label: 'Kuota', x: 11.2, y: 32.8, w: 17.4, h: 10.5 },
      { act: 'goto', page: 'email', kind: 'email', label: 'Email', x: 12.3, y: 48.3, w: 17.4, h: 10.5 },
      { act: 'goto', page: 'agents', kind: 'agents', label: 'AI Agent', x: 67.7, y: 16.7, w: 16.6, h: 10.4 },
      { act: 'goto', page: 'render', kind: 'render', label: 'Render Video', x: 71.3, y: 32.8, w: 17.3, h: 10.4 },
      { act: 'goto', page: 'agent-n8n', kind: 'automation', label: 'Otomasi n8n', x: 70.1, y: 48.3, w: 17.5, h: 10.5 },
    ],
    command: { x: 17.6, y: 68.4, w: 50.7, h: 5.2 },
    run: { x: 69.4, y: 68.4, w: 12.9, h: 5.2 },
  },
  {
    id: 'video-4',
    src: 'assets/controller-video-4.mp4',
    sha256: '09ea14da79e8dc67c9c3954aa56da19b3a9db6ce1ba0e4ac36972c832b9d4dd7',
    width: 1280, height: 720,
    /* zoomTrack terukur frame: [detik,sx,ox%,sy,oy%] */
    zoomTrack: [[0, 1, 0, 1, 0], [30, 1, 0, 1, 0]],
    overlay: [
      { act: 'goto', page: 'group', kind: 'group', label: 'Group Room', x: 41.1, y: 4.2, w: 17.1, h: 10.4 },
      { act: 'goto', page: 'prompts', kind: 'skill', label: 'Skill', x: 15.7, y: 17.0, w: 16.5, h: 10.4 },
      { act: 'goto', page: 'quota', kind: 'quota', label: 'Kuota', x: 11.2, y: 32.8, w: 17.4, h: 10.5 },
      { act: 'goto', page: 'email', kind: 'email', label: 'Email', x: 12.3, y: 48.3, w: 17.4, h: 10.5 },
      { act: 'goto', page: 'agents', kind: 'agents', label: 'AI Agent', x: 67.7, y: 16.7, w: 16.6, h: 10.4 },
      { act: 'goto', page: 'render', kind: 'render', label: 'Render Video', x: 71.3, y: 32.8, w: 17.3, h: 10.4 },
      { act: 'goto', page: 'agent-n8n', kind: 'automation', label: 'Otomasi n8n', x: 70.1, y: 48.3, w: 17.5, h: 10.5 },
    ],
    command: { x: 17.6, y: 68.4, w: 50.7, h: 5.2 },
    run: { x: 69.4, y: 68.4, w: 12.9, h: 5.2 },
  },
  {
    id: 'video-5',
    src: 'assets/controller-video-5.mp4',
    sha256: '7af0d1233e2d172d43150a832c74258883cde089dd929bd5375ff3c195c9d2a3',
    width: 1280, height: 720,
    /* zoomTrack terukur frame: [detik,sx,ox%,sy,oy%] */
    zoomTrack: [[0.0, 1.0, 0.0, 1.0, 0.0], [6.0, 1.0, 0.0, 1.0, 0.0], [7.0, 1.01, -0.47, 1.008, 0.0], [8.0, 1.058, -2.97, 1.061, -0.28], [9.0, 1.03, -1.56, 1.031, -0.28], [10.0, 1.0, 0.0, 0.996, 0.28], [29.5, 1.0, 0.0, 0.996, 0.28]],
    overlay: [
      { act: 'goto', page: 'group', kind: 'group', label: 'Group Room', x: 41.1, y: 4.2, w: 17.1, h: 10.4 },
      { act: 'goto', page: 'prompts', kind: 'skill', label: 'Skill', x: 15.7, y: 17.0, w: 16.5, h: 10.4 },
      { act: 'goto', page: 'quota', kind: 'quota', label: 'Kuota', x: 11.2, y: 32.8, w: 17.4, h: 10.5 },
      { act: 'goto', page: 'email', kind: 'email', label: 'Email', x: 12.3, y: 48.3, w: 17.4, h: 10.5 },
      { act: 'goto', page: 'agents', kind: 'agents', label: 'AI Agent', x: 67.7, y: 16.7, w: 16.6, h: 10.4 },
      { act: 'goto', page: 'render', kind: 'render', label: 'Render Video', x: 71.3, y: 32.8, w: 17.3, h: 10.4 },
      { act: 'goto', page: 'agent-n8n', kind: 'automation', label: 'Otomasi n8n', x: 70.1, y: 48.3, w: 17.5, h: 10.5 },
    ],
    command: { x: 17.6, y: 68.4, w: 50.7, h: 5.2 },
    run: { x: 69.4, y: 68.4, w: 12.9, h: 5.2 },
  },
  {
    id: 'video-6',
    src: 'assets/controller-video-6.mp4',
    sha256: 'b4536e85164b1511cc9fa4fde5e76f10bf36f196d71b99e52075b5b75e4d69f1',
    width: 1280, height: 720,
    /* zoomTrack terukur frame: [detik,sx,ox%,sy,oy%] */
    zoomTrack: [[0.0, 1.0, 0.0, 1.0, 0.0], [6.0, 1.0, 0.0, 1.0, 0.0], [7.0, 1.018, -0.94, 1.017, -0.83], [8.0, 0.998, 0.16, 0.995, 0.28], [15.0, 0.998, 0.16, 0.995, 0.28], [16.0, 1.013, -0.62, 1.0, -0.28], [19.0, 1.013, -0.62, 1.017, -0.83], [20.0, 0.998, 0.16, 0.995, 0.28], [29.5, 0.998, 0.16, 0.995, 0.28]],
    overlay: [
      { act: 'goto', page: 'group', kind: 'group', label: 'Group Room', x: 41.1, y: 4.2, w: 17.1, h: 10.4 },
      { act: 'goto', page: 'prompts', kind: 'skill', label: 'Skill', x: 15.7, y: 17.0, w: 16.5, h: 10.4 },
      { act: 'goto', page: 'quota', kind: 'quota', label: 'Kuota', x: 11.2, y: 32.8, w: 17.4, h: 10.5 },
      { act: 'goto', page: 'email', kind: 'email', label: 'Email', x: 12.3, y: 48.3, w: 17.4, h: 10.5 },
      { act: 'goto', page: 'agents', kind: 'agents', label: 'AI Agent', x: 67.7, y: 16.7, w: 16.6, h: 10.4 },
      { act: 'goto', page: 'render', kind: 'render', label: 'Render Video', x: 71.3, y: 32.8, w: 17.3, h: 10.4 },
      { act: 'goto', page: 'agent-n8n', kind: 'automation', label: 'Otomasi n8n', x: 70.1, y: 48.3, w: 17.5, h: 10.5 },
    ],
    command: { x: 17.6, y: 68.4, w: 50.7, h: 5.2 },
    run: { x: 69.4, y: 68.4, w: 12.9, h: 5.2 },
  },
  {
    id: 'video-7',
    src: 'assets/controller-video-7.mp4',
    sha256: '762c6a90e6127fb4f5caf603d781f097fac1b7a27f311779d2d1cf85a0d2b9c1',
    width: 1280, height: 720,
    /* zoomTrack terukur frame: [detik,sx,ox%,sy,oy%] */
    zoomTrack: [[0.0, 1.0, 0.0, 1.0, 0.0], [6.0, 1.0, 0.0, 1.0, 0.0], [7.0, 1.053, -2.66, 1.053, -0.56], [8.0, 1.148, -7.34, 1.058, -0.56], [9.0, 1.146, -7.34, 1.152, -1.94], [15.0, 1.146, -7.34, 1.152, -1.94], [16.0, 1.124, -6.25, 1.129, -1.67], [17.0, 1.028, -1.41, 1.025, -0.28], [18.0, 1.003, -0.16, 1.005, -0.28], [23.0, 1.003, -0.16, 1.005, -0.28], [24.0, 1.119, -5.94, 1.12, -1.39], [25.0, 1.146, -7.34, 1.152, -1.94], [29.5, 1.146, -7.34, 1.152, -1.94]],
    overlay: [
      { act: 'goto', page: 'group', kind: 'group', label: 'Group Room', x: 41.1, y: 4.2, w: 17.1, h: 10.4 },
      { act: 'goto', page: 'prompts', kind: 'skill', label: 'Skill', x: 15.7, y: 17.0, w: 16.5, h: 10.4 },
      { act: 'goto', page: 'quota', kind: 'quota', label: 'Kuota', x: 11.2, y: 32.8, w: 17.4, h: 10.5 },
      { act: 'goto', page: 'email', kind: 'email', label: 'Email', x: 12.3, y: 48.3, w: 17.4, h: 10.5 },
      { act: 'goto', page: 'agents', kind: 'agents', label: 'AI Agent', x: 67.7, y: 16.7, w: 16.6, h: 10.4 },
      { act: 'goto', page: 'render', kind: 'render', label: 'Render Video', x: 71.3, y: 32.8, w: 17.3, h: 10.4 },
      { act: 'goto', page: 'agent-n8n', kind: 'automation', label: 'Otomasi n8n', x: 70.1, y: 48.3, w: 17.5, h: 10.5 },
    ],
    command: { x: 17.6, y: 68.4, w: 50.7, h: 5.2 },
    run: { x: 69.4, y: 68.4, w: 12.9, h: 5.2 },
  },
  {
    id: 'video-8',
    src: 'assets/controller-video-8.mp4',
    sha256: 'dd2e64413287a9ea63542dc8983a614e49aeed30e43f8ada38b9e4a90c4e0fa9',
    width: 1280, height: 720,
    /* zoomTrack terukur frame: [detik,sx,ox%,sy,oy%] */
    zoomTrack: [[0, 1, 0, 1, 0], [30, 1, 0, 1, 0]],
    overlay: [
      { act: 'goto', page: 'group', kind: 'group', label: 'Group Room', x: 41.1, y: 4.2, w: 17.1, h: 10.4 },
      { act: 'goto', page: 'prompts', kind: 'skill', label: 'Skill', x: 15.7, y: 17.0, w: 16.5, h: 10.4 },
      { act: 'goto', page: 'quota', kind: 'quota', label: 'Kuota', x: 11.2, y: 32.8, w: 17.4, h: 10.5 },
      { act: 'goto', page: 'email', kind: 'email', label: 'Email', x: 12.3, y: 48.3, w: 17.4, h: 10.5 },
      { act: 'goto', page: 'agents', kind: 'agents', label: 'AI Agent', x: 67.7, y: 16.7, w: 16.6, h: 10.4 },
      { act: 'goto', page: 'render', kind: 'render', label: 'Render Video', x: 71.3, y: 32.8, w: 17.3, h: 10.4 },
      { act: 'goto', page: 'agent-n8n', kind: 'automation', label: 'Otomasi n8n', x: 70.1, y: 48.3, w: 17.5, h: 10.5 },
    ],
    command: { x: 17.6, y: 68.4, w: 50.7, h: 5.2 },
    run: { x: 69.4, y: 68.4, w: 12.9, h: 5.2 },
  },
  {
    id: 'video-9',
    src: 'assets/controller-video-9.mp4',
    sha256: 'fa2d32caa7ce47368bd32e30b34b4ecd4fe7154f5b1a6614b3788c54f0b1b6ca',
    width: 1280, height: 720,
    /* zoomTrack terukur frame: [detik,sx,ox%,sy,oy%] */
    zoomTrack: [[0.0, 1.0, 0.0, 1.0, 0.0], [3.0, 1.0, 0.0, 1.0, 0.0], [4.0, 1.01, -0.47, 0.998, 0.0], [8.0, 1.013, -0.62, 1.0, -0.28], [9.0, 1.016, -0.78, 1.017, -0.83], [12.0, 1.009, -0.47, 1.015, -0.83], [15.0, 1.006, -0.31, 1.003, -0.28], [20.0, 1.018, -0.94, 1.016, -0.83], [25.0, 1.006, -0.31, 1.004, -0.28], [29.5, 1.006, -0.31, 1.004, -0.28]],
    overlay: [
      { act: 'goto', page: 'group', kind: 'group', label: 'Group Room', x: 41.1, y: 4.2, w: 17.1, h: 10.4 },
      { act: 'goto', page: 'prompts', kind: 'skill', label: 'Skill', x: 15.7, y: 17.0, w: 16.5, h: 10.4 },
      { act: 'goto', page: 'quota', kind: 'quota', label: 'Kuota', x: 11.2, y: 32.8, w: 17.4, h: 10.5 },
      { act: 'goto', page: 'email', kind: 'email', label: 'Email', x: 12.3, y: 48.3, w: 17.4, h: 10.5 },
      { act: 'goto', page: 'agents', kind: 'agents', label: 'AI Agent', x: 67.7, y: 16.7, w: 16.6, h: 10.4 },
      { act: 'goto', page: 'render', kind: 'render', label: 'Render Video', x: 71.3, y: 32.8, w: 17.3, h: 10.4 },
      { act: 'goto', page: 'agent-n8n', kind: 'automation', label: 'Otomasi n8n', x: 70.1, y: 48.3, w: 17.5, h: 10.5 },
    ],
    command: { x: 17.6, y: 68.4, w: 50.7, h: 5.2 },
    run: { x: 69.4, y: 68.4, w: 12.9, h: 5.2 },
  },
  /* Slot video 10: kosong, menunggu file + instruksi user. */
  null,
];
const CONTROLLER_VIDEO_COUNT = CONTROLLER_VIDEOS.filter(Boolean).length;
/* v1.3.9 chip contoh bawaan video (terukur frame awal 1280x720) */
const CONTROLLER_VIDEO_CHIPS = [
  { text: 'Buat ringkasan grup marketing', x: 16.0, y: 78.3, w: 15.6, h: 3.6 },
  { text: 'Jalankan render video onboarding', x: 32.4, y: 78.3, w: 17.6, h: 3.6 },
  { text: 'Kirim email laporan mingguan', x: 50.8, y: 78.3, w: 14.4, h: 3.6 },
  { text: 'Aktifkan otomasi n8n backup data', x: 66.0, y: 78.3, w: 16.4, h: 3.6 },
];
const CONTROLLER_VIDEO_NEXT_KEY = 'akunhub-ctrl-video-next-v1';
let controllerVideoIndex = 0;
let controllerVideoSoundOn = true; /* v1.3.8 coba bunyi otomatis; bila autoplay ditolak, klik pertama di mana saja mengaktifkan */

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
    '<button type="button" class="ctrl-vid-hot ctrl-vid-card" data-ctrl-act="' + o.act + '" data-page="' + esc(o.page) + '" data-kind="' + esc(o.kind) + '"'
    + ' aria-label="Buka ' + esc(o.label) + '"'
    + ' style="left:' + o.x + '%;top:' + o.y + '%;width:' + o.w + '%;height:' + o.h + '%"></button>').join('');
  return '<section class="ctrl-vid-stage" data-video-index="' + controllerVideoIndex + '" aria-label="Pengendali Pusat video asli ' + (controllerVideoIndex + 1) + ' dari ' + CONTROLLER_VIDEO_COUNT + '">'
    + '<div class="ctrl-vid-wrap">'
    + '<video class="ctrl-vid" src="' + cfg.src + '" autoplay loop playsinline preload="auto"'
    + (controllerVideoSoundOn ? '' : ' muted') + '></video>'
    + (cfg.titleRepair
      ? '<div class="ctrl-vid-title-cover" aria-hidden="true"></div>'
        + '<div class="ctrl-vid-title-repair" aria-hidden="true"><div class="ctrl-vid-dots"><span></span><span></span><span></span></div>'
        + '<div class="ctrl-vid-title">Pengendali Pusat</div>'
        + '<div class="ctrl-vid-subtitle">Pusat kendali AI — pantau, atur, dan jalankan otomatsasi<br />dari satu tempat</div></div>'
        + '<div class="ctrl-vid-server-repair" aria-hidden="true">Server: Online • Latensi 18ms • <span class="ctrl-vid-online">Online</span></div>'
        + '<div class="ctrl-vid-bottom-fade" aria-hidden="true"></div>'
      : '')
    + hot
    + CONTROLLER_VIDEO_CHIPS.map((c) =>
      '<button type="button" class="ctrl-vid-hot ctrl-vid-chip" data-ctrl-act="example" data-text="' + esc(c.text) + '"'
      + ' aria-label="Jalankan perintah: ' + esc(c.text) + '"'
      + ' style="left:' + c.x + '%;top:' + c.y + '%;width:' + c.w + '%;height:' + c.h + '%"></button>').join('')
    + '<input type="text" id="ctrlInput" class="ctrl-vid-input" value="' + esc(controllerState.text) + '"'
    + ' placeholder=" " autocomplete="off" aria-label="Kotak Perintah"'
    + ' style="left:' + cfg.command.x + '%;top:' + cfg.command.y + '%;width:' + cfg.command.w + '%;height:' + cfg.command.h + '%" />'
    + (controllerState.running
      ? '<button type="button" class="ctrl-vid-hot ctrl-vid-run" data-ctrl-act="stop" aria-label="Stop"'
      : '<button type="button" class="ctrl-vid-hot ctrl-vid-run" data-ctrl-act="run" aria-label="Jalankan"')
    + ' style="left:' + cfg.run.x + '%;top:' + cfg.run.y + '%;width:' + cfg.run.w + '%;height:' + cfg.run.h + '%"></button>'
    + '</div></section>';
}

/* v1.3.8 overlay mengikuti zoom bawaan video: zoomTrack
 * terukur dari frame tiap video (detik 0-29,5), diinterpolasi
 * tiap frame. x' = sx*x+ox, y' = sy*y+oy (persen frame), jadi
 * kolom klik selalu ngepas ke kartunya di detik berapa pun dan
 * ukuran jendela berapa pun (wrap = frame 16:9 full pinggir).
 * Stage tidak lagi dikecilkan counter-zoom (user: full ke
 * pinggir); judul video 1 yang kepotong sumber tetap ditutup
 * lapisan judul yang sama persis. */
function controllerVideoTrackAt(cfg, t) {
  const k = cfg && cfg.zoomTrack;
  if (!k || !k.length) return [1, 0, 1, 0];
  if (t <= k[0][0]) return k[0].slice(1);
  for (let i = 1; i < k.length; i++) {
    if (t <= k[i][0]) {
      const a = k[i - 1], b = k[i], f = (t - a[0]) / (b[0] - a[0]);
      return [1, 2, 3, 4].map((j) => a[j] + (b[j] - a[j]) * f);
    }
  }
  return k[k.length - 1].slice(1);
}
function controllerVideoPlace(el, r, tr) {
  if (!el || !r) return;
  el.style.left = (tr[0] * r.x + tr[1]).toFixed(2) + '%';
  el.style.top = (tr[2] * r.y + tr[3]).toFixed(2) + '%';
  el.style.width = (tr[0] * r.w).toFixed(2) + '%';
  el.style.height = (tr[2] * r.h).toFixed(2) + '%';
}
function controllerVideoZoomApply() {
  const v = document.querySelector('.ctrl-vid');
  const wrap = document.querySelector('.ctrl-vid-wrap');
  if (!v || !wrap) return;
  const cfg = CONTROLLER_VIDEOS[controllerVideoIndex];
  const t = v.currentTime || 0;
  const tr = controllerVideoTrackAt(cfg, t);
  wrap.style.transform = '';
  wrap.dataset.zoomTrack = tr.map((n) => n.toFixed(3)).join(',');
  wrap.querySelectorAll('.ctrl-vid-card').forEach((el, i) => controllerVideoPlace(el, cfg.overlay[i], tr));
  wrap.querySelectorAll('.ctrl-vid-chip').forEach((el, i) => controllerVideoPlace(el, CONTROLLER_VIDEO_CHIPS[i], tr));
  const repair = cfg && cfg.titleRepair ? Math.max(0, Math.min(1, (t - cfg.titleRepair.from) / (cfg.titleRepair.to - cfg.titleRepair.from))) : 0;
  wrap.querySelectorAll('.ctrl-vid-title-cover,.ctrl-vid-title-repair,.ctrl-vid-subtitle-repair,.ctrl-vid-server-repair').forEach((el) => { el.style.opacity = repair.toFixed(3); });
  const fade = wrap.querySelector('.ctrl-vid-bottom-fade');
  if (fade) fade.style.opacity = (0.55 + repair * 0.45).toFixed(3);
  wrap.dataset.titleRepair = repair.toFixed(3);
  const input = document.getElementById('ctrlInput');
  const runBtn = wrap.querySelector('.ctrl-vid-run');
  if (input && cfg) {
    const busy = document.activeElement === input || input.value;
    const exited = cfg.commandExitAt && t > cfg.commandExitAt;
    if (exited && !busy && input.parentElement === wrap) {
      const row = document.querySelector('.ctrl-command-row');
      const anchor = row && row.querySelector('.ctrl-run');
      if (row) { input.classList.add('ctrl-vid-input-below'); input.removeAttribute('style'); row.insertBefore(input, anchor || null); }
    } else if (!exited && input.parentElement !== wrap && !busy) {
      input.classList.remove('ctrl-vid-input-below');
      wrap.appendChild(input);
    }
    if (input.parentElement === wrap) {
      controllerVideoPlace(input, cfg.command, tr);
      input.style.fontSize = (1.08 * tr[0]).toFixed(3) + 'cqw';
    }
    if (runBtn) {
      controllerVideoPlace(runBtn, cfg.run, tr);
      runBtn.style.display = exited ? 'none' : '';
    }
  }
}
let controllerVideoZoomRaf = 0;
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
  v.muted = !controllerVideoSoundOn;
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
  controllerVideoSoundOn = true;
  const v = document.querySelector('.ctrl-vid');
  if (v && v.muted) controllerVideoSync();
}, true);
document.addEventListener('visibilitychange', () => controllerVideoSync());
