const { matchedData } = require("express-validator");
const Category = require("../models/Category");
const Product = require("../models/Product");
const slugify = require("../utils/slugify");
const { lockCategory, transaction } = require("../utils/categoryLink");
const { upload, remove } = require("../utils/cloudinaryUpload");
const { fail, send } = require("../utils/http");

exports.list = async (req, res) =>
  send(res, await Category.find({ isActive: true }).sort("name"));
exports.adminList = async (req, res) =>
  send(res, await Category.find().sort("name"));

exports.get = async (req, res) => {
  const category = await Category.findOne({
    _id: req.params.id,
    isActive: true,
  });
  if (!category) fail(404, "Category not found");
  send(res, category);
};

async function save(req, res, category, status) {
  const data = matchedData(req, { locations: ["body"] });
  if (data.name && (category.isNew || !category.slug)) {
    data.slug = slugify(data.name);
    if (!data.slug) fail(400, "Name must contain an English letter or digit");
  }
  const oldImage = category.image?.public_id
    ? { public_id: category.image.public_id }
    : null;
  let uploaded;
  try {
    if (req.file) {
      uploaded = await upload(req.file, "cooktech/categories");
      data.image = uploaded;
    }
    category.set(data);
    await category.save();
  } catch (error) {
    if (uploaded) await remove([uploaded]);
    throw error;
  }
  if (uploaded && oldImage) await remove([oldImage]);
  send(res, category, status);
}

exports.create = (req, res) => save(req, res, new Category(), 201);
exports.update = async (req, res) => {
  const category = await Category.findById(req.params.id);
  if (!category) fail(404, "Category not found");
  await save(req, res, category, 200);
};

exports.delete = async (req, res) => {
  const category = await transaction(async (session) => {
    const id = req.params.id;
    await lockCategory(id, session);
    if (await Product.exists({ category: id }).session(session))
      fail(409, "Move or delete this category’s products first");
    return Category.findByIdAndDelete(id, { session });
  });
  if (category.image?.public_id) await remove([category.image]);
  send(res, { id: category.id });
};
