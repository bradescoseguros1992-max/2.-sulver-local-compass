<?php
declare(strict_types=1);

require_once __DIR__ . '/../src/Http.php';
require_once __DIR__ . '/../src/AdminAuth.php';
require_once __DIR__ . '/../src/RateLimiter.php';
require_once __DIR__ . '/../src/Api.php';

use Sulver\AdminAuth;
use Sulver\Api;
use Sulver\Http;

final class AdminTestPdo extends PDO
{
    public function __construct()
    {
    }

    public function prepare(string $query, array $options = []): PDOStatement|false
    {
        return new AdminTestStatement($query);
    }
}

final class AdminTestStatement extends PDOStatement
{
    private array $rows = [];

    public function __construct(private string $query)
    {
    }

    public function execute(?array $params = null): bool
    {
        if (str_contains($this->query, 'SELECT id FROM quote_requests WHERE id = :id')) {
            $this->rows = [['id' => 17]];
        } elseif (str_contains($this->query, 'FROM quote_requests q')) {
            $this->rows = [[
                'id' => 17,
                'name' => 'Contato de teste',
                'phone' => '47999990000',
                'email' => 'contato@example.com',
                'businessType' => null,
                'message' => null,
                'createdAt' => '2026-12-23T00:00:00Z',
                'respondedAt' => '2026-12-23T00:01:00Z',
            ]];
        }
        return true;
    }

    public function fetch(
        int $mode = PDO::FETCH_DEFAULT,
        int $cursorOrientation = PDO::FETCH_ORI_NEXT,
        int $cursorOffset = 0,
    ): mixed {
        return array_shift($this->rows) ?: false;
    }

    public function fetchAll(int $mode = PDO::FETCH_DEFAULT, mixed ...$args): array
    {
        return $this->rows;
    }
}

function runWorker(string $case): void
{
    $_SERVER['REQUEST_URI'] = '/api' . (string) getenv('ADMIN_TEST_ROUTE');
    $_SERVER['SCRIPT_NAME'] = '/api/index.php';
    $_SERVER['REQUEST_METHOD'] = (string) getenv('ADMIN_TEST_METHOD');
    $_SERVER['HTTP_HOST'] = 'sulver.example';
    $_SERVER['HTTP_ORIGIN'] = 'https://sulver.example';
    $_SERVER['CONTENT_LENGTH'] = '0';
    $_SERVER['HTTP_X_CSRF_TOKEN'] = (string) getenv('ADMIN_TEST_CSRF');

    $config = ['admin_password_hash' => password_hash(bin2hex(random_bytes(24)), PASSWORD_DEFAULT)];
    if ($case === 'session-flow') {
        AdminAuth::start();
        $token = AdminAuth::login();
        $_SERVER['HTTP_X_CSRF_TOKEN'] = $token;
        AdminAuth::requireCsrf();
        $cookie = session_get_cookie_params();
        $result = [
            'authenticated' => AdminAuth::isAuthenticated(),
            'csrfValid' => hash_equals($token, $_SERVER['HTTP_X_CSRF_TOKEN']),
            'cookiePath' => $cookie['path'],
            'cookieSecure' => $cookie['secure'],
            'cookieHttpOnly' => $cookie['httponly'],
            'cookieSameSite' => $cookie['samesite'],
        ];
        AdminAuth::logout();
        echo json_encode($result);
        return;
    }
    if ($case === 'csrf-denied' || $case === 'contact-responded') {
        AdminAuth::start();
        $token = AdminAuth::login();
        if ($case === 'contact-responded') {
            $_SERVER['HTTP_X_CSRF_TOKEN'] = $token;
        }
    }

    $api = new Api(new AdminTestPdo(), $config);
    $api->dispatch();
}

