const jwt = require('jsonwebtoken');
const User = require('../models/user');

const authenticateToken = async (req, res, next) => {
  try {
    const authHeader = req.headers['authorization'];
    const token = authHeader && authHeader.split(' ')[1];

    if (!token) {
      return res.status(401).json({ 
        message: 'Требуется авторизация'
      });
    }

    try {
      const decoded = jwt.verify(token, process.env.JWT_SECRET);
      const user = await User.findByPk(decoded.id);

      if (!user) {
        return res.status(401).json({ 
          message: 'Пользователь не найден'
        });
      }

      if (user.is_blocked) {
        return res.status(403).json({ 
          message: 'Аккаунт заблокирован'
        });
      }

      req.user = user;
      next();
    } catch (jwtError) {
      return res.status(403).json({ 
        message: 'Недействительный токен'
      });
    }
  } catch (error) {
    return res.status(403).json({ 
      message: 'Ошибка аутентификации'
    });
  }
};

const isAdmin = async (req, res, next) => {
  if (req.user.role !== 'admin' && req.user.role !== 'super_admin') {
    return res.status(403).json({ 
      message: 'Требуются права администратора'
    });
  }
  next();
};

const isSuperAdmin = async (req, res, next) => {
  if (req.user.role !== 'super_admin') {
    return res.status(403).json({ 
      message: 'Требуются права суперадминистратора'
    });
  }
  next();
};

module.exports = {
  authenticateToken,
  isAdmin,
  isSuperAdmin
};