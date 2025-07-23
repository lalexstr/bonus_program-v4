const User = require('../models/user');
const { Op } = require('sequelize');

// Правила начисления и списания бонусов
const BONUS_RULES = {
  PURCHASE_PERCENT: 20, // 20% от суммы покупки начисляется
  MAX_REDEEM_PERCENT: 40, // максимум 40% от суммы покупки можно списать
};

/**
 * Начисление бонусов за покупку по QR-коду
 */
const addPurchaseBonus = async (req, res) => {
  try {
    const { qrCode, amount } = req.body;

    if (!qrCode || !amount || amount <= 0) {
      return res.status(400).json({ 
        message: 'Необходимо указать QR-код пользователя и корректную сумму покупки' 
      });
    }

    // Поиск пользователя по QR-коду
    const user = await User.findOne({ 
      where: { qr_code: qrCode }
    });

    if (!user) {
      return res.status(404).json({ 
        message: 'Пользователь с таким QR-кодом не найден' 
      });
    }

    if (user.is_blocked) {
      return res.status(403).json({ 
        message: 'Аккаунт пользователя заблокирован' 
      });
    }

    // Рассчитываем бонусы (20% с округлением вверх)
    const bonusAmount = Math.ceil(amount * (BONUS_RULES.PURCHASE_PERCENT / 100));

    // Обновляем баланс пользователя
    await user.increment('bonus_balance', { by: bonusAmount });
    await user.reload();

    res.json({
      message: 'Бонусы успешно начислены',
      bonusAdded: bonusAmount,
      currentBalance: user.bonus_balance,
      details: {
        purchaseAmount: amount,
        bonusPercent: BONUS_RULES.PURCHASE_PERCENT
      }
    });

  } catch (error) {
    console.error('Error adding purchase bonus:', error);
    res.status(500).json({ 
      message: 'Ошибка при начислении бонусов', 
      error: error.message 
    });
  }
};

/**
 * Расчёт возможного списания бонусов
 */
const calculateRedeemOptions = async (req, res) => {
  try {
    const { qrCode, amount } = req.body;

    if (!qrCode || !amount || amount <= 0) {
      return res.status(400).json({ 
        message: 'Необходимо указать QR-код пользователя и корректную сумму покупки' 
      });
    }

    // Поиск пользователя по QR-коду
    const user = await User.findOne({ 
      where: { qr_code: qrCode }
    });

    if (!user) {
      return res.status(404).json({ 
        message: 'Пользователь с таким QR-кодом не найден' 
      });
    }

    if (user.is_blocked) {
      return res.status(403).json({ 
        message: 'Аккаунт пользователя заблокирован' 
      });
    }

    // Максимальная сумма, которую можно списать бонусами (40% от суммы покупки)
    const maxPossibleRedeemAmount = Math.floor(amount * (BONUS_RULES.MAX_REDEEM_PERCENT / 100));
    
    // Фактическая максимальная сумма списания (минимум из доступных бонусов и возможной суммы списания)
    const actualMaxRedeemAmount = Math.min(maxPossibleRedeemAmount, user.bonus_balance);

    res.json({
      currentBalance: user.bonus_balance,
      purchaseAmount: amount,
      maxPossibleRedeemAmount,
      actualMaxRedeemAmount,
      finalPurchaseAmount: amount - actualMaxRedeemAmount,
      details: {
        maxRedeemPercent: BONUS_RULES.MAX_REDEEM_PERCENT,
        userInfo: {
          name: user.name,
          email: user.email
        }
      }
    });

  } catch (error) {
    console.error('Error calculating redeem options:', error);
    res.status(500).json({ 
      message: 'Ошибка при расчёте вариантов списания', 
      error: error.message 
    });
  }
};

/**
 * Списание бонусов
 */
const redeemBonus = async (req, res) => {
  try {
    const { qrCode, amount, redeemAmount } = req.body;

    if (!qrCode || !amount || amount <= 0 || redeemAmount === undefined) {
      return res.status(400).json({ 
        message: 'Необходимо указать QR-код пользователя, сумму покупки и сумму списания' 
      });
    }

    // Поиск пользователя по QR-коду
    const user = await User.findOne({ 
      where: { qr_code: qrCode }
    });

    if (!user) {
      return res.status(404).json({ 
        message: 'Пользователь с таким QR-кодом не найден' 
      });
    }

    if (user.is_blocked) {
      return res.status(403).json({ 
        message: 'Аккаунт пользователя заблокирован' 
      });
    }

    // Проверяем, достаточно ли бонусов
    if (redeemAmount > user.bonus_balance) {
      return res.status(400).json({ 
        message: 'Недостаточно бонусов для списания' 
      });
    }

    // Проверяем, не превышает ли сумма списания 40% от суммы покупки
    const maxPossibleRedeemAmount = Math.floor(amount * (BONUS_RULES.MAX_REDEEM_PERCENT / 100));
    if (redeemAmount > maxPossibleRedeemAmount) {
      return res.status(400).json({ 
        message: `Сумма списания не может превышать ${BONUS_RULES.MAX_REDEEM_PERCENT}% от суммы покупки` 
      });
    }

    // Списываем бонусы
    await user.decrement('bonus_balance', { by: redeemAmount });
    await user.reload();

    res.json({
      message: 'Бонусы успешно списаны',
      bonusRedeemed: redeemAmount,
      currentBalance: user.bonus_balance,
      finalPurchaseAmount: amount - redeemAmount,
      details: {
        originalAmount: amount,
        maxPossibleRedeemAmount,
        redeemPercent: ((redeemAmount / amount) * 100).toFixed(1)
      }
    });

  } catch (error) {
    console.error('Error redeeming bonus:', error);
    res.status(500).json({ 
      message: 'Ошибка при списании бонусов', 
      error: error.message 
    });
  }
};

/**
 * Получение текущего баланса бонусов по QR-коду
 */
const getBalance = async (req, res) => {
  try {
    const { qrCode } = req.params;

    const user = await User.findOne({
      where: { qr_code: qrCode },
      attributes: ['id', 'name', 'email', 'bonus_balance', 'qr_code']
    });

    if (!user) {
      return res.status(404).json({ 
        message: 'Пользователь с таким QR-кодом не найден' 
      });
    }

    res.json({
      userId: user.id,
      name: user.name,
      email: user.email,
      bonusBalance: user.bonus_balance,
      qrCode: user.qr_code
    });

  } catch (error) {
    console.error('Error getting bonus balance:', error);
    res.status(500).json({ 
      message: 'Ошибка при получении баланса бонусов', 
      error: error.message 
    });
  }
};

module.exports = {
  addPurchaseBonus,
  calculateRedeemOptions,
  redeemBonus,
  getBalance,
  BONUS_RULES
};