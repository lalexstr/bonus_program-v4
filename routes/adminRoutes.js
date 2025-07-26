const express = require('express');
const router = express.Router();
const adminController = require('../controllers/adminController');
const { authenticateToken, isSuperAdmin } = require('../middleware/authMiddleware');

// Защищаем все маршруты middleware аутентификации и проверкой на суперадмина
router.use(authenticateToken, isSuperAdmin);

// Изменение роли пользователя
router.post('/users/change-role', adminController.changeUserRole);

// Блокировка/разблокировка пользователя
router.post('/users/toggle-block', adminController.toggleUserBlock);

// Получение списка администраторов
router.get('/users/admins', adminController.getAdminsList);

// Массовое начисление бонусов
router.post('/bonus/add-to-all', adminController.addBonusToAllUsers);

module.exports = router; 