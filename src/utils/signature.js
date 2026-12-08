const { createHmac, timingSafeEqual } = require('node:crypto');
const sign = (message, secret) => createHmac('sha256', secret).update(message).digest('hex');

function matches(message, signature, secret) {
  if (!secret || typeof signature !== 'string' || !/^[a-f0-9]{64}$/i.test(signature)) return false;
  return timingSafeEqual(Buffer.from(sign(message, secret), 'hex'), Buffer.from(signature, 'hex'));
}

module.exports = { sign, matches };
