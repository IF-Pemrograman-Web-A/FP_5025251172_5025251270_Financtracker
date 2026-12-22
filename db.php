<?php
    function getDB(): PDO{
        static $pdo = null;

        if ($pdo !== null) {
            return $pdo;
        }

        $envPath = dirname(__DIR__) . '/.env';

        if (!file_exists($envPath)) {
            http_response_code(500);
            header('Content-Type: application/json');

            echo json_encode([
                'success' => false,
                'message' => 'Server configuration is missing.'
            ]);

            exit;
        }

        $config = parse_ini_file($envPath, false, INI_SCANNER_RAW);

        if ($config === false) {
            throw new RuntimeException('Configuration could not be read.');
        }

        $host = $config['DB_HOST'] ?? 'localhost';
        $port = $config['DB_PORT'] ?? '3306';
        $name = $config['DB_NAME'] ?? 'financial_tracker';
        $user = $config['DB_USER'] ?? 'root';
        $pass = $config['DB_PASS'] ?? '';

        $dsn = "mysql:host=$host;port=$port;dbname=$name;charset=utf8mb4";

        try {
            $pdo = new PDO($dsn, $user, $pass, [
                PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
                PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
                PDO::ATTR_EMULATE_PREPARES => false
            ]);
            return $pdo;
            } catch (PDOException $e) {
            http_response_code(500);
            header('Content-Type: application/json');

            echo json_encode([
                'success' => false,
                'message' => 'Database connection failed.'
            ]);

            exit;
        }
    }