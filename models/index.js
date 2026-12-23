const sequelize = require("../config/database");
const User = require("./User");
const Category = require("./Category");
const Product = require("./Product");
const Cart = require("./Cart");
const CartItem = require("./CartItem");
const Order = require("./Order");
const OrderItem = require("./OrderItem");
const StockMovement = require("./StockMovement");
const Invoice = require("./Invoice");
const ActivityLog = require("./ActivityLog");

// User <-> Order
User.hasMany(Order, { foreignKey: "buyerId", as: "orders" });
Order.belongsTo(User, { foreignKey: "buyerId", as: "buyer" });

// Category <-> Product
Category.hasMany(Product, { foreignKey: "categoryId", as: "products" });
Product.belongsTo(Category, { foreignKey: "categoryId", as: "category" });

// User <-> Cart
User.hasOne(Cart, { foreignKey: "buyerId", as: "cart" });
Cart.belongsTo(User, { foreignKey: "buyerId", as: "buyer" });

// Cart <-> CartItem
Cart.hasMany(CartItem, { foreignKey: "cartId", as: "items" });
CartItem.belongsTo(Cart, { foreignKey: "cartId", as: "cart" });

// Product <-> CartItem
Product.hasMany(CartItem, { foreignKey: "productId", as: "cartItems" });
CartItem.belongsTo(Product, { foreignKey: "productId", as: "product" });

// Order <-> OrderItem
Order.hasMany(OrderItem, { foreignKey: "orderId", as: "items" });
OrderItem.belongsTo(Order, { foreignKey: "orderId", as: "order" });

// Product <-> OrderItem
Product.hasMany(OrderItem, { foreignKey: "productId", as: "orderItems" });
OrderItem.belongsTo(Product, { foreignKey: "productId", as: "product" });

// Product & User <-> StockMovement
Product.hasMany(StockMovement, { foreignKey: "productId", as: "stockMovements" });
StockMovement.belongsTo(Product, { foreignKey: "productId", as: "product" });
User.hasMany(StockMovement, { foreignKey: "userId", as: "stockMovements" });
StockMovement.belongsTo(User, { foreignKey: "userId", as: "performedBy" });

// Order & User <-> Invoice
Order.hasOne(Invoice, { foreignKey: "orderId", as: "invoice" });
Invoice.belongsTo(Order, { foreignKey: "orderId", as: "order" });
User.hasMany(Invoice, { foreignKey: "buyerId", as: "invoices" });
Invoice.belongsTo(User, { foreignKey: "buyerId", as: "buyer" });

// User <-> ActivityLog
User.hasMany(ActivityLog, { foreignKey: "userId", as: "activityLogs" });
ActivityLog.belongsTo(User, { foreignKey: "userId", as: "user" });

module.exports = {
    sequelize,
    User,
    Category,
    Product,
    Cart,
    CartItem,
    Order,
    OrderItem,
    StockMovement,
    Invoice,
    ActivityLog
};
