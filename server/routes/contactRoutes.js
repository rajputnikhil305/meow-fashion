const express = require('express');
const router = express.Router();
const settingsController = require('../controllers/settingsController');
const { formLimiter } = require('../middleware/securityMiddleware');

router.post('/', formLimiter, settingsController.submitContactForm);

module.exports = router;
