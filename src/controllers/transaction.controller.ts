import { Request, Response } from "express";
import { IUser } from "../models/User";
import BankAccount from "../models/BankAccount";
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
    const { amount, bankAccountId } = req.body;

    // Validate amount
    if (!amount || amount < 5000 || amount > 50000) {
      return res.status(400).json({
        success: false,
        message: "Deposit amount must be between 5,000 and 50,000 PKR",
      });
    }

    // Check if bank account exists and belongs to user
    const bankAccount = await BankAccount.findOne({
      _id: bankAccountId,
      userId: user._id,
    });

    if (!bankAccount) {
      return res.status(404).json({
        success: false,
        message: "Bank account not found or not owned by user",
      });
    }

    // Create deposit transaction
    const transaction = new Transaction({
      userId: user._id,
      amount,
      type: TransactionType.DEPOSIT,
      status: TransactionStatus.PENDING,
      bankAccountId,
      description: `Deposit of ${amount} PKR`,
    });

    await transaction.save();

    return res.status(201).json({
      success: true,
      message: "Deposit request created successfully",
      data: {
        transactionId: transaction._id,
        amount: transaction.amount,
        status: transaction.status,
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
    const { amount, bankAccountId } = req.body;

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

    // Check if bank account exists and belongs to user
    const bankAccount = await BankAccount.findOne({
      _id: bankAccountId,
      userId: user._id,
    });

    if (!bankAccount) {
      return res.status(404).json({
        success: false,
        message: "Bank account not found or not owned by user",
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
      bankAccountId,
      description: `Withdrawal of ${amount} PKR`,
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
      .populate("bankAccountId", "bankName accountNumber");

    // Get total count for pagination
    const total = await Transaction.countDocuments(filter);

    return res.status(200).json({
      success: true,
      data: {
        transactions: transactions.map((transaction) => ({
          id: transaction._id,
          amount: transaction.amount,
          type: transaction.type,
          status: transaction.status,
          bankAccount: {
            id: (transaction.bankAccountId as any)._id,
            bankName: (transaction.bankAccountId as any).bankName,
            accountNumber: (transaction.bankAccountId as any).accountNumber
              .slice(-4)
              .padStart(
                (transaction.bankAccountId as any).accountNumber.length,
                "*"
              ),
          },
          description: transaction.description,
          createdAt: transaction.createdAt,
        })),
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
    }).populate("bankAccountId", "bankName accountNumber");

    if (!transaction) {
      return res.status(404).json({
        success: false,
        message: "Transaction not found or not owned by user",
      });
    }

    return res.status(200).json({
      success: true,
      data: {
        id: transaction._id,
        amount: transaction.amount,
        type: transaction.type,
        status: transaction.status,
        bankAccount: {
          id: (transaction.bankAccountId as any)._id,
          bankName: (transaction.bankAccountId as any).bankName,
          accountNumber: (transaction.bankAccountId as any).accountNumber
            .slice(-4)
            .padStart(
              (transaction.bankAccountId as any).accountNumber.length,
              "*"
            ),
        },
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
