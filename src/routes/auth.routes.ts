import { Router } from "express";
import {
  register,
  verifyOTP,
  login,
  forgotPassword,
  resetPassword,
  getProfile,
} from "../controllers/auth.controller";
import { authenticate } from "../middlewares/auth";
import { validate } from "../middlewares/validation";
import {
  registerValidation,
  verifyOTPValidation,
  loginValidation,
  forgotPasswordValidation,
  resetPasswordValidation,
} from "../utils/validations";
import { asyncHandler } from "../utils/express-utils";

const router = Router();

// Public routes
router.post("/register", validate(registerValidation), asyncHandler(register));
router.post(
  "/verify-otp",
  validate(verifyOTPValidation),
  asyncHandler(verifyOTP)
);
router.post("/login", validate(loginValidation), asyncHandler(login));
router.post(
  "/forgot-password",
  validate(forgotPasswordValidation),
  asyncHandler(forgotPassword)
);
router.post(
  "/reset-password",
  validate(resetPasswordValidation),
  asyncHandler(resetPassword)
);

// Protected routes
router.get("/profile", authenticate, asyncHandler(getProfile));

export default router;
