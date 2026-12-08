const { isObjectIdOrHexString } = require("mongoose");
const { matchedData } = require("express-validator");
const Product = require("../models/Product");
const Category = require("../models/Category");
const { lockCategory, transaction } = require("../utils/categoryLink");
const { upload, remove } = require("../utils/cloudinaryUpload");
const slugify = require("../utils/slugify");
const { fail, send, regex, pagination } = require("../utils/http");

const sorts = {
  newest: { createdAt: -1 },
  price_asc: { price: 1 },
  price_desc: { price: -1 },
  name: { name: 1 },
};

async function list(req, res, admin) {
  const { category, search, minPrice, maxPrice, sort } = req.query;
  const { page, limit, skip } = pagination(req.query);
  const filter = admin ? {} : { isActive: true };
  if (category) {
    const match = await Category.findOne(
      isObjectIdOrHexString(category) ? { _id: category } : { slug: category },
    );
    filter.category = match ? match.id : null;
  }
  if (search)
    filter.$or = ["name", "itemCode", "description"].map((field) => ({
      [field]: regex(search),
    }));
  if (minPrice !== undefined || maxPrice !== undefined) {
    if (
      minPrice !== undefined &&
      maxPrice !== undefined &&
      Number(minPrice) > Number(maxPrice)
    )
      fail(400, "minPrice exceeds maxPrice");
    filter.price = {};
    if (minPrice !== undefined) filter.price.$gte = Number(minPrice);
    if (maxPrice !== undefined) filter.price.$lte = Number(maxPrice);
  }
  const [products, total] = await Promise.all([
    Product.find(filter)
      .populate("category", "name slug")
      .sort({ ...sorts[sort || "newest"], _id: 1 })
      .skip(skip)
      .limit(limit),
    Product.countDocuments(filter),
  ]);
  send(res, { products, total, page, limit });
}

exports.list = (req, res) => list(req, res, false);
exports.adminList = (req, res) => list(req, res, true);

exports.get = async (req, res) => {
  const value = req.params.idOrSlug;
  const filter = isObjectIdOrHexString(value)
    ? { $or: [{ _id: value }, { slug: value }] }
    : { slug: value };
  const product = await Product.findOne({ ...filter, isActive: true }).populate(
    "category",
    "name slug",
  );
  if (!product) fail(404, "Product not found");
  send(res, product);
};

async function save(req, res, product, status) {
  const { removeImages = [], ...data } = matchedData(req, {
    locations: ["body"],
  });
  if (product.isNew || !product.slug) {
    data.slug = slugify(
      (data.name || product.name) + "-" + (data.itemCode || product.itemCode),
    );
    if (!data.slug)
      fail(400, "Name or item code must contain an English letter or digit");
  }

  const removed = product.images.filter((image) =>
    removeImages.includes(image.public_id),
  );
  const kept = product.images.filter(
    (image) => !removeImages.includes(image.public_id),
  );
  const files = req.files || [];
  if (kept.length + files.length > 5)
    fail(400, "A product can have at most five images");

  const uploaded = [];
  try {
    for (const file of files)
      uploaded.push(await upload(file, "cooktech/products"));
    await transaction(async (session) => {
      await lockCategory(data.category || product.category, session);
      product.set(data);
      product.images = [...kept, ...uploaded];
      await product.save({ session });
    });
  } catch (error) {
    await remove(uploaded);
    throw error;
  }
  await remove(removed);
  send(res, product, status);
}

exports.create = (req, res) => save(req, res, new Product(), 201);
exports.update = async (req, res) => {
  const product = await Product.findById(req.params.id);
  if (!product) fail(404, "Product not found");
  await save(req, res, product, 200);
};
exports.delete = async (req, res) => {
  const product = await Product.findByIdAndDelete(req.params.id);
  if (!product) fail(404, "Product not found");
  await remove(product.images);
  send(res, { id: product.id });
};
