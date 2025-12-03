const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const userSchema = new mongoose.Schema({
  name: { type: String, required: true },
  email: { type: String, required: true, unique: true },
  password: { type: String, required: true },
  role: { type: String, enum: ['user', 'admin', 'delivery'], default: 'user' },
  emailVerified: { type: Boolean, default: false },
  verificationCode: { type: String },
  verificationTokenExpires: { type: Date },
  imageType: { type: String },
  resetCode: { type: String },
  resetCodeExpires: { type: Date },
  // New fields for admin-created user verification
  verificationToken: { type: String },
  adminCreated: { type: Boolean, default: false },
  temporaryPassword: { type: String },
  passwordChanged: { type: Boolean, default: false },
});

// Removed pre-save hook to avoid double hashing

module.exports = mongoose.model('User', userSchema);
