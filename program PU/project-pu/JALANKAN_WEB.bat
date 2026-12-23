@echo off
title Menjalankan Portal PUPR 2026
echo ======================================================
echo    MEMULAI PORTAL RESMI KEMENTERIAN PUPR (PORT 8080)
echo ======================================================
echo.

cd /d "%~dp0"

echo [1/2] Menutup proses server lama jika ada...
taskkill /F /IM python.exe 2>nul

echo [2/2] Membuka browser...
start http://localhost:8080/tamu.html
start http://localhost:8080/index.html

echo.
echo ======================================================
echo    SERVER AKTIF DI http://localhost:8080
echo    Tekan Ctrl+C untuk menghentikan server
echo ======================================================
echo.

python -m http.server 8080
pause

