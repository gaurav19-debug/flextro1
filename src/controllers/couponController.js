const Coupon = require('../models/Coupon');

// Create a new coupon (Admin only)
const createCoupon = async (req, res) => {
  try {
    const { code, discountType, discountValue, expiryDate, minOrderValue } = req.body;
    
    // Check if coupon with this code already exists
    const existingCoupon = await Coupon.findOne({ code: code.toUpperCase() });
    if (existingCoupon) {
      return res.status(400).json({ message: 'Coupon with this code already exists' });
    }
    
    // Create new coupon
    const coupon = new Coupon({
      code: code.toUpperCase(),
      discountType,
      discountValue,
      expiryDate,
      minOrderValue
    });
    
    await coupon.save();
    res.status(201).json(coupon);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// Get all coupons (Admin only)
const getCoupons = async (req, res) => {
  try {
    const coupons = await Coupon.find().sort({ createdAt: -1 });
    res.json(coupons);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// Get active coupons (Public)
const getActiveCoupons = async (req, res) => {
  try {
    console.log('Fetching active coupons...');
    const now = new Date();
    console.log('Current date:', now);
    
    const coupons = await Coupon.find({ 
      isActive: true,
      expiryDate: { $gte: now }
    }).sort({ createdAt: -1 });
    
    console.log('Found coupons:', coupons);
    res.json(coupons);
  } catch (error) {
    console.error('Error fetching active coupons:', error);
    res.status(500).json({ message: error.message });
  }
};

// Get a single coupon by ID (Admin only)
const getCouponById = async (req, res) => {
  try {
    const coupon = await Coupon.findById(req.params.id);
    if (!coupon) {
      return res.status(404).json({ message: 'Coupon not found' });
    }
    res.json(coupon);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// Update a coupon (Admin only)
const updateCoupon = async (req, res) => {
  try {
    const { code, discountType, discountValue, expiryDate, minOrderValue, isActive } = req.body;
    
    const coupon = await Coupon.findById(req.params.id);
    if (!coupon) {
      return res.status(404).json({ message: 'Coupon not found' });
    }
    
    // Check if another coupon with the same code already exists
    if (code && code !== coupon.code) {
      const existingCoupon = await Coupon.findOne({ 
        code: code.toUpperCase(), 
        _id: { $ne: req.params.id } 
      });
      if (existingCoupon) {
        return res.status(400).json({ message: 'Coupon with this code already exists' });
      }
    }
    
    // Update coupon fields
    if (code) coupon.code = code.toUpperCase();
    if (discountType) coupon.discountType = discountType;
    if (discountValue !== undefined) coupon.discountValue = discountValue;
    if (expiryDate) coupon.expiryDate = expiryDate;
    if (minOrderValue !== undefined) coupon.minOrderValue = minOrderValue;
    if (isActive !== undefined) coupon.isActive = isActive;
    
    await coupon.save();
    res.json(coupon);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// Delete a coupon (Admin only)
const deleteCoupon = async (req, res) => {
  try {
    const coupon = await Coupon.findByIdAndDelete(req.params.id);
    if (!coupon) {
      return res.status(404).json({ message: 'Coupon not found' });
    }
    res.json({ message: 'Coupon deleted successfully' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// Apply coupon (User)
const applyCoupon = async (req, res) => {
  try {
    const { code, orderTotal } = req.body;
    
    // Find coupon by code
    const coupon = await Coupon.findOne({ 
      code: code.toUpperCase(),
      isActive: true
    });
    
    if (!coupon) {
      return res.status(404).json({ message: 'Invalid coupon code' });
    }
    
    // Check if coupon is expired
    if (coupon.expiryDate < new Date()) {
      return res.status(400).json({ message: 'Coupon has expired' });
    }
    
    // Check if order total meets minimum requirement
    if (orderTotal < coupon.minOrderValue) {
      return res.status(400).json({ 
        message: `Minimum order value of ₹${coupon.minOrderValue} required for this coupon` 
      });
    }
    
    // Calculate discount
    let discountAmount = 0;
    if (coupon.discountType === 'percentage') {
      discountAmount = (orderTotal * coupon.discountValue) / 100;
    } else {
      discountAmount = coupon.discountValue;
    }
    
    // Ensure discount doesn't exceed order total
    discountAmount = Math.min(discountAmount, orderTotal);
    
    const discountedTotal = orderTotal - discountAmount;
    
    res.json({
      coupon,
      discountAmount,
      discountedTotal
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

module.exports = {
  createCoupon,
  getCoupons,
  getActiveCoupons,
  getCouponById,
  updateCoupon,
  deleteCoupon,
  applyCoupon
};