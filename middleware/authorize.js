/**
 * Factory middleware that checks whether the logged-in user has one of the allowed roles.
 */
function authorize(...allowedRoles) {
    return (req, res, next) => {
        if (!req.user) {
            if (req.originalUrl.startsWith("/api")) {
                return res.status(401).json({
                    success: false,
                    message: "Authentication required."
                });
            }
            req.flash("error", "Please log in to continue.");
            return res.redirect("/login");
        }

        if (!allowedRoles.includes(req.user.role)) {
            if (req.originalUrl.startsWith("/api")) {
                return res.status(403).json({
                    success: false,
                    message: "Forbidden: You do not have permission to perform this action."
                });
            }
            return res.status(403).render("errors/403", {
                title: "Access Denied"
            });
        }

        next();
    };
}

module.exports = authorize;
