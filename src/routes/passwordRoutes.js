const express = require('express');
const { body } = require('express-validator');
const passwordController = require('../controllers/passwordController');

const router = express.Router();

// Validation middleware
const requestPasswordResetValidation = [
  body('email').isEmail().withMessage('Valid email is required')
];

const verifyOTPValidation = [
  body('email').isEmail().withMessage('Valid email is required'),
  body('otp').notEmpty().withMessage('OTP is required')
];

const resetPasswordValidation = [
  body('email').isEmail().withMessage('Valid email is required'),
  body('password').isLength({ min: 6 }).withMessage('Password must be at least 6 characters'),
  body('confirmPassword').notEmpty().withMessage('Confirm password is required')
];

// Request password reset (send OTP)
router.post('/forgot-password', requestPasswordResetValidation, passwordController.requestPasswordReset);

// Verify OTP
router.post('/verify-otp', verifyOTPValidation, passwordController.verifyOTP);

// Reset password
router.post('/reset-password', resetPasswordValidation, passwordController.resetPassword);

module.exports = router;