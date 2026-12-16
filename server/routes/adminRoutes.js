const express = require('express');
const router = express.Router();
const { protect } = require('../middleware/authMiddleware');
const { adminOnly } = require('../middleware/adminMiddleware');
const { adminAuthLimiter } = require('../middleware/securityMiddleware');
const { upload } = require('../middleware/uploadMiddleware');

const authController = require('../controllers/authController');

const adminController = require('../controllers/adminController');
const productController = require('../controllers/productController');
const categoryController = require('../controllers/categoryController');
const orderController = require('../controllers/orderController');
const couponController = require('../controllers/couponController');
const settingsController = require('../controllers/settingsController');
const blogController = require('../controllers/blogController');
const reviewController = require('../controllers/reviewController');

// Admin authentication endpoint (public, strictly rate-limited)
router.post('/login', adminAuthLimiter, authController.adminLogin);

// Every remaining admin route requires valid JWT AND role === 'admin'
router.use(protect, adminOnly);

// Dashboard & Analytics
router.get('/dashboard', adminController.getDashboardStats);
router.get('/analytics', adminController.getDashboardStats);
router.get('/inventory', adminController.getInventoryOverview);

// Products & Media Upload
router.get('/products', productController.getAdminProducts);
router.post('/products/seed-demo', productController.seedDemoProductsAdmin);
router.delete('/products/demo', productController.deleteDemoProductsAdmin);
router.get('/products/:id', productController.getAdminProductById);
router.post('/products/upload', upload.array('images', 6), productController.uploadProductImages);
router.post('/products', productController.createProduct);
router.put('/products/:id', productController.updateProduct);
router.patch('/products/:id/status', productController.toggleProductStatus);
router.patch('/products/:id/stock', productController.updateProductStock);
router.patch('/products/:id/pricing', productController.updateProductPricing);
router.delete('/products/:id', productController.deleteProduct);

// Categories
router.get('/categories', categoryController.getAdminCategories);
router.post('/categories/seed-demo', categoryController.seedPresetCategories);
router.post('/categories', upload.single('image'), categoryController.createCategory);
router.put('/categories/:id', upload.single('image'), categoryController.updateCategory);
router.delete('/categories/:id', categoryController.deleteCategory);

// Orders, WhatsApp Confirmations & Refunds
router.get('/orders', orderController.getAdminOrders);
router.get('/orders/:id', orderController.getOrderById);
router.put('/orders/:id/confirm', orderController.confirmOrder);
router.put('/orders/:id/approve-cod', orderController.approveCod);
router.put('/orders/:id/verify-payment', orderController.verifyPayment);
router.put('/orders/:id/reject', orderController.rejectOrder);
router.put('/orders/:id/status', orderController.updateOrderStatus);
router.put('/orders/:id/payment', orderController.updatePaymentStatus);
router.put('/orders/:id/refund', orderController.updateRefundStatus);

// Fashion Journal (Blog)
router.get('/blog', blogController.getAdminPosts);
router.post('/blog', blogController.createPost);
router.put('/blog/:id', blogController.updatePost);
router.delete('/blog/:id', blogController.deletePost);

// Customer Review Moderation
router.get('/reviews', reviewController.getAdminReviews);
router.patch('/reviews/:id', reviewController.moderateReview);
router.delete('/reviews/:id', reviewController.deleteReview);

// Customers
router.get('/customers', adminController.getCustomers);
router.get('/customers/:id', adminController.getCustomerDetails);
router.patch('/customers/:id/status', adminController.toggleCustomerStatus);

// Coupons
router.get('/coupons', couponController.getAdminCoupons);
router.post('/coupons', couponController.createCoupon);
router.put('/coupons/:id', couponController.updateCoupon);
router.delete('/coupons/:id', couponController.deleteCoupon);

// Settings, Contact Inquiries, Newsletter Subscribers
router.put('/settings', settingsController.updateSettings);
router.get('/inquiries', settingsController.getAdminContactMessages);
router.patch('/inquiries/:id', settingsController.updateContactMessageStatus);
router.get('/subscribers', settingsController.getAdminSubscribers);

// Admin Security & Credential Management
router.put('/security/credentials', adminAuthLimiter, authController.updateAdminCredentials);
router.post('/security/revoke-sessions', authController.revokeAdminSessions);

module.exports = router;
