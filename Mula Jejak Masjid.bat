@echo off
rem Keep this window open whatever happens, so any message stays readable.
if "%~1"=="stay" goto begin
cmd /k ""%~f0" stay"
exit /b
:begin
title Jejak Masjid
cd /d "%~dp0"
echo.
echo  ===== Jejak Masjid =====
echo.

where node >nul 2>nul
if errorlevel 1 goto nonode

echo  Checking packages. The first time takes 2 to 5 minutes...
echo  Menyemak pakej. Kali pertama mengambil masa 2 hingga 5 minit...
echo.
call npm install
if errorlevel 1 goto installfail

:start
echo.
echo  Open Expo Go on your iPhone, then scan the QR code below with the Camera app.
echo  Buka Expo Go di iPhone, kemudian scan kod QR di bawah dengan app Kamera.
echo  Phone and PC must be on the same Wi-Fi.  /  Telefon dan PC mesti guna Wi-Fi yang sama.
echo.
call npx expo start
goto end

:nonode
echo  Node.js is not installed. Opening the download page...
echo  Node.js belum dipasang. Membuka laman muat turun...
echo  Install the LTS version, restart the PC, then double-click this file again.
start "" https://nodejs.org/en/download
goto end

:installfail
echo.
echo  Install failed. Check your internet, then double-click this file again.
echo  Pemasangan gagal. Semak internet, kemudian klik dua kali fail ini lagi.
goto end

:end
echo.
echo  You can close this window.  /  Anda boleh tutup tetingkap ini.
