<?php
declare(strict_types=1);
require_once __DIR__ . '/../config/security.php';

header('Content-Type: application/json; charset=utf-8');

if (session_status() === PHP_SESSION_NONE) {
    session_start();
}

require_once __DIR__ . '/../config/database.php';

try {
    $userId = filter_input(INPUT_GET, 'user_id', FILTER_VALIDATE_INT);

    // If no user_id is supplied, show current user's activity
    if (!$userId) {
        if (empty($_SESSION['user_id'])) {
            http_response_code(401);
            echo json_encode([
                'status' => 'error',
                'message' => 'Please login first.'
            ]);
            exit;
        }

        $userId = (int) $_SESSION['user_id'];
    }

    $pdo = db();

    // =====================================
    // GET USER QUESTIONS
    // =====================================

    $questionsStmt = $pdo->prepare("
        SELECT
            q.id,
            q.title,
            q.body,
            q.language,
            q.created_at,
            COALESCE(v.score, 0) AS score,
            COALESCE(a.answer_count, 0) AS answer_count
        FROM questions q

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

        WHERE q.user_id = ?
        ORDER BY q.created_at DESC
    ");

    $questionsStmt->execute([$userId]);
    $questions = $questionsStmt->fetchAll();

    // =====================================
    // GET USER ANSWERS
    // =====================================

    $answersStmt = $pdo->prepare("
        SELECT
            a.id,
            a.question_id,
            a.body,
            a.created_at,
            q.title AS question_title
        FROM answers a

        INNER JOIN questions q
            ON q.id = a.question_id

        WHERE a.user_id = ?
        ORDER BY a.created_at DESC
    ");

    $answersStmt->execute([$userId]);
    $answers = $answersStmt->fetchAll();

    // =====================================
    // RESPONSE
    // =====================================

    echo json_encode([
        'status' => 'success',
        'questions' => $questions,
        'answers' => $answers,
        'stats' => [
            'questions_count' => count($questions),
            'answers_count' => count($answers)
        ]
    ], JSON_UNESCAPED_UNICODE);

} catch (Throwable $e) {
    error_log($e->getMessage());

    http_response_code(500);

    echo json_encode([
        'status' => 'error',
        'message' => 'Could not load user activity.'
    ]);
}