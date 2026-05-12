import { Router } from "express";
import { body, param } from "express-validator";
import {
  getProducts,
  getProductById,
  getFeaturedProducts,
  getNewArrivals,
  addReview,
  deleteReview,
} from "../controllers/productController.js";
import { isAuthenticated, optionalAuth } from "../middleware/authMiddleware.js";
import { validate } from "../middleware/validate.js";

const router = Router();

router.get("/featured", getFeaturedProducts);
router.get("/new-arrivals", getNewArrivals);
router.get("/", getProducts);
router.get("/:id", optionalAuth, getProductById);

router.post(
  "/:id/reviews",
  isAuthenticated,
  [
    param("id").isMongoId().withMessage("Invalid product id"),
    body("rating").isInt({ min: 1, max: 5 }).withMessage("Rating must be 1-5"),
    body("comment").optional().trim(),
  ],
  validate,
  addReview
);

router.delete(
  "/:id/reviews/:reviewId",
  isAuthenticated,
  [
    param("id").isMongoId().withMessage("Invalid product id"),
    param("reviewId").isMongoId().withMessage("Invalid review id"),
  ],
  validate,
  deleteReview
);

export default router;
