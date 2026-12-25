/* v1.4.9 lanjutan (user setuju): angka kartu Skill/Group Room/
 * AI Agent/Render/Otomasi juga asli ringkas seperti Email/
 * Kuota, bukan angka bawaan video. Dihitung nyata dari store,
 * jujur bila kosong, menyatu natural mengikuti zoom semua 9
 * video, karakter/warna/bentuk robot tidak berubah, versi
 * tidak tampil, MP4 utuh.
 * v1.4.8 (user pilih B logo+tulisan kecil, pas diklik tampil
 * panel timbul kayak A): pill status logo perisai VPN + logo
 * segi enam Proxy dengan tulisan kecil; klik salah satu membuka
 * panel timbul VPN & Proxy (nyala/mati + negara/kota + atur
 * negara), klik luar/Esc menutup. Ringkas tidak rame, versi
 * tidak tampil, karakter/warna/bentuk robot tidak berubah.
 * v1.4.7 (user: boleh ide proxy otomatis ganti kandidat +
 * angka kartu Email/Kuota asli; tapi terlalu rame, tampilan
 * status/kartu ringkas bersih): status kanan atas ringkas
 * (angka AI + VPN/Proxy + kode negara saja, detail lengkap di
 * aria-label), angka Email/Kuota asli ringkas menyatu di
 * kartunya mengikuti zoom. Karakter/warna/robot utuh.
 * v1.4.6 (user: ada proxy juga yang beneran nyala versi
 * di status kanan atas): segmen Proxy
 * terverifikasi di pill status yang sama, klik = nyala/mati
 * proxy semua akun (cek hidup + IP keluar dulu,
 * gagal jujur status tetap MATI + alasan). Karakter/warna/
 * bentuk robot tidak berubah, MP4 utuh.
 * v1.4.5 (user: tulisan "Server: Online • Latensi 18ms •
 * Online" bawaan video di kanan atas diganti status asli; pas
 * VPN nyala kasih apa gitu biar menarik dilihat): lapisan status
 * asli di semua 9 video — jumlah akun AI siap dihitung nyata
 * dari store (accounts) + VPN AKTIF/MATI negara/kota nyata dari
 * pengaturan VPN Semua Akun (vpnAll), tidak mengarang. Klik
 * status membuka menu VPN Semua Akun (nyala/mati dari situ).
 * Saat VPN aktif status menyala menarik: glow berdenyut, titik
 * berdenyut, bendera negara asli (assets/flags). Lapisan penutup
 * menyatu natural menutup tulisan bawaan video di semua detik
 * (termasuk saat zoom bawaan menggesernya), status mengikuti
 * zoom (ukuran + posisi, dijepit tetap di dalam frame supaya
 * tidak kepotong). Karakter/warna/bentuk robot tidak berubah,
 * file MP4 tidak diubah (checksum sama).
 * v1.4.4 (user: tombol bagian-bagian ini satuin, saat diklik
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
    /* chipTrack terukur frame [detik,dx%,dy%,skalaX,skalaY]: panel bawah turun
     * sendiri saat zoom, chip ikut panelnya (bukan zoom kartu). */
    chipTrack: [[0, 0, 0, 1, 1], [2, 0, 0, 1, 1], [3, -1.6, 0.84, 1.02, 1.02], [4, -2.9, 3.35, 1.05, 1.06], [5, -2.9, 10.29, 1.05, 1.06], [6, -2.9, 15.85, 1.05, 1.06], [7, -2.9, 17.24, 1.05, 1.06], [9, -2.9, 17.24, 1.05, 1.06]],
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
    chipTrack: [[0, 0, 0, 1, 1], [6, 0, 0, 1, 1], [8, -2.4, 2.17, 1.03, 1.03], [9, -1.2, 1.08, 1.015, 1.015], [10, 0, 0, 1, 1], [29.5, 0, 0, 1, 1]],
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
    chipTrack: [[0, 0, 0, 1, 1], [7, 0, 0, 1, 1], [8, -2.9, 4.32, 1.05, 1.06], [15, -2.9, 4.32, 1.05, 1.06], [17, -1.45, 2.16, 1.025, 1.03], [18, 0, 0, 1, 1], [23, 0, 0, 1, 1], [24, -2.9, 4.32, 1.05, 1.06], [29.5, -2.9, 4.32, 1.05, 1.06]],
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
/* v1.5.20 chip diukur ulang piksel dari frame asli 1280x720
 * (user: chip perintah semua ngepas, paling kiri juga): kotak
 * lama meleset 5-13px (chip kiri mulai 8px terlalu kiri dan
 * berakhir 13px kependekan, atasnya 4px terlalu bawah).
 * Batas asli chip: x 208-415 / 425-645 / 655-845 / 855-1075px,
 * y 548-582px — rect di bawah persis batas itu, garis hover
 * ngepas ke chip aslinya di semua chip termasuk paling kiri.
 * Panel bawah bergerak sendiri saat video zoom (tidak sama
 * dengan zoom kartu), jadi chip memakai transform panel
 * terukur di controllerVideoChipTransform. */
