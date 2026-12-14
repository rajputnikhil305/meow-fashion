const express = require('express');
const router = express.Router();
const couponController = require('../controllers/couponController');
const { protect } = require('../middleware/authMiddleware');

router.get('/active', couponController.getActiveCoupons);
router.post('/validate', protect, couponController.validateCoupon);

module.exports = router;
