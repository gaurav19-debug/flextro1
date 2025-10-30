const express = require('express');
const userController = require('../controllers/userController');
const { authenticate, authorizeAdmin } = require('../middlewares/auth');

const router = express.Router();

// Admin routes
router.get('/', authenticate, authorizeAdmin, userController.getAllUsers);
router.get('/:id', authenticate, authorizeAdmin, userController.getUserById);
router.put('/:id', authenticate, authorizeAdmin, userController.updateUser);
router.patch('/:id/toggle-block', authenticate, authorizeAdmin, userController.toggleUserBlock);

module.exports = router;