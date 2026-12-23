const express = require("express");
const router = express.Router();
const isLoggedIn = require("../middleware/isLoggedIn");
const isBuyer = require("../middleware/isBuyer");
const validate = require("../middleware/validate");
const buyerController = require("../controllers/buyerController");
const { buyerProfileSchema } = require("../validators/appSchemas");

router.use(isLoggedIn, isBuyer);

router.get("/dashboard", buyerController.dashboard);
router.get("/profile", buyerController.showProfile);
router.put("/profile", validate(buyerProfileSchema, "/buyer/profile"), buyerController.updateProfile);

module.exports = router;
