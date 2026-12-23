<?php
/**
 * API RESTful Data Laporan Tamu & Aspirasi Publik
 * Endpoint: /api/laporan.php
 */
require_once __DIR__ . '/koneksi.php';

$method = $_SERVER['REQUEST_METHOD'];

if ($method === 'GET') {
    // Ambil data laporan
    if (isset($_GET['ticket'])) {
        $stmt = $pdo->prepare("SELECT * FROM reports WHERE ticket = ?");
        $stmt->execute([$_GET['ticket']]);
        $data = $stmt->fetch();
        echo json_encode($data ?: null);
    } else {
        $stmt = $pdo->query("SELECT * FROM reports ORDER BY id DESC");
        $data = $stmt->fetchAll();
        echo json_encode($data);
    }
    exit;
}

if ($method === 'POST') {
    // Simpan laporan baru dari tamu
    $input = json_decode(file_get_contents('php://input'), true);
    if (!$input || empty($input['ticket'])) {
        http_response_code(400);
        echo json_encode(['status' => 'error', 'message' => 'Data tidak lengkap']);
        exit;
    }

    $sql = "INSERT INTO reports (
        ticket, reporter_name, contact, gender, email, origin_agency,
        applicant_category, service_type, target_unit, subject, location, description,
        has_official_letter, letter_tgl_diterima, letter_tgl_surat, letter_no_surat,
        letter_pengirim, letter_perihal, letter_masuk_via, letter_kontak,
        letter_file_name, letter_file_attachment, status
    ) VALUES (
        :ticket, :reporter_name, :contact, :gender, :email, :origin_agency,
        :applicant_category, :service_type, :target_unit, :subject, :location, :description,
        :has_official_letter, :letter_tgl_diterima, :letter_tgl_surat, :letter_no_surat,
        :letter_pengirim, :letter_perihal, :letter_masuk_via, :letter_kontak,
        :letter_file_name, :letter_file_attachment, :status
    )";

    $stmt = $pdo->prepare($sql);
    $let = $input['letterData'] ?? [];

    $stmt->execute([
        ':ticket'                 => $input['ticket'],
        ':reporter_name'          => $input['reporterName'] ?? '',
        ':contact'                => $input['contact'] ?? '',
        ':gender'                 => $input['gender'] ?? 'Laki-Laki',
        ':email'                  => $input['email'] ?? '',
        ':origin_agency'          => $input['originAgency'] ?? '',
        ':applicant_category'     => $input['applicantCategory'] ?? '',
        ':service_type'           => $input['serviceType'] ?? '',
        ':target_unit'            => $input['targetUnit'] ?? 'Belum Didisposisi',
        ':subject'                => $input['subject'] ?? '',
        ':location'               => $input['location'] ?? '-',
        ':description'            => $input['description'] ?? '',
        ':has_official_letter'    => !empty($input['hasOfficialLetter']) ? 1 : 0,
        ':letter_tgl_diterima'    => $let['tglDiterima'] ?? null,
        ':letter_tgl_surat'       => $let['tglSurat'] ?? null,
        ':letter_no_surat'        => $let['noSurat'] ?? null,
        ':letter_pengirim'        => $let['pengirim'] ?? null,
        ':letter_perihal'         => $let['perihal'] ?? null,
        ':letter_masuk_via'       => $let['masukVia'] ?? 'Online',
        ':letter_kontak'          => $let['kontak'] ?? null,
        ':letter_file_name'       => $let['fileName'] ?? null,
        ':letter_file_attachment' => $let['fileAttachment'] ?? null,
        ':status'                 => $input['status'] ?? 'Menunggu Verifikasi Dinas'
    ]);

    echo json_encode(['status' => 'success', 'ticket' => $input['ticket']]);
    exit;
}

if ($method === 'PUT') {
    // Update status / disposisi / surat balasan
    $input = json_decode(file_get_contents('php://input'), true);
    if (!$input || empty($input['ticket'])) {
        http_response_code(400);
        echo json_encode(['status' => 'error', 'message' => 'Tiket tidak ditemukan']);
        exit;
    }

    if (isset($input['action']) && $input['action'] === 'disposisi') {
        $stmt = $pdo->prepare("UPDATE reports SET target_unit = ? WHERE ticket = ?");
        $stmt->execute([$input['unit'], $input['ticket']]);
    } elseif (isset($input['action']) && $input['action'] === 'status') {
        $stmt = $pdo->prepare("UPDATE reports SET status = ? WHERE ticket = ?");
        $stmt->execute([$input['status'], $input['ticket']]);
    } elseif (isset($input['action']) && $input['action'] === 'balasan') {
        $rep = $input['replyLetter'] ?? [];
        $sql = "UPDATE reports SET 
            reply_letter_no = :no,
            reply_official_name = :official,
            reply_official_role = :role,
            reply_date = :date,
            reply_subject = :subject,
            reply_content = :content,
            reply_method = :method,
            reply_file_attachment = :att,
            reply_file_name = :fname,
            reply_barcode_url = :qr,
            status = 'Selesai Ditangani'
            WHERE ticket = :ticket";
        $stmt = $pdo->prepare($sql);
        $stmt->execute([
            ':no'       => $rep['letterNo'] ?? '-',
            ':official' => $rep['officialName'] ?? '',
            ':role'     => $rep['officialRole'] ?? '',
            ':date'     => date('Y-m-d H:i:s'),
            ':subject'  => $rep['subject'] ?? '',
            ':content'  => $rep['content'] ?? '',
            ':method'   => $rep['method'] ?? 'ketik',
            ':att'      => $rep['fileAttachment'] ?? null,
            ':fname'    => $rep['fileName'] ?? null,
            ':qr'       => $rep['barcodeUrl'] ?? null,
            ':ticket'   => $input['ticket']
        ]);
    }

    echo json_encode(['status' => 'success']);
    exit;
}

