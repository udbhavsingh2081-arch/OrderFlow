const {
    sequelize,
    Cart,
    CartItem,
    Product,
    Order,
    OrderItem,
    Invoice,
    User
} = require("../models");
const { adjustStock } = require("./inventoryService");
const { logActivity } = require("./activityLogService");

const VALID_TRANSITIONS = {
    Placed: ["Confirmed", "Cancelled"],
    Confirmed: ["Processing", "Cancelled"],
    Processing: ["Shipped", "Cancelled"],
    Shipped: ["Delivered"],
    Delivered: [],
    Cancelled: []
};

function generateNumber(prefix) {
    const now = new Date();
    const datePart = now.toISOString().slice(0, 10).replace(/-/g, "");
    const randomPart = Math.floor(1000 + Math.random() * 9000);
    return `${prefix}-${datePart}-${randomPart}`;
}

/**
 * Places an order from the buyer's cart inside a single ACID transaction.
 * Locks product rows, verifies active status & stock, snapshots prices,
 * deducts stock, creates invoice, logs activity, and clears cart.
 */
async function placeOrderFromCart({ buyerId, shippingAddress, notes = "", ipAddress = null }) {
    return sequelize.transaction(async (t) => {
        const cart = await Cart.findOne({
            where: { buyerId },
            include: [{ model: CartItem, as: "items" }],
            transaction: t,
            lock: t.LOCK.UPDATE
        });

        if (!cart || !cart.items || cart.items.length === 0) {
            const err = new Error("Your cart is empty.");
            err.statusCode = 400;
            throw err;
        }

        let subtotal = 0;
        const preparedItems = [];

        for (const item of cart.items) {
            const product = await Product.findByPk(item.productId, {
                transaction: t,
                lock: t.LOCK.UPDATE
            });

            if (!product || !product.isActive) {
                const err = new Error("One or more products in your cart are no longer available.");
                err.statusCode = 400;
                throw err;
            }

            if (item.quantity <= 0) {
                const err = new Error(`Invalid quantity for ${product.name}.`);
                err.statusCode = 400;
                throw err;
            }

            if (product.stock < item.quantity) {
                const err = new Error(`Insufficient stock for ${product.name}. Available: ${product.stock}`);
                err.statusCode = 400;
                throw err;
            }

            const unitPrice = Number(product.price);
            const lineTotal = Number((unitPrice * item.quantity).toFixed(2));
            subtotal = Number((subtotal + lineTotal).toFixed(2));

            preparedItems.push({
                product,
                quantity: item.quantity,
                unitPrice,
                lineTotal
            });
        }

        const order = await Order.create(
            {
                orderNumber: generateNumber("ORD"),
                buyerId,
                status: "Placed",
                subtotal,
                totalAmount: subtotal,
                shippingAddress,
                notes: notes || null
            },
            { transaction: t }
        );

        for (const entry of preparedItems) {
            await OrderItem.create(
                {
                    orderId: order.id,
                    productId: entry.product.id,
                    productName: entry.product.name,
                    SKU: entry.product.SKU,
                    unitPrice: entry.unitPrice,
                    quantity: entry.quantity,
                    lineTotal: entry.lineTotal
                },
                { transaction: t }
            );

            await adjustStock({
                productId: entry.product.id,
                userId: buyerId,
                movementType: "order_reserved",
                quantityDelta: -entry.quantity,
                reason: `Order ${order.orderNumber} placed`,
                referenceType: "Order",
                referenceId: order.id,
                ipAddress,
                transaction: t
            });
        }

        await Invoice.create(
            {
                invoiceNumber: generateNumber("INV"),
                orderId: order.id,
                buyerId,
                subtotal,
                totalAmount: subtotal,
                invoiceDate: new Date()
            },
            { transaction: t }
        );

        await CartItem.destroy({
            where: { cartId: cart.id },
            transaction: t
        });

        await logActivity({
            userId: buyerId,
            action: "ORDER_PLACED",
            entityType: "Order",
            entityId: order.id,
            description: `Order ${order.orderNumber} placed for $${subtotal.toFixed(2)}.`,
            ipAddress,
            transaction: t
        });

        return order;
    });
}

/**
 * Updates order status while enforcing valid state transitions.
 */
async function updateOrderStatus({ orderId, newStatus, userId, ipAddress = null }) {
    return sequelize.transaction(async (t) => {
        const order = await Order.findByPk(orderId, {
            include: [{ model: OrderItem, as: "items" }],
            transaction: t,
            lock: t.LOCK.UPDATE
        });

        if (!order) {
            const err = new Error("Order not found.");
            err.statusCode = 404;
            throw err;
        }

        const allowedNext = VALID_TRANSITIONS[order.status] || [];
        if (!allowedNext.includes(newStatus)) {
            const err = new Error(`Cannot change order status from ${order.status} to ${newStatus}.`);
            err.statusCode = 400;
            throw err;
        }

        if (newStatus === "Cancelled") {
            return cancelOrderInternal({ order, userId, ipAddress, transaction: t });
        }

        const previousStatus = order.status;
        await order.update({ status: newStatus }, { transaction: t });

        await logActivity({
            userId,
            action: `ORDER_${newStatus.toUpperCase()}`,
            entityType: "Order",
            entityId: order.id,
            description: `Order ${order.orderNumber} status updated: ${previousStatus} -> ${newStatus}.`,
            ipAddress,
            transaction: t
        });

        return order;
    });
}

async function cancelOrderInternal({ order, userId, ipAddress, transaction: t }) {
    if (order.status === "Cancelled") {
        const err = new Error("Order is already cancelled.");
        err.statusCode = 400;
        throw err;
    }

    if (!["Placed", "Confirmed", "Processing"].includes(order.status)) {
        const err = new Error(`Order cannot be cancelled once it is ${order.status}.`);
        err.statusCode = 400;
        throw err;
    }

    for (const item of order.items) {
        await adjustStock({
            productId: item.productId,
            userId,
            movementType: "order_cancelled",
            quantityDelta: item.quantity,
            reason: `Order ${order.orderNumber} cancelled`,
            referenceType: "Order",
            referenceId: order.id,
            ipAddress,
            transaction: t
        });
    }

    await order.update({ status: "Cancelled" }, { transaction: t });

    await logActivity({
        userId,
        action: "ORDER_CANCELLED",
        entityType: "Order",
        entityId: order.id,
        description: `Order ${order.orderNumber} cancelled and stock restored.`,
        ipAddress,
        transaction: t
    });

    return order;
}

/**
 * Cancels an eligible order and restores inventory exactly once.
 */
async function cancelOrder({ orderId, userId, userRole, ipAddress = null }) {
    return sequelize.transaction(async (t) => {
        const order = await Order.findByPk(orderId, {
            include: [{ model: OrderItem, as: "items" }],
            transaction: t,
            lock: t.LOCK.UPDATE
        });

        if (!order) {
            const err = new Error("Order not found.");
            err.statusCode = 404;
            throw err;
        }

        if (userRole === "buyer" && order.buyerId !== userId) {
            const err = new Error("You are not authorized to cancel this order.");
            err.statusCode = 403;
            throw err;
        }

        return cancelOrderInternal({ order, userId, ipAddress, transaction: t });
    });
}

module.exports = {
    VALID_TRANSITIONS,
    placeOrderFromCart,
    updateOrderStatus,
    cancelOrder
};
