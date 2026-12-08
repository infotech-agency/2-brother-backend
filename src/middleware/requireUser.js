const authenticate = require('./authenticate');
const User = require('../models/User');

module.exports = authenticate(User, 'user');