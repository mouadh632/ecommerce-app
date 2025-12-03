// backend/seedOrders.js
const mongoose = require('mongoose');
const dotenv = require('dotenv');
dotenv.config({ path: '../.env' });

const Order = require('./models/Order');
const User = require('./models/User');
const Product = require('./models/Product');

const MONGO_URI = process.env.MONGO_URI || 'mongodb://localhost:27017/ecommerce';

function randomFromArray(arr) {
  return arr[Math.floor(Math.random() * arr.length)];
}

async function seedOrders() {
  await mongoose.connect(MONGO_URI, { useNewUrlParser: true, useUnifiedTopology: true });
  console.log('Connected to MongoDB');

  const users = await User.find();
  const products = await Product.find();

  if (users.length === 0 || products.length === 0) {
    console.error('No users or products found in the database. Please add some first.');
    process.exit(1);
  }

  const paymentMethods = ['Cash on Delivery', 'Credit Card', 'PayPal'];
  const statuses = ['Pending', 'Delivered'];

  const orders = [];
  for (let i = 0; i < 15; i++) {
    // Pick a random user
    const user = randomFromArray(users);
    // Pick 1-3 random products
    const numItems = Math.floor(Math.random() * 3) + 1;
    const orderItems = [];
    let total = 0;
    for (let j = 0; j < numItems; j++) {
      const product = randomFromArray(products);
      const quantity = Math.floor(Math.random() * 3) + 1;
      orderItems.push({
        product: product._id,
        name: product.name,
        price: product.price,
        quantity,
        image: product.image || '',
      });
      total += product.price * quantity;
    }
    // Random status and payment method
    const status = randomFromArray(statuses);
    const paymentMethod = randomFromArray(paymentMethods);
    // Random date in the last 60 days
    const createdAt = new Date(Date.now() - Math.floor(Math.random() * 60 * 24 * 60 * 60 * 1000));
    // Shipping info from user (fallback to dummy if missing)
    const shipping = {
      name: user.name || 'Test User',
      address: user.address || '123 Test St',
      email: user.email || 'test@example.com',
      phone: user.phone || '1234567890',
    };
    // Status history
    const statusHistory = [
      { status: 'Pending', timestamp: createdAt, user: user._id },
    ];
    if (status === 'Delivered') {
      statusHistory.push({ status: 'Delivered', timestamp: new Date(createdAt.getTime() + 2 * 24 * 60 * 60 * 1000), user: user._id });
    }
    orders.push({
      user: user._id,
      shipping,
      items: orderItems,
      total,
      paymentMethod,
      status,
      statusHistory,
      createdAt,
    });
  }

  await Order.insertMany(orders);
  console.log(`Inserted ${orders.length} orders.`);
  await mongoose.disconnect();
  console.log('Done.');
}

seedOrders().catch(err => {
  console.error(err);
  process.exit(1);
}); 