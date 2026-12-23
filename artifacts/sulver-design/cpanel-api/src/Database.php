<?php
declare(strict_types=1);

namespace Sulver;

use PDO;

final class Database
{
    public static function connect(array $config): PDO
    {
        $host = (string) $config['db_host'];
        $port = (int) ($config['db_port'] ?? 3306);
        $name = (string) $config['db_name'];
        $charset = 'utf8mb4';
        $pdo = new PDO(
            "mysql:host={$host};port={$port};dbname={$name};charset={$charset}",
            (string) $config['db_user'],
            (string) $config['db_password'],
            [
                PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
                PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
                PDO::ATTR_EMULATE_PREPARES => false,
                PDO::MYSQL_ATTR_INIT_COMMAND => "SET NAMES utf8mb4 COLLATE utf8mb4_unicode_ci",
            ]
        );
        $pdo->exec("SET time_zone = '+00:00'");
        return $pdo;
    }
}
