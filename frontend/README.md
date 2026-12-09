# Advance Management – Frontend

## Setup
1. Install Node.js 18+.
2. Copy `.env.example` to `.env`.
3. Set `REACT_APP_API_URL` to the backend API URL.
4. Run:

```bash
npm install
npm start
```

The app opens at `http://localhost:3000`.

## Main screen
- Switch between User A and User B.
- Upload bank transaction CSV files.
- View the import summary and any skipped rows.
- View detected payroll details and the available amount.
- Request an advance.
- View advance history and repayment dates.
- Use the bank simulator to record a successful or failed repayment.

## Source structure

- `App.tsx` contains the page state, local interfaces and page actions.
- `helper/common_helper.ts` contains shared formatting and API error functions.
- Error and success messages disappear automatically after five seconds.
