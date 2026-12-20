<?php

require_once __DIR__ . '/response.php';

function txPositiveInt($value, string $field): int
{
    if (!is_int($value) && !is_string($value)) {
        jsonError("Invalid $field.", 422);
    }

    $number = filter_var(
        $value,
        FILTER_VALIDATE_INT,
        ['options' => ['min_range' => 1]]
    );

    if ($number === false) {
        jsonError("Invalid $field.", 422);
    }

    return $number;
}

function validTxDate($date): bool
{
    if (!is_string($date) || !preg_match('/^\d{4}-\d{2}-\d{2}$/D', $date)) {
        return false;
    }

    [$year, $month, $day] = explode('-', $date);

    return (int) $year >= 1000 && checkdate((int) $month, (int) $day, (int) $year);
}

function validateTx(
    PDO $pdo,
    array $input,
    int $userId
): array {
    $walletId = txPositiveInt(
        $input['wallet_id'] ?? null,
        'wallet'
    );

    $categoryId = txPositiveInt(
        $input['category_id'] ?? null,
        'category'
    );

    $amount = txPositiveInt(
        $input['amount'] ?? null,
        'amount'
    );

    $kind = $input['kind'] ?? '';
    $date = $input['tx_date'] ?? '';
    $note = $input['note'] ?? '';

    if (!in_array($kind, ['income', 'expense'], true)) {
        jsonError('Invalid transaction type.', 422);
    }

    if (!validTxDate($date)) {
        jsonError('Invalid transaction date.', 422);
    }

    if (!is_string($note) || strlen($note) > 65535) {
        jsonError('Invalid note.', 422);
    }

    // Check wallet ownership.
    $stmt = $pdo->prepare(
        'SELECT id FROM wallets
         WHERE id = :id AND user_id = :user_id'
    );

    $stmt->execute([
        'id' => $walletId,
        'user_id' => $userId
    ]);

    if (!$stmt->fetch()) {
        jsonError('Wallet not found.', 422);
    }

    // Check category ownership.
    $stmt = $pdo->prepare(
        'SELECT kind FROM categories
         WHERE id = :id AND user_id = :user_id'
    );

    $stmt->execute([
        'id' => $categoryId,
        'user_id' => $userId
    ]);

    $category = $stmt->fetch();

    if (!$category) {
        jsonError('Category not found.', 422);
    }

    // Category must match the transaction type.
    if ($category['kind'] !== $kind) {
        jsonError('Category does not match transaction type.', 422);
    }

    return [
        'wallet_id' => $walletId,
        'category_id' => $categoryId,
        'kind' => $kind,
        'amount' => $amount,
        'tx_date' => $date,
        'note' => trim($note)
    ];
}
