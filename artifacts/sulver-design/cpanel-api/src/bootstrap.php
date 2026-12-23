<?php
declare(strict_types=1);

use Sulver\Api;
use Sulver\Database;

require_once __DIR__ . '/Database.php';
require_once __DIR__ . '/Http.php';
require_once __DIR__ . '/RateLimiter.php';
require_once __DIR__ . '/AdminAuth.php';
require_once __DIR__ . '/GeminiClient.php';
require_once __DIR__ . '/Api.php';

set_exception_handler(static function (Throwable $error): void {
    error_log('[sulver-api] Unhandled exception: ' . get_class($error));
    Sulver\Http::respond(500, ['error' => 'Não foi possível concluir a solicitação agora.']);
});

try {
    $configPath = getenv('SULVER_CONFIG_PATH');
    $resolvedConfigPath = $configPath ? realpath($configPath) : false;
    $documentRoot = isset($_SERVER['DOCUMENT_ROOT']) ? realpath($_SERVER['DOCUMENT_ROOT']) : false;
    if (
        !$resolvedConfigPath ||
        !$documentRoot ||
        str_starts_with($resolvedConfigPath, $documentRoot . DIRECTORY_SEPARATOR) ||
        !is_file($resolvedConfigPath)
    ) {
        throw new RuntimeException('Private configuration is unavailable');
    }

    $config = require $resolvedConfigPath;
    if (!is_array($config)) {
        throw new RuntimeException('Invalid private configuration');
    }
    foreach (['db_host', 'db_name', 'db_user', 'db_password', 'app_key', 'gemini_api_key'] as $key) {
        if (!isset($config[$key]) || !is_string($config[$key]) || trim($config[$key]) === '') {
            throw new RuntimeException('Required private configuration is missing');
        }
    }
    if (
        strlen((string) $config['app_key']) < 32 ||
        $config['app_key'] === 'SUBSTITUA_POR_UMA_CHAVE_ALEATORIA_LONGA' ||
        $config['gemini_api_key'] === 'SUA_CHAVE_GEMINI'
    ) {
        throw new RuntimeException('Private configuration contains an example value');
    }

    $pdo = Database::connect($config);
    $api = new Api($pdo, $config);
    $api->dispatch();
} catch (Throwable $error) {
    error_log('[sulver-api] Startup or request failure: ' . get_class($error));
    Http::respond(500, ['error' => 'Não foi possível concluir a solicitação agora.']);
}
