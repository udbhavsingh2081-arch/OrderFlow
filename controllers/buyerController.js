const { Order, User } = require("../models");
const { logActivity } = require("../services/activityLogService");

exports.dashboard = async (req, res, next) => {
    try {
        const recentOrders = await Order.findAll({
            where: { buyerId: req.user.id },
            order: [["createdAt", "DESC"]],
            limit: 5
        });
        const totalOrders = await Order.count({ where: { buyerId: req.user.id } });
        res.render("buyer/dashboard", {
            title: "Buyer Dashboard",
            recentOrders,
            totalOrders
        });
    } catch (error) {
        next(error);
    }
};

exports.showProfile = async (req, res, next) => {
    try {
        res.render("buyer/profile", { title: "My Profile", buyer: req.user });
    } catch (error) {
        next(error);
    }
};

exports.updateProfile = async (req, res, next) => {
    try {
        const { name, phone, companyName, address } = req.body;
        await User.update(
            {
                name,
                phone: phone || null,
                companyName: companyName || null,
                address: address || null
            },
            { where: { id: req.user.id } }
        );
        req.session.user.name = name;
        req.session.user.companyName = companyName || null;

        await logActivity({
            userId: req.user.id,
            action: "PROFILE_UPDATED",
            entityType: "User",
            entityId: req.user.id,
            description: `Buyer ${req.user.email} updated profile.`,
            ipAddress: req.ip
        });

        req.flash("success", "Profile updated successfully.");
        res.redirect("/buyer/profile");
    } catch (error) {
        next(error);
    }
};
