const bcrypt = require("bcryptjs");
const { User } = require("../../models");
const { logActivity } = require("../../services/activityLogService");

exports.register = async (req, res, next) => {
    try {
        const { name, email, password, companyName, phone } = req.body;
        const normalizedEmail = email.toLowerCase();

        const existing = await User.findOne({ where: { email: normalizedEmail } });
        if (existing) {
            return res.status(409).json({ success: false, message: "Email already registered." });
        }

        const hashedPassword = await bcrypt.hash(password, 12);
        const user = await User.create({
            name,
            email: normalizedEmail,
            password: hashedPassword,
            role: "buyer",
            companyName: companyName || null,
            phone: phone || null,
            isActive: true
        });

        await logActivity({
            userId: user.id,
            action: "USER_REGISTERED",
            entityType: "User",
            entityId: user.id,
            description: `Buyer registered via API: ${user.email}`,
            ipAddress: req.ip
        });

        return res.status(201).json({
            success: true,
            message: "Buyer account registered successfully.",
            data: {
                id: user.id,
                name: user.name,
                email: user.email,
                role: user.role,
                companyName: user.companyName
            }
        });
    } catch (error) {
        next(error);
    }
};

exports.login = async (req, res, next) => {
    try {
        const { email, password } = req.body;
        const user = await User.findOne({ where: { email: email.toLowerCase() } });
        if (!user || !(await bcrypt.compare(password, user.password))) {
            return res.status(401).json({ success: false, message: "Invalid email or password." });
        }
        if (!user.isActive) {
            return res.status(403).json({ success: false, message: "Account is inactive." });
        }

        const safeUser = {
            id: user.id,
            name: user.name,
            email: user.email,
            role: user.role,
            companyName: user.companyName
        };

        req.session.regenerate((err) => {
            if (err) return next(err);
            req.session.user = safeUser;
            return res.json({
                success: true,
                message: "Logged in successfully.",
                data: safeUser
            });
        });
    } catch (error) {
        next(error);
    }
};

exports.logout = (req, res, next) => {
    req.session.destroy((err) => {
        if (err) return next(err);
        res.clearCookie("connect.sid");
        return res.json({ success: true, message: "Logged out successfully." });
    });
};

exports.me = (req, res) => {
    return res.json({
        success: true,
        message: "Current authenticated user.",
        data: req.user
    });
};