const CONTROLLER_VIDEO_CHIPS = [
  { text: 'Buat ringkasan grup marketing', x: 16.25, y: 76.11, w: 16.17, h: 4.72 },
  { text: 'Jalankan render video onboarding', x: 33.20, y: 76.11, w: 17.19, h: 4.72 },
  { text: 'Kirim email laporan mingguan', x: 51.17, y: 76.11, w: 14.84, h: 4.72 },
  { text: 'Aktifkan otomasi n8n backup data', x: 66.80, y: 76.11, w: 17.19, h: 4.72 },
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

/* v1.4.5 status asli kanan atas Pengendali. Angka akun = jumlah
 * akun nyata di store; VPN = pengaturan VPN Semua Akun yang ada
 * (vpnAll.active + provider/negara/kota tersimpan). Kota pihak
 * ketiga jujur: label keinginan, kota akhir di aplikasi VPN-nya. */
function controllerVideoStatusData() {
  /* v1.5.12: VPN per akun sendiri-sendiri. Status Pengendali
   * hanya hitungan ON/OFF akun yang IP keluarnya terbukti;
   * tidak ada nyalakan/matikan semua akun dari sini. */
  const list = (typeof accounts !== 'undefined' && Array.isArray(accounts)) ? accounts : [];
  const count = list.length;
  let onCount = 0; let proxyOnCount = 0;
  list.forEach((acc) => {
    if (typeof vpnStateOf === 'function' && vpnStateOf(acc).kind === 'on') {
      onCount += 1;
      if (typeof connModeOf === 'function' && connModeOf(acc) === 'free') proxyOnCount += 1;
    }
  });
  const on = onCount > 0;
  const vpnText = 'VPN ON ' + onCount;
  const proxyText = 'Proxy ON ' + proxyOnCount;
  const text = vpnText + ' \u2022 ' + proxyText;
  return { count, on, onCount, offCount: count - onCount, country: '', region: '', provider: 'bawaan', place: '', vpnText, pxPlace: '', proxyOn: proxyOnCount > 0, proxyBusy: false,
    proxyCountry: '', proxyText, proxyTest: '', text,
    aria: count + ' akun AI siap \u2022 VPN per akun ON ' + onCount + ' \u2022 OFF ' + (count - onCount),
    proxyAria: 'Proxy Bawaan per akun ON ' + proxyOnCount + ' (proxy terverifikasi, bukan tunnel VPN)',
    sig: text + '|' + count };
}
const CTRL_VID_SHIELD = '<svg class="ctrl-vid-status-logo" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3l7 3v5c0 5-3.5 8.5-7 10-3.5-1.5-7-5-7-10V6z"/></svg>';
const CTRL_VID_HEX = '<svg class="ctrl-vid-status-logo" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3l7.8 4.5v9L12 21l-7.8-4.5v-9z"/><circle cx="12" cy="12" r="2.6"/></svg>';
let controllerVideoPanelOpen = false;
function controllerVideoStatusInner(d) {
  const flag = d.on && d.country && typeof flagImgHTML === 'function'
    ? flagImgHTML(d.country).replace('class="flag-img"', 'class="flag-img ctrl-vid-status-flag"') : '';
  const pxFlag = d.proxyOn && d.proxyCountry && typeof flagImgHTML === 'function'
    ? flagImgHTML(d.proxyCountry).replace('class="flag-img"', 'class="flag-img ctrl-vid-status-flag"') : '';
  const exp = controllerVideoPanelOpen ? 'true' : 'false';
  return '<button type="button" class="ctrl-vid-status-seg" data-ctrl-act="net-panel" aria-haspopup="dialog" aria-expanded="' + exp + '"'
    + ' aria-label="' + esc(d.aria + '. Klik untuk membuka panel VPN dan Proxy.') + '">'
    + '<span class="ctrl-vid-status-dot" aria-hidden="true"></span>' + CTRL_VID_SHIELD + flag
    + '<span class="ctrl-vid-status-text">' + esc(d.vpnText) + '</span></button>'
    + '<span class="ctrl-vid-status-sep" aria-hidden="true"></span>'
    + '<button type="button" class="ctrl-vid-status-seg ctrl-vid-status-proxy' + (d.proxyOn ? ' is-proxy-on' : '') + (d.proxyBusy ? ' is-busy' : '') + '" data-ctrl-act="net-panel" aria-haspopup="dialog" aria-expanded="' + exp + '"'
    + ' aria-label="' + esc(d.proxyAria + '. Klik untuk membuka panel VPN dan Proxy.') + '">'
    + '<span class="ctrl-vid-status-proxy-dot" aria-hidden="true"></span>' + CTRL_VID_HEX + pxFlag
    + '<span class="ctrl-vid-status-text">' + esc(d.proxyText) + '</span></button>';
}
/* v1.5.9 (user: tambahin pilihan vpn, langsung kelihatan di
 * panel, tidak dilipat sembunyi): grid provider berlogo asli +
 * negara/wilayah bertanda Tersedia/Berbayar/Tidak tersedia sereal daftar
 * provider, memakai pengaturan VPN Semua Akun yang sama
 * (vpnAll) — bukan salinan terpisah. */
function controllerVideoVpnChoiceHTML(d) {
  if (typeof VPN_PROVIDERS === 'undefined' || typeof VPN_PROVIDER_LOGOS === 'undefined') return '';
  const provider = VPN_PROVIDERS[d.provider] ? d.provider : 'bawaan';
  const tiles = Object.keys(VPN_PROVIDERS).map((k) => {
    const logo = VPN_PROVIDER_LOGOS[k] || VPN_PROVIDER_LOGOS.bawaan;
    return '<button type="button" class="vpn-provider-tile' + (k === provider ? ' selected' : '') + '" data-ctrl-act="vpn-provider" data-provider="' + k + '" aria-label="' + esc(VPN_PROVIDERS[k].label) + '">'
      + '<span class="vpn-provider-logo ' + logo.tile + '"><img src="' + logo.src + '" alt="" /></span>'
      + '<span class="vpn-provider-name">' + esc(VPN_PROVIDERS[k].label.replace(/ Basic$/, '')) + '</span></button>';
  }).join('');
  const countryOpts = '<option value="">Semua negara (yang ketemu saja)</option>'
    + (window.COUNTRIES || []).map((c) => '<option value="' + c.code + '"' + (c.code === d.country ? ' selected' : '') + '>'
      + esc(c.name + ' (' + c.code + ') \u2014 ' + vpnCountryMark(provider, c.code)) + '</option>').join('');
  const ctry = (window.COUNTRIES || []).find((x) => x.code === d.country);
  const regionOpts = '<option value="">Kota mana saja \u2014 ' + esc(provider === 'bawaan' ? availMark(availOf(provider, d.country, '')) : vpnCountryMark(provider, d.country)) + '</option>'
    + ((ctry && ctry.regions) || []).map((r) => '<option value="' + esc(r) + '"' + (r === d.region ? ' selected' : '') + '>'
      + esc(r + ' \u2014 ' + vpnCityMark(provider, d.country, r)) + '</option>').join('');
  const countryMark = d.country ? vpnCountryMark(provider, d.country) : '\u25d0 Mengecek\u2026';
  const regionMark = d.region ? vpnCityMark(provider, d.country, d.region) : countryMark;
  return '<div class="ctrl-vid-vpn-choice"><span class="vpn-panel-label">Pilihan VPN</span>'
    + '<div class="vpn-provider-grid">' + tiles + '</div>'
    + '<label class="vpn-panel-label" for="ctrlVpnCountry">Negara</label>'
    + '<select id="ctrlVpnCountry" class="vpn-panel-select" aria-label="Negara VPN semua akun">' + countryOpts + '</select>'
    + '<label class="vpn-panel-label" for="ctrlVpnRegion">Wilayah / kota</label>'
    + '<select id="ctrlVpnRegion" class="vpn-panel-select" aria-label="Wilayah VPN semua akun">' + regionOpts + '</select>'
    + '<div class="vpn-panel-marks"><span class="vpn-mark-chip ' + vpnMarkClass(countryMark) + '">Negara: ' + esc(countryMark) + '</span>'
    + '<span class="vpn-mark-chip ' + vpnMarkClass(regionMark) + '">Wilayah: ' + esc(d.region ? regionMark : 'kota mana saja') + '</span></div></div>';
}
function controllerVideoPanelInner(d) {
  return '<div class="ctrl-vid-panel-head"><b>VPN &amp; Proxy per akun</b><span>' + d.count + ' akun AI siap</span>'
    + '<button type="button" class="ctrl-vid-panel-x" data-ctrl-act="net-panel-close" aria-label="Tutup panel VPN dan Proxy">\u00d7</button></div>'
    + '<div class="ctrl-vid-panel-row"><span class="ctrl-vid-panel-name">' + CTRL_VID_SHIELD + 'VPN</span>'
    + '<span class="ctrl-vid-panel-state' + (d.on ? ' is-on' : '') + '">ON ' + d.onCount + ' \u2022 OFF ' + d.offCount + '</span></div>'
    + '<div class="ctrl-vid-panel-note">Proxy bisa satuan dari pill kartu akun, atau banyak sekaligus pilihanmu (centang akun, misal 39 dari 40 — yang tidak dicentang tetap OFF) lewat tombol VPN per akun di Dashboard. Tiap akun sendiri-sendiri di latar belakang AkunHub lewat Bawaan, tanpa unduh aplikasi VPN; klik benderanya untuk memilih provider/negara/wilayah akun itu — boleh beda-beda tiap akun.</div>'
    + '<div class="ctrl-vid-panel-btns"><button type="button" class="ctrl-vid-panel-btn is-vpn" data-ctrl-act="vpn-all">Lihat cara per akun</button></div>'
    + '<div class="ctrl-vid-panel-note">Proxy terverifikasi, bukan tunnel VPN.</div>';
}
function controllerVideoPanelHTML() {
  const d = controllerVideoStatusData();
  return '<div class="ctrl-vid-panel" role="dialog" aria-label="Panel VPN dan Proxy" data-sig="' + esc(d.sig) + '"'
    + (controllerVideoPanelOpen ? '' : ' hidden') + '>' + controllerVideoPanelInner(d) + '</div>';
}
function controllerVideoPanelSet(open) {
  controllerVideoPanelOpen = !!open;
  const panel = document.querySelector('.ctrl-vid-panel');
  if (panel) {
    panel.hidden = !controllerVideoPanelOpen;
    if (controllerVideoPanelOpen) { const d = controllerVideoStatusData(); panel.dataset.sig = d.sig; panel.innerHTML = controllerVideoPanelInner(d); }
  }
  document.querySelectorAll('.ctrl-vid-status-seg').forEach((b) => b.setAttribute('aria-expanded', controllerVideoPanelOpen ? 'true' : 'false'));
}
function controllerVideoHeaderPillHTML() {
  const d = controllerVideoStatusData();
  return '<div class="ctrl-vid-status ctrl-vid-status-header' + (d.on ? ' is-on' : '') + (d.proxyOn ? ' is-proxy-on' : '') + '" data-sig="' + esc(d.sig) + '">'
    + controllerVideoStatusInner(d) + '</div>';
}
function controllerVideoStatusHTML() {
  return '<div class="ctrl-vid-status-cover" aria-hidden="true"></div>' + controllerVideoPanelHTML();
}
/* Segarkan status di tempat (dipanggil updateVpnAllButton +
 * tiap frame zoom dengan cek tanda, jadi angka/status tidak
 * pernah basi dan tidak mengarang). */
function controllerVideoStatusRefresh() {
  const el = document.querySelector('.ctrl-vid-status');
  if (!el) return;
  const d = controllerVideoStatusData();
  if (el.dataset.sig === d.sig) return;
  el.dataset.sig = d.sig;
  el.classList.toggle('is-on', d.on);
  el.classList.toggle('is-proxy-on', d.proxyOn);
  el.innerHTML = controllerVideoStatusInner(d);
  const panel = document.querySelector('.ctrl-vid-panel');
  if (panel && panel.dataset.sig !== d.sig) { panel.dataset.sig = d.sig; panel.innerHTML = controllerVideoPanelInner(d); }
}


/* v1.4.7 angka kartu Email/Kuota asli ringkas: Email = akun
 * email nyata + belum dibaca nyata; Kuota = endpoint API yang
 * benar-benar terhubung (sisa kuota provider tidak terbaca
 * tanpa API key, tidak dikarang). Satu baris pendek saja.
 * v1.4.9 lanjutan (user setuju): lima kartu lain menyusul
 * dengan gaya yang sama, menutup angka bawaan video ("3 grup
 * aktif", "14 skill aktif", "5 agen online", "Antrian: 2
 * proyek", "12 alur berjalan"). Semua dihitung nyata dari
 * store, jujur bila kosong, tidak ada label palsu:
 * Group Room = akun AI nyata di store (layanan tab AI yang
 * tidak dimatikan, sama seperti peserta Group Room) + sesi
 * tersimpan; Skill = prompt tersimpan di Prompt Library
 * (skill bersama belum terpasang, tidak dikarang); AI Agent
 * = jumlah agent di katalog aplikasi (tersedia, bukan
 * "online" palsu); Render = antrian nyata (mengirim/
 * terkirim/menunggu), bila tidak ada antrian jumlah render
 * tercatat; Otomasi = alur aktif dari total alur tersimpan. */
function controllerVideoCardStatsData() {
  const accs = (typeof accounts !== 'undefined' && Array.isArray(accounts)) ? accounts : [];
  const emailAccounts = accs.filter((a) => ['gmail', 'outlook', 'proton'].includes(a.serviceId)).length;
  const unread = typeof emailUnreadCount === 'function' ? emailUnreadCount() : 0;
  const connected = (typeof compatConfigs !== 'undefined' && Array.isArray(compatConfigs))
    ? compatConfigs.filter((c) => c.status === 'connected').length : 0;
  const aiReady = accs.filter((a) => {
    const s = typeof svcById === 'function' ? svcById(a.serviceId) : null;
    return s && s.tab === 'ai' && !(typeof disabledServices !== 'undefined' && disabledServices.includes(s.id));
  }).length;
  const sessions = (typeof groupSessions !== 'undefined' && Array.isArray(groupSessions)) ? groupSessions.length : 0;
  const prompts = (typeof promptLibrary !== 'undefined' && Array.isArray(promptLibrary)) ? promptLibrary.length : 0;
  const agents = (typeof window !== 'undefined' && Array.isArray(window.AGENTS)) ? window.AGENTS.length : 0;
  const jobs = (typeof renderJobs !== 'undefined' && Array.isArray(renderJobs)) ? renderJobs : [];
  const renderQueue = jobs.filter((j) => ['mengirim', 'terkirim', 'menunggu'].includes(j.status)).length;
  if (typeof automationEnsureDefaults === 'function') automationEnsureDefaults();
  const autos = (typeof automations !== 'undefined' && Array.isArray(automations)) ? automations : [];
  const autoActive = autos.filter((a) => a.enabled).length;
  return {
    group: (aiReady || sessions) ? aiReady + ' AI siap • ' + sessions + ' sesi' : 'Belum ada akun AI',
    skill: prompts ? prompts + ' prompt tersimpan' : 'Belum ada prompt',
    quota: connected ? connected + ' API terhubung' : 'API belum terhubung',
    email: emailAccounts ? emailAccounts + ' akun • ' + unread + ' baru' : 'Belum ada akun',
    agents: agents ? agents + ' agent tersedia' : 'Belum ada agent',
    render: renderQueue ? 'Antrian: ' + renderQueue + ' proyek'
      : (jobs.length ? jobs.length + ' render tercatat' : 'Belum ada render'),
    automation: autos.length ? autoActive + ' dari ' + autos.length + ' alur aktif' : 'Belum ada otomasi',
  };
}
function controllerVideoCardStatsHTML() {
  const d = controllerVideoCardStatsData();
  return ['group', 'skill', 'quota', 'email', 'agents', 'render', 'automation']
    .map((k) => '<span class="ctrl-vid-stat" data-stat="' + k + '" aria-hidden="true">' + esc(d[k]) + '</span>').join('');
}
function controllerVideoCardStatsRefresh() {
  const d = controllerVideoCardStatsData();
  document.querySelectorAll('.ctrl-vid-stat').forEach((el) => {
    const v = d[el.dataset.stat] || '';
    if (el.textContent !== v) el.textContent = v;
  });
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
        + '<div class="ctrl-vid-bottom-fade" aria-hidden="true"></div>'
      : '')
    + controllerVideoStatusHTML()
    + controllerVideoCardStatsHTML()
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
  /* v1.5.14 ringan: tulis style hanya bila nilainya berubah,
   * supaya frame zoom yang diam tidak mengotori layout/paint. */
  const left = (tr[0] * r.x + tr[1]).toFixed(2) + '%';
  const top = (tr[2] * r.y + tr[3]).toFixed(2) + '%';
  const width = (tr[0] * r.w).toFixed(2) + '%';
  const height = (tr[2] * r.h).toFixed(2) + '%';
  if (el.style.left !== left) el.style.left = left;
  if (el.style.top !== top) el.style.top = top;
  if (el.style.width !== width) el.style.width = width;
  if (el.style.height !== height) el.style.height = height;
}
/* v1.5.14 PERFORMA (user: sangat sangat ringan): dulu tiap frame
 * requestAnimationFrame (~60x/detik selama Pengendali terbuka)
 * fungsi ini menjalankan 12 querySelector/querySelectorAll,
 * menghitung ulang angka 7 kartu + status VPN/Proxy (filter
 * semua akun), dan menulis ~100 style — padahal zoom video
 * sering diam bermenit-menit di satu posisi. Sekarang: elemen
 * DOM di-cache per wrap (query 0/frame), angka/status cukup
 * disegarkan 1x/detik, dan penempatan dilewati total bila
 * tanda zoom tidak berubah. Gerakan zoom tetap sehalus dulu
 * karena penempatan tetap jalan tiap frame yang zoomnya
 * benar-benar berubah; video/karakter tidak disentuh. */
