<?php
declare(strict_types=1);

// DEMO MODE: no email is sent, the code is shown on the page (localhost only)
function sendVerifyCode(PDO $pdo, int $userId, string $email): bool
{
    if (!in_array($_SERVER['REMOTE_ADDR'] ?? '', ['127.0.0.1', '::1'], true)) {
        return false;
    }

    $code = (string) random_int(100000, 999999);

    $pdo->prepare(
        'UPDATE users SET verify_code = ?, verify_expires = NOW() + INTERVAL 10 MINUTE,
         verify_sent_at = NOW(), verify_attempts = 0 WHERE id = ?'
    )->execute([password_hash($code, PASSWORD_DEFAULT), $userId]);

    setcookie('demo_code', $code, ['expires' => time() + 600, 'path' => '/', 'samesite' => 'Strict']);
    return true;
}
