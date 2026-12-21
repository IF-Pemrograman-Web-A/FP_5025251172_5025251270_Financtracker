<?php
    require_once __DIR__ . '/db.php';
    require_once __DIR__ . '/response.php';
    require_once __DIR__ . '/guard.php';
    require_once __DIR__ . '/validateTx.php';

    header('Cache-Control: no-store');

    try {
        $userId = requireAuth();
        $pdo = getDB();

        // Read and validate filters.
        $walletId = null;
        $from = $_GET['from'] ?? '';
        $to = $_GET['to'] ?? '';

        if (isset($_GET['wallet_id']) && $_GET['wallet_id'] !== '') {
            $walletId = txPositiveInt($_GET['wallet_id'], 'wallet');

            $check = $pdo->prepare(
                'SELECT id FROM wallets
                 WHERE id = :id AND user_id = :user_id'
            );

            $check->execute([
                'id' => $walletId,
                'user_id' => $userId
            ]);

            if (!$check->fetch()) {
                jsonError('Wallet not found.', 404);
            }
        }

        if ($from !== '' && !validTxDate($from)) {
            jsonError('Invalid start date.', 422);
        }

        if ($to !== '' && !validTxDate($to)) {
            jsonError('Invalid end date.', 422);
        }

        if ($from !== '' && $to !== '' && $from > $to) {
            jsonError('Start date must not exceed end date.', 422);
        }

    // Calculate balance up to the end date.
    // The start date must not affect the balance.
        $balanceSql = "
            SELECT COALESCE(
                SUM(w.opening_balance + COALESCE(t.balance_change, 0)),
                0
            ) AS total_balance
            FROM wallets w
            LEFT JOIN (
                SELECT
                    wallet_id,
                    SUM(
                        CASE
                            WHEN kind = 'income' THEN amount
                            WHEN kind = 'expense' THEN -amount
                            ELSE 0
                        END
                    ) AS balance_change
                FROM transactions
                WHERE user_id = :transaction_user_id
        ";

        $balanceParams = [
            'transaction_user_id' => $userId,
            'wallet_user_id' => $userId
        ];

        if ($to !== '') {
            $balanceSql .= ' AND tx_date <= :balance_to';
            $balanceParams['balance_to'] = $to;
        }

        if ($walletId !== null) {
            $balanceSql .= ' AND wallet_id = :balance_wallet';
            $balanceParams['balance_wallet'] = $walletId;
        }

        $balanceSql .= "
            GROUP BY wallet_id
            ) t ON t.wallet_id = w.id
            WHERE w.user_id = :wallet_user_id
        ";

        if ($walletId !== null) {
            $balanceSql .= ' AND w.id = :selected_wallet';
            $balanceParams['selected_wallet'] = $walletId;
        }

        $balanceStmt = $pdo->prepare($balanceSql);
        $balanceStmt->execute($balanceParams);
        $totalBalance = (int) $balanceStmt->fetchColumn();

        // Build period filters for income and expenses.
        $periodSql = "
            SELECT
                COALESCE(
                    SUM(CASE WHEN kind = 'income' THEN amount ELSE 0 END),
                    0
                ) AS total_income,
                COALESCE(
                    SUM(CASE WHEN kind = 'expense' THEN amount ELSE 0 END),
                    0
                ) AS total_expenses
            FROM transactions
            WHERE user_id = :period_user_id
        ";

        $periodParams = [
            'period_user_id' => $userId
        ];

        if ($walletId !== null) {
            $periodSql .= ' AND wallet_id = :period_wallet';
            $periodParams['period_wallet'] = $walletId;
        }

        if ($from !== '') {
            $periodSql .= ' AND tx_date >= :period_from';
            $periodParams['period_from'] = $from;
        }

        if ($to !== '') {
            $periodSql .= ' AND tx_date <= :period_to';
            $periodParams['period_to'] = $to;
        }

        $periodStmt = $pdo->prepare($periodSql);
        $periodStmt->execute($periodParams);

        $period = $periodStmt->fetch();

        // Calculate expenses grouped by category.
        $categorySql = "
            SELECT
                c.id AS category_id,
                c.name AS category_name,
                c.icon,
                SUM(t.amount) AS total
            FROM transactions t
            JOIN categories c
                ON c.id = t.category_id
                AND c.user_id = t.user_id
            WHERE t.user_id = :category_user_id
                AND t.kind = 'expense'
        ";

        $categoryParams = [
            'category_user_id' => $userId
        ];

        if ($walletId !== null) {
            $categorySql .= ' AND t.wallet_id = :category_wallet';
            $categoryParams['category_wallet'] = $walletId;
        }

        if ($from !== '') {
            $categorySql .= ' AND t.tx_date >= :category_from';
            $categoryParams['category_from'] = $from;
        }

        if ($to !== '') {
            $categorySql .= ' AND t.tx_date <= :category_to';
            $categoryParams['category_to'] = $to;
        }

        $categorySql .= "
            GROUP BY c.id, c.name, c.icon
            ORDER BY total DESC
        ";

        $categoryStmt = $pdo->prepare($categorySql);
        $categoryStmt->execute($categoryParams);

        $expensesByCategory = $categoryStmt->fetchAll();

        // Return numeric values instead of database strings.
        foreach ($expensesByCategory as &$category) {
            $category['category_id'] = (int) $category['category_id'];
            $category['total'] = (int) $category['total'];
        }

        unset($category);

        jsonResponse([
            'success' => true,
            'total_balance' => $totalBalance,
            'total_income' => (int) $period['total_income'],
            'total_expenses' => (int) $period['total_expenses'],
            'expenses_by_category' => $expensesByCategory
        ]);

        } catch (PDOException $e) {
        error_log($e->getMessage());
        jsonError('Database operation failed.', 500);

    } catch (Throwable $e) {
        error_log($e->getMessage());
        jsonError('Internal server error.', 500);
}