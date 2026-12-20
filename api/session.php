<?php
    require_once __DIR__ . '/db.php';
    require_once __DIR__ . '/response.php';

    // Konfigurasi session
    ini_set('session.use_strict_mode', '1');

    session_set_cookie_params([
        'lifetime' => 0,
        'path' => '/',
        'secure' => false, // false untuk localhost HTTP
        'httponly' => true,
        'samesite' => 'Lax'
    ]);

    session_start();

    header('Cache-Control: no-store');

    $method = $_SERVER['REQUEST_METHOD'];

    try {
        // LOGIN
        if ($method === 'POST') {
            $input = json_decode(
                file_get_contents('php://input'),
                true
            );

            if (!is_array($input)) {
                jsonError('Invalid JSON body.', 400);
            }

            $email = trim($input['email'] ?? '');
            $password = $input['password'] ?? '';

            if ($email === '' || $password === '') {
                jsonError('Email and password are required.', 422);
            }

            $pdo = getDB();

            $stmt = $pdo->prepare(
                'SELECT id, name, email, password_hash
                 FROM users
                 WHERE email = :email
                 LIMIT 1'
            );

            $stmt->execute([
                'email' => $email
            ]);

            $user = $stmt->fetch();

            if (
                !$user ||
                !password_verify($password, $user['password_hash'])
            ) {
                jsonError('Invalid email or password.', 401);
            }

            // Mencegah session fixation
            session_regenerate_id(true);

            $_SESSION['user_id'] = (int) $user['id'];
            $_SESSION['user_name'] = $user['name'];

            jsonResponse([
                'success' => true,
                'message' => 'Login successful.',
                'user' => [
                    'id' => (int) $user['id'],
                    'name' => $user['name'],
                    'email' => $user['email']
                ]
            ]);
        }

        // CEK SESSION
        if ($method === 'GET') {

            if (!isset($_SESSION['user_id'])) {
                jsonError('Authentication required.', 401);
            }

            jsonResponse([
                'success' => true,
                'user' => [
                    'id' => (int) $_SESSION['user_id'],
                    'name' => $_SESSION['user_name'] ?? null
                ]
            ]);
        }

        // LOGOUT
        if ($method === 'DELETE') {

            $_SESSION = [];

            if (ini_get('session.use_cookies')) {
                $params = session_get_cookie_params();

                setcookie(session_name(), '', [
                    'expires' => time() - 42000,
                    'path' => $params['path'],
                    'domain' => $params['domain'],
                    'secure' => $params['secure'],
                    'httponly' => $params['httponly'],
                    'samesite' => $params['samesite']
                ]);
            }

            session_destroy();

            jsonResponse([
                'success' => true,
                'message' => 'Logout successful.'
            ]);
        }

        header('Allow: GET, POST, DELETE');
        jsonError('Method not allowed.', 405);

    } catch (Throwable $e) {
        error_log($e->getMessage());
        jsonError('Internal server error.', 500);
    }