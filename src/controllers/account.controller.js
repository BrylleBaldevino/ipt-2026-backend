const accountService = require('../services/account.service');

function getOrigin(req) {
  return `${req.protocol}://${req.get('host')}`;
}

async function register(req, res, next) {
  try {
    const origin = req.get('origin') || getOrigin(req);
    await accountService.register(req.body, origin);
    res.json({ message: 'Registration successful. Check your email for verification instructions.' });
  } catch (err) { next(err); }
}

async function verifyEmail(req, res, next) {
  try {
    await accountService.verifyEmail(req.body.token);
    res.json({ message: 'Verification successful. You can now log in.' });
  } catch (err) { next(err); }
}

async function authenticate(req, res, next) {
  try {
    const ip = accountService.ipAddress(req);
    const account = await accountService.authenticate(req.body, ip, res);
    res.json(account);
  } catch (err) { next(err); }
}

async function refreshToken(req, res, next) {
  try {
    const token = req.cookies.refreshToken;
    if (!token) return res.status(400).json({ message: 'Refresh token required' });
    const account = await accountService.refreshToken(token, accountService.ipAddress(req), res);
    res.json(account);
  } catch (err) { next(err); }
}

async function revokeToken(req, res, next) {
  try {
    const token = req.body.token || req.cookies.refreshToken;
    if (!token) return res.status(400).json({ message: 'Token required' });
    const ownsToken = await req.user.ownsToken(token);
    if (!ownsToken && req.user.role !== 'Admin') {
      return res.status(403).json({ message: 'Forbidden' });
    }
    await accountService.revokeToken(token, accountService.ipAddress(req));
    res.json({ message: 'Token revoked' });
  } catch (err) { next(err); }
}

async function forgotPassword(req, res, next) {
  try {
    const origin = req.get('origin') || getOrigin(req);
    await accountService.forgotPassword(req.body.email, origin);
    res.json({ message: 'If that email is registered, you will receive a password reset link.' });
  } catch (err) { next(err); }
}

async function resetPassword(req, res, next) {
  try {
    await accountService.resetPassword(req.body);
    res.json({ message: 'Password reset successful. You can now log in.' });
  } catch (err) { next(err); }
}

async function getAll(req, res, next) {
  try {
    res.json(await accountService.getAll());
  } catch (err) { next(err); }
}

async function getById(req, res, next) {
  try {
    if (req.params.id !== String(req.user.id) && req.user.role !== 'Admin') {
      return res.status(403).json({ message: 'Forbidden' });
    }
    res.json(await accountService.getById(req.params.id));
  } catch (err) { next(err); }
}

async function update(req, res, next) {
  try {
    if (req.params.id !== String(req.user.id) && req.user.role !== 'Admin') {
      return res.status(403).json({ message: 'Forbidden' });
    }
    if (req.body.role && req.user.role !== 'Admin') delete req.body.role;
    res.json(await accountService.update(req.params.id, req.body));
  } catch (err) { next(err); }
}

async function _delete(req, res, next) {
  try {
    if (req.params.id !== String(req.user.id) && req.user.role !== 'Admin') {
      return res.status(403).json({ message: 'Forbidden' });
    }
    await accountService.delete(req.params.id);
    res.json({ message: 'Account deleted' });
  } catch (err) { next(err); }
}

module.exports = {
  register, verifyEmail, authenticate,
  refreshToken, revokeToken,
  forgotPassword, resetPassword,
  getAll, getById, update, delete: _delete,
};