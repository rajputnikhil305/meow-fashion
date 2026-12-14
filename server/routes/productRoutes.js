const express = require('express');
const router = express.Router();
const productController = require('../controllers/productController');

router.get('/suggestions', productController.getSearchSuggestions);
router.get('/', productController.getProducts);
router.get('/:id', productController.getProductById);

module.exports = router;
