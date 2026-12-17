<?php
declare(strict_types=1);
require_once __DIR__ . '/../config/security.php';

if (session_status() === PHP_SESSION_NONE) {
    session_start();
}

header('Content-Type: application/json; charset=utf-8');

require_once __DIR__ . '/../config/database.php';

try {
    $pdo = db();

    // Get answers for a question
    if ($_SERVER['REQUEST_METHOD'] === 'GET') {
        $questionId = filter_var(
            $_GET['question_id'] ?? null,
            FILTER_VALIDATE_INT
        );

        if (!$questionId) {
            http_response_code(400);
            echo json_encode([
                'status' => 'error',
                'message' => 'Invalid question ID.'
            ]);
            exit;
        }

        $stmt = $pdo->prepare("
            SELECT
                a.id,
                a.question_id,
                a.user_id,
                a.body,
                a.created_at,
                u.full_name
            FROM answers a
            JOIN users u ON u.id = a.user_id
            WHERE a.question_id = ?
            ORDER BY a.created_at ASC
        ");

        $stmt->execute([$questionId]);

        echo json_encode([
            'status' => 'success',
            'answers' => $stmt->fetchAll()
        ], JSON_UNESCAPED_UNICODE);
        exit;
    }

    // Post a new answer
    if ($_SERVER['REQUEST_METHOD'] === 'POST') {
        if (empty($_SESSION['user_id'])) {
            http_response_code(401);
            echo json_encode([
                'status' => 'error',
                'message' => 'Please login before commenting.'
            ]);
            exit;
        }

        $data = json_decode(file_get_contents('php://input'), true);

        $questionId = filter_var(
            $data['question_id'] ?? null,
            FILTER_VALIDATE_INT
        );

        $body = trim((string) ($data['body'] ?? ''));

        if (!$questionId || mb_strlen($body) < 5) {
            http_response_code(400);
            echo json_encode([
                'status' => 'error',
                'message' => 'Please provide a valid question ID and a comment of at least 5 characters.'
            ]);
            exit;
        }

        $userId = (int) $_SESSION['user_id'];

        $questionStmt = $pdo->prepare("
            SELECT id, user_id
            FROM questions
            WHERE id = ?
            LIMIT 1
        ");
        $questionStmt->execute([$questionId]);
        $question = $questionStmt->fetch();

        if (!$question) {
            http_response_code(404);
            echo json_encode([
                'status' => 'error',
                'message' => 'Question not found.'
            ]);
            exit;
        }

        $pdo->beginTransaction();

        $insert = $pdo->prepare("
            INSERT INTO answers (question_id, user_id, body)
            VALUES (?, ?, ?)
        ");
        $insert->execute([$questionId, $userId, $body]);

        $answerId = (int) $pdo->lastInsertId();

        // Notify the question owner, unless they answered their own question.
        $ownerId = (int) $question['user_id'];

        if ($ownerId !== $userId) {
            $notify = $pdo->prepare("
                INSERT INTO notifications
                    (user_id, actor_id, question_id, answer_id, type, message)
                VALUES (?, ?, ?, ?, 'answer', 'commented on your question.')
            ");

            $notify->execute([
                $ownerId,
                $userId,
                $questionId,
                $answerId
            ]);
        }

        $pdo->commit();

        $answerStmt = $pdo->prepare("
            SELECT
                a.id,
                a.question_id,
                a.user_id,
                a.body,
                a.created_at,
                u.full_name
            FROM answers a
            JOIN users u ON u.id = a.user_id
            WHERE a.id = ?
            LIMIT 1
        ");
        $answerStmt->execute([$answerId]);

        echo json_encode([
            'status' => 'success',
            'message' => 'Answer posted successfully.',
            'answer' => $answerStmt->fetch()
        ], JSON_UNESCAPED_UNICODE);

        exit;
    }

    http_response_code(405);
    echo json_encode([
        'status' => 'error',
        'message' => 'Method not allowed'
    ]);

} catch (Throwable $e) {
    if (isset($pdo) && $pdo->inTransaction()) {
        $pdo->rollBack();
    }

    error_log('Answers API Error: ' . $e->getMessage());

    http_response_code(500);
    echo json_encode([
        'status' => 'error',
        'message' => 'Could not process answer.'
    ]);
}