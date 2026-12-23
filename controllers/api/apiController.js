const { Op } = require("sequelize");
const {
    User,
    Category,
    Product,
    Cart,
    CartItem,
    Order,
    OrderItem,
    StockMovement,
    Invoice
} = require("../../models");
const { adjustStock } = require("../../services/inventoryService");
const { placeOrderFromCart, updateOrderStatus, cancelOrder } = require("../../services/orderService");
const { logActivity } = require("../../services/activityLogService");
const { getAdminDashboardStats, getAdminReports } = require("../../services/reportService");

// Products
exports.listProducts = async (req, res, next) => {
    try {
        const page = Math.max(1, parseInt(req.query.page, 10) || 1);
        const limit = Math.min(50, Math.max(1, parseInt(req.query.limit, 10) || 20));
        const offset = (page - 1) * limit;
        const { search = "", categoryId = "" } = req.query;

        const where = { isActive: true };
        if (categoryId) where.categoryId = categoryId;
        if (search.trim()) {
            where[Op.or] = [
                { name: { [Op.like]: `%${search.trim()}%` } },
                { SKU: { [Op.like]: `%${search.trim()}%` } }
            ];
        }

        const { count, rows } = await Product.findAndCountAll({
            where,
            include: [{ model: Category, as: "category", attributes: ["id", "name"] }],
            limit,
            offset,
            order: [["createdAt", "DESC"]]
        });

        res.json({
            success: true,
            message: "Products fetched successfully.",
            data: { items: rows, total: count, page, totalPages: Math.ceil(count / limit) }
        });
    } catch (error) {
        next(error);
    }
};

exports.getProduct = async (req, res, next) => {
    try {
        const product = await Product.findByPk(req.params.id, {
            include: [{ model: Category, as: "category", attributes: ["id", "name"] }]
        });
        if (!product) return res.status(404).json({ success: false, message: "Product not found." });
        res.json({ success: true, message: "Product fetched.", data: product });
    } catch (error) {
        next(error);
    }
};

