<?php
declare(strict_types=1);

/**
 * Central PDO connection.
 * Local defaults target a NEW Q&A database and do not overwrite the old database.
 * Override with environment variables or backend/config/local.php.
 */
function db(): PDO
{
    static $pdo = null;
    if ($pdo instanceof PDO) return $pdo;

    $settings = [
        'host' => getenv('CB_DB_HOST') ?: '127.0.0.1',
        'name' => getenv('CB_DB_NAME') ?: 'codebridge_qna',
        'user' => getenv('CB_DB_USER') ?: 'root',
        'pass' => getenv('CB_DB_PASS') !== false ? getenv('CB_DB_PASS') : '',
    ];

    $local = __DIR__ . '/local.php';
    if (is_file($local)) {
        $override = require $local;
        if (is_array($override)) $settings = array_merge($settings, $override);
    }

    $dsn = sprintf('mysql:host=%s;dbname=%s;charset=utf8mb4', $settings['host'], $settings['name']);
    $pdo = new PDO($dsn, $settings['user'], $settings['pass'], [
        PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
        PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
        PDO::ATTR_EMULATE_PREPARES => false,
    ]);
    return $pdo;
}
