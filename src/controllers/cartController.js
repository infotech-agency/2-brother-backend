const mongoose = require("mongoose");
const Cart = require("../models/Cart");
const Product = require("../models/Product");
const { fail, send } = require("../utils/http");
const { owner, guestId, cartView, getOrCreate } = require("../utils/cart");

exports.get = async (req, res) =>
  send(res, await cartView(await Cart.findOne(owner(req))));

async function change(req, res, adding) {
  const { productId, qty } = req.body;
  const product = await Product.findById(productId);
  if (!product?.isActive || product.price <= 0)
    fail(404, "Product is unavailable");
  const cart = await getOrCreate(owner(req));
  const item = cart.items.find((row) => row.product.equals(productId));
  if (!adding && !item) fail(404, "Product is missing from the cart");
  const total = adding ? (item?.qty || 0) + qty : qty;
  if (total > product.stock) fail(409, "Requested quantity exceeds stock");
  if (item) item.qty = total;
  else cart.items.push({ product: productId, qty });
  await cart.save();
  send(res, await cartView(cart));
}

exports.add = (req, res) => change(req, res, true);
exports.update = (req, res) => change(req, res, false);
exports.remove = async (req, res) => {
  const cart = await Cart.findOneAndUpdate(
    owner(req),
    {
      $pull: { items: { product: req.params.productId } },
      $inc: { __v: 1 },
    },
    { new: true },
  );
  send(res, await cartView(cart));
};
exports.clear = async (req, res) => {
  await Cart.updateOne(owner(req), { $set: { items: [] }, $inc: { __v: 1 } });
  send(res, await cartView(null));
};

exports.merge = async (req, res) => {
  if (!req.user) fail(401, "Sign in to merge your cart");
  const guestFilter = { guestId: guestId(req, true) };
  const userCart = await getOrCreate(owner(req));
  const merged = await mongoose.connection.transaction(async (session) => {
    const cart = await Cart.findById(userCart.id).session(session);
    const guest = await Cart.findOne(guestFilter).session(session);
    if (!guest) return cart;
    const products = await Product.find({
      _id: { $in: guest.items.map((item) => item.product) },
      isActive: true,
      price: { $gt: 0 },
    }).session(session);
    const byId = new Map(products.map((product) => [product.id, product]));
    for (const item of guest.items) {
      const product = byId.get(String(item.product));
      if (!product?.stock) continue;
      const existing = cart.items.find((row) =>
        row.product.equals(item.product),
      );
      const qty = Math.min(product.stock, (existing?.qty || 0) + item.qty);
      if (existing) existing.qty = qty;
      else cart.items.push({ product: item.product, qty });
    }
    await cart.save({ session });
    await guest.deleteOne({ session });
    return cart;
  });
  merged.$session(null);
  send(res, await cartView(merged));
};
