<?php
declare(strict_types=1);
require_once __DIR__ . '/../config/security.php';

header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store');

// Load authentication and database configuration
require_once __DIR__ . '/../config/auth.php';
require_once __DIR__ . '/../config/database.php';
require_once __DIR__ . '/../config/mail.php';

// Start the application session using the shared configuration
startAppSession();

function respond(int $status, array $data): void
{
    http_response_code($status);

    echo json_encode(
        $data,
        JSON_UNESCAPED_UNICODE
    );

    exit;
}

// Only POST is allowed
if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    respond(405, [
        'status' => 'error',
        'message' => 'Method not allowed'
    ]);
}

// Read JSON input
$data = json_decode(
    file_get_contents('php://input'),
    true
);

if (!is_array($data)) {
    respond(400, [
        'status' => 'error',
        'message' => 'Invalid JSON'
    ]);
}

// Validate input
$emailInput = $data['email'] ?? '';
$password = $data['password'] ?? '';

if (!is_string($emailInput) || !is_string($password)) {
    respond(422, [
        'status' => 'error',
        'message' => 'Valid email and password are required'
    ]);
}

$email = strtolower(trim($emailInput));

if (
    !filter_var($email, FILTER_VALIDATE_EMAIL) ||
    $password === ''
) {
    respond(422, [
        'status' => 'error',
        'message' => 'Valid email and password are required'
    ]);
}

try {

    $pdo = db();

    $stmt = $pdo->prepare(
        'SELECT id, full_name, email, password, role, is_verified
         FROM users
         WHERE email = ?
         LIMIT 1'
    );

    $stmt->execute([$email]);

    $user = $stmt->fetch(PDO::FETCH_ASSOC);

    // Check credentials
    if (
        !$user ||
        !password_verify($password, $user['password'])
    ) {
        respond(401, [
            'status' => 'error',
            'message' => 'Invalid email or password'
        ]);
    }

    // الإيميل لسه متأكدش: ابعت كود ومتدخلوش
    if (!$user['is_verified']) {
        session_regenerate_id(true);
        $_SESSION = ['pending_user_id' => (int) $user['id']];
        sendVerifyCode($pdo, (int) $user['id'], $user['email']);
        respond(200, ['status' => 'verify', 'requires_verification' => true]);
    }

    // Regenerate session ID after successful authentication
    session_regenerate_id(true);

    // Store authenticated user information
    $_SESSION['user_id'] = (int) $user['id'];
    $_SESSION['user_role'] = $user['role'];

    respond(200, [
        'status' => 'success',
        'message' => 'Login successful',
        'user' => [
            'id' => (int) $user['id'],
            'full_name' => $user['full_name'],
            'email' => $user['email'],
            'role' => $user['role']
        ]
    ]);

} catch (Throwable $e) {

    error_log('[LOGIN ERROR] ' . $e->getMessage());

    respond(500, [
        'status' => 'error',
        'message' => 'Server error'
    ]);
}
