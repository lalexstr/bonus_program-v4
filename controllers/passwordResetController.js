const User = require('../models/user');
const PasswordReset = require('../models/passwordReset');
const { sendResetCode } = require('../config/email');
const bcrypt = require('bcryptjs');
const { Op, where } = require('sequelize');

// Генерация 6-значного кода
const generateResetCode = () => {
    return Math.floor(100000 + Math.random() * 900000).toString();
};

// Запрос на восстановление пароля
exports.requestReset = async (req, res) => {
    try {
        const { email } = req.body;

        // Поиск пользователя
        const user = await User.findOne({ where: { email }});
        if (!user) {
            return res.status(404).json({ message: 'Пользователь не найден' });
        }

        // Генерация кода и времени истечения (15 минут)
        const resetCode = generateResetCode();
        const expiresAt = new Date(Date.now() + 15 * 60 * 1000);

        // Создание записи о сбросе пароля
        await PasswordReset.create({
            user_id: user.id,
            reset_code: resetCode,
            expires_at: expiresAt

        });

        // Отправка кода на email
        const emailSent = await sendResetCode(email, resetCode);
        if (!emailSent) {
            return res.status(500).json({message: 'Не удалось отправить код на email'});
        }

        res.json({message: 'Код для восстановления пароля отправлен на email'});
    } catch (error) {
        console.error('Error requesting reset:', error);
        res.status(500).json({message: 'Ошибка при запросе на восстановление пароля'});
    }
};

// Проверка кода восстановления
exports.verifyCode = async (req, res) => {
    try {
        const { email, code } = req.body;

        // Поиск пользователя
        const user = await User.findOne({ where: {email}});
        if (!user) {
            return res.status(404).json({message: 'Пользователь не найден'});
        }

        // Поиск действительного кода восстановления
        const passwordReset = await PasswordReset.findOne({
            where: {
                user_id: user.id,
                reset_code: code,
                is_used: false,
                expires_at: {
                    [Op.gt]: new Date()
                }
            }
        });

        if (!passwordReset) {
            return res.status(400).json({message: 'Неверный код восстановления или срок действия истек'});
        }
        
        res.json({message: 'Код восстановления успешно проверен'});
    } catch (error) {
        console.error('Error verifying code:', error);
        res.status(500).json({message: 'Ошибка при проверке кода восстановления'});
    }
};

// Установка нового пароля
exports.resetPassword = async (req, res) => {
    try{
        const {email, code, newPassword} = req.body;

        // Поиск пользователя
        const user = await User.findOne({ where: {email}});
        if (!user) {
            return res.status(404).json({message: 'Пользователь не найден'});
        }

        // Проверка кода
        const passwordReset = await passwordReset.findOne({
            where: {
                user_id: user.id,
                reset_code: code,
                is_used: false,
                expires_at: {
                    [Op.gt]: new Date()
                }  
            }
        });

        if (!passwordReset) {
            return res.status(400).json({ message: 'Неверный код восстановления или срок действия истек' });
        }

        // Хеширование и обновление пароля
        const hashedPassword = await bcrypt.hash(newPassword, 10);
        await user.update({password: hashedPassword});

        // Отметка кода как использованного
        await passwordReset.update({is_used: true});

        res.json({message: 'Пароль успешно сброшен'});
    } catch(error) {
        console.error('Error resetting password:', error);
        res.status(500).json({message: 'Ошибка при сбросе пароля'});
    }
};