const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
require('dotenv').config();
const User = require('./models/User');
require('./db');

async function createVerifiedUsers() {
  const users = [];
  for (let i = 1; i <= 10; i++) {
    users.push({
      name: `Test User ${i}`,
      email: `testuser${i}@example.com`,
      password: await bcrypt.hash('Password123!', 10),
      role: 'user',
      emailVerified: true
    });
  }
  try {
    await User.insertMany(users);
    console.log('10 verified users created!');
  } catch (err) {
    console.error('Error creating users:', err);
  } finally {
    mongoose.connection.close();
  }
}

createVerifiedUsers(); 