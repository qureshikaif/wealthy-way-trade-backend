import { body } from "express-validator";

// Auth validations
export const registerValidation = [
  body("fullName")
    .notEmpty()
    .withMessage("Full name is required")
    .trim()
    .isLength({ min: 3, max: 50 })
    .withMessage("Full name must be between 3 and 50 characters"),
  body("email")
    .notEmpty()
    .withMessage("Email is required")
    .isEmail()
    .withMessage("Invalid email format")
    .normalizeEmail(),
  body("password")
    .notEmpty()
    .withMessage("Password is required")
    .isLength({ min: 6 })
    .withMessage("Password must be at least 6 characters"),
  body("confirmPassword")
    .notEmpty()
    .withMessage("Confirm password is required")
    .custom((value, { req }) => {
      if (value !== req.body.password) {
        throw new Error("Passwords do not match");
      }
      return true;
    }),
];

export const verifyOTPValidation = [
  body("email")
    .notEmpty()
    .withMessage("Email is required")
    .isEmail()
    .withMessage("Invalid email format")
    .normalizeEmail(),
  body("otp")
    .notEmpty()
    .withMessage("OTP is required")
    .isNumeric()
    .withMessage("OTP must be numeric")
    .isLength({ min: 6, max: 6 })
    .withMessage("OTP must be 6 digits"),
];

export const loginValidation = [
  body("email")
    .notEmpty()
    .withMessage("Email is required")
    .isEmail()
    .withMessage("Invalid email format")
    .normalizeEmail(),
  body("password").notEmpty().withMessage("Password is required"),
];

export const forgotPasswordValidation = [
  body("email")
    .notEmpty()
    .withMessage("Email is required")
    .isEmail()
    .withMessage("Invalid email format")
    .normalizeEmail(),
];

export const resetPasswordValidation = [
  body("email")
    .notEmpty()
    .withMessage("Email is required")
    .isEmail()
    .withMessage("Invalid email format")
    .normalizeEmail(),
  body("otp")
    .notEmpty()
    .withMessage("OTP is required")
    .isNumeric()
    .withMessage("OTP must be numeric")
    .isLength({ min: 6, max: 6 })
    .withMessage("OTP must be 6 digits"),
  body("newPassword")
    .notEmpty()
    .withMessage("New password is required")
    .isLength({ min: 6 })
    .withMessage("New password must be at least 6 characters"),
  body("confirmPassword")
    .notEmpty()
    .withMessage("Confirm password is required")
    .custom((value, { req }) => {
      if (value !== req.body.newPassword) {
        throw new Error("Passwords do not match");
      }
      return true;
    }),
];

// User validations
export const updateProfileValidation = [
  body("fullName")
    .optional()
    .trim()
    .isLength({ min: 3, max: 50 })
    .withMessage("Full name must be between 3 and 50 characters"),
];

export const updateProfileImageValidation = [
  body("profileImageUrl")
    .notEmpty()
    .withMessage("Profile image URL is required")
    .isURL()
    .withMessage("Invalid URL format"),
];

// Bank account validations
export const addBankAccountValidation = [
  body("bankName").notEmpty().withMessage("Bank name is required").trim(),
  body("accountNumber")
    .notEmpty()
    .withMessage("Account number is required")
    .trim()
    .isLength({ min: 10, max: 20 })
    .withMessage("Account number must be between 10 and 20 characters"),
  body("accountHolder")
    .notEmpty()
    .withMessage("Account holder name is required")
    .trim(),
];

export const updateBankAccountValidation = [
  body("bankName").optional().trim(),
  body("accountHolder").optional().trim(),
];

// Transaction validations
export const createDepositValidation = [
  body("amount")
    .notEmpty()
    .withMessage("Amount is required")
    .isFloat({ min: 5000, max: 50000 })
    .withMessage("Amount must be between 5,000 and 50,000 PKR"),
  body("bankAccountId")
    .notEmpty()
    .withMessage("Bank account ID is required")
    .isMongoId()
    .withMessage("Invalid bank account ID"),
];

export const createWithdrawalValidation = [
  body("amount")
    .notEmpty()
    .withMessage("Amount is required")
    .isFloat({ min: 5000, max: 50000 })
    .withMessage("Amount must be between 5,000 and 50,000 PKR"),
  body("bankAccountId")
    .notEmpty()
    .withMessage("Bank account ID is required")
    .isMongoId()
    .withMessage("Invalid bank account ID"),
];

// Trade validations
export const startTradeValidation = [
  body("amount")
    .notEmpty()
    .withMessage("Amount is required")
    .isFloat({ min: 5000, max: 50000 })
    .withMessage("Amount must be between 5,000 and 50,000 PKR"),
  body("isBot")
    .optional()
    .isBoolean()
    .withMessage("isBot must be a boolean value"),
];

// Bot subscription validations
export const purchaseBotPlanValidation = [
  body("planId")
    .notEmpty()
    .withMessage("Plan ID is required")
    .isIn(["basic", "advanced", "pro"])
    .withMessage("Invalid plan ID"),
];

// Event validations
export const createEventValidation = [
  body("title")
    .notEmpty()
    .withMessage("Title is required")
    .trim()
    .isLength({ min: 3, max: 100 })
    .withMessage("Title must be between 3 and 100 characters"),
  body("description").notEmpty().withMessage("Description is required").trim(),
];

export const updateEventValidation = [
  body("title")
    .optional()
    .trim()
    .isLength({ min: 3, max: 100 })
    .withMessage("Title must be between 3 and 100 characters"),
  body("description").optional().trim(),
  body("isActive")
    .optional()
    .isBoolean()
    .withMessage("isActive must be a boolean value"),
];
