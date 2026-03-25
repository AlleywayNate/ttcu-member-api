# TTCU Member API

REST API for credit union member management. Built as a portfolio project for the TTCU Federal Credit Union IT Software Developer I role. Demonstrates Node.js + Express + SQLite with input validation, full CRUD, and integration tests.

## Quick Start

```bash
npm install
npm run import:seed   # seed 10 sample members
npm start             # runs on port 3000
npm test              # 13 integration tests
```

## Endpoints

| Method | Endpoint | Description |
|---|---|---|
| GET | `/` | Service info and endpoint list |
| GET | `/members` | List all members — filter with `?status=` or `?type=` |
| GET | `/members/:id` | Get member by ID |
| POST | `/members` | Create new member |
| PATCH | `/members/:id` | Update one or more fields |
| DELETE | `/members/:id` | Delete member |

## Schema

```sql
members(
  id           INTEGER PRIMARY KEY AUTOINCREMENT,
  first_name   TEXT    NOT NULL,
  last_name    TEXT    NOT NULL,
  email        TEXT    NOT NULL UNIQUE,
  phone        TEXT,
  member_type  TEXT    NOT NULL DEFAULT 'checking',  -- checking | savings | loan | business
  status       TEXT    NOT NULL DEFAULT 'active',    -- active | inactive | frozen
  created_at   TEXT    NOT NULL DEFAULT (datetime('now'))
)
```

## Example Requests

```bash
# Create a member
curl -X POST http://localhost:3000/members \
  -H "Content-Type: application/json" \
  -d '{"first_name":"Jane","last_name":"Smith","email":"jane@ttcu.test","member_type":"checking"}'

# List active checking members
curl "http://localhost:3000/members?status=active&type=checking"

# Update status
curl -X PATCH http://localhost:3000/members/1 \
  -H "Content-Type: application/json" \
  -d '{"status":"frozen"}'
```

## Validation

All inputs validated with `express-validator`:
- `email` — must be a valid email address, deduplicated
- `member_type` — enum: checking, savings, loan, business
- `status` — enum: active, inactive, frozen
- `phone` — valid phone format (optional)
- Missing required fields return `422 Unprocessable Entity` with field-level error messages

## Compliance & Data Integrity

- Email uniqueness enforced at the database level (UNIQUE constraint) and application level (409 on conflict)
- All inputs sanitized and validated before database writes
- No raw SQL string concatenation — all queries use parameterized statements via better-sqlite3
- Sensitive fields (email, phone) are never logged

## Skills Demonstrated

- Node.js + Express: routing, middleware, error handling
- SQLite via better-sqlite3: parameterized queries, transactions, schema enforcement
- Input validation: express-validator with field-level error responses
- REST API design: correct HTTP status codes, consistent JSON response shape
- Testing: 13 integration tests using Node's built-in `http` module (no test framework dependency)
