# OrderFlow — Deployment Guide

## 1. Local Setup
1. Install dependencies: `npm install`
2. Configure `.env` from `.env.example` with MySQL credentials and `SESSION_SECRET`.
3. Run migrations and seeders:
   ```powershell
   npm run db:migrate
   npm run db:seed
   ```
4. Start locally: `npm run dev` (runs on `http://localhost:5000`).

## 2. Vercel Deployment (with Aiven MySQL)
1. Import `udbhavsingh2081-arch/OrderFlow` into Vercel (`vercel.json` routes traffic to `api/index.js`).
2. Set Environment Variables (`NODE_ENV=production`, `DB_HOST`, `DB_PORT`, `DB_NAME`, `DB_USER`, `DB_PASSWORD`, `DB_SSL=true`, `SESSION_SECRET`).
3. Deploy and verify `/health`, `/login`, and order/invoice flows.
