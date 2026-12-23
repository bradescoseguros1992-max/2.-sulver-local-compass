<?php
declare(strict_types=1);

namespace Sulver;

use PDO;

final class RateLimiter
{
    public static function allow(PDO $pdo, array $config, string $scope, int $limit, int $windowSeconds): bool
    {
        $address = Http::clientAddress();
        $subjectHash = hash_hmac('sha256', $address, (string) $config['app_key']);
        $pdo->beginTransaction();
        try {
            $insert = $pdo->prepare(
                'INSERT IGNORE INTO api_rate_limits (scope, subject_hash, window_started_at, request_count)
                 VALUES (:scope, :subject_hash, UTC_TIMESTAMP(), 0)'
            );
            $insert->execute(['scope' => $scope, 'subject_hash' => $subjectHash]);

            $select = $pdo->prepare(
                'SELECT window_started_at, request_count FROM api_rate_limits
                 WHERE scope = :scope AND subject_hash = :subject_hash FOR UPDATE'
            );
            $select->execute(['scope' => $scope, 'subject_hash' => $subjectHash]);
            $row = $select->fetch();
            if (!$row) {
                throw new \RuntimeException('Rate limit row could not be locked');
            }

            $startedAt = strtotime((string) $row['window_started_at'] . ' UTC');
            if ($startedAt === false || time() - $startedAt >= $windowSeconds) {
                $update = $pdo->prepare(
                    'UPDATE api_rate_limits SET window_started_at = UTC_TIMESTAMP(), request_count = 1
                     WHERE scope = :scope AND subject_hash = :subject_hash'
                );
                $update->execute(['scope' => $scope, 'subject_hash' => $subjectHash]);
                $count = 1;
            } else {
                $count = (int) $row['request_count'] + 1;
                $update = $pdo->prepare(
                    'UPDATE api_rate_limits SET request_count = :request_count
                     WHERE scope = :scope AND subject_hash = :subject_hash'
                );
                $update->execute([
                    'request_count' => $count,
                    'scope' => $scope,
                    'subject_hash' => $subjectHash,
                ]);
            }
            $pdo->commit();
            return $count <= $limit;
        } catch (\Throwable $error) {
            if ($pdo->inTransaction()) {
                $pdo->rollBack();
            }
            throw $error;
        }
    }
}
