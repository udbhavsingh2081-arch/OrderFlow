# OrderFlow Architecture

## MVC + Service Layer

- **Routes (`routes/`):** Map HTTP endpoints to validation, auth/role middleware, and controllers.
- **Middleware (`middleware/`):** `isLoggedIn`, `isAdmin`, `isBuyer`, `isManager`, `authorize`, `validate` (Joi), `upload` (Multer), `errorHandler`.
- **Controllers (`controllers/`):** Handle HTTP request/response for EJS pages and `/api/*` JSON endpoints.
- **Services (`services/`):** Encapsulate business logic and ACID transactions (`orderService`, `inventoryService`, `invoiceService`, `activityLogService`, `reportService`).
- **Models (`models/`):** Sequelize models and relational associations (`models/index.js`).

## Inventory & Order Transaction Strategy

1. Orders are placed inside `sequelize.transaction()` using `LOCK.UPDATE` on `Cart` and `Product` rows.
2. Product active status, stock availability, and server-side prices are verified from MySQL.
3. `OrderItems` store historical snapshots (`productName`, `SKU`, `unitPrice`, `lineTotal`) so past invoices remain accurate if product prices change later.
4. Stock is deducted atomically and recorded in `StockMovements`.
5. Cancelling an eligible order (`Placed`, `Confirmed`, `Processing`) restores stock once inside a transaction and logs `ORDER_CANCELLED`.
