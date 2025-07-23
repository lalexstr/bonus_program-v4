const nodemailer = require('nodemailer');

// Создаем транспорт для отправки писем
const transporter = nodemailer.createTransport({
    service: 'gmail',
    auth: {
        user: process.env.EMAIL_USER || 'your-email@gmail.com',
        pass: process.env.EMAIL_PASS || 'your-app-specific-password'
    }
});

// Функция для отправки кода восстановления
const sendResetCode = async (email, resetCode) => {
    try {
        await transporter.sendMail({
            from: process.env.EMAIL_USER || 'your-email@gmail.com',
            to: email,
            subject: 'Восстановление пароля',
            html: `
                <h1>Восстановление пароля</h1>
                <p>Ваш код для восстановления пароля: <strong>${resetCode}</strong></p>
                <p>Код действителен в течение 15 минут.</p>
                <p>Если вы не запрашивали восстановление пароля, проигнорируйте это письмо.</p>
            `
        });
        return true;
    } catch (error) {
        console.error('Error sending email:', error);
        return false;
    }
};

module.exports = {
    sendResetCode
};