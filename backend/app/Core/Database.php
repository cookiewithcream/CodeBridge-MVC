<?php
declare(strict_types=1);
namespace CodeBridge\Core;
final class Database
{
    public static function connection(): \PDO { return \db(); }
}
