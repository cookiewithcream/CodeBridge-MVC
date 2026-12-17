<?php
declare(strict_types=1);
require_once __DIR__ . '/../config/security.php';

header('Content-Type: application/json; charset=utf-8');

require_once __DIR__ . '/../config/database.php';

if ($_SERVER['REQUEST_METHOD'] !== 'GET') {
    http_response_code(405);
    echo json_encode([
        'status' => 'error',
        'message' => 'Method not allowed'
    ]);
    exit;
}

try {
    $pdo = db();

    $id = filter_input(INPUT_GET, 'id', FILTER_VALIDATE_INT);

    if (!$id) {
        http_response_code(400);
        echo json_encode([
            'status' => 'error',
            'message' => 'Valid question id is required'
        ]);
        exit;
    }

    $stmt = $pdo->prepare("
        SELECT
            q.id,
            q.title,
            q.body,
            q.language,
            q.created_at,
            u.full_name
        FROM questions q
        INNER JOIN users u ON u.id = q.user_id
        WHERE q.id = :id
        LIMIT 1
    ");

    $stmt->execute(['id' => $id]);
    $question = $stmt->fetch();

    if (!$question) {
        http_response_code(404);
        echo json_encode([
            'status' => 'error',
            'message' => 'Question not found'
        ]);
        exit;
    }

    echo json_encode([
        'status' => 'success',
        'question' => $question
    ], JSON_UNESCAPED_UNICODE);

} catch (Throwable $e) {
    http_response_code(500);
    echo json_encode([
        'status' => 'error',
        'message' => 'Could not load question'
    ]);
}