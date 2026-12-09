# StatLight Round 2 – Advance Management

This folder contains the updated full-stack application based on the supplied Round 1 frontend and backend projects.

## Project structure
- `backend/` – Express, TypeScript, Sequelize and MySQL API
- `frontend/` – React and TypeScript application

Read each folder's README for setup instructions. Start the backend first, then the frontend.

## Assessment demo flow
1. Start the API and frontend.
2. Select User A and upload `user_a.csv`.
3. Confirm payroll detection and available amount.
4. Request an advance.
5. In Bank repayment simulator, choose Repayment Failed.
6. Confirm the available amount becomes zero and a new request is blocked.
7. Choose Repayment Success for the same advance.
8. Confirm its status changes to REPAID and the user can request another advance.
9. Repeat the CSV upload and confirm existing rows are skipped as duplicates.

Sample CSV files matching the Round 2 PDF are included in `sample-data/`.
