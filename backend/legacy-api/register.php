<?php
declare(strict_types=1);
require_once __DIR__ . '/../config/security.php';

header('Content-Type: application/json; charset=utf-8');

require_once __DIR__ . '/../config/database.php';
require_once __DIR__ . '/../config/auth.php';
require_once __DIR__ . '/../config/mail.php';

startAppSession();

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    http_response_code(405);
    echo json_encode([
        'status' => 'error',
        'message' => 'Method not allowed'
    ]);
    exit;
}

$data = json_decode(file_get_contents('php://input'), true);

if (!is_array($data)) {
    http_response_code(400);
    echo json_encode([
        'status' => 'error',
        'message' => 'Invalid JSON'
    ]);
    exit;
}

$name = trim($data['full_name'] ?? '');
$email = strtolower(trim($data['email'] ?? ''));
$password = $data['password'] ?? '';

if (
    $name === '' ||
    mb_strlen($name) > 100 ||
    !filter_var($email, FILTER_VALIDATE_EMAIL) ||
    !is_string($password) ||
    strlen($password) < 8 || strlen($password) > 72 ||
    !preg_match('/[A-Za-z]/', $password) || !preg_match('/[0-9]/', $password)
) {
    http_response_code(422);
    echo json_encode([
        'status' => 'error',
        'message' => 'Enter a valid name, email and password (8+ characters with letters and numbers).'
    ]);
    exit;
}

try {
    $pdo = db();

    $check = $pdo->prepare(
        'SELECT id FROM users WHERE email = ? LIMIT 1'
    );
    $check->execute([$email]);

    if ($check->fetch()) {
        http_response_code(409);
        echo json_encode([
            'status' => 'error',
            'message' => 'Email already registered'
        ]);
        exit;
    }

    $hash = password_hash($password, PASSWORD_DEFAULT);

    $stmt = $pdo->prepare(
        'INSERT INTO users (full_name, email, password)
         VALUES (?, ?, ?)'
    );

    $stmt->execute([$name, $email, $hash]);

    $userId = (int) $pdo->lastInsertId();

    session_regenerate_id(true);
    $_SESSION = ['pending_user_id' => $userId];
    sendVerifyCode($pdo, $userId, $email);

    http_response_code(201);
    echo json_encode([
        'status' => 'success',
        'requires_verification' => true
    ]);

} catch (Throwable $e) {
    error_log($e->getMessage());

    http_response_code(500);

    echo json_encode([
        'status' => 'error',
        'message' => 'Server error'
    ]);
}