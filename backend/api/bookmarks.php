<?php
declare(strict_types=1);
require_once __DIR__ . '/../bootstrap.php';
$controller = new \CodeBridge\Controllers\InteractionController();
$controller->bookmarks();
