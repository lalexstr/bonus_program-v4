const jwt = require('jsonwebtoken')
const bcrypt = require('bcrypt')
const { User } = require('../models')

const register = async (req, res) => {
  try {
    const { name, email, password } = req.body

    // Проверяем, существует ли пользователь
    const existingUser = await User.findOne({ where: { email } })
    if (existingUser) {
      return res.status(409).json({
        message: 'Пользователь с таким email уже существует'
      })
    }

    // Хешируем пароль
    const hashedPassword = await bcrypt.hash(password, 10)

    // Создаем пользователя
    const user = await User.create({
      name,
      email,
      password: hashedPassword,
      role: 'user',
      bonus_balance: 0,
      qr_code: require('crypto').randomBytes(32).toString('hex')
    })

    // Создаем токен
    const token = jwt.sign(
      { id: user.id, email: user.email, role: user.role },
      process.env.JWT_SECRET || 'your-secret-key',
      { expiresIn: '24h' }
    )

    res.status(201).json({
      message: 'Пользователь успешно зарегистрирован',
      token,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
        qr_code: user.qr_code,
        bonus_balance: user.bonus_balance
      }
    })
  } catch (error) {
    console.error('Error in register:', error)
    res.status(500).json({
      message: 'Ошибка при регистрации',
      error: error.message
    })
  }
}

const login = async (req, res) => {
  try {
    const { email, password } = req.body

    // Находим пользователя
    const user = await User.findOne({ where: { email } })
    if (!user) {
      return res.status(401).json({
        message: 'Неверный email или пароль'
      })
    }

    // Проверяем пароль
    const validPassword = await bcrypt.compare(password, user.password)
    if (!validPassword) {
      return res.status(401).json({
        message: 'Неверный email или пароль'
      })
    }

    // Проверяем блокировку
    if (user.is_blocked) {
      return res.status(403).json({
        message: 'Ваш аккаунт заблокирован'
      })
    }

    // Создаем токен
    const token = jwt.sign(
      { id: user.id, email: user.email, role: user.role },
      process.env.JWT_SECRET || 'your-secret-key',
      { expiresIn: '24h' }
    )

    res.json({
      message: 'Успешный вход',
      token,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
        qr_code: user.qr_code,
        bonus_balance: user.bonus_balance
      }
    })
  } catch (error) {
    console.error('Error in login:', error)
    res.status(500).json({
      message: 'Ошибка при входе',
      error: error.message
    })
  }
}

const getCurrentUser = async (req, res) => {
  try {
    const user = await User.findByPk(req.user.id)
    if (!user) {
      return res.status(404).json({
        message: 'Пользователь не найден'
      })
    }

    res.json({
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
        qr_code: user.qr_code,
        bonus_balance: user.bonus_balance
      }
    })
  } catch (error) {
    console.error('Error in getCurrentUser:', error)
    res.status(500).json({
      message: 'Ошибка при получении данных пользователя',
      error: error.message
    })
  }
}

module.exports = {
  register,
  login,
  getCurrentUser
}