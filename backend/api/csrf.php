<?php
declare(strict_types=1);
require_once __DIR__ . '/../bootstrap.php';
setCsrfCookie();
jsonResponse(['status'=>'success','csrf_token'=>$_SESSION['csrf_token']]);
