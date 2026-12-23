const bcrypt = require("bcryptjs");
const { Op } = require("sequelize");
const {
    User,
    Category,
    Product,
    Order,
    OrderItem,
    StockMovement,
    ActivityLog,
    Invoice
} = require("../models");
const { adjustStock } = require("../services/inventoryService");
const { updateOrderStatus } = require("../services/orderService");
const { logActivity } = require("../services/activityLogService");
const { getAdminDashboardStats, getAdminReports } = require("../services/reportService");

// Dashboard
exports.dashboard = async (req, res, next) => {
    try {
        const stats = await getAdminDashboardStats();
        res.render("admin/dashboard", { title: "Admin Dashboard", stats });
    } catch (error) {
        next(error);
    }
};

// User Management
exports.listUsers = async (req, res, next) => {
    try {
        const { search = "", role = "" } = req.query;
        const where = {};
        if (role && ["admin", "buyer", "manager"].includes(role)) {
            where.role = role;
        }
        if (search.trim()) {
            where[Op.or] = [
                { name: { [Op.like]: `%${search.trim()}%` } },
                { email: { [Op.like]: `%${search.trim()}%` } },
                { companyName: { [Op.like]: `%${search.trim()}%` } }
            ];
        }
        const users = await User.findAll({
            where,
            attributes: { exclude: ["password"] },
            order: [["createdAt", "DESC"]]
        });
        res.render("admin/users", { title: "User Management", users, search, role });
    } catch (error) {
        next(error);
    }
};

exports.createUser = async (req, res, next) => {
    try {
        const { name, email, password, role, companyName, phone } = req.body;
        if (!name || !email || !password || password.length < 8) {
            req.flash("error", "Name, valid email, and password (min 8 chars) are required.");
            return res.redirect("/admin/users");
        }
        const normalizedEmail = email.toLowerCase().trim();
        const existing = await User.findOne({ where: { email: normalizedEmail } });
        if (existing) {
            req.flash("error", "A user with this email already exists.");
            return res.redirect("/admin/users");
        }
        const allowedRole = ["admin", "buyer", "manager"].includes(role) ? role : "buyer";
        const hashedPassword = await bcrypt.hash(password, 12);
        const created = await User.create({
            name: name.trim(),
            email: normalizedEmail,
            password: hashedPassword,
            role: allowedRole,
            companyName: companyName || null,
            phone: phone || null,
            isActive: true
        });
        await logActivity({
            userId: req.user.id,
            action: "USER_CREATED",
            entityType: "User",
            entityId: created.id,
            description: `Admin created ${allowedRole} account: ${created.email}`,
            ipAddress: req.ip
        });
        req.flash("success", `User ${created.name} (${created.role}) created.`);
        res.redirect("/admin/users");
    } catch (error) {
        next(error);
    }
};

exports.showEditUser = async (req, res, next) => {
    try {
        const targetUser = await User.findByPk(req.params.id, {
            attributes: { exclude: ["password"] }
        });
        if (!targetUser) {
            req.flash("error", "User not found.");
            return res.redirect("/admin/users");
        }
        res.render("admin/user-edit", { title: "Edit User", targetUser });
    } catch (error) {
        next(error);
    }
};

exports.updateUser = async (req, res, next) => {
    try {
        const targetUser = await User.findByPk(req.params.id);
        if (!targetUser) {
            req.flash("error", "User not found.");
            return res.redirect("/admin/users");
        }

        const { name, role, phone, companyName, address } = req.body;
        const isActive = req.body.isActive === "true" || req.body.isActive === "on" || req.body.isActive === true;

        if (targetUser.id === req.user.id && role !== targetUser.role) {
            req.flash("error", "You cannot change your own role.");
            return res.redirect(`/admin/users/${targetUser.id}/edit`);
        }

        if (targetUser.role === "admin" && (role !== "admin" || !isActive)) {
            const activeAdmins = await User.count({ where: { role: "admin", isActive: true } });
            if (activeAdmins <= 1) {
                req.flash("error", "Cannot deactivate or demote the only active administrator.");
                return res.redirect(`/admin/users/${targetUser.id}/edit`);
            }
        }

        const previousRole = targetUser.role;
        await targetUser.update({
            name,
            role,
            phone: phone || null,
            companyName: companyName || null,
            address: address || null,
            isActive
        });

        await logActivity({
            userId: req.user.id,
            action: previousRole !== role ? "USER_ROLE_UPDATED" : "USER_UPDATED",
            entityType: "User",
            entityId: targetUser.id,
            description: `Updated user ${targetUser.email} (role: ${role}, active: ${isActive}).`,
            ipAddress: req.ip
        });

        req.flash("success", "User updated successfully.");
        res.redirect("/admin/users");
    } catch (error) {
        next(error);
    }
};

