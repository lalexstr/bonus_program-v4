const express = require('express')
const router = express.Router()
const bonusController = require('../controllers/bonusController')
const { requireAdmin } = require('../middleware/authMiddleware')

// Маршруты для всех пользователей
router.get('/balance/:qrCode', bonusController.getBalance)
router.get('/history/:qrCode', bonusController.getHistory)

// Маршруты только для админов
router.post('/add', requireAdmin, bonusController.addBonus)
router.post('/calculate-redeem', requireAdmin, bonusController.calculateRedeem)
router.post('/redeem', requireAdmin, bonusController.redeemBonus)

module.exports = router 