# UPDATE-CARA-PAKAI.md — Update AkunHub otomatis seperti Play Store

Mulai v1.1.13, AkunHub punya tombol **Cek Pembaruan** di toolbar dashboard (dekat kontrol zoom − 100% +). Kalau ada versi baru, tinggal klik **Update** di aplikasi, lalu **Restart & Install**. Tidak perlu lagi download zip, ekstrak, dan PowerShell manual — **untuk update berikutnya**.

Tapi tombol itu **belum bisa bekerja sebelum langkah 1–4 di bawah selesai**. Jujur: sekarang belum ada repo GitHub, belum ada rilis yang diterbitkan, dan v1.1.13 belum ter-install di PC kamu.

---

## 1. Buat repo GitHub baru

1. Buka https://github.com/new (login dengan akun GitHub kamu).
2. **Repository name:** `AkunHub`.
3. Pilih **Public** (disarankan — lihat catatan di bawah).
4. Jangan centang "Add a README file" (kode sudah ada README-nya).
5. Klik **Create repository**.

**Catatan jujur tentang Public vs Private:**

- **Public (disarankan):** auto-update bekerja tanpa token tambahan. Tapi kode sumber AkunHub bisa dilihat siapa saja.
- **Private:** kode tidak bisa dilihat orang, tapi auto-update butuh token GitHub tambahan di tiap PC dan lebih rumit — tidak disarankan untuk tahap ini.

## 2. Ganti owner/repo placeholder

Di folder proyek ini, buka **`package.json`**, cari `"build"` → `"publish"`:

```json
"publish": { "provider": "github", "owner": "369isme", "repo": "AkunHub" }
```

