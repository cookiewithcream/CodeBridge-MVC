<?php
declare(strict_types=1);
require_once __DIR__ . '/../config/security.php';

if (session_status() === PHP_SESSION_NONE) {
    session_start();
}

header('Content-Type: application/json; charset=utf-8');

require_once __DIR__ . '/../config/database.php';

function sendResponse($status, $data, $code = 200) {
    http_response_code($code);

    echo json_encode(
        array_merge(['status' => $status], $data),
        JSON_UNESCAPED_UNICODE
    );

    exit;
}

if (empty($_SESSION['user_id'])) {
    sendResponse('error', [
        'message' => 'Please login first.'
    ], 401);
}

$userId = (int) $_SESSION['user_id'];

try {
    $pdo = db();

    // GET NOTIFICATIONS
    if ($_SERVER['REQUEST_METHOD'] === 'GET') {

        $stmt = $pdo->prepare("
            SELECT
                n.id,
                n.user_id,
                n.actor_id,
                n.question_id,
                n.answer_id,
                n.type,
                n.message,
                n.is_read,
                n.created_at,
                u.full_name AS actor_name,
                q.title AS question_title
            FROM notifications n
            LEFT JOIN users u ON u.id = n.actor_id
            LEFT JOIN questions q ON q.id = n.question_id
            WHERE n.user_id = ?
            ORDER BY n.created_at DESC
            LIMIT 100
        ");

        $stmt->execute([$userId]);

        $notifications = $stmt->fetchAll(PDO::FETCH_ASSOC);

        // Count unread notifications from the returned rows.
        $unreadCount = 0;

        foreach ($notifications as $notification) {
            if ((int) $notification['is_read'] === 0) {
                $unreadCount++;
            }
        }

        sendResponse('success', [
            'notifications' => $notifications,
            'unread_count' => $unreadCount
        ]);
    }

    // MARK NOTIFICATIONS AS READ
    if ($_SERVER['REQUEST_METHOD'] === 'POST') {

        $input = json_decode(
            file_get_contents('php://input'),
            true
        );

        if (!is_array($input)) {
            sendResponse('error', [
                'message' => 'Invalid request data.'
            ], 400);
        }

        // Mark all as read
        if (!empty($input['mark_all_read'])) {

            $stmt = $pdo->prepare("
                UPDATE notifications
                SET is_read = 1
                WHERE user_id = ?
            ");

            $stmt->execute([$userId]);

            sendResponse('success', [
                'message' => 'All notifications marked as read.',
                'unread_count' => 0
            ]);
        }

        // Mark one as read
        $notificationId = filter_var(
            $input['notification_id'] ?? null,
            FILTER_VALIDATE_INT
        );

        if (!$notificationId || $notificationId <= 0) {
            sendResponse('error', [
                'message' => 'Invalid notification ID.'
            ], 400);
        }

        $stmt = $pdo->prepare("
            UPDATE notifications
            SET is_read = 1
            WHERE id = ?
            AND user_id = ?
        ");

        $stmt->execute([
            $notificationId,
            $userId
        ]);

        sendResponse('success', [
            'message' => 'Notification marked as read.'
        ]);
    }

    sendResponse('error', [
        'message' => 'Method not allowed.'
    ], 405);

} catch (Throwable $e) {

    error_log('Notifications API Error: ' . $e->getMessage());

    sendResponse('error', [
        'message' => 'Server error.'
    ], 500);
}