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

    $developers = (int) $pdo->query(
        "SELECT COUNT(*) FROM users"
    )->fetchColumn();

    $questions = (int) $pdo->query(
        "SELECT COUNT(*) FROM questions"
    )->fetchColumn();

    $answers = (int) $pdo->query(
        "SELECT COUNT(*) FROM answers"
    )->fetchColumn();

    echo json_encode([
        'status' => 'success',
        'stats' => [
            'developers' => $developers,
            'questions' => $questions,
            'answers' => $answers
        ]
    ], JSON_UNESCAPED_UNICODE);

} catch (Throwable $e) {
    http_response_code(500);
    echo json_encode([
        'status' => 'error',
        'message' => 'Could not load statistics'
    ]);
}