// src/helpers/db.js
const { Sequelize, DataTypes } = require('sequelize');

const sequelize = new Sequelize(
  process.env.DB_NAME,
  process.env.DB_USER,
  process.env.DB_PASSWORD,
  {
    host: process.env.DB_HOST,
    port: process.env.DB_PORT || 3306,
    dialect: 'mysql',
    logging: process.env.NODE_ENV === 'development' ? console.log : false,
    pool: { max: 5, min: 0, acquire: 30000, idle: 10000 },
  }
);

const db = {};
db.Sequelize = Sequelize;
db.sequelize = sequelize;

// ── Models ──────────────────────────────────────────────────
db.Account = require('../models/account.model')(sequelize, DataTypes);
db.RefreshToken = require('../models/refreshToken.model')(sequelize, DataTypes);

// ── Associations ─────────────────────────────────────────────
db.Account.hasMany(db.RefreshToken, { foreignKey: 'accountId', onDelete: 'CASCADE' });
db.RefreshToken.belongsTo(db.Account, { foreignKey: 'accountId' });

module.exports = db;