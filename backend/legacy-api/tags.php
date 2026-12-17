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

    $stmt = $pdo->query("
        SELECT
            tags.id,
            tags.name,
            COUNT(question_tags.question_id) AS questions_count
        FROM tags
        LEFT JOIN question_tags
            ON tags.id = question_tags.tag_id
        GROUP BY tags.id, tags.name
        ORDER BY questions_count DESC, tags.name ASC
    ");

    echo json_encode([
        'status' => 'success',
        'tags' => $stmt->fetchAll()
    ], JSON_UNESCAPED_UNICODE);

} catch (Throwable $e) {
    http_response_code(500);
    echo json_encode([
        'status' => 'error',
        'message' => 'Could not load tags'
    ]);
}