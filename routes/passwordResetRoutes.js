const express = require('express');
const router = express.Router();
const passwordResetController = require('../controllers/passwordResetController');

// Маршруты восстановления пароля
router.post('/request', passwordResetController.requestReset);
router.post('/verify', passwordResetController.verifyCode);
router.post('/reset', passwordResetController.resetPassword);

module.exports = router; 