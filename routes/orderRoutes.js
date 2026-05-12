import { Router } from "express";
import { body, param } from "express-validator";
import { createOrder, getMyOrders, getOrderById } from "../controllers/orderController.js";
import { isAuthenticated } from "../middleware/authMiddleware.js";
import { validate } from "../middleware/validate.js";

const router = Router();

router.post(
  "/",
  isAuthenticated,
  [
    body("orderItems").isArray({ min: 1 }).withMessage("At least one order item is required"),
    body("orderItems.*.product").isMongoId().withMessage("Invalid product id"),
    body("orderItems.*.qty").isInt({ min: 1 }).withMessage("Quantity must be at least 1"),
    body("orderItems.*.size").notEmpty().withMessage("Size is required"),
    body("shippingAddress").optional().isObject(),
    body("taxPrice").optional().isNumeric(),
    body("shippingPrice").optional().isNumeric(),
    body("paymentMethod").optional().equals("COD").withMessage("Only COD is allowed"),
  ],
  validate,
  createOrder
);

router.get("/my-orders", isAuthenticated, getMyOrders);

router.get("/:id", isAuthenticated, [param("id").isMongoId().withMessage("Invalid order id")], validate, getOrderById);

export default router;
