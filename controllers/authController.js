const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const User = require('../models/user');
const { generateQRCode } = require('../utils/qrCodeGenerator');
const { Op } = require('sequelize');

// Регистрация пользователя
const register = async (req, res) => {
  try {
    const { name, email, password } = req.body;

    // Проверка существования пользователя
    const existingUser = await User.findOne({ where: { email } });
    if (existingUser) {
      return res.status(400).json({ message: 'Пользователь с таким email уже существует' });
    }

    // Хеширование пароля
    const hashedPassword = await bcrypt.hash(password, 10);

    // Генерация QR кода
    const qrCode = await generateQRCode(email);

    // Создание пользователя
    const user = await User.create({
      name,
      email,
      password: hashedPassword,
      qr_code: qrCode,
      role: 'user' // По умолчанию роль - пользователь
    });

    // Создание JWT токена
    const token = jwt.sign(
      { id: user.id, email: user.email, role: user.role },
      process.env.JWT_SECRET,
      { expiresIn: '24h' }
    );

    res.status(201).json({
      message: 'Пользователь успешно зарегистрирован',
      token,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
        bonus_balance: user.bonus_balance,
        qr_code: user.qr_code
      }
    });
  } catch (error) {
    console.error('Registration error:', error);
    res.status(500).json({ message: 'Ошибка при регистрации', error: error.message });
  }
};

// Вход пользователя
const login = async (req, res) => {
  try {
    const { email, password } = req.body;

    // Поиск пользователя
    const user = await User.findOne({ where: { email } });
    if (!user) {
      return res.status(404).json({ message: 'Пользователь не найден' });
    }

    // Проверка пароля
    const validPassword = await bcrypt.compare(password, user.password);
    if (!validPassword) {
      return res.status(401).json({ message: 'Неверный пароль' });
    }

    if (user.is_blocked) {
      return res.status(403).json({ message: 'Ваш аккаунт заблокирован' });
    }

    // Создание JWT токена
    const token = jwt.sign(
      { id: user.id, email: user.email, role: user.role },
      process.env.JWT_SECRET,
      { expiresIn: '24h' }
    );

    res.json({
      message: 'Успешный вход',
      token,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
        bonus_balance: user.bonus_balance,
        qr_code: user.qr_code
      }
    });
  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({ message: 'Ошибка при входе', error: error.message });
  }
};

// Изменение роли пользователя (только для супер-админа)
const changeUserRole = async (req, res) => {
  try {
    const { userId, newRole } = req.body;

    // Проверка валидности роли
    if (!['user', 'admin'].includes(newRole)) {
      return res.status(400).json({ message: 'Недопустимая роль' });
    }

    const user = await User.findByPk(userId);
    if (!user) {
      return res.status(404).json({ message: 'Пользователь не найден' });
    }

    // Запрет на изменение роли супер-админа
    if (user.role === 'super_admin') {
      return res.status(403).json({ message: 'Невозможно изменить роль супер-администратора' });
    }

    await user.update({ role: newRole });

    res.json({
      message: 'Роль пользователя успешно обновлена',
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role
      }
    });
  } catch (error) {
    console.error('Change role error:', error);
    res.status(500).json({ message: 'Ошибка при изменении роли', error: error.message });
  }
};

// Получение списка всех пользователей (только для админов)
const getAllUsers = async (req, res) => {
  try {
    const users = await User.findAll({
      attributes: ['id', 'name', 'email', 'role', 'bonus_balance', 'is_blocked'],
      where: {
        role: {
          [Op.ne]: 'super_admin' // Не показывать супер-админов в списке
        }
      }
    });

    res.json(users);
  } catch (error) {
    console.error('Get users error:', error);
    res.status(500).json({ message: 'Ошибка при получении списка пользователей', error: error.message });
  }
};

module.exports = {
  register,
  login,
  changeUserRole,
  getAllUsers
};