/**
 * Sistem Informasi Manajemen Identitas & Pengguna
 * PU (Pekerjaan Umum) (PU)
 * Tahap 2: Manajemen Peran (Super Admin, Admin Unit, PIC)
 */

// Tingkatan 3 Peran Resmi Admin & Pengguna PU:
// 1. Super Admin (Wewenang Penuh, Kelola Pegawai, Disposisi Surat Laporan, Hapus Log)
// 2. Bidang (Ditjen / Unit Kerja Teknis yang Dituju, Menerima Disposisi & Memproses Laporan)
// 3. Sakres (Sekretariat / Petugas Khusus yang Menerbitkan Surat Balasan Resmi + Barcode PDF)
const ROLES = {
  SUPER_ADMIN: 'Super Admin',
  BIDANG: 'Bidang',
  SAKRES: 'Sakres'
};

// Fungsi Sanitasi String (mencegah XSS dan error runtime undefined)
function escapeHtml(str) {
  if (str === null || str === undefined) return '';
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}

// Fungsi Format Nomor HP ke Format Internasional WhatsApp (08xxx -> 628xxx)
function cleanPhoneForWa(phone) {
  if (!phone) return '';
  let clean = String(phone).replace(/[^0-9]/g, '');
  if (clean.startsWith('0')) {
    clean = '62' + clean.slice(1);
  } else if (!clean.startsWith('62')) {
    clean = '62' + clean;
  }
  return clean;
}

// Hitung waktu sisa dan format countdown realtime untuk deadline
function calculateDeadlineCountdown(deadlineStr) {
  if (!deadlineStr) return null;
  const targetTime = new Date(deadlineStr).getTime();
  if (isNaN(targetTime)) return null;

  const now = new Date().getTime();
  const diff = targetTime - now;

  if (diff <= 0) {
    const expiredMinutes = Math.abs(Math.floor(diff / 60000));
    const expiredHours = Math.floor(expiredMinutes / 60);
    const expiredDays = Math.floor(expiredHours / 24);

    let text = '';
    if (expiredDays > 0) {
      text = `Terlambat ${expiredDays} hari ${expiredHours % 24} jam`;
    } else if (expiredHours > 0) {
      text = `Terlambat ${expiredHours} jam`;
    } else {
      text = `Terlambat ${expiredMinutes} menit`;
    }
    return { isExpired: true, text, diff };
  }

  const seconds = Math.floor((diff / 1000) % 60);
  const minutes = Math.floor((diff / 60000) % 60);
  const hours = Math.floor((diff / 3600000) % 24);
  const days = Math.floor(diff / (1000 * 60 * 60 * 24));

  let text = '';
  if (days > 0) {
    text = `Sisa ${days}h ${hours}j ${minutes}m`;
  } else if (hours > 0) {
    text = `Sisa ${hours}j ${minutes}m ${seconds}s`;
  } else {
    text = `Sisa ${minutes}m ${seconds}s`;
  }

  return { isExpired: false, text, diff, days, hours, minutes, seconds };
}

// Format tanggal lengkap dengan nama hari untuk tampilan kedinasan
function formatTanggalLengkap(dateStr) {
  if (!dateStr) return '-';
  try {
    const d = new Date(dateStr.replace(' ', 'T'));
    if (isNaN(d.getTime())) return dateStr;
    const hari = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'][d.getDay()];
    const bulan = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'][d.getMonth()];
    const pad = (n) => String(n).padStart(2, '0');
    return `${hari}, ${d.getDate()} ${bulan} ${d.getFullYear()} • ${pad(d.getHours())}:${pad(d.getMinutes())} WIB`;
  } catch (e) {
    return dateStr;
  }
}

// Helper hitung default durasi deadline berdasarkan jenis layanan
function getDefaultSlaDaysByService(serviceType = '') {
  const s = String(serviceType || '').toLowerCase();
  if (s.includes('data dan informasi') || s.includes('informasi')) return 7;
  if (s.includes('pengaduan')) return 3;
  if (s.includes('aset bmn') || s.includes('bmn')) return 5;
  if (s.includes('normalisasi') || s.includes('alat berat')) return 7;
  if (s.includes('umum dan lainnya') || s.includes('umum')) return 1;
  return 3; // default
}

