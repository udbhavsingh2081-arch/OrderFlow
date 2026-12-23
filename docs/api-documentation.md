# OrderFlow REST API Documentation

All API routes are mounted under `/api` and return JSON:
- Success: `{ "success": true, "message": "...", "data": ... }`
- Error: `{ "success": false, "message": "..." }`

Authentication uses HTTP-only session cookies (`express-session`).

## Endpoints

### Auth
- `POST /api/auth/register` — Register a buyer account
- `POST /api/auth/login` — Log in and start session
- `POST /api/auth/logout` — Destroy session
- `GET /api/auth/me` — Get current user (requires login)

### Products & Categories
- `GET /api/products` — Paginated, searchable, filterable active catalog
- `GET /api/products/:id` — Product details
- `POST /api/products` — Create product (Admin)
- `PUT /api/products/:id` — Update product (Admin)
- `DELETE /api/products/:id` — Archive product (Admin)
- `GET /api/categories` — List categories
- `POST /api/categories` / `PUT /api/categories/:id` / `DELETE /api/categories/:id` — Manage categories (Admin)

### Cart (Buyer)
- `GET /api/cart` — View cart
- `POST /api/cart/items` — Add item
- `PUT /api/cart/items/:id` — Update quantity
- `DELETE /api/cart/items/:id` — Remove item

### Orders & Invoices
- `POST /api/orders` — Place order from cart (Buyer)
- `GET /api/orders` — List orders (Buyer: own, Admin/Manager: all)
- `GET /api/orders/:id` — Get order details (with ownership check)
- `PATCH /api/orders/:id/status` — Transition order status (Manager/Admin)
- `PATCH /api/orders/:id/cancel` — Cancel eligible order and restore stock (Buyer/Admin)
- `GET /api/invoices/:id` — Get invoice details (with ownership check)

### Inventory & Admin
- `GET /api/inventory` — View stock levels (Admin/Manager)
- `PATCH /api/inventory/:productId/adjust` — Adjust stock (Admin)
- `GET /api/inventory/:productId/movements` — Stock movement history (Admin/Manager)
- `GET /api/admin/dashboard` / `GET /api/admin/users` / `GET /api/admin/reports` — Admin endpoints
