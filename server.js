require('dotenv').config(); // Загрузка переменных окружения должна быть первой!
const express = require('express');
const cors = require('cors');
const sequelize = require('./config/database');
const User = require('./models/user');
const PasswordReset = require('./models/passwordReset');
const authRoutes = require('./routes/authRoutes');
const passwordResetRoutes = require('./routes/passwordResetRoutes');
const bonusRoutes = require('./routes/bonusRoutes');

const app = express();

// Middleware
app.use(cors());
app.use(express.json());

// Routes
app.use('/api/auth', authRoutes);
app.use('/api/password-reset', passwordResetRoutes);
app.use('/api/bonus', bonusRoutes);

app.get('/', (req, res) => {
  res.json({ message: 'Welcome to Bonus System API' });
});

// Error handling middleware
app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).json({ message: 'Something went wrong!' });
});

const PORT = process.env.PORT || 3000;

// Вывод доступных эндпоинтов
console.log('\nДоступные эндпоинты:');
console.log('====================');
console.log('Аутентификация:');
console.log(`POST http://localhost:${PORT}/api/auth/register - Регистрация нового пользователя`);
console.log(`POST http://localhost:${PORT}/api/auth/login - Вход в систему`);

console.log('\nВосстановление пароля:');
console.log(`POST http://localhost:${PORT}/api/password-reset/request - Запрос на восстановление пароля`);
console.log(`POST http://localhost:${PORT}/api/password-reset/verify - Проверка кода восстановления`);
console.log(`POST http://localhost:${PORT}/api/password-reset/reset - Установка нового пароля`);

console.log('\nУправление бонусами:');
console.log(`POST http://localhost:${PORT}/api/bonus/add - Начисление бонусов по QR-коду (20% от суммы покупки)`);
console.log(`POST http://localhost:${PORT}/api/bonus/calculate-redeem - Расчёт возможного списания бонусов (до 40% от суммы)`);
console.log(`POST http://localhost:${PORT}/api/bonus/redeem - Списание бонусов`);
console.log(`GET http://localhost:${PORT}/api/bonus/balance/:qrCode - Получение баланса бонусов по QR-коду`);

console.log('\nПримеры использования:');
console.log('\n1. Начисление бонусов:');
console.log(`POST http://localhost:${PORT}/api/bonus/add`);
console.log('Body: { "qrCode": "код_пользователя", "amount": 1000 }');
console.log('Result: Начислится 200 бонусов (20% от 1000)');

console.log('\n2. Расчёт возможного списания:');
console.log(`POST http://localhost:${PORT}/api/bonus/calculate-redeem`);
console.log('Body: { "qrCode": "код_пользователя", "amount": 1000 }');
console.log('Result: Максимально возможная сумма списания 400 (40% от 1000)');

console.log('\n3. Списание бонусов:');
console.log(`POST http://localhost:${PORT}/api/bonus/redeem`);
console.log('Body: { "qrCode": "код_пользователя", "amount": 1000, "redeemAmount": 400 }');
console.log('Result: Спишется 400 бонусов, итоговая сумма к оплате: 600');

// Синхронизация базы данных и запуск сервера
sequelize.sync() // Убрали force: true, чтобы сохранять данные между перезапусками
  .then(() => {
    console.log('\nDatabase synchronized successfully');
    app.listen(PORT, () => {
      console.log(`Server is running on port ${PORT}`);
    });
  })
  .catch(err => {
    console.error('Unable to sync database:', err);
  });