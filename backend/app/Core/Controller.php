<?php
declare(strict_types=1);
namespace CodeBridge\Core;
abstract class Controller
{
    protected function input(): array
    {
        $data = json_decode((string)file_get_contents('php://input'), true);
        if (!is_array($data)) Response::json(['status'=>'error','message'=>'Invalid JSON request.'], 400);
        return $data;
    }
    protected function method(array $allowed): void
    {
        if (!in_array($_SERVER['REQUEST_METHOD'] ?? 'GET', $allowed, true)) {
            header('Allow: '.implode(', ', $allowed));
            Response::json(['status'=>'error','message'=>'Method not allowed.'], 405);
        }
    }
    protected function userId(): int { return \requireLogin(); }
}
