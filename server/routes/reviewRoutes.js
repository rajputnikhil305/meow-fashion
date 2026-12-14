const express = require('express');
const router = express.Router();
const reviewController = require('../controllers/reviewController');
const { protect } = require('../middleware/authMiddleware');
const { formLimiter } = require('../middleware/securityMiddleware');

router.get('/', reviewController.getApprovedReviews);
router.post('/', protect, formLimiter, reviewController.submitReview);

module.exports = router;
