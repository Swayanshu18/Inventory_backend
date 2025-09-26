const express = require('express');
const { 
    createProduct, 
    getProducts, 
    getProduct, 
    updateProduct, 
    deleteProduct,
    increaseStock,
    decreaseStock,
    getLowStockProducts
} = require('../controllers/productController');

const router = express.Router();

// --- Bonus Feature Route (Place before ID routes to prevent '/low-stock' being interpreted as an ID) ---
router.route('/low-stock').get(getLowStockProducts); 

// --- Core Feature: CRUD (Collection Routes) ---
router.route('/')
    .post(createProduct) // POST /api/products (Create)
    .get(getProducts);   // GET /api/products (Read All)

// --- Core Feature: CRUD & Inventory Logic (Item Routes) ---
router.route('/:id')
    .get(getProduct)     // GET /api/products/:id (Read One)
    .patch(updateProduct) // PATCH /api/products/:id (Update product details or stock)
    .delete(deleteProduct); // DELETE /api/products/:id (Delete)

// Dedicated Inventory Logic Endpoints
router.route('/:id/increase-stock').post(increaseStock); // POST /api/products/:id/increase-stock
router.route('/:id/decrease-stock').post(decreaseStock); // POST /api/products/:id/decrease-stock

module.exports = router;