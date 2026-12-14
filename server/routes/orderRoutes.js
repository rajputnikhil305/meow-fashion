const express = require('express');
const router = express.Router();
const orderController = require('../controllers/orderController');
const { protect } = require('../middleware/authMiddleware');
const { orderLimiter } = require('../middleware/securityMiddleware');

router.use(protect);
router.post('/preview', orderLimiter, orderController.previewOrder);
router.post('/', orderLimiter, orderController.placeOrder);
router.get('/my-orders', orderController.getMyOrders);
router.get('/:id', orderController.getOrderById);
router.put('/:id/cancel', orderController.cancelMyOrder);

module.exports = router;
