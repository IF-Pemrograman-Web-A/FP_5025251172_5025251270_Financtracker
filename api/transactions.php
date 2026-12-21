<?php

require_once __DIR__ . '/db.php';
require_once __DIR__ . '/response.php';
require_once __DIR__ . '/guard.php';
require_once __DIR__ . '/validateTx.php';
require_once __DIR__ . '/listTx.php';

function readTxInput(): array
{
    $input = json_decode(file_get_contents('php://input'), true);

    if (!is_array($input)) {
        jsonError('Invalid JSON body.', 400);
    }

    return $input;
}

$method = $_SERVER['REQUEST_METHOD'];

try {
    $userId = requireAuth();
    $pdo = getDB();

    // READ
    if ($method === 'GET') {
        if (isset($_GET['id'])) {
            $id = txPositiveInt($_GET['id'], 'id');

            $transaction = getTransaction(
                $pdo,
                $userId,
                $id
            );

            jsonResponse([
                'success' => true,
                'transaction' => $transaction
            ]);
        }

        $transactions = listTransactions(
            $pdo,
            $userId,
            $_GET
        );

        jsonResponse([
            'success' => true,
            'transactions' => $transactions
        ]);
    }

    // CREATE
    if ($method === 'POST') {
        $input = readTxInput();

        $data = validateTx(
            $pdo,
            $input,
            $userId
        );

        $stmt = $pdo->prepare(
            'INSERT INTO transactions (
                user_id,
                wallet_id,
                category_id,
                kind,
                amount,
                tx_date,
                note
            ) VALUES (
                :user_id,
                :wallet_id,
                :category_id,
                :kind,
                :amount,
                :tx_date,
                :note
            )'
        );

        $stmt->execute(array_merge(
            ['user_id' => $userId],
            $data
        ));

        jsonResponse([
            'success' => true,
            'message' => 'Transaction created successfully.',
            'id' => (int) $pdo->lastInsertId()
        ], 201);
    }

    // UPDATE
    if ($method === 'PUT') {
        $id = txPositiveInt(
            $_GET['id'] ?? null,
            'id'
        );

        // Check transaction ownership.
        getTransaction($pdo, $userId, $id);

        $input = readTxInput();

        $data = validateTx(
            $pdo,
            $input,
            $userId
        );

        $stmt = $pdo->prepare(
            'UPDATE transactions SET
                wallet_id = :wallet_id,
                category_id = :category_id,
                kind = :kind,
                amount = :amount,
                tx_date = :tx_date,
                note = :note
             WHERE id = :id
             AND user_id = :user_id'
        );

        $stmt->execute(array_merge(
            $data,
            [
                'id' => $id,
                'user_id' => $userId
            ]
        ));

        jsonResponse([
            'success' => true,
            'message' => 'Transaction updated successfully.',
            'id' => $id
        ]);
    }

    // DELETE
    if ($method === 'DELETE') {
        $id = txPositiveInt(
            $_GET['id'] ?? null,
            'id'
        );

        $transaction = getTransaction(
            $pdo,
            $userId,
            $id
        );

        if ((int) $transaction['has_receipt'] === 1) {
            jsonError(
                'Remove the receipt before deleting this transaction.',
                409
            );
        }

        $stmt = $pdo->prepare(
            "DELETE FROM transactions
             WHERE id = :id
             AND user_id = :user_id
             AND (
                 receipt_path IS NULL
                 OR receipt_path = ''
             )"
        );

        $stmt->execute([
            'id' => $id,
            'user_id' => $userId
        ]);

        if ($stmt->rowCount() === 0) {
            jsonError('Transaction could not be deleted.', 409);
        }

        jsonResponse([
            'success' => true,
            'message' => 'Transaction deleted successfully.'
        ]);
    }

    header('Allow: GET, POST, PUT, DELETE');

    jsonError('Method not allowed.', 405);

} catch (Throwable $e) {
    error_log($e->getMessage());

    jsonError('Internal server error.', 500);
}
