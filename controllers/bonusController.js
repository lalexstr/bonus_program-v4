const { User, Transaction } = require('../models')
const sequelize = require('../config/database')
const { Op } = require('sequelize')

const BONUS_RULES = {
  BONUS_PERCENT: 20, // 20% от суммы покупки начисляется в бонусах
  MAX_REDEEM_PERCENT: 40 // Можно списать до 40% от суммы покупки
}

/**
 * Получение баланса бонусов
 */
const getBalance = async (req, res) => {
  try {
    const { qrCode } = req.params

    const user = await User.findOne({
      where: { qr_code: qrCode },
      attributes: ['id', 'name', 'email', 'bonus_balance', 'qr_code']
    })

    if (!user) {
      return res.status(404).json({
        message: 'Пользователь с таким QR-кодом не найден'
      })
    }

    res.json({
      userId: user.id,
      name: user.name,
      email: user.email,
      bonusBalance: user.bonus_balance,
      qrCode: user.qr_code
    })
  } catch (error) {
    console.error('Error getting balance:', error)
    res.status(500).json({
      message: 'Ошибка при получении баланса',
      error: error.message
    })
  }
}

/**
 * Получение истории операций
 */
const getHistory = async (req, res) => {
  try {
    const { qrCode } = req.params
    const page = parseInt(req.query.page) || 1
    const limit = parseInt(req.query.limit) || 10

    const user = await User.findOne({ where: { qr_code: qrCode } })
    if (!user) {
      return res.status(404).json({
        message: 'Пользователь с таким QR-кодом не найден'
      })
    }

    const { count, rows: transactions } = await Transaction.findAndCountAll({
      where: { userId: user.id },
      order: [['createdAt', 'DESC']],
      limit,
      offset: (page - 1) * limit
    })

    res.json({
      transactions,
      total: count,
      currentPage: page,
      totalPages: Math.ceil(count / limit)
    })
  } catch (error) {
    console.error('Error getting history:', error)
    res.status(500).json({
      message: 'Ошибка при получении истории операций',
      error: error.message
    })
  }
}

/**
 * Начисление бонусов
 */
const addBonus = async (req, res) => {
  const t = await sequelize.transaction()
  try {
    const { qrCode, amount } = req.body

    if (!qrCode || !amount || amount <= 0) {
      await t.rollback()
      return res.status(400).json({
        message: 'Необходимо указать QR-код пользователя и корректную сумму покупки'
      })
    }

    // Поиск пользователя по QR-коду
    const user = await User.findOne({
      where: { qr_code: qrCode },
      transaction: t
    })

    if (!user) {
      await t.rollback()
      return res.status(404).json({
        message: 'Пользователь с таким QR-кодом не найден'
      })
    }

    if (user.is_blocked) {
      await t.rollback()
      return res.status(403).json({
        message: 'Аккаунт пользователя заблокирован'
      })
    }

    // Расчет бонусов
    const bonusAmount = Math.floor(amount * (BONUS_RULES.BONUS_PERCENT / 100))
    const newBalance = user.bonus_balance + bonusAmount

    // Обновляем баланс пользователя
    await user.update({ bonus_balance: newBalance }, { transaction: t })

    // Создаем запись о транзакции
    await Transaction.create({
      userId: user.id,
      type: 'CREDIT',
      amount: bonusAmount,
      description: `Начисление ${BONUS_RULES.BONUS_PERCENT}% от покупки на сумму ${amount}`,
      balance: newBalance
    }, { transaction: t })

    await t.commit()
    res.json({
      message: 'Бонусы успешно начислены',
      bonusAmount,
      currentBalance: newBalance
    })

  } catch (error) {
    await t.rollback()
    console.error('Error adding bonus:', error)
    res.status(500).json({
      message: 'Ошибка при начислении бонусов',
      error: error.message
    })
  }
}

/**
 * Расчет возможного списания
 */
const calculateRedeem = async (req, res) => {
  try {
    const { qrCode, amount } = req.body

    if (!qrCode || !amount || amount <= 0) {
      return res.status(400).json({
        message: 'Необходимо указать QR-код пользователя и корректную сумму покупки'
      })
    }

    const user = await User.findOne({ where: { qr_code: qrCode } })
    if (!user) {
      return res.status(404).json({
        message: 'Пользователь с таким QR-кодом не найден'
      })
    }

    if (user.is_blocked) {
      return res.status(403).json({
        message: 'Аккаунт пользователя заблокирован'
      })
    }

    const maxPossibleRedeemAmount = Math.floor(amount * (BONUS_RULES.MAX_REDEEM_PERCENT / 100))
    const actualRedeemAmount = Math.min(maxPossibleRedeemAmount, user.bonus_balance)

    res.json({
      maxPossibleRedeemAmount,
      actualRedeemAmount,
      currentBalance: user.bonus_balance
    })

  } catch (error) {
    console.error('Error calculating redeem:', error)
    res.status(500).json({
      message: 'Ошибка при расчете возможного списания',
      error: error.message
    })
  }
}

/**
 * Списание бонусов
 */
const redeemBonus = async (req, res) => {
  const t = await sequelize.transaction()
  try {
    const { qrCode, amount, redeemAmount } = req.body

    if (!qrCode || !amount || amount <= 0 || redeemAmount === undefined) {
      await t.rollback()
      return res.status(400).json({
        message: 'Необходимо указать QR-код пользователя, сумму покупки и сумму списания'
      })
    }

    // Поиск пользователя по QR-коду
    const user = await User.findOne({
      where: { qr_code: qrCode },
      transaction: t
    })

    if (!user) {
      await t.rollback()
      return res.status(404).json({
        message: 'Пользователь с таким QR-кодом не найден'
      })
    }

    if (user.is_blocked) {
      await t.rollback()
      return res.status(403).json({
        message: 'Аккаунт пользователя заблокирован'
      })
    }

    // Проверяем, достаточно ли бонусов
    if (redeemAmount > user.bonus_balance) {
      await t.rollback()
      return res.status(400).json({
        message: 'Недостаточно бонусов для списания'
      })
    }

    // Проверяем, не превышает ли сумма списания 40% от суммы покупки
    const maxPossibleRedeemAmount = Math.floor(amount * (BONUS_RULES.MAX_REDEEM_PERCENT / 100))
    if (redeemAmount > maxPossibleRedeemAmount) {
      await t.rollback()
      return res.status(400).json({
        message: `Сумма списания не может превышать ${BONUS_RULES.MAX_REDEEM_PERCENT}% от суммы покупки`
      })
    }

    // Списываем бонусы
    const newBalance = user.bonus_balance - redeemAmount
    await user.update({ bonus_balance: newBalance }, { transaction: t })

    // Создаем запись о транзакции
    await Transaction.create({
      userId: user.id,
      type: 'DEBIT',
      amount: redeemAmount,
      description: `Списание бонусов при покупке на сумму ${amount}`,
      balance: newBalance
    }, { transaction: t })

    await t.commit()
    res.json({
      message: 'Бонусы успешно списаны',
      bonusRedeemed: redeemAmount,
      currentBalance: newBalance,
      finalPurchaseAmount: amount - redeemAmount
    })

  } catch (error) {
    await t.rollback()
    console.error('Error redeeming bonus:', error)
    res.status(500).json({
      message: 'Ошибка при списании бонусов',
      error: error.message
    })
  }
}

module.exports = {
  getBalance,
  getHistory,
  addBonus,
  calculateRedeem,
  redeemBonus
}