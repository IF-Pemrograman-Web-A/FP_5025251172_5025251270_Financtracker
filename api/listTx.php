<?php

require_once __DIR__ . '/validateTx.php';

function transactionSelect(): string
{
    return "
        SELECT
            t.id,
            t.wallet_id,
            t.category_id,
            t.kind,
            t.amount,
            t.tx_date,
            t.note,
            w.name AS wallet_name,
            c.name AS category_name,
            c.icon,
            CASE
                WHEN t.receipt_path IS NOT NULL
                AND t.receipt_path <> ''
                THEN 1
                ELSE 0
            END AS has_receipt
        FROM transactions t
        JOIN wallets w
            ON t.wallet_id = w.id
            AND t.user_id = w.user_id
        JOIN categories c
            ON t.category_id = c.id
            AND t.user_id = c.user_id
        WHERE t.user_id = :user_id
    ";
}

function getTransaction(
    PDO $pdo,
    int $userId,
    int $id
): array {
    $sql = transactionSelect();

    $sql .= ' AND t.id = :id';

    $stmt = $pdo->prepare($sql);

    $stmt->execute([
        'user_id' => $userId,
        'id' => $id
    ]);

    $transaction = $stmt->fetch();

    if (!$transaction) {
        jsonError('Transaction not found.', 404);
    }

    return $transaction;
}

function listTransactions(
    PDO $pdo,
    int $userId,
    array $filters
): array {
    $sql = transactionSelect();

    $params = [
        'user_id' => $userId
    ];

    // Filter by wallet.
    if (isset($filters['wallet_id']) && $filters['wallet_id'] !== '') {
        $sql .= ' AND t.wallet_id = :wallet_id';

        $params['wallet_id'] = txPositiveInt(
            $filters['wallet_id'],
            'wallet'
        );
    }

    $from = $filters['from'] ?? '';
    $to = $filters['to'] ?? '';

    // Filter by start date.
    if ($from !== '') {
        if (!validTxDate($from)) {
            jsonError('Invalid start date.', 422);
        }

        $sql .= ' AND t.tx_date >= :date_from';
        $params['date_from'] = $from;
    }

    // Filter by end date.
    if ($to !== '') {
        if (!validTxDate($to)) {
            jsonError('Invalid end date.', 422);
        }

        $sql .= ' AND t.tx_date <= :date_to';
        $params['date_to'] = $to;
    }

    if ($from !== '' && $to !== '' && $from > $to) {
        jsonError('Start date must not exceed end date.', 422);
    }

    // Display the newest transactions first.
    $sql .= ' ORDER BY t.tx_date DESC, t.id DESC';

    $stmt = $pdo->prepare($sql);
    $stmt->execute($params);

    return $stmt->fetchAll();
}
