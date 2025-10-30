const express = require('express');
const couponController = require('../controllers/couponController');
const { authenticate, authorizeAdmin } = require('../middlewares/auth');

const router = express.Router();

// Admin routes
router.post('/', authenticate, authorizeAdmin, couponController.createCoupon);
router.get('/', authenticate, authorizeAdmin, couponController.getCoupons);
router.get('/:id', authenticate, authorizeAdmin, couponController.getCouponById);
router.put('/:id', authenticate, authorizeAdmin, couponController.updateCoupon);
router.delete('/:id', authenticate, authorizeAdmin, couponController.deleteCoupon);

// Public routes - No authentication middleware should be applied here
router.get('/active', couponController.getActiveCoupons);

// User route to apply coupon
router.post('/apply', authenticate, couponController.applyCoupon);

module.exports = router;