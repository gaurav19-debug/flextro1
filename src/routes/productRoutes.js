const express = require('express');
const productController = require('../controllers/productController');
const { authenticate, authorizeAdmin } = require('../middlewares/auth');

const router = express.Router();

// Public routes
router.get('/', productController.getProducts);
router.get('/:slug', productController.getProductBySlug);

// Admin routes
router.get('/', authenticate, authorizeAdmin, productController.getProducts); // Admin can see all products
router.get('/:id', authenticate, authorizeAdmin, productController.getProductById); // Admin can get product by ID
router.post('/', authenticate, authorizeAdmin, productController.createProduct);
router.put('/:id', authenticate, authorizeAdmin, productController.updateProduct);
router.delete('/:id', authenticate, authorizeAdmin, productController.deleteProduct);

module.exports = router;