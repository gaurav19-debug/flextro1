const User = require('../models/User');

// Get all users (admin only)
const getAllUsers = async (req, res) => {
  try {
    const { role, status, page = 1, limit = 10 } = req.query;
    
    const filter = {};
    
    // Filter by role
    if (role === 'admin') {
      filter.isAdmin = true;
    } else if (role === 'customer') {
      filter.isAdmin = false;
    }
    
    // Filter by status
    if (status === 'blocked') {
      filter.isBlocked = true;
    } else if (status === 'active') {
      filter.isBlocked = false;
    }
    
    // Exclude admin users from customer list
    if (role !== 'admin' && role !== 'customer') {
      // Don't filter by isAdmin if not specified
    }
    
    const skip = (page - 1) * limit;
    
    const users = await User.find(filter)
      .select('-passwordHash') // Don't return password hashes
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(Number(limit));
      
    const total = await User.countDocuments(filter);
    
    res.json({
      users,
      totalPages: Math.ceil(total / limit),
      currentPage: Number(page),
      total
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// Get user by ID (admin only)
const getUserById = async (req, res) => {
  try {
    const { id } = req.params;
    
    const user = await User.findById(id).select('-passwordHash');
    
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }
    
    res.json(user);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// Update user (admin only)
const updateUser = async (req, res) => {
  try {
    const { id } = req.params;
    const updateData = req.body;
    
    // Prevent updating sensitive fields
    delete updateData.passwordHash;
    delete updateData.email; // Email should not be changed by admin
    
    const user = await User.findByIdAndUpdate(
      id,
      updateData,
      { new: true, runValidators: true }
    ).select('-passwordHash');
    
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }
    
    res.json(user);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// Block/unblock user (admin only)
const toggleUserBlock = async (req, res) => {
  try {
    const { id } = req.params;
    
    const user = await User.findById(id);
    
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }
    
    // Prevent admin from blocking themselves
    if (user._id.toString() === req.user._id.toString() && user.isAdmin) {
      return res.status(400).json({ message: 'You cannot block yourself' });
    }
    
    // Prevent admin from blocking other admins
    if (user.isAdmin && req.user._id.toString() !== user._id.toString()) {
      return res.status(403).json({ message: 'You cannot block other admins' });
    }
    
    user.isBlocked = !user.isBlocked;
    await user.save();
    
    res.json({
      message: user.isBlocked ? 'User blocked successfully' : 'User unblocked successfully',
      user: {
        _id: user._id,
        name: user.name,
        email: user.email,
        isAdmin: user.isAdmin,
        isBlocked: user.isBlocked
      }
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

module.exports = {
  getAllUsers,
  getUserById,
  updateUser,
  toggleUserBlock
};