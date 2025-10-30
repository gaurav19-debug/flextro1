const express = require('express');
const paymentController = require('../controllers/paymentController');
const { authenticate } = require('../middlewares/auth');

const router = express.Router();

// Verify payment
router.post('/verify', authenticate, paymentController.verifyPaymentController);

// Razorpay webhook
router.post('/webhooks/razorpay', paymentController.handleWebhook);

module.exports = router;