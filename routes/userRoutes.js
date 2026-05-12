import { Router } from "express";
import { body, param } from "express-validator";
import { getProfile, updateProfile, addAddress, deleteAddress } from "../controllers/userController.js";
import { isAuthenticated } from "../middleware/authMiddleware.js";
import { validate } from "../middleware/validate.js";

const router = Router();

router.get("/profile", isAuthenticated, getProfile);

router.put(
  "/profile",
  isAuthenticated,
  [
    body("name").optional().trim().notEmpty().withMessage("Name cannot be empty"),
    body("email").optional().isEmail().normalizeEmail().withMessage("Valid email is required"),
  ],
  validate,
  updateProfile
);

router.post(
  "/address",
  isAuthenticated,
  [
    body("street").trim().notEmpty().withMessage("Street is required"),
    body("city").trim().notEmpty().withMessage("City is required"),
    body("label").optional().trim(),
    body("state").optional().trim(),
    body("zip").optional().trim(),
    body("country").optional().trim(),
  ],
  validate,
  addAddress
);

router.delete(
  "/address/:id",
  isAuthenticated,
  [param("id").notEmpty().withMessage("Address id is required")],
  validate,
  deleteAddress
);

export default router;
