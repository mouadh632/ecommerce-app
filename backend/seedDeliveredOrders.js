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

async function seedDeliveredOrders(numOrders = 10) {
  await mongoose.connect(MONGO_URI, { useNewUrlParser: true, useUnifiedTopology: true });
  console.log('Connected to MongoDB');

  const users = await User.find({ role: 'user' });
  const deliveryUsers = await User.find({ role: 'delivery' });
  const products = await Product.find();

  console.log('Found users:', users.length);
  console.log('Found delivery users:', deliveryUsers.length);
  console.log('Found products:', products.length);

  if (users.length === 0 || products.length === 0 || deliveryUsers.length === 0) {
    console.error('Not enough users, delivery users, or products in the database. Please add some first.');
    process.exit(1);
  }

  const paymentMethods = ['Cash on Delivery', 'Credit Card', 'PayPal'];

  const orders = [];
  for (let i = 0; i < numOrders; i++) {
    // Pick a random user and delivery user
    const user = randomFromArray(users);
    const deliveryPerson = randomFromArray(deliveryUsers);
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
    // Payment method
    const paymentMethod = randomFromArray(paymentMethods);
    // Use today's date for createdAt and delivered timestamp
    const today = new Date();
    // Shipping info from user (fallback to dummy if missing)
    const shipping = {
      name: user.name || 'Test User',
      address: user.address || '123 Test St',
      email: user.email || 'test@example.com',
      phone: user.phone || '1234567890',
    };
    // Status history
    const statusHistory = [
      { status: 'Pending', timestamp: today, user: user._id },
      { status: 'Delivered', timestamp: today, user: deliveryPerson._id },
    ];
    orders.push({
      user: user._id,
      shipping,
      items: orderItems,
      total,
      paymentMethod,
      status: 'Delivered',
      statusHistory,
      deliveryPerson: deliveryPerson._id,
      createdAt: today,
    });
  }

  await Order.insertMany(orders);
  console.log(`Inserted ${orders.length} delivered orders.`);
  await mongoose.disconnect();
  console.log('Done.');
}

// Allow specifying the number of orders via command-line argument
const numOrders = parseInt(process.argv[2], 10) || 10;
seedDeliveredOrders(numOrders).catch(err => {
  console.error(err);
  process.exit(1);
}); 