// Render Badge Status Deadline di Tabel Admin
function renderDeadlineBadge(report) {
  const isSelesai = report.status === 'Selesai Ditangani' || (report.replyLetter && report.replyLetter.date);
  if (isSelesai) {
    return `<div style="font-size:0.68rem; color:#059669; font-weight:700; margin-top:2px;">✓ Selesai Tuntas</div>`;
  }

  // Jika deadline belum diset di objek laporan lama, hitung berdasarkan SOP jenis layanan spesifik
  let targetDeadline = report.deadline;
  if (!targetDeadline) {
    let baseTime = new Date();
    if (report.date) {
      const parsedDate = new Date(report.date.replace(' ', 'T'));
      if (!isNaN(parsedDate.getTime())) {
        baseTime = parsedDate;
      }
    }
    const days = getDefaultSlaDaysByService(report.serviceType);
    const d = new Date(baseTime);
    d.setDate(d.getDate() + days);
    d.setHours(16, 0, 0, 0);
    const pad = (n) => String(n).padStart(2, '0');
    targetDeadline = `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
  }

  const countdown = calculateDeadlineCountdown(targetDeadline);
  if (!countdown) return '';

  const cleanDeadlineDisplay = targetDeadline.replace('T', ' ');

  if (countdown.isExpired) {
    return `
      <div style="margin-top:4px; background:#FEF2F2; border:1px solid #F87171; color:#DC2626; padding:3px 6px; border-radius:4px; font-size:0.7rem; font-weight:800; display:inline-flex; align-items:center; gap:3px;" title="Batas waktu: ${cleanDeadlineDisplay}">
        <span>🚨</span> <span>${countdown.text}</span>
      </div>
    `;
  }

  const isWarning = countdown.diff < 24 * 3600 * 1000; // kurang dari 24 jam
  const bg = isWarning ? '#FFFBEB' : '#EFF6FF';
  const border = isWarning ? '#FBBF24' : '#93C5FD';
  const textColor = isWarning ? '#B45309' : '#1D4ED8';

  return `
    <div style="margin-top:4px; background:${bg}; border:1px solid ${border}; color:${textColor}; padding:3px 6px; border-radius:4px; font-size:0.7rem; font-weight:700; display:inline-flex; align-items:center; gap:3px;" title="Target: ${cleanDeadlineDisplay}">
      <span>⏳</span> <span>${countdown.text}</span>
    </div>
  `;
}

// Format Tanggal & Waktu Kedinasan Resmi (Format Lokal Indonesia YYYY-MM-DD HH:mm:ss atau HH:mm)
function formatCurrentDateTime(includeSeconds = false) {
  const d = new Date();
  const pad = (n) => String(n).padStart(2, '0');
  const datePart = `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  const timePart = `${pad(d.getHours())}:${pad(d.getMinutes())}${includeSeconds ? `:${pad(d.getSeconds())}` : ''}`;
  return `${datePart} ${timePart}`;
}

// Normalisasi struktur data objek laporan agar seragam
function normalizeReport(r) {
  if (!r || typeof r !== 'object') return null;
  const unit = r.targetUnit || r.unit || 'Belum Didisposisi';
  return {
    ticket: r.ticket || 'PU-PUB-' + Math.floor(1000 + Math.random() * 9000),
    noUrut: r.noUrut || null,
    date: r.date || formatCurrentDateTime(false),
    reporterName: r.reporterName || r.nama || r.name || 'Pemohon Tanpa Nama',
    contact: r.contact || r.phone || r.telepon || '-',
    gender: r.gender || r.jenisKelamin || 'Laki-laki',
    email: r.email || '-',
    originAgency: r.originAgency || r.instansi || '-',
    applicantCategory: r.applicantCategory || r.kategori || 'Masyarakat / Tamu Pemohon',
    serviceType: r.serviceType || r.jenisLayanan || 'Layanan Pengaduan & Tamu',
    targetUnit: unit,
    unit: unit,
    subject: r.subject || r.perihal || '-',
    location: r.location || r.lokasi || '-',
    description: r.description || r.deskripsi || r.uraian || '-',
    surveyConsent: typeof r.surveyConsent === 'boolean' ? r.surveyConsent : true,
    status: r.status || 'Menunggu Verifikasi Dinas',
    // Batas Waktu / Deadline Penanganan Laporan
    deadline: r.deadline || null,
    deadlineNotes: r.deadlineNotes || '',
    // Data Surat Masuk & Surat Balasan Resmi dari Sakres
    hasOfficialLetter: Boolean(r.hasOfficialLetter),
    letterData: r.letterData || null,
    replyLetter: r.replyLetter || null
    // Contoh struktur replyLetter:
    // {
    //   letterNo: '800/PU-SRT/2026',
    //   date: '2026-11-03 11:30',
    //   officialName: 'Hj. Ratna Sari, S.Kom., M.M.',
    //   officialRole: 'Sekretariat / Petugas Sakres PU',
    //   subject: 'Tindak Lanjut Laporan No. PU-LAP-1234',
    //   content: 'Dengan hormat, sehubungan dengan laporan kerusakan infrastruktur yang Saudara ajukan...',
    //   pdfUrl: 'data:... / blob:...',
    //   barcodeUrl: 'https://api.qrserver.com/v1/create-qr-code/?size=180x180&data=...'
    // }
  };
}

// Daftar 5 Bidang Disposisi Resmi (BBWS / Lingkungan PU)
const DAFTAR_UNIT_PU = [
  'Bagian TU',
  'Bidang OP',
  'Bidang KPI',
  'Bidang PJSA',
  'Bidang PJPA'
];

// Data Awal Pegawai PU (3 Peran: Super Admin, Bidang, Sakres)
const SEED_PEGAWAI_V2 = [
  {
    id: 'admin123',
    nama: 'Drs. Bambang Sudiro, M.Si.',
    pw: 'admin123',
    unit: 'Sekretariat Jenderal',
    role: ROLES.SUPER_ADMIN,
    createdAt: '2026-10-01 08:00'
  },
  {
    id: 'PU-SUP01',
    nama: 'Drs. Bambang Sudiro, M.Si. (Alternatif)',
    pw: 'admin123',
    unit: 'Sekretariat Jenderal',
    role: ROLES.SUPER_ADMIN,
    createdAt: '2026-10-01 08:00'
  },
  {
    id: 'PU-SAKRES01',
    nama: 'Hj. Ratna Sari, S.Kom., M.M.',
    pw: 'admin123',
    unit: 'Sekretariat / Sakres',
    role: ROLES.SAKRES,
    createdAt: '2026-10-05 08:30'
  },
  {
    id: 'PU-BDG-BM',
    nama: 'Ir. Hendra Gunawan, S.T., M.T.',
    pw: 'admin123',
    unit: 'Ditjen Bina Marga',
    role: ROLES.BIDANG,
    createdAt: '2026-10-15 08:30'
  },
  {
    id: 'PU-BDG-SDA',
    nama: 'Dewi Lestari, S.T.',
    pw: 'admin123',
    unit: 'Ditjen Sumber Daya Air',
    role: ROLES.BIDANG,
    createdAt: '2026-10-18 09:15'
  },
  {
    id: 'PU-BDG-CK',
    nama: 'Agus Setiawan, S.E., M.T.',
    pw: 'admin123',
    unit: 'Ditjen Cipta Karya',
    role: ROLES.BIDANG,
    createdAt: '2026-10-22 13:45'
  },
  {
    id: 'PU-BDG-PR',
    nama: 'Budi Santoso, S.T.',
    pw: 'admin123',
    unit: 'Ditjen Perumahan',
    role: ROLES.BIDANG,
    createdAt: '2026-10-25 10:20'
  }
];

// Data Awal Log Aktivitas Kedinasan (Audit Trail)
const SEED_AUDIT_LOGS = [
  {
    id: 'LOG-001',
    time: '2026-11-02 08:30:15',
    actorId: 'PU-SUP01',
    actorName: 'Drs. Bambang Sudiro, M.Si.',
    role: 'Super Admin',
    action: 'Autentikasi Masuk',
    details: 'Berhasil login ke portal pusat PU Pekerjaan Umum',
    unit: 'Sekretariat Jenderal',
    status: 'Sukses'
  },
  {
    id: 'LOG-002',
    time: '2026-11-02 08:45:22',
    actorId: 'PU-ADM-BM',
    actorName: 'Ir. Hendra Gunawan',
    role: 'Admin Unit',
    action: 'Verifikasi Pegawai',
    details: 'Memeriksa berkas penugasan staf PIC Ditjen Bina Marga',
    unit: 'Ditjen Bina Marga',
    status: 'Sukses'
  },
  {
    id: 'LOG-003',
    time: '2026-11-02 09:12:00',
    actorId: 'PU-ADM-SDA',
    actorName: 'Dewi Lestari, S.T.',
    role: 'Admin Unit',
    action: 'Pembaruan Data',
    details: 'Memperbarui data akun PIC Ditjen Sumber Daya Air',
    unit: 'Ditjen Sumber Daya Air',
    status: 'Sukses'
  },
  {
    id: 'LOG-004',
    time: '2026-11-02 09:50:41',
    actorId: 'PU-SUP01',
    actorName: 'Drs. Bambang Sudiro, M.Si.',
    role: 'Super Admin',
    action: 'Sinkronisasi Sistem',
    details: 'Pemeriksaan integritas basis data 11 Unit Organisasi PU',
    unit: 'Sekretariat Jenderal',
    status: 'Sukses'
  }
];

// Endpoint Database Firebase Realtime PU
const FIREBASE_DB_URL = 'https://pu-portal-default-rtdb.firebaseio.com';

// Sinkronisasi Laporan Otomatis ke Cloud Firebase
async function syncReportToCloud(report) {
  if (!report || !report.ticket) return;
  try {
    const cleanKey = report.ticket.replace(/[.#$[\]]/g, '_');
    await fetch(`${FIREBASE_DB_URL}/reports/${cleanKey}.json`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(report)
    });
  } catch (err) {
    console.warn('Gagal sync ke cloud:', err);
  }
}

// Tarik Data Realtime dari Cloud Firebase
async function fetchCloudReports() {
  try {
    const res = await fetch(`${FIREBASE_DB_URL}/reports.json`);
    if (!res.ok) return null;
    const data = await res.json();
    if (!data) return [];
    return Object.values(data).map(normalizeReport).filter(Boolean);
  } catch (err) {
    return null;
  }
}

// Inisialisasi Listener Realtime dari Cloud Firebase
function initCloudRealtimeListener() {
  // Polling periodik ringan setiap 3 detik untuk sinkronisasi realtime cross-device
  setInterval(async () => {
    const cloudReports = await fetchCloudReports();
    if (cloudReports && Array.isArray(cloudReports)) {
      const local = Storage.getPublicReports();
      // Bandingkan apakah ada data baru atau status yang berubah
      if (JSON.stringify(cloudReports) !== JSON.stringify(local)) {
        localStorage.setItem('pu_public_reports', JSON.stringify(cloudReports));
        if (typeof renderInboxPublicPage === 'function') renderInboxPublicPage();
        if (typeof updateInboxBadge === 'function') updateInboxBadge();
        if (typeof renderNotifList === 'function') renderNotifList();
        if (typeof renderPublicReportsTable === 'function') renderPublicReportsTable();
      }
    }
  }, 3000);
}

// Jalankan listener cloud saat file dimuat
if (typeof window !== 'undefined') {
  initCloudRealtimeListener();
}

// Penyimpanan Lokal (LocalStorage) dengan Auto-Migration
const Storage = {
  getUsers() {
    const data = localStorage.getItem('pu_users_v2');
    if (!data) {
      localStorage.setItem('pu_users_v2', JSON.stringify(SEED_PEGAWAI_V2));
      return SEED_PEGAWAI_V2;
    }
    try {
      let users = JSON.parse(data);
      if (!Array.isArray(users) || users.length === 0) {
        localStorage.setItem('pu_users_v2', JSON.stringify(SEED_PEGAWAI_V2));
        return SEED_PEGAWAI_V2;
      }
      // Pastikan ada akun admin123 dan seluruh password disinkronkan ke admin123
      let needsResave = false;
      const hasAdmin123 = users.some(u => u.id.toLowerCase() === 'admin123');
      if (!hasAdmin123) {
        users.unshift({
          id: 'admin123',
          nama: 'Drs. Bambang Sudiro, M.Si.',
          pw: 'admin123',
          unit: 'Sekretariat Jenderal',
          role: ROLES.SUPER_ADMIN,
          createdAt: '2026-10-01 08:00'
        });
        needsResave = true;
      }

      users = users.map((u) => {
        if (!u.role) {
          needsResave = true;
          if (u.id.includes('SUP') || u.id === 'admin123') u.role = ROLES.SUPER_ADMIN;
          else if (u.id.includes('ADM')) u.role = ROLES.ADMIN_UNIT;
          else u.role = ROLES.PIC;
        }
        if (u.id === 'admin123' || u.id === 'PU-SUP01' || u.pw === 'pu123' || u.pw === 'admin12') {
          u.pw = 'admin123';
          needsResave = true;
        }
        return u;
      });
      if (needsResave) {
        localStorage.setItem('pu_users_v2', JSON.stringify(users));
      }
      return users;
    } catch (e) {
      return SEED_PEGAWAI_V2;
    }
  },

  saveUsers(users) {
    localStorage.setItem('pu_users_v2', JSON.stringify(users));
  },

  getSession() {
    const session = localStorage.getItem('pu_session_v2');
    if (!session) return null;
    try {
      return JSON.parse(session);
    } catch (e) {
      return null;
    }
  },

  setSession(user) {
    localStorage.setItem('pu_session_v2', JSON.stringify(user));
  },

  clearSession() {
    localStorage.removeItem('pu_session_v2');
  },

  getAuditLogs() {
    const data = localStorage.getItem('pu_audit_logs');
    if (!data) {
      localStorage.setItem('pu_audit_logs', JSON.stringify(SEED_AUDIT_LOGS));
      return SEED_AUDIT_LOGS;
    }
    try {
      const logs = JSON.parse(data);
      return Array.isArray(logs) ? logs : SEED_AUDIT_LOGS;
    } catch (e) {
      return SEED_AUDIT_LOGS;
    }
  },

  addAuditLog(actorId, actorName, role, action, details, unit) {
    const logs = this.getAuditLogs();
    const now = new Date();
    const dateStr = now.getFullYear() + '-' +
      String(now.getMonth() + 1).padStart(2, '0') + '-' +
      String(now.getDate()).padStart(2, '0') + ' ' +
      String(now.getHours()).padStart(2, '0') + ':' +
      String(now.getMinutes()).padStart(2, '0') + ':' +
      String(now.getSeconds()).padStart(2, '0');

    const newLog = {
      id: 'LOG-' + Date.now().toString().slice(-5),
      time: dateStr,
      actorId: actorId || '-',
      actorName: actorName || 'Sistem',
      role: role || '-',
      action: action,
      details: details,
      unit: unit || '-',
      status: 'Sukses'
    };
    logs.unshift(newLog);
    if (logs.length > 100) logs.length = 100;
    localStorage.setItem('pu_audit_logs', JSON.stringify(logs));
  },

  clearAuditLogs() {
    localStorage.setItem('pu_audit_logs', JSON.stringify([]));
  },

  getPublicReports() {
    const buildNovSeed = () => {
      if (typeof SEED_AGENDA_SURAT_2026 === 'undefined' || !Array.isArray(SEED_AGENDA_SURAT_2026)) return [];
      const mapDisposisiToUnit = (disp) => {
        const d = (disp || '').toLowerCase();
        if (d.includes('op')) return 'Bidang OP';
        if (d.includes('kpi')) return 'Bidang KPI';
        if (d.includes('pjsa')) return 'Bidang PJSA';
        if (d.includes('pjpa')) return 'Bidang PJPA';
        if (d.includes('tu') || d.includes('bmn')) return 'Bagian TU';
        return 'Belum Didisposisi';
      };
      const mapServiceType = (perihal) => {
        const p = (perihal || '').toLowerCase();
        if (p.includes('normalisasi') || p.includes('tanggul') || p.includes('pompa') || p.includes('pintu air') || p.includes('alat berat')) {
          return 'Layanan Normalisasi & Alat Berat';
        }
        if (p.includes('data') || p.includes('peta') || p.includes('informasi')) {
          return 'Permohonan Data & Informasi';
        }
        if (p.includes('pengaduan') || p.includes('laporan')) {
          return 'Layanan Pengaduan Masyarakat';
        }
        if (p.includes('tanah') || p.includes('lahan') || p.includes('bmn')) {
          return 'Layanan Aset BMN';
        }
        return 'Permohonan Layanan Umum';
      };

      return SEED_AGENDA_SURAT_2026
        .filter((item) => item.bulan === 'November' || (item.tanggal && item.tanggal.startsWith('2026-11')))
        .map((item) => normalizeReport({
          ticket: `PU-${item.noUrut}`,
          date: `${item.tanggal || '2026-11-02'} 08:00`,
          reporterName: item.asalTujuan || 'Pemohon',
          contact: item.kontak || (item.masukVia ? `Via ${item.masukVia}` : '-'),
          email: (item.kontak && item.kontak.includes('@')) ? item.kontak : '-',
          originAgency: item.asalTujuan || '-',
          applicantCategory: `Surat Masuk (${(item.masukVia || 'Resmi').toUpperCase()})`,
          serviceType: mapServiceType(item.perihal),
          targetUnit: mapDisposisiToUnit(item.disposisi),
          subject: item.perihal || '-',
          location: item.tanggalSurat || '-',
          description: `No. Surat: ${item.noSurat}${item.disposisi ? ' | Disposisi: ' + item.disposisi : ''}${item.tindakLanjut ? ' | Tindak Lanjut: ' + item.tindakLanjut : ''}`,
          status: item.ceklis ? 'Selesai Ditangani' : (item.tindakLanjut ? 'Sedang Diproses' : 'Menunggu Verifikasi Dinas')
        }))
        .filter(Boolean);
    };

    const data = localStorage.getItem('pu_public_reports');
    if (!data || data === '[]') {
      const novReports = buildNovSeed();
      localStorage.setItem('pu_public_reports', JSON.stringify(novReports));
      return novReports;
    }
    try {
      const parsed = JSON.parse(data);
      if (!Array.isArray(parsed) || parsed.length === 0) {
        const novReports = buildNovSeed();
        localStorage.setItem('pu_public_reports', JSON.stringify(novReports));
        return novReports;
      }
      return parsed.map(normalizeReport).filter(Boolean);
    } catch (e) {
      const novReports = buildNovSeed();
      localStorage.setItem('pu_public_reports', JSON.stringify(novReports));
      return novReports;
    }
  },

  addPublicReport(report) {
    const validReport = normalizeReport(report);
    if (!validReport) return null;
    if (!validReport.noUrut) {
      validReport.noUrut = this.getNextAgendaUrut();
    }
    if (!validReport.ticket || /^PU-(PUB|LAP)-\d+$/.test(validReport.ticket)) {
      validReport.ticket = `PU-${validReport.noUrut}`;
    }
    const list = this.getPublicReports();
    list.unshift(validReport);
    localStorage.setItem('pu_public_reports', JSON.stringify(list));

    // Sinkronkan juga ke Buku Agenda Surat Masuk agar nomor urut berlanjut konsisten
    const agendaList = this.getAgendaSurat();
    const alreadyInAgenda = agendaList.some((a) => Number(a.noUrut) === Number(validReport.noUrut));
    if (!alreadyInAgenda) {
      const ld = validReport.letterData || {};
      const tglIso = (validReport.date || '').slice(0, 10) || new Date().toISOString().slice(0, 10);
      const dObj = new Date(tglIso);
      const bulanNama = (typeof NAMA_BULAN_AGENDA !== 'undefined' && NAMA_BULAN_AGENDA[dObj.getMonth()]) || 'Desember';
      agendaList.unshift({
        id: `AGD-${validReport.noUrut}`,
        noUrut: validReport.noUrut,
        tipe: 'Masuk',
        tanggal: tglIso,
        tanggalSurat: ld.tglSurat || tglIso,
        noSurat: ld.noSurat || validReport.ticket,
        asalTujuan: ld.pengirim || validReport.originAgency || validReport.reporterName,
        perihal: ld.perihal || validReport.subject,
        masukVia: ld.masukVia || validReport.applicantCategory || 'Portal Web',
        kontak: ld.kontak || validReport.contact || '-',
        durasiHari: '0',
        disposisi: validReport.targetUnit && validReport.targetUnit !== 'Belum Didisposisi' ? validReport.targetUnit : '',
        tindakLanjut: '',
        noSuratBalasan: '',
        tglSuratBalasan: '',
        linkSuratBalasan: '',
        ceklis: false,
        bulan: bulanNama
      });
      this.saveAgendaSurat(agendaList);
    }

    // Kirim langsung ke Cloud Firebase agar HP lain / Laptop Admin langsung menerima
    syncReportToCloud(validReport);
    return validReport;
  },

  getNextAgendaUrut() {
    const agendaList = this.getAgendaSurat();
    let maxUrut = 1616; // Nomor urut terakhir dari data rekap laporan (Oktober-November 2026)
    agendaList.forEach((item) => {
      const n = parseInt(item && item.noUrut, 10);
      if (!Number.isNaN(n) && n > maxUrut) maxUrut = n;
    });
    try {
      const rawReports = JSON.parse(localStorage.getItem('pu_public_reports') || '[]');
      if (Array.isArray(rawReports)) {
        rawReports.forEach((r) => {
          const nUrut = parseInt(r && r.noUrut, 10);
          if (!Number.isNaN(nUrut) && nUrut > maxUrut) maxUrut = nUrut;
          const m = String((r && r.ticket) || '').match(/^PU-(\d+)$/);
          if (m) {
            const n = parseInt(m[1], 10);
            if (!Number.isNaN(n) && n > maxUrut) maxUrut = n;
          }
        });
      }
    } catch (e) {}
    return maxUrut + 1;
  },

  getAgendaSurat() {
    const data = localStorage.getItem('pu_agenda_surat_2026');
    const getSeed = () => (typeof SEED_AGENDA_SURAT_2026 !== 'undefined' && Array.isArray(SEED_AGENDA_SURAT_2026))
      ? SEED_AGENDA_SURAT_2026
      : [];
    if (!data || data === '[]') {
      const seed = getSeed();
      localStorage.setItem('pu_agenda_surat_2026', JSON.stringify(seed));
      return seed;
    }
    try {
      const parsed = JSON.parse(data);
      if (!Array.isArray(parsed) || parsed.length === 0) {
        const seed = getSeed();
        localStorage.setItem('pu_agenda_surat_2026', JSON.stringify(seed));
        return seed;
      }
      return parsed;
    } catch (e) {
      return getSeed();
    }
  },

  saveAgendaSurat(list) {
    localStorage.setItem('pu_agenda_surat_2026', JSON.stringify(list));
  },

  getResetRequests() {
    const data = localStorage.getItem('pu_reset_requests');
    if (!data) return [];
    try {
      const parsed = JSON.parse(data);
      return Array.isArray(parsed) ? parsed : [];
    } catch (e) {
      return [];
    }
  },

  addResetRequest(req) {
    const list = this.getResetRequests();
    list.unshift(req);
    localStorage.setItem('pu_reset_requests', JSON.stringify(list));
  },

  saveResetRequests(list) {
    localStorage.setItem('pu_reset_requests', JSON.stringify(list));
  },

  resetAll() {
    localStorage.removeItem('pu_users_v2');
    localStorage.removeItem('pu_session_v2');
    localStorage.removeItem('pu_audit_logs');
    localStorage.removeItem('pu_public_reports');
    localStorage.setItem('pu_users_v2', JSON.stringify(SEED_PEGAWAI_V2));
    localStorage.setItem('pu_audit_logs', JSON.stringify(SEED_AUDIT_LOGS));
  }
};

// State Aplikasi
let currentUser = null;
let editingUserId = null;

// Elemen Antarmuka (DOM)
const elements = {
  // Tampilan Utama (Gerbang, Publik, Auth Pegawai, Dashboard)
  gatewaySection: document.getElementById('gatewaySection'),
  publicPortalSection: document.getElementById('publicPortalSection'),
  authSection: document.getElementById('authSection'),
  dashboardSection: document.getElementById('dashboardSection'),

  // Tombol Gerbang
  btnGatewayEmployee: document.getElementById('btnGatewayEmployee'),
  btnGatewayPublic: document.getElementById('btnGatewayPublic'),
  btnBackFromEmployee: document.getElementById('btnBackFromEmployee'),
  btnBackFromPublic: document.getElementById('btnBackFromPublic'),

  // Portal Publik
  publicReportForm: document.getElementById('publicReportForm'),
  publicReportTotalCount: document.getElementById('publicReportTotalCount'),
  publicReportTableBody: document.getElementById('publicReportTableBody'),
  tabPublicCreate: document.getElementById('tabPublicCreate'),
  tabPublicTrack: document.getElementById('tabPublicTrack'),
  tabPublicList: document.getElementById('tabPublicList'),
  publicCreateContent: document.getElementById('publicCreateContent'),
  publicTrackContent: document.getElementById('publicTrackContent'),
  publicListContent: document.getElementById('publicListContent'),
  btnTrackTicket: document.getElementById('btnTrackTicket'),
  trackTicketInput: document.getElementById('trackTicketInput'),
  trackResultArea: document.getElementById('trackResultArea'),

  // Kotak Masuk Permohonan Publik (Admin & Staf)
  menuCountInboxPublic: document.getElementById('menuCountInboxPublic'),
  inboxSearchInput: document.getElementById('inboxSearchInput'),
  inboxFilterStatus: document.getElementById('inboxFilterStatus'),
  inboxTableBody: document.getElementById('inboxTableBody'),
  checkAllInbox: document.getElementById('checkAllInbox'),
  btnBatchApproveInbox: document.getElementById('btnBatchApproveInbox'),
  btnExportInboxPublic: document.getElementById('btnExportInboxPublic'),

  // Tab Login / Registrasi / Barcode
  tabLogin: document.getElementById('tabLogin'),
  tabBarcode: document.getElementById('tabBarcode'),
  tabRegister: document.getElementById('tabRegister'),
  loginFormContainer: document.getElementById('loginFormContainer'),
  barcodeFormContainer: document.getElementById('barcodeFormContainer'),
  registerFormContainer: document.getElementById('registerFormContainer'),
  barcodeLoginForm: document.getElementById('barcodeLoginForm'),
  barcodeInput: document.getElementById('barcodeInput'),
  btnSimulateScan: document.getElementById('btnSimulateScan'),

  // Form
  loginForm: document.getElementById('loginForm'),
  registerForm: document.getElementById('registerForm'),
  modalUserForm: document.getElementById('modalUserForm'),

  // Header Bar
  navUserPanel: document.getElementById('navUserPanel'),
  navAvatar: document.getElementById('navAvatar'),
  navUserName: document.getElementById('navUserName'),
  navUserUnit: document.getElementById('navUserUnit'),
  navLogoutBtn: document.getElementById('navLogoutBtn'),

  // Dashboard
  heroAvatar: document.getElementById('heroAvatar'),
  heroUserName: document.getElementById('heroUserName'),
  heroUserId: document.getElementById('heroUserId'),
  heroUserUnit: document.getElementById('heroUserUnit'),
  heroUserRole: document.getElementById('heroUserRole'),
  roleInfoAlert: document.getElementById('roleInfoAlert'),
  roleInfoText: document.getElementById('roleInfoText'),
  roleInfoBadge: document.getElementById('roleInfoBadge'),
  btnLogout: document.getElementById('btnLogout'),
  btnOpenAddModal: document.getElementById('btnOpenAddModal'),

  // Statistik
  statTotalUsers: document.getElementById('statTotalUsers'),
  statLabelTotal: document.getElementById('statLabelTotal'),
  statTotalUnits: document.getElementById('statTotalUnits'),
  statLabelUnit: document.getElementById('statLabelUnit'),
  statActiveStatus: document.getElementById('statActiveStatus'),

  // Tabel & Filter
  usersTableBody: document.getElementById('usersTableBody'),
  searchInput: document.getElementById('searchInput'),
  filterUnit: document.getElementById('filterUnit'),

  // Modal Dialog
  userModal: document.getElementById('userModal'),
  modalTitle: document.getElementById('modalTitle'),
  modalCloseBtn: document.getElementById('modalCloseBtn'),
  modalCancelBtn: document.getElementById('modalCancelBtn'),
  modalRole: document.getElementById('modalRole'),
  modalUnit: document.getElementById('modalUnit'),

  // Toast & Login Inline Alert
  toastContainer: document.getElementById('toastContainer'),
  authMainTitle: document.getElementById('authMainTitle'),
  authMainSubtitle: document.getElementById('authMainSubtitle'),
  loginAlert: document.getElementById('loginAlert'),
  loginAlertTitle: document.getElementById('loginAlertTitle'),
  loginAlertMsg: document.getElementById('loginAlertMsg'),
  rememberMe: document.getElementById('rememberMe'),

  // Sidebar Navigator (Pojok Kiri Atas) & Halaman Modular
  btnToggleSidebar: document.getElementById('btnToggleSidebar'),
  dashboardSidebar: document.getElementById('dashboardSidebar'),
  sidebarAvatar: document.getElementById('sidebarAvatar'),
  sidebarUserName: document.getElementById('sidebarUserName'),
  sidebarUserRole: document.getElementById('sidebarUserRole'),
  sidebarLogoutBtn: document.getElementById('sidebarLogoutBtn'),
  menuCountUsers: document.getElementById('menuCountUsers'),
  rekapTableBody: document.getElementById('rekapTableBody'),
  unitsCardContainer: document.getElementById('unitsCardContainer'),
  cardProfileId: document.getElementById('cardProfileId'),
  cardProfileNama: document.getElementById('cardProfileNama'),
  cardProfileUnit: document.getElementById('cardProfileUnit'),
  cardProfileRole: document.getElementById('cardProfileRole'),
  profileForm: document.getElementById('profileForm'),
  profileNama: document.getElementById('profileNama'),
  profileNewPw: document.getElementById('profileNewPw'),

  // Bilah Atas (Top Bar Widgets, Notifikasi, Helpdesk)
  topbarCenterWidgets: document.getElementById('topbarCenterWidgets'),
  topbarClockText: document.getElementById('topbarClockText'),
  btnTopbarNotif: document.getElementById('btnTopbarNotif'),
  notifBadgeDot: document.getElementById('notifBadgeDot'),
  notifDropdown: document.getElementById('notifDropdown'),
  btnCloseNotif: document.getElementById('btnCloseNotif'),
  btnTopbarHelp: document.getElementById('btnTopbarHelp'),
  helpdeskModal: document.getElementById('helpdeskModal'),
  helpdeskCloseBtn: document.getElementById('helpdeskCloseBtn'),
  helpdeskOkBtn: document.getElementById('helpdeskOkBtn'),

  // Halaman Laporan & Ekspor
  reportFilterUnit: document.getElementById('reportFilterUnit'),
  reportFilterRole: document.getElementById('reportFilterRole'),
  reportTableBody: document.getElementById('reportTableBody'),
  reportSummaryCount: document.getElementById('reportSummaryCount'),
  btnExportCsv: document.getElementById('btnExportCsv'),
  btnPrintReport: document.getElementById('btnPrintReport'),
  reportPrintTimestamp: document.getElementById('reportPrintTimestamp'),

  // Halaman Log Aktivitas (Audit Trail)
  auditSearchInput: document.getElementById('auditSearchInput'),
  auditTableBody: document.getElementById('auditTableBody'),
  btnClearAudit: document.getElementById('btnClearAudit')
};

// Deskripsi 5 Bidang Disposisi Resmi
const UNIT_DETAILS = {
  'Bagian TU': 'Bagian Tata Usaha - Administrasi umum, persuratan dinas, dan ketatausahaan pimpinan.',
  'Bidang OP': 'Bidang Operasi dan Pemeliharaan - Penanganan operasional sarana prasarana dan pemeliharaan rutin.',
  'Bidang KPI': 'Bidang Keterpaduan Pembangunan Infrastruktur - Perencanaan program dan pemantauan evaluasi pembangunan.',
  'Bidang PJSA': 'Bidang Pelaksanaan Jaringan Sumber Air - Konstruksi pengendalian banjir, pantai, sungai, dan danau.',
  'Bidang PJPA': 'Bidang Pelaksanaan Jaringan Pemanfaatan Air - Konstruksi jaringan irigasi, bendungan, dan air baku.'
};

// Inline Alert Helper
function showLoginAlert(title, message) {
  if (elements.loginAlert) {
    if (elements.loginAlertTitle) elements.loginAlertTitle.textContent = title;
    if (elements.loginAlertMsg) elements.loginAlertMsg.textContent = message;
    elements.loginAlert.classList.add('active');
  }
}

function hideLoginAlert() {
  if (elements.loginAlert) {
    elements.loginAlert.classList.remove('active');
  }
}

window.showHelpInfo = function () {
  showToast('Bantuan Akses', 'Gunakan kartu akun uji coba di panel sisi kiri atau hubungi Admin Unit kerja Anda.', 'info');
};

// Inisial Nama Pegawai
function getInitials(name) {
  if (!name) return 'P';
  const cleanName = name.replace(/^(Ir\.|Drs\.|Dr\.)\s*/i, '').trim();
  const parts = cleanName.split(' ');
  if (parts.length === 1) return parts[0].substring(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

// Format Tanggal
function formatDate() {
  const d = new Date();
  const pad = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

// Helper Status & Badge Laporan Kedinasan (3 Warna Indikator: Merah = Belum ACC, Kuning = Diproses, Hijau = Sudah ACC)
function getReportStatusInfo(status = '') {
  const s = String(status || '').toLowerCase();
  if (s.includes('selesai') || s.includes('disetujui') || s.includes('acc') || s.includes('sukses')) {
    return {
      category: 'acc',
      label: 'Sudah di-ACC',
      fullText: '✓ Disetujui (Sudah ACC)',
      colorHex: '#16A34A',
      badgeBg: '#DCFCE7',
      badgeBorder: '#16A34A',
      badgeText: '#166534',
      itemBg: '#F0FDF4',
      borderLeft: '#16A34A',
      icon: '✓'
    };
  } else if (s.includes('tindak') || s.includes('proses') || s.includes('sedang')) {
    return {
      category: 'proses',
      label: 'Sedang Diproses',
      fullText: '⏳ Sedang Diproses Bidang',
      colorHex: '#D97706',
      badgeBg: '#FEF3C7',
      badgeBorder: '#F59E0B',
      badgeText: '#92400E',
      itemBg: '#FFFBEB',
      borderLeft: '#F59E0B',
      icon: '⚙️'
    };
  } else {
    // Default: Belum ACC (Menunggu Verifikasi / Baru Masuk)
    return {
      category: 'belum',
      label: 'Belum di-ACC',
      fullText: 'Belum di-ACC (Menunggu Telaah)',
      colorHex: '#DC2626',
      badgeBg: '#FEE2E2',
      badgeBorder: '#EF4444',
      badgeText: '#991B1B',
      itemBg: '#FEF2F2',
      borderLeft: '#EF4444',
      icon: '⚠️'
    };
  }
}

function getReportStatusBadge(status) {
  const info = getReportStatusInfo(status);
  return `<span class="badge-role" style="background:${info.badgeBg}; color:${info.badgeText}; border:1px solid ${info.badgeBorder}; font-weight:800; font-size:0.75rem; padding:0.25rem 0.65rem; border-radius:4px; display:inline-flex; align-items:center; gap:0.25rem;">
    <span>${info.icon}</span> ${info.label}
  </span>`;
}

// Helper Badge Role (3 Peran: Super Admin, Bidang, Sakres)
function getRoleBadge(role) {
  if (role === ROLES.SUPER_ADMIN) {
    return `<span class="badge-role badge-role-super">Super Admin</span>`;
  } else if (role === ROLES.SAKRES) {
    return `<span class="badge-role" style="background:#7C3AED; color:#fff; font-weight:700;">Sakres (Sekretariat)</span>`;
  } else if (role === ROLES.BIDANG) {
    return `<span class="badge-role badge-role-admin">Admin Bidang</span>`;
  }
  return `<span class="badge-role badge-role-pic">${escapeHtml(role || 'Petugas')}</span>`;
}

// Notifikasi Sistem Toast
function showToast(title, message, type = 'info') {
  const toast = document.createElement('div');

  // Tentukan warna khusus jika status notifikasi berupa ACC / Proses / Belum ACC
  let customStyle = '';
  if (type === 'belum_acc' || type === 'error' || type === 'danger') {
    customStyle = 'border-left: 4px solid #EF4444; background: #FEF2F2; color: #991B1B;';
  } else if (type === 'proses' || type === 'warning') {
    customStyle = 'border-left: 4px solid #F59E0B; background: #FFFBEB; color: #92400E;';
  } else if (type === 'acc' || type === 'success') {
    customStyle = 'border-left: 4px solid #10B981; background: #F0FDF4; color: #166534;';
  }

  toast.className = `toast-msg toast-${type}`;
  if (customStyle) {
    toast.style.cssText = customStyle;
  }
  toast.innerHTML = `
    <div class="toast-msg-title" style="font-weight:800;">${title}</div>
    <div class="toast-msg-desc" style="font-size:0.8rem;">${message}</div>
  `;

  if (elements.toastContainer) {
    elements.toastContainer.appendChild(toast);
  } else {
    document.body.appendChild(toast);
  }

  setTimeout(() => {
    toast.style.opacity = '0';
    setTimeout(() => toast.remove(), 250);
  }, 3500);
}

// Isi Dropdown Pilihan Unit PU
function populateUnitOptions() {
  const selects = [
    document.getElementById('regUnit'),
    elements.modalUnit,
    elements.filterUnit
  ];

  selects.forEach((select) => {
    if (!select) return;
    const isFilter = select === elements.filterUnit;
    select.innerHTML = isFilter ? '<option value="">Semua Unit Kerja</option>' : '';

    DAFTAR_UNIT_PU.forEach((unit) => {
      const opt = document.createElement('option');
      opt.value = unit;
      opt.textContent = unit;
      select.appendChild(opt);
    });
  });
}

// Isi Dropdown Pilihan Role (3 Peran Resmi: Super Admin, Bidang, Sakres)
function populateRoleOptions(targetSelect, isSelfSuperAdmin = false) {
  if (!targetSelect) return;
  targetSelect.innerHTML = '';

  const options = [];
  if (isSelfSuperAdmin) {
    options.push(ROLES.SUPER_ADMIN);
  }
  options.push(ROLES.SAKRES);
  options.push(ROLES.BIDANG);

  options.forEach((role) => {
    const opt = document.createElement('option');
    opt.value = role;
    opt.textContent = role === ROLES.SAKRES ? 'Sakres (Sekretariat Surat Balasan)' : (role === ROLES.BIDANG ? 'Bidang (Pelaksana Teknis Unit)' : role);
    targetSelect.appendChild(opt);
  });
}

// Rekomendasi ID Berikutnya
function getNextId(role = ROLES.BIDANG) {
  const users = Storage.getUsers();
  let prefix = 'PU-';
  if (role === ROLES.SUPER_ADMIN) prefix = 'PU-SUP';
  else if (role === ROLES.SAKRES) prefix = 'PU-SAKRES';
  else prefix = 'PU-BDG-';

  const count = users.filter((u) => u.role === role).length + 1;
  return `${prefix}${String(count).padStart(2, '0')}`;
}

// Tab Switcher Login vs Barcode vs Daftar
function switchAuthTab(mode) {
  hideLoginAlert();
  if (elements.tabLogin) elements.tabLogin.classList.remove('active');
  if (elements.tabBarcode) elements.tabBarcode.classList.remove('active');
  if (elements.tabRegister) elements.tabRegister.classList.remove('active');

  if (elements.loginFormContainer) elements.loginFormContainer.style.display = 'none';
  if (elements.barcodeFormContainer) elements.barcodeFormContainer.style.display = 'none';
  if (elements.registerFormContainer) elements.registerFormContainer.style.display = 'none';

  if (mode === 'login') {
    if (elements.tabLogin) elements.tabLogin.classList.add('active');
    if (elements.loginFormContainer) elements.loginFormContainer.style.display = 'block';
    if (elements.authMainTitle) {
      elements.authMainTitle.textContent = 'Akses Pengguna';
      elements.authMainSubtitle.textContent = 'Silakan masuk menggunakan ID User / NIP dan Kata Sandi Anda';
    }
  } else if (mode === 'barcode') {
    if (elements.tabBarcode) elements.tabBarcode.classList.add('active');
    if (elements.barcodeFormContainer) elements.barcodeFormContainer.style.display = 'block';
    if (elements.authMainTitle) {
      elements.authMainTitle.textContent = 'Autentikasi Barcode Pegawai';
      elements.authMainSubtitle.textContent = 'Scan ID Card atau ketik kode barcode pegawai PU';
    }
    setTimeout(() => {
      if (elements.barcodeInput) elements.barcodeInput.focus();
    }, 100);
  } else {
    if (elements.tabRegister) elements.tabRegister.classList.add('active');
    if (elements.registerFormContainer) elements.registerFormContainer.style.display = 'block';
    if (elements.authMainTitle) {
      elements.authMainTitle.textContent = 'Pendaftaran Akun Baru';
      elements.authMainSubtitle.textContent = 'Daftarkan data pegawai dan tentukan unit kerja resmi PU';
    }

    // Populate role options di form registrasi
    const regRoleSelect = document.getElementById('regRole');
    if (regRoleSelect) {
      populateRoleOptions(regRoleSelect, false);
      const idInput = document.getElementById('regId');
      if (idInput && !idInput.value) {
        idInput.value = getNextId(regRoleSelect.value);
      }
    }
  }
}

// Pindah Tampilan Utama (Gateway vs Public vs Auth Pegawai vs Dashboard)
function showView(view) {
  // Sembunyikan semua section
  if (elements.gatewaySection) elements.gatewaySection.classList.remove('active');
  if (elements.publicPortalSection) elements.publicPortalSection.classList.remove('active');
  if (elements.authSection) elements.authSection.classList.remove('active');
  if (elements.dashboardSection) elements.dashboardSection.classList.remove('active');

  if (view === 'dashboard' && currentUser) {
    elements.dashboardSection.classList.add('active');

    // Tampilkan tombol toggle navigator di pojok kiri atas
    if (elements.btnToggleSidebar) {
      elements.btnToggleSidebar.style.display = 'inline-flex';
    }

    // Tampilkan widget jam & status server di topbar
    if (elements.topbarCenterWidgets) {
      elements.topbarCenterWidgets.style.display = 'flex';
    }

    // Perbarui status badge online (Admin Online atau Disposisi Bidang Tertentu Online)
    const statusTextEl = document.getElementById('topbarStatusText');
    const statusPillEl = document.getElementById('topbarStatusPill');
    if (statusTextEl) {
      if (currentUser.role === ROLES.SUPER_ADMIN) {
        statusTextEl.textContent = 'Super Admin Online';
        if (statusPillEl) statusPillEl.title = 'Super Admin sedang aktif memantau seluruh sistem & disposisi';
      } else if (currentUser.unit) {
        statusTextEl.textContent = `${currentUser.unit} Online`;
        if (statusPillEl) statusPillEl.title = `Petugas dari ${currentUser.unit} sedang aktif terkoneksi`;
      } else {
        statusTextEl.textContent = 'Admin Online';
      }
    }

    // Tampilkan info user di header atas
    elements.navUserPanel.style.display = 'flex';
    elements.navUserName.textContent = currentUser.nama;
    elements.navUserUnit.textContent = `${currentUser.role} • ${currentUser.unit}`;

    // Tampilkan info user di kartu Sidebar
    if (elements.sidebarUserName) elements.sidebarUserName.textContent = currentUser.nama;
    if (elements.sidebarUserRole) elements.sidebarUserRole.innerHTML = getRoleBadge(currentUser.role);

    // Tampilkan kartu sambutan hero
    elements.heroUserName.textContent = currentUser.nama;
    elements.heroUserId.textContent = currentUser.id;
    elements.heroUserUnit.textContent = currentUser.unit;
    elements.heroUserRole.innerHTML = getRoleBadge(currentUser.role);

    // Render Avatar / Foto Profil Pengguna
    updateUserAvatarDisplays(currentUser.photo, currentUser.nama);

    // Konfigurasi Hak Akses 3 Peran: Super Admin, Bidang, Sakres
    const isSuperAdmin = currentUser.role === ROLES.SUPER_ADMIN;
    const isSakres = currentUser.role === ROLES.SAKRES;

    if (isSuperAdmin) {
      elements.roleInfoText.innerHTML = `Anda masuk sebagai <strong>Super Admin</strong>. Wewenang penuh mengelola akun dinas, menentukan disposisi laporan masuk ke Bidang/Sakres, dan persetujuan akhir.`;
      elements.roleInfoBadge.innerHTML = `<span class="badge-role badge-role-super">Akses Penuh Super Admin</span>`;
      elements.btnOpenAddModal.style.display = 'inline-flex';
      elements.filterUnit.disabled = false;
      elements.filterUnit.value = ''; // Super Admin melihat semua unit
    } else if (isSakres) {
      elements.roleInfoText.innerHTML = `Anda masuk sebagai <strong>Sakres (Sekretariat Surat Balasan)</strong>. Wewenang memproses dan menerbitkan <strong>Surat Balasan Kedinasan Resmi &amp; QR Code Dokumen PDF</strong> untuk pelapor tamu.`;
      elements.roleInfoBadge.innerHTML = `<span class="badge-role" style="background:#7C3AED; color:#fff; font-weight:700;">Wewenang Sakres (Penerbit Surat Balasan)</span>`;
      elements.btnOpenAddModal.style.display = 'none';
      elements.filterUnit.value = '';
      elements.filterUnit.disabled = false;
    } else {
      // Bidang
      elements.roleInfoText.innerHTML = `Anda masuk sebagai <strong>Admin Bidang (${currentUser.unit})</strong>. Wewenang meninjau dan mengeksekusi disposisi laporan teknis sesuai unit kerja Anda.`;
      elements.roleInfoBadge.innerHTML = `<span class="badge-role badge-role-admin">Pelaksana Bidang: ${currentUser.unit}</span>`;
      elements.btnOpenAddModal.style.display = 'none';
      elements.filterUnit.value = currentUser.unit;
      elements.filterUnit.disabled = true;
    }

    // Perbarui badge jumlah total pegawai & laporan publik di menu navigator
    const allUsers = Storage.getUsers();
    if (elements.menuCountUsers) {
      elements.menuCountUsers.textContent = allUsers.length;
    }
    updateInboxBadge();
    updateResetRequestsBadge();

    // Buka LANGSUNG HALAMAN KOTAK MASUK DATA LAPORAN secara default saat admin/pegawai login
    switchSidebarPage('pageInboxPublic');
  } else if (view === 'auth') {
    // Portal Login Internal Pegawai
    if (elements.authSection) elements.authSection.classList.add('active');
    hideAuthenticatedWidgets();
    switchAuthTab('login');
  } else if (view === 'public') {
    // Portal Layanan Publik (Warga & Perusahaan)
    if (elements.publicPortalSection) elements.publicPortalSection.classList.add('active');
    hideAuthenticatedWidgets();
    renderPublicReportsTable();
  } else {
    // Default: Gerbang Pemilihan Portal (Gateway)
    if (elements.gatewaySection) elements.gatewaySection.classList.add('active');
    hideAuthenticatedWidgets();
  }
}

function hideAuthenticatedWidgets() {
  if (elements.navUserPanel) elements.navUserPanel.style.display = 'none';
  if (elements.btnToggleSidebar) elements.btnToggleSidebar.style.display = 'none';
  if (elements.topbarCenterWidgets) elements.topbarCenterWidgets.style.display = 'none';
  if (elements.notifDropdown) elements.notifDropdown.style.display = 'none';
}

// Beralih Halaman Melalui Menu Navigator Sidebar
window.switchSidebarPage = function (targetPageId) {
  // Update tombol menu aktif di sidebar & label vertikal di white rail
  const railActiveLabel = document.getElementById('railActiveLabel');
  document.querySelectorAll('.sidebar-menu-btn').forEach((btn) => {
    if (btn.getAttribute('data-page') === targetPageId) {
      btn.classList.add('active');
      if (railActiveLabel) {
        railActiveLabel.textContent = btn.getAttribute('data-rail-label') || 'PORTAL PU';
      }
    } else {
      btn.classList.remove('active');
    }
  });

  // Tampilkan container konten yang sesuai
  document.querySelectorAll('.tab-page-content').forEach((page) => {
    if (page.id === targetPageId) {
      page.classList.add('active');
    } else {
      page.classList.remove('active');
    }
  });

  // Render konten sesuai halaman
  if (targetPageId === 'pageDashboard') {
    renderDashboardTable();
    renderRekapTable();
  } else if (targetPageId === 'pageUsers') {
    renderDashboardTable();
  } else if (targetPageId === 'pageUnits') {
    renderUnitsGrid();
  } else if (targetPageId === 'pageReports') {
    renderReportsPage();
  } else if (targetPageId === 'pageAudit') {
    renderAuditPage();
  } else if (targetPageId === 'pageInboxPublic') {
    renderInboxPublicPage();
  } else if (targetPageId === 'pageAgendaSurat') {
    renderMonitorAgendaSurat();
    renderDaftarAgendaSurat();
  } else if (targetPageId === 'pageResetRequests') {
    renderResetRequestsTable();
  } else if (targetPageId === 'pageVideo3D') {
    initVideo3DPage();
  } else if (targetPageId === 'pageProfile') {
    renderProfilePage();
  }

  // Tutup sidebar drawer setelah opsi menu diklik
  if (elements.dashboardSidebar) {
    elements.dashboardSidebar.classList.remove('sidebar-open');
    elements.dashboardSidebar.classList.remove('mobile-open');
    const backdrop = document.getElementById('sidebarBackdrop');
    if (backdrop) backdrop.classList.remove('active');
  }
};

// Render Halaman Laporan & Ekspor Data
function renderReportsPage() {
  if (!elements.reportTableBody) return;
  const allUsers = Storage.getUsers();

  // Inisialisasi pilihan unit
  if (elements.reportFilterUnit && elements.reportFilterUnit.options.length <= 1) {
    if (currentUser.role === ROLES.SUPER_ADMIN) {
      elements.reportFilterUnit.innerHTML = '<option value="">Semua Unit Kerja (11 Unit)</option>' +
        DAFTAR_UNIT_PU.map((u) => `<option value="${u}">${u}</option>`).join('');
      elements.reportFilterUnit.disabled = false;
    } else {
      elements.reportFilterUnit.innerHTML = `<option value="${currentUser.unit}">${currentUser.unit}</option>`;
      elements.reportFilterUnit.disabled = true;
    }
  }

  const selectedUnit = elements.reportFilterUnit ? elements.reportFilterUnit.value : '';
  const selectedRole = elements.reportFilterRole ? elements.reportFilterRole.value : '';

  let filtered = allUsers;
  if (selectedUnit) {
    filtered = filtered.filter((u) => u.unit === selectedUnit);
  } else if (currentUser.role !== ROLES.SUPER_ADMIN) {
    filtered = filtered.filter((u) => u.unit === currentUser.unit);
  }

  if (selectedRole) {
    filtered = filtered.filter((u) => u.role === selectedRole);
  }

  // Render Baris Tabel Laporan
  if (filtered.length === 0) {
    elements.reportTableBody.innerHTML = `
      <tr>
        <td colspan="6" style="text-align:center; padding:2rem; color:var(--text-muted);">
          Tidak ada data pegawai yang sesuai dengan filter laporan yang dipilih.
        </td>
      </tr>
    `;
  } else {
    elements.reportTableBody.innerHTML = filtered.map((u, idx) => `
      <tr>
        <td><span style="font-weight:700; color:var(--text-muted);">${idx + 1}</span></td>
        <td><span class="id-badge">${u.id}</span></td>
        <td><span style="font-weight:700; color:var(--pu-navy);">${u.nama}</span></td>
        <td>${u.unit}</td>
        <td>${getRoleBadge(u.role)}</td>
        <td><span class="badge-role badge-role-pic" style="background:#DCFCE7; color:#166534;">Aktif Kedinasan</span></td>
      </tr>
    `).join('');
  }

  if (elements.reportSummaryCount) {
    elements.reportSummaryCount.innerHTML = `Total data siap cetak: <strong>${filtered.length}</strong> pegawai`;
  }
}

// Unduh Laporan Format CSV / Excel
window.exportReportCsv = function () {
  const allUsers = Storage.getUsers();
  const selectedUnit = elements.reportFilterUnit ? elements.reportFilterUnit.value : '';
  const selectedRole = elements.reportFilterRole ? elements.reportFilterRole.value : '';

  let filtered = allUsers;
  if (selectedUnit) {
    filtered = filtered.filter((u) => u.unit === selectedUnit);
  } else if (currentUser.role !== ROLES.SUPER_ADMIN) {
    filtered = filtered.filter((u) => u.unit === currentUser.unit);
  }
  if (selectedRole) {
    filtered = filtered.filter((u) => u.role === selectedRole);
  }

  if (filtered.length === 0) {
    showToast('Ekspor Dibatalkan', 'Tidak ada data pegawai yang tersedia untuk diekspor.', 'error');
    return;
  }

  // Format CSV dengan UTF-8 BOM untuk kompatibilitas Excel
  let csvContent = '\uFEFF';
  csvContent += '"No","ID User / NIP","Nama Lengkap Pegawai","Unit Kerja / Ditjen","Tingkat Peran","Status Akun","Tanggal Terdaftar"\r\n';

  filtered.forEach((u, idx) => {
    const row = [
      idx + 1,
      `"${u.id.replace(/"/g, '""')}"`,
      `"${u.nama.replace(/"/g, '""')}"`,
      `"${u.unit.replace(/"/g, '""')}"`,
      `"${(u.role || 'PIC').replace(/"/g, '""')}"`,
      '"Aktif Kedinasan"',
      `"${(u.createdAt || '-').replace(/"/g, '""')}"`
    ];
    csvContent += row.join(',') + '\r\n';
  });

  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const downloadLink = document.createElement('a');
  const now = new Date();
  const dateStr = now.toISOString().slice(0, 10);
  downloadLink.href = url;
  downloadLink.download = `Laporan_Data_Pegawai_PU_${dateStr}.csv`;
  document.body.appendChild(downloadLink);
  downloadLink.click();
  document.body.removeChild(downloadLink);
  URL.revokeObjectURL(url);

  showToast('Ekspor Berhasil', `Laporan ${filtered.length} data pegawai berhasil diunduh (format CSV/Excel).`, 'success');
  Storage.addAuditLog(currentUser.id, currentUser.nama, currentUser.role, 'Ekspor Data CSV', `Mengunduh laporan rekapitulasi data ${filtered.length} pegawai`, currentUser.unit);
};

// Cetak Laporan Kedinasan Resmi
window.printReport = function () {
  const printTimestamp = document.getElementById('reportPrintTimestamp');
  if (printTimestamp && currentUser) {
    const now = new Date();
    printTimestamp.textContent = `Dicetak pada: ${now.toLocaleDateString('id-ID', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })} pukul ${now.toLocaleTimeString('id-ID')} WIB oleh ${currentUser.nama} (${currentUser.role} • ${currentUser.unit})`;
  }
  window.print();
};

// Render Halaman Log Aktivitas (Audit Trail)
function renderAuditPage() {
  if (!elements.auditTableBody) return;
  const logs = Storage.getAuditLogs();
  const query = elements.auditSearchInput ? elements.auditSearchInput.value.toLowerCase().trim() : '';

  let filtered = logs;
  if (query) {
    filtered = filtered.filter((log) =>
      log.actorId.toLowerCase().includes(query) ||
      log.actorName.toLowerCase().includes(query) ||
      log.action.toLowerCase().includes(query) ||
      log.details.toLowerCase().includes(query) ||
      log.unit.toLowerCase().includes(query)
    );
  }

  // Tampilkan tombol bersihkan log jika Super Admin
  if (elements.btnClearAudit) {
    elements.btnClearAudit.style.display = (currentUser && currentUser.role === ROLES.SUPER_ADMIN) ? 'inline-flex' : 'none';
  }

  if (filtered.length === 0) {
    elements.auditTableBody.innerHTML = `
      <tr>
        <td colspan="7" style="text-align:center; padding:2rem; color:var(--text-muted);">
          Tidak ada catatan aktivitas kedinasan yang ditemukan.
        </td>
      </tr>
    `;
    return;
  }

  elements.auditTableBody.innerHTML = filtered.map((log) => `
    <tr>
      <td style="font-size:0.75rem; color:var(--text-muted); font-family:monospace;">${log.time}</td>
      <td>
        <div style="font-weight:700; color:var(--pu-navy);">${log.actorName}</div>
        <div style="font-size:0.75rem; color:var(--text-secondary);">${log.actorId}</div>
      </td>
      <td>${getRoleBadge(log.role)}</td>
      <td><span style="font-weight:700; color:#0F172A;">${log.action}</span></td>
      <td style="font-size:0.8rem; color:var(--text-secondary); max-width:280px;">${log.details}</td>
      <td style="font-size:0.78rem;">${log.unit}</td>
      <td><span class="badge-role badge-role-pic" style="background:#DCFCE7; color:#166534;">${log.status || 'Sukses'}</span></td>
    </tr>
  `).join('');
}

// Inisialisasi Jam Kedinasan Realtime (WIB)
function initClock() {
  function update() {
    if (!elements.topbarClockText) return;
    const now = new Date();
    const days = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];
    const months = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
    const day = days[now.getDay()];
    const date = String(now.getDate()).padStart(2, '0');
    const month = months[now.getMonth()];
    const year = now.getFullYear();
    const h = String(now.getHours()).padStart(2, '0');
    const m = String(now.getMinutes()).padStart(2, '0');
    const s = String(now.getSeconds()).padStart(2, '0');
    elements.topbarClockText.textContent = `${day}, ${date} ${month} ${year} • ${h}:${m}:${s} WIB`;
  }
  update();
  setInterval(update, 1000);
}

// Modal Layanan Bantuan (Helpdesk)
window.openHelpdeskModal = function () {
  if (elements.helpdeskModal) elements.helpdeskModal.classList.add('active');
};
window.closeHelpdeskModal = function () {
  if (elements.helpdeskModal) elements.helpdeskModal.classList.remove('active');
};

// Dropdown Notifikasi Kedinasan: Khusus Daftar Laporan Masuk
window.toggleNotifDropdown = function (e) {
  if (e) {
    e.preventDefault();
    e.stopPropagation();
  }
  const dropdown = document.getElementById('notifDropdown');
  if (!dropdown) return;
  const isCurrentlyOpen = dropdown.style.display === 'block';
  if (isCurrentlyOpen) {
    dropdown.style.display = 'none';
  } else {
    renderNotifList();
    dropdown.style.display = 'block';
  }
};

window.closeNotifDropdown = function (e) {
  if (e) {
    e.preventDefault();
    e.stopPropagation();
  }
  const dropdown = document.getElementById('notifDropdown');
  if (dropdown) dropdown.style.display = 'none';
};

// Render Khusus Laporan Masuk di Dropdown Notifikasi
window.renderNotifList = function () {
  const container = document.getElementById('notifListContainer');
  if (!container) return;

  const reports = Storage.getPublicReports();
  if (reports.length === 0) {
    container.innerHTML = `
      <div style="padding:1.5rem; text-align:center; color:#64748B; font-size:0.8rem;">
        Tidak ada laporan masuk dari tamu.
      </div>
    `;
    return;
  }

  // Tampilkan 8 laporan masuk terbaru dengan 3 warna indikator status:
  // - Merah: Belum di-ACC
  // - Kuning: Sedang Diproses
  // - Hijau: Sudah di-ACC
  const latestReports = reports.slice(0, 8);
  container.innerHTML = latestReports.map((r) => {
    const sInfo = getReportStatusInfo(r.status);
    return `
      <div class="notif-item" style="cursor:pointer; padding:0.75rem 0.9rem; border-bottom:1px solid #E2E8F0; background:${sInfo.itemBg}; border-left:4px solid ${sInfo.borderLeft}; transition:background 0.2s;" 
        onclick="bukaLaporanDariNotif('${escapeHtml(r.ticket)}')">
        <div style="display:flex; justify-content:space-between; align-items:flex-start; margin-bottom:3px;">
          <strong style="font-size:0.78rem; color:#153E75; font-family:monospace;">${escapeHtml(r.ticket)}</strong>
          <span style="font-size:0.68rem; color:#64748B; font-weight:600;">${escapeHtml(r.date)}</span>
        </div>
        <div class="notif-title" style="font-size:0.8rem; font-weight:700; color:#1E293B; margin-bottom:2px;">
          ${escapeHtml(r.subject)}
        </div>
        <div style="font-size:0.72rem; color:#475569;">
          Pelapor: <strong>${escapeHtml(r.reporterName)}</strong> (${escapeHtml(r.originAgency || 'Masyarakat/Tamu')})
        </div>
        <div style="margin-top:6px; display:flex; justify-content:space-between; align-items:center;">
          <span style="font-size:0.65rem; background:#E2E8F0; padding:2px 6px; border-radius:3px; color:#334155; font-weight:600;">
            ${escapeHtml(r.serviceType || 'Laporan Tamu')}
          </span>
          <span style="font-size:0.68rem; font-weight:800; color:${sInfo.badgeText}; background:${sInfo.badgeBg}; border:1px solid ${sInfo.badgeBorder}; padding:2px 7px; border-radius:12px; display:inline-flex; align-items:center; gap:3px;">
            <span style="font-size:0.75rem;">${sInfo.icon}</span> ${sInfo.label}
          </span>
        </div>
      </div>
    `;
  }).join('');
};

window.bukaLaporanDariNotif = function (ticket) {
  closeNotifDropdown();
  switchSidebarPage('pageInboxPublic');
  const searchInput = document.getElementById('inboxSearchInput');
  if (searchInput) {
    searchInput.value = ticket;
    renderInboxPublicPage();
  }
};

// Toggle Buka/Tutup Sidebar Menu (Tombol di Pojok Kiri Atas)
window.toggleSidebar = function () {
  const sb = elements.dashboardSidebar || document.getElementById('dashboardSidebar');
  const backdrop = document.getElementById('sidebarBackdrop');
  if (sb) {
    const isOpen = sb.classList.toggle('sidebar-open');
    sb.classList.toggle('mobile-open', isOpen);
    if (backdrop) backdrop.classList.toggle('active', isOpen);
  }
};

// Render Rekapitulasi Pegawai per Unit Kerja (Di Halaman Beranda)
function renderRekapTable() {
  if (!elements.rekapTableBody) return;
  const allUsers = Storage.getUsers();

  elements.rekapTableBody.innerHTML = DAFTAR_UNIT_PU.map((unit) => {
    const unitUsers = allUsers.filter((u) => u.unit === unit);
    const count = unitUsers.length;
    const isUserUnit = currentUser && currentUser.unit === unit;

    return `
      <tr>
        <td>
          <div style="font-weight:700; color:var(--pu-navy);">${unit}</div>
          <div style="font-size:0.75rem; color:#64748B;">${UNIT_DETAILS[unit] ? UNIT_DETAILS[unit].substring(0, 70) + '...' : ''}</div>
        </td>
        <td>
          <span class="id-badge">${count} Pegawai</span>
        </td>
        <td>
          ${isUserUnit ? '<span class="badge-unit">Unit Anda</span>' : '<span style="font-size:0.75rem; color:#64748B;">PU Pekerjaan Umum</span>'}
        </td>
        <td>
          <button type="button" class="btn-opsi" onclick="filterByUnitAndOpen('${unit}')">
            Buka Pegawai &rarr;
          </button>
        </td>
      </tr>
    `;
  }).join('');
}

// Buka Tabel Pegawai Terfilter pada Unit Tertentu
window.filterByUnitAndOpen = function (unitName) {
  if (elements.filterUnit) {
    if (currentUser.role === ROLES.SUPER_ADMIN) {
      elements.filterUnit.value = unitName;
    }
  }
  switchSidebarPage('pageUsers');
};

// Render Grid 11 Unit Kerja Resmi PU Pekerjaan Umum
function renderUnitsGrid() {
  if (!elements.unitsCardContainer) return;
  const allUsers = Storage.getUsers();

  elements.unitsCardContainer.innerHTML = DAFTAR_UNIT_PU.map((unit) => {
    const unitUsers = allUsers.filter((u) => u.unit === unit);
    const adminCount = unitUsers.filter((u) => u.role === ROLES.ADMIN_UNIT).length;
    const picCount = unitUsers.filter((u) => u.role === ROLES.PIC).length;

    return `
      <div class="unit-card-item">
        <div>
          <div style="display:flex; justify-content:space-between; align-items:flex-start; margin-bottom:0.4rem;">
            <div class="unit-card-title">${unit}</div>
            <span class="badge-unit">${unitUsers.length} Staf</span>
          </div>
          <div class="unit-card-desc">${UNIT_DETAILS[unit] || 'Unit Kerja di Lingkungan PU (Pekerjaan Umum).'}</div>
        </div>

        <div class="unit-card-meta">
          <div>
            <span style="font-size:0.72rem; color:#64748B;">Admin: ${adminCount} &bull; PIC: ${picCount}</span>
          </div>
          <button type="button" class="btn-opsi" onclick="filterByUnitAndOpen('${unit}')">
            Lihat Staf &rarr;
          </button>
        </div>
      </div>
    `;
  }).join('');
}

function updateUserAvatarDisplays(photoUrl, name) {
  const initials = getInitials(name || (currentUser ? currentUser.nama : 'P'));
  const avatarElements = [
    elements.navAvatar,
    elements.sidebarAvatar,
    elements.heroAvatar,
    document.getElementById('cardProfileAvatarImg'),
    document.getElementById('profilePhotoPreview')
  ];

  avatarElements.forEach(el => {
    if (!el) return;
    if (photoUrl) {
      el.innerHTML = `<img src="${photoUrl}" alt="${escapeHtml(name || '')}" style="width:100%; height:100%; object-fit:cover; border-radius:50%; display:block;">`;
      el.style.padding = '0';
    } else {
      el.textContent = initials;
      el.style.padding = '';
    }
  });
}
let tempProfilePhotoBase64 = null;

window.handleProfilePhotoChange = function (input) {
  const file = input.files[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = function (e) {
    tempProfilePhotoBase64 = e.target.result;
    const preview = document.getElementById('profilePhotoPreview');
    if (preview) {
      preview.innerHTML = `<img src="${tempProfilePhotoBase64}" alt="Foto Profil" style="width:100%; height:100%; object-fit:cover; border-radius:50%; display:block;">`;
    }
  };
  reader.readAsDataURL(file);
};

function renderProfilePage() {
  if (!currentUser) return;
  if (elements.cardProfileId) elements.cardProfileId.textContent = currentUser.id;
  if (elements.cardProfileNama) elements.cardProfileNama.textContent = currentUser.nama;
  if (elements.cardProfileUnit) elements.cardProfileUnit.textContent = currentUser.unit;
  if (elements.cardProfileRole) elements.cardProfileRole.innerHTML = getRoleBadge(currentUser.role);

  if (elements.profileNama) elements.profileNama.value = currentUser.nama;
  if (elements.profileNewPw) elements.profileNewPw.value = '';

  tempProfilePhotoBase64 = currentUser.photo || null;
  updateUserAvatarDisplays(currentUser.photo, currentUser.nama);
}

// Simpan Perubahan Profil Mandiri
function handleProfileSave(e) {
  e.preventDefault();
  const namaBaru = elements.profileNama ? elements.profileNama.value.trim() : '';
  const pwBaru = elements.profileNewPw ? elements.profileNewPw.value : '';

  if (!namaBaru) {
    showToast('Validasi', 'Nama lengkap tidak boleh kosong.', 'error');
    return;
  }

  const fotoBaru = tempProfilePhotoBase64 || currentUser.photo || null;

  let users = Storage.getUsers();
  users = users.map((u) => {
    if (u.id === currentUser.id) {
      const updated = { ...u, nama: namaBaru, photo: fotoBaru };
      if (pwBaru && pwBaru.length >= 6) {
        updated.pw = pwBaru;
      }
      return updated;
    }
    return u;
  });

  currentUser.nama = namaBaru;
  currentUser.photo = fotoBaru;
  if (pwBaru && pwBaru.length >= 6) {
    currentUser.pw = pwBaru;
  }

  Storage.saveUsers(users);
  Storage.setSession(currentUser);

  // Perbarui tampilan antarmuka
  elements.navUserName.textContent = namaBaru;
  elements.heroUserName.textContent = namaBaru;
  if (elements.sidebarUserName) elements.sidebarUserName.textContent = namaBaru;

  updateUserAvatarDisplays(currentUser.photo, currentUser.nama);
  renderProfilePage();

  showToast('Tersimpan', 'Profil dan foto akun Anda berhasil diperbarui.', 'success');
}

// Render Tabel & Statistik Sesuai Peran
function renderDashboardTable() {
  const allUsers = Storage.getUsers();
  const query = elements.searchInput.value.toLowerCase().trim();

  // Batasan Data Berdasarkan Peran (Role Scoping)
  let visibleUsers = allUsers;
  if (currentUser.role !== ROLES.SUPER_ADMIN) {
    // Admin Unit dan PIC hanya melihat user di unit kerja mereka
    visibleUsers = allUsers.filter((u) => u.unit === currentUser.unit);
  } else {
    // Super Admin bisa melihat semua, atau memfilter via dropdown
    const unitFilter = elements.filterUnit.value;
    if (unitFilter) {
      visibleUsers = allUsers.filter((u) => u.unit === unitFilter);
    }
  }

  // Filter teks pencarian
  const filtered = visibleUsers.filter((u) => {
    return (
      u.id.toLowerCase().includes(query) ||
      u.nama.toLowerCase().includes(query) ||
      u.unit.toLowerCase().includes(query) ||
      (u.role && u.role.toLowerCase().includes(query))
    );
  });

  // Statistik Dinamis
  if (currentUser.role === ROLES.SUPER_ADMIN) {
    const uniqueUnits = new Set(allUsers.map((u) => u.unit));
    elements.statTotalUsers.textContent = allUsers.length;
    elements.statLabelTotal.textContent = 'Total Pengguna (Semua Unit)';
    elements.statTotalUnits.textContent = uniqueUnits.size;
    elements.statLabelUnit.textContent = 'Jumlah Unit Kerja Terdaftar';
  } else {
    // Statistik unit spesifik
    const unitUsers = allUsers.filter((u) => u.unit === currentUser.unit);
    const picCount = unitUsers.filter((u) => u.role === ROLES.PIC).length;
    elements.statTotalUsers.textContent = unitUsers.length;
    elements.statLabelTotal.textContent = `Pegawai di ${currentUser.unit}`;
    elements.statTotalUnits.textContent = picCount;
    elements.statLabelUnit.textContent = `Jumlah PIC di Unit Anda`;
  }

  elements.statActiveStatus.textContent = `${currentUser.role} (Online)`;

  // Render Baris Tabel
  if (filtered.length === 0) {
    elements.usersTableBody.innerHTML = `
      <tr>
        <td colspan="6" style="text-align: center; padding: 2rem; color: #64748B;">
          Tidak ada data pegawai yang sesuai dengan pencarian atau hak akses Anda.
        </td>
      </tr>
    `;
    return;
  }

  elements.usersTableBody.innerHTML = filtered
    .map((user) => {
      const isSelf = currentUser && currentUser.id === user.id;

      // Hak Akses Tombol Aksi:
      // - Super Admin: Wewenang Penuh (bisa ubah & hapus siapa pun kecuali diri sendiri)
      // - Yang Bukan Super Admin (Admin Unit / PIC): Hanya Mode Lihat (Read-Only), tidak bisa mengubah fitur/data orang lain
      let canEdit = false;
      let canDelete = false;

      if (currentUser.role === ROLES.SUPER_ADMIN) {
        canEdit = true;
        canDelete = !isSelf;
      } else if (isSelf) {
        // Bukan super admin hanya dapat mengubah password/profilnya sendiri
        canEdit = true;
        canDelete = false;
      }

      let actionHtml = '';
      if (canEdit || canDelete) {
        actionHtml = `
          <div class="table-opsi">
            ${canEdit ? `<button type="button" class="btn-opsi" onclick="openEditModal('${user.id}')">Ubah</button>` : ''}
            ${currentUser.role === ROLES.SUPER_ADMIN && !isSelf ? `
              <button type="button" class="btn-opsi" onclick="bantuResetPassword('${user.id}')" style="background:#B91C1C; color:#fff; border-color:#B91C1C;" title="Bantu reset password jika admin/pegawai lupa sandi">
                🔑 Reset Sandi
              </button>
            ` : ''}
            ${canDelete ? `<button type="button" class="btn-opsi btn-hapus" onclick="handleDelete('${user.id}')">Hapus</button>` : ''}
            ${isSelf ? `<span style="font-size: 0.75rem; color: #0F294A; font-weight: 600; padding: 0.35rem 0.5rem;">Akun Anda</span>` : ''}
          </div>
        `;
      } else {
        actionHtml = `<span style="font-size: 0.75rem; color: #94A3B8;">Hanya Lihat</span>`;
      }

      return `
        <tr>
          <td><span class="id-badge">${user.id}</span></td>
          <td>
            <div class="pegawai-nama">${user.nama}</div>
            <div style="font-size: 0.75rem; color: #64748B;">Terdaftar: ${user.createdAt || '-'}</div>
          </td>
          <td><span class="pegawai-unit">${user.unit}</span></td>
          <td>${getRoleBadge(user.role || ROLES.PIC)}</td>
          <td>
            <span class="table-pw-toggle" onclick="toggleTablePw(this, '${user.pw}')" title="Klik untuk mengintip password">••••••••</span>
          </td>
          <td>${actionHtml}</td>
        </tr>
      `;
    })
    .join('');
}

// Intip Password di Baris Tabel
window.toggleTablePw = function (spanEl, actualPw) {
  if (spanEl.textContent === '••••••••') {
    spanEl.textContent = actualPw;
    spanEl.style.color = '#0F294A';
    spanEl.style.fontWeight = 'bold';
    setTimeout(() => {
      spanEl.textContent = '••••••••';
      spanEl.style.color = '';
      spanEl.style.fontWeight = '';
    }, 4000);
  } else {
    spanEl.textContent = '••••••••';
    spanEl.style.color = '';
    spanEl.style.fontWeight = '';
  }
};

// ==========================================
// CAPTCHA VERIFIKASI KEAMANAN LOGIN ADMIN
// ==========================================
let currentAdminCaptcha = '';

window.generateAdminCaptcha = function () {
  const canvas = document.getElementById('adminCaptchaCanvas');
  if (!canvas) return;
  const chars = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ';
  let code = '';
  for (let i = 0; i < 5; i++) {
    code += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  currentAdminCaptcha = code;

  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#F1F5F9';
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  // Garis acak
  for (let i = 0; i < 4; i++) {
    ctx.strokeStyle = ['#CBD5E1', '#94A3B8', '#93C5FD'][Math.floor(Math.random() * 3)];
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(Math.random() * canvas.width, Math.random() * canvas.height);
    ctx.lineTo(Math.random() * canvas.width, Math.random() * canvas.height);
    ctx.stroke();
  }

  // Tulis karakter
  const colors = ['#0F294A', '#1E3A8A', '#0369A1', '#047857'];
  for (let i = 0; i < code.length; i++) {
    ctx.save();
    const x = 14 + i * 23;
    const y = 26 + (Math.random() * 4 - 2);
    const angle = (Math.random() * 24 - 12) * Math.PI / 180;
    ctx.translate(x, y);
    ctx.rotate(angle);
    ctx.font = 'bold 20px monospace, sans-serif';
    ctx.fillStyle = colors[i % colors.length];
    ctx.fillText(code[i], 0, 0);
    ctx.restore();
  }

  const inputEl = document.getElementById('adminCaptchaInput');
  if (inputEl) inputEl.value = '';
};

// Autentikasi: Login
function handleLogin(e) {
  e.preventDefault();
  const id = document.getElementById('loginId').value.trim();
  const pw = document.getElementById('loginPw').value;

  if (!id || !pw) {
    showLoginAlert('Formulir Belum Lengkap', 'Silakan masukkan ID User / NIP dan Kata Sandi Anda.');
    showToast('Validasi', 'Mohon masukkan ID User dan Kata Sandi.', 'error');
    return;
  }

  // Validasi Captcha Admin
  const captchaInput = (document.getElementById('adminCaptchaInput') ? document.getElementById('adminCaptchaInput').value : '').trim().toUpperCase();
  if (currentAdminCaptcha && captchaInput !== currentAdminCaptcha) {
    showLoginAlert('Verifikasi Gagal', 'Kode keamanan (captcha) salah atau belum diisi. Silakan masukkan 5 kode yang tertera.');
    showToast('Verifikasi Keamanan', 'Kode captcha salah. Silakan coba lagi.', 'error');
    generateAdminCaptcha();
    const inputEl = document.getElementById('adminCaptchaInput');
    if (inputEl) inputEl.focus();
    return;
  }

  const users = Storage.getUsers();
  const match = users.find(
    (u) => u.id.toLowerCase() === id.toLowerCase() && u.pw === pw
  );

  if (match) {
    sessionStorage.removeItem('pu_explicit_logout');
    hideLoginAlert();
    currentUser = match;
    Storage.setSession(match);

    // Simpan Remember ID jika dicentang
    if (elements.rememberMe && elements.rememberMe.checked) {
      localStorage.setItem('pu_remembered_id', match.id);
    } else {
      localStorage.removeItem('pu_remembered_id');
    }

    showToast('Berhasil Masuk', `Selamat datang, ${match.nama} (${match.role || 'Pegawai'}).`, 'success');
    showView('dashboard');
    elements.loginForm.reset();
  } else {
    showLoginAlert('Akses Ditolak', 'ID User atau Kata Sandi tidak sesuai. Silakan periksa kembali atau gunakan akun demo di panel kiri.');
    showToast('Gagal Masuk', 'ID User atau Kata Sandi tidak sesuai.', 'error');
  }
}

// Autentikasi: Login via Barcode Scanner
function handleBarcodeLogin(e) {
  if (e) e.preventDefault();
  const rawCode = elements.barcodeInput ? elements.barcodeInput.value.trim() : '';

  if (!rawCode) {
    showLoginAlert('Barcode Kosong', 'Silakan scan kartu pegawai atau masukkan kode ID.');
    showToast('Validasi Barcode', 'Arahkan scanner atau masukkan kode barcode pegawai.', 'error');
    return;
  }

  const users = Storage.getUsers();
  // Cari kecocokan ID persis atau case-insensitive
  const match = users.find((u) => u.id.toLowerCase() === rawCode.toLowerCase());

  if (match) {
    sessionStorage.removeItem('pu_explicit_logout');
    hideLoginAlert();
    currentUser = match;
    Storage.setSession(match);
    Storage.addAuditLog(match.id, match.nama, match.role, 'Login via Barcode ID', 'Autentikasi cepat via scanner fisik kartu pegawai', match.unit);

    showToast('Barcode Terverifikasi', `Selamat datang, ${match.nama} (${match.role || 'Pegawai'}). Masuk via Barcode ID.`, 'success');
    showView('dashboard');
    if (elements.barcodeLoginForm) elements.barcodeLoginForm.reset();
  } else {
    showLoginAlert('Kartu Tidak Dikenali', `Kode Barcode "${rawCode}" belum terdaftar dalam sistem pegawai PU.`);
    showToast('Gagal Scan', `Kartu/Barcode "${rawCode}" tidak ditemukan.`, 'error');
    if (elements.barcodeInput) {
      elements.barcodeInput.select();
    }
  }
}

// Autentikasi: Registrasi
function handleRegister(e) {
  e.preventDefault();
  const id = document.getElementById('regId').value.trim().toUpperCase();
  const nama = document.getElementById('regNama').value.trim();
  const pw = document.getElementById('regPw').value;
  const unit = document.getElementById('regUnit').value;
  const role = document.getElementById('regRole') ? document.getElementById('regRole').value : ROLES.PIC;

  if (!id || !nama || !pw || !unit) {
    showToast('Validasi', 'Seluruh kolom formulir wajib diisi.', 'error');
    return;
  }

  const users = Storage.getUsers();
  if (users.some((u) => u.id.toUpperCase() === id)) {
    showToast('Peringatan', `ID User ${id} sudah terdaftar dalam sistem.`, 'error');
    return;
  }

  const newUser = {
    id,
    nama,
    pw,
    unit,
    role,
    createdAt: formatDate()
  };

  users.push(newUser);
  Storage.saveUsers(users);

  showToast('Registrasi Berhasil', `Akun ${nama} (${role}) berhasil didaftarkan. Silakan login.`, 'success');
  elements.registerForm.reset();

  document.getElementById('loginId').value = id;
  switchAuthTab('login');
}

// Logout
function handleLogout() {
  currentUser = null;
  Storage.clearSession();
  sessionStorage.setItem('pu_explicit_logout', 'true');
  showToast('Keluar', 'Sesi telah diakhiri.', 'info');
  showView('auth');
}

// Coba Demo Akun Cepat (Berdasarkan Role)
window.fillDemo = function (id, pw) {
  hideLoginAlert();
  const loginIdInput = document.getElementById('loginId');
  const loginPwInput = document.getElementById('loginPw');
  if (loginIdInput) loginIdInput.value = id;
  if (loginPwInput) loginPwInput.value = pw;
  showToast('Akun Dipilih', `ID ${id} dimasukkan ke form login. Klik tombol Masuk ke Portal PU.`, 'info');
  const submitBtn = document.getElementById('btnSubmitLogin');
  if (submitBtn) {
    submitBtn.focus();
  }
};

// Reset Demo Data
window.resetDemoData = function () {
  if (confirm('Kembalikan seluruh data pengguna ke data uji coba bawaan?')) {
    Storage.resetAll();
    showToast('Reset Berhasil', 'Data pengguna telah dikembalikan ke kondisi awal bawaan.', 'success');
    if (currentUser) {
      showView('dashboard');
    } else {
      switchAuthTab('login');
    }
  }
};

// Modal Tambah Pegawai
function openAddModal() {
  if (currentUser.role !== ROLES.SUPER_ADMIN) {
    showToast('Akses Ditolak', 'Hanya Super Admin yang berwenang untuk menambah user baru.', 'error');
    return;
  }

  editingUserId = null;
  elements.modalTitle.textContent = 'Tambah Pegawai / User Baru';
  elements.modalUserForm.reset();

  const idInput = document.getElementById('modalId');
  idInput.readOnly = false;

  // Konfigurasi dropdown role pada modal sesuai hak akses
  const isSuperAdmin = currentUser.role === ROLES.SUPER_ADMIN;
  populateRoleOptions(elements.modalRole, isSuperAdmin);

  // Jika Admin Unit, kunci unit ke unit kerja Admin Unit yang sedang login
  if (!isSuperAdmin) {
    elements.modalUnit.value = currentUser.unit;
    elements.modalUnit.disabled = true;
  } else {
    elements.modalUnit.disabled = false;
  }

  idInput.value = getNextId(elements.modalRole.value);
  elements.userModal.classList.add('active');
}

// Modal Ubah Pegawai
window.openEditModal = function (userId) {
  const users = Storage.getUsers();
  const user = users.find((u) => u.id === userId);
  if (!user) return;

  // Cek otorisasi edit: Hanya Super Admin atau Akun Sendiri
  if (currentUser.role !== ROLES.SUPER_ADMIN && currentUser.id !== userId) {
    showToast('Akses Ditolak', 'Hanya Super Admin yang berwenang mengubah data pegawai lain.', 'error');
    return;
  }

  editingUserId = userId;
  elements.modalTitle.textContent = `Ubah Data Pegawai: ${user.id}`;

  const idInput = document.getElementById('modalId');
  idInput.value = user.id;
  idInput.readOnly = true;

  document.getElementById('modalNama').value = user.nama;
  document.getElementById('modalPw').value = user.pw;

  const isSuperAdmin = currentUser.role === ROLES.SUPER_ADMIN;
  populateRoleOptions(elements.modalRole, isSuperAdmin || user.role === ROLES.SUPER_ADMIN);
  elements.modalRole.value = user.role || ROLES.PIC;

  // Kunci kontrol jika tidak berwenang
  if (currentUser.role === ROLES.PIC) {
    elements.modalRole.disabled = true;
    elements.modalUnit.disabled = true;
  } else if (currentUser.role === ROLES.ADMIN_UNIT) {
    elements.modalRole.disabled = false;
    elements.modalUnit.disabled = true;
  } else {
    elements.modalRole.disabled = false;
    elements.modalUnit.disabled = false;
  }

  elements.modalUnit.value = user.unit;
  elements.userModal.classList.add('active');
};

function closeModal() {
  elements.userModal.classList.remove('active');
  editingUserId = null;
  elements.modalRole.disabled = false;
  elements.modalUnit.disabled = false;
  elements.modalUserForm.reset();
}

function handleSaveModal(e) {
  e.preventDefault();
  const id = document.getElementById('modalId').value.trim().toUpperCase();
  const nama = document.getElementById('modalNama').value.trim();
  const pw = document.getElementById('modalPw').value;

  // Baca unit & role dengan aman meskipun elemen disabled
  let users = Storage.getUsers();
  let existingUser = editingUserId ? users.find((u) => u.id === editingUserId) : null;

  let unit = elements.modalUnit.value;
  if (elements.modalUnit.disabled) {
    unit = existingUser ? existingUser.unit : currentUser.unit;
  }

  let role = elements.modalRole.value;
  if (elements.modalRole.disabled) {
    role = existingUser ? existingUser.role : ROLES.PIC;
  }

  if (!id || !nama || !pw || !unit || !role) {
    showToast('Validasi', 'Seluruh kolom wajib diisi.', 'error');
    return;
  }

  if (editingUserId) {
    users = users.map((u) => {
      if (u.id === editingUserId) {
        return { ...u, nama, pw, unit, role };
      }
      return u;
    });

    // Jika yang diubah adalah akun yang sedang login, update sesi
    if (currentUser && currentUser.id === editingUserId) {
      currentUser = { ...currentUser, nama, pw, unit, role };
      Storage.setSession(currentUser);
      elements.navUserName.textContent = nama;
      elements.navUserUnit.textContent = `${role} • ${unit}`;
      elements.heroUserName.textContent = nama;
      elements.heroUserUnit.textContent = unit;
      elements.heroUserRole.innerHTML = getRoleBadge(role);
    }

    Storage.saveUsers(users);
    showToast('Tersimpan', `Data pegawai ${id} telah diperbarui.`, 'success');
  } else {
    if (users.some((u) => u.id.toUpperCase() === id)) {
      showToast('Peringatan', `ID ${id} sudah terdaftar.`, 'error');
      return;
    }
    users.push({ id, nama, pw, unit, role, createdAt: formatDate() });
    Storage.saveUsers(users);
    showToast('Berhasil', `Pegawai ${nama} (${role}) berhasil ditambahkan.`, 'success');
  }

  closeModal();
  renderDashboardTable();
}

// Hapus User
window.handleDelete = function (userId) {
  const users = Storage.getUsers();
  const targetUser = users.find((u) => u.id === userId);
  if (!targetUser) return;

  if (currentUser.role !== ROLES.SUPER_ADMIN) {
    showToast('Akses Ditolak', 'Hanya Super Admin yang berwenang menghapus data pengguna.', 'error');
    return;
  }

  if (confirm(`Apakah Anda yakin ingin menghapus data pegawai dengan ID ${userId} (${targetUser.nama})?`)) {
    let updatedUsers = users.filter((u) => u.id !== userId);
    Storage.saveUsers(updatedUsers);
    showToast('Terhapus', `Data pegawai ${userId} telah dihapus.`, 'info');
    renderDashboardTable();
  }
};

// Toggle Sembunyikan/Tampilkan Password
window.togglePw = function (inputId, btn) {
  const el = document.getElementById(inputId);
  if (!el) return;
  if (el.type === 'password') {
    el.type = 'text';
    btn.textContent = 'Sembunyikan';
  } else {
    el.type = 'password';
    btn.textContent = 'Tampilkan';
  }
};

// Event Listeners
function initEvents() {
  if (elements.tabLogin) elements.tabLogin.addEventListener('click', () => switchAuthTab('login'));
  if (elements.tabBarcode) elements.tabBarcode.addEventListener('click', () => switchAuthTab('barcode'));
  if (elements.tabRegister) elements.tabRegister.addEventListener('click', () => switchAuthTab('register'));

  if (elements.barcodeLoginForm) elements.barcodeLoginForm.addEventListener('submit', handleBarcodeLogin);

  // Tombol simulasi scan cepat contoh Super Admin
  if (elements.btnSimulateScan) {
    elements.btnSimulateScan.addEventListener('click', () => {
      if (elements.barcodeInput) {
        elements.barcodeInput.value = 'PU-SUP01';
        handleBarcodeLogin();
      }
    });
  }

  // Dukungan otomatis Scanner Fisik (Scanner USB/Bluetooth biasanya mengirimkan "Enter" saat scan selesai)
  if (elements.barcodeInput) {
    elements.barcodeInput.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        handleBarcodeLogin();
      }
    });
  }

  if (elements.loginForm) elements.loginForm.addEventListener('submit', handleLogin);
  if (elements.registerForm) elements.registerForm.addEventListener('submit', handleRegister);
  if (elements.modalUserForm) elements.modalUserForm.addEventListener('submit', handleSaveModal);

  if (elements.btnLogout) elements.btnLogout.addEventListener('click', handleLogout);
  if (elements.navLogoutBtn) elements.navLogoutBtn.addEventListener('click', handleLogout);

  if (elements.btnOpenAddModal) elements.btnOpenAddModal.addEventListener('click', openAddModal);
  if (elements.modalCloseBtn) elements.modalCloseBtn.addEventListener('click', closeModal);
  if (elements.modalCancelBtn) elements.modalCancelBtn.addEventListener('click', closeModal);

  if (elements.searchInput) elements.searchInput.addEventListener('input', renderDashboardTable);
  if (elements.filterUnit) elements.filterUnit.addEventListener('change', renderDashboardTable);

  // Navigasi Menu Sidebar
  document.querySelectorAll('.sidebar-menu-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      const targetPage = btn.getAttribute('data-page');
      if (targetPage) switchSidebarPage(targetPage);
    });
  });

  // Pencarian Menu Sidebar (Glassy Sidebar V10)
  const sidebarSearchInput = document.getElementById('sidebarSearchInput');
  if (sidebarSearchInput) {
    sidebarSearchInput.addEventListener('input', (e) => {
      const q = e.target.value.trim().toLowerCase();
      document.querySelectorAll('.sidebar-menu-btn').forEach((btn) => {
        const text = btn.textContent.toLowerCase();
        btn.style.display = text.includes(q) ? 'flex' : 'none';
      });
    });
  }

  // Tombol Toggle Sidebar (Pojok Kiri Atas)
  if (elements.btnToggleSidebar) {
    elements.btnToggleSidebar.addEventListener('click', toggleSidebar);
  }

  // Tombol Logout di Sidebar
  if (elements.sidebarLogoutBtn) {
    elements.sidebarLogoutBtn.addEventListener('click', handleLogout);
  }

  // Form Profil Akun Mandiri
  if (elements.profileForm) {
    elements.profileForm.addEventListener('submit', handleProfileSave);
  }

  // Update saran ID saat role modal berubah
  if (elements.modalRole) {
    elements.modalRole.addEventListener('change', () => {
      if (!editingUserId) {
        const idInput = document.getElementById('modalId');
        if (idInput) idInput.value = getNextId(elements.modalRole.value);
      }
    });
  }

  // Update saran ID saat role form registrasi berubah
  const regRoleSelect = document.getElementById('regRole');
  if (regRoleSelect) {
    regRoleSelect.addEventListener('change', () => {
      const regIdInput = document.getElementById('regId');
      if (regIdInput) regIdInput.value = getNextId(regRoleSelect.value);
    });
  }

  // Navigasi Gerbang (Gateway Selection)
  if (elements.btnGatewayEmployee) {
    elements.btnGatewayEmployee.addEventListener('click', () => showView('auth'));
  }
  if (elements.btnGatewayPublic) {
    elements.btnGatewayPublic.addEventListener('click', () => showView('public'));
  }
  if (elements.btnBackFromEmployee) {
    elements.btnBackFromEmployee.addEventListener('click', () => showView('gateway'));
  }
  if (elements.btnBackFromPublic) {
    elements.btnBackFromPublic.addEventListener('click', () => showView('gateway'));
  }

  // Tab Navigasi Portal Publik
  if (elements.tabPublicCreate) {
    elements.tabPublicCreate.addEventListener('click', () => switchPublicTab('create'));
  }
  if (elements.tabPublicTrack) {
    elements.tabPublicTrack.addEventListener('click', () => switchPublicTab('track'));
  }
  if (elements.tabPublicList) {
    elements.tabPublicList.addEventListener('click', () => {
      switchPublicTab('list');
      renderPublicReportsTable();
    });
  }

  // Submit Formulir Laporan Publik
  if (elements.publicReportForm) {
    elements.publicReportForm.addEventListener('submit', handlePublicReportSubmit);
  }

  // Pelacakan Tiket Publik
  if (elements.btnTrackTicket) {
    elements.btnTrackTicket.addEventListener('click', handleTrackTicket);
  }

  // Pencarian & Filter Kotak Masuk Laporan Publik (Admin & Staf)
  if (elements.inboxSearchInput) {
    elements.inboxSearchInput.addEventListener('input', renderInboxPublicPage);
  }
  if (elements.inboxFilterStatus) {
    elements.inboxFilterStatus.addEventListener('change', renderInboxPublicPage);
  }

  // Pilih Semua Checkbox di Kotak Masuk
  if (elements.checkAllInbox) {
    elements.checkAllInbox.addEventListener('change', (e) => {
      const checkboxes = document.querySelectorAll('.inbox-checkbox');
      checkboxes.forEach(cb => cb.checked = e.target.checked);
    });
  }

  // Tombol ACC / Setujui Terpilih (Batch)
  if (elements.btnBatchApproveInbox) {
    elements.btnBatchApproveInbox.addEventListener('click', handleBatchApproveInbox);
  }

  // Tombol Ekspor Rekap Laporan Masuk Publik
  if (elements.btnExportInboxPublic) {
    elements.btnExportInboxPublic.addEventListener('click', exportInboxPublicCsv);
  }
}

