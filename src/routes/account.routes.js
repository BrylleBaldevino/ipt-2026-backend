const express = require('express');
const router = express.Router();
const controller = require('../controllers/account.controller');
const { authorize, Role } = require('../middleware/authorize');
const { validate, schemas } = require('../middleware/validate');

router.post('/register', validate(schemas.register), controller.register);
router.post('/verify-email', validate(schemas.verifyEmail), controller.verifyEmail);
router.post('/authenticate', validate(schemas.authenticate), controller.authenticate);
router.post('/refresh-token', controller.refreshToken);
router.post('/forgot-password', validate(schemas.forgotPassword), controller.forgotPassword);
router.post('/reset-password', validate(schemas.resetPassword), controller.resetPassword);
router.post('/revoke-token', authorize(), validate(schemas.revokeToken), controller.revokeToken);
router.get('/', authorize(Role.Admin), controller.getAll);
router.get('/:id', authorize(), controller.getById);
router.put('/:id', authorize(), validate(schemas.updateAccount, { allowUnknown: true }), controller.update);
router.delete('/:id', authorize(), controller.delete);

module.exports = router;