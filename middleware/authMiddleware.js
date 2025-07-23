const jwt = require('jsonwebtoken');
const User = require('../models/user');

// Middleware для проверки аутентификации
const authenticateToken = async (req, res, next) => {
  try {
    const authHeader = req.headers['authorization'];
    const token = authHeader && authHeader.split(' ')[1];

    if (!token) {
      return res.status(401).json({ message: 'Требуется авторизация' });
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    const user = await User.findByPk(decoded.id);

    if (!user) {
      return res.status(404).json({ message: 'Пользователь не найден' });
    }

    if (user.is_blocked) {
      return res.status(403).json({ message: 'Ваш аккаунт заблокирован' });
    }

    req.user = user;
    next();
  } catch (error) {
    console.error('Auth middleware error:', error);
    return res.status(403).json({ message: 'Недействительный токен', error: error.message });
  }
};

// Middleware для проверки роли администратора
const isAdmin = (req, res, next) => {
  if (req.user.role !== 'admin' && req.user.role !== 'super_admin') {
    return res.status(403).json({ message: 'Требуются права администратора' });
  }
  next();
};

// Middleware для проверки роли супер-администратора
const isSuperAdmin = (req, res, next) => {
  if (req.user.role !== 'super_admin') {
    return res.status(403).json({ message: 'Требуются права супер-администратора' });
  }
  next();
};

module.exports = {
  authenticateToken,
  isAdmin,
  isSuperAdmin
};