let controllerVideoDomCache = null;
let controllerVideoLastZoomSig = '';
let controllerVideoLastStatsAt = 0;
let controllerVideoLastSampleAt = 0;
function controllerVideoDom() {
  const c = controllerVideoDomCache;
  if (c && c.wrap.isConnected && c.video.isConnected) return c;
  const wrap = document.querySelector('.ctrl-vid-wrap');
  const video = document.querySelector('.ctrl-vid');
  if (!wrap || !video) { controllerVideoDomCache = null; return null; }
  controllerVideoDomCache = {
    wrap, video,
    cards: [...wrap.querySelectorAll('.ctrl-vid-card')],
    chips: [...wrap.querySelectorAll('.ctrl-vid-chip')],
    stats: [...wrap.querySelectorAll('.ctrl-vid-stat')],
    titleEls: [...wrap.querySelectorAll('.ctrl-vid-title-cover,.ctrl-vid-title-repair,.ctrl-vid-subtitle-repair')],
    status: wrap.querySelector('.ctrl-vid-status'),
    panel: wrap.querySelector('.ctrl-vid-panel'),
    fade: wrap.querySelector('.ctrl-vid-bottom-fade'),
    runBtn: wrap.querySelector('.ctrl-vid-run'),
    titleCover: wrap.querySelector('.ctrl-vid-title-cover'),
    input: document.getElementById('ctrlInput'),
  };
  controllerVideoLastZoomSig = '';
  controllerVideoLastStatsAt = 0;
  return controllerVideoDomCache;
}
/* v1.5.20 (user screenshot Render Video: kolom sekitar tulisan
 * status harus nyatu mengikuti warna kartu di belakangnya,
 * meski zoom / warna kartu berubah; jangan menutup kata di
 * belakangnya, jangan keluar kolom): warna kolom status diambil
 * dari frame video yang SEDANG jalan, bukan warna tetap.
 * Sekali per detik (bareng segarkan angka, ringan: kanvas
 * 320x180) piksel di strip atas+bawah DI DALAM kolom status
 * tiap kartu disampel — strip itu kosong dari tulisan bawaan,
 * judul kartu di atas kolom dan logo di kiri kolom tidak
 * disentuh — piksel terang (glow/teks/border) dibuang, median
 * kiri vs kanan jadi gradasi --stat-bg-l/--stat-bg-r kolom itu.
 * Zoom bawaan video ikut diperhitungkan lewat transform yang
 * sama dengan penempatan kolom, jadi saat kartu membesar/
 * berubah warna kolomnya ikut berubah dan tetap terkurung
 * persis di kolomnya (CSS inset:0 + overflow:hidden).
 * Video/karakter tidak diubah sama sekali; gagal sampel
 * (frame belum siap) = warna cadangan CSS tetap dipakai. */
