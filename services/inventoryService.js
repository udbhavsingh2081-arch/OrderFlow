const { sequelize, Product, StockMovement } = require("../models");
const { logActivity } = require("./activityLogService");

/**
 * Adjusts product stock atomically inside a MySQL transaction.
 * Supports positive (add) or negative (deduct) quantityDelta.
 */
async function adjustStock({
    productId,
    userId = null,
    movementType,
    quantityDelta,
    reason = "",
    referenceType = null,
    referenceId = null,
    ipAddress = null,
    transaction: externalTx = null
}) {
    const run = async (t) => {
        const product = await Product.findByPk(productId, {
            transaction: t,
            lock: t.LOCK.UPDATE
        });

        if (!product) {
            const err = new Error("Product not found.");
            err.statusCode = 404;
            throw err;
        }

        const previousStock = product.stock;
        const newStock = previousStock + quantityDelta;

        if (newStock < 0) {
            const err = new Error(`Insufficient stock for ${product.name}. Available: ${previousStock}`);
            err.statusCode = 400;
            throw err;
        }

        await product.update({ stock: newStock }, { transaction: t });

        const movement = await StockMovement.create(
            {
                productId: product.id,
                userId,
                movementType,
                quantity: Math.abs(quantityDelta),
                previousStock,
                newStock,
                referenceType,
                referenceId,
                reason
            },
            { transaction: t }
        );

        await logActivity({
            userId,
            action: "STOCK_ADJUSTED",
            entityType: "Product",
            entityId: product.id,
            description: `Stock ${movementType} for ${product.name} (${product.SKU}): ${previousStock} -> ${newStock}. ${reason}`,
            ipAddress,
            transaction: t
        });

        return { product, movement };
    };

    if (externalTx) {
        return run(externalTx);
    }
    return sequelize.transaction(run);
}

module.exports = {
    adjustStock
};
