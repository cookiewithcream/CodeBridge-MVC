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

    // =====================================
    // GET QUESTIONS
    // =====================================

    if ($_SERVER['REQUEST_METHOD'] === 'GET') {

        $sql = "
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
            FROM questions q
            INNER JOIN users u
                ON q.user_id = u.id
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
            ORDER BY q.created_at DESC
        ";

        $stmt = $pdo->query($sql);

        echo json_encode([
            'status' => 'success',
            'questions' => $stmt->fetchAll()
        ], JSON_UNESCAPED_UNICODE);

        exit;
    }

    // =====================================
    // CREATE QUESTION
    // =====================================

    if ($_SERVER['REQUEST_METHOD'] === 'POST') {

        if (empty($_SESSION['user_id'])) {
            http_response_code(401);

            echo json_encode([
                'status' => 'error',
                'message' => 'Please login first.'
            ]);

            exit;
        }

        $data = json_decode(
            file_get_contents('php://input'),
            true
        );

        if (!is_array($data)) {
            http_response_code(400);

            echo json_encode([
                'status' => 'error',
                'message' => 'Invalid JSON'
            ]);

            exit;
        }

        $title = trim((string)($data['title'] ?? ''));
        $body = trim((string)($data['body'] ?? ''));
        $language = $data['language'] ?? 'en';
        $tags = $data['tags'] ?? [];

        if (
            $title === '' ||
            mb_strlen($title) < 12 ||
            mb_strlen($title) > 220 ||
            mb_strlen($body) < 20
        ) {
            http_response_code(422);

            echo json_encode([
                'status' => 'error',
                'message' => 'Please enter a valid title and question details.'
            ]);

            exit;
        }

        if (!in_array($language, ['en', 'ar'], true)) {
            $language = 'en';
        }

        if (is_string($tags)) {
            $tags = explode(',', $tags);
        }

        if (!is_array($tags)) {
            $tags = [];
        }

        $userId = (int)$_SESSION['user_id'];

        $pdo->beginTransaction();

        try {
            $stmt = $pdo->prepare("
                INSERT INTO questions
                    (user_id, title, body, language)
                VALUES (?, ?, ?, ?)
            ");

            $stmt->execute([
                $userId,
                $title,
                $body,
                $language
            ]);

            $questionId = (int)$pdo->lastInsertId();

            foreach ($tags as $tagName) {

                $tagName = trim((string)$tagName);

                if ($tagName === '') {
                    continue;
                }

                $tagName = mb_substr($tagName, 0, 100);

                $findTag = $pdo->prepare("
                    SELECT id FROM tags WHERE name = ? LIMIT 1
                ");

                $findTag->execute([$tagName]);

                $tag = $findTag->fetch();

                if ($tag) {
                    $tagId = (int)$tag['id'];
                } else {
                    $insertTag = $pdo->prepare("
                        INSERT INTO tags (name) VALUES (?)
                    ");

                    $insertTag->execute([$tagName]);
                    $tagId = (int)$pdo->lastInsertId();
                }

                $linkTag = $pdo->prepare("
                    INSERT IGNORE INTO question_tags
                        (question_id, tag_id)
                    VALUES (?, ?)
                ");

                $linkTag->execute([
                    $questionId,
                    $tagId
                ]);
            }

            $pdo->commit();

            http_response_code(201);

            echo json_encode([
                'status' => 'success',
                'message' => 'Question published successfully.',
                'question_id' => $questionId
            ], JSON_UNESCAPED_UNICODE);

            exit;

        } catch (Throwable $e) {
            if ($pdo->inTransaction()) {
                $pdo->rollBack();
            }

            throw $e;
        }
    }

    http_response_code(405);

    echo json_encode([
        'status' => 'error',
        'message' => 'Method not allowed'
    ]);

} catch (Throwable $e) {

    error_log($e->getMessage());

    http_response_code(500);

    echo json_encode([
        'status' => 'error',
        'message' => 'Server error while processing question.'
    ]);
}