import { Request, Response } from "express";
import { IUser } from "../models/User";
import BotSubscription, { BotType } from "../models/BotSubscription";

// Get all bot plans
export const getBotPlans = async (
  req: Request,
  res: Response
): Promise<Response> => {
  try {
    // Define bot plans
    const botPlans = [
      {
        id: BotType.BASIC,
        name: "Basic Bot",
        profitPercentage: 12,
        duration: "1 Month",
        price: 5000, // PKR
        description: "Start with our basic bot and get 12% profit per trade",
      },
      {
        id: BotType.ADVANCED,
        name: "Advanced Bot",
        profitPercentage: 14,
        duration: "1 Month",
        price: 10000, // PKR
        description:
          "Get more profit with our advanced bot at 14% profit per trade",
      },
      {
        id: BotType.PRO,
        name: "Pro Bot",
        profitPercentage: 15,
        duration: "1 Month",
        price: 15000, // PKR
        description:
          "Maximize your profit with our pro bot at 15% profit per trade",
      },
    ];

    return res.status(200).json({
      success: true,
      data: botPlans,
    });
  } catch (error) {
    console.error("Get bot plans error:", error);
    return res.status(500).json({
      success: false,
      message: "Server error while fetching bot plans",
    });
  }
};

// Purchase a bot plan
export const purchaseBotPlan = async (
  req: Request,
  res: Response
): Promise<Response> => {
  try {
    const user = req.user as IUser;
    const { planId } = req.body;

    // Validate plan ID
    if (!Object.values(BotType).includes(planId as BotType)) {
      return res.status(400).json({
        success: false,
        message: "Invalid bot plan selected",
      });
    }

    // Get plan details
    let price = 0;
    let profitPercentage = 0;

    switch (planId) {
      case BotType.BASIC:
        price = 5000;
        profitPercentage = 12;
        break;
      case BotType.ADVANCED:
        price = 10000;
        profitPercentage = 14;
        break;
      case BotType.PRO:
        price = 15000;
        profitPercentage = 15;
        break;
    }

    // Check if user has sufficient balance
    if (user.balance < price) {
      return res.status(400).json({
        success: false,
        message: "Insufficient balance to purchase this bot plan",
      });
    }

    // Deactivate any existing bot subscriptions
    await BotSubscription.updateMany(
      { userId: user._id, isActive: true },
      { isActive: false }
    );

    // Calculate end date (1 month from now)
    const endDate = new Date();
    endDate.setMonth(endDate.getMonth() + 1);

    // Create new bot subscription
    const botSubscription = new BotSubscription({
      userId: user._id,
      botType: planId,
      profitPercentage,
      isActive: true,
      startDate: new Date(),
      endDate,
    });

    await botSubscription.save();

    // Deduct plan price from user's balance
    user.balance -= price;
    await user.save();

    return res.status(201).json({
      success: true,
      message: "Bot plan purchased successfully",
      data: {
        id: botSubscription._id,
        botType: botSubscription.botType,
        profitPercentage: botSubscription.profitPercentage,
        startDate: botSubscription.startDate,
        endDate: botSubscription.endDate,
        isActive: botSubscription.isActive,
      },
    });
  } catch (error) {
    console.error("Purchase bot plan error:", error);
    return res.status(500).json({
      success: false,
      message: "Server error while purchasing bot plan",
    });
  }
};

// Get user's active bot subscription
export const getActiveBotSubscription = async (
  req: Request,
  res: Response
): Promise<Response> => {
  try {
    const user = req.user as IUser;

    // Find user's active bot subscription
    const botSubscription = await BotSubscription.findOne({
      userId: user._id,
      isActive: true,
      endDate: { $gte: new Date() },
    });

    if (!botSubscription) {
      return res.status(404).json({
        success: false,
        message: "No active bot subscription found",
        data: {
          isActive: false,
        },
      });
    }

    return res.status(200).json({
      success: true,
      data: {
        isActive: true,
        id: botSubscription._id,
        botType: botSubscription.botType,
        profitPercentage: botSubscription.profitPercentage,
        startDate: botSubscription.startDate,
        endDate: botSubscription.endDate,
        remainingDays: Math.ceil(
          (botSubscription.endDate.getTime() - new Date().getTime()) /
            (1000 * 60 * 60 * 24)
        ),
      },
    });
  } catch (error) {
    console.error("Get active bot subscription error:", error);
    return res.status(500).json({
      success: false,
      message: "Server error while fetching active bot subscription",
    });
  }
};

// Cancel bot subscription
export const cancelBotSubscription = async (
  req: Request,
  res: Response
): Promise<Response> => {
  try {
    const user = req.user as IUser;

    // Find user's active bot subscription
    const botSubscription = await BotSubscription.findOne({
      userId: user._id,
      isActive: true,
    });

    if (!botSubscription) {
      return res.status(404).json({
        success: false,
        message: "No active bot subscription found",
      });
    }

    // Deactivate subscription
    botSubscription.isActive = false;
    await botSubscription.save();

    return res.status(200).json({
      success: true,
      message: "Bot subscription cancelled successfully",
    });
  } catch (error) {
    console.error("Cancel bot subscription error:", error);
    return res.status(500).json({
      success: false,
      message: "Server error while cancelling bot subscription",
    });
  }
};
