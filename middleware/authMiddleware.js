const jwt = require('jsonwebtoken')
const { User } = require('../models')

const authenticateToken = async (req, res, next) => {
  try {
    const authHeader = req.headers['authorization']
    const token = authHeader && authHeader.split(' ')[1]

    if (!token) {
      return res.status(401).json({ message: 'Токен не предоставлен' })
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET || 'your-secret-key')
    
    // Получаем актуальные данные пользователя из базы
    const user = await User.findByPk(decoded.id)
    
    if (!user) {
      return res.status(401).json({ message: 'Пользователь не найден' })
    }

    if (user.is_blocked) {
      return res.status(403).json({ message: 'Аккаунт заблокирован' })
    }

    req.user = user
    next()
  } catch (error) {
    if (error.name === 'TokenExpiredError') {
      return res.status(401).json({ message: 'Срок действия токена истек' })
    }
    if (error.name === 'JsonWebTokenError') {
      return res.status(401).json({ message: 'Недействительный токен' })
    }
    console.error('Auth error:', error)
    res.status(401).json({ message: 'Ошибка аутентификации' })
  }
}

const requireAdmin = async (req, res, next) => {
  if (!req.user) {
    return res.status(401).json({ message: 'Требуется аутентификация' })
  }

  if (req.user.role !== 'admin' && req.user.role !== 'super_admin') {
    return res.status(403).json({ message: 'Требуются права администратора' })
  }

  next()
}

const requireSuperAdmin = async (req, res, next) => {
  if (!req.user) {
    return res.status(401).json({ message: 'Требуется аутентификация' })
  }

  if (req.user.role !== 'super_admin') {
    return res.status(403).json({ message: 'Требуются права суперадминистратора' })
  }

  next()
}

module.exports = {
  authenticateToken,
  requireAdmin,
  requireSuperAdmin
}