# Portal Manajemen Pengguna - Kementerian Pekerjaan Umum dan Perumahan Rakyat (PUPR)

Sistem Informasi Pengelolaan Identitas dan Manajemen Pengguna Berbasis Peran (**Role-Based Access Control / RBAC**) Standar Kantor Kementerian PUPR.

---

## 🏛️ Fitur Tahap 2: Manajemen Peran (Super Admin, Admin Unit, PIC)

Pada Tahap 2, sistem telah diperluas dengan 3 tingkatan hak akses resmi:

### 1. 👑 Super Admin (`Super Admin`)
- **Cakupan Akses**: Seluruh Unit Kerja / Direktorat Jenderal di lingkungan Kementerian PUPR.
- **Wewenang**:
  - Melihat data pengguna dari seluruh unit kerja.
  - Menambah, mengubah, dan menghapus akun di semua tingkatan (`Super Admin`, `Admin Unit`, `PIC`).
  - Memfilter daftar berdasarkan seluruh unit kerja.
  - Memantau total statistik keseluruhan institusi.

### 2. 🏢 Admin Unit (`Admin Unit`)
- **Cakupan Akses**: Terbatas pada unit kerjanya sendiri (contoh: *Ditjen Bina Marga*, *Ditjen Sumber Daya Air*, dll.).
- **Wewenang**:
  - Mengelola data pegawai dan staf PIC di dalam unit kerjanya.
  - Mendaftarkan user baru khusus untuk unit kerjanya (pilihan unit terkunci otomatis ke unit kerjanya).
  - Mengubah dan menghapus akun di dalam unit kerjanya.
  - **Proteksi**: Tidak dapat mengubah atau menghapus akun Super Admin atau akun dari unit kerja lain.

### 3. 👷 PIC / Staf Pelaksana (`PIC`)
- **Cakupan Akses**: Khusus anggota tim pada unit kerjanya.
- **Wewenang**:
  - **Mode Baca (Read-Only)** terhadap daftar rekan kerja di unitnya.
  - Tombol "+ Tambah User" disembunyikan.
  - Hanya dapat mengubah data profil dan kata sandi miliknya sendiri.
  - Tidak memiliki wewenang mengubah atau menghapus data pegawai lain.

### 4. 🖥️ Antarmuka Akses Pengguna Model Dual-Panel (Standar Kantor PUPR)
- **Sisi Kiri (Identitas Resmi & Akses Cepat)**:
  - Lambang dan identitas resmi Kementerian PUPR RI.
  - Ringkasan penjelasan 3 tingkatan hak akses peran (`Super Admin`, `Admin Unit`, `PIC`).
  - Pintasan akun uji coba 1-klik yang rapi dan terisolasi dari form login.
  - Tombol Reset Data Uji Coba Bawaan.
- **Sisi Kanan (Form Masuk & Registrasi)**:
  - Tab navigasi bersih antara **Masuk Akun** dan **Pendaftaran Baru**.
  - Peringatan kesalahan login inline (*Inline Error Alert*) yang jelas jika ID/Password salah.
  - Fitur **Ingat ID User** (*Remember ID*) menggunakan LocalStorage.
  - Tombol intip kata sandi dengan ikon mata SVG yang rapi.
  - Form pendaftaran akun baru terstruktur rapi.

---

## 🔑 Akun Bawaan untuk Uji Coba Cepat (Tahap 2)

| Tingkat Peran | ID User | Kata Sandi | Nama Pegawai | Unit Kerja |
| :--- | :--- | :--- | :--- | :--- |
| **Super Admin** | `PUPR-SUP01` | `pupr123` | Drs. Bambang Sudiro, M.Si. | Sekretariat Jenderal |
| **Admin Unit** | `PUPR-ADM-BM` | `pupr123` | Ir. Hendra Gunawan, S.T., M.T. | Ditjen Bina Marga |
| **PIC / Staf** | `PUPR-PIC-BM` | `pupr123` | Rian Kurniawan, S.T. | Ditjen Bina Marga |
| **Admin Unit** | `PUPR-ADM-SDA` | `pupr123` | Dewi Lestari, S.T. | Ditjen Sumber Daya Air |
| **PIC / Staf** | `PUPR-PIC-SDA` | `pupr123` | Fajar Nugroho, S.T. | Ditjen Sumber Daya Air |

---

## 📂 Struktur Berkas

```text
e:/Program/
├── index.html     # Halaman portal resmi PUPR (Login, Registrasi, Dashboard Berbasis Peran & Modal)
├── style.css      # Desain CSS formal standar PUPR (Navy #0F294A, Kuning #FABE2C, & badge peran)
├── app.js         # Logika RBAC (Super Admin, Admin Unit, PIC), LocalStorage, dan proteksi otorisasi
└── README.md      # Panduan dokumentasi proyek Tahap 2
```

---

## 💻 Cara Mengakses Aplikasi

Aplikasi berjalan di server lokal:
👉 **[http://localhost:3000](http://localhost:3000)**

Atau buka langsung file `e:\Program\index.html` menggunakan peramban Anda.
