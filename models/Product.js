const mongoose = require('mongoose');

// Custom validator to ensure stock_quantity is not negative on general update/create
const stockValidator = {
    validator: function(v) {
        return v >= 0;
    },
    message: props => `Stock quantity (${props.value}) cannot go below zero.`
};

const ProductSchema = new mongoose.Schema({
    name: {
        type: String,
        required: [true, 'Product name is required.'],
        trim: true,
        unique: true
    },
    description: {
        type: String,
        required: false,
        trim: true
    },
    stock_quantity: {
        type: Number,
        required: [true, 'Stock quantity is required.'],
        default: 0,
        // The 'min' option is a built-in Mongoose check
        min: [0, 'Stock quantity cannot be negative.'], 
        validate: stockValidator // Ensures non-negative on all save operations
    },
    // Bonus Feature Field
    low_stock_threshold: {
        type: Number,
        required: false,
        default: 10, 
        min: 0 
    }
}, { timestamps: true });

module.exports = mongoose.model('Product', ProductSchema);