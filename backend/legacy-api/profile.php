<?php
declare(strict_types=1);
require_once __DIR__ . '/../config/security.php';

header('Content-Type: application/json; charset=utf-8');

if (session_status() === PHP_SESSION_NONE) {
    session_start();
}

if (empty($_SESSION['user_id'])) {
    http_response_code(401);
    echo json_encode([
        'status' => 'error',
        'message' => 'Not logged in'
    ]);
    exit;
}

require_once __DIR__ . '/../config/database.php';

try {
    $input = json_decode(file_get_contents('php://input'), true);

    if (!is_array($input)) {
        throw new InvalidArgumentException('Invalid request data');
    }

    $fullName = trim($input['full_name'] ?? '');
    $bio = trim($input['bio'] ?? '');

    if ($fullName === '') {
        throw new InvalidArgumentException('Name is required');
    }

    if (mb_strlen($fullName) > 150) {
        throw new InvalidArgumentException('Name is too long');
    }

    if (mb_strlen($bio) > 500) {
        throw new InvalidArgumentException('Bio must be 500 characters or less');
    }

    $pdo = db();

    $stmt = $pdo->prepare(
        'UPDATE users
         SET full_name = ?, bio = ?
         WHERE id = ?'
    );

    $stmt->execute([
        $fullName,
        $bio,
        $_SESSION['user_id']
    ]);

    echo json_encode([
        'status' => 'success',
        'message' => 'Profile updated successfully',
        'user' => [
            'full_name' => $fullName,
            'bio' => $bio
        ]
    ], JSON_UNESCAPED_UNICODE);

} catch (InvalidArgumentException $e) {
    http_response_code(400);
    echo json_encode([
        'status' => 'error',
        'message' => ($e instanceof InvalidArgumentException ? $e->getMessage() : 'Server error.')
    ], JSON_UNESCAPED_UNICODE);

} catch (Throwable $e) {
    http_response_code(500);
    echo json_encode([
        'status' => 'error',
        'message' => 'Server error'
    ]);
}