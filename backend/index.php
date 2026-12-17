<?php
declare(strict_types=1);

header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store');

header('Access-Control-Allow-Origin: http://localhost');
header('Access-Control-Allow-Methods: GET, POST, PATCH, DELETE, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type, Authorization');

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(204);
    exit;
}

function respond(int $status, array $data): void
{
    http_response_code($status);

    echo json_encode(
        $data,
        JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES
    );

    exit;
}

if ($_SERVER['REQUEST_METHOD'] !== 'GET') {
    respond(405, [
        'status' => 'error',
        'message' => 'Method not allowed'
    ]);
}

require_once __DIR__ . '/config/database.php';

try {
    $pdo = db();

    $pdo->query('SELECT 1');

    respond(200, [
        'status' => 'ok',
        'message' => 'CodeBridge API is running.',
        'database' => 'connected',
        'version' => '1.0.0'
    ]);

} catch (Throwable $e) {

    error_log($e->getMessage());

    respond(500, [
        'status' => 'error',
        'message' => 'Database connection failed.'
    ]);
}
