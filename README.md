# Financial Tracker

Financial Tracker adalah aplikasi web untuk membantu pengguna mencatat dan memantau keuangan pribadi. Aplikasi ini menyediakan fitur pengelolaan wallet, category, transaction, riwayat transaksi, filter, summary, grafik, dan receipt.

## Anggota

| Nama | NRP | 	Peran |
|---|---|---|
| Muhamad Alfareza Hariesa Pratama | 5025251270 | Database, API PHP, Session, Wallet, Summary, Deployment |
| Zainab Ammar Zahra | 5025251172 | React, API Client, Transaction, History, Filter, Receipt, Testing, Dokumentasi |

## Teknologi

- React + Vite
- Bootstrap
- PHP
- REST API
- MySQL
- Postman
- Git & GitHub

## Struktur Folder

```text
FinancialTracker/
├── api/
│   ├── db.php
│   ├── response.php
│   ├── guard.php
│   ├── session.php
│   ├── wallets.php
│   ├── balance.php
│   ├── categories.php
│   ├── transactions.php
│   ├── validateTx.php
│   ├── listTx.php
│   ├── summary.php
│   ├── receipt.php
│   └── files.php
├── docs/
│   ├── api.md
│   ├── erd.png
│   ├── deploy.md
│   ├── laporan.pdf
│   └── tests/
├── public/
├── src/
│   ├── App.jsx
│   ├── main.jsx
│   ├── Layout.jsx
│   ├── Dashboard.jsx
│   ├── Login.jsx
│   ├── Session.jsx
│   ├── Wallets.jsx
│   ├── WalletForm.jsx
│   ├── Categories.jsx
│   ├── CategoryForm.jsx
│   ├── TxForm.jsx
│   ├── TxDialog.jsx
│   ├── TxRow.jsx
│   ├── History.jsx
│   ├── Filters.jsx
│   ├── Summary.jsx
│   ├── ExpenseChart.jsx
│   ├── Receipt.jsx
│   ├── Feedback.jsx
│   ├── api.js
│   ├── rupiah.js
│   └── theme.css
├── tests/
│   └── wallet-buddy.postman_collection.json
├── schema.sql
├── seed.sql
├── package.json
├── package-lock.json
└── README.md
```

## ERD

<img width="1049" height="815" alt="image" src="https://github.com/user-attachments/assets/e11d9f81-ef72-49f1-aa78-fb20c6adee26" />


## Fitur

- Login dan session pengguna
- CRUD Wallet
- CRUD Category
- CRUD Transaction
- Riwayat transaksi
- Filter berdasarkan wallet dan tanggal
- Summary pemasukan, pengeluaran, dan saldo
- Grafik pengeluaran
- Upload dan preview receipt
- Responsive interface

## CRUD

| Data | Create | Read | Update | Delete |
|---|:---:|:---:|:---:|:---:|
| Wallet | ✓ | ✓ | ✓ | ✓ |
| Category | ✓ | ✓ | ✓ | ✓* |
| Transaction | ✓ | ✓ | ✓ | ✓ |
| Receipt | ✓ | ✓ | ✓ | ✓ |

\* Category yang masih digunakan oleh transaction tidak dapat dihapus.

## Link

- Production: **[URL production](https://walletbuddy.infinityfreeapp.com)**
- Video Demo: **[Demo Wallet Buddy](https://drive.google.com/drive/folders/1Im8ZqmthYrRXGbYy0W_JH3_B_47QqVi3?usp=sharing)**
- Laporan: **[link laporan](docs/laporan.pdf)**
- AI: **[[AI-Zainab Ammar Zahra](https://chatgpt.com/share/6b29d4bf-5aac-83ec-8b66-bc818a880146)]**
      **[[AI-Muhamad Alfareza Hariesa Pratama](https://chatgpt.com/share/6b2a1c87-b648-83ee-8629-ed57a4d8014b)]**
## Testing

Pengujian API dilakukan menggunakan Postman. Collection tersedia pada `tests/wallet-buddy.postman_collection.json`.

Dokumentasi testing:
- [Account Testing](docs/tests/accounts.md)
- [Transaction Testing](docs/tests/transactions.md)
