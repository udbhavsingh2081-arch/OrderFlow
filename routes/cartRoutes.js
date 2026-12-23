const express = require("express");
const router = express.Router();
const isLoggedIn = require("../middleware/isLoggedIn");
const isBuyer = require("../middleware/isBuyer");
const validate = require("../middleware/validate");
const cartController = require("../controllers/cartController");
const { cartAddSchema, cartUpdateSchema } = require("../validators/appSchemas");

router.use(isLoggedIn, isBuyer);

router.get("/", cartController.viewCart);
router.post("/items", validate(cartAddSchema, "/products"), cartController.addItem);
router.put("/items/:id", validate(cartUpdateSchema, "/cart"), cartController.updateItem);
router.delete("/items/:id", cartController.removeItem);

module.exports = router;
