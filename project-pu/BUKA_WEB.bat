@echo off
title Menjalankan Web PUPR 2026
echo ========================================================
echo     MEMBUKA PORTAL RESMI KEMENTERIAN PUPR
echo ========================================================
echo.

cd /d "%~dp0"

echo [1/2] Menjalankan server lokal port 8080...
start /b python -m http.server 8080 >nul 2>&1

echo [2/2] Membuka halaman web di browser...
start http://localhost:8080/tamu.html
start http://localhost:8080/index.html

echo.
echo Jika browser belum menampilkan halaman, buka file langsung:
echo 1. Klik ganda tamu.html
echo 2. Klik ganda index.html
echo ========================================================
echo Web siap digunakan!
pause

