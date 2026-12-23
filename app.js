const express = require("express");
const path = require("path");
const ejsMate = require("ejs-mate");
const session = require("express-session");
const flash = require("connect-flash");
const methodOverride = require("method-override");
const helmet = require("helmet");
require("dotenv").config();

const sequelize = require("./config/database");
const authRoutes = require("./routes/authRoutes");
const productRoutes = require("./routes/productRoutes");
const buyerRoutes = require("./routes/buyerRoutes");
const cartRoutes = require("./routes/cartRoutes");
const orderRoutes = require("./routes/orderRoutes");
const managerRoutes = require("./routes/managerRoutes");
const adminRoutes = require("./routes/adminRoutes");
const apiRoutes = require("./routes/api");
const errorHandler = require("./middleware/errorHandler");

const app = express();

app.set("trust proxy", 1);
app.engine("ejs", ejsMate);
app.set("view engine", "ejs");
app.set("views", path.join(__dirname, "views"));

app.use(express.urlencoded({ extended: true }));
app.use(express.json());
app.use(methodOverride("_method"));
app.use(express.static(path.join(__dirname, "public")));
app.use(
    helmet({
        contentSecurityPolicy: {
            directives: {
                defaultSrc: ["'self'"],
                styleSrc: ["'self'", "https://cdn.jsdelivr.net", "'unsafe-inline'"],
                scriptSrc: ["'self'", "https://cdn.jsdelivr.net"],
                fontSrc: ["'self'", "https://cdn.jsdelivr.net", "data:"],
                imgSrc: ["'self'", "data:"]
            }
        }
    })
);

app.use(
    session({
        secret: process.env.SESSION_SECRET || "orderflow-dev-fallback-secret",
        resave: false,
        saveUninitialized: false,
        cookie: {
            httpOnly: true,
            sameSite: "lax",
            secure: process.env.NODE_ENV === "production",
            maxAge: 1000 * 60 * 60 * 24 // 24 hours
        }
    })
);

app.use(flash());

// Expose currentUser and flash messages to all EJS templates
app.use((req, res, next) => {
    res.locals.currentUser = req.session.user || null;
    res.locals.messages = {
        success: req.flash("success"),
        error: req.flash("error")
    };
    next();
});

// Health check endpoint
app.get("/health", async (req, res) => {
    try {
        await sequelize.authenticate();
        res.json({ status: "ok", database: "connected" });
    } catch (error) {
        res.status(503).json({ status: "error", database: "disconnected" });
    }
});

// Routes
app.get("/", (req, res) => {
    res.render("home", { title: "Home" });
});

app.use("/", authRoutes);
app.use("/products", productRoutes);
app.use("/buyer", buyerRoutes);
app.use("/cart", cartRoutes);
app.use("/orders", orderRoutes);
app.use("/manager", managerRoutes);
app.use("/admin", adminRoutes);
app.use("/api", apiRoutes);

// 404 handler
app.use((req, res) => {
    if (req.originalUrl.startsWith("/api")) {
        return res.status(404).json({
            success: false,
            message: "API endpoint not found."
        });
    }
    return res.status(404).render("errors/404", { title: "Page Not Found" });
});

// Centralized error handler
app.use(errorHandler);

const PORT = process.env.PORT || 5000;

async function startServer() {
    try {
        await sequelize.authenticate();
        console.log("MySQL Database Connected Successfully!");
        app.listen(PORT, () => {
            console.log(`OrderFlow running on port ${PORT}`);
        });
    } catch (error) {
        console.error("Database Connection Failed:", error.message);
    }
}

if (require.main === module) {
    startServer();
}

module.exports = app;
