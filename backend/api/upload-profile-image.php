<?php
require_once __DIR__ . '/../config/security.php';
require_once __DIR__ . '/../config/database.php';

header('Content-Type: application/json; charset=utf-8');

if (session_status() === PHP_SESSION_NONE) {
    session_start();
}

function respond($status, $message, $code = 200, $data = []) {
    http_response_code($code);
    echo json_encode(array_merge([
        'status' => $status,
        'message' => $message
    ], $data), JSON_UNESCAPED_UNICODE);
    exit;
}

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    respond('error', 'Method not allowed', 405);
}

if (empty($_SESSION['user_id'])) {
    respond('error', 'يجب تسجيل الدخول أولاً', 401);
}

if (!isset($_FILES['profile_image'])) {
    respond('error', 'من فضلك اختر صورة', 400);
}

$file = $_FILES['profile_image'];

if ($file['error'] !== UPLOAD_ERR_OK) {
    respond('error', 'حدث خطأ أثناء رفع الصورة', 400);
}

if ($file['size'] > 5 * 1024 * 1024) {
    respond('error', 'حجم الصورة يجب ألا يتجاوز 5 ميجابايت', 400);
}

$allowedTypes = [
    'image/jpeg' => 'jpg',
    'image/png' => 'png',
    'image/webp' => 'webp'
];

$finfo = new finfo(FILEINFO_MIME_TYPE);
$mimeType = $finfo->file($file['tmp_name']);

if (!isset($allowedTypes[$mimeType]) || getimagesize($file['tmp_name']) === false
    || $file['size'] > 2 * 1024 * 1024) {
    respond('error', 'الصيغ المسموحة: JPG و PNG و WEBP', 400);
}

$uploadDir = __DIR__ . '/../../uploads/profiles/';

if (!is_dir($uploadDir) && !mkdir($uploadDir, 0755, true)) {
    respond('error', 'تعذر إنشاء مجلد الصور', 500);
}

$userId = (int) $_SESSION['user_id'];
$extension = $allowedTypes[$mimeType];
$fileName = 'user_' . $userId . '_' . bin2hex(random_bytes(8)) . '.' . $extension;
$targetPath = $uploadDir . $fileName;

if (!move_uploaded_file($file['tmp_name'], $targetPath)) {
    respond('error', 'تعذر حفظ الصورة', 500);
}

$projectBase = rtrim(dirname(dirname(dirname($_SERVER['SCRIPT_NAME'] ?? '/backend/api/upload-profile-image.php'))), '/\\\\');
$imagePath = $projectBase . '/uploads/profiles/' . $fileName;

try {
    $pdo = db();

    $stmt = $pdo->prepare(
        'UPDATE users SET profile_image = ? WHERE id = ?'
    );
    $stmt->execute([$imagePath, $userId]);

    respond('success', 'تم تحديث صورة البروفايل بنجاح', 200, [
        'profile_image' => $imagePath
    ]);
} catch (Throwable $e) {
    if (is_file($targetPath)) {
        unlink($targetPath);
    }

    respond('error', 'حدث خطأ أثناء حفظ الصورة', 500);
}