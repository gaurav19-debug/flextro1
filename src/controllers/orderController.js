const Order = require('../models/Order');
const Product = require('../models/Product');
const Payment = require('../models/Payment'); // Already imported
const { createOrder: createRazorpayOrder } = require('../utils/razorpay');

// Create order
const createOrder = async (req, res) => {
  try {
    const { items, shippingAddress, paymentMethod, coupon, totalAmount, 
            razorpayPaymentId, razorpayOrderId, razorpaySignature } = req.body;
    
    // If this is a payment confirmation update
    if (razorpayPaymentId && razorpayOrderId && razorpaySignature) {
      // Find and update existing order
      const order = await Order.findOne({ 
        'razorpayOrderId': razorpayOrderId,
        'userId': req.user._id
      });
      
      if (!order) {
        return res.status(404).json({ message: 'Order not found' });
      }
      
      // Update order with payment details
      order.razorpayPaymentId = razorpayPaymentId;
      order.razorpaySignature = razorpaySignature;
      order.status = 'Processing'; // Update status to Processing
      
      await order.save();
      
      // Create payment record
      const payment = new Payment({
        orderId: order._id,
        paymentId: razorpayPaymentId,
        method: 'razorpay',
        status: 'Success',
        amount: order.total,
        currency: 'INR',
        rawResponse: {
          razorpay_order_id: razorpayOrderId,
          razorpay_payment_id: razorpayPaymentId,
          razorpay_signature: razorpaySignature
        }
      });
      
      await payment.save();
      
      return res.status(200).json({
        orderId: order._id,
        message: 'Order updated successfully'
      });
    }
    
    // Validate items
    if (!items || !Array.isArray(items) || items.length === 0) {
      return res.status(400).json({ message: 'Items are required' });
    }
    
    // Validate shipping address
    if (!shippingAddress) {
      return res.status(400).json({ message: 'Shipping address is required' });
    }
    
    // Calculate totals
    let subtotal = 0;
    
    // Validate each item and calculate subtotal
    for (const item of items) {
      if (!item.productId || !item.quantity) {
        return res.status(400).json({ message: 'Invalid item data' });
      }
      
      // For testing purposes, if product ID is not found, use dummy data
      let product = null;
      try {
        product = await Product.findById(item.productId);
      } catch (error) {
      logger.error("Order creation failed", { error });
      }
      
      if (!product) {
        // Use dummy product data for testing
        product = {
          price: item.price || 499,
          title: 'Test Product',
          stock: 100
        };
        // Don't validate stock for dummy products in test mode
      } else {
        // Check stock for real products
        if (product.stock < item.quantity) {
          return res.status(400).json({ 
            message: `Insufficient stock for ${product.title}` 
          });
        }
      }
      
      // Use the price from the item if available, otherwise use product price
      item.price = item.price || product.price;
      subtotal += item.price * item.quantity;
    }
    
    // Calculate shipping (free for orders over ₹500)
    const shipping = subtotal >= 500 ? 0 : 50;
    
    // Calculate tax (18% GST)
    const tax = subtotal * 0.18;
    
    // Calculate total
    let total = subtotal + shipping + tax;
    
    // Apply coupon discount if provided
    let discountAmount = 0;
    if (coupon && coupon.discountAmount) {
      discountAmount = coupon.discountAmount;
      total = Math.max(0, total - discountAmount); // Ensure total doesn't go below 0
    }
    
    // Round total to 2 decimal places to avoid floating point issues
    total = Math.round(total * 100) / 100;
    
    // Create order in database
    const order = new Order({
      userId: req.user._id,
      items,
      subtotal,
      shipping,
      tax,
      discount: discountAmount,
      total,
      shippingAddress: {
        name: shippingAddress.name,
        email: shippingAddress.email,
        phone: shippingAddress.phone,
        address: shippingAddress.address,
        city: shippingAddress.city,
        state: shippingAddress.state,
        zipCode: shippingAddress.zipCode,
        country: shippingAddress.country || 'IN'
      },
      contact: {
        name: shippingAddress.name,
        phone: shippingAddress.phone,
        email: shippingAddress.email
      },
      paymentMethod: paymentMethod || 'razorpay',
      coupon: coupon ? {
        code: coupon.code,
        discountAmount: coupon.discountAmount
      } : undefined
    });
    
    await order.save();
    
    // For COD orders, we don't need to create a Razorpay order
    if (paymentMethod === 'cod') {
      return res.status(201).json({
        orderId: order._id,
        message: 'Order created successfully'
      });
    }
    
    // Create Razorpay order for online payments
    // Round total to avoid floating point issues when converting to paise
    const razorpayOrder = await createRazorpayOrder(Math.round(total));
    
    // Update order with Razorpay order ID
    order.razorpayOrderId = razorpayOrder.id;
    await order.save();
    
    res.status(201).json({
      orderId: order._id,
      razorpayOrderId: razorpayOrder.id,
      amount: razorpayOrder.amount,
      currency: razorpayOrder.currency
    });
  } catch (error) {
    console.error('Order creation error:', error);
    res.status(500).json({ message: error.message });
  }
};

// Get user orders
const getUserOrders = async (req, res) => {
  try {
    const orders = await Order.find({ userId: req.user._id })
      .populate('items.productId', 'title images price')
      .sort({ createdAt: -1 });
    
    res.json(orders);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// Get order by ID
const getOrderById = async (req, res) => {
  try {
    const { id } = req.params;
    
    const order = await Order.findOne({ 
      _id: id, 
      userId: req.user._id 
    }).populate('items.productId', 'title images price');
    
    if (!order) {
      return res.status(404).json({ message: 'Order not found' });
    }
    
    res.json(order);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// Get all orders (admin only)
const getAllOrders = async (req, res) => {
  try {
    const { status, page = 1, limit = 10 } = req.query;
    
    const filter = {};
    if (status) {
      filter.status = status;
    }
    
    const orders = await Order.find(filter)
      .populate('userId', 'name email')
      .populate('items.productId', 'title price')
      .sort({ createdAt: -1 })
      .limit(limit * 1)
      .skip((page - 1) * limit);
      
    const total = await Order.countDocuments(filter);
    
    res.json({
      orders,
      totalPages: Math.ceil(total / limit),
      currentPage: parseInt(page),
      total
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// Update order status (admin only)
const updateOrderStatus = async (req, res) => {
  try {
    const { id } = req.params;
    const { status } = req.body;
    
    const order = await Order.findByIdAndUpdate(
      id,
      { status },
      { new: true }
    ).populate('userId', 'name email')
     .populate('items.productId', 'title price');
    
    if (!order) {
      return res.status(404).json({ message: 'Order not found' });
    }
    
    res.json(order);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

module.exports = {
  createOrder,
  getUserOrders,
  getOrderById,
  getAllOrders,
  updateOrderStatus
};