exports.toggleUserStatus = async (req, res, next) => {
    try {
        const targetUser = await User.findByPk(req.params.id);
        if (!targetUser) {
            req.flash("error", "User not found.");
            return res.redirect("/admin/users");
        }
        if (targetUser.id === req.user.id) {
            req.flash("error", "You cannot deactivate your own account.");
            return res.redirect("/admin/users");
        }
        if (targetUser.role === "admin" && targetUser.isActive) {
            const activeAdmins = await User.count({ where: { role: "admin", isActive: true } });
            if (activeAdmins <= 1) {
                req.flash("error", "Cannot deactivate the only active administrator.");
                return res.redirect("/admin/users");
            }
        }
        const nextState = !targetUser.isActive;
        await targetUser.update({ isActive: nextState });
        await logActivity({
            userId: req.user.id,
            action: nextState ? "USER_REACTIVATED" : "USER_DEACTIVATED",
            entityType: "User",
            entityId: targetUser.id,
            description: `${nextState ? "Reactivated" : "Deactivated"} user ${targetUser.email}.`,
            ipAddress: req.ip
        });
        req.flash("success", `User ${targetUser.name} ${nextState ? "activated" : "deactivated"}.`);
        res.redirect("/admin/users");
    } catch (error) {
        next(error);
    }
};

// Category Management
exports.listCategories = async (req, res, next) => {
    try {
        const categories = await Category.findAll({ order: [["name", "ASC"]] });
        res.render("admin/categories", { title: "Categories", categories });
    } catch (error) {
        next(error);
    }
};

exports.createCategory = async (req, res, next) => {
    try {
        const { name, description } = req.body;
        const existing = await Category.findOne({ where: { name: name.trim() } });
        if (existing) {
            req.flash("error", "Category name already exists.");
            return res.redirect("/admin/categories");
        }
        const category = await Category.create({
            name: name.trim(),
            description: description || null,
            isActive: true
        });
        await logActivity({
            userId: req.user.id,
            action: "CATEGORY_CREATED",
            entityType: "Category",
            entityId: category.id,
            description: `Created category: ${category.name}`,
            ipAddress: req.ip
        });
        req.flash("success", "Category created.");
        res.redirect("/admin/categories");
    } catch (error) {
        next(error);
    }
};

exports.updateCategory = async (req, res, next) => {
    try {
        const category = await Category.findByPk(req.params.id);
        if (!category) {
            req.flash("error", "Category not found.");
            return res.redirect("/admin/categories");
        }
        const { name, description } = req.body;
        const duplicate = await Category.findOne({
            where: { name: name.trim(), id: { [Op.ne]: category.id } }
        });
        if (duplicate) {
            req.flash("error", "Another category with this name already exists.");
            return res.redirect("/admin/categories");
        }
        await category.update({ name: name.trim(), description: description || null });
        await logActivity({
            userId: req.user.id,
            action: "CATEGORY_UPDATED",
            entityType: "Category",
            entityId: category.id,
            description: `Updated category: ${category.name}`,
            ipAddress: req.ip
        });
        req.flash("success", "Category updated.");
        res.redirect("/admin/categories");
    } catch (error) {
        next(error);
    }
};

exports.toggleCategory = async (req, res, next) => {
    try {
        const category = await Category.findByPk(req.params.id);
        if (!category) {
            req.flash("error", "Category not found.");
            return res.redirect("/admin/categories");
        }
        await category.update({ isActive: !category.isActive });
        req.flash("success", `Category ${category.isActive ? "activated" : "deactivated"}.`);
        res.redirect("/admin/categories");
    } catch (error) {
        next(error);
    }
};

