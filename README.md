# AkunHub — Windows

> Sebelumnya bernama **Istana Virtual**. Nama baru mulai v1.1; data
> akun dan sesi login dari v1.0.0 dimigrasikan otomatis (lihat
> "Cara update dari v1.0.0 ke v1.1"). Folder proyek di VM tetap
> `istana-virtual-windows/` — hanya nama tampilan / produk yang berubah.

Aplikasi Windows sungguhan (bukan prototipe web) untuk mengelola banyak akun
AI, media sosial, dan email dalam satu tempat — terinspirasi Istana Virtual di
[istanavirtual.my.id](https://istanavirtual.my.id/).

Tampilan sama seperti prototipe: tema gelap aksen teal, header
**AKUNHUB** — *Semua Akun, Satu Tempat.*, lisensi lifetime,
kolom **Cari akun...**, tab **AI / Media Sosial / Akun**, kartu akun dengan
tombol **BUKA**, bintang favorit, dan menu titik tiga.

## Yang paling penting: login benar-benar terpisah per akun

Inilah yang **tidak bisa** dilakukan prototipe web, dan diselesaikan di sini.

Setiap akun memakai **partition Electron-nya sendiri**, misalnya:

| Akun | Partition |
|---|---|
| 1 Muse AI (email A) | `persist:muse-muse-01` |
| 2 Muse AI (email B) | `persist:muse-muse-02` |
| 1 Gmail | `persist:gmail-gmail-01` |

Partition adalah penyimpanan (cookie, localStorage, cache, sesi login)
yang terpisah di disk Windows, di folder:

```
%APPDATA%\AkunHub\Partitions\persist-<layanan>-<akun>
```

Akibatnya:

- Klik **BUKA** pada 1 Muse AI membuka sesi email A, dan 2 Muse AI membuka
  sesi email B. Keduanya **tidak saling campur**, karena cookie-nya berbeda.
- Layanan dibuka **di dalam aplikasi** (panel WebContentsView di bawah bar
  atas aplikasi), **bukan** dilempar ke Chrome dan **bukan** memakai Profil
  Chrome.
- Menutup lalu membuka lagi aplikasi **tidak membuat logout** — sesi
  tersimpan di partition itu sampai kamu menekan **Logout akun ini**.
- Logout satu akun hanya menghapus sesi akun itu. Akun lain tidak terganggu.
- Jendela login (mis. popup Google) dibuka di view yang sama, supaya tetap
  memakai partition/sesi akun itu.

### Tentang password dan status login — dibaca dulu

- Aplikasi ini **tidak pernah meminta, mengirim, atau menyimpan password
  apa pun**. Tidak ada kolom password di mana pun.
- Login dilakukan **kamu sendiri di dalam aplikasi**, di halaman resmi tiap
  layanan (muse.ai, Google, dll).
- Yang disimpan aplikasi hanyalah metadata akun di
  `%APPDATA%\AkunHub\accounts.json`: nama, label email (hanya teks
  penanda — **bukan** bukti login), catatan, URL, favorit, dan waktu
  terakhir dibuka. Sebelum disimpan, field apa pun bernama password/token/
  secret/cookie dibuang oleh main process.
- Kartu akun **tidak menampilkan status "Terhubung"**. Apakah suatu akun
  sedang login atau tidak hanya bisa dilihat di dalam halaman layanan itu
  sendiri. Label email di kartu bukan bukti login — jangan tertipu olehnya.

## Layanan (19 layanan, maks. 100 akun per layanan)

**AI:** Flow, Suno, ElevenLabs, Claude, ChatGPT, Gemini, Dola, Muse AI,
Cue by Manus.
**Media Sosial:** YouTube, Instagram, Threads, Facebook, TikTok
(setelah Facebook).
**Akun:** Gmail, Outlook, Proton Mail, Shopee, Chrome (paling bawah,
setelah Shopee, logo Chrome umum full-colour standar,
URL `https://www.google.com/chrome/`).

Muse AI sudah terisi 11 akun awal (1–11 Muse AI), sesuai screenshot.
Logo tiap layanan memakai logo asli dengan warna resmi mereknya, tanpa
diubah (Muse = M biru, Chrome = logo umum full-colour, dst).

## Yang baru di v1.1 — Tab seperti Chrome

**v1.1.1 (perbaikan):** modal Edit Akun sekarang bisa di-scroll — isinya dibatasi setinggi layar dan tombol **Batal / Simpan** selalu nempel di bawah, jadi tidak terpotong lagi di layar kecil.

**v1.1.2 (perbaikan):** tombol **← Daftar** di address bar dihapus — fungsinya sama persis dengan tombol **+** Tab baru di tab strip, jadi tinggal **+** saja yang membuka New Tab.

**v1.1.3 (perbaikan):** New Tab seperti Chrome — tombol **+** tidak lagi membuat New Tab baru terus kalau sudah ada satu yang kosong (diaktifkan saja), dan membuka akun dari New Tab **mengganti** New Tab itu jadi tab akun, bukan menambah tab baru di sampingnya. Jadi tidak ada lagi tab New Tab kosong yang menumpuk.

**v1.1.4 (perbaikan):** tombol **× Tutup tab** di address bar dihapus — fungsinya sama persis dengan × di kelompok **— □ ×** dan × di tiap tab. Address bar sekarang hanya berisi ← → ⟳, kotak URL, — minimize tab, ⏻ logout, dan ↗ buka di tab baru.

**v1.1.27 (baru): Zoom di dalam akun — Ctrl+gulir seperti Chrome + pill zoom yang selalu terlihat.** Setelah masuk ke akun Muse, tampilannya bisa dibesarkan/dikecilkan dengan **Ctrl + gulir ke atas/bawah** (seperti Chrome), dan **Ctrl + / Ctrl − / Ctrl 0** sekarang juga jalan di dalam akun — sebelumnya shortcut itu diam-diam tidak berfungsi begitu fokus masuk ke halaman akun, karena tombol keyboard sampai ke halaman layanan, bukan ke aplikasi. Ada juga **pill zoom "− 100% +" di address bar, di samping badge proxy**, yang selalu terlihat saat tab akun aktif: klik −/+ untuk langkah 10%, klik % untuk reset ke 100%. Pill ini ikut berubah langsung saat zoom diubah lewat jalur mana pun (gulir, keyboard, tombol toolbar dashboard). Rentang tetap 50–150% langkah 10%, tersimpan, dan level zoom menempel saat tab dibuka maupun saat pindah tab.
- **Cara dapatnya: tekan Cek Pembaruan di AkunHub v1.1.26.**

**v1.1.26 (baru): 38 preset provider di Tambah Layanan.** Di modal **+ Tambah Layanan** sekarang ada daftar preset siap pakai dari video MAAM — dikelompokkan OAuth (7), Gratis (4), API Key (26), dan Kompatibel API Key (1). Ketuk satu preset → nama, kategori AI, URL resmi, dan preview logo terisi otomatis (masih bisa diubah sebelum disimpan). Tombol **+ Tambah Semua** menambahkan semua preset yang belum ada sekaligus — yang sudah ada dilewati, jadi menekannya dua kali tidak membuat duplikat. Layanan baru mulai dari **0 akun**, tanpa status apa pun. 19 preset logonya asli dari Simple Icons (terverifikasi ada); 19 lainnya memang tidak punya logo di Simple Icons, jadi tampil **huruf awal** — bukan logo palsu. "Gemini" tidak diduplikat: preset-nya bernama **Google AI Studio** (aistudio.google.com) karena Gemini sudah ada di layanan bawaan; OpenAI memakai platform.openai.com (beda dari ChatGPT), Anthropic memakai console.anthropic.com (beda dari Claude). Mengetik nama-nama ini manual pun langsung terisi URL & logo yang benar.
- **Cara dapatnya: tekan Cek Pembaruan di AkunHub v1.1.25.**

**v1.1.25 (baru): Proxy Gratis dirombak total + menu ••• yang mentok sudah bisa digulir.**
- Proxy Gratis dulu hanya menguji 6 kandidat acak dari satu daftar mentah (ProxyScrape) — dan daftar proxy gratis publik sebagian besar sudah mati, jadi hampir pasti gagal semua dengan pesan "Tidak ada proxy gratis yang merespons". Sekarang: sumber utama **Geonode** (memberi data kesehatan tiap proxy: terakhir dicek, latensi, uptime — yang paling segar & cepat diuji duluan), sampai **30 kandidat**, diuji **paralel 5 sekaligus** di partisi sementara yang terisolasi, dan ProxyScrape + daftar GitHub tetap jadi cadangan. Pesan gagalnya juga lebih membantu (menyebut sudah menguji 30 kandidat dan menyarankan Proxy Sendiri).
- Menu ••• akun dulu dihitung dengan asumsi tinggi tetap 260px, padahal isinya sudah 10 tombol (~450px) — bawahnya lewat layar dan opsi VPN/Logout/Hapus tidak terjangkau. Sekarang posisi menu dihitung dari **tinggi & lebar aslinya**, dan kalau tetap tidak muat, menu bisa **digulir**.
- **Cara dapatnya: tekan Cek Pembaruan di AkunHub v1.1.24** — ini sekaligus pembuktian tombol update yang sudah diperbaiki.

**v1.1.24: Tombol Cek Pembaruan akhirnya benar-benar jalan — ini perbaikan terpenting.**
- Akar masalahnya ditemukan: tombol update tidak pernah bisa jalan di build mana pun (v1.1.13–v1.1.23), karena AkunHub mengecek repo dari `package.json → build.publish` — padahal electron-builder **menghapus** field `build` dari package.json di aplikasi yang sudah di-install. Jadi di semua build ter-install, repo terbaca kosong dan tombol selalu bilang "repo GitHub belum disiapkan", padahal rilisnya ada.
- Perbaikannya: AkunHub sekarang membaca repo dari `app-update.yml` — file yang sama dengan yang dibaca electron-updater — dengan cadangan package.json (saat dev) dan konstanta repo 369isme/AkunHub.
- **Satu kali terakhir masih perlu install manual:** build yang kamu pakai sekarang (v1.1.19) membawa tombol update yang rusak itu, jadi v1.1.24 tidak bisa masuk lewat tombol. Download sekali installer v1.1.24 dari halaman Releases, install seperti biasa (akun & login TIDAK hilang — semua tersimpan terpisah di %APPDATA%\AkunHub), dan mulai dari v1.1.24 semua update berikutnya masuk lewat tombol **Cek Pembaruan**.

**v1.1.23: Negara proxy gratis bisa dipilih.** Di Edit akun → Koneksi → Proxy Gratis, ada dropdown negara (mis. Indonesia, Singapura, Amerika) — proxy yang dicari hanya dari negara itu, dan kalau negara itu sedang tidak ada proxy gratisnya, AkunHub bilang jujur, tidak diam-diam pakai negara lain. Wilayah mengikuti proxy yang ketemu (dideteksi dari IP keluar). Untuk VPN: negara & wilayah dipilih di aplikasi VPN-nya (mis. di Proton VPN pilih server negara), bukan di AkunHub — sudah dijelaskan di modal.

**v1.1.22: Tab ala Chrome + Proxy Gratis ON/OFF + VPN Sistem per akun.**
- Tab seperti Chrome: **× di tiap tab** menutup tab itu, **+** menambah tab baru, **klik tengah** pada tab menutup tab, **Ctrl+W** menutup tab aktif, dan **× di pojok kanan atas menutup jendela** (bukan tab lagi). Hover × jadi merah seperti Chrome.
- **Proxy Gratis per akun, ON/OFF sekali klik** (menu ••• akun atau Edit akun → Koneksi): saat dinyalakan, AkunHub mencari proxy publik gratis yang masih hidup dan mengujinya — hanya yang benar-benar merespons yang dipakai, negaranya dideteksi dari IP keluar. Matikan = kembali langsung. Jujur: proxy publik lambat, bisa mati kapan saja, dan pemiliknya bisa melihat lalu lintas — jangan dipakai untuk hal sensitif. AkunHub tidak punya server proxy sendiri.
- **VPN Sistem per akun:** AkunHub tidak punya server VPN sendiri — mode ini berarti akun koneksi langsung supaya aplikasi VPN gratis di Windows (Proton VPN / Windscribe) yang bekerja; ada tombol untuk membuka situs resminya. Tidak ada label "VPN aktif" palsu.

**v1.1.21: Tab strip tidak hilang lagi saat masuk ke akun.** Dulu begitu akun Muse dibuka, halaman tab menutupi tab strip — tombol **+ — □ ×** di pojok kanan atas hilang dan tab tidak bisa ditutup. Sekarang halaman tab mulai di bawah tab strip, jadi tab strip (dengan × di tiap tab dan × di pojok kanan atas untuk menutup tab aktif) selalu kelihatan, baik di dashboard maupun di dalam akun.

**v1.1.20: Status update hanya muncul kalau memang ada update.** Bar status di sebelah tombol **Cek Pembaruan** sekarang dibiarkan kosong kalau tidak ada update, repo belum diatur, atau aplikasi sudah versi terbaru — hasilnya hanya muncul sebentar sebagai toast, dan hanya kalau kamu yang menekan tombolnya (bukan dari pengecekan otomatis saat aplikasi dibuka). Kalau memang ada update, bar status tetap tampil: "Update tersedia vX — klik Update", lalu progress download %, lalu "Restart & Install".

**v1.1.19: Dikecilkan pun tetap ikut dan tetap kelihatan.** Kalau jendela dikecilkan, semua ikut menyesuaikan dan tidak ada yang hilang: grid kartu mengurangi kolomnya supaya tiap kartu tetap cukup lebar (tidak terpotong), toolbar dashboard (zoom, Baris ↓, Tambah Layanan) membungkus ke baris berikut kalau tidak muat, tab di tab strip mengecil dan tab yang aktif selalu digeser ke tampilan, dan tombol + — □ × tetap di ujung kanan. Pengaturan Baris ↓ kamu tetap tersimpan dan dipakai lagi begitu jendela dibesarkan.

**v1.1.18: Urutan kartu ke bawah + tutup tab Muse yang jelas.** Kartu sekarang diurutkan **ke bawah per kolom** (kolom 1: 1, 2, 3, 4 → kolom 2: 5, 6, 7, 8 → kolom 3: 9, 10, 11, 12), bukan lagi kiri-ke-kanan per baris. Tampilan kartu tetap persis seperti sebelumnya, dan grid tetap di tengah. Jumlah kartu ke bawah tiap kolom bisa diatur lewat kontrol **Baris ↓ − 4 +** di toolbar dashboard (rentang 2–12, default 4, klik angka = reset ke 4) dan tersimpan saat aplikasi dibuka lagi. **Tutup tab Muse** sekarang ada 3 cara yang jelas: tombol **×** di tab dibuat lebih besar dan jelas, menu **•••** tiap akun punya **"✕ Tutup tab akun ini"**, dan shortcut **Ctrl+W**. Nutup tab tidak membuat akun logout — sesi tetap tersimpan. **Jendela tidak bisa nyangkut di luar layar lagi:** kalau posisi jendela tersimpan membuat bar atas (tab strip dengan + — □ ×) tidak kelihatan atau jendela lebih sempit dari layar sampai wallpaper laptop kelihatan di kanan, posisi dan ukurannya dipaksa masuk ke dalam layar saat aplikasi dibuka. v1.1.17 sudah di-push dan di-release (installer ada di GitHub); v1.1.18 adalah update berikutnya yang akan masuk lewat tombol **Cek Pembaruan** setelah di-install v1.1.17.

**v1.1.17: Tambah Layanan — logo otomatis.** Tombol **+ Tambah Layanan** di toolbar dashboard: ketik nama layanan (mis. CapCut) → URL ditebak otomatis, logo resminya dicari dari Simple Icons dan langsung di-preview di modal. Berlaku untuk SEMUA layanan yang ditambah, bukan cuma CapCut. Kalau logo tidak ditemukan, layanan tetap tersimpan dan tampil huruf awalnya (atau isi URL logo sendiri). Layanan tambahan tersimpan di akun kamu, bisa ditambah akun seperti layanan bawaan, dan bisa dihapus lewat tombol ✕ di grupnya (hanya kalau belum ada akun di layanan itu). v1.1.17 menggantikan v1.1.16 sebagai versi yang di-install manual sekali terakhir — v1.1.16 boleh dilewati.

**v1.1.16 (perbaikan): Naik versi setelah v1.1.15 gagal di Actions.** v1.1.15 gagal di step Verifikasi karena `scripts/verify.js` di repo masih versi lama (tidak ikut ter-upload saat push — hanya 5 file yang di-upload). v1.1.16 ini sama isinya dengan v1.1.15, hanya nomor versi yang naik dan panduan push diperketat: push SEMUA file yang berubah, pastikan `scripts/verify.js` ikut. v1.1.16 inilah yang harus di-install manual sekali terakhir.

**v1.1.15 (perbaikan): Nama akun GitHub diganti ke 369isme/AkunHub.** User mengganti nama akun GitHub dari `369isme-create` menjadi `369isme` — owner di semua tempat sudah diganti. Perhatian: v1.1.14 yang sudah ter-push berisi owner lama, jadi v1.1.15 inilah yang harus di-install manual sekali terakhir, bukan v1.1.14.

**v1.1.14 (perbaikan): Repo GitHub diganti ke 369isme-create/AkunHub.** (Nama akun itu sudah diganti lagi menjadi `369isme` di v1.1.15.)

**v1.1.13 (baru): Update otomatis via GitHub.** Tombol **Cek Pembaruan** di toolbar dashboard (dekat zoom − 100% +). Kalau ada versi baru di GitHub Releases, klik **Update** → download dengan progress % → klik **Restart & Install**. Aplikasi juga cek update sendiri saat dibuka. Data akun & sesi login di `%APPDATA%\AkunHub` tidak disentuh saat update. **Penting:** repo sudah dikonfigurasi ke https://github.com/369isme/AkunHub (v1.1.15). Rilis v1.1.15 harus diterbitkan lewat GitHub Actions (push tag `v1.1.15`), dan v1.1.15 ini di-install manual sekali terakhir — karena v1.1.13 yang ter-install masih berisi placeholder repo yang salah dan v1.1.14 yang ter-push berisi owner lama — lihat panduan lengkap di `UPDATE-CARA-PAKAI.md` dan `UPDATE_REPO.md`.

**v1.1.12 (perbaikan): Tampilan penuh seperti Chrome (frameless).** Bar atas bertuliskan AkunHub (title bar Windows yang abu-abu) dihapus — jendela sekarang frameless, tab strip jadi elemen paling atas dan menempel ke tepi layar, persis seperti Chrome: tab di atas, address bar di bawahnya, lalu isi halaman. Nama AkunHub tetap jadi nama aplikasi/jendela dan ikon taskbar. Tombol **+ — □ ×** di tab strip tetap bekerja (minimize, maximize/restore ❐, tutup tab), jendela bisa di-drag dari area kosong di tab strip, klik ganda di tab strip tetap maximize/restore, dan tombol/tab tidak tertutup drag region (hanya area kosong yang bisa di-drag). Tab strip sekarang selalu kelihatan, juga saat di dashboard.

**v1.1.11 (perbaikan): Maximize / Restore jendela.** Tombol **□** di kelompok **— □ ×** (bar tab, di bawah bar judul Windows) bekerja: klik sekali → jendela jadi maksimal, mengisi layar sampai tepi, bar judul tetap kelihatan (bukan fullscreen F11). Saat sudah maksimal, ikonnya berubah jadi **❐** (dua kotak bertumpuk, jelas berbeda) dengan tooltip **Pulihkan ukuran jendela** — klik itu → jendela kembali ke ukuran dan posisi semula persis seperti sebelum dimaksimalkan, karena ukuran windowed disimpan di `window-state.json`. Klik ganda pada tab strip juga maximize/restore, seperti klik ganda bar judul. Tombol □ di bar judul Windows (paling atas, abu-abu) tetap berfungsi seperti biasa.

**v1.1.10 (perbaikan): Tanda proxy langsung jelas & langsung berubah.** Begitu proxy dihidupkan (Edit Akun → Proxy → pilih negara/wilayah → isi server → Simpan, atau toggle di menu •••), kartu akun itu langsung — tanpa restart — menampilkan baris status besar **⬢ Proxy aktif → Indonesia — Jakarta** (contoh), tab-nya berlatar hijau dengan lencana **⬢ PROXY • ID**, dan address bar menampilkan **⬢ Proxy • Indonesia — Jakarta**. Saat proxy dimatikan, semua tanda itu langsung hilang dari kartu, tab, dan address bar. Negara yang ditampilkan adalah negara yang dipilih user (label proxy), bukan hasil deteksi IP — AkunHub tidak mengecek IP publik server proxy. Kalau negara belum dipilih, tampilannya **Negara belum dipilih**, bukan negara tebakan.

**v1.1.9 (baru): Zoom dashboard** — kontrol kecil **− 100% +** di toolbar dashboard (bukan di bar atas). Rentang 50–150%, langkah 10%, default 100%. Zoom out: kartu mengecil dan kolom grid bertambah (4 kolom di 50–60%, 3 kolom di 70–80%), jadi lebih banyak akun kelihatan sekaligus; zoom in: kartu membesar (1 kolom di 140–150%). Level zoom tersimpan dan tetap sama saat aplikasi dibuka lagi. Shortcut: **Ctrl +** zoom in, **Ctrl -** zoom out, **Ctrl 0** reset 100%, klik angka persentase juga reset. Isi tab aktif (halaman Muse) ikut di-zoom lewat setZoomFactor per WebContents — aman, partition/sesi tiap akun tidak disentuh.

**v1.1.8 (perbaikan):** address bar dibersihkan — keenam tombol dihapus: ← → ⟳, — minimize tab, ⏻ logout, dan ↗ buka di tab baru. Address bar sekarang hanya kotak URL + lencana proxy. Fungsinya tidak hilang: minimize tab diganti klik tab lain / tombol + (tab lama tetap jalan di latar belakang), logout dan buka di tab baru lewat menu ••• tiap akun, dan — di atas (kelompok — □ ×) tetap minimize jendela ke taskbar.

**v1.1.7 (perbaikan):** tombol ← → ⟳ di address bar sekarang selalu kelihatan jelas, juga di New Tab — sebelumnya di New Tab tombol itu dimatikan sampai pudar (opacity 0.35) sehingga kelihatan seperti hilang, padahal yang tidak penting (— ⏻ ↗) tetap terang. Sekarang opacity tombol yang dimatikan dinaikkan jadi 0.75 dan ← → ⟳ tidak lagi dimatikan di New Tab.

**v1.1.6 (pembeda proxy):** akun yang proxynya nyala langsung kelihatan bedanya — kartunya berbingkai hijau dengan lencana pill **⬢ Proxy aktif**, tab-nya berlatar hijau dengan lencana **⬢ PROXY**, daftar New Tab juga ada lencananya, dan address bar menampilkan lencana **⬢ Proxy • Negara — Wilayah** saat tab itu aktif. Akun tanpa proxy tampil seperti biasa.

**v1.1.5 (keamanan):** izin perangkat (kamera/mik/lokasi/notifikasi) ditolak semua, navigasi tab dan popup hanya https, `<webview>` diblokir, download file berbahaya (.exe/.msi/.bat/.ps1/.dll) diblokir, dan `accounts.json` dienkripsi pakai safeStorage OS (DPAPI Windows) kalau tersedia. Tidak ada keamanan yang 100% / tak terbatas — kalau PC sudah kena malware, sesi apa pun tetap bisa dicuri — tapi ini lapisan maksimal yang praktis untuk aplikasi lokal.

- **Tab strip di atas viewer**, seperti Chrome: setiap akun yang dibuka
  jadi 1 tab (logo layanan + nama akun + tombol tutup ×). Tab aktif
  terlihat jelas (aksen teal). Tombol **+** di ujung kanan membuka
  **New Tab**.
- **BUKA akun tidak lagi menggantikan tab yang sedang dibuka** — akun
  itu dibuka sebagai tab baru. Kalau akun yang sama sudah terbuka,
  tab lamanya yang diaktifkan (tidak ada duplikat). Klik tab lain =
  pindah ke akun itu, sesi tetap terpisah per partition.
- **Address bar di bawah tab strip** (v1.1.8): hanya kotak URL yang bisa diketik + Enter dan lencana proxy kalau tab itu memakai proxy. Tidak ada tombol ← → ⟳, —, ⏻, ↗ di address bar. Tombol **+** di tab strip membuka New Tab. URL dan judul tab ikut berubah saat halaman berpindah (navigasi, klik link, redirect login). Navigasi hanya https.
- **New Tab**: halaman sederhana di dalam aplikasi — judul New Tab,
  kolom cari akun, dan daftar cepat semua akun. Klik salah satu akun =
  buka sebagai tab baru. Tombol **+** di tab strip membuka New Tab;
  dari New Tab, tombol **← Kembali ke Daftar Akun** kembali ke dashboard
  **tanpa menutup tab** — tab tetap terbuka dan bisa kembali lewat
  tombol **Tab (n)** di toolbar dashboard.
  Dari New Tab, mengetik URL https apa pun di address bar akan membuka
  halaman itu sebagai tab browser internal.
- **Akun bisa di-"minimize" tanpa ditutup — tugas tetap jalan.**
  Pindah tab **tidak menghancurkan, me-reload, atau me-reset** view tab
  lain: tab yang tidak aktif tetap hidup di latar belakang
  (WebContentsView-nya tetap ada, tidak di-destroy, tidak dimuat ulang),
  jadi apa yang sedang dikerjakan Muse 1 tetap berjalan sementara kamu
  membuka Muse 2, Muse 3, dan seterusnya. Kembali ke tab Muse 1 kapan
  pun — halamannya tampil persis seperti saat ditinggalkan (posisi,
  isi chat, tugas yang sedang berjalan), tanpa mulai dari awal.
  Cara "minimize" akun: klik tab akun lain, klik tombol **+** New Tab,
  atau klik tombol **+** New Tab — akun lama tetap jalan di tab-nya. Yang
  menutup tab hanya tombol **×** di tab itu atau **×** di kelompok **— □ ×**
  untuk tab aktif. Tombol minimize jendela Windows standar (**—** di pojok kanan
  atas) juga tetap ada seperti biasa.
- **Proxy per akun.** 1 Muse AI bisa pakai proxy A, 2 Muse AI proxy B
  atau tanpa proxy — masing-masing tidak saling campur, karena proxy
  diterapkan ke partition/session akun itu saja
  (`session.fromPartition(...).setProxy(...)` sebelum halaman dimuat).
  Cara menyalakan: klik **•••** di kartu akun → **Edit akun**, centang
  **Aktifkan proxy untuk akun ini saja**, pilih jenis **HTTP / HTTPS /
  SOCKS5**, isi host dan port (mis. `127.0.0.1:8080`), pilih **negara**
  (dropdown lengkap ±195 negara, bisa dicari — Indonesia, Singapura,
  Amerika Serikat, Jepang, Jerman, dll) lalu **wilayah** (untuk
  Indonesia: 38 provinsi + kota besar, mis. DKI Jakarta, Jawa Barat —
  Bandung, Jawa Timur — Surabaya, Bali, Sumatera Utara — Medan; untuk
  negara umum lain: state/provinsi utamanya, mis. AS: California,
  New York, Texas; Jepang: Tokyo, Osaka; kalau wilayahnya belum ada,
  pilih "Wilayah lain / isi sendiri" dan tulis sendiri), Simpan. Cara
  cepat: klik **•••** → **Nyalakan proxy** / **Matikan proxy** (kalau
  host/port belum diisi, aplikasi meminta mengisinya dulu di Edit akun).
  Setelah proxy diubah, tab akun itu dimuat ulang supaya proxy baru
  dipakai. Kartu akun menampilkan penanda **Proxy aktif • Indonesia —
  Jakarta • http://host:port** kalau proxy-nya aktif — itu penanda
  pengaturan, bukan status login. **Jujur:** pilihan negara & wilayah
  lengkap, tapi **server proxy-nya dari kamu sendiri** — AkunHub
  tidak menyediakan server proxy untuk semua negara/wilayah. Memilih
  "Indonesia — Jakarta" saja tidak membuat server proxy di Jakarta;
  host/port proxy harus diisi dari proxy yang kamu punya / langganan
  (mis. Clash / NekoBox / v2ray / penyedia proxy lain). Proxy
  ber-username/password belum didukung di v1.1 (tidak ada kolom password
  proxy, dan password proxy tidak disimpan). Kalau proxy salah atau
  tidak bisa dijangkau, halaman akun itu tidak akan terbuka — periksa
  host/port-nya, lalu matikan proxy-nya.
- **Viewer ringkas (v1.1.8).** Address bar hanya kotak URL + lencana proxy. Logout dan Buka di Tab Baru ada di menu **•••** tiap akun. Tombol tutup tab di dalam tab strip juga **×** kecil, terlihat jelas saat tab aktif / hover, seperti Chrome.
- **Kelompok kontrol — □ × di ujung kanan tab strip.** Urutannya
  persis seperti Chrome: **—** minimize jendela (ke taskbar),
  **□** maximize / restore jendela (klik sekali maximize, klik lagi
  kembali ke ukuran semula — ikonnya berubah jadi **❐** saat sudah
  maximize), **×** tutup **tab aktif** (bukan menutup aplikasi).
  Tombol **—** di kelompok — □ × = minimize **jendela** ke taskbar. Untuk menyembunyikan tab/akun tapi tugas tetap jalan, klik tab lain / tombol **+** — tab lama tetap terbuka di latar belakang.
  Kelompok ini ada **di dalam aplikasi** (bar tab strip), bukan
  menggantikan title bar Windows asli — tombol kontrol jendela asli
  Windows (— □ × di pojok kanan atas, dari sistem operasi) tetap ada
  dan tetap berfungsi seperti biasa. Menutup aplikasi tetap lewat
  title bar Windows / Alt+F4.
- **"Buka di Tab Baru ↗" — bukan Chrome luar lagi.** Tombol ini dan
  menu titik tiga **Buka di Tab Baru** sekarang membuka halaman saat
  ini / akun itu sebagai **tab baru DI DALAM aplikasi**, memakai
  partition akun yang sama supaya sesi login tetap sama. Tidak ada lagi
  tombol di viewer yang melempar user ke Chrome luar. Tab dari New
  Tab kosong memakai partition umum terpisah `persist:browser` — tidak
  pernah dicampur dengan partition akun Muse/Gmail mana pun.
- **Edit nama akun lewat titik tiga (•••) sudah diperbaiki.** Dulu menu
  ••• bisa langsung tertutup lagi di klik yang sama, sehingga Edit
  tidak bisa dipakai. Sekarang klik ••• benar-benar membuka menu:
  Buka di dalam aplikasi, Buka di Tab Baru, Edit akun, Tandai favorit,
  Logout sesi akun ini, Hapus. **Edit akun** membuka modal — nama akun
  (mis. "3 Muse AI") bisa diubah dan tersimpan; nama baru langsung
  tampil di kartu dashboard, di daftar New Tab, dan di judul tab viewer
  kalau akun itu sedang terbuka. Edit **tidak mengubah id akun**
  (mis. `muse-03` tetap `muse-03`) dan **tidak mengubah partition**
  (`persist:muse-muse-03` tetap sama), jadi sesi login akun itu tidak
  hilang / tidak tertukar. Label email, URL, dan catatan tetap bisa diubah.
- **Logo diperbaiki (v1.1).** Logo Instagram sempat tampil sebagai
  kotak putih kosong karena gradient-nya (`url(#igGrad)`) tidak
  didefinisikan di dalam SVG. Sekarang setiap gradient didefinisikan
  di dalam SVG-nya sendiri: Instagram (gradient resmi diagonal
  #FEDA75 → #FA7E1E → #D62976 → #962FBF → #4F5BD5), Gemini
  (biru-ungu-merah resmi), Dola, dan Outlook. Semua 19 logo diaudit:
  tidak ada lagi referensi gradient yang menggantung.

## Cara update dari v1.0.0 ke v1.1 (manual)

Aplikasi ini tidak punya update otomatis. Caranya:

1. Tutup dulu aplikasi AkunHub yang sedang terbuka.
2. Download zip v1.1, ekstrak, dan timpa folder lamanya di
   `C:\Users\ozi\Downloads\istana-virtual-windows`
   (atau klik 2x `akunhub-build.bat` di folder itu — file ini
   mengecek folder, menjalankan `npm install`, lalu `npm run build`).
3. Jalankan installer baru `dist\AkunHub-Setup-1.1.12.exe`.

**Data aman, tidak perlu login ulang — migrasi otomatis dari nama lama.**
Di v1.0.0 data tersimpan di `%APPDATA%\Istana Virtual\`, sedangkan
v1.1 (AkunHub) memakai `%APPDATA%\AkunHub\`. Saat pertama kali jalan
sebagai AkunHub, aplikasi memeriksa: kalau
`%APPDATA%\AkunHub\accounts.json` belum ada TAPI
`%APPDATA%\Istana Virtual\accounts.json` ada, aplikasi **menyalin**
`accounts.json` DAN folder `Partitions\` dari folder lama ke folder
baru — folder lama **dibiarkan sebagai cadangan, tidak dihapus**.
Akun dan sesi login (termasuk proxy per akun) ikut pindah.

**Jujur:** kalau migrasi gagal (mis. folder lama sudah dihapus atau
rusak), akun bisa ditambahkan lagi dan login ulang — tapi **jangan
hapus folder `%APPDATA%\Istana Virtual` dulu** sebelum memastikan
AkunHub sudah menampilkan semua akunmu.

**Data aman, tidak perlu login ulang.** Akun dan sesi login tidak
tersimpan di folder program, melainkan terpisah di:

```
%APPDATA%\AkunHub\accounts.json
%APPDATA%\AkunHub\Partitions\persist-muse-muse-01
%APPDATA%\AkunHub\Partitions\persist-muse-muse-02
...dan seterusnya
```

Jangan hapus folder `%APPDATA%\AkunHub` saat update. Yang
membuat harus login lagi hanya kalau kamu menekan **Logout akun ini**
atau menghapus folder itu.

## Fitur

- Cari akun, tambah akun (+ nama, label email, catatan, URL layanan),
  edit, hapus dengan konfirmasi, favorit bintang, buka/tutup grup layanan,
  penghitung `x/100`, statistik di menu samping, tombol Cek Update.
- **BUKA** membuka layanan di dalam aplikasi sebagai **tab baru**.
  Di atas viewer ada **tab strip** (tab per akun + tombol **+** New Tab)
  dan **address bar** (hanya kotak URL + lencana proxy).
- Penyimpanan lokal di folder userData Windows; tidak ada server, tidak
  ada akun cloud, tidak ada data yang dikirim ke mana pun.

## Cara install & menjalankan (Windows)

### Syarat

- Windows 10/11 64-bit.
- Node.js LTS 20 atau 22 (unduh di https://nodejs.org — pilih LTS,
  centang "Add to PATH" saat instalasi). Cek di PowerShell:
  `node -v` dan `npm -v` harus menampilkan nomor versi.

### 1. Instal dependensi

Buka PowerShell di folder proyek ini, lalu:

```powershell
npm install
```

### 2. Jalankan untuk mencoba (mode dev)

```powershell
npm run dev
```

atau:

```powershell
npm start
```

Aplikasi terbuka. Coba dulu dengan 2 akun Muse: klik **BUKA** pada
1 Muse AI, login email A di dalam aplikasi, tutup viewer, lalu klik
**BUKA** pada 2 Muse AI dan login email B. Setelah itu, bolak-balik
membuka 1 dan 2 — masing-masing harus tetap menampilkan akunnya sendiri.

### 3. Buat installer .exe

```powershell
npm run build
```

Hasilnya ada di folder `dist/`, misal
`AkunHub-Setup-1.1.12.exe` (installer NSIS: bisa pilih folder
instalasi, membuat shortcut Desktop dan Start Menu).

Versi portable (tanpa instalasi, satu file .exe):

```powershell
npm run build:portable
```

### 4. Verifikasi / lint

```powershell
npm run verify   # pemeriksaan katalog, logo, isolasi partition, larangan status palsu
npm run lint     # node --check semua file JS
```

## Cara pakai pertama kali

1. Buka aplikasi, pilih tab **AI**.
2. Di grup **Muse AI**, klik **BUKA** pada **1 Muse AI**.
3. Di halaman Muse yang terbuka **di dalam aplikasi**, login dengan
   email A seperti biasa.
4. Tekan tombol **+** Tab baru untuk membuka New Tab. Sesi email A tersimpan di tab-nya.
5. Klik **BUKA** pada **2 Muse AI**, login dengan email B.
6. Mulai sekarang, membuka 1 Muse AI selalu menampilkan email A,
   dan 2 Muse AI selalu menampilkan email B — tanpa logout-login manual
   dan tanpa Profil Chrome.
7. Untuk menambah akun: tekan **+** pada layanan, isi nama dan label
   email, simpan, lalu BUKA dan login di dalam aplikasi.
8. Untuk logout satu akun: buka akun itu, tekan **Logout akun ini**
   di bar atas viewer.

## Batasan yang jujur

- **Layanan bisa menolak WebView.** Beberapa layanan mendeteksi
  WebView/Electron dan meminta verifikasi tambahan, menampilkan halaman
  "browser tidak didukung", atau memblokir login. Itu keputusan layanan
  tersebut, bukan bug aplikasi ini. Sejak v1.1 tidak ada lagi jalan
  keluar ke Chrome luar dari dalam aplikasi — semua tab adalah tab
  internal, jadi kalau layanan menolak WebView, login di dalam aplikasi
  memang tidak bisa untuk layanan itu.
- **Login dua langkah / passkey** mungkin memerlukan aplikasi
  authenticator di HP; selesaikan di dalam viewer seperti biasa.
- **Tidak ada sinkronisasi antar perangkat.** Data akun hanya ada di
  PC ini (folder userData). Pindah PC = tambah akun lagi dan login ulang.
- **Tidak ada server update.** Tombol **Cek Update** hanya menampilkan
  versi lokal dan menyatakan tidak ada server update. Periksa rilis baru
  secara manual.
- **Ikon aplikasi** sudah diganti ke logo AkunHub pilihan user (Huruf A Gradient, teal ke biru): `build/icon.png` (512×512) dan `build/icon.ico` (16–256px), dipakai sebagai ikon jendela dan ikon installer Windows.
- Build `.exe` **hanya bisa dibuat penuh di Windows**. Di Linux (VM
  pengembangan ini) hanya bisa diverifikasi logika dan dependensi;
  installer Windows tidak diuji end-to-end di sini.

## Yang sudah / belum diverifikasi (2026-12-10, VM Linux — v1.1.0)

Sudah diverifikasi di VM ini (v1.1.0, 2026-12-10):

- `npm run verify` — **lolos semua**: 19 layanan, urutan (TikTok setelah
  Facebook, Chrome terakhir di Akun setelah Shopee), URL Chrome umum,
  11 akun awal Muse AI, logo SVG untuk semua layanan, partition
  `persist:` per akun, logout per akun (`clearStorageData`), popup
  login di view yang sama, tidak ada field password, tidak ada status
  "Terhubung" palsu. Baru di v1.1: main memakai `Map` untuk banyak
  view, IPC activate/close/navigate/go-forward tab, event
  `viewer:tab-updated`, tab akun tidak diduplikasi, menu ••• tidak
  langsung tertutup, edit nama tanpa mengubah id/partition, Refresh
  per tab aktif, tab browser internal `persist:browser`, tidak ada
  lagi jalur ke browser luar, dan **semua 19 logo diaudit: setiap
  referensi gradient `url(#...)` punya definisinya di SVG yang sama**
  (Instagram, Gemini, Dola, Outlook yang dulu menggantung kini
  terdefinisi).
- `npm run lint` (`node --check` semua file JS) — **lolos**.
- **Uji logika tab + menu + edit + refresh + tab internal + minimize
  + tombol ikon + proxy + negara/wilayah (jsdom, /tmp — bukan bagian
  proyek)** — **73/73 lolos**: klik ••• membuka menu dan tidak langsung
  tertutup; Edit akun mengubah "3 Muse AI" jadi nama baru, id `muse-03`
  dan partition `persist:muse-muse-03` tetap, nama tersimpan lewat
  `persist()`; BUKA akun yang sama dua kali hanya membuat 1 tab akun;
  BUKA akun lain menambah tab tanpa menggantikan tab lama; pindah tab
  bolak-balik 3x tidak membuat ulang view / tidak reload / tidak
  menutup tab lain; Refresh memanggil reload untuk tab aktif saja;
  Back/Forward per tab; event tab-updated mengubah address bar; Buka di
  Tab Baru memakai partition akun yang sama; ketik URL di New Tab
  membuka tab browser dengan `persist:browser`; Daftar dari New Tab
  tidak menutup tab; tombol Tab (n) kembali ke viewer dengan tab utuh;
  minimize tab memindahkan tab aktif ke New Tab tanpa menutup apa pun;
  — jendela memanggil minimizeWindow; □ memanggil toggleMaximize dan
  ikonnya berubah jadi ❐; × kelompok — □ × menutup tab aktif saja;
  semua tombol address bar ikon kecil (≤2 karakter) dan punya tooltip;
  dropdown negara berisi 198 negara dan bisa dicari; wilayah Indonesia
  38 provinsi; proxy muse-03 tersimpan (SOCKS5 127.0.0.1:1080,
  ID/Indonesia/DKI Jakarta), ganti negara ke SG me-reset wilayah,
  proxy muse-07 beda (US/California), BUKA akun membawa proxy-nya,
  toggle menu ••• mematikan proxy, dan setelah tutup-buka proxy kedua
  akun tetap tersimpan dan tidak tertukar.
- **Uji proxy per partition di Electron asli (VM)** — **lolos**:
  partition A `setProxy(http=127.0.0.1:18080)` → resolveProxy
  `PROXY 127.0.0.1:18080`; partition B direct → `DIRECT`; partition C
  SOCKS5 → `SOCKS5 127.0.0.1:11080`; setelah B di-set direct, A tetap
  `PROXY 127.0.0.1:18080` (tidak saling campur). Ini membuktikan
  `setProxy` per partition bekerja — tapi dengan server proxy dummy
  localhost (tidak ada server proxy sungguhan yang mendengarkan);
  proxy nyata dengan server user sendiri belum diuji di Windows.
- **Uji migrasi nama lama di Electron asli (VM)** — **lolos**: folder
  lama simulasi `%APPDATA%\Istana Virtual\` (accounts.json 2 akun +
  `Partitions\persist-muse-muse-01/02`) disalin otomatis ke folder
  baru `AkunHub\` saat aplikasi pertama dibuka — accounts.json
  tersalin utuh (termasuk proxy akun), folder Partitions tersalin,
  dan folder lama tetap ada sebagai cadangan (tidak dihapus).
- **Uji logo (node + screenshot Electron, semua 19 layanan)** —
  **lolos**: tiap logoSVG mengembalikan SVG berisi path/rect/circle,
  dan 4 logo ber-gradient (Instagram, Gemini, Dola, Outlook) kini
  punya definisi gradientnya. Sebelum perbaikan, keempatnya memakai
  `url(#...)` tanpa definisi — Instagram tampil sebagai kotak putih
  kosong. Screenshot render 19 logo di ukuran 38px / 30px / 18px
  dilihat langsung: semua logo dikenali sekilas (Gemini bintang
  gradient biru-ungu-merah tajam, Instagram kamera gradient,
  Chrome full-colour, Muse M biru, TikTok, dll) — tidak ada yang
  putih kosong, terpotong, atau buram.
- **Smoke test Electron di VM** (`xvfb-run`, 30 detik): aplikasi
  terbuka dan berjalan tanpa error JavaScript. Yang muncul hanya
  noise lingkungan VM (DBus tidak ada, GPU tidak ada); proses
  berhenti karena dibatasi timeout 30 detik, bukan karena crash.
  Layout viewer (tab strip + address bar ikon) diuji lewat screenshot
  halaman viewer di lebar 1024px: tidak ada tombol terpotong,
  address bar tetap lega untuk kotak URL.
- **Smoke test UI (jsdom, /tmp — bukan bagian proyek)** —
  **lolos semua**: 11 kartu Muse AI dengan penghitung 11/100; cari
  "3 Muse" menyaring jadi 1 kartu; favorit tersimpan; BUKA pada
  2 Muse AI memanggil `openViewer` dengan `serviceId=muse`,
  `accountId=muse-02` (partition `persist:muse-muse-02`) dan viewer
  tampil dengan catatan sesi terpisah; tutup viewer kembali ke
  dashboard; tab Media Sosial berurutan YouTube, Instagram, Threads,
  Facebook, TikTok; tab Akun berurutan Gmail, Outlook, Proton Mail,
  Shopee, Chrome; tambah akun ke-12 menaikkan penghitung jadi 12/100
  dengan id stabil `muse-12` dan tanpa field password; tidak ada
  input password dan tidak ada teks "Terhubung" di DOM.

Belum diverifikasi:

- **Menjalankan aplikasi (`npm run dev`) dengan tampilan dan
  WebContentsView yang terlihat** — VM ini Linux tanpa GPU/DBus;
  jendela sempat terbuka di Xvfb tanpa error JS, tetapi tampilan
  viewer (halaman Muse di dalam aplikasi) tidak dilihat secara visual.
- **Tugas Muse yang sebenarnya berjalan lama di latar belakang di
  Windows** — logika "pindah tab tidak destroy/reload view" sudah
  diuji di jsdom (openViewer/navigate/closeTab tidak bertambah saat
  pindah tab), tetapi tugas nyata yang berjalan berjam-jam di Muse 1
  sementara Muse 2 dibuka belum bisa diuji di VM Linux.
- **Tombol — □ × jendela di Windows** — IPC minimize/maximize-toggle
  dan perubahan ikon □ → ❐ sudah diuji di jsdom, tetapi klik tombol
  itu di jendela Windows asli belum diuji.
- **Build installer `.exe` (`npm run build`)** — electron-builder
  untuk target Windows memerlukan build di Windows (di Linux butuh
  Wine, yang tidak terpasang di VM ini); **tidak dijalankan di sini**.
  Jalankan `npm run build` di PC Windows sesuai langkah di atas.
- **Login nyata 2 akun Muse (A dan B) secara bergantian di viewer**
  — butuh akun Muse asli dan interaksi login di Windows; belum diuji.
  Logika isolasinya (partition terpisah per akun) sudah diverifikasi
  secara statis dan lewat smoke test IPC, tetapi bukti login A/B yang
  sebenarnya hanya bisa didapat dari uji di Windows.

## Struktur proyek

```
istana-virtual-windows/
├── package.json          # Electron 34 + electron-builder
├── main.js               # Main process: jendela, partition, viewer, penyimpanan
├── preload.js            # Jembatan aman (contextBridge) ke renderer
├── renderer/
│   ├── index.html        # Dashboard + viewer
│   ├── styles.css        # Tema gelap / teal
│   ├── renderer.js       # Logika UI dashboard & viewer
│   ├── services.js       # Katalog 19 layanan + 11 akun awal Muse AI
│   └── logos.js          # Logo asli tiap layanan (glyph + warna resmi)
├── scripts/
│   └── verify.js         # Pemeriksaan otomatis (npm run verify)
└── README.md
```

## Lisensi

MIT. Logo dan merek tiap layanan adalah milik pemiliknya masing-masing
dan dipakai apa adanya sebagai penanda layanan.
