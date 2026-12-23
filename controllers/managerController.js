const { Op } = require("sequelize");
const { Order, OrderItem, User, Invoice, ActivityLog } = require("../models");
const { updateOrderStatus, VALID_TRANSITIONS } = require("../services/orderService");

exports.dashboard = async (req, res, next) => {
    try {
        const [placedCount, confirmedCount, processingCount, shippedCount, deliveredCount, recentOrders, recentActivity] =
            await Promise.all([
                Order.count({ where: { status: "Placed" } }),
                Order.count({ where: { status: "Confirmed" } }),
                Order.count({ where: { status: "Processing" } }),
                Order.count({ where: { status: "Shipped" } }),
                Order.count({ where: { status: "Delivered" } }),
                Order.findAll({
                    include: [{ model: User, as: "buyer", attributes: ["id", "name", "companyName"] }],
                    order: [["createdAt", "DESC"]],
                    limit: 10
                }),
                ActivityLog.findAll({
                    where: { entityType: "Order" },
                    include: [{ model: User, as: "user", attributes: ["id", "name", "role"] }],
                    order: [["createdAt", "DESC"]],
                    limit: 8
                })
            ]);

        res.render("manager/dashboard", {
            title: "Manager Dashboard",
            counts: { placedCount, confirmedCount, processingCount, shippedCount, deliveredCount },
            recentOrders,
            recentActivity
        });
    } catch (error) {
        next(error);
    }
};

exports.listOrders = async (req, res, next) => {
    try {
        const { status = "", search = "", date = "" } = req.query;
        const where = {};
        if (status) where.status = status;
        if (search.trim()) where.orderNumber = { [Op.like]: `%${search.trim()}%` };
        if (date) {
            const start = new Date(date);
            const end = new Date(date);
            end.setDate(end.getDate() + 1);
            where.createdAt = { [Op.gte]: start, [Op.lt]: end };
        }

        const orders = await Order.findAll({
            where,
            include: [{ model: User, as: "buyer", attributes: ["id", "name", "email", "companyName"] }],
            order: [["createdAt", "DESC"]]
        });

        res.render("manager/orders", {
            title: "Order Fulfillment",
            orders,
            status,
            search,
            date
        });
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
            return res.redirect("/manager/orders");
        }

        const nextStatuses = VALID_TRANSITIONS[order.status] || [];
        res.render("manager/order-detail", {
            title: `Fulfill ${order.orderNumber}`,
            order,
            nextStatuses
        });
    } catch (error) {
        next(error);
    }
};

exports.updateStatus = async (req, res, next) => {
    try {
        await updateOrderStatus({
            orderId: req.params.id,
            newStatus: req.body.status,
            userId: req.user.id,
            ipAddress: req.ip
        });
        req.flash("success", `Order status updated to ${req.body.status}.`);
        res.redirect(`/manager/orders/${req.params.id}`);
    } catch (error) {
        req.flash("error", error.message);
        res.redirect(`/manager/orders/${req.params.id}`);
    }
};
