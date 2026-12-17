<?php
declare(strict_types=1);
require_once __DIR__ . '/../config/security.php';

if (session_status() === PHP_SESSION_NONE) {
    session_start();
}

header('Content-Type: application/json; charset=utf-8');

require_once __DIR__ . '/../config/database.php';

try {
    if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
        http_response_code(405);
        echo json_encode([
            'status' => 'error',
            'message' => 'Method not allowed'
        ]);
        exit;
    }

    if (empty($_SESSION['user_id'])) {
        http_response_code(401);
        echo json_encode([
            'status' => 'error',
            'message' => 'Please login before voting.'
        ]);
        exit;
    }

    $data = json_decode(file_get_contents('php://input'), true);

    $questionId = filter_var(
        $data['question_id'] ?? null,
        FILTER_VALIDATE_INT
    );

    $voteValue = filter_var(
        $data['vote_value'] ?? null,
        FILTER_VALIDATE_INT
    );

    if (!$questionId || !in_array($voteValue, [1, -1], true)) {
        http_response_code(400);
        echo json_encode([
            'status' => 'error',
            'message' => 'Invalid question or vote value.'
        ]);
        exit;
    }

    $pdo = db();
    $userId = (int) $_SESSION['user_id'];

    $check = $pdo->prepare(
        "SELECT id, user_id FROM questions WHERE id = ? LIMIT 1"
    );
    $check->execute([$questionId]);
    $question = $check->fetch();

    if (!$question) {
        http_response_code(404);
        echo json_encode([
            'status' => 'error',
            'message' => 'Question not found.'
        ]);
        exit;
    }

    $find = $pdo->prepare("
        SELECT id, vote_value
        FROM question_votes
        WHERE question_id = ? AND user_id = ?
        LIMIT 1
    ");
    $find->execute([$questionId, $userId]);
    $existing = $find->fetch();

    if ($existing) {
        if ((int) $existing['vote_value'] === $voteValue) {
            $delete = $pdo->prepare(
                "DELETE FROM question_votes WHERE id = ?"
            );
            $delete->execute([(int) $existing['id']]);
            $message = 'Vote removed.';
        } else {
            $update = $pdo->prepare("
                UPDATE question_votes
                SET vote_value = ?
                WHERE id = ?
            ");
            $update->execute([
                $voteValue,
                (int) $existing['id']
            ]);
            $message = 'Vote updated.';
        }
    } else {
        $insert = $pdo->prepare("
            INSERT INTO question_votes
                (question_id, user_id, vote_value)
            VALUES (?, ?, ?)
        ");
        $insert->execute([
            $questionId,
            $userId,
            $voteValue
        ]);

        $message = 'Vote saved.';

        // Notify the question owner about the new vote.
        $ownerId = (int) $question['user_id'];

        if ($ownerId !== $userId) {
            $notificationMessage = $voteValue === 1
                ? 'upvoted your question.'
                : 'downvoted your question.';

            $notify = $pdo->prepare("
                INSERT INTO notifications
                    (user_id, actor_id, question_id, type, message)
                VALUES (?, ?, ?, 'vote', ?)
            ");

            $notify->execute([
                $ownerId,
                $userId,
                $questionId,
                $notificationMessage
            ]);
        }
    }

    $scoreQuery = $pdo->prepare("
        SELECT COALESCE(SUM(vote_value), 0)
        FROM question_votes
        WHERE question_id = ?
    ");
    $scoreQuery->execute([$questionId]);
    $score = (int) $scoreQuery->fetchColumn();

    echo json_encode([
        'status' => 'success',
        'message' => $message,
        'score' => $score
    ], JSON_UNESCAPED_UNICODE);

} catch (Throwable $e) {
    error_log('Vote API Error: ' . $e->getMessage());

    http_response_code(500);
    echo json_encode([
        'status' => 'error',
        'message' => 'Could not save vote.'
    ]);
}