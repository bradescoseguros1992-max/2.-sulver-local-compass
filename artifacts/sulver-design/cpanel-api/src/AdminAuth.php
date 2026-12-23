<?php
declare(strict_types=1);

namespace Sulver;

final class AdminAuth
{
    private const SESSION_NAME = 'sulver_admin';
    private const IDLE_TIMEOUT_SECONDS = 1800;

    public static function isConfigured(array $config): bool
    {
        $hash = $config['admin_password_hash'] ?? null;
        if (!is_string($hash) || trim($hash) === '') {
            return false;
        }

        $info = password_get_info($hash);
        return ($info['algoName'] ?? 'unknown') !== 'unknown';
    }

    public static function start(): void
    {
        if (session_status() === PHP_SESSION_ACTIVE) {
            return;
        }
        if (headers_sent()) {
            throw new \RuntimeException('Session headers were already sent');
        }

        ini_set('session.use_strict_mode', '1');
        ini_set('session.use_only_cookies', '1');
        ini_set('session.gc_maxlifetime', (string) self::IDLE_TIMEOUT_SECONDS);
        session_name(self::SESSION_NAME);
        session_set_cookie_params([
            'lifetime' => 0,
            'path' => '/api/admin',
            'secure' => true,
            'httponly' => true,
            'samesite' => 'Strict',
        ]);
        if (!session_start()) {
            throw new \RuntimeException('Admin session could not be started');
        }
    }

    public static function login(): string
    {
        if (session_status() !== PHP_SESSION_ACTIVE) {
            throw new \RuntimeException('Admin session is not active');
        }
        if (!session_regenerate_id(true)) {
            throw new \RuntimeException('Admin session could not be renewed');
        }
        $_SESSION = [
            'admin_authenticated' => true,
            'last_activity' => time(),
            'csrf_token' => bin2hex(random_bytes(32)),
        ];
        return (string) $_SESSION['csrf_token'];
    }

    public static function requireAuthenticated(): void
    {
        if (session_status() !== PHP_SESSION_ACTIVE || !self::isAuthenticated()) {
            Http::respond(401, ['error' => 'Autenticação necessária.']);
        }
    }

    public static function isAuthenticated(): bool
    {
        if (session_status() !== PHP_SESSION_ACTIVE || ($_SESSION['admin_authenticated'] ?? false) !== true) {
            return false;
        }

        $lastActivity = (int) ($_SESSION['last_activity'] ?? 0);
        if ($lastActivity < 1 || time() - $lastActivity > self::IDLE_TIMEOUT_SECONDS) {
            $_SESSION = [];
            session_regenerate_id(true);
            return false;
        }
        $_SESSION['last_activity'] = time();
        return true;
    }

    public static function csrfToken(): string
    {
        if (session_status() !== PHP_SESSION_ACTIVE) {
            throw new \RuntimeException('Admin session is not active');
        }
        if (!isset($_SESSION['csrf_token']) || !is_string($_SESSION['csrf_token'])) {
            $_SESSION['csrf_token'] = bin2hex(random_bytes(32));
        }
        return $_SESSION['csrf_token'];
    }

    public static function requireCsrf(): void
    {
        $provided = (string) ($_SERVER['HTTP_X_CSRF_TOKEN'] ?? '');
        $expected = (string) ($_SESSION['csrf_token'] ?? '');
        if ($provided === '' || $expected === '' || !hash_equals($expected, $provided)) {
            Http::respond(403, ['error' => 'A solicitação não pôde ser validada.']);
        }
    }

    public static function logout(): void
    {
        if (session_status() !== PHP_SESSION_ACTIVE) {
            return;
        }
        $_SESSION = [];
        $params = session_get_cookie_params();
        setcookie(session_name(), '', [
            'expires' => time() - 42000,
            'path' => (string) ($params['path'] ?? '/api'),
            'secure' => true,
            'httponly' => true,
            'samesite' => 'Strict',
        ]);
        session_destroy();
    }
}
