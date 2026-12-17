<?php
declare(strict_types=1);
require_once __DIR__ . '/auth.php';

ini_set('display_errors', '0');
ini_set('log_errors', '1');
header_remove('X-Powered-By');
header('X-Content-Type-Options: nosniff');
header('X-Frame-Options: DENY');
header('Referrer-Policy: same-origin');
header('Cache-Control: no-store');

startAppSession();
setCsrfCookie();

function jsonResponse(array $payload, int $status = 200): never
{
    http_response_code($status);
    header('Content-Type: application/json; charset=utf-8');
    echo json_encode($payload, JSON_UNESCAPED_UNICODE | JSON_INVALID_UTF8_SUBSTITUTE);
    exit;
}

function requestJson(): array
{
    $data = json_decode((string)file_get_contents('php://input'), true);
    if (!is_array($data)) jsonResponse(['status' => 'error', 'message' => 'Invalid JSON request.'], 400);
    return $data;
}

function requireMethod(array $allowed): void
{
    $method = strtoupper($_SERVER['REQUEST_METHOD'] ?? 'GET');
    if (!in_array($method, $allowed, true)) {
        header('Allow: ' . implode(', ', $allowed));
        jsonResponse(['status' => 'error', 'message' => 'Method not allowed.'], 405);
    }
}

function enforceCsrf(): void
{
    $method = strtoupper($_SERVER['REQUEST_METHOD'] ?? 'GET');
    if (in_array($method, ['GET', 'HEAD', 'OPTIONS'], true)) return;
    $provided = (string)($_SERVER['HTTP_X_CSRF_TOKEN'] ?? '');
    $expected = (string)($_SESSION['csrf_token'] ?? '');
    if ($provided === '' || $expected === '' || !hash_equals($expected, $provided)) {
        jsonResponse(['status' => 'error', 'message' => 'Security token expired. Refresh and try again.'], 403);
    }
}

function rateLimit(string $key, int $max, int $seconds): void
{
    $file = sys_get_temp_dir() . '/cb_rl_' . hash('sha256', __DIR__ . $key);
    $handle = fopen($file, 'c+');
    if (!$handle) return;
    flock($handle, LOCK_EX);
    $hits = json_decode((string)stream_get_contents($handle), true);
    if (!is_array($hits)) $hits = [];
    $now = time();
    $hits = array_values(array_filter($hits, static function($time) use ($now, $seconds) {
        return is_numeric($time) && (int)$time > $now - $seconds;
    }));
    $blocked = count($hits) >= $max;
    if (!$blocked) $hits[] = $now;
    ftruncate($handle, 0);
    rewind($handle);
    fwrite($handle, json_encode($hits));
    fflush($handle);
    flock($handle, LOCK_UN);
    fclose($handle);
    if ($blocked) {
        header('Retry-After: ' . $seconds);
        jsonResponse(['status'=>'error','message'=>'Too many requests. Please wait and try again.'], 429);
    }
}

// Public endpoints are limited to authentication and CSRF bootstrap.
$public = ['login.php', 'register.php', 'verify.php', 'csrf.php', 'logout.php'];
$script = basename($_SERVER['SCRIPT_NAME'] ?? '');
$ip = $_SERVER['REMOTE_ADDR'] ?? 'unknown';
rateLimit('all|' . $ip, 300, 60);
if (!in_array($script, $public, true)) requireLogin();
if (!in_array($script, ['csrf.php'], true) && !in_array($_SERVER['REQUEST_METHOD'] ?? 'GET', ['GET','HEAD','OPTIONS'], true)) {
    $limits = ['login.php'=>[10,60], 'register.php'=>[10,60], 'verify.php'=>[10,60], 'upload-profile-image.php'=>[10,60]];
    $limit = $limits[$script] ?? [60,60];
    rateLimit($script . '|' . $ip, $limit[0], $limit[1]);
}
enforceCsrf();

set_exception_handler(function (Throwable $e): void {
    error_log('[CodeBridge] ' . $e);
    jsonResponse(['status' => 'error', 'message' => 'An unexpected server error occurred.'], 500);
});
