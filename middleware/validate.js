/**
 * Reusable Joi validation middleware for both browser forms and REST APIs.
 */
function validate(schema, redirectPath = null) {
    return (req, res, next) => {
        const { error, value } = schema.validate(req.body, {
            abortEarly: false,
            stripUnknown: true
        });

        if (error) {
            const message = error.details.map((d) => d.message).join(" ");
            if (req.originalUrl.startsWith("/api")) {
                return res.status(400).json({
                    success: false,
                    message
                });
            }
            req.flash("error", message);
            return res.redirect(redirectPath || req.get("Referrer") || "/");
        }

        req.body = value;
        next();
    };
}

module.exports = validate;
