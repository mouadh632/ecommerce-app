const express = require('express');
const router = express.Router();
const authController = require('../controllers/authController');
const { protect } = require('../middleware/auth');

router.post('/register', authController.register);
router.post('/login', authController.login);

// Email verification (code)
router.post('/verify-code', authController.verifyCode);
// Resend verification code
router.post('/resend-code', authController.resendCode);

// Password reset (code)
router.post('/request-reset', authController.requestReset);
router.post('/reset-password', authController.resetPassword);

// Change password (requires authentication)
router.post('/change-password', protect, authController.changePassword);

module.exports = router;
