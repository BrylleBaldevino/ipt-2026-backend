const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');
const { v4: uuidv4 } = require('uuid');
const db = require('../helpers/db');
const emailService = require('./email.service');

const { Account, RefreshToken } = db;

function generateJwt(accountId) {
  return jwt.sign({ id: accountId }, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRY || '15m',
  });
}

function ipAddress(req) {
  return req.ip || req.connection?.remoteAddress || 'unknown';
}

function basicDetails(account) {
  const { id, title, firstName, lastName, email, role, created, updated, verified } = account;
  return { id, title, firstName, lastName, email, role, created, updated, isVerified: !!verified };
}

async function setRefreshTokenCookie(res, token) {
  res.cookie('refreshToken', token, {
    httpOnly: true,
    sameSite: 'None',
    secure: true,
    expires: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
  });
}

async function register(params, origin) {
  if (await Account.findOne({ where: { email: params.email } })) {
    throw new Error(`Email "${params.email}" is already registered`);
  }
  const account = new Account();
  account.title = params.title;
  account.firstName = params.firstName;
  account.lastName = params.lastName;
  account.email = params.email;
  account.passwordHash = await bcrypt.hash(params.password, 10);
  account.role = (await Account.count()) === 0 ? 'Admin' : 'User';
  account.generateVerificationToken();
  account.created = new Date();
  await account.save();
  await emailService.sendVerificationEmail(account, origin, account.verificationToken);
}

async function verifyEmail(token) {
  const account = await Account.findOne({ where: { verificationToken: token } });
  if (!account) throw new Error('Verification failed: invalid token');
  account.verified = new Date();
  account.verificationToken = null;
  await account.save();
}

async function authenticate(params, ipAddr, res) {
  const account = await Account.findOne({ where: { email: params.email } });
  if (!account || !account.isVerified()) {
    throw new Error('Email or password is incorrect, or account is not verified');
  }
  if (!await bcrypt.compare(params.password, account.passwordHash)) {
    throw new Error('Email or password is incorrect');
  }
  const jwtToken = generateJwt(account.id);
  const rtData = RefreshToken.generate(account.id, ipAddr);
  await RefreshToken.create(rtData);
  await setRefreshTokenCookie(res, rtData.token);
  return { ...basicDetails(account), jwtToken };
}

async function refreshToken(token, ipAddr, res) {
  const rt = await RefreshToken.findOne({ where: { token } });
  if (!rt || !rt.isActive()) throw new Error('Invalid token');
  const account = await Account.findByPk(rt.accountId);
  if (!account) throw new Error('Account not found');
  const newRtData = RefreshToken.generate(account.id, ipAddr);
  rt.revoked = new Date();
  rt.revokedByIp = ipAddr;
  rt.replacedByToken = newRtData.token;
  await rt.save();
  await RefreshToken.create(newRtData);
  const jwtToken = generateJwt(account.id);
  await setRefreshTokenCookie(res, newRtData.token);
  return { ...basicDetails(account), jwtToken };
}

async function revokeToken(token, ipAddr) {
  const rt = await RefreshToken.findOne({ where: { token } });
  if (!rt || !rt.isActive()) throw new Error('Invalid token');
  rt.revoked = new Date();
  rt.revokedByIp = ipAddr;
  await rt.save();
}

async function forgotPassword(email, origin) {
  const account = await Account.findOne({ where: { email } });
  if (!account) return;
  account.resetToken = uuidv4();
  account.resetTokenExpires = new Date(Date.now() + 60 * 60 * 1000);
  await account.save();
  await emailService.sendPasswordResetEmail(account, origin, account.resetToken);
}

async function resetPassword({ token, password }) {
  const account = await Account.findOne({ where: { resetToken: token } });
  if (!account || new Date() > new Date(account.resetTokenExpires)) {
    throw new Error('Invalid or expired password reset token');
  }
  account.passwordHash = await bcrypt.hash(password, 10);
  account.passwordReset = new Date();
  account.resetToken = null;
  account.resetTokenExpires = null;
  await account.save();
}

async function getAll() {
  return (await Account.findAll()).map(basicDetails);
}

async function getById(id) {
  const account = await Account.findByPk(id);
  if (!account) throw new Error('Account not found');
  return basicDetails(account);
}

async function update(id, params) {
  const account = await Account.findByPk(id);
  if (!account) throw new Error('Account not found');
  if (params.email && params.email !== account.email) {
    if (await Account.findOne({ where: { email: params.email } })) {
      throw new Error(`Email "${params.email}" is already registered`);
    }
  }
  if (params.password) params.passwordHash = await bcrypt.hash(params.password, 10);
  Object.assign(account, params, { updated: new Date() });
  await account.save();
  return basicDetails(account);
}

async function _delete(id) {
  const account = await Account.findByPk(id);
  if (!account) throw new Error('Account not found');
  await account.destroy();
}

module.exports = {
  register, verifyEmail, authenticate,
  refreshToken, revokeToken,
  forgotPassword, resetPassword,
  getAll, getById, update,
  delete: _delete, ipAddress,
};