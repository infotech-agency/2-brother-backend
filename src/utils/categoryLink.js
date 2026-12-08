const mongoose = require('mongoose');
const Category = require('../models/Category');
const { fail } = require('./http');

async function lockCategory(id, session) {
  // Serialize product writes with category deletion.
  const category = await Category.findOneAndUpdate({ _id: id }, { $inc: { __v: 1 } }, { session, timestamps: false });
  if (!category) fail(404, 'Category not found');
}

module.exports = { lockCategory, transaction: fn => mongoose.connection.transaction(fn) };
