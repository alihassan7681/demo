import { Router } from "express";
import { body, param, query } from "express-validator";
import {
  getAdminProducts,
  createProduct,
  updateProduct,
  deleteProduct,
  createCategory,
  updateCategory,
  deleteCategory,
  getAdminOrders,
  updateOrderStatus,
  getUsers,
  updateUserRole,
  deleteUser,
  getDashboard,
} from "../controllers/adminController.js";
import { isAuthenticated } from "../middleware/authMiddleware.js";
import { isAdmin } from "../middleware/adminMiddleware.js";
import { validate } from "../middleware/validate.js";

const router = Router();

router.use(isAuthenticated, isAdmin);

router.get("/dashboard", getDashboard);

router.get("/products", getAdminProducts);
router.post(
  "/products",
  [
    body("name").trim().notEmpty(),
    body("brand").trim().notEmpty(),
    body("price").isFloat({ min: 0 }),
    body("category").isMongoId(),
    body("stock").isInt({ min: 0 }),
    body("description").optional().trim(),
    body("discountPrice").optional({ nullable: true }).isFloat({ min: 0 }),
    body("images").optional().isArray(),
    body("sizes").optional().isArray(),
    body("isFeatured").optional().isBoolean(),
  ],
  validate,
  createProduct
);
router.put("/products/:id", [param("id").isMongoId()], validate, updateProduct);
router.delete("/products/:id", [param("id").isMongoId()], validate, deleteProduct);

router.post(
  "/categories",
  [body("name").trim().notEmpty(), body("slug").optional().trim(), body("description").optional().trim()],
  validate,
  createCategory
);
router.put(
  "/categories/:id",
  [param("id").isMongoId(), body("name").optional().trim(), body("slug").optional().trim()],
  validate,
  updateCategory
);
router.delete("/categories/:id", [param("id").isMongoId()], validate, deleteCategory);

router.get(
  "/orders",
  [
    query("page").optional().isInt({ min: 1 }),
    query("limit").optional().isInt({ min: 1, max: 100 }),
    query("orderStatus").optional().isIn(["Pending", "Processing", "Shipped", "Delivered", "Cancelled"]),
    query("userId").optional().isMongoId(),
  ],
  validate,
  getAdminOrders
);
router.put(
  "/orders/:id/status",
  [
    param("id").isMongoId(),
    body("orderStatus")
      .optional()
      .isIn(["Pending", "Processing", "Shipped", "Delivered", "Cancelled"]),
    body("isPaid").optional().isBoolean(),
    body("isDelivered").optional().isBoolean(),
  ],
  validate,
  updateOrderStatus
);

router.get("/users", getUsers);
router.put(
  "/users/:id/role",
  [param("id").isMongoId(), body("role").isIn(["user", "admin"])],
  validate,
  updateUserRole
);
router.delete("/users/:id", [param("id").isMongoId()], validate, deleteUser);

export default router;