// Product Management
exports.listProducts = async (req, res, next) => {
    try {
        const { search = "", categoryId = "" } = req.query;
        const where = {};
        if (categoryId) where.categoryId = categoryId;
        if (search.trim()) {
            where[Op.or] = [
                { name: { [Op.like]: `%${search.trim()}%` } },
                { SKU: { [Op.like]: `%${search.trim()}%` } }
            ];
        }
        const [products, categories] = await Promise.all([
            Product.findAll({
                where,
                include: [{ model: Category, as: "category" }],
                order: [["createdAt", "DESC"]]
            }),
            Category.findAll({ order: [["name", "ASC"]] })
        ]);
        res.render("admin/products", {
            title: "Manage Products",
            products,
            categories,
            search,
            categoryId
        });
    } catch (error) {
        next(error);
    }
};

exports.showNewProduct = async (req, res, next) => {
    try {
        const categories = await Category.findAll({ where: { isActive: true }, order: [["name", "ASC"]] });
        res.render("admin/product-form", { title: "New Product", product: null, categories });
    } catch (error) {
        next(error);
    }
};

exports.createProduct = async (req, res, next) => {
    try {
        const { name, SKU, description, price, stock, lowStockThreshold, categoryId } = req.body;
        const existingSku = await Product.findOne({ where: { SKU: SKU.trim() } });
        if (existingSku) {
            req.flash("error", "A product with this SKU already exists.");
            return res.redirect("/admin/products/new");
        }
        const category = await Category.findByPk(categoryId);
        if (!category) {
            req.flash("error", "Selected category does not exist.");
            return res.redirect("/admin/products/new");
        }

        const imagePath = req.file ? `/uploads/products/${req.file.filename}` : null;
        const product = await Product.create({
            name: name.trim(),
            SKU: SKU.trim(),
            description: description || null,
            price,
            stock: 0,
            lowStockThreshold: lowStockThreshold ?? 10,
            image: imagePath,
            categoryId,
            isActive: true
        });

        if (Number(stock) > 0) {
            await adjustStock({
                productId: product.id,
                userId: req.user.id,
                movementType: "stock_in",
                quantityDelta: Number(stock),
                reason: "Initial stock on product creation",
                referenceType: "Product",
                referenceId: product.id,
                ipAddress: req.ip
            });
        }

        await logActivity({
            userId: req.user.id,
            action: "PRODUCT_CREATED",
            entityType: "Product",
            entityId: product.id,
            description: `Created product ${product.name} (${product.SKU}) at $${product.price}.`,
            ipAddress: req.ip
        });

        req.flash("success", "Product created successfully.");
        res.redirect("/admin/products");
    } catch (error) {
        next(error);
    }
};

exports.showEditProduct = async (req, res, next) => {
    try {
        const [product, categories] = await Promise.all([
            Product.findByPk(req.params.id),
            Category.findAll({ order: [["name", "ASC"]] })
        ]);
        if (!product) {
            req.flash("error", "Product not found.");
            return res.redirect("/admin/products");
        }
        res.render("admin/product-form", { title: "Edit Product", product, categories });
    } catch (error) {
        next(error);
    }
};

exports.updateProduct = async (req, res, next) => {
    try {
        const product = await Product.findByPk(req.params.id);
        if (!product) {
            req.flash("error", "Product not found.");
            return res.redirect("/admin/products");
        }
        const { name, SKU, description, price, lowStockThreshold, categoryId } = req.body;
        const duplicateSku = await Product.findOne({
            where: { SKU: SKU.trim(), id: { [Op.ne]: product.id } }
        });
        if (duplicateSku) {
            req.flash("error", "Another product already uses this SKU.");
            return res.redirect(`/admin/products/${product.id}/edit`);
        }

        const isActive = req.body.isActive === "true" || req.body.isActive === "on" || req.body.isActive === true;
        const imagePath = req.file ? `/uploads/products/${req.file.filename}` : product.image;

        await product.update({
            name: name.trim(),
            SKU: SKU.trim(),
            description: description || null,
            price,
            lowStockThreshold: lowStockThreshold ?? product.lowStockThreshold,
            categoryId,
            image: imagePath,
            isActive
        });

        await logActivity({
            userId: req.user.id,
            action: "PRODUCT_UPDATED",
            entityType: "Product",
            entityId: product.id,
            description: `Updated product ${product.name} (${product.SKU}).`,
            ipAddress: req.ip
        });

        req.flash("success", "Product updated successfully.");
        res.redirect("/admin/products");
    } catch (error) {
        next(error);
    }
};

