<?php
declare(strict_types=1);
require_once __DIR__ . '/../config/security.php';

header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store');

require_once __DIR__ . '/../config/auth.php';
require_once __DIR__ . '/../config/database.php';

// Authentication check
$userId = requireLogin();

function sendResponse(
    string $status,
    array $data,
    int $code = 200
): void {
    http_response_code($code);

    echo json_encode(
        array_merge(['status' => $status], $data),
        JSON_UNESCAPED_UNICODE
    );

    exit;
}

$method = $_SERVER['REQUEST_METHOD'];

if (!in_array($method, ['GET', 'POST'], true)) {
    sendResponse('error', [
        'message' => 'Method not allowed.'
    ], 405);
}

try {
    $pdo = db();

    // GET: Retrieve current user's bookmarks
    if ($method === 'GET') {
        $stmt = $pdo->prepare("
            SELECT
                q.id,
                q.user_id,
                q.title,
                q.body,
                q.language,
                q.created_at,
                u.full_name,
                COALESCE(v.score, 0) AS score,
                COALESCE(a.answer_count, 0) AS answer_count
            FROM bookmarks b
            INNER JOIN questions q ON q.id = b.question_id
            INNER JOIN users u ON u.id = q.user_id
            LEFT JOIN (
                SELECT question_id, SUM(vote_value) AS score
                FROM question_votes
                GROUP BY question_id
            ) v ON v.question_id = q.id
            LEFT JOIN (
                SELECT question_id, COUNT(*) AS answer_count
                FROM answers
                GROUP BY question_id
            ) a ON a.question_id = q.id
            WHERE b.user_id = ?
            ORDER BY b.created_at DESC
        ");

        $stmt->execute([$userId]);

        sendResponse('success', [
            'bookmarks' => $stmt->fetchAll(PDO::FETCH_ASSOC)
        ]);
    }

    // POST: Toggle bookmark
    $input = json_decode(
        file_get_contents('php://input'),
        true
    );

    if (!is_array($input)) {
        sendResponse('error', [
            'message' => 'Invalid JSON.'
        ], 400);
    }

    $questionId = filter_var(
        $input['question_id'] ?? null,
        FILTER_VALIDATE_INT
    );

    if (!$questionId || $questionId <= 0) {
        sendResponse('error', [
            'message' => 'Invalid question ID.'
        ], 400);
    }

    $checkQuestion = $pdo->prepare(
        'SELECT id FROM questions WHERE id = ?'
    );

    $checkQuestion->execute([$questionId]);

    if (!$checkQuestion->fetch()) {
        sendResponse('error', [
            'message' => 'Question not found.'
        ], 404);
    }

    $checkBookmark = $pdo->prepare("
        SELECT id
        FROM bookmarks
        WHERE user_id = ? AND question_id = ?
    ");

    $checkBookmark->execute([$userId, $questionId]);

    if ($checkBookmark->fetch()) {
        $delete = $pdo->prepare("
            DELETE FROM bookmarks
            WHERE user_id = ? AND question_id = ?
        ");

        $delete->execute([$userId, $questionId]);

        sendResponse('success', [
            'message' => 'Bookmark removed.',
            'bookmarked' => false
        ]);
    }

    $insert = $pdo->prepare("
        INSERT INTO bookmarks (user_id, question_id)
        VALUES (?, ?)
    ");

    $insert->execute([$userId, $questionId]);

    sendResponse('success', [
        'message' => 'Question bookmarked successfully.',
        'bookmarked' => true
    ], 201);

} catch (Throwable $e) {
    error_log('[BOOKMARK ERROR] ' . $e->getMessage());

    sendResponse('error', [
        'message' => 'Server error.'
    ], 500);
}