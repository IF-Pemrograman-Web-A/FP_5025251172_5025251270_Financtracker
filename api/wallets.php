<?php
    require_once __DIR__ . '/db.php';
    require_once __DIR__ . '/response.php';
    require_once __DIR__ . '/guard.php';

    header('Cache-Control: no-store');

    $userId = requireAuth();
    $pdo = getDB();

    $method = $_SERVER['REQUEST_METHOD'];

    function getWalletInput(): array{
        $input = json_decode(file_get_contents('php://input'), true);

        if (!is_array($input)) {
            jsonError('Invalid JSON body.', 400);
        }

        $name = trim($input['name'] ?? '');
        $type = $input['type'] ?? '';
        $openingBalance = $input['opening_balance'] ?? null;

        if ($name === '' || strlen($name) > 100) {
            jsonError('Wallet name is required (maximum 100 characters).', 422);
        }

        if (!in_array($type, ['cash', 'bank', 'ewallet'], true)) {
            jsonError('Invalid wallet type.', 422);
        }

        if (
            !is_numeric($openingBalance) ||
            !is_finite((float) $openingBalance) ||
            (float) $openingBalance < 0 ||
            floor((float) $openingBalance) != (float) $openingBalance
        ) {
            jsonError('Opening balance must be a non-negative whole number.', 422);
        }

        return [
            'name' => $name,
            'type' => $type,
            'opening_balance' => (int) $openingBalance
        ];
    }

    try {
        if ($method === 'GET') {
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

            $stmt->execute(['user_id' => $userId]);

            jsonResponse([
                'success' => true,
                'wallets' => $stmt->fetchAll()
            ]);
        }

        if ($method === 'POST') {
            $input = getWalletInput();
            $stmt = $pdo->prepare(
                'INSERT INTO wallets
                    (user_id, name, type, opening_balance)
                 VALUES
                    (:user_id, :name, :type, :opening_balance)'
            );

            $stmt->execute([
                'user_id' => $userId,
                'name' => $input['name'],
                'type' => $input['type'],
                'opening_balance' => $input['opening_balance']
            ]);

            jsonResponse([
                'success' => true,
                'message' => 'Wallet created successfully.',
                'wallet_id' => (int) $pdo->lastInsertId()
            ], 201);
        }

        if ($method === 'PUT') {
            $id = filter_input(INPUT_GET, 'id', FILTER_VALIDATE_INT);

            if (!$id || $id < 1) {
                jsonError('Valid wallet ID is required.', 400);
            }

            $input = getWalletInput();

            $stmt = $pdo->prepare(
                'UPDATE wallets
                 SET name = :name,
                     type = :type,
                     opening_balance = :opening_balance
                 WHERE id = :id AND user_id = :user_id'
            );

            $stmt->execute([
                'name' => $input['name'],
                'type' => $input['type'],
                'opening_balance' => $input['opening_balance'],
                'id' => $id,
                'user_id' => $userId
            ]);

            if ($stmt->rowCount() === 0) {
                $check = $pdo->prepare(
                    'SELECT id FROM wallets
                     WHERE id = :id AND user_id = :user_id'
                );

                $check->execute([
                    'id' => $id,
                    'user_id' => $userId
                ]);

                if (!$check->fetch()) {
                    jsonError('Wallet not found.', 404);
                }
            }

            jsonResponse([
                'success' => true,
                'message' => 'Wallet updated successfully.'
            ]);
        }

        if ($method === 'DELETE') {
            $id = filter_input(INPUT_GET, 'id', FILTER_VALIDATE_INT);

            if (!$id || $id < 1) {
                jsonError('Valid wallet ID is required.', 400);
            }

            $check = $pdo->prepare(
                'SELECT id FROM wallets
                 WHERE id = :id AND user_id = :user_id'
            );

            $check->execute([
                'id' => $id,
                'user_id' => $userId
            ]);

            if (!$check->fetch()) {
                jsonError('Wallet not found.', 404);
            }

            $transactionCheck = $pdo->prepare(
                'SELECT id FROM transactions
                 WHERE wallet_id = :wallet_id
                 AND user_id = :user_id
                 LIMIT 1'
            );

            $transactionCheck->execute([
                'wallet_id' => $id,
                'user_id' => $userId
            ]);

            if ($transactionCheck->fetch()) {
                jsonError(
                    'Wallet cannot be deleted because it has transactions.',
                    409
                );
            }

            $delete = $pdo->prepare(
                'DELETE FROM wallets
                 WHERE id = :id AND user_id = :user_id'
            );

            $delete->execute([
                'id' => $id,
                'user_id' => $userId
            ]);

            jsonResponse([
                'success' => true,
                'message' => 'Wallet deleted successfully.'
            ]);
        }

        header('Allow: GET, POST, PUT, DELETE');
        jsonError('Method not allowed.', 405);
    } catch (PDOException $e) {

        error_log($e->getMessage());

        if ($e->getCode() === '23000') {
            jsonError('Wallet cannot be deleted because it is in use.', 409);
        }

        jsonError('Database operation failed.', 500);

    } catch (Throwable $e) {

        error_log($e->getMessage());
        jsonError('Internal server error.', 500);
    }