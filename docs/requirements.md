# OrderFlow — Requirements Specification

## 1. Overview
**OrderFlow** is a centralized B2B Order Management Platform enabling buyers to browse catalogs and place orders, managers to fulfill and ship orders, and administrators to manage inventory, users, invoices, reports, and audit logs.

## 2. Stakeholders & Roles
- **Buyer:** Registers, browses active products, manages cart, places orders, cancels eligible orders, and downloads PDF invoices.
- **Manager:** Reviews pending/processing orders, updates valid order statuses, and tracks fulfillment.
- **Admin:** Manages users, categories, products, stock movements, reports, and activity logs.

## 3. Core Business Rules
- Public registration creates `buyer` accounts only; admins create privileged accounts.
- Order placement runs inside a MySQL transaction to validate stock, deduct inventory, create `OrderItems`, record `StockMovements`, and clear the cart atomically.
- Cancelling an eligible order restores stock once and records a reversal `StockMovement`.
- Invalid status transitions and unauthorized role actions (`403`) are blocked on the backend.
