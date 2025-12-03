const express = require('express');
const { getAll, create, remove, getOne, getProductSales, getProductProfit } = require('../controllers/productController');
const { protect, admin } = require('../middleware/auth');
const multer = require('multer');
const path = require('path');
const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    cb(null, path.join(__dirname, '..', 'uploads'));
  },
  filename: function (req, file, cb) {
    const ext = path.extname(file.originalname);
    cb(null, Date.now() + ext);
  }
});
const upload = multer({
  storage,
  limits: { fileSize: 5 * 1024 * 1024 }, // 5MB limit
  fileFilter: (req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    if (ext === '.jpg' || ext === '.jpeg' || ext === '.png' || ext === '.gif') {
      cb(null, true);
    } else {
      cb(new Error('Only images are allowed'));
    }
  },
});
const memoryStorage = multer.memoryStorage();
const memoryUpload = multer({
  storage: memoryStorage,
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    if (ext === '.jpg' || ext === '.jpeg' || ext === '.png' || ext === '.gif') {
      cb(null, true);
    } else {
      cb(new Error('Only images are allowed'));
    }
  },
});
const rateLimit = require('express-rate-limit');
const imageLimiter = rateLimit({
  windowMs: 60 * 1000, // 1 minute
  max: 200, // limit each IP to 200 requests per minute
  message: 'Too many image requests, please slow down.'
});
const router = express.Router();
const Product = require('../models/Product');
const fs = require('fs');

// Bulk update route should come before any route with :id
router.put('/bulk-update', protect, admin, require('../controllers/productController').bulkUpdateProducts);

// GET is public
router.get('/', getAll);
router.get('/sales', protect, admin, getProductSales);
router.get('/profit', protect, admin, getProductProfit);
router.get('/:id', getOne);
// Only POST and DELETE are protected
router.post(
  '/',
  protect,
  admin,
  (req, res, next) => {
    memoryUpload.single('image')(req, res, function (err) {
      if (err) {
        console.error('Multer error:', err);
        return res.status(400).json({ message: err.message });
      }
      next();
    });
  },
  create
);
router.delete('/:id', protect, admin, remove);
router.put(
  '/:id',
  protect,
  admin,
  (req, res, next) => {
    memoryUpload.single('image')(req, res, function (err) {
      if (err) {
        console.error('Multer error:', err);
        return res.status(400).json({ message: err.message });
      }
      next();
    });
  },
  require('../controllers/productController').update
);

// Serve product image as blob
router.get('/:id/image', async (req, res) => {
  try {
    const product = await Product.findById(req.params.id);
    if (!product) return res.status(404).send('Product not found');

    // Serve from MongoDB buffer
    if (product.imageData && product.imageType) {
      res.set('Content-Type', product.imageType);
      return res.end(product.imageData); // Use end() for Buffer
    }

    // Serve from disk as a stream
    if (product.image) {
      const imgPath = product.image.startsWith('/uploads/')
        ? path.join(__dirname, '../uploads', product.image.replace('/uploads/', ''))
        : path.join(__dirname, '../uploads', product.image);
      if (fs.existsSync(imgPath)) {
        const stream = fs.createReadStream(imgPath);
        stream.on('open', () => {
          res.set('Content-Type', 'image/jpeg'); // Optionally detect type
          stream.pipe(res);
        });
        stream.on('error', (err) => {
          console.error('Stream error:', err);
          res.status(404).end();
        });
        return;
      }
    }

    res.status(404).send('Image not found');
  } catch (err) {
    console.error('Image endpoint error:', err);
    res.status(500).send('Server error');
  }
});

module.exports = router;
