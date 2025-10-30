const express = require('express');
const uploadController = require('../controllers/uploadController');
const { authenticate, authorizeAdmin } = require('../middlewares/auth');

const router = express.Router();

// Admin only upload route for product images
router.post('/upload-image', authenticate, authorizeAdmin, uploadController.upload, uploadController.uploadImageController);

// User avatar upload route
router.post('/upload-avatar', authenticate, uploadController.upload, uploadController.uploadImageController);

module.exports = router;