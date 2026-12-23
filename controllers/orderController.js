const { Cart, CartItem, Product, Order, OrderItem, Invoice, User } = require("../models");
const { placeOrderFromCart, cancelOrder } = require("../services/orderService");
const { streamInvoicePdf } = require("../services/invoiceService");

exports.showCheckout = async (req, res, next) => {
    try {
        const cart = await Cart.findOne({
            where: { buyerId: req.user.id },
            include: [{
                model: CartItem,
                as: "items",
                include: [{ model: Product, as: "product" }]
            }]
        });

        if (!cart || !cart.items || cart.items.length === 0) {
            req.flash("error", "Your cart is empty.");
            return res.redirect("/cart");
        }

        let subtotal = 0;
        cart.items.forEach((item) => {
            if (item.product) {
                subtotal += Number(item.product.price) * item.quantity;
            }
        });

        res.render("orders/checkout", {
            title: "Checkout",
            items: cart.items,
            subtotal: Number(subtotal.toFixed(2)),
            defaultAddress: req.user.address || ""
        });
    } catch (error) {
        next(error);
    }
};

exports.placeOrder = async (req, res, next) => {
    try {
        const { shippingAddress, notes } = req.body;
        const order = await placeOrderFromCart({
            buyerId: req.user.id,
            shippingAddress,
            notes,
            ipAddress: req.ip
        });
        req.flash("success", `Order ${order.orderNumber} placed successfully!`);
        res.redirect(`/orders/${order.id}`);
    } catch (error) {
        req.flash("error", error.message);
        res.redirect("/cart");
    }
};

exports.listMyOrders = async (req, res, next) => {
    try {
        const orders = await Order.findAll({
            where: { buyerId: req.user.id },
            order: [["createdAt", "DESC"]]
        });
        res.render("orders/index", { title: "My Orders", orders });
    } catch (error) {
        next(error);
    }
};

exports.showOrder = async (req, res, next) => {
    try {
        const order = await Order.findByPk(req.params.id, {
            include: [
                { model: OrderItem, as: "items" },
                { model: Invoice, as: "invoice" },
                { model: User, as: "buyer", attributes: ["id", "name", "email", "companyName"] }
            ]
        });

        if (!order) {
            return res.status(404).render("errors/404", { title: "Order Not Found" });
        }

        if (req.user.role === "buyer" && order.buyerId !== req.user.id) {
            return res.status(403).render("errors/403", {
                title: "Access Denied",
                message: "You can only view your own orders."
            });
        }

        res.render("orders/show", { title: `Order ${order.orderNumber}`, order });
    } catch (error) {
        next(error);
    }
};

exports.cancelMyOrder = async (req, res, next) => {
    try {
        await cancelOrder({
            orderId: req.params.id,
            userId: req.user.id,
            userRole: req.user.role,
            ipAddress: req.ip
        });
        req.flash("success", "Order cancelled and inventory restored.");
        res.redirect(`/orders/${req.params.id}`);
    } catch (error) {
        req.flash("error", error.message);
        res.redirect(`/orders/${req.params.id}`);
    }
};

exports.downloadInvoice = async (req, res, next) => {
    try {
        const order = await Order.findByPk(req.params.id, {
            include: [
                { model: OrderItem, as: "items" },
                { model: Invoice, as: "invoice" },
                { model: User, as: "buyer", attributes: ["id", "name", "email", "companyName"] }
            ]
        });

        if (!order || !order.invoice) {
            return res.status(404).render("errors/404", { title: "Invoice Not Found" });
        }

        if (req.user.role === "buyer" && order.buyerId !== req.user.id) {
            return res.status(403).render("errors/403", {
                title: "Access Denied",
                message: "You can only download invoices for your own orders."
            });
        }

        return await streamInvoicePdf({
            invoice: order.invoice,
            order,
            buyer: order.buyer,
            items: order.items,
            res
        });
    } catch (error) {
        next(error);
    }
};
