const { verifyPayment } = require('../utils/razorpay');
const Order = require('../models/Order');
const Payment = require('../models/Payment');

// Verify payment
const verifyPaymentController = async (req, res) => {
  try {
    const { razorpay_order_id, razorpay_payment_id, razorpay_signature } = req.body;
    
    // Verify payment signature
    const isValid = verifyPayment(razorpay_order_id, razorpay_payment_id, razorpay_signature);
    
    if (!isValid) {
      return res.status(400).json({ message: 'Invalid payment signature' });
    }
    
    // Find order by Razorpay order ID
    const order = await Order.findOne({ razorpayOrderId: razorpay_order_id });
    
    if (!order) {
      return res.status(404).json({ message: 'Order not found' });
    }
    
    // Update order status to Processing
    order.status = 'Processing';
    order.razorpayPaymentId = razorpay_payment_id;
    await order.save();
    
    // Create payment record
    const payment = new Payment({
      orderId: order._id,
      paymentId: razorpay_payment_id,
      method: 'razorpay',
      status: 'Success',
      amount: order.total,
      currency: 'INR',
      rawResponse: req.body
    });
    
    await payment.save();
    
    res.json({
      success: true,
      message: 'Payment verified successfully',
      orderId: order._id
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// Handle Razorpay webhook
const handleWebhook = async (req, res) => {
  try {
    // Verify webhook signature
    const crypto = require('crypto');
    
    const webhookSecret = process.env.WEBHOOK_SECRET;
    const signature = req.headers['x-razorpay-signature'];
    
    const expectedSignature = crypto
      .createHmac('sha256', webhookSecret)
      .update(JSON.stringify(req.body))
      .digest('hex');
      
    if (expectedSignature !== signature) {
      return res.status(400).json({ message: 'Invalid webhook signature' });
    }
    
    // Process webhook event
    const event = req.body.event;
    
    switch (event) {
      case 'payment.captured':
        // Handle successful payment
        console.log('Payment captured:', req.body.payload.payment.entity);
        break;
        
      case 'payment.failed':
        // Handle failed payment
        console.log('Payment failed:', req.body.payload.payment.entity);
        break;
        
      default:
        console.log('Unhandled webhook event:', event);
    }
    
    res.json({ received: true });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

module.exports = {
  verifyPaymentController,
  handleWebhook
};