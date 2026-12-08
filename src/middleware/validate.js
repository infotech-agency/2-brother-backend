const { validationResult } = require('express-validator');
module.exports = (req, res, next) => {
  const errors = validationResult(req);
  if (errors.isEmpty()) return next();
  next(Object.assign(new Error(errors.array().map(error => error.msg).join('; ')), { status: 400 }));
};
