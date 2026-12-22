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

/**
 * client_id opsional dari antrean offline (Tugas 30): penanda unik per akun
 * untuk satu catatan. Kosong/tidak dikirim = null.
 */
function txClientId(array $input): ?string
{
    $clientId = $input['client_id'] ?? null;

    if ($clientId === null || $clientId === '') {
        return null;
    }

    if (!is_string($clientId) || !preg_match('/^[A-Za-z0-9._:-]{8,100}$/D', $clientId)) {
        jsonError('Invalid client ID.', 422);
    }

    return $clientId;
}

// Cari transaksi milik pengguna dengan client_id yang sama.
function findTxByClientId(PDO $pdo, int $userId, string $clientId): ?int
{
    $stmt = $pdo->prepare(
        'SELECT id FROM transactions
         WHERE user_id = :user_id
         AND client_id = :client_id'
    );

    $stmt->execute([
        'user_id' => $userId,
        'client_id' => $clientId
    ]);

    $id = $stmt->fetchColumn();

    return $id === false ? null : (int) $id;
}

// Respons untuk kiriman ulang: transaksi sudah ada, tidak dibuat lagi.
function respondExistingTx(int $id): void
{
    jsonResponse([
        'success' => true,
        'message' => 'Transaction already saved.',
        'id' => $id,
        'duplicate' => true
    ]);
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

        // Kiriman ulang dari antrean offline (koneksi putus setelah server
        // menyimpan): kembalikan transaksi yang sudah ada, jangan buat dua kali.
        $clientId = txClientId($input);

        if ($clientId !== null) {
            $existingId = findTxByClientId($pdo, $userId, $clientId);

            if ($existingId !== null) {
                respondExistingTx($existingId);
            }
        }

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
                note,
                client_id
            ) VALUES (
                :user_id,
                :wallet_id,
                :category_id,
                :kind,
                :amount,
                :tx_date,
                :note,
                :client_id
            )'
        );

        try {
            $stmt->execute(array_merge(
                ['user_id' => $userId, 'client_id' => $clientId],
                $data
            ));
        } catch (PDOException $e) {
            // Dua kiriman bersamaan dengan client_id sama: UNIQUE (user_id, client_id)
            // menolak yang kedua; jawab dengan transaksi yang sudah tersimpan.
            if ($clientId !== null && (int) ($e->errorInfo[1] ?? 0) === 1062) {
                $existingId = findTxByClientId($pdo, $userId, $clientId);

                if ($existingId !== null) {
                    respondExistingTx($existingId);
                }
            }

            throw $e;
        }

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
