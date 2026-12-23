# OrderFlow — B2B Order Management Platform

OrderFlow is a centralized B2B Order Management Platform built with **Node.js, Express.js, EJS, Bootstrap 5, MySQL, and Sequelize ORM** for the Arrowstack Full Stack Development Internship (Project 1).

## Problem Statement

Wholesale businesses and distributors often manage products, inventory, and orders manually, leading to overselling, duplicate orders, poor tracking, and delayed fulfillment. OrderFlow centralizes catalog management, transaction-safe inventory, role-based order fulfillment, PDF invoicing, and audit logging.

## Technology Stack

- **Frontend:** HTML5, CSS3, JavaScript, EJS (`ejs-mate`), Bootstrap 5
- **Backend:** Node.js, Express.js (MVC + Service Layer + REST APIs)
- **Database:** MySQL + Sequelize ORM + Sequelize CLI Migrations
- **Security & Validation:** `bcryptjs`, `express-session`, `connect-flash`, `helmet`, `joi`, `multer`, `pdfkit`

### Why MySQL Instead of PostgreSQL?
MySQL was selected as the relational database for this project because it provides full ACID transactions, primary/foreign key constraints, unique indexes, and first-class migration support via `sequelize-cli`, matching all relational integrity requirements of OrderFlow.

## Prerequisites

- Node.js 20+ (verified on 24.13.0)
- MySQL 8+

## Installation & Setup

1. Install dependencies:
   ```bash
   npm install
   ```
2. Copy `.env.example` to `.env` and set your local MySQL credentials and `SESSION_SECRET`.
3. Create the MySQL database:
   ```sql
   CREATE DATABASE orderflow_db;
   ```
4. Run migrations:
   ```bash
   npm run db:migrate
   ```
5. Seed initial users, categories, and sample products:
   ```bash
   npm run db:seed
   ```
6. Start the server:
   ```bash
   npm run dev
   ```
   Open `http://localhost:5000`.

## Seeded Demo Accounts (Password: `OrderFlow123!`)

- **Admin:** `admin@orderflow.local`
- **Manager:** `manager@orderflow.local`
- **Buyer:** `buyer@orderflow.local`

## Running Tests

```bash
npm test
```

## Health Check

`GET /health` returns `{ "status": "ok", "database": "connected" }`.
