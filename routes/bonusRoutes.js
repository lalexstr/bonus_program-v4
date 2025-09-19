const express = require('express')
const router = express.Router()
const bonusController = require('../controllers/bonusController')
const { authenticateToken, requireAdmin } = require('../middleware/authMiddleware')

// Маршруты для всех пользователей (не требуют аутентификации)
router.get('/balance/:qrCode', bonusController.getBalance)
router.get('/history/:qrCode', bonusController.getHistory)

// Маршруты только для админов
router.post('/add', authenticateToken, requireAdmin, bonusController.addBonus)
router.post('/calculate-redeem', authenticateToken, requireAdmin, bonusController.calculateRedeem)
router.post('/redeem', authenticateToken, requireAdmin, bonusController.redeemBonus)

module.exports = router 