// Beralih Tab di Portal Publik
function switchPublicTab(tab) {
  const tabs = [
    { btn: elements.tabPublicCreate, content: elements.publicCreateContent },
    { btn: elements.tabPublicTrack, content: elements.publicTrackContent },
    { btn: elements.tabPublicList, content: elements.publicListContent }
  ];

  tabs.forEach(t => {
    if (t.btn) t.btn.classList.remove('active');
    if (t.content) t.content.classList.remove('active');
  });

  if (tab === 'create') {
    if (elements.tabPublicCreate) elements.tabPublicCreate.classList.add('active');
    if (elements.publicCreateContent) elements.publicCreateContent.classList.add('active');
  } else if (tab === 'track') {
    if (elements.tabPublicTrack) elements.tabPublicTrack.classList.add('active');
    if (elements.publicTrackContent) elements.publicTrackContent.classList.add('active');
  } else if (tab === 'list') {
    if (elements.tabPublicList) elements.tabPublicList.classList.add('active');
    if (elements.publicListContent) elements.publicListContent.classList.add('active');
  }
}

// Render Tabel Laporan Publik (Halaman Publik)
function renderPublicReportsTable() {
  const reports = Storage.getPublicReports();
  if (elements.publicReportTotalCount) {
    elements.publicReportTotalCount.textContent = reports.length;
  }

  if (!elements.publicReportTableBody) return;

  if (!Array.isArray(reports) || reports.length === 0) {
    elements.publicReportTableBody.innerHTML = `
      <tr>
        <td colspan="8" style="text-align:center; padding:2rem; color:var(--text-muted);">
          Belum ada permohonan atau laporan publik yang terdaftar.
        </td>
      </tr>
    `;
    return;
  }

  elements.publicReportTableBody.innerHTML = reports.map(raw => {
    const r = normalizeReport(raw) || raw;
    const statusBadge = getReportStatusBadge(r.status);

    return `
      <tr>
        <td><strong style="color:var(--pu-navy);">${escapeHtml(r.ticket)}</strong></td>
        <td><span style="font-size:0.8rem; color:var(--text-muted);">${escapeHtml(r.date)}</span></td>
        <td>
          <div style="font-weight:700; color:var(--text-primary);">${escapeHtml(r.reporterName)}</div>
          <div style="font-size:0.75rem; color:var(--text-muted);">${escapeHtml(r.originAgency || '-')} &bull; <span style="color:var(--pu-navy);">${escapeHtml(r.gender || '')}</span></div>
        </td>
        <td><span style="font-size:0.8rem; font-weight:600; color:#0F294A;">${escapeHtml(r.applicantCategory || '-')}</span></td>
        <td><span class="badge-role" style="background:#F1F5F9; color:#334155; font-size:0.75rem;">${escapeHtml(r.serviceType || '-')}</span></td>
        <td style="max-width:200px; font-size:0.82rem; font-weight:600;">${escapeHtml(r.subject || '-')}</td>
        <td><span class="badge-unit">${escapeHtml(r.targetUnit || r.unit || 'Umum PU')}</span></td>
        <td>${statusBadge}</td>
      </tr>
    `;
  }).join('');
}