function runCase(string $case, string $route, string $method): array
{
    $environment = array_merge($_ENV, [
        'ADMIN_TEST_ROUTE' => $route,
        'ADMIN_TEST_METHOD' => $method,
        'ADMIN_TEST_CSRF' => 'invalid-token',
    ]);
    $process = proc_open(
        [PHP_BINARY, __FILE__, '--worker', $case],
        [0 => ['pipe', 'r'], 1 => ['pipe', 'w'], 2 => ['pipe', 'w']],
        $pipes,
        null,
        $environment
    );
    if (!is_resource($process)) {
        throw new RuntimeException('Could not start PHP test worker');
    }
    fclose($pipes[0]);
    $stdout = stream_get_contents($pipes[1]);
    $stderr = stream_get_contents($pipes[2]);
    fclose($pipes[1]);
    fclose($pipes[2]);
    $exitCode = proc_close($process);
    if ($exitCode !== 0 || $stderr !== '') {
        throw new RuntimeException("Worker {$case} failed: {$stderr}");
    }
    $payload = json_decode(trim($stdout), true);
    if (!is_array($payload)) {
        throw new RuntimeException("Worker {$case} did not return JSON: {$stdout}");
    }
    return $payload;
}

if (($argv[1] ?? '') === '--worker') {
    $case = (string) ($argv[2] ?? '');
    runWorker($case);
    if ($case === 'session-flow') {
        exit(0);
    }
    exit(1);
}

$_SERVER['REQUEST_URI'] = '/api/healthz';
$_SERVER['SCRIPT_NAME'] = '/api.php';
if (Http::route() !== '/healthz') {
    throw new RuntimeException('The root api.php rewrite did not preserve the API route');
}
$_SERVER['REQUEST_URI'] = '/api.php';
if (Http::route() !== '/api.php') {
    throw new RuntimeException('Direct api.php requests were not preserved');
}

$session = runCase('session', '/admin/session', 'GET');
if (($session['error'] ?? '') !== 'Autenticação necessária.') {
    throw new RuntimeException('Unauthenticated session lookup did not fail closed');
}

$dashboard = runCase('dashboard', '/admin/dashboard', 'GET');
if (($dashboard['error'] ?? '') !== 'Autenticação necessária.') {
    throw new RuntimeException('Unauthenticated dashboard request did not fail closed');
}

$contacts = runCase('contacts', '/admin/contacts', 'GET');
if (($contacts['error'] ?? '') !== 'Autenticação necessária.') {
    throw new RuntimeException('Unauthenticated contact lookup did not fail closed');
}

$history = runCase('history', '/admin/conversations', 'GET');
if (($history['error'] ?? '') !== 'Autenticação necessária.') {
    throw new RuntimeException('Unauthenticated conversation lookup did not fail closed');
}

$csrf = runCase('csrf-denied', '/admin/contacts/17/responded', 'POST');
if (($csrf['error'] ?? '') !== 'A solicitação não pôde ser validada.') {
    throw new RuntimeException('Contact action without a valid CSRF token was not rejected');
}

$contact = runCase('contact-responded', '/admin/contacts/17/responded', 'POST');
if (($contact['contact']['id'] ?? 0) !== 17 || empty($contact['contact']['respondedAt'])) {
    throw new RuntimeException('Authenticated contact action did not return the updated contact');
}

$sessionFlow = runCase('session-flow', '/healthz', 'GET');
if (
    ($sessionFlow['authenticated'] ?? false) !== true ||
    ($sessionFlow['csrfValid'] ?? false) !== true ||
    ($sessionFlow['cookiePath'] ?? '') !== '/api/admin' ||
    ($sessionFlow['cookieSecure'] ?? false) !== true ||
    ($sessionFlow['cookieHttpOnly'] ?? false) !== true ||
    ($sessionFlow['cookieSameSite'] ?? '') !== 'Strict'
) {
    throw new RuntimeException('Admin session or cookie protections are incomplete');
}

$hash = password_hash(bin2hex(random_bytes(24)), PASSWORD_DEFAULT);
if (!AdminAuth::isConfigured(['admin_password_hash' => $hash]) ||
    AdminAuth::isConfigured(['admin_password_hash' => 'not-a-password-hash'])) {
    throw new RuntimeException('Admin hash validation is not fail-closed');
}

echo "Admin API smoke checks passed: unauthenticated access, CSRF protection, session hash validation, and contact response.\n";
