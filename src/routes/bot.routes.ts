import { Router } from "express";
import {
  getBotPlans,
  purchaseBotPlan,
  getActiveBotSubscription,
  cancelBotSubscription,
} from "../controllers/bot.controller";
import { authenticate, isVerified } from "../middlewares/auth";
import { validate } from "../middlewares/validation";
import { purchaseBotPlanValidation } from "../utils/validations";
import { asyncHandler } from "../utils/express-utils";

const router = Router();

// All routes require authentication and verified email
router.use(authenticate, isVerified);

// Bot subscription routes
router.get("/plans", asyncHandler(getBotPlans));
router.post(
  "/purchase",
  validate(purchaseBotPlanValidation),
  asyncHandler(purchaseBotPlan)
);
router.get("/subscription", asyncHandler(getActiveBotSubscription));
router.post("/cancel", asyncHandler(cancelBotSubscription));

export default router;
