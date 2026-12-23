-- ===================================================================
-- SKEMA BASIS DATA RESMI: PORTAL KEMENTERIAN PEKERJAAN UMUM (PU)
-- PELAYANAN INFORMASI CIMANCIS (PIC) & MANAJEMEN SURAT / LAPORAN
-- DBMS: MySQL / MariaDB (Siap Import Langsung di phpMyAdmin / XAMPP / Laragon)
-- Database Name: db_portal_pu
-- ===================================================================

SET NAMES utf8mb4;
SET FOREIGN_KEY_CHECKS = 0;

CREATE DATABASE IF NOT EXISTS `db_portal_pu`
  DEFAULT CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;
USE `db_portal_pu`;

-- --------------------------------------------------------
-- 1. Tabel Pegawai & Pengguna Sistem (Super Admin, Bidang, Sakres)
-- --------------------------------------------------------
DROP TABLE IF EXISTS `users`;
CREATE TABLE `users` (
  `id` VARCHAR(50) NOT NULL COMMENT 'ID User / NIP Pegawai',
  `nama` VARCHAR(150) NOT NULL COMMENT 'Nama Lengkap Beserta Gelar',
  `pw` VARCHAR(255) NOT NULL COMMENT 'Kata Sandi Akun',
  `unit` VARCHAR(100) NOT NULL COMMENT 'Unit Kerja / Ditjen PU',
  `role` ENUM('Super Admin', 'Bidang', 'Sakres') NOT NULL DEFAULT 'Bidang',
  `photo` LONGTEXT NULL COMMENT 'Foto Profil (Base64 / Path URL)',
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

INSERT INTO `users` (`id`, `nama`, `pw`, `unit`, `role`, `created_at`) VALUES
('admin123', 'Drs. Bambang Sudiro, M.Si.', 'admin123', 'Sekretariat Jenderal', 'Super Admin', '2026-10-01 08:00:00'),
('PU-SUP01', 'Drs. Bambang Sudiro, M.Si. (Alternatif)', 'admin123', 'Sekretariat Jenderal', 'Super Admin', '2026-10-01 08:00:00'),
('PU-SAKRES01', 'Hj. Ratna Sari, S.Kom., M.M.', 'admin123', 'Sekretariat / Sakres', 'Sakres', '2026-10-05 08:30:00'),
('PU-BDG-BM', 'Ir. Hendra Gunawan, S.T., M.T.', 'admin123', 'Ditjen Bina Marga', 'Bidang', '2026-10-15 08:30:00'),
('PU-BDG-SDA', 'Dewi Lestari, S.T.', 'admin123', 'Ditjen Sumber Daya Air', 'Bidang', '2026-10-18 09:15:00'),
('PU-BDG-CK', 'Agus Setiawan, S.E., M.T.', 'admin123', 'Ditjen Cipta Karya', 'Bidang', '2026-10-22 13:45:00'),
('PU-BDG-PR', 'Budi Santoso, S.T.', 'admin123', 'Ditjen Perumahan', 'Bidang', '2026-10-25 10:20:00');

-- --------------------------------------------------------
-- 2. Tabel Laporan Masuk Tamu (PIC) & Aspirasi Publik
-- --------------------------------------------------------
DROP TABLE IF EXISTS `reports`;
CREATE TABLE `reports` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `ticket` VARCHAR(50) NOT NULL UNIQUE COMMENT 'Nomor Registrasi / Tiket PU',
  `date` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT 'Tanggal Masuk Kedinasan',
  `reporter_name` VARCHAR(150) NOT NULL COMMENT 'Nama Pelapor / Tamu',
  `contact` VARCHAR(50) NOT NULL COMMENT 'Nomor WhatsApp / HP',
  `gender` VARCHAR(20) NOT NULL DEFAULT 'Laki-Laki',
  `email` VARCHAR(100) NULL,
  `origin_agency` VARCHAR(150) NULL COMMENT 'Asal Instansi Tamu',
  `applicant_category` VARCHAR(100) NOT NULL COMMENT 'Kategori Pemohon',
  `service_type` VARCHAR(120) NOT NULL COMMENT 'Jenis Layanan PU',
  `target_unit` VARCHAR(100) NOT NULL DEFAULT 'Belum Didisposisi' COMMENT 'Disposisi Bidang / Unit PU',
  `subject` VARCHAR(255) NOT NULL COMMENT 'Perihal Laporan',
  `location` VARCHAR(255) NULL DEFAULT '-' COMMENT 'Lokasi Kejadian / Obyek Infrastruktur',
  `description` TEXT NOT NULL COMMENT 'Rincian / Uraian Lengkap',
  `survey_consent` TINYINT(1) NOT NULL DEFAULT 1 COMMENT 'Persetujuan Survei Kepuasan',
  `has_official_letter` TINYINT(1) NOT NULL DEFAULT 0 COMMENT '1=Ada Berkas Surat, 0=Laporan Langsung',

  -- Data Spesifik Berkas Surat Masuk Tamu
  `letter_tgl_diterima` VARCHAR(50) NULL,
  `letter_tgl_surat` DATE NULL,
  `letter_no_surat` VARCHAR(100) NULL,
  `letter_pengirim` VARCHAR(150) NULL,
  `letter_perihal` VARCHAR(255) NULL,
  `letter_masuk_via` VARCHAR(50) NULL DEFAULT 'Online' COMMENT 'Metode Pengiriman: Online / Offline',
  `letter_kontak` VARCHAR(100) NULL,
  `letter_file_name` VARCHAR(255) NULL,
  `letter_file_attachment` LONGTEXT NULL COMMENT 'File Berkas Digital Base64 / File Path',

  -- Deadline Otomatis Sesuai SOP Layanan (1 / 3 / 5 / 7 Hari)
  `deadline` DATETIME NULL COMMENT 'Target Batas Waktu Penyelesaian (SLA)',
  `deadline_notes` VARCHAR(255) NULL COMMENT 'Catatan / Keterangan SLA Deadline',

  -- Status Persetujuan & Disposisi
  `status` ENUM('Menunggu Verifikasi Dinas', 'Sedang Ditindaklanjuti', 'Selesai Ditangani') NOT NULL DEFAULT 'Menunggu Verifikasi Dinas',

  -- Data Surat Balasan Resmi dari Sakres
  `reply_letter_no` VARCHAR(100) NULL,
  `reply_official_name` VARCHAR(150) NULL,
  `reply_official_role` VARCHAR(100) NULL,
  `reply_date` DATETIME NULL,
  `reply_subject` VARCHAR(255) NULL,
  `reply_content` TEXT NULL,
  `reply_method` VARCHAR(20) NULL COMMENT 'ketik / upload',
  `reply_file_attachment` LONGTEXT NULL,
  `reply_file_name` VARCHAR(255) NULL,
  `reply_barcode_url` TEXT NULL,

  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX `idx_ticket` (`ticket`),
  INDEX `idx_status` (`status`),
  INDEX `idx_target_unit` (`target_unit`),
  INDEX `idx_deadline` (`deadline`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- --------------------------------------------------------
-- 3. Tabel Buku Agenda Surat Masuk & Surat Keluar (Realtime)
-- --------------------------------------------------------
DROP TABLE IF EXISTS `agenda_surat`;
CREATE TABLE `agenda_surat` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `kode_agenda` VARCHAR(30) NOT NULL UNIQUE COMMENT 'Kode Unik Agenda (misal AGD-101)',
  `tipe` ENUM('Masuk', 'Keluar') NOT NULL DEFAULT 'Masuk' COMMENT 'Jenis Surat: Masuk / Keluar',
  `no_surat` VARCHAR(120) NOT NULL COMMENT 'Nomor Surat Resmi',
  `tanggal` DATE NOT NULL COMMENT 'Tanggal Surat',
  `asal_tujuan` VARCHAR(150) NOT NULL COMMENT 'Asal Pengirim / Tujuan Surat',
  `perihal` VARCHAR(255) NOT NULL COMMENT 'Perihal Surat',
  `ceklis` TINYINT(1) NOT NULL DEFAULT 0 COMMENT '1=Sudah Ceklis ACC, 0=Pending',
  `bulan` VARCHAR(20) NOT NULL COMMENT 'Nama Bulan (Januari - Desember)',
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX `idx_tipe` (`tipe`),
  INDEX `idx_bulan` (`bulan`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

INSERT INTO `agenda_surat` (`kode_agenda`, `tipe`, `no_surat`, `tanggal`, `asal_tujuan`, `perihal`, `ceklis`, `bulan`) VALUES
('AGD-101', 'Masuk', '005/PU-BM/I/2026', '2026-01-15', 'Dinas Bina Marga Prov', 'Koordinasi Penanganan Jalan Nasional', 1, 'Januari'),
('AGD-102', 'Keluar', '800/PU-SKR/II/2026', '2026-02-10', 'Bupati Cirebon', 'Penyampaian Hasil Rekomtek Sungai', 1, 'Februari'),
('AGD-103', 'Masuk', '120/PT-MTR/XI/2026', '2026-11-05', 'PT. Mitra Sentosa Beton', 'Permohonan Rekomtek Sempadan Irigasi', 1, 'November'),
('AGD-104', 'Masuk', '450/DESA-KUTO/XI/2026', '2026-11-11', 'Kepala Desa Sukamaju', 'Normalisasi Tanggul Kali Cisanggarung', 0, 'November');

-- --------------------------------------------------------
-- 4. Tabel Rekapitulasi Bulanan Buku Agenda Surat (2026)
-- --------------------------------------------------------
DROP TABLE IF EXISTS `agenda_rekap_bulanan`;
CREATE TABLE `agenda_rekap_bulanan` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `tahun` YEAR NOT NULL DEFAULT 2026,
  `bulan_ke` TINYINT NOT NULL COMMENT 'Urutan Bulan 1-12',
  `bulan` VARCHAR(20) NOT NULL,
  `jumlah_ceklis` INT NOT NULL DEFAULT 0,
  `jumlah_surat` INT NOT NULL DEFAULT 0,
  UNIQUE KEY `uniq_tahun_bulan` (`tahun`, `bulan_ke`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

INSERT INTO `agenda_rekap_bulanan` (`tahun`, `bulan_ke`, `bulan`, `jumlah_ceklis`, `jumlah_surat`) VALUES
(2026, 1, 'Januari', 100, 146),
(2026, 2, 'Februari', 62, 171),
(2026, 3, 'Maret', 32, 87),
(2026, 4, 'April', 80, 197),
(2026, 5, 'Mei', 32, 112),
(2026, 6, 'Juni', 63, 141),
(2026, 7, 'Juli', 45, 151),
(2026, 8, 'Agustus', 40, 138),
(2026, 9, 'September', 47, 170),
(2026, 10, 'Oktober', 68, 194),
(2026, 11, 'November', 11, 81),
(2026, 12, 'Desember', 0, 0);

-- --------------------------------------------------------
-- 5. Tabel Log Audit Aktivitas Kedinasan
-- --------------------------------------------------------
DROP TABLE IF EXISTS `audit_logs`;
CREATE TABLE `audit_logs` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `time` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `actor_id` VARCHAR(50) NOT NULL,
  `actor_name` VARCHAR(150) NOT NULL,
  `role` VARCHAR(50) NOT NULL,
  `action` VARCHAR(100) NOT NULL,
  `details` TEXT NOT NULL,
  `unit` VARCHAR(100) NOT NULL,
  `status` VARCHAR(50) NOT NULL DEFAULT 'Sukses'
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- --------------------------------------------------------
-- 6. Tabel Permohonan Reset Kata Sandi
-- --------------------------------------------------------
DROP TABLE IF EXISTS `reset_requests`;
CREATE TABLE `reset_requests` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `user_id` VARCHAR(50) NOT NULL,
  `nama` VARCHAR(150) NOT NULL,
  `unit` VARCHAR(100) NOT NULL,
  `alasan` TEXT NOT NULL,
  `kontak` VARCHAR(100) NOT NULL,
  `time` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `status` ENUM('Menunggu Konfirmasi', 'Selesai Direset') NOT NULL DEFAULT 'Menunggu Konfirmasi'
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

SET FOREIGN_KEY_CHECKS = 1;
