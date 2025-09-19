const { User } = require('../models')
const sequelize = require('../config/database')

async function checkUserRoles() {
  try {
    await sequelize.authenticate()
    console.log('Подключение к базе данных установлено успешно.')

    const users = await User.findAll({
      attributes: ['id', 'name', 'email', 'role', 'is_blocked']
    })

    console.log('\n=== Все пользователи в базе данных ===')
    users.forEach(user => {
      console.log(`ID: ${user.id}`)
      console.log(`Имя: ${user.name}`)
      console.log(`Email: ${user.email}`)
      console.log(`Роль: ${user.role}`)
      console.log(`Заблокирован: ${user.is_blocked}`)
      console.log('---')
    })

    console.log(`\nВсего пользователей: ${users.length}`)
    
    const superAdmins = users.filter(user => user.role === 'super_admin')
    const admins = users.filter(user => user.role === 'admin')
    const regularUsers = users.filter(user => user.role === 'user')

    console.log(`Суперадминов: ${superAdmins.length}`)
    console.log(`Админов: ${admins.length}`)
    console.log(`Обычных пользователей: ${regularUsers.length}`)

  } catch (error) {
    console.error('Ошибка при проверке ролей пользователей:', error)
  } finally {
    await sequelize.close()
  }
}

checkUserRoles()
