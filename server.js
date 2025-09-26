require('dotenv').config();
const express = require('express');
const mongoose = require('mongoose');

// Route imports
const productRoutes = require('./routes/productRoutes');

const app = express();
const PORT = process.env.PORT || 5000;

// Middleware
app.use(express.json()); // Allows parsing of JSON request body

// Database Connection
const connectDB = async () => {
    try {
        await mongoose.connect(process.env.MONGO_URI);
        console.log('MongoDB Connected Successfully! 🟢');
    } catch (err) {
        console.error('MongoDB connection error:', err.message);
        process.exit(1); // Exit process with failure
    }
};

connectDB();

// API Routes
app.use('/api/products', productRoutes);

// Root Endpoint for health check
app.get('/', (req, res) => {
    res.send('Inventory Management API Running! 🛠️');
});


// Global Error Handler Middleware (Good practice for production)
app.use((err, req, res, next) => {
    console.error(err.stack);
    // Use a generic 500 if status code wasn't set earlier
    const statusCode = err.statusCode || 500;
    res.status(statusCode).json({ 
        success: false, 
        error: err.message || 'Internal Server Error' 
    });
});


app.listen(PORT, () => console.log(`Server running on port ${PORT} 🚀`));