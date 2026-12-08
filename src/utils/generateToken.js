const jwt = require('jsonwebtoken');
module.exports = (id, role) => jwt.sign({ role }, process.env.JWT_SECRET, {
  subject: String(id), algorithm: 'HS256', expiresIn: process.env.JWT_EXPIRES_IN || '7d'
});
