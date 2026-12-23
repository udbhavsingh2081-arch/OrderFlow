const User = require("../models/User");

/**
 * Ensures the request has an authenticated, active user session.
 * Attaches a safe user object (without password) to req.user.
 */
async function isLoggedIn(req, res, next) {
    try {
        if (!req.session || !req.session.user) {
            if (req.originalUrl.startsWith("/api")) {
                return res.status(401).json({
                    success: false,
                    message: "Authentication required. Please log in."
                });
            }
            req.flash("error", "Please log in to continue.");
            return res.redirect("/login");
        }

        const user = await User.findByPk(req.session.user.id, {
            attributes: ["id", "name", "email", "role", "phone", "companyName", "address", "isActive"]
        });

        if (!user || !user.isActive) {
            req.session.destroy(() => {});
            if (req.originalUrl.startsWith("/api")) {
                return res.status(401).json({
                    success: false,
                    message: "Account is inactive or no longer exists."
                });
            }
            req.flash("error", "Your account is inactive. Please contact an administrator.");
            return res.redirect("/login");
        }

        req.user = user;
        res.locals.currentUser = user;
        next();
    } catch (error) {
        next(error);
    }
}

module.exports = isLoggedIn;
