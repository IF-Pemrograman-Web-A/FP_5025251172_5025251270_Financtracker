<?php

require_once __DIR__ . '/db.php';
require_once __DIR__ . '/response.php';
require_once __DIR__ . '/guard.php';
require_once __DIR__ . '/files.php';

function findReceiptTransaction(
    PDO $pdo,
    int $userId,
    int $transactionId,
    bool $lock = false
): array|false {
    $sql = 'SELECT id, receipt_path
            FROM transactions
            WHERE id = :id
            AND user_id = :user_id';

    if ($lock) {
        $sql .= ' FOR UPDATE';
    }

    $stmt = $pdo->prepare($sql);

    $stmt->execute([
        'id' => $transactionId,
        'user_id' => $userId
    ]);

    return $stmt->fetch(PDO::FETCH_ASSOC);
}

$pdo = null;
$newFilename = null;

try {
    $userId = requireAuth();
    $pdo = getDB();
    $method = $_SERVER['REQUEST_METHOD'];

    $transactionId = filter_var(
        $_GET['transaction_id'] ?? null,
        FILTER_VALIDATE_INT,
        ['options' => ['min_range' => 1]]
    );

    if ($transactionId === false) {
        jsonError('Invalid transaction ID.', 400);
    }

    if (!in_array($method, ['GET', 'POST', 'DELETE'], true)) {
        header('Allow: GET, POST, DELETE');

        jsonError('Method not allowed.', 405);
    }

    // VIEW RECEIPT
    if ($method === 'GET') {
        $transaction = findReceiptTransaction(
            $pdo,
            $userId,
            $transactionId
        );

        if (!$transaction) {
            jsonError('Transaction not found.', 404);
        }

        $filename = $transaction['receipt_path'];

        if (!$filename) {
            jsonError('Receipt not found.', 404);
        }

        $path = receiptFilePath($filename);
        $file = @fopen($path, 'rb');

        if ($file === false) {
            jsonError('Receipt file not found.', 404);
        }

        $extension = pathinfo(
            $filename,
            PATHINFO_EXTENSION
        );

        $mime = $extension === 'png'
            ? 'image/png'
            : 'image/jpeg';

        header('Content-Type: ' . $mime);
        header('Content-Disposition: inline');
        header('Cache-Control: private, no-store');
        header('X-Content-Type-Options: nosniff');

        fpassthru($file);
        fclose($file);

        exit;
    }

    // Lock transaction during upload or deletion.
    $pdo->beginTransaction();

    $transaction = findReceiptTransaction(
        $pdo,
        $userId,
        $transactionId,
        true
    );

    if (!$transaction) {
        $pdo->rollBack();

        jsonError('Transaction not found.', 404);
    }

    $oldFilename = $transaction['receipt_path'];

    // UPLOAD OR REPLACE RECEIPT
    if ($method === 'POST') {
        $file = $_FILES['receipt'] ?? null;

        if (!is_array($file)) {
            $pdo->rollBack();

            jsonError('Please select a receipt image.', 422);
        }

        $newFilename = saveReceipt($file);

        $message = $oldFilename
            ? 'Receipt updated successfully.'
            : 'Receipt uploaded successfully.';
    }

    // DELETE RECEIPT
    if ($method === 'DELETE') {
        if (!$oldFilename) {
            $pdo->rollBack();

            jsonError('Receipt not found.', 404);
        }

        $newFilename = null;
        $message = 'Receipt deleted successfully.';
    }

    // Update receipt information in the database.
    $stmt = $pdo->prepare(
        'UPDATE transactions
         SET receipt_path = :receipt_path
         WHERE id = :id
         AND user_id = :user_id'
    );

    $stmt->execute([
        'receipt_path' => $newFilename,
        'id' => $transactionId,
        'user_id' => $userId
    ]);

    $pdo->commit();

    $hasReceipt = $newFilename !== null;

    // The new file is now referenced by the database.
    $newFilename = null;

    // Remove the previous file after successful database update.
    if ($oldFilename) {
        try {
            removeReceipt($oldFilename);
        } catch (Throwable $err) {
            error_log($err->getMessage());
        }
    }

    jsonResponse([
        'success' => true,
        'message' => $message,
        'has_receipt' => $hasReceipt,
        'transaction_id' => $transactionId
    ]);

} catch (ReceiptValidationException $err) {
    if ($pdo && $pdo->inTransaction()) {
        $pdo->rollBack();
    }

    jsonError(
        $err->getMessage(),
        $err->getCode()
    );

} catch (Throwable $err) {
    if ($pdo && $pdo->inTransaction()) {
        $pdo->rollBack();
    }

    if ($newFilename !== null) {
        try {
            removeReceipt($newFilename);
        } catch (Throwable $cleanupError) {
            error_log($cleanupError->getMessage());
        }
    }

    error_log($err->getMessage());

    jsonError('Internal server error.', 500);
}
