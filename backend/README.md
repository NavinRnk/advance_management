# Advance Management – Backend

## Requirements
- Node.js 18+
- MySQL 8+
- npm

## Setup
1. Create a MySQL database named `advance_management`.
2. Copy `.env.example` to `.env`.
3. Update the MySQL connection values.
4. Install packages and start the API:

```bash
npm install
npm run dev
```

The API runs on `http://localhost:8080` when no port is configured. Tables are synchronized on startup and User A / User B are added if they do not already exist.

## Environment
`TODAY` is used for deterministic date calculations. The assessment value is `2026-12-01`. Remove it or change it when running with a different current date.

## API routes

| Method | Route | Purpose |
|---|---|---|
| GET | `/api/users` | List users |
| GET | `/api/users/:id/limit` | Get payroll details and available amount |
| POST | `/api/users/:id/upload` | Upload a CSV file using multipart field `file` |
| POST | `/api/users/:id/advances` | Request an advance with `{ "amount": 100 }` |
| GET | `/api/users/:id/advances` | Get advance history |
| POST | `/api/advances/:id/repayment-result` | Record `{ "result": "SUCCESS" }` or `{ "result": "FAILED" }` |

## CSV format

```csv
date,description,amount
2026-10-16,GLOBEX INC DIRECT DEP,2100.00
```

The upload response contains imported and skipped counts with row-level reasons, for example `7 imported, 1 skipped (row 8: invalid amount)`. Duplicate transactions are skipped.

## Notes
- Payroll is detected from a repeated description with at least three deposits at a weekly or biweekly interval, allowing one day of variation.
- The available amount is 50% of earnings accumulated in the current pay cycle, capped at $500 and rounded down to cents.
- An outstanding or failed repayment prevents another advance.
- A user row is locked during advance creation so simultaneous requests for the same user are processed one at a time.
- The repayment endpoint is a simulator endpoint; it does not connect to an external bank.
\n\nRoutes are collected in `src/routes/index_route.ts`. The server mounts this single router at `/api`.\n