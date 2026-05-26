const { v4: uuidv4 } = require('uuid');

module.exports = (sequelize, DataTypes) => {
  const RefreshToken = sequelize.define('RefreshToken', {
    id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
    token: { type: DataTypes.STRING(512), allowNull: false },
    expires: { type: DataTypes.DATE, allowNull: false },
    created: { type: DataTypes.DATE, defaultValue: DataTypes.NOW },
    createdByIp: { type: DataTypes.STRING(50) },
    revoked: { type: DataTypes.DATE },
    revokedByIp: { type: DataTypes.STRING(50) },
    replacedByToken: { type: DataTypes.STRING(512) },
    accountId: { type: DataTypes.INTEGER, allowNull: false },
  }, {
    timestamps: false,
    tableName: 'refresh_tokens',
  });

  RefreshToken.prototype.isExpired = function () {
    return new Date() >= new Date(this.expires);
  };

  RefreshToken.prototype.isActive = function () {
    return !this.revoked && !this.isExpired();
  };

  RefreshToken.generate = function (accountId, ipAddress) {
    const expires = new Date();
    expires.setDate(expires.getDate() + 7);
    return { token: uuidv4(), expires, createdByIp: ipAddress, accountId };
  };

  return RefreshToken;
};