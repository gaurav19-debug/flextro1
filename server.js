const express = require('express');
const dotenv = require('dotenv');
const mongoose = require('mongoose');
const cors = require('cors');
 

// Load environment variables
dotenv.config();

const app = express();
const PORT = process.env.PORT || 4000;

// Middleware
app.use(cors());
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// Database connection
mongoose.connect(process.env.MONGO_URI, {
  useNewUrlParser: true,
  useUnifiedTopology: true,
})
.then(() => console.log('MongoDB connected successfully'))
.catch((err) => console.error('MongoDB connection error:', err));

// Routes
app.get('/', (req, res) => {
  res.json({ message: 'Peanut Butter E-commerce API' });
});

// Test route to check if there's any global middleware
app.get('/api/test', (req, res) => {
  res.json({ message: 'Test route working' });
});

 

// API Routes - Keep coupons route in a clean position
app.use('/api/auth', require('./src/routes/authRoutes'));
app.use('/api/password', require('./src/routes/passwordRoutes'));
app.use('/api/products', require('./src/routes/productRoutes'));
app.use('/api/orders', require('./src/routes/orderRoutes'));
app.use('/api/payments', require('./src/routes/paymentRoutes'));
app.use('/api/admin', require('./src/routes/uploadRoutes'));
app.use('/api/admin/users', require('./src/routes/userRoutes'));
app.use('/api/admin/products', require('./src/routes/productRoutes'));
app.use('/api/admin/dashboard', require('./src/routes/dashboardRoutes'));
// Use the new public coupon routes
app.use('/api/public-coupons', require('./src/routes/publicCouponRoutes'));
// Keep the original coupon routes for admin functions
app.use('/api/coupons', require('./src/routes/couponRoutes'));
app.use('/api/test', require('./src/routes/testRoutes'));

// Error handling middleware
app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).json({ message: 'Something went wrong!' });
});

app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});