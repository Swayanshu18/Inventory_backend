const Product = require('../models/Product');

// Custom Error Class for specific HTTP responses (e.g., 400 Bad Request)
class CustomError extends Error {
    constructor(message, statusCode) {
        super(message);
        this.statusCode = statusCode;
    }
}

// Helper to wrap async functions and catch errors, passing them to the Express error handler
const asyncHandler = (fn) => (req, res, next) => {
    Promise.resolve(fn(req, res, next)).catch(next);
};

// --- CORE CRUD OPERATIONS ---

// POST /api/products
exports.createProduct = asyncHandler(async (req, res) => {
    try {
        const product = await Product.create(req.body);
        res.status(201).json({ success: true, data: product });
    } catch (error) {
        // Handle Mongoose validation errors (e.g., required fields, unique index)
        if (error.name === 'ValidationError') {
            throw new CustomError(error.message, 400); // 400 Bad Request
        }
        throw error;
    }
});

// GET /api/products
exports.getProducts = asyncHandler(async (req, res) => {
    const products = await Product.find();
    res.status(200).json({ success: true, count: products.length, data: products });
});

// GET /api/products/:id
exports.getProduct = asyncHandler(async (req, res) => {
    const product = await Product.findById(req.params.id);
    if (!product) {
        throw new CustomError('Product not found', 404);
    }
    res.status(200).json({ success: true, data: product });
});

// PATCH /api/products/:id
exports.updateProduct = asyncHandler(async (req, res) => {
    try {
        // Use runValidators: true to enforce the min: 0 check on stock_quantity
        const product = await Product.findByIdAndUpdate(
            req.params.id, 
            req.body, 
            { new: true, runValidators: true } 
        );

        if (!product) {
            throw new CustomError('Product not found', 404);
        }

        res.status(200).json({ success: true, data: product });
    } catch (error) {
        if (error.name === 'ValidationError') {
            throw new CustomError(error.message, 400); // 400 Bad Request for negative stock update
        }
        throw error;
    }
});

// DELETE /api/products/:id
exports.deleteProduct = asyncHandler(async (req, res) => {
    const product = await Product.findByIdAndDelete(req.params.id);

    if (!product) {
        throw new CustomError('Product not found', 404);
    }

    res.status(204).json({ success: true, data: {} }); // 204 No Content
});

// --- INVENTORY LOGIC ENDPOINTS ---

// POST /api/products/:id/increase-stock
exports.increaseStock = asyncHandler(async (req, res) => {
    const { quantity } = req.body;
    const increaseAmount = parseInt(quantity);

    if (isNaN(increaseAmount) || increaseAmount <= 0) {
        throw new CustomError('Invalid quantity provided. Must be a positive number.', 400); // 400 Bad Request
    }

    // Use $inc for atomic update: Safer in concurrent environments
    const product = await Product.findByIdAndUpdate(
        req.params.id, 
        { $inc: { stock_quantity: increaseAmount } }, 
        { new: true }
    );

    if (!product) {
        throw new CustomError('Product not found', 404);
    }

    res.status(200).json({ success: true, message: `Stock increased by ${increaseAmount}`, data: product });
});

// POST /api/products/:id/decrease-stock
exports.decreaseStock = asyncHandler(async (req, res) => {
    const { quantity } = req.body;
    const decreaseAmount = parseInt(quantity);

    if (isNaN(decreaseAmount) || decreaseAmount <= 0) {
        throw new CustomError('Invalid quantity provided. Must be a positive number.', 400); // 400 Bad Request
    }
    
    // Use an atomic query to check and update simultaneously
    const updatedProduct = await Product.findOneAndUpdate(
        { 
            _id: req.params.id, 
            stock_quantity: { $gte: decreaseAmount } // CHECK: Ensure current stock is >= requested removal
        }, 
        { $inc: { stock_quantity: -decreaseAmount } }, // UPDATE: Decrement stock
        { new: true }
    );

    if (!updatedProduct) {
        // If the product wasn't updated, either the ID was wrong (404) or stock was insufficient (400)
        const productExists = await Product.findById(req.params.id);
        
        if (!productExists) {
            throw new CustomError('Product not found', 404);
        } else {
            // CRITICAL BUSINESS LOGIC: Return 400 if insufficient stock
            throw new CustomError(`Insufficient stock. Cannot remove ${decreaseAmount} units. Current stock: ${productExists.stock_quantity}.`, 400); 
        }
    }

    res.status(200).json({ success: true, message: `Stock decreased by ${decreaseAmount}`, data: updatedProduct });
});


// --- BONUS FEATURE ENDPOINT ---

// GET /api/products/low-stock
exports.getLowStockProducts = asyncHandler(async (req, res) => {
    // MongoDB $where clause allows comparison between two fields on the document
    const lowStockProducts = await Product.find({ 
        $where: 'this.stock_quantity < this.low_stock_threshold' 
    });

    res.status(200).json({
        success: true,
        message: 'Products below low stock threshold retrieved.',
        count: lowStockProducts.length,
        data: lowStockProducts
    });
});