// Handler Submit Laporan Publik (Warga & Perusahaan)
function handlePublicReportSubmit(e) {
  e.preventDefault();

  const reporterName = document.getElementById('reportReporterName').value.trim();
  const contact = document.getElementById('reportContact').value.trim();
  const gender = document.getElementById('reportGender').value;
  const email = document.getElementById('reportEmail').value.trim();
  const originAgency = document.getElementById('reportOriginAgency').value.trim();
  const applicantCategory = document.getElementById('reportApplicantCategory').value;
  const serviceType = document.getElementById('reportServiceType').value;
  const subject = document.getElementById('reportSubject').value.trim();
  const location = document.getElementById('reportLocation').value.trim() || '-';
  const description = document.getElementById('reportDescription').value.trim();
  const surveyConsent = document.getElementById('reportSurveyConsent') ? document.getElementById('reportSurveyConsent').checked : false;

  if (!reporterName || !contact || !gender || !email || !originAgency || !applicantCategory || !serviceType || !subject || !description) {
    showToast('Validasi', 'Mohon lengkapi seluruh kolom formulir yang bertanda bintang (*).', 'error');
    return;
  }

  // Tentukan otomatis unit disposisi berdasarkan kata kunci perihal & jenis layanan
  const targetUnit = getAutoAssignedUnit(serviceType, subject, description);

  // Buat nomor tiket berlanjut dari rekap laporan terakhir (1616 -> 1617, dst.)
  const nextUrut = Storage.getNextAgendaUrut();
  const ticket = `PU-${nextUrut}`;

  const now = new Date();
  const dateStr = now.getFullYear() + '-' +
    String(now.getMonth() + 1).padStart(2, '0') + '-' +
    String(now.getDate()).padStart(2, '0') + ' ' +
    String(now.getHours()).padStart(2, '0') + ':' +
    String(now.getMinutes()).padStart(2, '0');

  const newReport = {
    ticket,
    date: dateStr,
    reporterName,
    contact,
    gender,
    email,
    originAgency,
    applicantCategory,
    serviceType,
    targetUnit,
    unit: targetUnit,
    subject,
    location,
    description,
    surveyConsent,
    status: 'Menunggu Verifikasi Dinas'
  };

  Storage.addPublicReport(newReport);

  // Catat ke Audit Log sistem
  Storage.addAuditLog(
    'PUBLIK',
    reporterName,
    applicantCategory,
    'Permohonan Masuk ke Staf/Admin',
    `${serviceType}: "${subject}" otomatis diteruskan ke staf & admin (${targetUnit})`,
    targetUnit
  );

  // Perbarui notifikasi dan badge kotak masuk admin
  updateInboxBadge();

  // Perbarui tabel publik & admin secara instan
  renderPublicReportsTable();
  renderInboxPublicPage();

  // Reset form
  elements.publicReportForm.reset();

  // Buka tab lacak dan tampilkan info tiket langsung
  switchPublicTab('track');
  if (elements.trackTicketInput) elements.trackTicketInput.value = ticket;
  showTicketResult(newReport, true);

  showToast('Permohonan Terkirim', `Laporan Anda berhasil dicatat dengan No. Tiket ${ticket} dan telah diteruskan ke Staf & Admin PU.`, 'success');
}