let controllerVideoSampleCanvas = null;
function controllerVideoSampleCardColors(dom, cfg, tr) {
  try {
    const v = dom && dom.video;
    if (!v || v.readyState < 2 || !v.videoWidth) return;
    if (!controllerVideoSampleCanvas) {
      controllerVideoSampleCanvas = document.createElement('canvas');
      controllerVideoSampleCanvas.width = 320;
      controllerVideoSampleCanvas.height = 180;
    }
    const ctx = controllerVideoSampleCanvas.getContext('2d', { willReadFrequently: true });
    if (!ctx) return;
    ctx.drawImage(v, 0, 0, 320, 180);
    const img = ctx.getImageData(0, 0, 320, 180).data;
    const median = (vals) => { vals.sort((a, b) => a - b); return vals[Math.floor(vals.length / 2)] || 0; };
    /* v1.5.34 (user video: tempelan kolom status masih kacau,
     * kotak gelap tidak nyatu, mis. kolom "21 agent tersedia"):
     * warna disampel dari SELURUH bagian dalam kartu di sekitar
     * kolom status (strip atas di bawah judul + strip bawah
     * kartu), bukan cuma tepi kolomnya, piksel terang teks/glow
     * dibuang, median kiri/kanan/atas/bawah jadi gradasi dua
     * arah --stat-bg-l/r/t/b. Warna sampel dikompensasi filter
     * CSS video (contrast/saturate/brightness) — dulu sampel
     * mentah tanpa filter jadi lebih gelap dari kartu aslinya,
     * itu sebabnya tempelan kelihatan kotak hitam. */
    const lift = (rgb) => {
      let [r0, g0, b0] = rgb;
      r0 = (r0 - 128) * 1.07 + 128; g0 = (g0 - 128) * 1.07 + 128; b0 = (b0 - 128) * 1.07 + 128;
      const gray = 0.2126 * r0 + 0.7152 * g0 + 0.0722 * b0;
      const sat = (v) => Math.max(0, Math.min(255, Math.round((gray + (v - gray) * 1.2) * 1.02)));
      return [sat(r0), sat(g0), sat(b0)];
    };
    dom.stats.forEach((el) => {
      const card = cfg.overlay.find((o) => o.kind === el.dataset.stat);
      if (!card) return;
      /* Rect bagian dalam kartu kanan logo, sudah termasuk zoom. */
      const X = (tr[0] * (card.x + 4.35) + tr[1]) / 100 * 320;
      const W = tr[0] * (card.w - 4.7) / 100 * 320;
      const rows = [5.4, 5.6, 8.7, 9.1]; /* v1.5.55 revisi: strip persis di celah bawah judul + tepat di bawah baris label (terukur frame: judul s.d. +5,2, tulisan bawaan +6,1 s.d. +8,0), warna kartu di sekitar label itu sendiri */
      const sides = [[], []]; const tops = []; const bots = [];
      for (let i = 0; i <= 24; i += 1) {
        const x = Math.round(X + W * (0.04 + 0.92 * i / 24));
        if (x < 0 || x >= 320) continue;
        rows.forEach((dy) => {
          const y = Math.round((tr[2] * (card.y + dy) + tr[3]) / 100 * 180);
          if (y < 0 || y >= 180) return;
          const pp = (y * 320 + x) * 4;
          const r0 = img[pp], g0 = img[pp + 1], b0 = img[pp + 2];
          if (0.2126 * r0 + 0.7152 * g0 + 0.0722 * b0 > 175) return; /* v1.5.54: interior teal kartu ikut tersampel, hanya teks putih dibuang */
          sides[x < X + W / 2 ? 0 : 1].push([r0, g0, b0]);
          (dy < 7 ? tops : bots).push([r0, g0, b0]);
        });
      }
      const med = (pts) => pts.length < 4 ? null : lift([0, 1, 2].map((ch) => median(pts.map((q) => q[ch]))));
      const left = med(sides[0]) || med(sides[1]);
      const right = med(sides[1]) || med(sides[0]);
      if (!left || !right) return;
      const top = med(tops) || left;
      const bot = med(bots) || right;
      const sig = [left, right, top, bot].map((c) => c.join(',')).join('|');
      if (el.dataset.statBg === sig) return;
      el.dataset.statBg = sig;
      el.style.setProperty('--stat-bg-l', 'rgb(' + left.join(',') + ')');
      el.style.setProperty('--stat-bg-r', 'rgb(' + right.join(',') + ')');
      el.style.setProperty('--stat-bg-t', 'rgb(' + top.join(',') + ')');
      el.style.setProperty('--stat-bg-b', 'rgb(' + bot.join(',') + ')');
    });
    /* v1.5.25 (user: kotak judul Pengendali kayak di-blur
     * belakangnya, kotak hitam menutup tulisan): latar penutup
     * judul/subtitle disampel dari warna video di sekitar area
     * judul itu sendiri (strip kanan + bawah area judul, piksel
     * terang teks/border dibuang, median kiri vs kanan), jadi
     * jernih menyatu warna belakangnya — tanpa kotak hitam,
     * tanpa efek blur. Video/robot tidak diubah. */
    const titleCover = dom.titleCover && dom.titleCover.isConnected ? dom.titleCover : null;
    if (titleCover) {
      const sides = [[], []];
      for (let i = 0; i <= 24; i += 1) {
        const fx = 0.02 + 0.34 * i / 24;
        [0.015, 0.185].forEach((fy) => {
          const x = Math.round(fx * 320); const y = Math.round(fy * 180);
          const pp = (y * 320 + x) * 4;
          const r0 = img[pp], g0 = img[pp + 1], b0 = img[pp + 2];
          if (0.2126 * r0 + 0.7152 * g0 + 0.0722 * b0 > 150) return;
          sides[fx < 0.19 ? 0 : 1].push([r0, g0, b0]);
        });
      }
      const cols = sides.map((pts) => pts.length < 4 ? null : [0, 1, 2].map((ch) => median(pts.map((q) => q[ch]))));
      if (cols[0] || cols[1]) {
        const left = cols[0] || cols[1]; const right = cols[1] || cols[0];
        const sig = left.join(',') + '|' + right.join(',');
        if (titleCover.dataset.titleBg !== sig) {
          titleCover.dataset.titleBg = sig;
          dom.wrap.style.setProperty('--title-bg-l', 'rgb(' + left[0] + ',' + left[1] + ',' + left[2] + ')');
          dom.wrap.style.setProperty('--title-bg-r', 'rgb(' + right[0] + ',' + right[1] + ',' + right[2] + ')');
        }
      }
    }
  } catch (err) { /* frame belum bisa disampel: warna cadangan CSS */ }
}
/* v1.5.20 transform chip terukur per video: panel bawah
 * bergerak sendiri (turun + geser kiri 1,8%) saat video zoom,
 * ukuran chip tetap. Dulu transform kartu diredam 18% sehingga
 * garis hover chip meleset jauh dari chip aslinya saat zoom
 * (video 7 chip asli turun 64px, kotak hover cuma turun ~8px).
 * Video tanpa chipTrack = chip diam di rect dasar terukur. */
