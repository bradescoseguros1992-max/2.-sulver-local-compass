<?php
declare(strict_types=1);

namespace Sulver;

final class Http
{
    public static function respond(int $status, array $payload, array $headers = []): never
    {
        http_response_code($status);
        foreach ($headers as $name => $value) {
            header($name . ': ' . $value);
        }
        echo json_encode($payload, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
        exit;
    }

    public static function jsonBody(int $maxBytes = 12000): array
    {
        $length = (int) ($_SERVER['CONTENT_LENGTH'] ?? 0);
        if ($length > $maxBytes) {
            self::respond(413, ['error' => 'A solicitação é muito grande.']);
        }

        $raw = file_get_contents('php://input', false, null, 0, $maxBytes + 1);
        if ($raw === false || strlen($raw) > $maxBytes) {
            self::respond(413, ['error' => 'A solicitação é muito grande.']);
        }
        if (trim($raw) === '') {
            return [];
        }

        $data = json_decode($raw);
        if (!$data instanceof \stdClass) {
            self::respond(400, ['error' => 'Envie os dados em formato JSON válido.']);
        }
        return get_object_vars($data);
    }

    public static function requireKeys(array $data, array $allowed): void
    {
        if (array_diff(array_keys($data), $allowed) !== []) {
            self::respond(400, ['error' => 'Confira os dados enviados.']);
        }
    }

    public static function requireSameOrigin(): void
    {
        $origin = (string) ($_SERVER['HTTP_ORIGIN'] ?? '');
        $expectedHost = strtolower((string) ($_SERVER['HTTP_HOST'] ?? ''));
        $parts = $origin !== '' ? parse_url($origin) : false;
        $originHost = is_array($parts) && isset($parts['host'])
            ? strtolower((string) $parts['host'] . (isset($parts['port']) ? ':' . $parts['port'] : ''))
            : '';
        if (
            !is_array($parts) ||
            strtolower((string) ($parts['scheme'] ?? '')) !== 'https' ||
            $expectedHost === '' ||
            $originHost !== $expectedHost
        ) {
            self::respond(403, ['error' => 'A solicitação não pôde ser validada.']);
        }
    }

    public static function clientAddress(): string
    {
        $address = (string) ($_SERVER['REMOTE_ADDR'] ?? 'unknown');
        return filter_var($address, FILTER_VALIDATE_IP) ? $address : 'unknown';
    }

    public static function method(): string
    {
        return strtoupper((string) ($_SERVER['REQUEST_METHOD'] ?? 'GET'));
    }

    public static function route(): string
    {
        $uri = (string) parse_url((string) ($_SERVER['REQUEST_URI'] ?? '/'), PHP_URL_PATH);
        $scriptName = str_replace('\\', '/', (string) ($_SERVER['SCRIPT_NAME'] ?? '/index.php'));
        $scriptDirectory = rtrim(dirname($scriptName), '/');
        if ($scriptDirectory !== '' && str_starts_with($uri, $scriptDirectory)) {
            $uri = substr($uri, strlen($scriptDirectory));
        } elseif (
            basename($scriptName) === 'api.php' &&
            ($uri === '/api' || str_starts_with($uri, '/api/'))
        ) {
            $uri = substr($uri, 4);
        }
        return '/' . trim($uri, '/');
    }
}
