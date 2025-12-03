const Product = require('../models/Product');
const Order = require('../models/Order');

// GET /api/products - Retrieve all products
exports.getAll = async (req, res, next) => {
  console.log('GET /api/products called');
  try {
    const products = await Product.find().populate('category');
    res.json(products);
  } catch (err) {
    next(err);
  }
};

// POST /api/products - Create a new product with image
exports.create = async (req, res, next) => {
  try {
    console.log('req.file:', req.file);
    let productData = req.body;

    if (req.file) {
      productData.imageData = req.file.buffer;
      productData.imageType = req.file.mimetype;
      // Optionally, remove productData.image if present
      delete productData.image;
    }

    const product = await Product.create(productData);
    res.status(201).json(product);
  } catch (err) {
    console.error('Erreur dans Product.create :', err.message);
    next(err);
  }
};

// DELETE /api/products/:id - Remove a product
exports.remove = async (req, res, next) => {
  try {
    await Product.findByIdAndDelete(req.params.id);
    res.json({ message: 'Product deleted' });
  } catch (err) {
    next(err);
  }
};

// GET /api/products/:id - Retrieve a single product by ID
exports.getOne = async (req, res, next) => {
  try {
    const product = await Product.findById(req.params.id).populate('category');
    if (!product) {
      return res.status(404).json({ message: 'Product not found' });
    }
    res.json(product);
  } catch (err) {
    next(err);
  }
};

// PUT /api/products/:id - Update a product
exports.update = async (req, res, next) => {
  try {
    console.log('req.file:', req.file);
    let updateData = req.body;
    if (updateData.price !== undefined) updateData.price = Number(updateData.price);
    if (updateData.stock !== undefined) updateData.stock = Number(updateData.stock);
    if (updateData.cost !== undefined) updateData.cost = Number(updateData.cost);
    if (req.file) {
      updateData.imageData = req.file.buffer;
      updateData.imageType = req.file.mimetype;
      delete updateData.image;
    }
    const product = await Product.findByIdAndUpdate(req.params.id, updateData, { new: true });
    if (!product) {
      return res.status(404).json({ message: 'Product not found' });
    }
    res.json(product);
  } catch (err) {
    next(err);
  }
};

exports.bulkUpdateProducts = async (req, res, next) => {
  try {
    const { categoryId, priceChangeType, priceValue, stockChangeType, stockValue } = req.body;
    if (!categoryId) {
      return res.status(400).json({ message: 'Category is required.' });
    }
    const update = {};
    if (priceChangeType && priceValue !== undefined) {
      if (priceChangeType === 'percent') {
        update.$mul = { price: 1 + priceValue / 100 };
      } else if (priceChangeType === 'set') {
        update.price = priceValue;
      }
    }
    if (stockChangeType && stockValue !== undefined) {
      if (stockChangeType === 'add') {
        update.$inc = { ...(update.$inc || {}), stock: stockValue };
      } else if (stockChangeType === 'set') {
        update.stock = stockValue;
      }
    }
    if (Object.keys(update).length === 0) {
      return res.status(400).json({ message: 'No update specified.' });
    }
    const result = await Product.updateMany(
      { category: categoryId },
      update
    );
    res.json({ message: 'Products updated', modifiedCount: result.modifiedCount });
  } catch (err) {
    next(err);
  }
};

// GET /api/products/sales - Get total bought count for each product
exports.getProductSales = async (req, res, next) => {
  try {
    const sales = await Order.aggregate([
      { $unwind: "$items" },
      { $group: { _id: "$items.product", totalBought: { $sum: "$items.quantity" } } },
      { $sort: { totalBought: -1 } }
    ]);
    // Join with product info
    const products = await Product.find();
    const salesMap = {};
    sales.forEach(s => { salesMap[s._id.toString()] = s.totalBought; });
    const result = products.map(p => ({
      _id: p._id,
      name: p.name,
      totalBought: salesMap[p._id.toString()] || 0
    }));
    res.json(result);
  } catch (err) {
    next(err);
  }
};

// GET /api/products/profit - Get profit analytics for each product
exports.getProductProfit = async (req, res, next) => {
  try {
    const sales = await Order.aggregate([
      { $unwind: "$items" },
      { $group: { _id: "$items.product", totalBought: { $sum: "$items.quantity" } } }
    ]);
    const salesMap = {};
    sales.forEach(s => { salesMap[s._id.toString()] = s.totalBought; });
    const products = await Product.find();
    const result = products.map(p => {
      const totalBought = salesMap[p._id.toString()] || 0;
      const cost = p.cost || 0;
      const price = p.price || 0;
      const profit = (price - cost) * totalBought;
      return {
        _id: p._id,
        name: p.name,
        cost,
        price,
        totalBought,
        profit
      };
    });
    res.json(result);
  } catch (err) {
    next(err);
  }
};
