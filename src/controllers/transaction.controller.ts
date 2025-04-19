import { Request, Response } from "express";
import { IUser } from "../models/User";
import PaymentMethod, { PaymentMethodType } from "../models/PaymentMethod";
import Transaction, {
  TransactionType,
  TransactionStatus,
} from "../models/Transaction";

// Create a deposit
export const createDeposit = async (
  req: Request,
  res: Response
): Promise<Response> => {
  try {
    const user = req.user as IUser;
    const { amount, paymentMethodId, transactionReference } = req.body;

    // Validate amount
    if (!amount || amount < 5000 || amount > 50000) {
      return res.status(400).json({
        success: false,
        message: "Deposit amount must be between 5,000 and 50,000 PKR",
      });
    }

    // Check if payment method exists and belongs to user
    const paymentMethod = await PaymentMethod.findOne({
      _id: paymentMethodId,
      userId: user._id,
    });

    if (!paymentMethod) {
      return res.status(404).json({
        success: false,
        message: "Payment method not found or not owned by user",
      });
    }

    // For mobile wallet payments (Easypaisa/JazzCash), require transaction reference
    if (
      (paymentMethod.type === PaymentMethodType.EASYPAISA ||
        paymentMethod.type === PaymentMethodType.JAZZCASH) &&
      !transactionReference
    ) {
      return res.status(400).json({
        success: false,
        message: `Transaction reference number is required for ${paymentMethod.type} deposits`,
      });
    }

    // Create deposit transaction
    const transaction = new Transaction({
      userId: user._id,
      amount,
      type: TransactionType.DEPOSIT,
      status: TransactionStatus.PENDING,
      paymentMethodId: paymentMethod._id,
      paymentMethodType: paymentMethod.type,
      transactionReference,
      description: `Deposit of ${amount} PKR via ${paymentMethod.type}`,
    });

    await transaction.save();

    return res.status(201).json({
      success: true,
      message: "Deposit request created successfully",
      data: {
        transactionId: transaction._id,
        amount: transaction.amount,
        status: transaction.status,
        paymentMethod: paymentMethod.type,
        createdAt: transaction.createdAt,
      },
    });
  } catch (error) {
    console.error("Create deposit error:", error);
    return res.status(500).json({
      success: false,
      message: "Server error while creating deposit",
    });
  }
};

// Create a withdrawal
export const createWithdrawal = async (
  req: Request,
  res: Response
): Promise<Response> => {
  try {
    const user = req.user as IUser;
    const { amount, paymentMethodId } = req.body;

    // Validate amount
    if (!amount || amount < 5000 || amount > 50000) {
      return res.status(400).json({
        success: false,
        message: "Withdrawal amount must be between 5,000 and 50,000 PKR",
      });
    }

    // Check if user has sufficient balance
    if (user.balance < amount) {
      return res.status(400).json({
        success: false,
        message: "Insufficient balance for withdrawal",
      });
    }

    // Check if payment method exists and belongs to user
    const paymentMethod = await PaymentMethod.findOne({
      _id: paymentMethodId,
      userId: user._id,
    });

    if (!paymentMethod) {
      return res.status(404).json({
        success: false,
        message: "Payment method not found or not owned by user",
      });
    }

    // Check withdrawal rules
    const userCreationDate = new Date(user.createdAt);
    const threeMonthsAfterCreation = new Date(userCreationDate);
    threeMonthsAfterCreation.setMonth(userCreationDate.getMonth() + 3);

    const now = new Date();

    // For invested amount: Check if user has been active for at least 3 months
    if (now < threeMonthsAfterCreation) {
      return res.status(403).json({
        success: false,
        message:
          "Withdrawals of your invested amount are only allowed after 3 months of activity. Please try again later.",
      });
    }

    // Create withdrawal transaction
    const transaction = new Transaction({
      userId: user._id,
      amount,
      type: TransactionType.WITHDRAWAL,
      status: TransactionStatus.PENDING,
      paymentMethodId: paymentMethod._id,
      paymentMethodType: paymentMethod.type,
      description: `Withdrawal of ${amount} PKR via ${paymentMethod.type}`,
    });

    await transaction.save();

    // Reserve the amount by reducing user's balance
    user.balance -= amount;
    await user.save();

    return res.status(201).json({
      success: true,
      message: "Withdrawal request created successfully",
      data: {
        transactionId: transaction._id,
        amount: transaction.amount,
        status: transaction.status,
        paymentMethod: paymentMethod.type,
        createdAt: transaction.createdAt,
      },
    });
  } catch (error) {
    console.error("Create withdrawal error:", error);
    return res.status(500).json({
      success: false,
      message: "Server error while creating withdrawal",
    });
  }
};

