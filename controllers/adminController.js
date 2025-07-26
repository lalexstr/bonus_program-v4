const { User, Transaction } = require('../models')
const sequelize = require('../config/database')
const { Op } = require('sequelize')

/**
 * Изменение роли пользователя
 */
const changeUserRole = async (req, res) => {
  const t = await sequelize.transaction();
  try {
    const { userId, role } = req.body;

    if (!['user', 'admin'].includes(role)) {
      await t.rollback();
      return res.status(400).json({
        message: 'Недопустимая роль. Доступные роли: user, admin'
      });
    }

    const user = await User.findByPk(userId);
    if (!user) {
      await t.rollback();
      return res.status(404).json({
        message: 'Пользователь не найден',
        details: { userId }
      });
    }

    if (user.role === 'super_admin') {
      await t.rollback();
      return res.status(403).json({
        message: 'Невозможно изменить роль суперадмина'
      });
    }

    await user.update({ role }, { transaction: t });
    await t.commit();

    res.json({
      message: 'Роль пользователя успешно изменена',
      user: {
        id: user.id,
        email: user.email,
        role: user.role
      }
    });
  } catch (error) {
    await t.rollback();
    console.error('Error changing user role:', error);
    res.status(500).json({
      message: 'Ошибка при изменении роли пользователя',
      error: error.message
    });
  }
};

/**
 * Блокировка/разблокировка пользователя
 */
const toggleUserBlock = async (req, res) => {
  const t = await sequelize.transaction();
  try {
    const { userId, blocked } = req.body;

    const user = await User.findByPk(userId);
    if (!user) {
      await t.rollback();
      return res.status(404).json({
        message: 'Пользователь не найден',
        details: { userId }
      });
    }

    if (user.role === 'super_admin') {
      await t.rollback();
      return res.status(403).json({
        message: 'Невозможно заблокировать суперадмина'
      });
    }

    await user.update({ is_blocked: blocked }, { transaction: t });
    await t.commit();

    res.json({
      message: blocked ? 'Пользователь заблокирован' : 'Пользователь разблокирован',
      user: {
        id: user.id,
        email: user.email,
        is_blocked: user.is_blocked
      }
    });
  } catch (error) {
    await t.rollback();
    console.error('Error toggling user block:', error);
    res.status(500).json({
      message: 'Ошибка при изменении статуса блокировки',
      error: error.message
    });
  }
};

/**
 * Получение списка администраторов
 */
const getAdminsList = async (req, res) => {
  try {
    const admins = await User.findAll({
      where: {
        role: 'admin'
      },
      attributes: ['id', 'email', 'name', 'is_blocked', 'createdAt']
    });

    res.json({
      admins
    });
  } catch (error) {
    console.error('Error getting admins list:', error);
    res.status(500).json({
      message: 'Ошибка при получении списка администраторов',
      error: error.message
    });
  }
};

/**
 * Массовое начисление бонусов всем пользователям
 */
const addBonusToAllUsers = async (req, res) => {
  const t = await sequelize.transaction();
  try {
    const { amount, description } = req.body;

    if (!amount || amount <= 0) {
      await t.rollback();
      return res.status(400).json({
        message: 'Необходимо указать корректную сумму бонусов'
      });
    }

    if (!description) {
      await t.rollback();
      return res.status(400).json({
        message: 'Необходимо указать описание начисления'
      });
    }

    // Получаем всех активных пользователей
    const users = await User.findAll({
      where: {
        is_blocked: false,
        role: {
          [Op.ne]: 'super_admin' // Исключаем суперадминов из начисления
        }
      }
    });

    const results = [];
    for (const user of users) {
      const newBalance = user.bonus_balance + amount;
      
      // Обновляем баланс пользователя
      await user.update({ bonus_balance: newBalance }, { transaction: t });

      // Создаем запись о транзакции
      await Transaction.create({
        userId: user.id,
        type: 'CREDIT',
        amount: amount,
        description: description,
        balance: newBalance
      }, { transaction: t });

      results.push({
        userId: user.id,
        email: user.email,
        newBalance: newBalance
      });
    }

    await t.commit();
    res.json({
      message: 'Бонусы успешно начислены всем пользователям',
      affectedUsers: results.length,
      bonusAmount: amount,
      description: description,
      results
    });

  } catch (error) {
    await t.rollback();
    console.error('Error adding bonus to all users:', error);
    res.status(500).json({
      message: 'Ошибка при массовом начислении бонусов',
      error: error.message
    });
  }
};

/**
 * Поиск пользователей по имени
 */
const searchUsers = async (req, res) => {
  try {
    const { name } = req.query

    if (!name || name.trim().length < 2) {
      return res.status(400).json({
        message: 'Введите не менее 2 символов для поиска'
      })
    }

    const users = await User.findAll({
      where: {
        name: {
          [Op.like]: `%${name}%`
        },
        role: {
          [Op.ne]: 'super_admin'
        }
      },
      attributes: ['id', 'name', 'email', 'role', 'is_blocked'],
      limit: 10
    })
    res.json({
      users,
      total: users.length
    })

  } catch (error) {
    console.error('Error searching users:', error)
    res.status(500).json({
      message: 'Ошибка при поиске пользователей',
      error: error.message
    })
  }
}

module.exports = {
  changeUserRole,
  toggleUserBlock,
  getAdminsList,
  addBonusToAllUsers,
  searchUsers // Добавляем новый метод
}; 