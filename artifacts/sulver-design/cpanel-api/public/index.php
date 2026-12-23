<?php
declare(strict_types=1);

ini_set('display_errors', '0');
header('Content-Type: application/json; charset=utf-8');
header('X-Content-Type-Options: nosniff');
header('Cache-Control: no-store');
header('Referrer-Policy: no-referrer');

$appPath = getenv('SULVER_APP_PATH');
$resolvedAppPath = $appPath ? realpath($appPath) : false;
$documentRoot = isset($_SERVER['DOCUMENT_ROOT']) ? realpath($_SERVER['DOCUMENT_ROOT']) : false;
if (
    !$resolvedAppPath ||
    !$documentRoot ||
    str_starts_with($resolvedAppPath . DIRECTORY_SEPARATOR, $documentRoot . DIRECTORY_SEPARATOR) ||
    !is_file($resolvedAppPath . '/src/bootstrap.php')
) {
    error_log('[sulver-api] Private application directory is unavailable');
    http_response_code(500);
    echo json_encode(['error' => 'Serviço indisponível no momento.']);
    exit;
}

require $resolvedAppPath . '/src/bootstrap.php';