// Get all transactions
export const getTransactions = async (
  req: Request,
  res: Response
): Promise<Response> => {
  try {
    const user = req.user as IUser;
    const { type, status, page = 1, limit = 10 } = req.query;

    // Build filter
    const filter: any = { userId: user._id };

    if (type) {
      filter.type = type;
    }

    if (status) {
      filter.status = status;
    }

    // Calculate pagination
    const skip = (Number(page) - 1) * Number(limit);

    // Get transactions with pagination
    const transactions = await Transaction.find(filter)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(Number(limit))
      .populate("paymentMethodId", "type accountNumber accountTitle bankName");

    // Get total count for pagination
    const total = await Transaction.countDocuments(filter);

    return res.status(200).json({
      success: true,
      data: {
        transactions: transactions.map((transaction) => {
          const paymentMethod = transaction.paymentMethodId as any;
          let maskedAccountNumber = "";

          if (paymentMethod.type === PaymentMethodType.BANK) {
            maskedAccountNumber = paymentMethod.accountNumber
              .slice(-4)
              .padStart(paymentMethod.accountNumber.length, "*");
          } else {
            // For mobile wallets, show first 4 digits only
            maskedAccountNumber =
              paymentMethod.accountNumber.slice(0, 4) + "******";
          }

          return {
            id: transaction._id,
            amount: transaction.amount,
            type: transaction.type,
            status: transaction.status,
            paymentMethod: {
              id: paymentMethod._id,
              type: paymentMethod.type,
              accountNumber: maskedAccountNumber,
              accountTitle: paymentMethod.accountTitle,
              bankName: paymentMethod.bankName,
            },
            transactionReference: transaction.transactionReference,
            description: transaction.description,
            createdAt: transaction.createdAt,
          };
        }),
        pagination: {
          total,
          page: Number(page),
          limit: Number(limit),
          pages: Math.ceil(total / Number(limit)),
        },
      },
    });
  } catch (error) {
    console.error("Get transactions error:", error);
    return res.status(500).json({
      success: false,
      message: "Server error while fetching transactions",
    });
  }
};

// Get transaction by ID
export const getTransactionById = async (
  req: Request,
  res: Response
): Promise<Response> => {
  try {
    const user = req.user as IUser;
    const { transactionId } = req.params;

    // Find transaction and check ownership
    const transaction = await Transaction.findOne({
      _id: transactionId,
      userId: user._id,
    }).populate("paymentMethodId", "type accountNumber accountTitle bankName");

    if (!transaction) {
      return res.status(404).json({
        success: false,
        message: "Transaction not found or not owned by user",
      });
    }

    const paymentMethod = transaction.paymentMethodId as any;
    let maskedAccountNumber = "";

    if (paymentMethod.type === PaymentMethodType.BANK) {
      maskedAccountNumber = paymentMethod.accountNumber
        .slice(-4)
        .padStart(paymentMethod.accountNumber.length, "*");
    } else {
      // For mobile wallets, show first 4 digits only
      maskedAccountNumber = paymentMethod.accountNumber.slice(0, 4) + "******";
    }

    return res.status(200).json({
      success: true,
      data: {
        id: transaction._id,
        amount: transaction.amount,
        type: transaction.type,
        status: transaction.status,
        paymentMethod: {
          id: paymentMethod._id,
          type: paymentMethod.type,
          accountNumber: maskedAccountNumber,
          accountTitle: paymentMethod.accountTitle,
          bankName: paymentMethod.bankName,
        },
        transactionReference: transaction.transactionReference,
        description: transaction.description,
        createdAt: transaction.createdAt,
        updatedAt: transaction.updatedAt,
      },
    });
  } catch (error) {
    console.error("Get transaction by ID error:", error);
    return res.status(500).json({
      success: false,
      message: "Server error while fetching transaction",
    });
  }
};
