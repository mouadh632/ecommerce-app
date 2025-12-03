const mongoose = require('mongoose');
const bcrypt = require('bcrypt');

// Connect to MongoDB
mongoose.connect('mongodb://localhost:27017/ecommerce', {
  useNewUrlParser: true,
  useUnifiedTopology: true,
})
.then(() => console.log("MongoDB connected"))
.catch(err => console.error("Connection error", err));

// Define User Schema
const userSchema = new mongoose.Schema({
  name: String,
  email: String,
  password: String,
  role: {
    type: String,
    default: "user"
  }
});

// Create model
const User = mongoose.model('User', userSchema);

// Create admin
async function createAdmin() {
  const hashedPassword = await bcrypt.hash('admin123', 10); // change the password

  const admin = new User({
    name: 'admin',
    email: 'admin@example.com',
    password: hashedPassword,
    role: 'admin'
  });

  await admin.save();
  console.log("Admin user created");
  mongoose.disconnect();
}

createAdmin();
