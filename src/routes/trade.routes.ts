import { Router } from "express";
import {
  startTrade,
  getTrades,
  getTradeById,
  getGraphData,
} from "../controllers/trade.controller";
import { authenticate, isVerified } from "../middlewares/auth";
import { validate } from "../middlewares/validation";
import { startTradeValidation } from "../utils/validations";
import { asyncHandler } from "../utils/express-utils";

const router = Router();

// All routes require authentication and verified email
router.use(authenticate, isVerified);

// Trade routes
router.post("/", validate(startTradeValidation), asyncHandler(startTrade));
router.get("/", asyncHandler(getTrades));
router.get("/graph", asyncHandler(getGraphData));
router.get("/:tradeId", asyncHandler(getTradeById));

export default router;
