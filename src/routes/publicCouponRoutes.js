const express = require('express');
const couponController = require('../controllers/couponController');

const router = express.Router();

// Public routes - No authentication middleware should be applied here
router.get('/active', couponController.getActiveCoupons);

module.exports = router;