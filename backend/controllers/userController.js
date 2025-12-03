const User = require('../models/User');
const crypto = require('crypto');
const sendEmail = require('../utils/sendEmail');

exports.getAllUsers = async (req, res, next) => {
  try {
    const users = await User.find();
    res.json(users);
  } catch (err) {
    next(err);
  }
};

exports.deleteUser = async (req, res, next) => {
  try {
    await User.findByIdAndDelete(req.params.id);
    res.json({ message: 'User deleted' });
  } catch (err) {
    next(err);
  }
};

exports.createUser = async (req, res, next) => {
  try {
    const { name, email, role } = req.body;
    if (!name || !email) {
      return res.status(400).json({ message: 'Name and email are required.' });
    }
    
    const existing = await User.findOne({ email });
    if (existing) {
      return res.status(400).json({ message: 'Email already exists.' });
    }

    // Generate verification token
    const verificationToken = crypto.randomBytes(32).toString('hex');
    const verificationTokenExpires = new Date(Date.now() + 24 * 60 * 60 * 1000); // 24 hours

    // Generate temporary password
    const temporaryPassword = crypto.randomBytes(8).toString('hex');
    const bcrypt = require('bcryptjs');
    const hashedPassword = await bcrypt.hash(temporaryPassword, 10);

    // Create user with verification token and temporary password
    const user = await User.create({ 
      name, 
      email, 
      password: hashedPassword, 
      role: role || 'user',
      verificationToken,
      verificationTokenExpires,
      temporaryPassword,
      adminCreated: true,
      emailVerified: false,
      passwordChanged: false
    });

    // Send verification email
    const verificationUrl = `${process.env.FRONTEND_URL || 'http://localhost:3000'}/verify-admin-user/${verificationToken}`;
    
    const verificationEmailHtml = `
      <h2>Welcome to Our E-commerce Platform!</h2>
      <p>Hello ${name},</p>
      <p>An administrator has created an account for you. Please click the link below to verify your email address:</p>
      <p><a href="${verificationUrl}" style="background-color: #007bff; color: white; padding: 10px 20px; text-decoration: none; border-radius: 5px;">Verify Email</a></p>
      <p>This link will expire in 24 hours.</p>
      <p>If you didn't expect this email, please ignore it.</p>
      <p>Best regards,<br>Your E-commerce Team</p>
    `;

    await sendEmail({
      to: email,
      subject: 'Verify Your Email - E-commerce Platform',
      html: verificationEmailHtml
    });

    const userObj = user.toObject();
    delete userObj.password;
    delete userObj.temporaryPassword;
    delete userObj.verificationToken;
    
    res.status(201).json({
      ...userObj,
      message: 'User created successfully. Verification email sent.'
    });
  } catch (err) {
    next(err);
  }
};

exports.updateUser = async (req, res, next) => {
  try {
    const { name, email, role, password } = req.body;
    const updateData = { name, email, role };
    if (password) {
      const bcrypt = require('bcryptjs');
      updateData.password = await bcrypt.hash(password, 10);
    }
    const user = await User.findByIdAndUpdate(req.params.id, updateData, { new: true });
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }
    const userObj = user.toObject();
    delete userObj.password;
    res.json(userObj);
  } catch (err) {
    next(err);
  }
};

exports.verifyAdminUser = async (req, res, next) => {
  try {
    const { token } = req.params;
    
    const user = await User.findOne({
      verificationToken: token,
      verificationTokenExpires: { $gt: Date.now() },
      adminCreated: true
    });

    if (!user) {
      return res.status(400).json({ message: 'Invalid or expired verification token.' });
    }

    // Mark email as verified
    user.emailVerified = true;
    user.verificationToken = undefined;
    user.verificationTokenExpires = undefined;
    user.passwordChanged = false; // Ensure this remains false for first login
    await user.save();

    // Send password email
    const passwordEmailHtml = `
      <h2>Your Account is Ready!</h2>
      <p>Hello ${user.name},</p>
      <p>Your email has been verified successfully. Here are your login credentials:</p>
      <div style="background-color: #f8f9fa; padding: 15px; border-radius: 5px; margin: 20px 0;">
        <p><strong>Email:</strong> ${user.email}</p>
        <p><strong>Temporary Password:</strong> ${user.temporaryPassword}</p>
      </div>
      <p><strong>Important:</strong> Please change your password after your first login for security.</p>
      <p>You can now log in to your account at: <a href="${process.env.FRONTEND_URL || 'http://localhost:3000'}/login">Login Page</a></p>
      <p>Best regards,<br>Your E-commerce Team</p>
    `;

    await sendEmail({
      to: user.email,
      subject: 'Your Login Credentials - E-commerce Platform',
      html: passwordEmailHtml
    });

    // Clear temporary password after sending email
    user.temporaryPassword = undefined;
    await user.save();

    res.json({ message: 'Email verified successfully. Login credentials sent to your email.' });
  } catch (err) {
    next(err);
  }
};
