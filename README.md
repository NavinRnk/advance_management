# Advance Management System

A full-stack application that allows users to upload bank transaction CSV files, identify recurring payroll deposits, view an advance limit, request an advance, and simulate repayment results.

## Live Application

- **Frontend:** https://advance-management-frontend-ten.vercel.app
- **Backend API:** https://advance-management-api.onrender.com

## Tech Stack

- **Frontend:** React, TypeScript
- **Backend:** Node.js, Express, TypeScript
- **Database:** MySQL-compatible TiDB
- **ORM:** Sequelize
- **Deployment:** Vercel (frontend), Render (backend)

## Features

- Select between User A and User B.
- Upload bank transactions using a CSV file with `date`, `description`, and `amount` columns.
- Skip invalid CSV rows and show an import summary.
- Prevent duplicate transactions when the same file is uploaded again.
- Detect recurring payroll deposits without hardcoding employer names.
- Display payroll employer, pay frequency, average pay, last payday, and next expected payday.
- Calculate the available advance limit using the configured date and payroll information.
- Request an advance and view its repayment date.
- Prevent multiple outstanding advances for the same user.
- Simulate successful and failed repayment responses.
- Show advance history and current status.

## Project Structure

```text
advance_management/
├── backend/
│   ├── src/
│   ├── package.json
│   └── ...
├── frontend/
│   ├── src/
│   ├── package.json
│   └── ...
└── README.md
```

## Prerequisites

- Node.js and npm
- A MySQL-compatible database (the deployed application uses TiDB)
- Git

## Local Setup

### 1. Clone the repository

```bash
git clone https://github.com/NavinRnk/advance_management.git
cd advance_management
```

### 2. Configure the backend

```bash
cd backend
npm install
```

Create a `.env` file in the `backend` directory using the root/backend environment example as a reference. Configure your database connection values and application settings.

Example backend variables:

```env
PORT=8080
DB_HOST=localhost
DB_PORT=3306
DB_USER=root
DB_PASSWORD=your_database_password
DB_NAME=advance_management
CLIENT_URL=http://localhost:3000
TODAY=2026-12-01
```

Use the database port and connection details supplied by your database provider. For a hosted TiDB database, use its required connection settings.

Run the backend using the development or start script defined in `backend/package.json`.

### 3. Configure the frontend

Open a new terminal:

```bash
cd frontend
npm install
```

Create `frontend/.env`:

```env
REACT_APP_API_URL=http://localhost:8080/api
```

Start the React application:

```bash
npm start
```

The frontend should open at `http://localhost:3000`.

## CSV Format

The upload expects a CSV file with these columns:

```csv
date,description,amount
2026-11-27,GLOBEX INC DIRECT DEP,2100.00
2026-11-29,ATM DEPOSIT,125.00
```

Dates should use `YYYY-MM-DD`. Amounts should be numeric.

## Demo Flow

1. Select User A and upload `user_a.csv`.
2. Review the CSV import summary and detected payroll details.
3. Review the available advance limit and request an advance.
4. Use the bank simulator to mark the repayment as failed.
5. Confirm that the outstanding advance prevents another request.
6. Submit a successful repayment result to resolve it.
7. Repeat the upload and advance flow for User B using `user_b.csv`.

## Deployment Configuration

### Backend — Render

Configure the backend service with:

- **Root directory:** `backend`
- **Build command:** `npm install && npm run build`
- **Start command:** `npm start`

Add the backend environment variables from `.env.example` in the Render dashboard. Do not commit real credentials.

### Frontend — Vercel

Configure the frontend project with:

- **Root directory:** `frontend`
- **Build command:** `npm run build`
- **Output directory:** `build`

Add this environment variable in Vercel:

```env
REACT_APP_API_URL=https://advance-management-api.onrender.com/api
```

After changing frontend environment variables, redeploy the frontend.

## Environment Variables

See `.env.example` for the backend and frontend variable names. Keep real `.env` files and credentials out of Git.

## Notes

- `TODAY` is configurable so the calculation date can be controlled for the required demonstration.
- The bank response is simulated by the application; no real bank integration is used.
- Never commit database passwords, access tokens, or other secrets.
