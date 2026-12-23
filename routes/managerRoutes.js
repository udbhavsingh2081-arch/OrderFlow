const express = require("express");
const router = express.Router();
const isLoggedIn = require("../middleware/isLoggedIn");
const authorize = require("../middleware/authorize");
const validate = require("../middleware/validate");
const managerController = require("../controllers/managerController");
const { orderStatusSchema } = require("../validators/appSchemas");

router.use(isLoggedIn, authorize("manager", "admin"));

router.get("/dashboard", managerController.dashboard);
router.get("/orders", managerController.listOrders);
router.get("/orders/:id", managerController.showOrder);
router.patch("/orders/:id/status", validate(orderStatusSchema), managerController.updateStatus);

module.exports = router;
