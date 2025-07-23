require('dotenv').config();
const bcrypt = require('bcrypt');
const User = require('../models/user');
const { generateQRCode } = require('../utils/qrCodeGenerator');


async function createSuperAdmin() {
  try {
    // Проверяем, существует ли уже супер-админ
    const existingSuperAdmin = await User.findOne({
      where: { role: 'super_admin' }
    });

    if (existingSuperAdmin) {
      console.log('Супер-администратор уже существует');
      return;
    }

    // Данные для супер-администратора
    const superAdminData = {
      name: 'Super Admin',
      email: 'superadmin@example.com',
      password: 'superadmin123', // В реальном проекте используйте более безопасный пароль
      role: 'super_admin'
    };

    // Хеширование пароля
    const hashedPassword = await bcrypt.hash(superAdminData.password, 10);

    // Генерация QR кода
    const qrCode = await generateQRCode(superAdminData.email);

    // Создание супер-администратора
    const superAdmin = await User.create({
      name: superAdminData.name,
      email: superAdminData.email,
      password: hashedPassword,
      role: superAdminData.role,
      qr_code: qrCode
    });

    console.log('Супер-администратор успешно создан:');
    console.log('Email:', superAdminData.email);
    console.log('Пароль:', superAdminData.password);
    console.log('Пожалуйста, измените пароль после первого входа');
    console.log('JWT_SECRET:', process.env.JWT_SECRET ? 'установлен' : 'не установлен');

  } catch (error) {
    console.error('Ошибка при создании супер-администратора:', error);
  } finally {
    process.exit();
  }
}

createSuperAdmin();