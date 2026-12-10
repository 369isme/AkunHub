@echo off
chcp 65001 >nul
title AkunHub - Build Installer v1.1.0
cd /d "%~dp0"
echo ==============================================
echo  AkunHub v1.1.0 - Build Installer Windows
echo  (sebelumnya bernama Istana Virtual)
echo ==============================================
echo.
if not exist package.json (
  echo [GAGAL] File package.json tidak ditemukan di folder ini.
  echo Pastikan file ini berada di dalam folder proyek AkunHub
  echo (folder yang berisi package.json dan main.js).
  echo.
  pause
  exit /b 1
)
where node >nul 2>&1
if errorlevel 1 (
  echo [GAGAL] Node.js tidak ditemukan.
  echo Install dulu Node.js LTS dari https://nodejs.org
  echo lalu jalankan lagi file ini.
  echo.
  pause
  exit /b 1
)
echo Node:
node -v
echo NPM:
npm -v
echo.
echo [1/2] Menginstall dependensi (npm install)...
call npm install
if errorlevel 1 (
  echo.
  echo [GAGAL] npm install gagal. Periksa koneksi internet / pesan error di atas.
  echo.
  pause
  exit /b 1
)
echo.
echo [2/2] Membuat installer (npm run build)...
call npm run build
if errorlevel 1 (
  echo.
  echo [GAGAL] npm run build gagal. Periksa pesan error di atas.
  echo (Kalau ada error winCodeSign / symbolic link, klik kanan
  echo  file ini lalu pilih "Run as administrator", lalu coba lagi.)
  echo.
  pause
  exit /b 1
)
echo.
echo ==============================================
echo  SELESAI! Installer ada di:
echo  dist\AkunHub-Setup-1.1.0.exe
echo ==============================================
echo  Klik 2x file itu untuk install AkunHub.
echo  Data lama dari Istana Virtual (akun + sesi login)
echo  dimigrasikan otomatis saat aplikasi pertama dibuka.
echo  Folder lama %APPDATA%\Istana Virtual dibiarkan
echo  sebagai cadangan, jangan dihapus dulu.
echo.
pause
