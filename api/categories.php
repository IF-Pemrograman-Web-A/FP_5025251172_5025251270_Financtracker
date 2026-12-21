<?php
    require_once __DIR__ . '/db.php';
    require_once __DIR__ . '/response.php';
    require_once __DIR__ . '/guard.php';

    $userId = requireAuth();
    $pdo = getDB();
    $method = $_SERVER['REQUEST_METHOD'];

    function getCategoryInput(): array{
        $input = json_decode(file_get_contents('php://input'), true);
        if (!is_array($input)) {
            jsonError('Invalid JSON body.', 400);
        }

        $name = trim($input['name'] ?? '');
        $kind = $input['kind'] ?? '';
        $icon = $input['icon'] ?? null;

        if ($name === '' || strlen($name) > 100) {
            jsonError('Category name is required.', 422);
        }

        if (!in_array($kind, ['income', 'expense'], true)) {
            jsonError('Invalid category type.', 422);
        }

        if ($icon !== null && (!is_string($icon) || strlen($icon) > 100)) {
            jsonError('Invalid category icon.', 422);
        }

        return [
            'name' => $name,
            'kind' => $kind,
            'icon' => $icon
        ];
    }

    try {
        if ($method === 'GET') {
            $stmt = $pdo->prepare(
                'SELECT id, name, kind, icon
                 FROM categories
                 WHERE user_id = :user_id
                 ORDER BY kind, name'
            );

            $stmt->execute(['user_id' => $userId]);

            jsonResponse([
                'success' => true,
                'categories' => $stmt->fetchAll()
            ]);
        }


        if ($method === 'POST') {
            $input = getCategoryInput();
            $stmt = $pdo->prepare(
                'INSERT INTO categories
                    (user_id, name, kind, icon)
                 VALUES
                    (:user_id, :name, :kind, :icon)'
            );

            $stmt->execute([
                'user_id' => $userId,
                'name' => $input['name'],
                'kind' => $input['kind'],
                'icon' => $input['icon']
            ]);

            jsonResponse([
                'success' => true,
                'message' => 'Category created successfully.',
                'category_id' => (int) $pdo->lastInsertId()
            ], 201);
        }


        if ($method === 'PUT') {

            $id = filter_input(INPUT_GET, 'id', FILTER_VALIDATE_INT);

            if (!$id || $id < 1) {
                jsonError('Valid category ID is required.', 400);
            }

            $input = getCategoryInput();

            $check = $pdo->prepare(
                'SELECT id, kind
                 FROM categories
                 WHERE id = :id AND user_id = :user_id'
            );

            $check->execute([
                'id' => $id,
                'user_id' => $userId
            ]);

            $category = $check->fetch();

            if (!$category) {
                jsonError('Category not found.', 404);
            }

            if ($category['kind'] !== $input['kind']) {

                $used = $pdo->prepare(
                    'SELECT id FROM transactions
                     WHERE category_id = :category_id
                     AND user_id = :user_id
                     LIMIT 1'
                );

                $used->execute([
                    'category_id' => $id,
                    'user_id' => $userId
                ]);

                if ($used->fetch()) {
                    jsonError(
                        'Category type cannot change because it is already used.',
                        409
                    );
                }
            }

            $stmt = $pdo->prepare(
                'UPDATE categories
                 SET name = :name,
                     kind = :kind,
                     icon = :icon
                 WHERE id = :id AND user_id = :user_id'
            );

            $stmt->execute([
                'name' => $input['name'],
                'kind' => $input['kind'],
                'icon' => $input['icon'],
                'id' => $id,
                'user_id' => $userId
            ]);

            jsonResponse([
                'success' => true,
                'message' => 'Category updated successfully.'
            ]);
        }


        if ($method === 'DELETE') {
            $id = filter_input(INPUT_GET, 'id', FILTER_VALIDATE_INT);
            if (!$id || $id < 1) {
                jsonError('Valid category ID is required.', 400);
            }

            $check = $pdo->prepare(
                'SELECT id FROM categories
                 WHERE id = :id AND user_id = :user_id'
            );

            $check->execute([
                'id' => $id,
                'user_id' => $userId
            ]);

            if (!$check->fetch()) {
                jsonError('Category not found.', 404);
            }

            $used = $pdo->prepare(
                'SELECT id FROM transactions
                 WHERE category_id = :category_id
                 AND user_id = :user_id
                 LIMIT 1'
            );

            $used->execute([
                'category_id' => $id,
                'user_id' => $userId
            ]);

            if ($used->fetch()) {
                jsonError(
                    'Category cannot be deleted because it is used in transactions.',
                    409
                );
            }

            $delete = $pdo->prepare(
                'DELETE FROM categories
                 WHERE id = :id AND user_id = :user_id'
            );

            $delete->execute([
                'id' => $id,
                'user_id' => $userId
            ]);

            jsonResponse([
                'success' => true,
                'message' => 'Category deleted successfully.'
            ]);
        }
        header('Allow: GET, POST, PUT, DELETE');
        jsonError('Method not allowed.', 405);

    } catch (PDOException $e) {
        error_log($e->getMessage());

        if ($e->getCode() === '23000') {
            jsonError('Category already exists or is still in use.', 409);
        }
        jsonError('Database operation failed.', 500);

    } catch (Throwable $e) {
        error_log($e->getMessage());
        jsonError('Internal server error.', 500);
    }