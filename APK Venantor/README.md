# Venantor Barber Shop — Android Admin APK

Aplikasi Android Native (**Kotlin + Jetpack Compose + Material 3**) untuk sistem manajemen **Barber Shop** (Dashboard Admin / Owner) dengan integrasi **Supabase REST API**.

## Fitur Utama
1. **Dashboard Operasional**:
   - Ringkasan total pendapatan (transaksi selesai), jumlah antrean menunggu, pelanggan yang sedang dicukur, dan jumlah kapster aktif.
   - Daftar antrean aktif dengan tombol aksi cepat (`Mulai`, `Selesai`, `Batal`).
2. **Manajemen Booking & Antrean**:
   - Filter status (`Semua`, `Menunggu`, `Sedang Dicukur`, `Selesai`, `Dibatalkan`).
   - Tambah booking / pelanggan walk-in dengan pilihan kapster & layanan.
3. **Manajemen Kapster (Barber)**:
   - Daftar kapster, rating, keahlian, toggle status aktif/libur, tambah & hapus kapster.
4. **Manajemen Layanan & Harga**:
   - Daftar layanan potong rambut & grooming, harga (Rupiah), durasi, tambah & hapus layanan.

> **Mode Demo Lokal:** Jika `SUPABASE_URL` dan `SUPABASE_ANON_KEY` belum diisi, aplikasi otomatis berjalan menggunakan data demo lokal sehingga UI langsung bisa dicoba.

---

## Cara Setup Supabase
1. Buat project baru di [Supabase](https://supabase.com).
2. Buka **SQL Editor** di dashboard Supabase, lalu jalankan isi file `supabase/schema.sql`.
3. Buka **Project Settings -> API**, salin **Project URL** dan **anon public key**.
4. Buka file `app/build.gradle.kts`, lalu ganti bagian berikut:
   ```kotlin
   buildConfigField("String", "SUPABASE_URL", "\"https://PROJECT_ID_KAMU.supabase.co\"")
   buildConfigField("String", "SUPABASE_ANON_KEY", "\"ANON_KEY_KAMU\"")
   ```

---

## Cara Build menjadi File `.apk`
Karena di environment saat ini belum terpasang Android Studio / JDK / Android SDK:
1. Install **Android Studio** (sudah termasuk JDK & Android SDK).
2. Buka folder `e:\APK Venantor` di Android Studio (`Open` -> pilih folder ini).
3. Tunggu proses **Gradle Sync** selesai.
4. Klik menu **Build -> Build Bundle(s) / APK(s) -> Build APK(s)**.
5. File `.apk` akan dihasilkan di:
   `app/build/outputs/apk/debug/app-debug.apk`

