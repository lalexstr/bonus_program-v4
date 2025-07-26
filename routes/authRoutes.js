const express = require('express')
const router = express.Router()
const authController = require('../controllers/authController')
const { authenticateToken } = require('../middleware/authMiddleware')

// Регистрация и вход
router.post('/register', authController.register)
router.post('/login', authController.login)

// Проверка токена и получение данных пользователя
router.get('/me', authenticateToken, authController.getCurrentUser)

module.exports = router