exports.toggleProduct = async (req, res, next) => {
    try {
        const product = await Product.findByPk(req.params.id);
        if (!product) {
            req.flash("error", "Product not found.");
            return res.redirect("/admin/products");
        }
        const nextState = !product.isActive;
        await product.update({ isActive: nextState });
        await logActivity({
            userId: req.user.id,
            action: nextState ? "PRODUCT_ACTIVATED" : "PRODUCT_ARCHIVED",
            entityType: "Product",
            entityId: product.id,
            description: `${nextState ? "Activated" : "Archived"} product ${product.name} (${product.SKU}).`,
            ipAddress: req.ip
        });
        req.flash("success", `Product ${nextState ? "activated" : "archived"}.`);
        res.redirect("/admin/products");
    } catch (error) {
        next(error);
    }
};

// Inventory Management
exports.inventoryPage = async (req, res, next) => {
    try {
        const [products, movements] = await Promise.all([
            Product.findAll({
                include: [{ model: Category, as: "category" }],
                order: [["stock", "ASC"]]
            }),
            StockMovement.findAll({
                include: [
                    { model: Product, as: "product", attributes: ["id", "name", "SKU"] },
                    { model: User, as: "performedBy", attributes: ["id", "name", "role"] }
                ],
                order: [["createdAt", "DESC"]],
                limit: 30
            })
        ]);
        res.render("admin/inventory", { title: "Inventory Management", products, movements });
    } catch (error) {
        next(error);
    }
};

exports.adjustProductStock = async (req, res, next) => {
    try {
        const { movementType, quantity, reason } = req.body;
        const delta = movementType === "stock_out" ? -Number(quantity) : Number(quantity);
        await adjustStock({
            productId: req.params.productId,
            userId: req.user.id,
            movementType,
            quantityDelta: delta,
            reason,
            referenceType: "Manual",
            ipAddress: req.ip
        });
        req.flash("success", "Stock updated successfully.");
        res.redirect("/admin/inventory");
    } catch (error) {
        req.flash("error", error.message);
        res.redirect("/admin/inventory");
    }
};

// Admin Orders
exports.listOrders = async (req, res, next) => {
    try {
        const { status = "", search = "" } = req.query;
        const where = {};
        if (status) where.status = status;
        if (search.trim()) where.orderNumber = { [Op.like]: `%${search.trim()}%` };

        const orders = await Order.findAll({
            where,
            include: [{ model: User, as: "buyer", attributes: ["id", "name", "email", "companyName"] }],
            order: [["createdAt", "DESC"]]
        });
        res.render("admin/orders", { title: "All Orders", orders, status, search });
    } catch (error) {
        next(error);
    }
};

exports.showOrder = async (req, res, next) => {
    try {
        const order = await Order.findByPk(req.params.id, {
            include: [
                { model: User, as: "buyer", attributes: ["id", "name", "email", "companyName", "phone"] },
                { model: OrderItem, as: "items" },
                { model: Invoice, as: "invoice" }
            ]
        });
        if (!order) {
            req.flash("error", "Order not found.");
            return res.redirect("/admin/orders");
        }
        res.render("admin/order-detail", { title: `Order ${order.orderNumber}`, order });
    } catch (error) {
        next(error);
    }
};

exports.updateOrderStatus = async (req, res, next) => {
    try {
        await updateOrderStatus({
            orderId: req.params.id,
            newStatus: req.body.status,
            userId: req.user.id,
            ipAddress: req.ip
        });
        req.flash("success", `Order status updated to ${req.body.status}.`);
        res.redirect(`/admin/orders/${req.params.id}`);
    } catch (error) {
        req.flash("error", error.message);
        res.redirect(`/admin/orders/${req.params.id}`);
    }
};

// Reports
exports.reportsPage = async (req, res, next) => {
    try {
        const report = await getAdminReports();
        res.render("admin/reports", { title: "Business Reports", report });
    } catch (error) {
        next(error);
    }
};

// Activity Logs
exports.activityLogsPage = async (req, res, next) => {
    try {
        const logs = await ActivityLog.findAll({
            include: [{ model: User, as: "user", attributes: ["id", "name", "email", "role"] }],
            order: [["createdAt", "DESC"]],
            limit: 100
        });
        res.render("admin/activity-logs", { title: "Activity Logs", logs });
    } catch (error) {
        next(error);
    }
};
