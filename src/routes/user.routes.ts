import { Router } from "express";
import {
  updateProfile,
  updateProfileImage,
  getDashboard,
  getReferrals,
  getAllUsers,
  deleteUser,
  getUserById,
} from "../controllers/user.controller";
import { authenticate, isVerified, isAdmin } from "../middlewares/auth";
import { validate } from "../middlewares/validation";
import {
  updateProfileValidation,
  updateProfileImageValidation,
} from "../utils/validations";
import { asyncHandler } from "../utils/express-utils";

const router = Router();

// All routes require authentication
router.use(authenticate, isVerified);

// User profile routes
router.put(
  "/profile",
  validate(updateProfileValidation),
  asyncHandler(updateProfile)
);
router.put(
  "/profile/image",
  validate(updateProfileImageValidation),
  asyncHandler(updateProfileImage)
);

// Dashboard route
router.get("/dashboard", asyncHandler(getDashboard));

// Referrals route
router.get("/referrals", asyncHandler(getReferrals));

// Admin routes
router.get("/all", isAdmin, asyncHandler(getAllUsers));
router.get("/:userId", isAdmin, asyncHandler(getUserById));
router.delete("/:userId", isAdmin, asyncHandler(deleteUser));

export default router;
