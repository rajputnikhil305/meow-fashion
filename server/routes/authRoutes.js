const express = require('express');
const router = express.Router();
const authController = require('../controllers/authController');
const { protect } = require('../middleware/authMiddleware');
const { authLimiter, adminAuthLimiter, otpLimiter } = require('../middleware/securityMiddleware');

router.post('/register', authLimiter, authController.register);
router.post('/login', authLimiter, authController.login);
router.post('/admin/login', adminAuthLimiter, authController.adminLogin);
router.post('/forgot-password', otpLimiter, authController.forgotPassword);
router.post('/verify-reset-otp', otpLimiter, authController.verifyResetOtp);
router.post('/reset-password', otpLimiter, authController.resetPasswordWithOtp);
router.post('/reset-password/:token', otpLimiter, authController.resetPassword);

router.get('/profile', protect, authController.getProfile);
router.put('/profile', protect, authController.updateProfile);
router.put('/change-password', protect, authController.changePassword);

router.post('/addresses', protect, authController.addAddress);
router.patch('/addresses/:addressId/default', protect, authController.setDefaultAddress);
router.delete('/addresses/:addressId', protect, authController.deleteAddress);

module.exports = router;
