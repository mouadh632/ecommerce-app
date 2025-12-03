const fs = require('fs');
const path = require('path');
const mongoose = require('mongoose');
const Product = require('./models/Product');

// Update this to your MongoDB connection string if needed
const MONGO_URI = process.env.MONGO_URI || 'mongodb://localhost:27017/your-db-name';

mongoose.connect(MONGO_URI, { useNewUrlParser: true, useUnifiedTopology: true });

const uploadsDir = path.join(__dirname, 'uploads');
const placeholderPath = path.join(uploadsDir, 'placeholder.jpg'); // Make sure this file exists

async function checkAndFixImages() {
  const products = await Product.find({});
  let missing = [];
  for (const product of products) {
    if (product.image) {
      const imgFile = product.image.startsWith('/uploads/')
        ? product.image.replace('/uploads/', '')
        : product.image;
      const imgPath = path.join(uploadsDir, imgFile);
      if (!fs.existsSync(imgPath)) {
        missing.push({ name: product.name, image: product.image, imgPath });
        // Copy placeholder
        try {
          fs.copyFileSync(placeholderPath, imgPath);
          console.log(`Copied placeholder for: ${product.name} (${imgFile})`);
        } catch (err) {
          console.error(`Failed to copy placeholder for ${product.name}:`, err.message);
        }
      }
    }
  }
  if (missing.length === 0) {
    console.log('All product images are present.');
  } else {
    console.log('Missing images fixed for the following products:');
    missing.forEach(p => console.log(`- ${p.name}: ${p.image}`));
  }
  mongoose.disconnect();
}

checkAndFixImages(); 