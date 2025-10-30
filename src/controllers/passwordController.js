const User = require('../models/User');
const { sendOTPEmail } = require('../utils/email');

// Request password reset (send OTP)
const requestPasswordReset = async (req, res) => {
  try {
    const { email } = req.body;
    
    // Check if user exists
    const user = await User.findOne({ email });
    if (!user) {
      // For security reasons, we don't reveal if the email exists
      return res.json({ message: 'If your email is registered, you will receive an OTP shortly.' });
    }
    
    // Generate OTP
    const otp = user.generateOTP();
    await user.save();
    
    // Send OTP via email
    const emailResult = await sendOTPEmail(email, otp);
    
    if (emailResult.success) {
      res.json({ message: 'OTP sent to your email address.' });
    } else {
      res.status(500).json({ message: 'Failed to send OTP. Please try again.' });
    }
  } catch (error) {
    console.error('Error in requestPasswordReset:', error);
    res.status(500).json({ message: 'Server error. Please try again later.' });
  }
};

// Verify OTP
const verifyOTP = async (req, res) => {
  try {
    const { email, otp } = req.body;
    
    // Find user by email
    const user = await User.findOne({ email });
    if (!user) {
      return res.status(400).json({ message: 'Invalid request.' });
    }
    
    // Verify OTP
    if (!user.verifyOTP(otp)) {
      return res.status(400).json({ message: 'Invalid or expired OTP.' });
    }
    
    // OTP is valid, clear it and allow password reset
    user.clearOTP();
    await user.save();
    
    res.json({ message: 'OTP verified successfully. You can now reset your password.' });
  } catch (error) {
    console.error('Error in verifyOTP:', error);
    res.status(500).json({ message: 'Server error. Please try again later.' });
  }
};

// Reset password
const resetPassword = async (req, res) => {
  try {
    const { email, password, confirmPassword } = req.body;
    
    // Check if passwords match
    if (password !== confirmPassword) {
      return res.status(400).json({ message: 'Passwords do not match.' });
    }
    
    // Validate password strength
    if (password.length < 6) {
      return res.status(400).json({ message: 'Password must be at least 6 characters long.' });
    }
    
    // Find user by email
    const user = await User.findOne({ email });
    if (!user) {
      return res.status(400).json({ message: 'Invalid request.' });
    }
    
    // Update password
    user.passwordHash = password;
    await user.save();
    
    res.json({ message: 'Password reset successfully.' });
  } catch (error) {
    console.error('Error in resetPassword:', error);
    res.status(500).json({ message: 'Server error. Please try again later.' });
  }
};

module.exports = {
  requestPasswordReset,
  verifyOTP,
  resetPassword
};