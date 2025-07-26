require('dotenv').config(); // Загрузка переменных окружения должна быть первой!
const express = require('express');
const cors = require('cors');
const sequelize = require('./config/database');
const User = require('./models/user');
const PasswordReset = require('./models/passwordReset');
const authRoutes = require('./routes/authRoutes');
const passwordResetRoutes = require('./routes/passwordResetRoutes');
const bonusRoutes = require('./routes/bonusRoutes');
const adminRoutes = require('./routes/adminRoutes');
const { authenticateToken } = require('./middleware/authMiddleware');

const app = express();

// Middleware
app.use(cors());
app.use(express.json());

// Routes
app.use('/auth', authRoutes);
app.use('/bonus', authenticateToken, bonusRoutes);
app.use('/admin', authenticateToken, adminRoutes);
app.use('/password-reset', passwordResetRoutes);

app.get('/', (req, res) => {
  res.json({ message: 'Welcome to Bonus System API' });
});

// Error handling middleware
app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).json({
    message: 'Внутренняя ошибка сервера',
    error: process.env.NODE_ENV === 'development' ? err.message : undefined
  });
});

const PORT = process.env.PORT || 3000;

// Вывод доступных эндпоинтов
console.log('\nДоступные эндпоинты:');
console.log('====================');

console.log('Аутентификация:');
console.log(`POST http://localhost:${PORT}/auth/register - Регистрация нового пользователя`);
console.log(`POST http://localhost:${PORT}/auth/login - Вход в систему`);

console.log('\nВосстановление пароля:');
console.log(`POST http://localhost:${PORT}/password-reset/request - Запрос на восстановление пароля`);
console.log(`POST http://localhost:${PORT}/password-reset/verify - Проверка кода восстановления`);
console.log(`POST http://localhost:${PORT}/password-reset/reset - Установка нового пароля`);

console.log('\nУправление бонусами:');
console.log(`POST http://localhost:${PORT}/bonus/add - Начисление бонусов по QR-коду (20% от суммы покупки)`);
console.log(`POST http://localhost:${PORT}/bonus/calculate-redeem - Расчёт возможного списания бонусов (до 40% от суммы)`);
console.log(`POST http://localhost:${PORT}/bonus/redeem - Списание бонусов`);
console.log(`GET http://localhost:${PORT}/bonus/balance/:qrCode - Получение баланса бонусов по QR-коду`);
console.log(`GET http://localhost:${PORT}/bonus/history/:qrCode - Получение истории операций пользователя`);

console.log('\nУправление пользователями (только для суперадмина):');
console.log(`POST http://localhost:${PORT}/admin/users/change-role - Изменение роли пользователя`);
console.log(`POST http://localhost:${PORT}/admin/users/toggle-block - Блокировка/разблокировка пользователя`);
console.log(`GET http://localhost:${PORT}/admin/users/admins - Получение списка администраторов`);
console.log(`POST http://localhost:${PORT}/admin/bonus/add-to-all - Массовое начисление бонусов всем пользователям`);

console.log('\nПримеры запросов:');

console.log('\n1. Начисление бонусов по QR:');
console.log(`POST http://localhost:${PORT}/bonus/add`);


console.log('\n2. Расчёт возможного списания:');
console.log(`POST http://localhost:${PORT}/bonus/calculate-redeem`);


console.log('\n3. Списание бонусов:');
console.log(`POST http://localhost:${PORT}/bonus/redeem`);


console.log('\n4. Изменение роли пользователя (суперадмин):');
console.log(`POST http://localhost:${PORT}/admin/users/change-role`);


console.log('\n5. Блокировка пользователя (суперадмин):');
console.log(`POST http://localhost:${PORT}/admin/users/toggle-block`);


console.log('\n6. Массовое начисление бонусов (суперадмин):');
console.log(`POST http://localhost:${PORT}/admin/bonus/add-to-all`);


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