USE financial_tracker;

INSERT INTO users (id, name, email, password_hash)
VALUES
(
    1,
    'Demo User One',
    'demo1@financialtracker.test',
    '$2y$10$vG5D8Od9QS.QUZSG6Tq2T.kJHMgfgD1hW1NByM47qaTsNM7JFEEjm'
),
(
    2,
    'Demo User Two',
    'demo2@financialtracker.test',
    '$2y$10$wOxp.toWye8cNDJk8LAODuOadvZJMgopsEaqbWo4wtH383cuaOHqi'
);


INSERT INTO wallets
(id, user_id, name, type, opening_balance)
VALUES
(1, 1, 'Cash', 'cash', 500000),
(2, 2, 'BCA', 'bank', 200000);


INSERT INTO categories
(id, user_id, name, kind, icon)
VALUES
(1, 1, 'Gaji', 'income', 'wallet'),
(2, 1, 'Belanja', 'expense', 'shopping-cart'),
(3, 2, 'Bonus', 'income', 'gift'),
(4, 2, 'Makanan', 'expense', 'utensils');


INSERT INTO transactions
(user_id, wallet_id, category_id, kind,
 amount, tx_date, note, client_id)
VALUES

-- Akun pertama: pemasukan 15 Desember
(1, 1, 1, 'income', 500000,
 '2026-12-15', 'Pemasukan demo', 'demo1-income-001'),

-- Akun pertama: pengeluaran 16 Desember
(1, 1, 2, 'expense', 364000,
 '2026-12-16', 'Belanja', 'demo1-expense-001'),

-- Akun kedua: pemasukan
(2, 2, 3, 'income', 50000,
 '2026-12-15', 'Bonus demo', 'demo2-income-001'),

-- Akun kedua: pengeluaran
(2, 2, 4, 'expense', 20000,
 '2026-12-16', 'Makan siang', 'demo2-expense-001');
