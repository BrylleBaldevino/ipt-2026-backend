const Joi = require('joi');

function validate(schema, options = {}) {
  return (req, res, next) => {
    const { error, value } = schema.validate(req.body, {
      abortEarly: false,
      allowUnknown: false,
      ...options,
    });
    if (error) {
      const message = error.details.map((d) => d.message).join(', ');
      return res.status(400).json({ message });
    }
    req.body = value;
    next();
  };
}

const schemas = {
  register: Joi.object({
    title: Joi.string().optional(),
    firstName: Joi.string().required(),
    lastName: Joi.string().required(),
    email: Joi.string().email().required(),
    password: Joi.string().min(8).required(),
    confirmPassword: Joi.string().valid(Joi.ref('password')).required()
      .messages({ 'any.only': 'Passwords do not match' }),
    acceptTerms: Joi.boolean().valid(true).required()
      .messages({ 'any.only': 'You must accept the terms' }),
  }),
  authenticate: Joi.object({
    email: Joi.string().email().required(),
    password: Joi.string().required(),
  }),
  verifyEmail: Joi.object({
    token: Joi.string().required(),
  }),
  forgotPassword: Joi.object({
    email: Joi.string().email().required(),
  }),
  resetPassword: Joi.object({
    token: Joi.string().required(),
    password: Joi.string().min(8).required(),
    confirmPassword: Joi.string().valid(Joi.ref('password')).required()
      .messages({ 'any.only': 'Passwords do not match' }),
  }),
  revokeToken: Joi.object({
    token: Joi.string().optional(),
  }),
  updateAccount: Joi.object({
    title: Joi.string().optional(),
    firstName: Joi.string().optional(),
    lastName: Joi.string().optional(),
    email: Joi.string().email().optional(),
    password: Joi.string().min(8).optional(),
    confirmPassword: Joi.when('password', {
      is: Joi.exist(),
      then: Joi.string().valid(Joi.ref('password')).required()
        .messages({ 'any.only': 'Passwords do not match' }),
    }),
    role: Joi.string().valid('Admin', 'User').optional(),
  }),
};

module.exports = { validate, schemas };