# TTCU Member API

A RESTful API for managing credit union member accounts, built with **Node.js**, **Express**, and **SQLite**. Demonstrates JavaScript API development, SQL schema design, ETL data import, and input validation — core skills for the TTCU IT Software Developer I role.

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Runtime | Node.js 20 |
| Framework | Express 4 |
| Database | SQLite (via better-sqlite3) |
| Validation | express-validator |
| Schema | ANSI SQL (compatible with SQL Server/T-SQL) |

## Project Structure

```
ttcu-member-api/
├── data/               # SQLite database (gitignored)
├── routes/             # Route definitions
├── controllers/        # Business logic & SQL queries
├── scripts/            # ETL seed script + test runner
├── db.js               # Database connection & schema init
├── server.js           # Express entry point
└── README.md
```

## API Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| `GET` | `/members` | List all members |
| `GET` | `/members/:id` | Get a single member by ID |
| `POST` | `/members` | Create a new member |
| `PUT` | `/members/:id/balance` | Update a member's account balance |

### Request / Response Examples

**POST /members**
```bash
curl -X POST http://localhost:3000/members \
  -H "Content-Type: application/json" \
  -d '{"name": "Alice Johnson", "email": "alice@example.com", "account_type": "Checking", "balance": 500.00}'
```
```json
{ "id": 1, "name": "Alice Johnson", "email": "alice@example.com", "account_type": "Checking", "balance": 500 }
```

**PUT /members/1/balance**
```bash
curl -X PUT http://localhost:3000/members/1/balance \
  -H "Content-Type: application/json" \
  -d '{"balance": 750.00}'
```

## Schema

```sql
CREATE TABLE members (
  id           INTEGER PRIMARY KEY AUTOINCREMENT,
  name         TEXT NOT NULL,
  email        TEXT UNIQUE NOT NULL,
  account_type TEXT CHECK(account_type IN ('Checking', 'Savings')) DEFAULT 'Checking',
  balance      REAL DEFAULT 0.0,
  created_at   DATETIME DEFAULT CURRENT_TIMESTAMP
);
```

> **Note:** Architected with SQLite for portability. Schema follows standard ANSI SQL compatible with SQL Server/T-SQL for easy migration to a production environment.

## Getting Started

```bash
npm install
npm run seed    # ETL: import seed data from scripts/seed-data.json
npm start       # Start server on port 3000
npm test        # Run integration tests
```

## ETL Import Pipeline

`scripts/importData.js` demonstrates a basic ETL workflow:
- **Extract** — reads member records from `seed-data.json`
- **Transform** — normalizes fields, applies defaults
- **Load** — bulk-inserts into SQLite using an atomic transaction

```bash
npm run seed
# ETL Process Complete: 4 records imported, 0 skipped (duplicates).
```

## Compliance & Data Integrity

In a financial context, data validation is not just about functionality — it is a compliance requirement (KYC/AML).

- **Input Sanitization:** All inputs validated via `express-validator` to prevent malformed data from entering the member ledger.
- **Atomic Transactions:** Balance updates use SQL transactions to ensure no partial updates (a core data consistency requirement for financial systems).
- **Schema Constraints:** `account_type` is enforced at the database level via a `CHECK` constraint to prevent illegal account states.
- **Duplicate Prevention:** Unique constraint on `email` prevents duplicate member records at the database level.

## Future Improvements

- **Authentication:** Add JWT/OAuth2 for secure member access (required for any production deployment)
- **Audit Log:** Add a `transactions` table to log every balance change with timestamp and amount delta
- **Migration to SQL Server:** Replace `better-sqlite3` with `mssql` driver; schema is T-SQL compatible
- **Testing:** Add `jest` + `supertest` for formal unit and integration test suite
