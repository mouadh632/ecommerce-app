const mongoose = require('mongoose');
require('dotenv').config({ path: '../.env' });
const Product = require('../models/Product');
const Order = require('../models/Order');

async function updateProductTotalBought() {
  await mongoose.connect(process.env.MONGO_URI, { useNewUrlParser: true, useUnifiedTopology: true });
  const sales = await Order.aggregate([
    { $unwind: "$items" },
    { $group: { _id: "$items.product", totalBought: { $sum: "$items.quantity" } } }
  ]);
  for (const s of sales) {
    await Product.findByIdAndUpdate(s._id, { $set: { totalBought: s.totalBought } });
  }
  console.log('Updated totalBought for products.');
  await mongoose.disconnect();
}

updateProductTotalBought().catch(err => {
  console.error(err);
  process.exit(1);
}); 