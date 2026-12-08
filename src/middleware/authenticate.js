const jwt = require('jsonwebtoken');
const { isObjectIdOrHexString } = require('mongoose');
const asyncHandler = require('../utils/asyncHandler');
const { fail } = require('../utils/http');

module.exports = (Model, role, optional = false) => asyncHandler(async (req, res, next) => {
  const header = req.get('authorization');
  if (!header && optional) return next();
  const token = /^Bearer (\S+)$/i.exec(header || '')?.[1];
  let claims;
  try { claims = jwt.verify(token, process.env.JWT_SECRET, { algorithms: ['HS256'] }); }
  catch { fail(401, 'Invalid or expired session'); }
  if (claims.role !== role || !isObjectIdOrHexString(claims.sub)) fail(403, 'Access denied');
  const account = await Model.findById(claims.sub);
  if (!account) fail(401, 'Account no longer exists');
  req[role] = account;
  next();
});
