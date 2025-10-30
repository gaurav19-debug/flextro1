const mongoose = require('mongoose');
const dotenv = require('dotenv');
const User = require('./src/models/User');

// Load environment variables
dotenv.config();

// Connect to database
mongoose.connect(process.env.MONGO_URI, {
  useNewUrlParser: true,
  useUnifiedTopology: true,
})
.then(async () => {
  
  
  // Check if admin user already exists
  const existingAdmin = await User.findOne({ email: 'admin@example.com' });
  
  if (existingAdmin) {
    process.exit(0);
  }
  
  // Create admin user
  const adminUser = new User({
    name: 'Admin User',
    email: 'admin@example.com',
    passwordHash: 'admin123', // This will be hashed automatically
    phone: '9876543210',
    isAdmin: true
  });
  
  await adminUser.save();
  process.exit(0);
})
.catch((err) => {
  console.error('Database connection error:', err);
  process.exit(1);
});