const express = require("express");
const router = express.Router();

const isLoggedIn = require("../middleware/isLoggedIn");
const isAdmin = require("../middleware/isAdmin");
const validate = require("../middleware/validate");
const upload = require("../middleware/upload");
const adminController = require("../controllers/adminController");
const {
    categorySchema,
    productSchema,
    productUpdateSchema,
    stockAdjustSchema,
    orderStatusSchema,
    userUpdateSchema
} = require("../validators/appSchemas");

router.use(isLoggedIn, isAdmin);

// Dashboard
router.get("/dashboard", adminController.dashboard);

// Users
router.get("/users", adminController.listUsers);
router.post("/users", adminController.createUser);
router.get("/users/:id/edit", adminController.showEditUser);
router.put("/users/:id", validate(userUpdateSchema), adminController.updateUser);
router.patch("/users/:id/toggle", adminController.toggleUserStatus);

// Categories
router.get("/categories", adminController.listCategories);
router.post("/categories", validate(categorySchema, "/admin/categories"), adminController.createCategory);
router.put("/categories/:id", validate(categorySchema, "/admin/categories"), adminController.updateCategory);
router.patch("/categories/:id/toggle", adminController.toggleCategory);

// Products
router.get("/products", adminController.listProducts);
router.get("/products/new", adminController.showNewProduct);
router.post("/products", upload.single("image"), validate(productSchema, "/admin/products/new"), adminController.createProduct);
router.get("/products/:id/edit", adminController.showEditProduct);
router.put("/products/:id", upload.single("image"), validate(productUpdateSchema), adminController.updateProduct);
router.patch("/products/:id/toggle", adminController.toggleProduct);

// Inventory
router.get("/inventory", adminController.inventoryPage);
router.post("/inventory/:productId/adjust", validate(stockAdjustSchema, "/admin/inventory"), adminController.adjustProductStock);

// Orders
router.get("/orders", adminController.listOrders);
router.get("/orders/:id", adminController.showOrder);
router.patch("/orders/:id/status", validate(orderStatusSchema), adminController.updateOrderStatus);

// Reports & Logs
router.get("/reports", adminController.reportsPage);
router.get("/activity-logs", adminController.activityLogsPage);

module.exports = router;
