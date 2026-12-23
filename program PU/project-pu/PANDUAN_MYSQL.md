# PANDUAN INTEGRASI DATABASE MYSQL - PORTAL KEMENTERIAN PU

Sistem ini telah dilengkapi dengan struktur database **MySQL** dan file **API Backend (PHP & PDO)** lengkap untuk kebutuhan data kedinasan Kementerian PU.

---

## 1. File Database MySQL
File SQL siap import berada di:
👉 `database.sql`

Database ini berisi 4 tabel utama:
1. `users` : Data akun pegawai, hak akses (Super Admin, Bidang, Sakres), dan foto profil.
2. `reports` : Data laporan masuk buku tamu, disposisi 5 bidang, berkas lampiran, dan surat balasan resmi Sakres.
3. `audit_logs` : Catatan log aktivitas kedinasan (audit trail).
4. `reset_requests` : Permohonan reset kata sandi staf ke Super Admin.

---

## 2. Cara Import ke phpMyAdmin (XAMPP / Laragon / cPanel)

1. Buka browser ke **phpMyAdmin** (misal: `http://localhost/phpmyadmin`).
2. Buat database baru bernama:
   ```sql
   db_portal_pu
   ```
3. Klik tab **Import** pada database `db_portal_pu`.
4. Pilih file **`database.sql`** dari folder proyek Anda.
5. Klik tombol **Import / Go**.

---

## 3. Konfigurasi Koneksi PHP
File konfigurasi database berada di:
👉 `api/koneksi.php`

```php
$host = 'localhost';
$user = 'root';     // Sesuaikan dengan user mysql Anda
$pass = '';         // Sesuaikan dengan password mysql Anda
$db   = 'db_portal_pu';
```

---

## 4. Mode Operasional Sistem (Hybrid)
- **Mode Web Hosting Statis (GitHub Pages):**
  Menggunakan penyimpanan browser (LocalStorage & Firebase Sync) sehingga tetap bisa dibuka tanpa server backend.
- **Mode Server Lokal / VPS / Web Hosting MySQL (XAMPP/Laragon/Apache/Nginx):**
  Menggunakan endpoint API di folder `api/laporan.php` yang langsung menyimpan dan membaca dari basis data MySQL `db_portal_pu`.

