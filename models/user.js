const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');

const User = sequelize.define('User', {
  name: {
    type: DataTypes.STRING,
    allowNull: false
  },
  email: {
    type: DataTypes.STRING,
    allowNull: false,
    unique: true,
    validate: {
      isEmail: true
    }
  },
  password: {
    type: DataTypes.STRING,
    allowNull: false
  },
  role: {
    type: DataTypes.ENUM('user', 'admin', 'super_admin'),
    defaultValue: 'user'
  },
  bonus_balance: {
    type: DataTypes.INTEGER,
    defaultValue: 0
  },
  qr_code: {
    type: DataTypes.STRING,
    unique: true
  },
  is_blocked: {
    type: DataTypes.BOOLEAN,
    defaultValue: false
  }
});

module.exports = User; 