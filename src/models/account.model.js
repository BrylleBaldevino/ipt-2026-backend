const { v4: uuidv4 } = require('uuid');

module.exports = (sequelize, DataTypes) => {
  const Account = sequelize.define('Account', {
    id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
    title: { type: DataTypes.STRING(10) },
    firstName: { type: DataTypes.STRING(100), allowNull: false },
    lastName: { type: DataTypes.STRING(100), allowNull: false },
    email: { type: DataTypes.STRING(150), allowNull: false, unique: true },
    role: { type: DataTypes.ENUM('Admin', 'User'), allowNull: false, defaultValue: 'User' },
    passwordHash: { type: DataTypes.STRING, allowNull: false },
    verificationToken: { type: DataTypes.STRING },
    verified: { type: DataTypes.DATE },
    resetToken: { type: DataTypes.STRING },
    resetTokenExpires: { type: DataTypes.DATE },
    passwordReset: { type: DataTypes.DATE },
    created: { type: DataTypes.DATE, defaultValue: DataTypes.NOW },
    updated: { type: DataTypes.DATE },
  }, {
    timestamps: false,
    tableName: 'accounts',
  });

  Account.prototype.isVerified = function () {
    return !!(this.verified || this.passwordReset);
  };

  Account.prototype.generateVerificationToken = function () {
    this.verificationToken = uuidv4();
  };

  return Account;
};