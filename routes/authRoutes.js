const express = require("express");
const router = express.Router();

const authController = require("../controllers/authController");
const validate = require("../middleware/validate");
const { registerSchema, loginSchema } = require("../validators/authSchemas");

router.get("/register", authController.showRegister);
router.post("/register", validate(registerSchema, "/register"), authController.register);

router.get("/login", authController.showLogin);
router.post("/login", validate(loginSchema, "/login"), authController.login);

router.post("/logout", authController.logout);

module.exports = router;