exports.createProduct = async (req, res, next) => {
    try {
        const { name, SKU, description, price, stock, lowStockThreshold, categoryId } = req.body;
        const dup = await Product.findOne({ where: { SKU: SKU.trim() } });
        if (dup) return res.status(409).json({ success: false, message: "SKU already exists." });
        const cat = await Category.findByPk(categoryId);
        if (!cat) return res.status(400).json({ success: false, message: "Invalid categoryId." });

        const product = await Product.create({
            name: name.trim(),
            SKU: SKU.trim(),
            description: description || null,
            price,
            stock: 0,
            lowStockThreshold: lowStockThreshold ?? 10,
            categoryId,
            isActive: true
        });

        if (Number(stock) > 0) {
            await adjustStock({
                productId: product.id,
                userId: req.user.id,
                movementType: "stock_in",
                quantityDelta: Number(stock),
                reason: "Initial stock via API",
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
            description: `Created product ${product.name} (${product.SKU}) via API.`,
            ipAddress: req.ip
        });

        const fresh = await Product.findByPk(product.id);
        res.status(201).json({ success: true, message: "Product created successfully.", data: fresh });
    } catch (error) {
        next(error);
    }
};

exports.updateProduct = async (req, res, next) => {
    try {
        const product = await Product.findByPk(req.params.id);
        if (!product) return res.status(404).json({ success: false, message: "Product not found." });
        const { name, SKU, description, price, lowStockThreshold, categoryId, isActive } = req.body;

        const dup = await Product.findOne({ where: { SKU: SKU.trim(), id: { [Op.ne]: product.id } } });
        if (dup) return res.status(409).json({ success: false, message: "SKU already exists." });

        await product.update({
            name: name.trim(),
            SKU: SKU.trim(),
            description: description || null,
            price,
            lowStockThreshold: lowStockThreshold ?? product.lowStockThreshold,
            categoryId,
            isActive: isActive !== undefined ? Boolean(isActive) : product.isActive
        });

        await logActivity({
            userId: req.user.id,
            action: "PRODUCT_UPDATED",
            entityType: "Product",
            entityId: product.id,
            description: `Updated product ${product.name} via API.`,
            ipAddress: req.ip
        });

        res.json({ success: true, message: "Product updated.", data: product });
    } catch (error) {
        next(error);
    }
};

exports.archiveProduct = async (req, res, next) => {
    try {
        const product = await Product.findByPk(req.params.id);
        if (!product) return res.status(404).json({ success: false, message: "Product not found." });
        await product.update({ isActive: false });
        res.json({ success: true, message: "Product archived.", data: product });
    } catch (error) {
        next(error);
    }
};

// Categories
exports.listCategories = async (req, res, next) => {
    try {
        const categories = await Category.findAll({ order: [["name", "ASC"]] });
        res.json({ success: true, message: "Categories fetched.", data: categories });
    } catch (error) {
        next(error);
    }
};

exports.createCategory = async (req, res, next) => {
    try {
        const { name, description } = req.body;
        const dup = await Category.findOne({ where: { name: name.trim() } });
        if (dup) return res.status(409).json({ success: false, message: "Category already exists." });
        const category = await Category.create({ name: name.trim(), description: description || null });
        res.status(201).json({ success: true, message: "Category created.", data: category });
    } catch (error) {
        next(error);
    }
};

exports.updateCategory = async (req, res, next) => {
    try {
        const category = await Category.findByPk(req.params.id);
        if (!category) return res.status(404).json({ success: false, message: "Category not found." });
        await category.update({ name: req.body.name.trim(), description: req.body.description || null });
        res.json({ success: true, message: "Category updated.", data: category });
    } catch (error) {
        next(error);
    }
};

exports.deleteCategory = async (req, res, next) => {
    try {
        const category = await Category.findByPk(req.params.id);
        if (!category) return res.status(404).json({ success: false, message: "Category not found." });
        const productCount = await Product.count({ where: { categoryId: category.id } });
        if (productCount > 0) {
            await category.update({ isActive: false });
            return res.json({ success: true, message: "Category has products and was deactivated.", data: category });
        }
        await category.destroy();
        res.json({ success: true, message: "Category deleted." });
    } catch (error) {
        next(error);
    }
};

// Cart
exports.getCart = async (req, res, next) => {
    try {
        const [cart] = await Cart.findOrCreate({ where: { buyerId: req.user.id }, defaults: { buyerId: req.user.id } });
        const items = await CartItem.findAll({
            where: { cartId: cart.id },
            include: [{ model: Product, as: "product" }]
        });
        const subtotal = items.reduce((sum, i) => sum + Number(i.product?.price || 0) * i.quantity, 0);
        res.json({ success: true, message: "Cart fetched.", data: { cartId: cart.id, items, subtotal: Number(subtotal.toFixed(2)) } });
    } catch (error) {
        next(error);
    }
};

exports.addCartItem = async (req, res, next) => {
    try {
        const { productId, quantity } = req.body;
        const product = await Product.findOne({ where: { id: productId, isActive: true } });
        if (!product) return res.status(404).json({ success: false, message: "Product not found or inactive." });
        if (product.stock < quantity) return res.status(400).json({ success: false, message: "Insufficient stock." });

        const [cart] = await Cart.findOrCreate({ where: { buyerId: req.user.id }, defaults: { buyerId: req.user.id } });
        const existing = await CartItem.findOne({ where: { cartId: cart.id, productId } });
        if (existing) {
            if (product.stock < existing.quantity + quantity) {
                return res.status(400).json({ success: false, message: "Insufficient stock." });
            }
            await existing.update({ quantity: existing.quantity + quantity });
            return res.json({ success: true, message: "Cart item updated.", data: existing });
        }
        const item = await CartItem.create({ cartId: cart.id, productId, quantity });
        res.status(201).json({ success: true, message: "Item added to cart.", data: item });
    } catch (error) {
        next(error);
    }
};

exports.updateCartItem = async (req, res, next) => {
    try {
        const cart = await Cart.findOne({ where: { buyerId: req.user.id } });
        if (!cart) return res.status(404).json({ success: false, message: "Cart not found." });
        const item = await CartItem.findOne({
            where: { id: req.params.id, cartId: cart.id },
            include: [{ model: Product, as: "product" }]
        });
        if (!item) return res.status(404).json({ success: false, message: "Cart item not found." });
        if (req.body.quantity > item.product.stock) {
            return res.status(400).json({ success: false, message: "Insufficient stock." });
        }
        await item.update({ quantity: req.body.quantity });
        res.json({ success: true, message: "Cart item updated.", data: item });
    } catch (error) {
        next(error);
    }
};

exports.removeCartItem = async (req, res, next) => {
    try {
        const cart = await Cart.findOne({ where: { buyerId: req.user.id } });
        if (!cart) return res.status(404).json({ success: false, message: "Cart not found." });
        const deleted = await CartItem.destroy({ where: { id: req.params.id, cartId: cart.id } });
        if (!deleted) return res.status(404).json({ success: false, message: "Cart item not found." });
        res.json({ success: true, message: "Item removed from cart." });
    } catch (error) {
        next(error);
    }
};

// Orders
exports.placeOrder = async (req, res, next) => {
    try {
        const order = await placeOrderFromCart({
            buyerId: req.user.id,
            shippingAddress: req.body.shippingAddress,
            notes: req.body.notes,
            ipAddress: req.ip
        });
        res.status(201).json({ success: true, message: "Order placed successfully.", data: order });
    } catch (error) {
        next(error);
    }
};

exports.listOrders = async (req, res, next) => {
    try {
        const where = req.user.role === "buyer" ? { buyerId: req.user.id } : {};
        if (req.query.status) where.status = req.query.status;
        const orders = await Order.findAll({
            where,
            include: [{ model: User, as: "buyer", attributes: ["id", "name", "email", "companyName"] }],
            order: [["createdAt", "DESC"]]
        });
        res.json({ success: true, message: "Orders fetched.", data: orders });
    } catch (error) {
        next(error);
    }
};

exports.getOrder = async (req, res, next) => {
    try {
        const order = await Order.findByPk(req.params.id, {
            include: [
                { model: OrderItem, as: "items" },
                { model: Invoice, as: "invoice" },
                { model: User, as: "buyer", attributes: ["id", "name", "email", "companyName"] }
            ]
        });
        if (!order) return res.status(404).json({ success: false, message: "Order not found." });
        if (req.user.role === "buyer" && order.buyerId !== req.user.id) {
            return res.status(403).json({ success: false, message: "Forbidden." });
        }
        res.json({ success: true, message: "Order fetched.", data: order });
    } catch (error) {
        next(error);
    }
};

exports.updateOrderStatus = async (req, res, next) => {
    try {
        const order = await updateOrderStatus({
            orderId: req.params.id,
            newStatus: req.body.status,
            userId: req.user.id,
            ipAddress: req.ip
        });
        res.json({ success: true, message: "Order status updated.", data: order });
    } catch (error) {
        next(error);
    }
};

exports.cancelOrder = async (req, res, next) => {
    try {
        const order = await cancelOrder({
            orderId: req.params.id,
            userId: req.user.id,
            userRole: req.user.role,
            ipAddress: req.ip
        });
        res.json({ success: true, message: "Order cancelled.", data: order });
    } catch (error) {
        next(error);
    }
};

// Inventory
exports.listInventory = async (req, res, next) => {
    try {
        const products = await Product.findAll({
            attributes: ["id", "name", "SKU", "stock", "lowStockThreshold", "isActive"],
            order: [["stock", "ASC"]]
        });
        res.json({ success: true, message: "Inventory fetched.", data: products });
    } catch (error) {
        next(error);
    }
};

exports.adjustInventory = async (req, res, next) => {
    try {
        const { movementType, quantity, reason } = req.body;
        const delta = movementType === "stock_out" ? -Number(quantity) : Number(quantity);
        const result = await adjustStock({
            productId: req.params.productId,
            userId: req.user.id,
            movementType,
            quantityDelta: delta,
            reason,
            referenceType: "API",
            ipAddress: req.ip
        });
        res.json({ success: true, message: "Stock adjusted.", data: result });
    } catch (error) {
        next(error);
    }
};

exports.getProductMovements = async (req, res, next) => {
    try {
        const movements = await StockMovement.findAll({
            where: { productId: req.params.productId },
            order: [["createdAt", "DESC"]]
        });
        res.json({ success: true, message: "Stock movements fetched.", data: movements });
    } catch (error) {
        next(error);
    }
};

// Invoices & Admin
exports.getInvoice = async (req, res, next) => {
    try {
        const invoice = await Invoice.findByPk(req.params.id, {
            include: [{ model: Order, as: "order", include: [{ model: OrderItem, as: "items" }] }]
        });
        if (!invoice) return res.status(404).json({ success: false, message: "Invoice not found." });
        if (req.user.role === "buyer" && invoice.buyerId !== req.user.id) {
            return res.status(403).json({ success: false, message: "Forbidden." });
        }
        res.json({ success: true, message: "Invoice fetched.", data: invoice });
    } catch (error) {
        next(error);
    }
};

exports.getAdminDashboard = async (req, res, next) => {
    try {
        const stats = await getAdminDashboardStats();
        res.json({ success: true, message: "Admin dashboard fetched.", data: stats });
    } catch (error) {
        next(error);
    }
};

exports.getAdminUsers = async (req, res, next) => {
    try {
        const users = await User.findAll({ attributes: { exclude: ["password"] }, order: [["createdAt", "DESC"]] });
        res.json({ success: true, message: "Users fetched.", data: users });
    } catch (error) {
        next(error);
    }
};

exports.getAdminReports = async (req, res, next) => {
    try {
        const reports = await getAdminReports();
        res.json({ success: true, message: "Reports fetched.", data: reports });
    } catch (error) {
        next(error);
    }
};
