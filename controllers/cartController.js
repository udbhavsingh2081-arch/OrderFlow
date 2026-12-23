const { Cart, CartItem, Product } = require("../models");

async function getOrCreateCart(buyerId) {
    const [cart] = await Cart.findOrCreate({
        where: { buyerId },
        defaults: { buyerId }
    });
    return cart;
}

exports.viewCart = async (req, res, next) => {
    try {
        const cart = await getOrCreateCart(req.user.id);
        const items = await CartItem.findAll({
            where: { cartId: cart.id },
            include: [{ model: Product, as: "product" }],
            order: [["createdAt", "ASC"]]
        });

        let subtotal = 0;
        items.forEach((item) => {
            if (item.product) {
                subtotal += Number(item.product.price) * item.quantity;
            }
        });

        res.render("cart/index", {
            title: "Shopping Cart",
            items,
            subtotal: Number(subtotal.toFixed(2))
        });
    } catch (error) {
        next(error);
    }
};

exports.addItem = async (req, res, next) => {
    try {
        const { productId, quantity } = req.body;
        const qty = Number(quantity);

        const product = await Product.findOne({
            where: { id: productId, isActive: true }
        });

        if (!product) {
            req.flash("error", "Product is unavailable.");
            return res.redirect("/products");
        }

        if (product.stock < qty) {
            req.flash("error", `Only ${product.stock} unit(s) available in stock.`);
            return res.redirect(`/products/${product.id}`);
        }

        const cart = await getOrCreateCart(req.user.id);
        const existingItem = await CartItem.findOne({
            where: { cartId: cart.id, productId: product.id }
        });

        if (existingItem) {
            const newQty = existingItem.quantity + qty;
            if (product.stock < newQty) {
                req.flash("error", `Cannot exceed available stock (${product.stock}).`);
                return res.redirect("/cart");
            }
            await existingItem.update({ quantity: newQty });
        } else {
            await CartItem.create({
                cartId: cart.id,
                productId: product.id,
                quantity: qty
            });
        }

        req.flash("success", `${product.name} added to cart.`);
        res.redirect("/cart");
    } catch (error) {
        next(error);
    }
};

exports.updateItem = async (req, res, next) => {
    try {
        const cart = await getOrCreateCart(req.user.id);
        const item = await CartItem.findOne({
            where: { id: req.params.id, cartId: cart.id },
            include: [{ model: Product, as: "product" }]
        });

        if (!item) {
            req.flash("error", "Cart item not found.");
            return res.redirect("/cart");
        }

        const qty = Number(req.body.quantity);
        if (!item.product || !item.product.isActive) {
            await item.destroy();
            req.flash("error", "Product is no longer active and was removed.");
            return res.redirect("/cart");
        }

        if (qty > item.product.stock) {
            req.flash("error", `Only ${item.product.stock} unit(s) available.`);
            return res.redirect("/cart");
        }

        await item.update({ quantity: qty });
        req.flash("success", "Cart quantity updated.");
        res.redirect("/cart");
    } catch (error) {
        next(error);
    }
};

exports.removeItem = async (req, res, next) => {
    try {
        const cart = await getOrCreateCart(req.user.id);
        const deleted = await CartItem.destroy({
            where: { id: req.params.id, cartId: cart.id }
        });

        if (!deleted) {
            req.flash("error", "Cart item not found.");
        } else {
            req.flash("success", "Item removed from cart.");
        }
        res.redirect("/cart");
    } catch (error) {
        next(error);
    }
};
