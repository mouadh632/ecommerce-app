console.log('SERVER DIR:', __dirname);
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const cookieParser = require('cookie-parser');
const rateLimit = require('express-rate-limit');
const mongoSanitize = require('express-mongo-sanitize');
const xss = require('xss-clean');
const hpp = require('hpp');
const multer = require('multer');
const path = require('path');
require('dotenv').config();
require('./db'); // MongoDB connection


// Route imports
const authRoutes = require('./routes/auth');
const productRoutes = require('./routes/productRoutes');
const userRoutes = require('./routes/userRoutes');
const orderRoutes = require('./routes/orderRoutes');
const categoryRoutes = require('./routes/categoryRoutes');
const globalErrorHandler = require('./controllers/errorController');

const app = express();

// ✅ Multer configuration for image uploads
const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    cb(null, path.join(__dirname, 'uploads')); // Store in /backend/uploads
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
    if (['.jpg', '.jpeg', '.png', '.gif'].includes(ext)) {
      cb(null, true);
    } else {
      cb(new Error('Only images are allowed'));
    }
  },
});

// ✅ Security & Middleware
app.use(helmet());
app.use(cors({ origin: 'http://localhost:3000', credentials: true }));
app.use(express.json());
app.use(cookieParser());
app.use(morgan('dev'));
app.use(mongoSanitize());
app.use(xss());
app.use(hpp());

// ✅ Allow cross-origin image embedding for /uploads
app.use('/uploads', (req, res, next) => {
  res.setHeader('Cross-Origin-Resource-Policy', 'cross-origin');
  res.setHeader('Cross-Origin-Opener-Policy', 'unsafe-none');
  next();
});
// ✅ Serve uploaded images (no CORS headers)
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

// ✅ API Routes
app.use('/api/auth', authRoutes);
app.use('/api/products', productRoutes);

// ✅ Rate limiting for /api routes (after /api/products to exclude image endpoint)
const isDev = process.env.NODE_ENV !== 'production';
app.use('/api', rateLimit({
  max: isDev ? 5000 : 1000, // much higher for dev and prod
  windowMs: 60 * 60 * 1000,
  message: 'Too many requests from this IP, try again in an hour!',
}));

// ✅ API Routes
app.use('/api/users', userRoutes);
app.use('/api/orders', orderRoutes);
app.use('/api/categories', categoryRoutes);

// ✅ Test upload route (optional for testing)
app.post('/test-upload', upload.single('image'), (req, res) => {
  if (req.file) {
    res.json({ message: 'Image uploaded', file: `/uploads/${req.file.filename}` });
  } else {
    res.status(400).json({ message: 'No file uploaded' });
  }
});

// ✅ 404 handler
app.all('*', (req, res) => {
  res.status(404).json({ message: `Can't find ${req.originalUrl} on this server.` });
});

// ✅ Global error handler
app.use(globalErrorHandler);

// ✅ Start server
const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
  console.log(`✅ Server running on http://localhost:${PORT}`);
});
