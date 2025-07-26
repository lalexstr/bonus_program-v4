const express = require('express');
const router = express.Router();
const adminController = require('../controllers/adminController');
const authMiddleware = require('../middleware/authMiddleware');

// Проверяем права суперадмина для всех маршрутов
router.use(authMiddleware.requireSuperAdmin);

// Управление пользователями
router.post('/users/change-role', adminController.changeUserRole);
router.post('/users/toggle-block', adminController.toggleUserBlock);
router.get('/users/admins', adminController.getAdminsList);
router.get('/users/search', adminController.searchUsers); // Добавляем новый маршрут

// Массовые операции
router.post('/bonus/add-to-all', adminController.addBonusToAllUsers);

module.exports = router; 