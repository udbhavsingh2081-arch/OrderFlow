const express = require("express");
const router = express.Router();
const isLoggedIn = require("../middleware/isLoggedIn");
const isBuyer = require("../middleware/isBuyer");
const authorize = require("../middleware/authorize");
const validate = require("../middleware/validate");
const orderController = require("../controllers/orderController");
const { checkoutSchema } = require("../validators/appSchemas");

router.use(isLoggedIn);

router.get("/checkout", isBuyer, orderController.showCheckout);
router.post("/", isBuyer, validate(checkoutSchema, "/orders/checkout"), orderController.placeOrder);
router.get("/", isBuyer, orderController.listMyOrders);
router.get("/:id", authorize("buyer", "admin", "manager"), orderController.showOrder);
router.patch("/:id/cancel", isBuyer, orderController.cancelMyOrder);
router.get("/:id/invoice", authorize("buyer", "admin", "manager"), orderController.downloadInvoice);

module.exports = router;
