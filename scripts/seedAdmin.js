const bcrypt = require('bcryptjs');
const Admin = require('../src/models/Admin');
const runSeed = require('./runSeed');

runSeed(async () => {
  const email = process.env.ADMIN_EMAIL?.trim().toLowerCase();
  const password = process.env.ADMIN_PASSWORD || '';
  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new Error('Set a valid ADMIN_EMAIL');
  if (password.length < 12 || Buffer.byteLength(password) > 72) {
    throw new Error('ADMIN_PASSWORD needs at least 12 characters and at most 72 bytes');
  }
  const hash = await bcrypt.hash(password, 12);
  const now = new Date();
  await Admin.updateOne({ email }, { $setOnInsert: { email, password: hash, createdAt: now, updatedAt: now } },
    { upsert: true, timestamps: false });
  console.log('Admin account is ready:', email);
});