function controllerVideoChipTransform(cfg, t) {
  const k = cfg && cfg.chipTrack;
  if (!k || !k.length) return [1, 0, 1, 0];
  if (t <= k[0][0]) return [k[0][3] || 1, k[0][1], k[0][4] || 1, k[0][2]];
  for (let i = 1; i < k.length; i++) {
    if (t <= k[i][0]) {
      const a = k[i - 1], b = k[i], f = (t - a[0]) / (b[0] - a[0]);
      const mix = (j, dflt) => (a[j] == null ? dflt : a[j]) + ((b[j] == null ? dflt : b[j]) - (a[j] == null ? dflt : a[j])) * f;
      return [mix(3, 1), mix(1, 0), mix(4, 1), mix(2, 0)];
    }
  }
  const last = k[k.length - 1];
  return [last[3] || 1, last[1], last[4] || 1, last[2]];
}
function controllerVideoZoomApply() {
  const dom = controllerVideoDom();
  if (!dom) return;
  const v = dom.video;
  const wrap = dom.wrap;
  const cfg = CONTROLLER_VIDEOS[controllerVideoIndex];
  if (!cfg) return;
  const t = v.currentTime || 0;
  const tr = controllerVideoTrackAt(cfg, t);
  const chipsGone = !!(cfg.commandExitAt && t > cfg.commandExitAt);
  const repair = cfg.titleRepair ? Math.max(0, Math.min(1, (t - cfg.titleRepair.from) / (cfg.titleRepair.to - cfg.titleRepair.from))) : 0;
  const chipTr = controllerVideoChipTransform(cfg, t);
  const sig = tr.map((n) => n.toFixed(3)).join(',') + '|' + chipTr.map((n) => n.toFixed(3)).join(',') + '|' + (chipsGone ? 1 : 0) + '|' + repair.toFixed(3);
  const now = Date.now();
  if (now - controllerVideoLastStatsAt >= 1000) {
    controllerVideoLastStatsAt = now;
    controllerVideoCardStatsRefresh();
    controllerVideoStatusRefresh();
  }
  /* v1.5.34: warna kolom status disampel ulang tiap 350ms
   * (kanvas kecil 320x180, ringan) supaya saat video zoom /
   * warna kartu berubah tempelan langsung ikut, tidak
   * tertinggal jadi kotak gelap. */
  if (now - controllerVideoLastSampleAt >= 350) {
    controllerVideoLastSampleAt = now;
    controllerVideoSampleCardColors(dom, cfg, tr);
  }
  if (sig === controllerVideoLastZoomSig) return;
  controllerVideoLastZoomSig = sig;
  if (wrap.style.transform) wrap.style.transform = '';
  const zoomTrack = tr.map((n) => n.toFixed(3)).join(',');
  if (wrap.dataset.zoomTrack !== zoomTrack) wrap.dataset.zoomTrack = zoomTrack;
  dom.cards.forEach((el, i) => controllerVideoPlace(el, cfg.overlay[i], tr));
  /* Chip mengikuti panel bawahnya sendiri (chipTrack terukur
   * per video) supaya garis hover selalu ngepas chip aslinya,
   * termasuk paling kiri, di detik berapa pun; chip
   * disembunyikan saat panel perintah keluar frame. */
  dom.chips.forEach((el, i) => {
    controllerVideoPlace(el, CONTROLLER_VIDEO_CHIPS[i], chipTr);
    const display = chipsGone ? 'none' : '';
    if (el.style.display !== display) el.style.display = display;
  });
  /* Angka asli ketujuh kartu mengikuti zoom tiap video:
   * penempatan per kind yang sama (terukur menutup angka
   * bawaan video di semua 9 video, judul kartu tetap asli).
   * v1.5.34: kolom mulai di x+4,35 (tepat kanan logo, logo
   * tidak tertutup), teks sejajar judul kartu lewat padding kiri
   * 0,68cqw di CSS.
   * v1.5.55 revisi (pratinjau tanpa background ditolak user,
   * tulisan bawaan tembus dobel): strip latar pekat hanya
   * setinggi baris label (y+5,8, h2,6) tepat di bawah judul,
   * menutup tulisan bawaan video sampai bersih, judul tidak
   * disentuh; latarnya gradasi warna sampel kartu itu
   * sendiri di CSS, jernih tanpa blur/kotak gelap. */
  const statFont = (0.95 * Math.min(tr[0], 1.3)).toFixed(3) + 'cqw';
  dom.stats.forEach((el) => {
    const card = cfg.overlay.find((o) => o.kind === el.dataset.stat);
    if (!card) return;
    controllerVideoPlace(el, { x: card.x + 4.35, y: card.y + 5.8, w: card.w - 4.7, h: 2.6 }, tr); /* v1.5.55 revisi: strip latar hanya setinggi baris label di bawah judul, menutup tulisan bawaan video, judul tidak disentuh */
    if (el.style.fontSize !== statFont) el.style.fontSize = statFont;
  });
  const repairOpacity = repair.toFixed(3);
  dom.titleEls.forEach((el) => { if (el.style.opacity !== repairOpacity) el.style.opacity = repairOpacity; });
  /* v1.4.5 status asli mengikuti zoom bawaan: ukuran membesar
   * seiring zoom, tepi kanan/atas mengikuti pill bawaan video
   * (kanan 93,4%, atas 1,4% frame awal terukur) tapi dijepit
   * tetap di dalam frame supaya tulisan tidak kepotong saat
   * zoom video 1/7 mendorong pill bawaan keluar frame. */
  const statusEl = dom.status && dom.status.isConnected ? dom.status : wrap.querySelector('.ctrl-vid-status');
  if (statusEl) {
    const right = Math.max(1.2, 100 - (tr[0] * 93.4 + tr[1])).toFixed(2) + '%';
    const top = Math.max(1.0, tr[2] * 1.4 + tr[3]).toFixed(2) + '%';
    const font = (1.02 * Math.min(tr[0], 1.3)).toFixed(3) + 'cqw';
    if (statusEl.style.right !== right) statusEl.style.right = right;
    if (statusEl.style.top !== top) statusEl.style.top = top;
    if (statusEl.style.fontSize !== font) statusEl.style.fontSize = font;
  }
  const panelEl = dom.panel && dom.panel.isConnected ? dom.panel : wrap.querySelector('.ctrl-vid-panel');
  if (panelEl && statusEl) {
    const top = 'calc(' + statusEl.style.top + ' + 4.6cqw)';
    const font = (1.05 * Math.min(tr[0], 1.3)).toFixed(3) + 'cqw';
    if (panelEl.style.right !== statusEl.style.right) panelEl.style.right = statusEl.style.right;
    if (panelEl.style.top !== top) panelEl.style.top = top;
    if (panelEl.style.fontSize !== font) panelEl.style.fontSize = font;
  }
  if (dom.fade) {
    const opacity = (0.55 + repair * 0.45).toFixed(3);
    if (dom.fade.style.opacity !== opacity) dom.fade.style.opacity = opacity;
  }
  if (wrap.dataset.titleRepair !== repairOpacity) wrap.dataset.titleRepair = repairOpacity;
  const input = dom.input && dom.input.isConnected ? dom.input : document.getElementById('ctrlInput');
  if (input) dom.input = input;
  const runBtn = dom.runBtn;
  if (input) {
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
      const font = (1.08 * tr[0]).toFixed(3) + 'cqw';
      if (input.style.fontSize !== font) input.style.fontSize = font;
    }
    /* v1.4.5 (user: kotak perintah misah lagi saat zoom, tulisan
     * contoh overlay dihilangkan biar tidak kelihatan tempelan):
     * zoom bawaan melewati ambang 1,02 -> contoh perintah
     * (placeholder overlay + contoh bawaan video di bawahnya)
     * memudar hilang tertutup latar kolom sewarna kotak aslinya,
     * jadi tidak ada contoh dobel/misah. Kolom tetap aktif
     * diketik dan teks ketikan user tetap terlihat jelas.
     * Berlaku semua 9 video (zoomTrack masing-masing). */
    input.classList.toggle('ctrl-vid-input-zoomed', tr[0] > 1.02 || tr[2] > 1.02);
    if (runBtn) {
      controllerVideoPlace(runBtn, cfg.run, tr);
      const display = exited ? 'none' : '';
      if (runBtn.style.display !== display) runBtn.style.display = display;
    }
  }
}
let controllerVideoZoomRaf = 0;
let controllerVideoZoomLastAt = 0;
/* v1.5.25 (user: Pusat Pengendali kadang sering macet):
 * penempatan overlay cukup ~30x/detik (video 24fps, zoom tetap
 * mulus), bukan tiap frame layar; DOM di-cache (query 0/frame),
 * sampling warna 1x/detik kanvas 320x180, dan loop berhenti
 * total saat halaman tidak aktif/video pause/tab sembunyi —
 * klik kartu/chip/Bicara+Telepon/Jalankan tidak antre di
 * belakang kerja latar. Video/robot tidak diubah. */
function controllerVideoZoomLoop() {
  if (controllerVideoZoomRaf) return;
  const step = (now) => {
    controllerVideoZoomRaf = 0;
    const dom = controllerVideoDomCache;
    const v = dom && dom.video;
    if (!v || !v.isConnected || v.paused || document.hidden) return;
    if (typeof homePage !== 'undefined' && homePage !== 'pengendali') return;
    if (now - controllerVideoZoomLastAt >= 32) {
      controllerVideoZoomLastAt = now;
      controllerVideoZoomApply();
    }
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

/* v1.4.8 panel timbul VPN & Proxy: klik di luar panel/pill
 * atau Esc menutup, tanpa mengubah video/karakter. */
document.addEventListener('pointerdown', (e) => {
  if (!controllerVideoPanelOpen) return;
  if (e.target.closest('.ctrl-vid-panel,.ctrl-vid-status')) return;
  controllerVideoPanelSet(false);
}, true);
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && controllerVideoPanelOpen) controllerVideoPanelSet(false);
});
