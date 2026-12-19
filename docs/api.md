# Financial Tracker - API Contract

## 1. Technology Stack

- Frontend: React, Vite, Bootstrap
- Backend: PHP
- Database: MySQL
- API: REST API
- Currency: Indonesian Rupiah (IDR)
- Interface Language: English

## 2. Database Structure

### Users

- id
- name
- email
- password_hash

### Wallets

- id
- user_id
- name
- type
- opening_balance

Wallet types: cash, bank, ewallet.

### Categories

- id
- user_id
- name
- kind
- icon

Category kinds: income, expense.

### Transactions

- id
- user_id
- wallet_id
- category_id
- kind
- amount
- tx_date
- note
- receipt_path
- client_id (optional, for offline synchronization)

## 3. API Endpoints

| Method | Endpoint | Description |
|---|---|---|
| POST | /api/session.php | Sign in |
| GET | /api/session.php | Get current user |
| DELETE | /api/session.php | Sign out |
| GET | /api/wallets.php | Get wallets |
| POST | /api/wallets.php | Create wallet |
| PUT | /api/wallets.php?id={id} | Update wallet |
| DELETE | /api/wallets.php?id={id} | Delete wallet |
| GET | /api/categories.php | Get categories |
| POST | /api/categories.php | Create category |
| PUT | /api/categories.php?id={id} | Update category |
| DELETE | /api/categories.php?id={id} | Delete category |
| GET | /api/transactions.php | Get transactions |
| POST | /api/transactions.php | Create transaction |
| PUT | /api/transactions.php?id={id} | Update transaction |
| DELETE | /api/transactions.php?id={id} | Delete transaction |
| GET | /api/summary.php | Get financial summary |
| POST | /api/receipt.php?transaction_id={id} | Upload receipt |
| GET | /api/receipt.php?transaction_id={id} | View receipt |
| DELETE | /api/receipt.php?transaction_id={id} | Delete receipt |

## 4. Transaction Request Example

POST /api/transactions.php

```json
{
  "wallet_id": 1,
  "category_id": 2,
  "kind": "expense",
  "amount": 50000,
  "tx_date": "2026-12-19",
  "note": "Groceries"
}
```

## 5. Transaction Filters

GET /api/transactions.php?wallet_id=1&from=2026-12-01&to=2026-12-31

## 6. Balance Calculation

Balance = Opening Balance + Total Income - Total Expenses

Amounts must be positive numbers.
Transaction kind determines income or expense.

## 7. HTTP Status Codes

- 200: Success
- 201: Created
- 400: Bad Request
- 401: Unauthorized
- 404: Not Found
- 409: Conflict
- 422: Validation Error
- 500: Internal Server Error

## 8. Security

- Passwords must be hashed.
- Every user can only access their own data.
- User identity must be obtained from the server session.
- Database credentials must not be committed.
- Receipt images must be validated.
- Receipt access must be restricted to the owner.
