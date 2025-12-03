const User = require('../models/User');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const crypto = require('crypto');
const sendEmail = require('../utils/sendEmail');

exports.register = async (req, res) => {
  const { name, email, password, role } = req.body;
  try {
    if (!/^[^@]+@[^@]+\.[^@]+$/.test(email)) {
      return res.status(400).json({ message: 'Invalid email format.' });
    }
    let user = await User.findOne({ email });
    if (user && user.emailVerified) {
      return res.status(400).json({ message: 'User already exists' });
    }

    const hashedPassword = await bcrypt.hash(password, 10);
    // Generate 6-digit verification code
    const verificationCode = Math.floor(100000 + Math.random() * 900000).toString();
    const verificationTokenExpires = Date.now() + 60 * 60 * 1000; // 1 hour

    if (user) {
      // Update unverified user
      user.name = name;
      user.password = hashedPassword;
      user.role = role || 'user';
      user.verificationCode = verificationCode;
      user.verificationTokenExpires = verificationTokenExpires;
      await user.save();
    } else {
      // Create new user
      user = await User.create({
      name,
      email,
      password: hashedPassword,
      role: role || 'user',
        emailVerified: false,
        verificationCode,
        verificationTokenExpires,
      });
    }

    // Send verification code email
    await sendEmail({
      to: user.email,
      subject: 'Your verification code',
      html: `<p>Welcome, ${user.name}!</p><p>Your verification code is:</p><h2>${verificationCode}</h2><p>This code will expire in 1 hour.</p>`
    });

    res.status(201).json({
      message: 'Registration successful. Please check your email for the verification code.',
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
};

exports.login = async (req, res) => {
  const { email, password } = req.body;
  console.log('Login attempt:', email, password);

  try {
    const user = await User.findOne({ email });
    console.log('User found:', user);
    if (!user) return res.status(401).json({ message: 'Email not found' });

    const isMatch = await bcrypt.compare(password, user.password);
    console.log('Password match:', isMatch);
    if (!isMatch) return res.status(401).json({ message: 'Invalid password' });

    if (!user.emailVerified) {
      return res.status(401).json({ message: 'Please verify your email before logging in.' });
    }

    const token = jwt.sign(
      { id: user._id, email: user.email, role: user.role },
      process.env.JWT_SECRET,
      { expiresIn: '1d' }
    );

    // Check if user needs to change password (admin-created users who haven't changed password yet)
    const needsPasswordChange = user.adminCreated && !user.passwordChanged;

    res.status(200).json({
      token,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
      },
      needsPasswordChange,
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
};

// POST /api/auth/verify-code
exports.verifyCode = async (req, res) => {
  const { email, code } = req.body;
  try {
    const user = await User.findOne({ email, verificationCode: code });
    if (!user) return res.status(400).json({ message: 'Invalid code or email.' });
    if (user.emailVerified) return res.json({ message: 'Email already verified.' });
    if (!user.verificationTokenExpires || user.verificationTokenExpires < Date.now()) {
      return res.status(400).json({ message: 'Verification code has expired.' });
    }
    user.emailVerified = true;
    user.verificationCode = undefined;
    user.verificationTokenExpires = undefined;
    await user.save();
    res.json({ message: 'Email verified successfully. You can now log in.' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
};

// POST /api/auth/resend-code
exports.resendCode = async (req, res) => {
  const { email } = req.body;
  try {
    const user = await User.findOne({ email });
    if (!user) return res.status(400).json({ message: 'User not found.' });
    if (user.emailVerified) return res.status(400).json({ message: 'Email already verified.' });
    // Generate new code
    const verificationCode = Math.floor(100000 + Math.random() * 900000).toString();
    const verificationTokenExpires = Date.now() + 60 * 60 * 1000; // 1 hour
    user.verificationCode = verificationCode;
    user.verificationTokenExpires = verificationTokenExpires;
    await user.save();
    await sendEmail({
      to: user.email,
      subject: 'Your new verification code',
      html: `<p>Your new verification code is:</p><h2>${verificationCode}</h2><p>This code will expire in 1 hour.</p>`
    });
    res.json({ message: 'A new verification code has been sent to your email.' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
};

// POST /api/auth/request-reset
exports.requestReset = async (req, res) => {
  const { email } = req.body;
  try {
    const user = await User.findOne({ email });
    if (!user) return res.status(400).json({ message: 'User not found.' });
    // Generate reset code
    const resetCode = Math.floor(100000 + Math.random() * 900000).toString();
    const resetCodeExpires = Date.now() + 60 * 60 * 1000; // 1 hour
    user.resetCode = resetCode;
    user.resetCodeExpires = resetCodeExpires;
    await user.save();
    await sendEmail({
      to: user.email,
      subject: 'Your password reset code',
      html: `<p>Your password reset code is:</p><h2>${resetCode}</h2><p>This code will expire in 1 hour.</p>`
    });
    res.json({ message: 'A password reset code has been sent to your email.' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
};

// POST /api/auth/reset-password
exports.resetPassword = async (req, res) => {
  const { email, code, newPassword } = req.body;
  try {
    const user = await User.findOne({ email, resetCode: code });
    if (!user) return res.status(400).json({ message: 'Invalid code or email.' });
    if (!user.resetCodeExpires || user.resetCodeExpires < Date.now()) {
      return res.status(400).json({ message: 'Reset code has expired.' });
    }
    user.password = await bcrypt.hash(newPassword, 10);
    user.resetCode = undefined;
    user.resetCodeExpires = undefined;
    await user.save();
    res.json({ message: 'Password reset successful. You can now log in.' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
};

// POST /api/auth/change-password
exports.changePassword = async (req, res) => {
  const { currentPassword, newPassword } = req.body;
  const userId = req.user.id;

  try {
    const user = await User.findById(userId);
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    // Verify current password
    const isMatch = await bcrypt.compare(currentPassword, user.password);
    if (!isMatch) {
      return res.status(400).json({ message: 'Current password is incorrect' });
    }

    // Hash new password
    const hashedNewPassword = await bcrypt.hash(newPassword, 10);
    
    // Update password and mark as changed
    user.password = hashedNewPassword;
    user.passwordChanged = true;
    await user.save();

    res.json({ message: 'Password changed successfully' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
};
