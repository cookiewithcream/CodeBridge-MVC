<?php
declare(strict_types=1);
require_once __DIR__ . '/config/database.php';
require_once __DIR__ . '/config/security.php';

spl_autoload_register(function(string $class): void {
    $prefix='CodeBridge\\';
    if(strncmp($class,$prefix,strlen($prefix))!==0)return;
    $relative=substr($class,strlen($prefix));
    $path=__DIR__.'/app/'.str_replace('\\','/',$relative).'.php';
    if(is_file($path))require_once $path;
});
