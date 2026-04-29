const express = require('express');
const cors = require('cors');
const jwt = require('jsonwebtoken');
const { products } = require('./data');

const app = express();
app.use(cors());
app.use(express.json());

const PORT = 5000;
const JWT_SECRET = 'supersecretkey123'; // Hardcoded for demo purposes

// In-memory databases
const users = [];
const orders = [];

// Helper middleware for JWT authentication
const authMiddleware = (req, res, next) => {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ message: 'No token, authorization denied' });
  }

  const token = authHeader.split(' ')[1];
  try {
    const decoded = jwt.verify(token, JWT_SECRET);
    req.user = decoded;
    next();
  } catch (err) {
    res.status(401).json({ message: 'Token is not valid' });
  }
};

// ==========================================
// Product Routes
// ==========================================

// Get all products
app.get('/api/products', (req, res) => {
  res.json(products);
});

// Get single product by id
app.get('/api/products/:id', (req, res) => {
  const product = products.find(p => p._id === req.params.id);
  if (product) {
    res.json(product);
  } else {
    res.status(404).json({ message: 'Product not found' });
  }
});

// ==========================================
// User Routes (Auth)
// ==========================================

// Register
app.post('/api/users/register', (req, res) => {
  const { name, email, password } = req.body;
  if (!name || !email || !password) {
    return res.status(400).json({ message: 'Please provide all required fields' });
  }

  const existingUser = users.find(u => u.email === email);
  if (existingUser) {
    return res.status(400).json({ message: 'User already exists' });
  }

  const user = {
    _id: String(users.length + 1),
    name,
    email,
    password // In a real app, this should be hashed
  };

  users.push(user);
  res.status(201).json({ message: 'User registered successfully' });
});

// Login
app.post('/api/users/login', (req, res) => {
  const { email, password } = req.body;

  const user = users.find(u => u.email === email && u.password === password);
  if (!user) {
    return res.status(401).json({ message: 'Invalid credentials' });
  }

  const payload = { userId: user._id, email: user.email };
  const token = jwt.sign(payload, JWT_SECRET, { expiresIn: '1h' });

  res.json({
    token,
    user: { _id: user._id, name: user.name, email: user.email }
  });
});

// ==========================================
// Order Routes
// ==========================================

// Place an order (Protected Route)
app.post('/api/orders', authMiddleware, (req, res) => {
  const { items, totalAmount } = req.body;

  if (!items || items.length === 0) {
    return res.status(400).json({ message: 'No order items' });
  }

  const order = {
    _id: String(orders.length + 1),
    user: req.user.userId,
    items,
    totalAmount,
    createdAt: new Date().toISOString()
  };

  orders.push(order);
  res.status(201).json({ message: 'Order placed successfully', order });
});

app.listen(PORT, () => {
  console.log(`Backend server is running on http://localhost:${PORT}`);
});
