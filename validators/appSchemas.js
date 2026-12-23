const Joi = require("joi");

const categorySchema = Joi.object({
    name: Joi.string().trim().min(2).max(100).required(),
    description: Joi.string().trim().max(1000).allow("", null),
    isActive: Joi.boolean().optional()
});

const productSchema = Joi.object({
    name: Joi.string().trim().min(2).max(150).required(),
    SKU: Joi.string().trim().min(2).max(60).required(),
    description: Joi.string().trim().max(2000).allow("", null),
    price: Joi.number().positive().precision(2).required(),
    stock: Joi.number().integer().min(0).required(),
    lowStockThreshold: Joi.number().integer().min(0).default(10),
    categoryId: Joi.number().integer().positive().required(),
    isActive: Joi.boolean().optional()
});

const productUpdateSchema = Joi.object({
    name: Joi.string().trim().min(2).max(150).required(),
    SKU: Joi.string().trim().min(2).max(60).required(),
    description: Joi.string().trim().max(2000).allow("", null),
    price: Joi.number().positive().precision(2).required(),
    lowStockThreshold: Joi.number().integer().min(0).default(10),
    categoryId: Joi.number().integer().positive().required(),
    isActive: Joi.boolean().optional()
});

const stockAdjustSchema = Joi.object({
    movementType: Joi.string().valid("stock_in", "stock_out", "adjustment").required(),
    quantity: Joi.number().integer().min(1).required(),
    reason: Joi.string().trim().min(2).max(255).required()
});

const cartAddSchema = Joi.object({
    productId: Joi.number().integer().positive().required(),
    quantity: Joi.number().integer().min(1).default(1)
});

const cartUpdateSchema = Joi.object({
    quantity: Joi.number().integer().min(1).required()
});

const checkoutSchema = Joi.object({
    shippingAddress: Joi.string().trim().min(5).max(500).required(),
    notes: Joi.string().trim().max(1000).allow("", null)
});

const orderStatusSchema = Joi.object({
    status: Joi.string().valid("Placed", "Confirmed", "Processing", "Shipped", "Delivered", "Cancelled").required()
});

const userUpdateSchema = Joi.object({
    name: Joi.string().trim().min(2).max(100).required(),
    role: Joi.string().valid("admin", "buyer", "manager").required(),
    phone: Joi.string().trim().max(30).allow("", null),
    companyName: Joi.string().trim().max(150).allow("", null),
    address: Joi.string().trim().max(500).allow("", null),
    isActive: Joi.boolean().optional()
});

const buyerProfileSchema = Joi.object({
    name: Joi.string().trim().min(2).max(100).required(),
    phone: Joi.string().trim().max(30).allow("", null),
    companyName: Joi.string().trim().max(150).allow("", null),
    address: Joi.string().trim().max(500).allow("", null)
});

module.exports = {
    categorySchema,
    productSchema,
    productUpdateSchema,
    stockAdjustSchema,
    cartAddSchema,
    cartUpdateSchema,
    checkoutSchema,
    orderStatusSchema,
    userUpdateSchema,
    buyerProfileSchema
};
