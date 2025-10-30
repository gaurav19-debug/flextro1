const express = require('express');
const dashboardController = require('../controllers/dashboardController');
const { authenticate, authorizeAdmin } = require('../middlewares/auth');

const router = express.Router();

// Admin only routes
router.get('/stats', authenticate, authorizeAdmin, dashboardController.getDashboardStats);
router.get('/sales', authenticate, authorizeAdmin, dashboardController.getSalesData);
router.get('/products', authenticate, authorizeAdmin, dashboardController.getProductData);
router.get('/recent-orders', authenticate, authorizeAdmin, dashboardController.getRecentOrders);

module.exports = router;