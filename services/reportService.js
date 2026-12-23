const { Op } = require("sequelize");
const { sequelize, User, Product, Order, OrderItem, ActivityLog } = require("../models");

async function getAdminDashboardStats() {
    const [
        totalUsers,
        totalBuyers,
        totalManagers,
        totalProducts,
        totalOrders,
        pendingOrders,
        completedOrders,
        revenueRow,
        lowStockProducts,
        recentOrders,
        recentActivity
    ] = await Promise.all([
        User.count(),
        User.count({ where: { role: "buyer" } }),
        User.count({ where: { role: "manager" } }),
        Product.count({ where: { isActive: true } }),
        Order.count(),
        Order.count({ where: { status: { [Op.in]: ["Placed", "Confirmed", "Processing"] } } }),
        Order.count({ where: { status: "Delivered" } }),
        Order.sum("totalAmount", { where: { status: { [Op.ne]: "Cancelled" } } }),
        Product.findAll({
            where: {
                isActive: true,
                stock: { [Op.lte]: sequelize.col("lowStockThreshold") }
            },
            order: [["stock", "ASC"]],
            limit: 8
        }),
        Order.findAll({
            include: [{ model: User, as: "buyer", attributes: ["id", "name", "email", "companyName"] }],
            order: [["createdAt", "DESC"]],
            limit: 6
        }),
        ActivityLog.findAll({
            include: [{ model: User, as: "user", attributes: ["id", "name", "role"] }],
            order: [["createdAt", "DESC"]],
            limit: 8
        })
    ]);

    return {
        totalUsers,
        totalBuyers,
        totalManagers,
        totalProducts,
        totalOrders,
        pendingOrders,
        completedOrders,
        totalRevenue: Number(revenueRow || 0),
        lowStockProducts,
        recentOrders,
        recentActivity
    };
}

async function getAdminReports() {
    const [
        totalOrders,
        totalRevenue,
        statusDistribution,
        topProducts,
        monthlyRevenue,
        lowStockProducts
    ] = await Promise.all([
        Order.count({ where: { status: { [Op.ne]: "Cancelled" } } }),
        Order.sum("totalAmount", { where: { status: { [Op.ne]: "Cancelled" } } }),
        Order.findAll({
            attributes: ["status", [sequelize.fn("COUNT", sequelize.col("id")), "count"]],
            group: ["status"],
            raw: true
        }),
        OrderItem.findAll({
            attributes: [
                "productId",
                "productName",
                "SKU",
                [sequelize.fn("SUM", sequelize.col("quantity")), "totalQty"],
                [sequelize.fn("SUM", sequelize.col("lineTotal")), "totalSales"]
            ],
            include: [{
                model: Order,
                as: "order",
                attributes: [],
                where: { status: { [Op.ne]: "Cancelled" } }
            }],
            group: ["productId", "productName", "SKU"],
            order: [[sequelize.literal("totalQty"), "DESC"]],
            limit: 10,
            raw: true
        }),
        Order.findAll({
            attributes: [
                [sequelize.fn("DATE_FORMAT", sequelize.col("createdAt"), "%Y-%m"), "month"],
                [sequelize.fn("COUNT", sequelize.col("id")), "orderCount"],
                [sequelize.fn("SUM", sequelize.col("totalAmount")), "revenue"]
            ],
            where: { status: { [Op.ne]: "Cancelled" } },
            group: [sequelize.fn("DATE_FORMAT", sequelize.col("createdAt"), "%Y-%m")],
            order: [[sequelize.literal("month"), "DESC"]],
            limit: 12,
            raw: true
        }),
        Product.findAll({
            where: {
                isActive: true,
                stock: { [Op.lte]: sequelize.col("lowStockThreshold") }
            },
            order: [["stock", "ASC"]]
        })
    ]);

    return {
        totalOrders,
        totalRevenue: Number(totalRevenue || 0),
        statusDistribution,
        topProducts,
        monthlyRevenue,
        lowStockProducts
    };
}

module.exports = {
    getAdminDashboardStats,
    getAdminReports
};
