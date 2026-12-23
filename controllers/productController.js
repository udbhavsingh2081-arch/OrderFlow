const { Op } = require("sequelize");
const { Product, Category } = require("../models");

// Public / Buyer product catalog
exports.listCatalog = async (req, res, next) => {
    try {
        const { search = "", category = "" } = req.query;
        const where = { isActive: true };

        if (category) {
            where.categoryId = category;
        }

        if (search.trim()) {
            where[Op.or] = [
                { name: { [Op.like]: `%${search.trim()}%` } },
                { SKU: { [Op.like]: `%${search.trim()}%` } },
                { description: { [Op.like]: `%${search.trim()}%` } }
            ];
        }

        const [products, categories] = await Promise.all([
            Product.findAll({
                where,
                include: [{ model: Category, as: "category", where: { isActive: true } }],
                order: [["createdAt", "DESC"]]
            }),
            Category.findAll({ where: { isActive: true }, order: [["name", "ASC"]] })
        ]);

        res.render("products/index", {
            title: "Product Catalog",
            products,
            categories,
            search,
            selectedCategory: category
        });
    } catch (error) {
        next(error);
    }
};

// Product detail page
exports.showProduct = async (req, res, next) => {
    try {
        const product = await Product.findOne({
            where: { id: req.params.id, isActive: true },
            include: [{ model: Category, as: "category" }]
        });

        if (!product) {
            return res.status(404).render("errors/404", {
                title: "Product Not Found",
                message: "This product is unavailable or does not exist."
            });
        }

        res.render("products/show", { title: product.name, product });
    } catch (error) {
        next(error);
    }
};
