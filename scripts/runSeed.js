require('dotenv').config({ quiet: true });
const mongoose = require('mongoose');
const connect = require('../src/config/db');

module.exports = async function runSeed(seed) {
  try {
    if (!process.env.MONGO_URI) throw new Error('Set MONGO_URI first');
    await connect();
    await Promise.all(Object.values(mongoose.models).map(model => model.init()));
    await seed();
  } catch (error) {
    console.error('Seed failed:', error.message);
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
  }
};
