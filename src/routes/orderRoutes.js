const express = require('express');
const orderController = require('../controllers/orderController');
const { authenticate, authorizeAdmin } = require('../middlewares/auth');

const router = express.Router();

// User routes
router.post('/', authenticate, orderController.createOrder);
router.get('/my-orders', authenticate, orderController.getUserOrders);
router.get('/:id', authenticate, orderController.getOrderById);

// Admin routes
router.get('/', authenticate, authorizeAdmin, orderController.getAllOrders);
router.patch('/:id/status', authenticate, authorizeAdmin, orderController.updateOrderStatus);

module.exports = router;