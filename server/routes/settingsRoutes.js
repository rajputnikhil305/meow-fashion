const express = require('express');
const router = express.Router();
const settingsController = require('../controllers/settingsController');
const { formLimiter } = require('../middleware/securityMiddleware');

router.get('/', settingsController.getPublicSettings);
router.post('/newsletter', formLimiter, settingsController.subscribeNewsletter);

module.exports = router;
