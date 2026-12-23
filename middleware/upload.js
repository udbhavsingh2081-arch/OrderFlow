const multer = require("multer");
const path = require("path");
const fs = require("fs");
const os = require("os");

const uploadDir = process.env.VERCEL
    ? path.join(os.tmpdir(), "orderflow-uploads", "products")
    : path.join(__dirname, "..", "public", "uploads", "products");

fs.mkdirSync(uploadDir, { recursive: true });

const storage = multer.diskStorage({
    destination: (req, file, cb) => {
        cb(null, uploadDir);
    },
    filename: (req, file, cb) => {
        const ext = path.extname(file.originalname).toLowerCase();
        const uniqueName = `prod-${Date.now()}-${Math.round(Math.random() * 1e6)}${ext}`;
        cb(null, uniqueName);
    }
});

const fileFilter = (req, file, cb) => {
    const allowedMime = ["image/jpeg", "image/png", "image/webp"];
    if (!allowedMime.includes(file.mimetype)) {
        const err = new Error("Only JPG, PNG, and WEBP images are allowed.");
        err.statusCode = 400;
        return cb(err, false);
    }
    cb(null, true);
};

const upload = multer({
    storage,
    fileFilter,
    limits: { fileSize: 2 * 1024 * 1024 } // 2MB
});

module.exports = upload;
