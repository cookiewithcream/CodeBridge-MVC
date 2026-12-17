<?php
declare(strict_types=1);
require_once __DIR__ . '/../config/security.php';

header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store');

require_once __DIR__ . '/../config/auth.php';
require_once __DIR__ . '/../config/database.php';
require_once __DIR__ . '/../config/mail.php';

startAppSession();

function respond(int $code, string $status, string $message, array $extra = []): void
{
    http_response_code($code);
    echo json_encode(['status' => $status, 'message' => $message] + $extra, JSON_UNESCAPED_UNICODE);
    exit;
}

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    respond(405, 'error', 'Method not allowed');
}

// مين اللي مستني التأكيد؟ بناخده من السيرفر مش من المتصفح
$userId = (int) ($_SESSION['pending_user_id'] ?? 0);
if ($userId <= 0) {
    respond(401, 'error', 'Please log in again.');
}

$data = json_decode(file_get_contents('php://input'), true);
if (!is_array($data)) {
    respond(400, 'error', 'Invalid JSON');
}

try {
    $pdo = db();
    $stmt = $pdo->prepare('SELECT id, full_name, email, role, verify_code FROM users WHERE id = ?');
    $stmt->execute([$userId]);
    $user = $stmt->fetch();
    if (!$user) {
        respond(401, 'error', 'Please log in again.');
    }

    if (!empty($data['resend'])) {
        if (!sendVerifyCode($pdo, $userId, $user['email'])) {
            respond(500, 'error', 'Could not send the email. Try again.');
        }
        respond(200, 'success', 'Check your email. A new code can be sent once a minute.');
    }

    $code = is_string($data['code'] ?? null) ? trim($data['code']) : '';

    // كل محاولة بتتحسب، وأقصى حاجة 5 محاولات للكود
    $try = $pdo->prepare(
        'UPDATE users SET verify_attempts = verify_attempts + 1
         WHERE id = ? AND verify_attempts < 5 AND verify_expires > NOW()'
    );
    $try->execute([$userId]);
    if ($try->rowCount() === 0) {
        respond(422, 'error', 'Code expired or too many tries. Request a new code.');
    }

    if (!password_verify($code, (string) $user['verify_code'])) {
        respond(422, 'error', 'Wrong code.');
    }

    $pdo->prepare('UPDATE users SET is_verified = 1, verify_code = NULL, verify_expires = NULL WHERE id = ?')
        ->execute([$userId]);

    session_regenerate_id(true);
    unset($_SESSION['pending_user_id']);
    $_SESSION['user_id'] = $userId;
    $_SESSION['user_role'] = $user['role'];
    unset($user['verify_code']);

    respond(200, 'success', 'Email verified', ['user' => $user]);
} catch (Throwable $e) {
    error_log('[VERIFY ERROR] ' . $e->getMessage());
    respond(500, 'error', 'Server error');
}
