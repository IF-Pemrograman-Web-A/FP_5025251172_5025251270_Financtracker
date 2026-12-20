<?php
    require_once __DIR__ . '/response.php';

    function requireAuth(): int{
        ini_set('session.use_strict_mode', '1');

        session_set_cookie_params([
            'lifetime' => 0,
            'path' => '/',
            'secure' => false,
            'httponly' => true,
            'samesite' => 'Lax'
        ]);

        session_start();

        header('Cache-Control: no-store');

        if (!isset($_SESSION['user_id'])) {
            jsonError('Authentication required.', 401);
        }

        return (int) $_SESSION['user_id'];
}