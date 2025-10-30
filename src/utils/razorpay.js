const Razorpay = require('razorpay');

const razorpay = new Razorpay({
  key_id: process.env.RAZORPAY_KEY_ID,
  key_secret: process.env.RAZORPAY_KEY_SECRET
});

const createOrder = async (amount, currency = 'INR') => {
  try {
    // Ensure amount is a valid integer (in rupees, not paise)
    if (typeof amount !== 'number' || amount <= 0) {
      throw new Error('Invalid amount: Amount must be a positive number');
    }
    
    // Convert to paise (smallest currency unit) and ensure it's an integer
    const amountInPaise = Math.round(amount * 100);
    
    if (amountInPaise <= 0) {
      throw new Error('Invalid amount: Converted amount must be greater than 0');
    }
    
    const options = {
      amount: amountInPaise,
      currency: currency,
      receipt: `receipt_${Date.now()}`
    };
    
    const order = await razorpay.orders.create(options);
    return order;
  } catch (error) {
    console.error('Razorpay order creation error:', {
      message: error.message,
      code: error.code,
      statusCode: error.statusCode
    });
    
    // Throw a more descriptive error
    if (error.statusCode) {
      throw new Error(`Razorpay API error (${error.statusCode}): ${error.description || error.message}`);
    }
    
    throw new Error(`Error creating Razorpay order: ${error.message}`);
  }
};

const verifyPayment = (razorpay_order_id, razorpay_payment_id, razorpay_signature) => {
  const crypto = require('crypto');
  
  const expectedSignature = crypto
    .createHmac('sha256', process.env.RAZORPAY_KEY_SECRET)
    .update(razorpay_order_id + '|' + razorpay_payment_id)
    .digest('hex');
    
  return expectedSignature === razorpay_signature;
};

module.exports = {
  createOrder,
  verifyPayment
};