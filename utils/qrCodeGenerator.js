const crypto = require('crypto');

/**
 * Генерирует уникальный QR-код на основе email пользователя и случайных данных
 * @param {string} email - Email пользователя
 * @returns {string} Уникальный идентификатор для QR-кода
 */
const generateQRCode = (email) => {
  const randomBytes = crypto.randomBytes(16).toString('hex');
  const timestamp = Date.now();
  const qrData = `${email}-${timestamp}-${randomBytes}`;
  return crypto.createHash('sha256').update(qrData).digest('hex');
};

module.exports = {
  generateQRCode
}; 