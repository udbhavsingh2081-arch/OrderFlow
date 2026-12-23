# OrderFlow Testing Report

## Automated Test Suites

Run via `npm test`:
1. `tests/auth/auth.test.js` — Registration validation, duplicate email prevention, bcrypt password hashing in MySQL, login, wrong password rejection, logout.
2. `tests/e2e.test.js` — Unauthenticated `302`/`401` protection, Buyer `403` RBAC on Admin routes, Cart validation (zero/excess quantity), transaction-safe Order placement & stock deduction, PDFKit invoice generation (`%PDF` header check), Manager status transitions & invalid transition rejection, Order cancellation & single stock restoration, Admin dashboard/reports, and `/health` check.

All assertions in both suites executed and passed against `orderflow_db`.