// Penentuan Unit Disposisi Otomatis (Smart Dispatch ke Bidang Terkait)
function getAutoAssignedUnit(serviceType, subject, desc) {
  const text = (serviceType + ' ' + subject + ' ' + desc).toLowerCase();
  if (text.includes('tu') || text.includes('administrasi') || text.includes('surat') || text.includes('data') || text.includes('informasi')) {
    return 'Bagian TU';
  }
  if (text.includes('op') || text.includes('operasi') || text.includes('pemeliharaan') || text.includes('rusak') || text.includes('rehab')) {
    return 'Bidang OP';
  }
  if (text.includes('kpi') || text.includes('program') || text.includes('perencanaan') || text.includes('rekomtek') || text.includes('izin')) {
    return 'Bidang KPI';
  }
  if (text.includes('pjsa') || text.includes('sungai') || text.includes('pantai') || text.includes('banjir') || text.includes('tanggul')) {
    return 'Bidang PJSA';
  }
  if (text.includes('pjpa') || text.includes('irigasi') || text.includes('bendungan') || text.includes('danau') || text.includes('air baku')) {
    return 'Bidang PJPA';
  }
  return 'Bagian TU';
}

// Perbarui Badge Jumlah Laporan Publik di Sidebar & Notifikasi (Dinamis Sesuai 3 Status Warna)
function updateInboxBadge() {
  const reports = Storage.getPublicReports();
  const pendingCount = reports.filter(r => {
    const s = getReportStatusInfo(r.status).category;
    return s === 'belum';
  }).length;
  const prosesCount = reports.filter(r => {
    const s = getReportStatusInfo(r.status).category;
    return s === 'proses';
  }).length;
  const accCount = reports.filter(r => {
    const s = getReportStatusInfo(r.status).category;
    return s === 'acc';
  }).length;

  if (elements.menuCountInboxPublic) {
    elements.menuCountInboxPublic.textContent = reports.length + ' Laporan';
    elements.menuCountInboxPublic.title = `${pendingCount} Belum ACC (Merah), ${prosesCount} Sedang Proses (Kuning), ${accCount} Sudah ACC (Hijau)`;
    elements.menuCountInboxPublic.classList.add('notif-pulse');
  }

  // Update badge notif lonceng di topbar dengan warna status dominan:
  // Merah jika ada yang belum di-ACC, Kuning jika ada proses, Hijau jika semua sudah di-ACC
  const dot = elements.notifBadgeDot || document.getElementById('notifBadgeDot');
  if (dot) {
    dot.style.display = 'inline-flex';
    dot.textContent = reports.length;
    dot.classList.add('notif-pulse');
    if (pendingCount > 0) {
      dot.style.backgroundColor = '#EF4444'; // Merah: belum di-ACC
      dot.title = `${pendingCount} Laporan Belum di-ACC (Menunggu Telaah)`;
    } else if (prosesCount > 0) {
      dot.style.backgroundColor = '#F59E0B'; // Kuning: proses
      dot.title = `${prosesCount} Laporan Sedang Diproses Bidang`;
    } else {
      dot.style.backgroundColor = '#10B981'; // Hijau: semua ACC
      dot.title = `Semua (${accCount}) Laporan Sudah di-ACC`;
    }
  }
}

// Render Halaman Kotak Masuk Laporan Publik di Dashboard Admin/Staf
function renderInboxPublicPage() {
  if (!elements.inboxTableBody) return;

  let reports = Storage.getPublicReports();

  // Filter wewenang: Admin Unit / PIC melihat unitnya sendiri; Super Admin melihat semua
  if (currentUser && currentUser.role !== ROLES.SUPER_ADMIN) {
    reports = reports.filter(r => !r.targetUnit || r.targetUnit === currentUser.unit || r.unit === currentUser.unit);
  }

  // Filter pencarian
  const search = elements.inboxSearchInput ? elements.inboxSearchInput.value.trim().toLowerCase() : '';
  if (search) {
    reports = reports.filter(r =>
      (r.ticket && r.ticket.toLowerCase().includes(search)) ||
      (r.reporterName && r.reporterName.toLowerCase().includes(search)) ||
      (r.originAgency && r.originAgency.toLowerCase().includes(search)) ||
      (r.subject && r.subject.toLowerCase().includes(search)) ||
      (r.location && r.location.toLowerCase().includes(search))
    );
  }

  // Filter status
  const statusFilter = elements.inboxFilterStatus ? elements.inboxFilterStatus.value : '';
  if (statusFilter) {
    reports = reports.filter(r => r.status === statusFilter);
  }

  if (reports.length === 0) {
    elements.inboxTableBody.innerHTML = `
      <tr>
        <td colspan="10" style="text-align:center; padding:2.5rem; color:var(--text-muted);">
          Tidak ada laporan permohonan publik yang sesuai dengan filter atau unit kerja Anda.
        </td>
      </tr>
    `;
    return;
  }

  elements.inboxTableBody.innerHTML = reports.map(r => {
    const sInfo = getReportStatusInfo(r.status);
    const isApproved = sInfo.category === 'acc';
    const statusBadge = getReportStatusBadge(r.status);

    const isSuperAdmin = currentUser && currentUser.role === ROLES.SUPER_ADMIN;
    const currentUnit = r.targetUnit || r.unit || 'Belum Didisposisi';

    // Kolom Disposisi Unit: Hanya Super Admin / PIC yang berhak menentukan/mengubah disposisi ke Bidang
    let disposisiHtml = '';
    if (isSuperAdmin) {
      const optionsHtml = DAFTAR_UNIT_PU.map(u => `
        <option value="${escapeHtml(u)}" ${currentUnit === u ? 'selected' : ''}>${escapeHtml(u)}</option>
      `).join('');

      disposisiHtml = `
        <div style="min-width: 175px;">
          <select onchange="updatePublicReportDisposisi('${escapeHtml(r.ticket)}', this.value)" 
            class="form-control" 
            style="font-size:0.75rem; padding:0.3rem 0.45rem; font-weight:700; border-color:${currentUnit === 'Belum Didisposisi' ? '#EF4444' : '#0F294A'}; background:${currentUnit === 'Belum Didisposisi' ? '#FEF2F2' : '#EFF6FF'}; color:#0F294A; border-radius:4px;">
            <option value="Belum Didisposisi" ${currentUnit === 'Belum Didisposisi' ? 'selected' : ''}>⚠️ [Pilih 5 Bidang Disposisi...]</option>
            ${optionsHtml}
          </select>
          ${currentUnit === 'Belum Didisposisi' ? '<span style="font-size:0.68rem; color:#DC2626; font-weight:700; display:block; margin-top:2px;">Wajib didisposisi Super Admin</span>' : '<span style="font-size:0.68rem; color:#059669; font-weight:700; display:block; margin-top:2px;">✓ Disposisi Terkirim</span>'}
        </div>
      `;
    } else {
      disposisiHtml = `
        <div>
          <span class="badge-unit">${escapeHtml(currentUnit)}</span>
          <div style="font-size:0.68rem; color:#64748B; margin-top:2px;">Disposisi dari Super Admin</div>
        </div>
      `;
    }

    // Status Penanganan Teknis oleh Bidang
    const isBidang = currentUser && currentUser.role === ROLES.BIDANG;
    const isDisposisiValid = currentUnit && currentUnit !== 'Belum Didisposisi';

    // Kolom Surat Balasan:
    // Super Admin HANYA menentukan Disposisi (tidak mengunggah/membuat balasan).
    // Yang mengunggah/membuat balasan adalah Bidang tujuan disposisi atau Petugas Sakres.
    const isSakres = currentUser && currentUser.role === ROLES.SAKRES;
    let balasanHtml = '';
    if (r.replyLetter) {
      balasanHtml = `
        <div style="text-align:center;">
          <span class="badge-role" style="background:#EDE9FE; color:#5B21B6; font-weight:700; font-size:0.7rem; display:inline-block; margin-bottom:4px;">
            ✓ Surat Balasan Terbit
          </span>
          <button type="button" class="btn-opsi" onclick="lihatSuratBalasan('${escapeHtml(r.ticket)}')" style="font-size:0.72rem; padding:0.25rem 0.5rem; background:#153E75; color:#fff; border:none; border-radius:4px;">
            📄 Lihat Surat / Berkas
          </button>
        </div>
      `;
    } else if (isSuperAdmin) {
      // Super Admin hanya melihat status arahan disposisi
      if (currentUnit && currentUnit !== 'Belum Didisposisi') {
        balasanHtml = `<span style="font-size:0.75rem; color:#0284C7; font-weight:700;">Menunggu Balasan dari ${escapeHtml(currentUnit)}</span>`;
      } else {
        balasanHtml = `<span style="font-size:0.75rem; color:#D97706; font-weight:700;">Pilih Disposisi Terlebih Dahulu</span>`;
      }
    } else if (isSakres || isBidang) {
      // Jika akun Bidang / Sakres: mereka yang punya wewenang unggah surat balasan
      balasanHtml = `
        <div style="text-align:center;">
          <button type="button" class="btn-opsi" onclick="openModalSakres('${escapeHtml(r.ticket)}')" style="font-size:0.75rem; padding:0.35rem 0.65rem; background:#153E75; color:#fff; font-weight:700; border:none; border-radius:4px; box-shadow:0 2px 6px rgba(21,62,117,0.25);">
            📎 Unggah / Buat Balasan
          </button>
        </div>
      `;
    } else {
      balasanHtml = `<span style="font-size:0.75rem; color:#94A3B8;">Belum Dibalas</span>`;
    }

    // Hitung status deadline & countdown realtime
    const deadlineBadgeHtml = renderDeadlineBadge(r);

    return `
      <tr style="${isApproved ? 'background:#F0FDF4;' : ''}">
        <td style="text-align:center;">
          <input type="checkbox" class="inbox-checkbox" value="${escapeHtml(r.ticket)}" style="cursor:pointer; width:16px; height:16px; accent-color:#059669;">
        </td>
        <td><strong style="color:var(--pu-navy); font-family:monospace; font-size:0.9rem;">${escapeHtml(r.ticket)}</strong></td>
        <!-- Kolom 1: Tanggal Mulai Surat -->
        <td>
          <div style="font-weight:700; color:#0F294A; font-size:0.83rem;">${escapeHtml(r.date)}</div>
          <div style="font-size:0.7rem; color:#64748B; margin-top:2px;">Surat Masuk Resmi</div>
        </td>
        <!-- Kolom 2: Jam Realtime & Deadline SLA -->
        <td style="text-align:center; min-width:180px;">
          <!-- Badge Jam Kedinasan Realtime -->
          <div style="background:#0F2D59; border:1px solid #1E40AF; border-radius:6px; padding:0.35rem 0.6rem; color:#fff; display:inline-flex; align-items:center; gap:0.4rem; font-size:0.75rem; font-weight:700; box-shadow:0 1px 4px rgba(15,45,89,0.25);">
            <span style="color:#FABE2C; font-size:0.85rem;">🕒</span>
            <span class="realtime-clock-live" style="letter-spacing:0.2px;">${formatTanggalLengkap(formatCurrentDateTime(true))}</span>
          </div>

          <!-- Countdown Batas Waktu / Status Selesai -->
          <div>
            ${deadlineBadgeHtml}
          </div>
        </td>
        <td>
          <div style="font-weight:700; color:var(--text-primary);">${escapeHtml(r.reporterName)}</div>
          <div style="font-size:0.75rem; color:var(--text-muted);">${escapeHtml(r.originAgency || '-')}</div>
          <div style="font-size:0.72rem; color:#1E293B; margin-top:2px; display:flex; align-items:center; gap:0.35rem; flex-wrap:wrap;">
            <span>Telp: <strong>${escapeHtml(r.contact || '-')}</strong></span>
            ${r.contact && r.contact !== '-' ? `
              <a href="https://wa.me/${cleanPhoneForWa(r.contact)}?text=${encodeURIComponent('Halo Bapak/Ibu ' + r.reporterName + ', kami dari PU Pekerjaan Umum ingin menindaklanjuti laporan Anda dengan nomor tiket ' + r.ticket + '.')}" 
                target="_blank" 
                style="background:#25D366; color:#fff; text-decoration:none; padding:1px 6px; border-radius:3px; font-size:0.68rem; font-weight:700; display:inline-flex; align-items:center; gap:2px;" 
                title="Hubungi Pelapor via WhatsApp">
                💬 Chat WA
              </a>
            ` : ''}
          </div>
          <div style="font-size:0.7rem; color:#0369A1;">${escapeHtml(r.email || '-')}</div>
        </td>
        <td>
          <div style="font-size:0.8rem; font-weight:600; color:#0F294A;">${escapeHtml(r.serviceType || '-')}</div>
          <div style="font-size:0.72rem; color:var(--text-muted);">${escapeHtml(r.applicantCategory || '-')}</div>
        </td>
        <td style="max-width:230px;">
          <div style="font-weight:700; font-size:0.83rem; color:var(--pu-navy);">${escapeHtml(r.subject || '-')}</div>
          <div style="font-size:0.75rem; color:var(--text-secondary); margin-top:0.2rem; display:-webkit-box; -webkit-line-clamp:2; -webkit-box-orient:vertical; overflow:hidden;">
            ${escapeHtml(r.description || '-')}
          </div>
          ${r.hasOfficialLetter ? `
            <div style="margin-top:0.4rem;">
              <button type="button" onclick="bukaModalDataSuratMasukAdmin('${escapeHtml(r.ticket)}')" 
                style="background:#EFF6FF; border:1px solid #3B82F6; color:#1D4ED8; font-size:0.7rem; font-weight:700; padding:0.2rem 0.5rem; border-radius:4px; cursor:pointer; display:inline-flex; align-items:center; gap:0.25rem;">
                📑 Lihat Berkas Surat Masuk
              </button>
            </div>
          ` : `
            <div style="margin-top:0.3rem;">
              <span style="font-size:0.68rem; color:#64748B; background:#F1F5F9; padding:0.15rem 0.4rem; border-radius:3px;">Tanpa Berkas Surat (Laporan Langsung)</span>
            </div>
          `}
        </td>
        <td style="font-size:0.8rem;">${escapeHtml(r.location || '-')}</td>
        <td>${disposisiHtml}</td>
        <td>${statusBadge}</td>
        <td>${balasanHtml}</td>
        <td style="text-align:center;">
          ${isSuperAdmin ? `
            <div style="display:flex; flex-direction:column; gap:0.35rem; align-items:center;">
              <button type="button" 
                onclick="toggleAccSingle('${escapeHtml(r.ticket)}')" 
                class="btn-sm" 
                style="padding:0.3rem 0.65rem; font-size:0.75rem; font-weight:700; border-radius:4px; cursor:pointer; width:100%; ${isApproved ? 'background:#DC2626; color:#fff; border:none;' : 'background:#059669; color:#fff; border:none;'}"
                title="${isApproved ? 'Batalkan status ACC' : 'Setujui / ACC Laporan Ini'}">
                ${isApproved ? '✕ Batalkan ACC' : '✓ ACC Laporan'}
              </button>
              <select onchange="updatePublicReportStatus('${escapeHtml(r.ticket)}', this.value)" class="form-control" style="font-size:0.72rem; padding:0.25rem 0.4rem; border-color:#CBD5E1;">
                <option value="Menunggu Verifikasi Dinas" ${r.status === 'Menunggu Verifikasi Dinas' ? 'selected' : ''}>Menunggu</option>
                <option value="Sedang Ditindaklanjuti" ${r.status === 'Sedang Ditindaklanjuti' ? 'selected' : ''}>Tindaklanjuti Bidang</option>
                <option value="Selesai Ditangani" ${isApproved ? 'selected' : ''}>Selesai (ACC)</option>
              </select>
            </div>
          ` : (isBidang ? `
            <div style="display:flex; flex-direction:column; gap:0.3rem; align-items:center;">
              <button type="button" 
                onclick="updatePublicReportStatus('${escapeHtml(r.ticket)}', 'Sedang Ditindaklanjuti')" 
                class="btn-sm" 
                style="background:#0284C7; color:#fff; border:none; padding:0.25rem 0.5rem; font-size:0.72rem; border-radius:4px; font-weight:700; cursor:pointer;">
                🛠️ Tindak Lanjut Bidang
              </button>
              <span style="font-size:0.7rem; color:#64748B;">Bidang Pelaksana</span>
            </div>
          ` : `
            <span style="font-size:0.75rem; color:#94A3B8; font-weight:600;">Sakres (Penyusun Surat)</span>
          `)}
        </td>
      </tr>
    `;
  }).join('');
}

