CREATE DATABASE IF NOT EXISTS financial_tracker;
USE financial_tracker;

CREATE TABLE users (
    id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    email VARCHAR(150) NOT NULL UNIQUE,
    password_hash VARCHAR(255) NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB;


CREATE TABLE wallets (
    id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    user_id BIGINT UNSIGNED NOT NULL,
    name VARCHAR(100) NOT NULL,
    type ENUM('cash', 'bank', 'ewallet') NOT NULL,
    opening_balance BIGINT NOT NULL DEFAULT 0,

    UNIQUE KEY uq_wallet_user_id (user_id, id),

    CONSTRAINT chk_wallet_balance
        CHECK (opening_balance >= 0),

    CONSTRAINT fk_wallet_user
        FOREIGN KEY (user_id)
        REFERENCES users(id)
        ON UPDATE CASCADE
        ON DELETE CASCADE
) ENGINE=InnoDB;


CREATE TABLE categories (
    id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    user_id BIGINT UNSIGNED NOT NULL,
    name VARCHAR(100) NOT NULL,
    kind ENUM('income', 'expense') NOT NULL,
    icon VARCHAR(100) DEFAULT NULL,

    UNIQUE KEY uq_category_user_id (user_id, id),
    UNIQUE KEY uq_category_name_kind (user_id, name, kind),

    CONSTRAINT fk_category_user
        FOREIGN KEY (user_id)
        REFERENCES users(id)
        ON UPDATE CASCADE
        ON DELETE CASCADE
) ENGINE=InnoDB;


CREATE TABLE transactions (
    id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    user_id BIGINT UNSIGNED NOT NULL,
    wallet_id BIGINT UNSIGNED NOT NULL,
    category_id BIGINT UNSIGNED NOT NULL,
    kind ENUM('income', 'expense') NOT NULL,
    amount BIGINT NOT NULL,
    tx_date DATE NOT NULL,
    note TEXT DEFAULT NULL,
    receipt_path VARCHAR(255) DEFAULT NULL,
    client_id VARCHAR(100) DEFAULT NULL,

    UNIQUE KEY uq_transaction_client (user_id, client_id),

    INDEX idx_transaction_wallet (user_id, wallet_id),
    INDEX idx_transaction_category (user_id, category_id),
    INDEX idx_transaction_date (user_id, tx_date),

    CONSTRAINT chk_transaction_amount
        CHECK (amount > 0),

    CONSTRAINT fk_transaction_user
        FOREIGN KEY (user_id)
        REFERENCES users(id)
        ON UPDATE CASCADE
        ON DELETE CASCADE,

    CONSTRAINT fk_transaction_wallet
        FOREIGN KEY (user_id, wallet_id)
        REFERENCES wallets(user_id, id)
        ON UPDATE CASCADE
        ON DELETE RESTRICT,

    CONSTRAINT fk_transaction_category
        FOREIGN KEY (user_id, category_id)
        REFERENCES categories(user_id, id)
        ON UPDATE CASCADE
        ON DELETE RESTRICT
) ENGINE=InnoDB;