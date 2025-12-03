const mongoose = require('mongoose');

const productSchema = new mongoose.Schema({
  name: { type: String, required: true },
  description: String,
  price: { type: Number, required: true },
  image: String,
  category: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Category',
    required: true
  },
  stock: Number,
  quantity: { type: Number, default: 0 },
  notifiedLowStock: { type: Boolean, default: false },
  notifiedOutOfStock: { type: Boolean, default: false },
  imageData: { type: Buffer },
  imageType: { type: String },
  cost: { type: Number, required: false },
});

module.exports = mongoose.model('Product', productSchema);
