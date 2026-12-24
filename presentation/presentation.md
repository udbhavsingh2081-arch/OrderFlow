# OrderFlow — Final Presentation & Demo Script

## Slide Outline
1. **Title:** OrderFlow — B2B Order Management Platform
2. **Problem Statement:** Manual wholesale ordering causes overselling, duplicate orders, and delayed fulfillment.
3. **Stakeholders & Roles:** Buyer, Manager, System Admin.
4. **Solution Overview:** Centralized catalog, transaction-safe inventory, order workflow, PDF invoices, and audit logs.
5. **Technology Stack:** Node.js, Express 5, EJS, Bootstrap 5, MySQL 8, Sequelize ORM, PDFKit, Joi.
6. **Architecture:** MVC + Service Layer (`orderService`, `inventoryService`, `invoiceService`, `reportService`, `activityLogService`).
7. **Database Design:** 10 relational tables (`Users`, `Categories`, `Products`, `Carts`, `CartItems`, `Orders`, `OrderItems`, `StockMovements`, `Invoices`, `ActivityLogs`).
8. **Role-Based Access Control:** Backend middleware (`isLoggedIn`, `isBuyer`, `isManager`, `isAdmin`, `authorize`).
9. **Transaction-Safe Order & Inventory Flow:** Atomic stock deduction and single-restoration on cancellation.
10. **PDF Invoicing & REST APIs:** `pdfkit` invoice generation and `/api/*` JSON endpoints.
11. **Testing & Validation:** `tests/auth/auth.test.js` and `tests/e2e.test.js` passing against MySQL.
12. **Deployment & Future Improvements:** Deployed on Vercel + Aiven MySQL; future enhancements include payment gateway integration and email notifications.
