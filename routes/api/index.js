const express = require("express");
const router = express.Router();

const isLoggedIn = require("../../middleware/isLoggedIn");
const isAdmin = require("../../middleware/isAdmin");
const isBuyer = require("../../middleware/isBuyer");
const authorize = require("../../middleware/authorize");
const validate = require("../../middleware/validate");
const { registerSchema, loginSchema } = require("../../validators/authSchemas");
const {
    categorySchema,
    productSchema,
    productUpdateSchema,
    stockAdjustSchema,
    cartAddSchema,
    cartUpdateSchema,
    checkoutSchema,
    orderStatusSchema
} = require("../../validators/appSchemas");

const apiAuthController = require("../../controllers/api/apiAuthController");
const apiController = require("../../controllers/api/apiController");

// Auth
router.post("/auth/register", validate(registerSchema), apiAuthController.register);
router.post("/auth/login", validate(loginSchema), apiAuthController.login);
router.post("/auth/logout", apiAuthController.logout);
router.get("/auth/me", isLoggedIn, apiAuthController.me);

// Products
router.get("/products", apiController.listProducts);
router.get("/products/:id", apiController.getProduct);
router.post("/products", isLoggedIn, isAdmin, validate(productSchema), apiController.createProduct);
router.put("/products/:id", isLoggedIn, isAdmin, validate(productUpdateSchema), apiController.updateProduct);
router.delete("/products/:id", isLoggedIn, isAdmin, apiController.archiveProduct);

// Categories
router.get("/categories", apiController.listCategories);
router.post("/categories", isLoggedIn, isAdmin, validate(categorySchema), apiController.createCategory);
router.put("/categories/:id", isLoggedIn, isAdmin, validate(categorySchema), apiController.updateCategory);
router.delete("/categories/:id", isLoggedIn, isAdmin, apiController.deleteCategory);

// Cart
router.get("/cart", isLoggedIn, isBuyer, apiController.getCart);
router.post("/cart/items", isLoggedIn, isBuyer, validate(cartAddSchema), apiController.addCartItem);
router.put("/cart/items/:id", isLoggedIn, isBuyer, validate(cartUpdateSchema), apiController.updateCartItem);
router.delete("/cart/items/:id", isLoggedIn, isBuyer, apiController.removeCartItem);

// Orders
router.post("/orders", isLoggedIn, isBuyer, validate(checkoutSchema), apiController.placeOrder);
router.get("/orders", isLoggedIn, authorize("buyer", "admin", "manager"), apiController.listOrders);
router.get("/orders/:id", isLoggedIn, authorize("buyer", "admin", "manager"), apiController.getOrder);
router.patch("/orders/:id/status", isLoggedIn, authorize("admin", "manager"), validate(orderStatusSchema), apiController.updateOrderStatus);
router.patch("/orders/:id/cancel", isLoggedIn, authorize("buyer", "admin"), apiController.cancelOrder);

// Inventory
router.get("/inventory", isLoggedIn, authorize("admin", "manager"), apiController.listInventory);
router.patch("/inventory/:productId/adjust", isLoggedIn, isAdmin, validate(stockAdjustSchema), apiController.adjustInventory);
router.get("/inventory/:productId/movements", isLoggedIn, authorize("admin", "manager"), apiController.getProductMovements);

// Invoices
router.get("/invoices/:id", isLoggedIn, authorize("buyer", "admin", "manager"), apiController.getInvoice);

// Admin
router.get("/admin/dashboard", isLoggedIn, isAdmin, apiController.getAdminDashboard);
router.get("/admin/users", isLoggedIn, isAdmin, apiController.getAdminUsers);
router.get("/admin/reports", isLoggedIn, isAdmin, apiController.getAdminReports);

module.exports = router;
