const express = require('express');
const router = express.Router();
const authController = require('../controllers/authController');
const { authenticateToken, isAdmin, isSuperAdmin } = require('../middleware/authMiddleware');

// Публичные маршруты
router.post('/register', authController.register);
router.post('/login', authController.login);

// Защищенные маршруты
router.get('/users', authenticateToken, isAdmin, authController.getAllUsers);
router.put('/users/role', authenticateToken, isSuperAdmin, authController.changeUserRole);

module.exports = router;