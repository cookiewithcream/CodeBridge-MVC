<?php
require_once __DIR__ . '/../config/security.php';
if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    blockRequest(405, 'Method not allowed.');
}
$_SESSION = [];
session_destroy();
echo '{"status":"success"}';
