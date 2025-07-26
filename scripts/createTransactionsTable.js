const sequelize = require('../config/database');
const Transaction = require('../models/transaction');

async function createTransactionsTable() {
  try {
    // Синхронизируем модель с базой данных
    await Transaction.sync();
    console.log('Таблица транзакций успешно создана');
    process.exit(0);
  } catch (error) {
    console.error('Ошибка при создании таблицы транзакций:', error);
    process.exit(1);
  }
}

createTransactionsTable(); 