// Modal dan Pengaturan Deadline Laporan
window.openModalDeadline = function (ticket) {
  const reports = Storage.getPublicReports();
  const r = reports.find(item => item.ticket === ticket);
  if (!r) return;

  const modal = document.getElementById('modalSetDeadline');
  const ticketInput = document.getElementById('deadlineTicket');
  const ticketDisplay = document.getElementById('deadlineTicketDisplay');
  const reporterDisplay = document.getElementById('deadlineReporterDisplay');
  const dateDisplay = document.getElementById('deadlineReportDateDisplay');
  const inputDate = document.getElementById('inputDeadlineDate');
  const inputNotes = document.getElementById('inputDeadlineNotes');

  if (ticketInput) ticketInput.value = r.ticket;
  if (ticketDisplay) ticketDisplay.textContent = r.ticket;
  if (reporterDisplay) reporterDisplay.textContent = r.reporterName;
  if (dateDisplay) dateDisplay.textContent = r.date || '-';

  if (inputDate) {
    if (r.deadline) {
      inputDate.value = r.deadline.slice(0, 16);
    } else {
      // Default: 3 hari dari sekarang pukul 16:00
      const d = new Date();
      d.setDate(d.getDate() + 3);
      d.setHours(16, 0, 0, 0);
      const pad = (n) => String(n).padStart(2, '0');
      inputDate.value = `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
    }
  }

  if (inputNotes) inputNotes.value = r.deadlineNotes || '';

  if (modal) modal.classList.add('active');
};

window.closeModalDeadline = function () {
  const modal = document.getElementById('modalSetDeadline');
  if (modal) modal.classList.remove('active');
};

window.setDeadlinePreset = function (days, noteText = '') {
  const inputDate = document.getElementById('inputDeadlineDate');
  const inputNotes = document.getElementById('inputDeadlineNotes');
  if (!inputDate) return;
  const d = new Date();
  d.setDate(d.getDate() + days);
  if (days === 1) {
    // 24 jam tepat dari sekarang
    d.setTime(new Date().getTime() + 24 * 3600 * 1000);
  } else {
    d.setHours(16, 0, 0, 0);
  }
  const pad = (n) => String(n).padStart(2, '0');
  inputDate.value = `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
  if (inputNotes && noteText) {
    inputNotes.value = noteText;
  }
};

window.handleSaveDeadline = function (e) {
  e.preventDefault();
  const ticket = document.getElementById('deadlineTicket').value;
  const deadlineVal = document.getElementById('inputDeadlineDate').value;
  const notesVal = document.getElementById('inputDeadlineNotes').value;

  if (!ticket || !deadlineVal) {
    showToast('Validasi', 'Silakan pilih tanggal dan jam deadline.', 'error');
    return;
  }

  const reports = Storage.getPublicReports();
  const idx = reports.findIndex(item => item.ticket === ticket);
  if (idx !== -1) {
    reports[idx].deadline = deadlineVal;
    reports[idx].deadlineNotes = notesVal;
    localStorage.setItem('pu_public_reports', JSON.stringify(reports));
    syncReportToCloud(reports[idx]);

    showToast('Deadline Disimpan', `Target batas waktu untuk tiket ${ticket} berhasil diperbarui.`, 'success');
    closeModalDeadline();
    renderInboxPublicTable();
  }
};

// ==========================================
// MODUL BUKU AGENDA SURAT MASUK & KELUAR 2026 (SESUAI SPREADSHEET SCREENSHOT)
// ==========================================
const NAMA_BULAN_AGENDA = [
  'Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni',
  'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'
];

// Data Master Base Bulanan (Persis Google Sheet Screenshot Rekap BBWS Cimancis 2026)
const BASE_REKAP_BULANAN = [
  { bulan: 'Januari', ceklis: 100, surat: 146 },
  { bulan: 'Februari', ceklis: 62, surat: 171 },
  { bulan: 'Maret', ceklis: 32, surat: 87 },
  { bulan: 'April', ceklis: 80, surat: 197 },
  { bulan: 'Mei', ceklis: 32, surat: 112 },
  { bulan: 'Juni', ceklis: 63, surat: 141 },
  { bulan: 'Juli', ceklis: 45, surat: 151 },
  { bulan: 'Agustus', ceklis: 40, surat: 138 },
  { bulan: 'September', ceklis: 47, surat: 170 },
  { bulan: 'Oktober', ceklis: 68, surat: 194 },
  { bulan: 'November', ceklis: 11, surat: 81 },
  { bulan: 'Desember', ceklis: 0, surat: 0 }
];

window.switchAgendaTab = function (tab) {
  const btnMon = document.getElementById('btnTabRekapBulan');
  const btnDaf = document.getElementById('btnTabDaftarSurat');
  const conMon = document.getElementById('agendaContentMonitor');
  const conDaf = document.getElementById('agendaContentDaftar');

  if (tab === 'monitor') {
    if (btnMon) { btnMon.className = 'btn-sm btn-primary'; }
    if (btnDaf) { btnDaf.className = 'btn-sm btn-secondary'; }
    if (conMon) conMon.style.display = 'block';
    if (conDaf) conDaf.style.display = 'none';
    renderMonitorAgendaSurat();
  } else {
    if (btnMon) { btnMon.className = 'btn-sm btn-secondary'; }
    if (btnDaf) { btnDaf.className = 'btn-sm btn-primary'; }
    if (conMon) conMon.style.display = 'none';
    if (conDaf) conDaf.style.display = 'block';
    renderDaftarAgendaSurat();
  }
};

window.renderMonitorAgendaSurat = function () {
  const tbody = document.getElementById('agendaTableBodyBulan');
  if (!tbody) return;

  // Gabungkan data laporan tamu publik realtime yang masuk ke bulan November 2026
  const publicReports = Storage.getPublicReports();
  const additionalNovSurat = publicReports.length;
  const additionalNovCeklis = publicReports.filter(r => r.status === 'Selesai Ditangani' || (r.replyLetter && r.replyLetter.date)).length;

  let totalCeklis = 0;
  let totalSurat = 0;

  const rowsHtml = BASE_REKAP_BULANAN.map((item) => {
    let curCeklis = item.ceklis;
    let curSurat = item.surat;

    // Tambah realtime dari laporan tamu jika bulan November
    if (item.bulan === 'November') {
      curCeklis += additionalNovCeklis;
      curSurat += additionalNovSurat;
    }

    const selisih = curSurat - curCeklis;
    totalCeklis += curCeklis;
    totalSurat += curSurat;

    const ratio = curSurat > 0 ? ((curCeklis / curSurat) * 100).toFixed(2).replace('.', ',') + '%' : '0,00%';

    const isCurrentMonth = item.bulan === 'November';

    return `
      <tr style="${isCurrentMonth ? 'background:#EFF6FF; font-weight:700;' : ''}">
        <td>
          <div style="font-weight:700; color:#0F294A;">${item.bulan} ${isCurrentMonth ? '<span class="badge-role" style="background:#0F294A; color:#FABE2C; font-size:0.65rem; margin-left:4px;">Live Realtime</span>' : ''}</div>
        </td>
        <td style="text-align:center; font-weight:700; color:#059669;">${curCeklis}</td>
        <td style="text-align:center; font-weight:700; color:#0F294A;">${curSurat}</td>
        <td style="text-align:center; font-weight:700; color:#DC2626;">${selisih >= 0 ? selisih : 0}</td>
        <td style="text-align:center; font-weight:700; color:#1E3A8A;">${ratio}</td>
      </tr>
    `;
  }).join('');

  tbody.innerHTML = rowsHtml;

  const totalSelisih = totalSurat - totalCeklis;
  const grandRatio = totalSurat > 0 ? ((totalCeklis / totalSurat) * 100).toFixed(2).replace('.', ',') : '36,52';

  // Perbarui Kartu Ringkasan Atas
  const elTotSurat = document.getElementById('agendaTotalSurat');
  const elTotCeklis = document.getElementById('agendaTotalCeklis');
  const elTotSelisih = document.getElementById('agendaTotalSelisih');
  const elIndex = document.getElementById('agendaIndexDisplay');

  if (elTotSurat) elTotSurat.textContent = totalSurat.toLocaleString('id-ID');
  if (elTotCeklis) elTotCeklis.textContent = totalCeklis.toLocaleString('id-ID');
  if (elTotSelisih) elTotSelisih.textContent = totalSelisih.toLocaleString('id-ID');
  if (elIndex) elIndex.textContent = grandRatio + '%';

  // Perbarui Footer Tabel
  const fCeklis = document.getElementById('footerCeklis');
  const fSurat = document.getElementById('footerSurat');
  const fSelisih = document.getElementById('footerSelisih');
  const fRatio = document.getElementById('footerRatio');

  if (fCeklis) fCeklis.textContent = totalCeklis;
  if (fSurat) fSurat.textContent = totalSurat;
  if (fSelisih) fSelisih.textContent = totalSelisih;
  if (fRatio) fRatio.textContent = grandRatio + '%';
};

window.renderDaftarAgendaSurat = function () {
  const tbody = document.getElementById('agendaTableBodyDetail');
  if (!tbody) return;

  const filterTipe = document.getElementById('filterTipeSuratAgenda') ? document.getElementById('filterTipeSuratAgenda').value : '';
  const search = document.getElementById('searchSuratAgenda') ? document.getElementById('searchSuratAgenda').value.trim().toLowerCase() : '';

  let list = Storage.getAgendaSurat();

  if (filterTipe) {
    list = list.filter(item => item.tipe === filterTipe);
  }
  if (search) {
    list = list.filter(item =>
      String(item.noUrut || '').toLowerCase().includes(search) ||
      (item.noSurat || '').toLowerCase().includes(search) ||
      (item.asalTujuan || '').toLowerCase().includes(search) ||
      (item.perihal || '').toLowerCase().includes(search) ||
      (item.disposisi || '').toLowerCase().includes(search) ||
      (item.tindakLanjut || '').toLowerCase().includes(search)
    );
  }

  const countDisplay = document.getElementById('countDaftarAgendaDisplay');
  if (countDisplay) countDisplay.textContent = `Menampilkan ${list.length} surat tercatat`;

  if (list.length === 0) {
    tbody.innerHTML = `<tr><td colspan="8" style="text-align:center; padding:2rem; color:#64748B;">Tidak ada berkas surat agenda yang cocok.</td></tr>`;
    return;
  }

  tbody.innerHTML = list.map((item, idx) => {
    const isMasuk = item.tipe === 'Masuk';
    const viaBadge = item.masukVia ? `<span style="font-size:0.72rem; color:#475569;">Via: ${escapeHtml(item.masukVia)}${item.kontak ? ' • ' + escapeHtml(item.kontak) : ''}</span>` : '';
    const disposisiInfo = item.disposisi ? `<div style="font-size:0.74rem; color:#1E3A8A; margin-top:3px;"><strong>Disposisi:</strong> ${escapeHtml(item.disposisi)}</div>` : '';
    const tlInfo = item.tindakLanjut ? `<div style="font-size:0.74rem; color:#047857; margin-top:2px;"><strong>Tindak Lanjut:</strong> ${escapeHtml(item.tindakLanjut)}</div>` : '';
    return `
      <tr>
        <td style="text-align:center; font-weight:700; color:#64748B;">${item.noUrut || (idx + 1)}</td>
        <td>
          <span class="badge-role" style="${isMasuk ? 'background:#EFF6FF; color:#1D4ED8; border:1px solid #93C5FD;' : 'background:#FEF3C7; color:#92400E; border:1px solid #FCD34D;'} font-weight:700; font-size:0.75rem;">
            ${isMasuk ? '📥 Surat Masuk' : '📤 Surat Keluar'}
          </span>
        </td>
        <td><strong style="font-family:monospace; color:#0F294A;">${escapeHtml(item.noSurat)}</strong></td>
        <td>
          <span style="font-size:0.8rem; color:#475569;">${escapeHtml(item.tanggal)}</span>
          ${item.durasiHari ? `<div style="font-size:0.7rem; color:#64748B;">${escapeHtml(String(item.durasiHari))} hari</div>` : ''}
        </td>
        <td>
          <div style="font-weight:700; color:#0F294A;">${escapeHtml(item.asalTujuan)}</div>
          ${viaBadge}
        </td>
        <td style="max-width:290px;">
          <div style="font-weight:600; font-size:0.82rem; color:#1E293B;">${escapeHtml(item.perihal)}</div>
          ${disposisiInfo}
          ${tlInfo}
        </td>
        <td style="text-align:center;">
          <button type="button" onclick="toggleCeklisAgenda('${escapeHtml(item.id)}')" 
            class="btn-sm" 
            style="cursor:pointer; border-radius:4px; font-weight:800; font-size:0.72rem; padding:0.25rem 0.55rem; ${item.ceklis ? 'background:#DCFCE7; color:#166534; border:1px solid #86EFAC;' : 'background:#FEF2F2; color:#991B1B; border:1px solid #FCA5A5;'}"
            title="Klik untuk mengubah status ceklis/ACC surat">
            ${item.ceklis ? '✓ Ceklis ACC' : '✕ Pending'}
          </button>
        </td>
        <td style="text-align:center;">
          <button type="button" onclick="hapusSuratAgenda('${escapeHtml(item.id)}')" 
            class="btn-opsi btn-hapus" style="font-size:0.7rem; padding:2px 6px;">
            Hapus
          </button>
        </td>
      </tr>
    `;
  }).join('');
};

window.openModalCatatSuratManual = function () {
  const modal = document.getElementById('modalCatatSuratAgenda');
  const tglInput = document.getElementById('agendaTanggalSurat');
  if (tglInput && !tglInput.value) {
    const now = new Date();
    const pad = (n) => String(n).padStart(2, '0');
    tglInput.value = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
  }
  if (modal) modal.classList.add('active');
};

window.closeModalCatatSuratManual = function () {
  const modal = document.getElementById('modalCatatSuratAgenda');
  if (modal) modal.classList.remove('active');
};

window.handleSaveSuratAgenda = function (e) {
  e.preventDefault();
  const tipe = document.getElementById('agendaTipeSurat').value;
  const tanggal = document.getElementById('agendaTanggalSurat').value;
  const noSurat = document.getElementById('agendaNomorSurat').value.trim();
  const asalTujuan = document.getElementById('agendaAsalTujuan').value.trim();
  const perihal = document.getElementById('agendaPerihal').value.trim();
  const ceklisEl = document.querySelector('input[name="agendaCeklisRadio"]:checked');
  const ceklis = ceklisEl ? (ceklisEl.value === 'true') : true;

  if (!noSurat || !asalTujuan || !perihal || !tanggal) {
    showToast('Validasi', 'Mohon lengkapi seluruh kolom formulir agenda surat.', 'error');
    return;
  }

  const d = new Date(tanggal);
  const bulanNama = NAMA_BULAN_AGENDA[d.getMonth()] || 'November';
  const nextUrut = Storage.getNextAgendaUrut();

  const newItem = {
    id: 'AGD-' + nextUrut,
    noUrut: nextUrut,
    tipe,
    tanggal,
    noSurat,
    asalTujuan,
    perihal,
    ceklis,
    bulan: bulanNama
  };

  const list = Storage.getAgendaSurat();
  list.unshift(newItem);
  Storage.saveAgendaSurat(list);

  showToast('Tercatat di Agenda', `Surat No. Urut #${nextUrut} (${noSurat}) berhasil disimpan ke Buku Agenda Surat ${tipe}.`, 'success');
  closeModalCatatSuratManual();
  document.getElementById('formCatatSuratAgenda').reset();
  renderDaftarAgendaSurat();
  renderMonitorAgendaSurat();
};

window.toggleCeklisAgenda = function (id) {
  const list = Storage.getAgendaSurat();
  const idx = list.findIndex(item => item.id === id);
  if (idx !== -1) {
    list[idx].ceklis = !list[idx].ceklis;
    Storage.saveAgendaSurat(list);
    renderDaftarAgendaSurat();
    renderMonitorAgendaSurat();
    showToast('Status Diperbarui', `Status Ceklis surat berhasil diubah menjadi ${list[idx].ceklis ? 'Selesai (ACC)' : 'Pending'}.`, 'info');
  }
};

window.hapusSuratAgenda = function (id) {
  if (confirm('Hapus pencatatan surat ini dari buku agenda?')) {
    let list = Storage.getAgendaSurat();
    list = list.filter(item => item.id !== id);
    Storage.saveAgendaSurat(list);
    renderDaftarAgendaSurat();
    renderMonitorAgendaSurat();
    showToast('Terhapus', 'Catatan agenda surat telah dihapus.', 'info');
  }
};

window.exportAgendaSuratCsv = function () {
  const list = Storage.getAgendaSurat();
  if (list.length === 0) {
    showToast('Ekspor Dibatalkan', 'Tidak ada data agenda surat untuk diunduh.', 'error');
    return;
  }
  let csv = '\uFEFF';
  csv += '"No","Jenis Surat","Nomor Surat","Tanggal","Pengirim / Tujuan","Perihal","Status Ceklis ACC"\r\n';
  list.forEach((item, idx) => {
    csv += `"${idx + 1}","${item.tipe}","${item.noSurat}","${item.tanggal}","${item.asalTujuan}","${item.perihal}","${item.ceklis ? 'Sudah Ceklis' : 'Pending'}"\r\n`;
  });
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `Buku_Agenda_Surat_PU_2026_${formatCurrentDateTime().replace(/[: ]/g, '_')}.csv`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
};

// Interval Realtime Update: Berjalan tiap 1 detik untuk jam realtime
setInterval(() => {
  const clockNodes = document.querySelectorAll('.realtime-clock-live');
  if (clockNodes.length > 0) {
    const currentStr = formatTanggalLengkap(formatCurrentDateTime(true));
    clockNodes.forEach(node => {
      node.textContent = currentStr;
    });
  }
}, 1000);

// Interval Realtime Update Deadline Countdown (tiap 10 detik re-render status)
setInterval(() => {
  const inboxPage = document.getElementById('pageInboxPublic');
  if (inboxPage && inboxPage.classList.contains('active')) {
    renderInboxPublicTable();
  }
}, 10000);

let uploadedFileSuratBase64 = null;
let uploadedFileSuratName = '';

window.toggleMetodeBalasan = function (val) {
  const rowMeta = document.getElementById('rowMetaSuratResmi');
  const areaKetik = document.getElementById('areaKetikNaskah');
  const areaUpload = document.getElementById('areaUploadDokumen');
  const txtIsi = document.getElementById('sakresIsiSurat');
  const inputNoSurat = document.getElementById('sakresNomorSurat');
  const inputPejabat = document.getElementById('sakresPejabat');

  if (val === 'upload') {
    // Jika upload file surat: tampilkan input nomor surat & pejabat resmi
    if (rowMeta) rowMeta.style.display = 'grid';
    if (inputNoSurat) inputNoSurat.required = true;
    if (inputPejabat) inputPejabat.required = true;
    if (areaKetik) areaKetik.style.display = 'none';
    if (areaUpload) areaUpload.style.display = 'block';
    if (txtIsi) txtIsi.required = false;
  } else {
    // Jika ketik naskah resmi: sembunyikan nomor surat & pejabat (tidak perlu diisi)
    if (rowMeta) rowMeta.style.display = 'none';
    if (inputNoSurat) inputNoSurat.required = false;
    if (inputPejabat) inputPejabat.required = false;
    if (areaKetik) areaKetik.style.display = 'block';
    if (areaUpload) areaUpload.style.display = 'none';
    if (txtIsi) txtIsi.required = true;
  }
};

window.handleFileSuratChange = function (input) {
  const file = input.files[0];
  if (!file) return;
  uploadedFileSuratName = file.name;
  const reader = new FileReader();
  reader.onload = function (e) {
    uploadedFileSuratBase64 = e.target.result;
    const info = document.getElementById('fileUploadInfo');
    const nameDisplay = document.getElementById('fileNameDisplay');
    if (info && nameDisplay) {
      nameDisplay.textContent = file.name + ' (' + Math.round(file.size / 1024) + ' KB)';
      info.style.display = 'block';
    }
  };
  reader.readAsDataURL(file);
};

// Buka Modal Penerbitan Surat Balasan (Bidang / Sakres)
window.openModalSakres = function (ticket) {
  const reports = Storage.getPublicReports();
  const target = reports.find(r => r.ticket === ticket);
  if (!target) return;

  const modal = document.getElementById('modalBalasanSakres');
  if (!modal) return;

  document.getElementById('sakresTargetTicket').value = target.ticket;
  document.getElementById('sakresDisplayTicket').textContent = target.ticket;
  document.getElementById('sakresDisplayReporter').textContent = target.reporterName;
  document.getElementById('sakresDisplayAgency').textContent = target.originAgency || '-';
  document.getElementById('sakresDisplaySubject').textContent = target.subject;

  // Reset upload state
  uploadedFileSuratBase64 = null;
  uploadedFileSuratName = '';
  const fileInput = document.getElementById('sakresFileSurat');
  if (fileInput) fileInput.value = '';
  const fileInfo = document.getElementById('fileUploadInfo');
  if (fileInfo) fileInfo.style.display = 'none';
  const radioKetik = document.querySelector('input[name="metodeBalasan"][value="ketik"]');
  if (radioKetik) radioKetik.checked = true;
  toggleMetodeBalasan('ketik');

  // Nilai bawaan jika belum ada balasan
  const d = new Date();
  const pad = (n) => String(n).padStart(2, '0');
  const romanMonths = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII'];
  const roman = romanMonths[d.getMonth()];
  const randomNo = Math.floor(100 + Math.random() * 900);

  const unitUser = currentUser ? (currentUser.unit || currentUser.role) : 'Sekretariat / Sakres';
  const singkatanUnit = (currentUser && currentUser.unit && currentUser.unit.includes('Bina Marga')) ? 'BM' :
    ((currentUser && currentUser.unit && currentUser.unit.includes('Sumber Daya Air')) ? 'SDA' :
      ((currentUser && currentUser.unit && currentUser.unit.includes('Cipta Karya')) ? 'CK' : 'PU'));

  document.getElementById('sakresNomorSurat').value = target.replyLetter ? target.replyLetter.letterNo : `${randomNo}/PU-${singkatanUnit}/${roman}/${d.getFullYear()}`;
  document.getElementById('sakresPejabat').value = target.replyLetter ? target.replyLetter.officialName : (currentUser ? `${currentUser.nama} (${unitUser})` : 'Hj. Ratna Sari, S.Kom., M.M.');
  document.getElementById('sakresPerihalSurat').value = target.replyLetter ? target.replyLetter.subject : `Tanggapan Atas Laporan Infrastruktur: ${target.subject}`;
  document.getElementById('sakresIsiSurat').value = target.replyLetter ? target.replyLetter.content : `Menindaklanjuti pengaduan/laporan yang Saudara sampaikan melalui Portal PU dengan Nomor Registrasi ${target.ticket} mengenai "${target.subject}" pada lokasi "${target.location || '-'}", bersama ini kami dari ${unitUser} menyampaikan bahwa laporan telah diteliti dan diverifikasi teknis untuk penanganan prioritas.\n\nDemikian surat balasan ini kami sampaikan, atas perhatian dan laporan Saudara kami ucapkan terima kasih.`;

  modal.classList.add('active');
};

window.closeModalSakres = function () {
  const modal = document.getElementById('modalBalasanSakres');
  if (modal) modal.classList.remove('active');
};

// Simpan Surat Balasan (Bisa Upload atau Ketik Naskah)
window.handleSimpanSuratBalasan = function (e) {
  e.preventDefault();
  const ticket = document.getElementById('sakresTargetTicket').value;
  const metode = document.querySelector('input[name="metodeBalasan"]:checked') ? document.querySelector('input[name="metodeBalasan"]:checked').value : 'ketik';

  const perihal = document.getElementById('sakresPerihalSurat').value.trim();
  const isi = document.getElementById('sakresIsiSurat').value.trim();

  // Untuk naskah resmi, nomor surat dan pejabat tidak perlu diisi (dibuat ringkas)
  let nomorSurat = document.getElementById('sakresNomorSurat').value.trim();
  let pejabat = document.getElementById('sakresPejabat').value.trim();

  if (metode === 'ketik') {
    if (!nomorSurat) nomorSurat = '-';
    if (!pejabat) pejabat = currentUser ? `${currentUser.nama} (${currentUser.unit || 'PU'})` : 'PU Pekerjaan Umum';
  }

  if (metode === 'upload' && !uploadedFileSuratBase64) {
    showToast('Validasi', 'Silakan pilih berkas file surat balasan yang hendak diunggah.', 'error');
    return;
  }
  if (metode === 'upload' && (!nomorSurat || nomorSurat === '-')) {
    showToast('Validasi', 'Harap isi Nomor Surat Dinas Resmi untuk dokumen yang diunggah.', 'error');
    return;
  }
  if (metode === 'ketik' && !isi) {
    showToast('Validasi', 'Silakan tulis isi dokumen tanggapan / naskah balasan.', 'error');
    return;
  }

  const reports = Storage.getPublicReports();
  const target = reports.find(r => r.ticket === ticket);
  if (!target) return;

  const nowStr = formatCurrentDateTime(false);
  const verificationData = encodeURIComponent(`PU REPUBLIK INDONESIA | No. Surat: ${nomorSurat} | Tiket: ${ticket} | Pengirim: ${pejabat} | Perihal: ${perihal} | Status: Resmi Terverifikasi PUSDATIN`);
  const qrUrl = `https://api.qrserver.com/v1/create-qr-code/?size=180x180&data=${verificationData}`;

  target.replyLetter = {
    letterNo: nomorSurat,
    officialName: pejabat,
    officialRole: (currentUser ? currentUser.unit : 'Bidang / Seker PU'),
    date: nowStr,
    subject: perihal,
    content: metode === 'upload' ? `[Dokumen Terlampir]: Berkas surat balasan resmi telah diunggah oleh ${pejabat}` : isi,
    method: metode,
    fileAttachment: uploadedFileSuratBase64,
    fileName: uploadedFileSuratName,
    barcodeUrl: qrUrl
  };

  target.status = 'Selesai Ditangani';
  localStorage.setItem('pu_public_reports', JSON.stringify(reports));

  Storage.addAuditLog(
    currentUser ? currentUser.id : 'ADMIN',
    currentUser ? currentUser.nama : 'Petugas',
    currentUser ? currentUser.role : 'Bidang/Sakres',
    'Penerbitan Surat Balasan PU',
    `Menerbitkan Surat Balasan No. ${nomorSurat} (${metode === 'upload' ? 'Upload Berkas' : 'Ketik Naskah'}) untuk Tiket ${ticket}`,
    currentUser ? currentUser.unit : 'PU'
  );

  closeModalSakres();
  showToast('Surat Balasan Diterbitkan', `Surat balasan untuk tiket ${ticket} berhasil diterbitkan (${metode === 'upload' ? 'Berkas Diunggah' : 'Naskah Digital'}).`, 'success');
  renderInboxPublicPage();
  updateInboxBadge();
};

// Lihat Dokumen Surat Balasan PDF & QR Code di Layar
window.lihatSuratBalasan = function (ticket) {
  const reports = Storage.getPublicReports();
  const target = reports.find(r => r.ticket === ticket);
  if (!target || !target.replyLetter) {
    showToast('Belum Ada Balasan', 'Surat balasan resmi belum diterbitkan untuk tiket ini.', 'info');
    return;
  }

  const letter = target.replyLetter;
  const container = document.getElementById('contentSuratPdfPreview');
  if (!container) return;

  const isUploaded = letter.method === 'upload' && letter.fileAttachment;

  container.innerHTML = `
    <div style="background:#fff; border:2px solid #153E75; border-radius:8px; padding:1.5rem; font-family:'Times New Roman', serif; color:#000; box-shadow:0 4px 15px rgba(0,0,0,0.1);">
      
      <!-- Kop Surat Resmi PU -->
      <div style="display:flex; align-items:center; gap:1rem; border-bottom:3px double #000; padding-bottom:0.75rem; margin-bottom:1.25rem;">
        <img src="logo-pu.webp" alt="Logo PU" style="width:52px; height:52px; object-fit:contain; border-radius:4px;">
        <div style="text-align:center; flex:1;">
          <div style="font-size:1.05rem; font-weight:800; text-transform:uppercase; letter-spacing:0.5px;">PU PEKERJAAN UMUM REPUBLIK INDONESIA</div>
          <div style="font-size:0.85rem; font-weight:700;">${escapeHtml(letter.officialRole || 'SEKRETARIAT &amp; BIDANG TEKNIS PU')}</div>
          <div style="font-size:0.72rem; font-family:sans-serif; color:#333; margin-top:2px;">Jl. Pattimura No. 20, Kebayoran Baru, Jakarta Selatan 12110 &bull; Telp. (021) 722844</div>
        </div>
      </div>

      <!-- Nomor Surat & Tanggal -->
      <div style="display:flex; justify-content:space-between; font-size:0.85rem; margin-bottom:1rem; font-family:sans-serif;">
        <div>
          ${letter.letterNo && letter.letterNo !== '-' ? `<div>Nomor &nbsp; &nbsp;: <strong>${escapeHtml(letter.letterNo)}</strong></div>` : ''}
          <div>Sifat &nbsp; &nbsp; &nbsp;: Penting / Resmi</div>
          <div>Lampiran : ${isUploaded ? '1 (Satu) Berkas Dokumen Terlampir' : '1 (Satu) Berkas Lembar Pengaduan'}</div>
          <div>Perihal &nbsp; : <strong>${escapeHtml(letter.subject)}</strong></div>
        </div>
        <div style="text-align:right;">
          <div>Jakarta, ${escapeHtml(letter.date ? letter.date.slice(0, 10) : '-')}</div>
          <div style="font-size:0.75rem; color:#153E75; font-weight:700; margin-top:0.25rem;">Tiket: ${escapeHtml(target.ticket)}</div>
        </div>
      </div>

      <!-- Tujuan Surat -->
      <div style="margin-bottom:1.25rem; font-size:0.85rem; font-family:sans-serif;">
        <div>Kepada Yth.</div>
        <div style="font-weight:700;">${escapeHtml(target.reporterName)}</div>
        <div>${escapeHtml(target.originAgency || 'Masyarakat / Tamu')}</div>
        <div>Di Tempat</div>
      </div>

      <!-- Isi / Lampiran Surat -->
      ${isUploaded ? `
        <div style="background:#F0F7FF; border:1px solid #BFDBFE; border-radius:8px; padding:1.25rem; margin-bottom:1.5rem; text-align:center; font-family:sans-serif;">
          <div style="font-size:1.5rem; margin-bottom:0.25rem;">📄</div>
          <div style="font-weight:700; font-size:0.95rem; color:#1E3A8A;">Berkas Dokumen Balasan Resmi Telah Diunggah</div>
          <div style="font-size:0.8rem; color:#475569; margin:0.25rem 0 0.85rem 0;">Nama Berkas: <strong>${escapeHtml(letter.fileName || 'Dokumen_Surat_Balasan.pdf')}</strong></div>
          <a href="${letter.fileAttachment}" download="${escapeHtml(letter.fileName || 'Surat_Balasan_PU.pdf')}" 
            style="display:inline-flex; align-items:center; gap:0.4rem; background:#153E75; color:#fff; text-decoration:none; padding:0.5rem 1.25rem; border-radius:6px; font-weight:700; font-size:0.85rem;">
            ⬇️ Unduh / Buka Dokumen Balasan Asli
          </a>
        </div>
      ` : `
        <div style="font-size:0.95rem; line-height:1.6; text-align:justify; margin-bottom:1.5rem; white-space:pre-line;">
          ${escapeHtml(letter.content)}
        </div>
      `}

      <!-- Footer Tanda Tangan & QR Barcode PDF Sah -->
      <div style="display:flex; justify-content:space-between; align-items:flex-end; border-top:1px dashed #CBD5E1; padding-top:1rem; margin-top:1rem;">
        <div style="text-align:center; font-family:sans-serif;">
          <div style="font-size:0.7rem; color:#64748B; font-weight:700; margin-bottom:4px;">BARCODE VERIFIKASI PUSDATIN</div>
          <img src="${letter.barcodeUrl}" alt="QR Verifikasi" style="width:110px; height:110px; border:1px solid #CBD5E1; padding:3px; background:#fff; border-radius:6px; display:block; margin:0 auto;">
          <div style="font-size:0.65rem; color:#059669; font-weight:700; margin-top:3px;">✓ Dokumen Sah &amp; Terverifikasi</div>
        </div>
        <div style="text-align:center; font-family:sans-serif; min-width:200px;">
          <div style="font-size:0.78rem; font-weight:700; color:#333;">PU (PEKERJAAN UMUM) RI</div>
          <div style="font-size:0.72rem; color:#64748B; margin-bottom:2.5rem;">${escapeHtml(letter.officialRole || 'Pejabat Penandatangan')}</div>
          <div style="font-weight:800; font-size:0.85rem; border-bottom:1px solid #000; display:inline-block; padding-bottom:1px;">${escapeHtml(letter.officialName)}</div>
          <div style="font-size:0.7rem; color:#475569;">NIP. 19850412 201001 2 008</div>
        </div>
      </div>

    </div>
  `;

  const modal = document.getElementById('modalLihatSuratBalasan');
  if (modal) modal.classList.add('active');
};

window.closeModalLihatSurat = function () {
  const modal = document.getElementById('modalLihatSuratBalasan');
  if (modal) modal.classList.remove('active');
};

window.cetakSuratBalasan = function () {
  window.print();
};

// Modal Pratinjau Berkas Data Surat Masuk Tamu untuk Admin
window.bukaModalDataSuratMasukAdmin = function (ticket) {
  const reports = Storage.getPublicReports();
  const target = reports.find(r => r.ticket === ticket);
  if (!target) return;

  const data = target.letterData || {
    tglDiterima: target.date + ' WIB',
    tglSurat: target.date.slice(0, 10),
    noSurat: target.ticket,
    pengirim: `${target.reporterName} (${target.originAgency || '-'})`,
    perihal: target.subject,
    masukVia: target.serviceType || 'Portal Online Tamu',
    kontak: `${target.contact || '-'} / ${target.email || '-'}`
  };

  const container = document.getElementById('kontenLihatSuratBalasan');
  if (!container) return;

  container.innerHTML = `
    <div style="padding:1rem;">
      <div style="background:#0F294A; color:#fff; padding:0.75rem 1rem; border-radius:8px 8px 0 0; display:flex; justify-content:space-between; align-items:center;">
        <div>
          <span style="font-size:0.75rem; color:#FABE2C; font-weight:800; text-transform:uppercase;">BERKAS RESMI PERSURATAN TAMU</span>
          <h4 style="margin:2px 0 0 0; color:#fff; font-size:1.1rem;">Lembar Tanda Terima Surat Masuk</h4>
        </div>
        <span style="font-family:monospace; font-weight:800; background:rgba(255,255,255,0.15); padding:0.25rem 0.6rem; border-radius:4px;">
          ${escapeHtml(target.ticket)}
        </span>
      </div>

      <table style="width:100%; border-collapse:collapse; font-size:0.85rem; border:1px solid #CBD5E1; text-align:left;">
        <tbody>
          <tr style="border-bottom:1px solid #E2E8F0; background:#F8FAFC;">
            <th style="padding:0.65rem 1rem; color:#475569; width:35%;">TANGGAL DITERIMA</th>
            <td style="padding:0.65rem 1rem; font-weight:700; color:#0F294A;">${escapeHtml(data.tglDiterima)}</td>
          </tr>
          <tr style="border-bottom:1px solid #E2E8F0;">
            <th style="padding:0.65rem 1rem; color:#475569;">TANGGAL SURAT</th>
            <td style="padding:0.65rem 1rem; font-weight:600; color:#334155;">${escapeHtml(data.tglSurat)}</td>
          </tr>
          <tr style="border-bottom:1px solid #E2E8F0; background:#F8FAFC;">
            <th style="padding:0.65rem 1rem; color:#475569;">NO SURAT</th>
            <td style="padding:0.65rem 1rem; font-weight:800; color:#0F294A; font-family:monospace;">${escapeHtml(data.noSurat)}</td>
          </tr>
          <tr style="border-bottom:1px solid #E2E8F0;">
            <th style="padding:0.65rem 1rem; color:#475569;">PENGIRIM</th>
            <td style="padding:0.65rem 1rem; font-weight:700; color:#0F294A;">${escapeHtml(data.pengirim)}</td>
          </tr>
          <tr style="border-bottom:1px solid #E2E8F0; background:#F8FAFC;">
            <th style="padding:0.65rem 1rem; color:#475569;">PERIHAL</th>
            <td style="padding:0.65rem 1rem; font-weight:700; color:#1E293B;">${escapeHtml(data.perihal)}</td>
          </tr>
          <tr style="border-bottom:1px solid #E2E8F0;">
            <th style="padding:0.65rem 1rem; color:#475569;">METODE PENGIRIMAN</th>
            <td style="padding:0.65rem 1rem; font-weight:700; color:#0284C7;">${escapeHtml(data.masukVia || 'Online')}</td>
          </tr>
          <tr style="border-bottom:1px solid #E2E8F0; background:#F8FAFC;">
            <th style="padding:0.65rem 1rem; color:#475569;">BERKAS LAMPIRAN SURAT</th>
            <td style="padding:0.65rem 1rem;">
              ${data.fileAttachment ? `
                <div style="display:flex; flex-direction:column; gap:0.5rem; align-items:flex-start;">
                  <div style="display:flex; gap:0.5rem; flex-wrap:wrap;">
                    <a href="${data.fileAttachment}" target="_blank" 
                      style="display:inline-flex; align-items:center; gap:0.35rem; background:#0284C7; color:#fff; text-decoration:none; padding:0.4rem 0.85rem; border-radius:5px; font-size:0.78rem; font-weight:700; box-shadow:0 2px 4px rgba(2,132,199,0.3);">
                      👁️ Pratinjau / Buka Berkas
                    </a>
                    <a href="${data.fileAttachment}" download="${escapeHtml(data.fileName || 'Berkas_Surat_Masuk.pdf')}" 
                      style="display:inline-flex; align-items:center; gap:0.35rem; background:#16A34A; color:#fff; text-decoration:none; padding:0.4rem 0.85rem; border-radius:5px; font-size:0.78rem; font-weight:700; box-shadow:0 2px 4px rgba(22,163,74,0.3);">
                      ⬇️ Unduh Berkas (${escapeHtml(data.fileName || 'Lampiran Surat')})
                    </a>
                  </div>
                  ${data.fileAttachment.startsWith('data:image/') ? `
                    <div style="margin-top:0.4rem; max-width:320px; border:1px solid #CBD5E1; border-radius:6px; overflow:hidden;">
                      <img src="${data.fileAttachment}" alt="Pratinjau Surat" style="width:100%; display:block;">
                    </div>
                  ` : ''}
                </div>
              ` : '<span style="color:#64748B; font-weight:normal; font-size:0.8rem;">Tidak melampirkan berkas digital</span>'}
            </td>
          </tr>
          <tr style="background:#F8FAFC;">
            <th style="padding:0.65rem 1rem; color:#475569;">KONTAK / EMAIL PENGIRIM</th>
            <td style="padding:0.65rem 1rem; font-weight:600; color:#334155;">${escapeHtml(data.kontak)}</td>
          </tr>
        </tbody>
      </table>

      <div style="margin-top:1rem; background:#EFF6FF; border:1px solid #BFDBFE; border-radius:6px; padding:0.75rem 1rem; font-size:0.8rem; color:#1E40AF;">
        <strong>Catatan Disposisi:</strong> Laporan ini terverifikasi masuk dengan berkas surat resmi. Super Admin dapat langsung menentukan unit kerja Bidang penanganan teknis melalui tombol disposisi.
      </div>
    </div>
  `;

  const modal = document.getElementById('modalLihatSuratBalasan');
  if (modal) modal.classList.add('active');
};

// Handler Ubah Disposisi Unit oleh Super Admin
window.updatePublicReportDisposisi = function (ticket, newUnit) {
  if (!currentUser || currentUser.role !== ROLES.SUPER_ADMIN) {
    showToast('Akses Ditolak', 'Hanya Super Admin yang berwenang menentukan disposisi unit kerja.', 'error');
    renderInboxPublicPage();
    return;
  }

  const reports = Storage.getPublicReports();
  const target = reports.find(r => r.ticket === ticket);
  if (!target) return;

  const oldUnit = target.targetUnit || target.unit || 'Belum Didisposisi';
  target.targetUnit = newUnit;
  target.unit = newUnit;
  localStorage.setItem('pu_public_reports', JSON.stringify(reports));

  Storage.addAuditLog(
    currentUser.id,
    currentUser.nama,
    currentUser.role,
    'Disposisi Laporan Masuk',
    `Tiket ${ticket} didisposisikan dari "${oldUnit}" ke unit "${newUnit}" oleh Super Admin`,
    newUnit
  );

  showToast('Disposisi Berhasil', `Tiket ${ticket} telah berhasil dialihkan ke ${newUnit}.`, 'success');
  renderInboxPublicPage();
  updateInboxBadge();
};

// Handler Toggle ACC Satuan
window.toggleAccSingle = function (ticket) {
  if (!currentUser || currentUser.role !== ROLES.SUPER_ADMIN) {
    showToast('Akses Ditolak', 'Hanya Super Admin yang berwenang menyetujui (ACC) atau membatalkan laporan.', 'error');
    return;
  }
  const reports = Storage.getPublicReports();
  const target = reports.find(r => r.ticket === ticket);
  if (!target) return;

  const willApprove = !(target.status.includes('Selesai') || target.status.includes('Disetujui'));
  target.status = willApprove ? 'Selesai Ditangani' : 'Menunggu Verifikasi Dinas';
  localStorage.setItem('pu_public_reports', JSON.stringify(reports));
  // Sinkronkan hasil ACC ke Cloud Firebase
  syncReportToCloud(target);

  Storage.addAuditLog(
    currentUser.id,
    currentUser.nama,
    currentUser.role,
    willApprove ? 'ACC Permohonan Publik' : 'Batal ACC Permohonan',
    `Tiket ${ticket} (${target.subject}) ${willApprove ? 'telah di-ACC dan Disetujui' : 'dikembalikan ke status Menunggu Verifikasi'}`,
    currentUser.unit
  );

  showToast(willApprove ? 'Laporan Di-ACC' : 'Status Dibatalkan', `Tiket ${ticket} ${willApprove ? 'berhasil disetujui (ACC).' : 'dikembalikan ke status Menunggu.'}`, willApprove ? 'success' : 'info');
  renderInboxPublicPage();
  updateInboxBadge();
};

// Handler Batch ACC (Setujui Semua yang Dicentang)
function handleBatchApproveInbox() {
  if (!currentUser || currentUser.role !== ROLES.SUPER_ADMIN) {
    showToast('Akses Ditolak', 'Hanya Super Admin yang berwenang melakukan Batch ACC.', 'error');
    return;
  }
  const selectedCheckboxes = document.querySelectorAll('.inbox-checkbox:checked');
  if (selectedCheckboxes.length === 0) {
    showToast('Pilih Laporan', 'Silakan centang minimal 1 laporan yang ingin Anda ACC / Setujui.', 'warning');
    return;
  }

  const selectedTickets = Array.from(selectedCheckboxes).map(cb => cb.value);
  const reports = Storage.getPublicReports();

  let approvedCount = 0;
  reports.forEach(r => {
    if (selectedTickets.includes(r.ticket)) {
      r.status = 'Selesai Ditangani';
      approvedCount++;
    }
  });

  localStorage.setItem('pu_public_reports', JSON.stringify(reports));

  Storage.addAuditLog(
    currentUser.id,
    currentUser.nama,
    currentUser.role,
    'Batch ACC Laporan Masuk',
    `Menyetujui (ACC) sekaligus ${approvedCount} berkas permohonan publik: ${selectedTickets.join(', ')}`,
    currentUser.unit
  );

  showToast('Batch ACC Berhasil', `${approvedCount} laporan berhasil disetujui (ACC) secara bersamaan.`, 'success');
  if (elements.checkAllInbox) elements.checkAllInbox.checked = false;
  renderInboxPublicPage();
  updateInboxBadge();
}

// Ekspor Rekap Laporan Masuk Publik ke File CSV / Excel
function exportInboxPublicCsv() {
  const reports = Storage.getPublicReports();
  if (reports.length === 0) {
    showToast('Ekspor Dibatalkan', 'Tidak ada data laporan masuk yang dapat diunduh.', 'error');
    return;
  }

  let csvContent = '\uFEFF';
  csvContent += '"No. Tiket","Tanggal","Nama Pemohon","No. Handphone","Gender","Email","Asal Instansi","Kategori Pemohon","Jenis Layanan","Perihal","Lokasi","Disposisi Unit","Status Tindak Lanjut","Kesediaan Survei"\r\n';

  reports.forEach(r => {
    const row = [
      `"${(r.ticket || '').replace(/"/g, '""')}"`,
      `"${(r.date || '').replace(/"/g, '""')}"`,
      `"${(r.reporterName || '').replace(/"/g, '""')}"`,
      `"${(r.contact || '').replace(/"/g, '""')}"`,
      `"${(r.gender || '').replace(/"/g, '""')}"`,
      `"${(r.email || '').replace(/"/g, '""')}"`,
      `"${(r.originAgency || '').replace(/"/g, '""')}"`,
      `"${(r.applicantCategory || '').replace(/"/g, '""')}"`,
      `"${(r.serviceType || '').replace(/"/g, '""')}"`,
      `"${(r.subject || '').replace(/"/g, '""')}"`,
      `"${(r.location || '').replace(/"/g, '""')}"`,
      `"${(r.targetUnit || r.unit || '').replace(/"/g, '""')}"`,
      `"${(r.status || '').replace(/"/g, '""')}"`,
      `"${r.surveyConsent ? 'Bersedia' : 'Tidak Bersedia'}"`
    ];
    csvContent += row.join(',') + '\r\n';
  });

  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', `Rekap_Laporan_Publik_PU_${new Date().toISOString().slice(0, 10)}.csv`);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);

  showToast('Unduhan Berhasil', 'Rekapitulasi laporan permohonan publik berhasil diunduh.', 'success');
}

// Update Status Laporan dari Panel Admin / Staf (Dropdown)
window.updatePublicReportStatus = function (ticket, newStatus) {
  if (!currentUser || currentUser.role !== ROLES.SUPER_ADMIN) {
    showToast('Akses Ditolak', 'Hanya Super Admin yang berwenang mengubah status tindak lanjut laporan.', 'error');
    renderInboxPublicPage();
    return;
  }
  const reports = Storage.getPublicReports();
  const target = reports.find(r => r.ticket === ticket);
  if (!target) return;

  target.status = newStatus;
  localStorage.setItem('pu_public_reports', JSON.stringify(reports));
  // Sinkronkan perubahan status ke Cloud Firebase agar tamu di HP langsung melihat status barunya
  syncReportToCloud(target);

  Storage.addAuditLog(
    currentUser.id,
    currentUser.nama,
    currentUser.role,
    'Update Status Laporan Publik',
    `Status tiket ${ticket} (${target.subject}) diubah menjadi "${newStatus}"`,
    currentUser.unit
  );

  showToast('Status Diperbarui', `Status laporan ${ticket} diubah menjadi: ${newStatus}`, 'success');
  renderInboxPublicPage();
  updateInboxBadge();
};

// Handler Pelacakan Tiket
function handleTrackTicket() {
  const query = elements.trackTicketInput ? elements.trackTicketInput.value.trim().toUpperCase() : '';
  if (!query) {
    showToast('Pencarian', 'Silakan masukkan nomor tiket laporan Anda.', 'warning');
    return;
  }

  const reports = Storage.getPublicReports();
  const found = reports.find(r => r.ticket.toUpperCase() === query);

  if (!found) {
    if (elements.trackResultArea) {
      elements.trackResultArea.style.display = 'block';
      elements.trackResultArea.innerHTML = `
        <div style="background:#FEF2F2; border:1px solid #F87171; border-radius:var(--radius-sm); padding:1.25rem; color:#991B1B;">
          <strong>Nomor Tiket "${escapeHtml(query)}" Tidak Ditemukan</strong>
          <p style="font-size:0.85rem; margin-top:0.35rem; color:#B91C1C;">
            Pastikan format nomor tiket benar (Contoh: PU-PUB-1001) atau periksa kembali tanda bukti permohonan Anda.
          </p>
        </div>
      `;
    }
    return;
  }

  showTicketResult(found, false);
}

function showTicketResult(r, isJustSubmitted) {
  if (!elements.trackResultArea) return;
  elements.trackResultArea.style.display = 'block';

  const sInfo = getReportStatusInfo(r.status);

  elements.trackResultArea.innerHTML = `
    <div style="border:2px solid ${sInfo.badgeBorder}; background:#F8FAFC; border-radius:var(--radius-md); padding:1.5rem; margin-top:1rem;">
      ${isJustSubmitted ? `
        <div style="background:#DCFCE7; color:#166534; padding:0.65rem 1rem; border-radius:var(--radius-sm); font-weight:700; font-size:0.88rem; margin-bottom:1rem; display:flex; align-items:center; gap:0.5rem;">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" style="width:18px;height:18px;"><polyline points="20 6 9 17 4 12"></polyline></svg>
          Permohonan / Laporan Berhasil Diterima oleh Sistem dan Langsung Diteruskan ke Admin/Staf PU
        </div>
      ` : ''}
      <div style="display:flex; justify-content:space-between; align-items:flex-start; flex-wrap:wrap; gap:1rem; border-bottom:1px solid var(--border-color); padding-bottom:1rem; margin-bottom:1rem;">
        <div>
          <span style="font-size:0.75rem; text-transform:uppercase; font-weight:700; color:var(--text-muted);">Nomor Tiket Resmi</span>
          <div style="font-size:1.4rem; font-weight:800; color:var(--pu-navy);">${escapeHtml(r.ticket)}</div>
        </div>
        <div style="text-align:right;">
          <span style="font-size:0.75rem; text-transform:uppercase; font-weight:700; color:var(--text-muted);">Status Saat Ini</span>
          <div>${getReportStatusBadge(r.status)}</div>
        </div>
      </div>

      <div style="display:grid; grid-template-columns:repeat(auto-fit, minmax(220px, 1fr)); gap:1rem; margin-bottom:1rem;">
        <div>
          <div style="font-size:0.75rem; color:var(--text-muted); font-weight:600;">Nama Pemohon &amp; Gender</div>
          <div style="font-weight:700; color:var(--text-primary);">${escapeHtml(r.reporterName)} <span style="font-weight:400; color:var(--text-muted);">(${escapeHtml(r.gender || '-')})</span></div>
        </div>
        <div>
          <div style="font-size:0.75rem; color:var(--text-muted); font-weight:600;">Kontak &amp; Email</div>
          <div style="font-weight:600; color:var(--text-primary);">${escapeHtml(r.contact)} &bull; ${escapeHtml(r.email || '-')}</div>
        </div>
        <div>
          <div style="font-size:0.75rem; color:var(--text-muted); font-weight:600;">Asal Instansi</div>
          <div style="font-weight:700; color:var(--pu-navy);">${escapeHtml(r.originAgency || '-')}</div>
        </div>
        <div>
          <div style="font-size:0.75rem; color:var(--text-muted); font-weight:600;">Kategori Pemohon</div>
          <div style="font-weight:600; color:var(--text-primary); font-size:0.85rem;">${escapeHtml(r.applicantCategory || '-')}</div>
        </div>
        <div>
          <div style="font-size:0.75rem; color:var(--text-muted); font-weight:600;">Jenis Layanan Dimohon</div>
          <div style="font-weight:700; color:#0369A1;">${escapeHtml(r.serviceType || '-')}</div>
        </div>
        <div>
          <div style="font-size:0.75rem; color:var(--text-muted); font-weight:600;">Disposisi Petugas Unit</div>
          <div style="font-weight:700; color:var(--pu-navy);">${escapeHtml(r.targetUnit || r.unit || 'Sekretariat Jenderal')}</div>
        </div>
        <div>
          <div style="font-size:0.75rem; color:var(--text-muted); font-weight:600;">Tanggal Pengajuan</div>
          <div style="font-weight:600; color:var(--text-primary);">${escapeHtml(r.date)} WIB</div>
        </div>
        <div>
          <div style="font-size:0.75rem; color:var(--text-muted); font-weight:600;">Kesediaan Koresponden Survei PU</div>
          <div style="font-weight:700; color:${r.surveyConsent ? '#166534' : '#991B1B'};">${r.surveyConsent ? '✓ Bersedia' : '✕ Tidak Bersedia'}</div>
        </div>
      </div>

      <div style="margin-bottom:0.75rem;">
        <div style="font-size:0.75rem; color:var(--text-muted); font-weight:600;">Perihal</div>
        <div style="font-size:1rem; font-weight:700; color:var(--pu-navy);">${escapeHtml(r.subject || '-')}</div>
      </div>

      <div style="margin-bottom:0.75rem;">
        <div style="font-size:0.75rem; color:var(--text-muted); font-weight:600;">Lokasi / Obyek Infrastruktur Terkait</div>
        <div style="font-size:0.9rem; color:var(--text-primary);">${escapeHtml(r.location)}</div>
      </div>

      <div>
        <div style="font-size:0.75rem; color:var(--text-muted); font-weight:600;">Uraian Isi Permohonan / Laporan</div>
        <div style="font-size:0.88rem; color:var(--text-secondary); line-height:1.6; background:#fff; padding:0.85rem; border-radius:var(--radius-sm); border:1px solid var(--border-color); margin-top:0.35rem;">
          ${escapeHtml(r.description)}
        </div>
      </div>
    </div>
  `;
}

// Fungsi Masuk Cepat (Quick Login 1-Klik)
window.quickLogin = function (userId = 'PU-SUP01') {
  sessionStorage.removeItem('pu_explicit_logout');
  const users = Storage.getUsers();
  const user = users.find((u) => u.id.toLowerCase() === userId.toLowerCase()) || users[0];
  if (user) {
    currentUser = user;
    Storage.setSession(user);
    showToast('Berhasil Masuk', `Selamat datang, ${user.nama} (${user.role}).`, 'success');
    showView('dashboard');
  }
};

// Inisialisasi Aplikasi
function initApp() {
  populateUnitOptions();
  initEvents();
  initClock();

  // Sinkronisasi otomatis data antar tab/jendela (Laporan tamu langsung masuk ke admin)
  window.addEventListener('storage', function (e) {
    if (e.key === 'pu_public_reports') {
      updateInboxBadge();
      if (elements.inboxTableBody) renderInboxPublicPage();
    }
  });

  // Listener notifikasi topbar & helpdesk
  const btnNotif = document.getElementById('btnTopbarNotif');
  if (btnNotif) {
    btnNotif.onclick = function (e) {
      window.toggleNotifDropdown(e);
    };
  }
  const btnCloseNtf = document.getElementById('btnCloseNotif');
  if (btnCloseNtf) {
    btnCloseNtf.onclick = function (e) {
      window.closeNotifDropdown(e);
    };
  }

  // Tutup notifikasi jika klik di luar
  document.addEventListener('click', function (e) {
    const dropdown = document.getElementById('notifDropdown');
    const wrapper = document.querySelector('.topbar-notif-wrapper');
    if (dropdown && dropdown.style.display === 'block' && wrapper && !wrapper.contains(e.target)) {
      dropdown.style.display = 'none';
    }
  });

  if (elements.btnTopbarHelp) {
    elements.btnTopbarHelp.addEventListener('click', openHelpdeskModal);
  }
  if (elements.helpdeskCloseBtn) {
    elements.helpdeskCloseBtn.addEventListener('click', closeHelpdeskModal);
  }
  if (elements.helpdeskOkBtn) {
    elements.helpdeskOkBtn.addEventListener('click', closeHelpdeskModal);
  }

  // Muat Remember ID jika pernah disimpan
  const rememberedId = localStorage.getItem('pu_remembered_id');
  if (rememberedId) {
    const loginIdInput = document.getElementById('loginId');
    if (loginIdInput) loginIdInput.value = rememberedId;
    if (elements.rememberMe) elements.rememberMe.checked = true;
  }

  // Halaman Khusus Tamu atau Warga Mandiri
  if (window.location.pathname.endsWith('tamu.html') || window.location.pathname.endsWith('warga.html')) {
    return;
  }

  // Cek apakah ada parameter login otomatis via barcode
  const urlParams = new URLSearchParams(window.location.search);
  const loginAsParam = urlParams.get('login_as');
  const users = Storage.getUsers();

  if (loginAsParam) {
    const matched = users.find((u) => u.id.toLowerCase() === loginAsParam.toLowerCase());
    if (matched) {
      currentUser = matched;
      Storage.setSession(matched);
      showView('dashboard');
      return;
    }
  }

  // Cek sesi login yang tersimpan
  const session = Storage.getSession();
  if (session) {
    const matched = users.find((u) => u.id === session.id);
    if (matched) {
      currentUser = matched;
      showView('dashboard');
      return;
    }
  }

  // Jika belum login, tampilkan form login bersih
  showView('auth');
}

// ==========================================
// FITUR BANTUAN LUPA KATA SANDI (SUPER ADMIN)
// ==========================================

window.openModalLupaPassword = function () {
  const modal = document.getElementById('modalLupaPassword');
  if (modal) modal.classList.add('active');
};

window.closeModalLupaPassword = function () {
  const modal = document.getElementById('modalLupaPassword');
  if (modal) modal.classList.remove('active');
};

window.handleLaporLupaPassword = function (e) {
  e.preventDefault();
  const idUser = document.getElementById('lupaIdUser').value.trim().toUpperCase();
  const nama = document.getElementById('lupaNama').value.trim();
  const unit = document.getElementById('lupaUnit').value;
  const catatan = document.getElementById('lupaCatatan').value.trim();

  const users = Storage.getUsers();
  const userAda = users.find(u => u.id.toUpperCase() === idUser);

  const reqItem = {
    id: 'REQ-RST-' + Math.floor(1000 + Math.random() * 9000),
    time: formatCurrentDateTime(true),
    userId: idUser,
    nama: nama,
    unit: unit,
    catatan: catatan || 'Lupa kata sandi akun',
    userFound: !!userAda,
    currentPassword: userAda ? userAda.pw : null,
    status: 'Menunggu Bantuan Super Admin'
  };

  Storage.addResetRequest(reqItem);
  Storage.addAuditLog('SISTEM', nama, 'Pegawai Lapor', 'Permohonan Lupa Sandi', `Permohonan reset sandi untuk akun ${idUser} (${nama})`, unit);

  closeModalLupaPassword();
  document.getElementById('formLaporLupaPassword').reset();

  showToast('Laporan Terkirim', `Permohonan Anda berhasil dikirim ke Super Admin PU. Hubungi Super Admin untuk menerima kata sandi baru.`, 'success');
  updateResetRequestsBadge();
};

window.updateResetRequestsBadge = function () {
  const reqs = Storage.getResetRequests().filter(r => r.status.includes('Menunggu'));
  const badge = document.getElementById('menuCountResetRequests');
  const menuBtn = document.getElementById('navMenuResetRequests');
  if (currentUser && currentUser.role === ROLES.SUPER_ADMIN) {
    if (menuBtn) menuBtn.style.display = 'flex';
    if (badge) {
      badge.textContent = `${reqs.length} Laporan`;
      badge.style.display = reqs.length > 0 ? 'inline-block' : 'none';
    }
  } else {
    if (menuBtn) menuBtn.style.display = 'none';
  }
};

window.renderResetRequestsTable = function () {
  const tbody = document.getElementById('resetRequestsTableBody');
  if (!tbody) return;
  const list = Storage.getResetRequests();

  if (list.length === 0) {
    tbody.innerHTML = `
      <tr>
        <td colspan="7" style="text-align:center; padding:2rem; color:#64748B;">
          Tidak ada antrean laporan lupa kata sandi dari admin atau pegawai.
        </td>
      </tr>
    `;
    return;
  }

  tbody.innerHTML = list.map(item => {
    const isPending = item.status.includes('Menunggu');
    return `
      <tr style="${isPending ? 'background:#FFFBEB;' : ''}">
        <td style="font-size:0.78rem; color:#64748B;">${escapeHtml(item.time)}</td>
        <td><strong style="color:#153E75; font-family:monospace; font-size:0.9rem;">${escapeHtml(item.userId)}</strong></td>
        <td>
          <div style="font-weight:700; color:#1E293B;">${escapeHtml(item.nama)}</div>
          ${item.userFound ? '<span style="font-size:0.7rem; color:#059669; font-weight:700;">✓ Akun Terdaftar</span>' : '<span style="font-size:0.7rem; color:#DC2626; font-weight:700;">⚠ ID Tidak Ditemukan</span>'}
        </td>
        <td><span class="badge-unit">${escapeHtml(item.unit)}</span></td>
        <td style="font-size:0.8rem; color:#475569; max-width:200px;">${escapeHtml(item.catatan)}</td>
        <td>
          <span class="badge-role" style="${isPending ? 'background:#FEF3C7; color:#B45309;' : 'background:#DCFCE7; color:#166534;'} font-weight:700; font-size:0.75rem;">
            ${escapeHtml(item.status)}
          </span>
        </td>
        <td style="text-align:center;">
          ${isPending ? `
            <div style="display:flex; gap:0.4rem; justify-content:center; flex-wrap:wrap;">
              <button type="button" class="btn-sm" onclick="superAdminBantuReset('${escapeHtml(item.id)}', '${escapeHtml(item.userId)}')" 
                style="background:#153E75; color:#fff; border:none; border-radius:4px; padding:0.35rem 0.65rem; font-size:0.75rem; font-weight:700; cursor:pointer;">
                🔑 Beri Sandi Baru
              </button>
              <button type="button" class="btn-sm" onclick="superAdminTolakReset('${escapeHtml(item.id)}')" 
                style="background:#F1F5F9; color:#475569; border:1px solid #CBD5E1; border-radius:4px; padding:0.35rem 0.5rem; font-size:0.75rem; cursor:pointer;">
                ✕ Tolak
              </button>
            </div>
          ` : `
            <span style="font-size:0.75rem; color:#059669; font-weight:700;">✓ Selesai Dibantu</span>
          `}
        </td>
      </tr>
    `;
  }).join('');
};

window.superAdminBantuReset = function (reqId, userId) {
  const users = Storage.getUsers();
  const targetUser = users.find(u => u.id.toUpperCase() === userId.toUpperCase());
  if (!targetUser) {
    showToast('Gagal', `Pegawai dengan ID ${userId} tidak ditemukan di sistem.`, 'error');
    return;
  }

  const newPw = prompt(`Masukkan kata sandi baru untuk ${targetUser.nama} (${userId}):`, 'pu123');
  if (!newPw) return;

  if (newPw.length < 6) {
    showToast('Peringatan', 'Kata sandi minimal 6 karakter.', 'error');
    return;
  }

  targetUser.pw = newPw;
  Storage.saveUsers(users);

  // Update status laporan reset
  const reqs = Storage.getResetRequests();
  const targetReq = reqs.find(r => r.id === reqId);
  if (targetReq) {
    targetReq.status = `Selesai (Sandi baru disetel: ${newPw})`;
    Storage.saveResetRequests(reqs);
  }

  Storage.addAuditLog(
    currentUser.id,
    currentUser.nama,
    currentUser.role,
    'Reset Kata Sandi Pegawai',
    `Super Admin mereset kata sandi akun ${userId} (${targetUser.nama})`,
    targetUser.unit
  );

  showToast('Berhasil Direset', `Kata sandi akun ${userId} berhasil diubah menjadi: "${newPw}". Silakan berikan sandi ini ke pegawai.`, 'success');
  renderResetRequestsTable();
  updateResetRequestsBadge();
  renderDashboardTable();
};

window.superAdminTolakReset = function (reqId) {
  if (!confirm('Tolak permohonan reset sandi ini?')) return;
  const reqs = Storage.getResetRequests();
  const targetReq = reqs.find(r => r.id === reqId);
  if (targetReq) {
    targetReq.status = 'Ditolak Super Admin';
    Storage.saveResetRequests(reqs);
  }
  showToast('Ditolak', 'Permohonan reset kata sandi telah ditolak.', 'info');
  renderResetRequestsTable();
  updateResetRequestsBadge();
};

// Tombol Reset Langsung dari Tabel Pegawai
window.bantuResetPassword = function (userId) {
  if (!currentUser || currentUser.role !== ROLES.SUPER_ADMIN) {
    showToast('Akses Ditolak', 'Hanya Super Admin yang berwenang mereset kata sandi pegawai.', 'error');
    return;
  }
  const users = Storage.getUsers();
  const targetUser = users.find(u => u.id === userId);
  if (!targetUser) return;

  const sandiSaatIni = targetUser.pw;
  const konfirmasi = confirm(`Akun: ${targetUser.nama} (${targetUser.id})\nKata Sandi Saat Ini: "${sandiSaatIni}"\n\nApakah Anda ingin mengganti kata sandinya dengan yang baru?`);
  if (!konfirmasi) return;

  const newPw = prompt(`Ketikkan kata sandi baru untuk ${targetUser.nama}:`, 'pu123');
  if (!newPw) return;

  if (newPw.length < 6) {
    showToast('Peringatan', 'Kata sandi minimal 6 karakter.', 'error');
    return;
  }

  targetUser.pw = newPw;
  Storage.saveUsers(users);

  Storage.addAuditLog(
    currentUser.id,
    currentUser.nama,
    currentUser.role,
    'Bantuan Reset Kata Sandi',
    `Super Admin mengganti kata sandi pegawai ${userId} (${targetUser.nama})`,
    targetUser.unit
  );

  showToast('Sandi Diperbarui', `Kata sandi ${targetUser.nama} berhasil diubah menjadi "${newPw}".`, 'success');
  renderDashboardTable();
};

document.addEventListener('DOMContentLoaded', () => {
  initApp();
  initVideo3DPage();
  if (currentUser) {
    if (window.location.hash === '#anim3d') openSopVideo3D('anim3d');
    else if (window.location.hash === '#video3d') openSopVideo3D('video');
  }
  setTimeout(generateAdminCaptcha, 300);
});

// ================= HALAMAN VIDEO & ANIMASI 3D =================
let video3dInitialized = false;
let anim3dFrameId = null;
let anim3dRunning = true;
let anim3dModel = 'building';
let anim3dSpeed = 1;
let anim3dRotX = 0.35;
let anim3dRotY = 0.55;
let anim3dDragging = false;
let anim3dLastX = 0;
let anim3dLastY = 0;

function initVideo3DPage() {
  const videoEl = document.getElementById('video3dPlayer');
  const emptyState = document.getElementById('video3dEmptyState');
  const fileInput = document.getElementById('video3dFileInput');
  const fileNameLabel = document.getElementById('video3dFileName');

  if (!video3dInitialized) {
    video3dInitialized = true;

    if (videoEl && emptyState) {
      videoEl.addEventListener('loadeddata', () => {
        emptyState.style.display = 'none';
      });
      videoEl.addEventListener('error', () => {
        emptyState.style.display = 'flex';
      });
      const sourceEl = videoEl.querySelector('source');
      if (sourceEl) {
        sourceEl.addEventListener('error', () => {
          emptyState.style.display = 'flex';
        });
      }
    }

    if (fileInput && videoEl) {
      fileInput.addEventListener('change', (e) => {
        const file = e.target.files && e.target.files[0];
        if (!file) return;
        const objectUrl = URL.createObjectURL(file);
        videoEl.src = objectUrl;
        videoEl.load();
        if (emptyState) emptyState.style.display = 'none';
        if (fileNameLabel) fileNameLabel.textContent = `File: ${file.name}`;
        switchSidebarPage('pageVideo3D');
        switchVideo3DTab('video');
        videoEl.play().catch(() => {});
        showToast('Video Dimuat', `Memutar "${file.name}".`, 'success');
      });
    }

    setupAnim3DCanvasEvents();
  }

  if (document.getElementById('video3dPanelCanvas')?.style.display !== 'none') {
    startAnim3DLoop();
  }
}

window.openSopVideo3D = function (tab) {
  switchSidebarPage('pageVideo3D');
  switchVideo3DTab(tab || 'video');
};

window.switchVideo3DTab = function (tab) {
  const panelPlayer = document.getElementById('video3dPanelPlayer');
  const panelCanvas = document.getElementById('video3dPanelCanvas');
  const btnVideo = document.getElementById('btnTabVideoPlayer');
  const btnAnim = document.getElementById('btnTabAnim3D');

  if (!panelPlayer || !panelCanvas) return;

  if (tab === 'anim3d') {
    panelPlayer.style.display = 'none';
    panelCanvas.style.display = 'block';
    if (btnVideo) { btnVideo.classList.remove('btn-primary'); btnVideo.classList.add('btn-secondary'); }
    if (btnAnim) { btnAnim.classList.remove('btn-secondary'); btnAnim.classList.add('btn-primary'); }
    startAnim3DLoop();
  } else {
    panelPlayer.style.display = 'block';
    panelCanvas.style.display = 'none';
    if (btnVideo) { btnVideo.classList.remove('btn-secondary'); btnVideo.classList.add('btn-primary'); }
    if (btnAnim) { btnAnim.classList.remove('btn-primary'); btnAnim.classList.add('btn-secondary'); }
  }
};

window.toggleVideo3DPlay = function () {
  const videoEl = document.getElementById('video3dPlayer');
  if (!videoEl || !videoEl.currentSrc) {
    showToast('Belum Ada Video', 'Pilih file video 3D terlebih dahulu atau buka tab Simulasi Animasi 3D.', 'info');
    return;
  }
  if (videoEl.paused) {
    videoEl.play().catch(() => {});
  } else {
    videoEl.pause();
  }
};

window.restartVideo3D = function () {
  const videoEl = document.getElementById('video3dPlayer');
  if (!videoEl || !videoEl.currentSrc) return;
  videoEl.currentTime = 0;
  videoEl.play().catch(() => {});
};

window.fullscreenVideo3D = function () {
  const videoEl = document.getElementById('video3dPlayer');
  if (!videoEl) return;
  if (videoEl.requestFullscreen) videoEl.requestFullscreen();
};

window.changeVideo3DSpeed = function (rate) {
  const videoEl = document.getElementById('video3dPlayer');
  if (videoEl) videoEl.playbackRate = parseFloat(rate) || 1;
};

window.toggleAnim3DPlay = function () {
  anim3dRunning = !anim3dRunning;
  const btn = document.getElementById('btnAnim3DPlayPause');
  if (btn) btn.textContent = anim3dRunning ? '⏸️ Jeda Animasi' : '▶️ Putar Animasi';
  if (anim3dRunning) startAnim3DLoop();
};

window.resetAnim3DView = function () {
  anim3dRotX = 0.35;
  anim3dRotY = 0.55;
  drawAnim3DFrame();
};

window.setAnim3DModel = function (model) {
  anim3dModel = model;
  const label = document.getElementById('anim3dModelLabel');
  if (label) {
    const names = {
      building: 'Model: Gedung Utama PU 3D',
      bridge: 'Model: Jembatan Kabel 3D',
      cube: 'Model: Kubus Geometri SPBE'
    };
    label.textContent = names[model] || 'Model 3D';
  }
  drawAnim3DFrame();
};

window.setAnim3DSpeed = function (val) {
  anim3dSpeed = parseFloat(val) || 0;
};

function setupAnim3DCanvasEvents() {
  const canvas = document.getElementById('canvas3dAnim');
  if (!canvas) return;

  canvas.addEventListener('mousedown', (e) => {
    anim3dDragging = true;
    anim3dLastX = e.clientX;
    anim3dLastY = e.clientY;
  });
  window.addEventListener('mouseup', () => {
    anim3dDragging = false;
  });
  window.addEventListener('mousemove', (e) => {
    if (!anim3dDragging) return;
    const dx = e.clientX - anim3dLastX;
    const dy = e.clientY - anim3dLastY;
    anim3dLastX = e.clientX;
    anim3dLastY = e.clientY;
    anim3dRotY += dx * 0.01;
    anim3dRotX += dy * 0.01;
    drawAnim3DFrame();
  });
}

function getAnim3DGeometry(model) {
  if (model === 'bridge') {
    const nodes = [
      [-2.2, 0.2, -0.5], [2.2, 0.2, -0.5], [2.2, 0.2, 0.5], [-2.2, 0.2, 0.5],
      [-0.9, -1.2, -0.45], [-0.9, 0.8, -0.45], [-0.9, -1.2, 0.45], [-0.9, 0.8, 0.45],
      [0.9, -1.2, -0.45], [0.9, 0.8, -0.45], [0.9, -1.2, 0.45], [0.9, 0.8, 0.45]
    ];
    const edges = [
      [0, 1], [1, 2], [2, 3], [3, 0],
      [4, 5], [6, 7], [4, 6], [8, 9], [10, 11], [8, 10],
      [4, 0], [4, 1], [6, 3], [6, 2],
      [8, 0], [8, 1], [10, 3], [10, 2],
      [4, 8], [6, 10]
    ];
    return { nodes, edges };
  }
  if (model === 'cube') {
    const nodes = [
      [-1, -1, -1], [1, -1, -1], [1, 1, -1], [-1, 1, -1],
      [-1, -1, 1], [1, -1, 1], [1, 1, 1], [-1, 1, 1],
      [0, -1.5, 0], [0, 1.5, 0]
    ];
    const edges = [
      [0, 1], [1, 2], [2, 3], [3, 0],
      [4, 5], [5, 6], [6, 7], [7, 4],
      [0, 4], [1, 5], [2, 6], [3, 7],
      [8, 0], [8, 1], [8, 4], [8, 5],
      [9, 2], [9, 3], [9, 6], [9, 7]
    ];
    return { nodes, edges };
  }
  // Default: Gedung Kementerian PU 3D (Tower + Podium)
  const nodes = [
    [-1.4, 0.4, -0.9], [1.4, 0.4, -0.9], [1.4, 1.0, -0.9], [-1.4, 1.0, -0.9],
    [-1.4, 0.4, 0.9], [1.4, 0.4, 0.9], [1.4, 1.0, 0.9], [-1.4, 1.0, 0.9],
    [-0.75, -1.25, -0.55], [0.75, -1.25, -0.55], [0.75, 0.4, -0.55], [-0.75, 0.4, -0.55],
    [-0.75, -1.25, 0.55], [0.75, -1.25, 0.55], [0.75, 0.4, 0.55], [-0.75, 0.4, 0.55],
    [0, -1.65, 0]
  ];
  const edges = [
    [0, 1], [1, 2], [2, 3], [3, 0],
    [4, 5], [5, 6], [6, 7], [7, 4],
    [0, 4], [1, 5], [2, 6], [3, 7],
    [8, 9], [9, 10], [10, 11], [11, 8],
    [12, 13], [13, 14], [14, 15], [15, 12],
    [8, 12], [9, 13], [10, 14], [11, 15],
    [16, 8], [16, 9], [16, 12], [16, 13]
  ];
  return { nodes, edges };
}

function drawAnim3DFrame() {
  const canvas = document.getElementById('canvas3dAnim');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  const w = canvas.width;
  const h = canvas.height;

  ctx.clearRect(0, 0, w, h);

  // Grid lantai 3D halus
  ctx.strokeStyle = 'rgba(148, 163, 184, 0.14)';
  ctx.lineWidth = 1;
  for (let i = -5; i <= 5; i++) {
    ctx.beginPath();
    ctx.moveTo(w / 2 + i * 70, h * 0.85);
    ctx.lineTo(w / 2 + i * 30, h * 0.55);
    ctx.stroke();
  }

  const { nodes, edges } = getAnim3DGeometry(anim3dModel);
  const cosY = Math.cos(anim3dRotY);
  const sinY = Math.sin(anim3dRotY);
  const cosX = Math.cos(anim3dRotX);
  const sinX = Math.sin(anim3dRotX);

  const projected = nodes.map(([x, y, z]) => {
    const x1 = x * cosY - z * sinY;
    const z1 = x * sinY + z * cosY;
    const y2 = y * cosX - z1 * sinX;
    const z2 = y * sinX + z1 * cosX;
    const scale = 320 / (4.8 + z2);
    return [w / 2 + x1 * scale, h / 2 + y2 * scale, z2];
  });

  ctx.lineWidth = 2.4;
  edges.forEach(([a, b], idx) => {
    const p1 = projected[a];
    const p2 = projected[b];
    ctx.strokeStyle = idx % 3 === 0 ? '#FABE2C' : '#60A5FA';
    ctx.beginPath();
    ctx.moveTo(p1[0], p1[1]);
    ctx.lineTo(p2[0], p2[1]);
    ctx.stroke();
  });

  projected.forEach(([px, py]) => {
    ctx.fillStyle = '#FABE2C';
    ctx.beginPath();
    ctx.arc(px, py, 3.6, 0, Math.PI * 2);
    ctx.fill();
  });
}

function startAnim3DLoop() {
  if (anim3dFrameId) cancelAnimationFrame(anim3dFrameId);
  function step() {
    const panelCanvas = document.getElementById('video3dPanelCanvas');
    if (panelCanvas && panelCanvas.style.display !== 'none') {
      if (anim3dRunning && !anim3dDragging) {
        anim3dRotY += 0.012 * anim3dSpeed;
      }
      drawAnim3DFrame();
    }
    if (anim3dRunning) {
      anim3dFrameId = requestAnimationFrame(step);
    }
  }
  anim3dFrameId = requestAnimationFrame(step);
}


