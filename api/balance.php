<?php
    require_once __DIR__ . '/db.php';
    require_once __DIR__ . '/response.php';
    require_once __DIR__ . '/guard.php';

    header('Cache-Control: no-store');
    $userId = requireAuth();

    try {
        $pdo = getDB();

        $stmt = $pdo->prepare(
            "SELECT
                w.id,
                w.name,
                w.type,
                w.opening_balance,
                w.opening_balance + COALESCE(
                    SUM(
                        CASE
                            WHEN t.kind = 'income' THEN t.amount
                            WHEN t.kind = 'expense' THEN -t.amount
                            ELSE 0
                        END
                    ), 0
                ) AS balance
            FROM wallets w
            LEFT JOIN transactions t
                ON t.wallet_id = w.id
                AND t.user_id = w.user_id
            WHERE w.user_id = :user_id
            GROUP BY
                w.id,
                w.name,
                w.type,
                w.opening_balance
            ORDER BY w.id ASC"
        );

        $stmt->execute([
            'user_id' => $userId
        ]);

        $wallets = $stmt->fetchAll();
        $totalBalance = 0;

        foreach ($wallets as $wallet) {
            $totalBalance += (int) $wallet['balance'];
        }

        jsonResponse([
            'success' => true,
            'total_balance' => $totalBalance,
            'wallets' => $wallets
        ]);
    } catch (Throwable $e) {
        error_log($e->getMessage());
        jsonError('Unable to retrieve wallet balance.', 500);
    }