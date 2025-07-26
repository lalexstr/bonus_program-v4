const express = require('express');
const router = express.Router();
const bonusController = require('../controllers/bonusController');
const { authenticateToken, isAdmin } = require('../middleware/authMiddleware');

// Маршрут для начисления бонусов по QR-коду (только для администраторов)
router.post('/add', authenticateToken, isAdmin, bonusController.addPurchaseBonus);

// Маршрут для расчёта возможного списания бонусов (только для администраторов)
router.post('/calculate-redeem', authenticateToken, isAdmin, bonusController.calculateRedeemOptions);

// Маршрут для списания бонусов (только для администраторов)
router.post('/redeem', authenticateToken, isAdmin, bonusController.redeemBonus);

// Маршрут для проверки баланса по QR-коду (доступен авторизованным пользователям)
router.get('/balance/:qrCode', authenticateToken, bonusController.getBalance);

// Маршрут для получения истории операций по QR-коду (доступен авторизованным пользователям)
router.get('/history/:qrCode', authenticateToken, bonusController.getTransactionHistory);

module.exports = router; 