Sudah diganti di v1.1.15: `owner` sekarang **`369isme`**, repo **`AkunHub`** (https://github.com/369isme/AkunHub). Akun ini sebelumnya bernama `369isme-create` — user mengganti nama akun GitHub-nya pada 2026-12-10, jadi repo lama `369isme-create/AkunHub` sudah tidak ada lagi. Tidak perlu diganti lagi.

## 3. Push kode + tag, tunggu Actions selesai

Di PowerShell, dari folder proyek:

```
git init
git add .
git commit -m "AkunHub v1.1.17"
git branch -M main
git remote add origin https://github.com/369isme/AkunHub.git
git push -u origin main
git tag v1.1.17
git push origin v1.1.17
```

(Repo: https://github.com/369isme/AkunHub — publik.)

Lalu buka tab **Actions** di repo GitHub kamu dan tunggu workflow **"Build & Release Windows"** selesai (hijau ✓). Setelah itu buka tab **Releases** — harus ada rilis **v1.1.17** dengan file `AkunHub-Setup-1.1.17.exe`.

Kalau Actions merah ✗, klik workflow-nya dan baca log langkah yang gagal.

## 4. Install v1.1.17 secara MANUAL sekali terakhir

Versi AkunHub yang sekarang ada di PC kamu (v1.1.13) **sudah punya auto-updater, tapi masih berisi placeholder repo yang salah**, dan v1.1.14 yang sudah ter-push ke GitHub berisi owner lama `369isme-create` (akun itu sudah diganti nama jadi `369isme`), dan v1.1.15 GAGAL di Actions karena `scripts/verify.js` di repo masih versi lama (tidak ikut ter-upload saat push), jadi update ke v1.1.17 ini masih harus manual sekali terakhir — download zip, ekstrak, `npm install`, `npm run build`, install.

Perintahnya (download dulu zip v1.1.17 sampai selesai):

```
Stop-Process -Name "AkunHub" -Force -ErrorAction SilentlyContinue
Expand-Archive -Path "$env:USERPROFILE\Downloads\akunhub-windows-v1.1.17.zip" -DestinationPath "$env:USERPROFILE\Downloads\akunhub-v1.1.17" -Force
cd "$env:USERPROFILE\Downloads\akunhub-v1.1.17\istana-virtual-windows"
npm install
npm run build
start dist\AkunHub-Setup-1.1.17.exe
```

Akun dan sesi login kamu aman: data tetap di `%APPDATA%\AkunHub` dan tidak dihapus saat install/update.


## File apa saja yang ikut di-push (git-ready)

Folder proyek ini sudah git-ready. Yang di-push ke repo:

- `main.js`, `preload.js`, `renderer/` (semua file UI + logo)
- `package.json`, `package-lock.json`
- `scripts/verify.js`, `README.md`, `UPDATE_REPO.md`, `UPDATE-CARA-PAKAI.md`
- `build/icon.png`, `build/icon.ico`
- `.github/workflows/build-release.yml` (workflow Actions)
- `.gitignore`

Yang **TIDAK** ikut di-push (sudah dikecualikan `.gitignore`):

- `node_modules/` — di-install ulang dengan `npm install` di tiap mesin
- `dist/` — hasil build installer, dibuat ulang dengan `npm run build`
- `*.log`

Jadi cukup `git add .` dari folder proyek — file yang tidak boleh ikut sudah otomatis terlewat.


## PENTING: Jangan buat release manual dulu di web GitHub

**Jangan** membuat release vX.Y.Z secara manual lewat tombol "Create a new release" di web GitHub sebelum workflow jalan. Kalau release sudah terlanjur dibuat sebagai *published release*, electron-builder yang mau publish sebagai *draft* akan me-skip upload — installer ter-build tapi tidak ter-upload, dan run Actions tetap hijau (ini yang terjadi di v1.1.14: run #1 sukses 1m 12s tapi release hanya berisi 2 arsip source code, tanpa exe dan tanpa latest.yml).

Untuk mencegahnya, `package.json` → `build.publish` sudah diset `"releaseType": "release"` sejak v1.1.15, supaya electron-builder menerbitkan ke release yang sudah ada (published), bukan mengharapkan draft. Jadi:

- Cara yang benar: cukup push tag (`git tag v1.1.17` → `git push origin v1.1.17`), biarkan workflow yang membuat dan mengisi release-nya.
- Kalau release sudah terlanjur dibuat manual, pastikan `"releaseType": "release"` sudah ada di `package.json` sebelum push tag — kalau tidak, installer akan ter-build tapi tidak ter-upload.


## PENTING: Push SEMUA file yang berubah (pelajaran dari kegagalan v1.1.15)

v1.1.15 **GAGAL** di GitHub Actions karena saat push hanya 5 file yang di-upload (package.json, main.js, README, UPDATE_REPO, UPDATE-CARA-PAKAI) — **`scripts/verify.js` TIDAK ikut ter-upload**, jadi verify.js di repo masih versi lama yang mengecek owner `369isme-create` dan versi 1.1.14, dan step "Verifikasi kode" gagal (3 pemeriksaan GAGAL) sehingga installer tidak ter-build.

Karena itu, saat push versi baru, **upload SEMUA file yang berubah**, bukan hanya beberapa. Cara paling aman: dari folder proyek jalankan `git add .` lalu `git status` dan pastikan `scripts/verify.js` (dan semua file lain yang berubah) ada di daftar — jangan upload file satu per satu lewat web GitHub.

## 5. Cara rilis versi berikutnya (v1.1.17 dst.)

1. Naikkan versi di `package.json` (dan di `main.js` `APP_VERSION`).
2. Commit + push ke repo.
3. Buat tag baru: `git tag v1.1.17` lalu `git push origin v1.1.17`.
4. Tunggu Actions selesai — installer muncul di Releases.
5. Di AkunHub, klik **Cek Pembaruan** → kalau ada update, klik **Update** (tunggu download 100%) → klik **Restart & Install**. Selesai, aplikasi restart dengan versi baru.

## Cara pakai tombol Update (setelah langkah 1–4 selesai)

| Tampilan | Artinya |
|---|---|
| `AkunHub sudah versi terbaru (v1.1.17).` | Tidak ada update. |
| `Update tersedia v1.1.14` + tombol **Update** | Ada versi baru — klik **Update** untuk mengunduh. |
| `Mengunduh update… 45%` | Sedang download, tunggu sampai 100%. |
| `Update v1.1.14 sudah diunduh` + tombol **Restart & Install** | Klik itu — aplikasi restart dan update terpasang. |
| `Belum bisa cek update — repo GitHub belum disiapkan` | Repo/rilis belum ada di GitHub, atau konfigurasi repo di `package.json` kosong. |
| `Gagal cek update: ...` | Tidak ada internet, atau rilis belum diterbitkan. |

Aplikasi juga mengecek update sendiri secara diam-diam setiap kali dibuka — memberi tahu hanya kalau ada update.
