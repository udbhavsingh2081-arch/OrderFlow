/**
 * Centralized error handler for both API JSON responses and EJS error pages.
 */
function errorHandler(err, req, res, next) {
    console.error("Unhandled error:", err);

    const statusCode = err.statusCode || 500;
    const isProduction = process.env.NODE_ENV === "production";
    const message = isProduction && statusCode === 500
        ? "An unexpected error occurred. Please try again later."
        : (err.message || "Internal Server Error");

    if (req.originalUrl.startsWith("/api")) {
        return res.status(statusCode).json({
            success: false,
            message
        });
    }

    if (statusCode === 403) {
        return res.status(403).render("errors/403", { title: "Access Denied", message });
    }

    if (statusCode === 404) {
        return res.status(404).render("errors/404", { title: "Page Not Found", message });
    }

    return res.status(statusCode).render("errors/500", {
        title: "Server Error",
        message
    });
}

module.exports = errorHandler;
