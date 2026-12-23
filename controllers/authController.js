const bcrypt = require("bcryptjs");
const User = require("../models/User");
const { logActivity } = require("../services/activityLogService");

function getDashboardPath(role) {
    if (role === "admin") return "/admin/dashboard";
    if (role === "manager") return "/manager/dashboard";
    return "/buyer/dashboard";
}

// Show registration page
exports.showRegister = (req, res) => {
    if (req.session.user) {
        return res.redirect(getDashboardPath(req.session.user.role));
    }
    res.render("auth/register", { title: "Register" });
};

// Register new buyer account (public registration always creates a buyer)
exports.register = async (req, res) => {
    try {
        const { name, email, password, companyName, phone } = req.body;
        const normalizedEmail = email.toLowerCase();

        const existingUser = await User.findOne({
            where: { email: normalizedEmail }
        });

        if (existingUser) {
            req.flash("error", "Email already registered.");
            return res.redirect("/register");
        }

        const hashedPassword = await bcrypt.hash(password, 12);

        const newUser = await User.create({
            name,
            email: normalizedEmail,
            password: hashedPassword,
            role: "buyer",
            companyName: companyName || null,
            phone: phone || null,
            isActive: true
        });

        await logActivity({
            userId: newUser.id,
            action: "USER_REGISTERED",
            entityType: "User",
            entityId: newUser.id,
            description: `New buyer registered: ${newUser.email}`,
            ipAddress: req.ip
        });

        req.flash("success", "Registration successful. Please log in.");
        return res.redirect("/login");
    } catch (error) {
        console.error("Registration error:", error);
        req.flash("error", "Something went wrong during registration.");
        return res.redirect("/register");
    }
};

// Show login page
exports.showLogin = (req, res) => {
    if (req.session.user) {
        return res.redirect(getDashboardPath(req.session.user.role));
    }
    res.render("auth/login", { title: "Login" });
};

// Authenticate user and create regenerated session
exports.login = async (req, res) => {
    try {
        const { email, password } = req.body;
        const normalizedEmail = email.toLowerCase();

        const user = await User.findOne({
            where: { email: normalizedEmail }
        });

        if (!user) {
            req.flash("error", "Invalid email or password.");
            return res.redirect("/login");
        }

        if (!user.isActive) {
            req.flash("error", "Your account is inactive. Please contact an administrator.");
            return res.redirect("/login");
        }

        const isMatch = await bcrypt.compare(password, user.password);
        if (!isMatch) {
            req.flash("error", "Invalid email or password.");
            return res.redirect("/login");
        }

        const safeUser = {
            id: user.id,
            name: user.name,
            email: user.email,
            role: user.role,
            companyName: user.companyName
        };

        // Regenerate session ID on login to prevent session fixation
        req.session.regenerate((err) => {
            if (err) {
                console.error("Session regeneration error:", err);
                req.flash("error", "Could not start session. Please try again.");
                return res.redirect("/login");
            }
            req.session.user = safeUser;
            req.flash("success", `Welcome back, ${user.name}!`);
            return res.redirect(getDashboardPath(user.role));
        });
    } catch (error) {
        console.error("Login error:", error);
        req.flash("error", "Something went wrong during login.");
        return res.redirect("/login");
    }
};

// Destroy session and log out
exports.logout = (req, res) => {
    req.session.destroy((err) => {
        if (err) {
            console.error("Logout error:", err);
            return res.redirect("/");
        }
        res.clearCookie("connect.sid");
        return res.redirect("/login");
    });
};
