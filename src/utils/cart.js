const Cart = require('../models/Cart');
const { fail } = require('./http');

function guestId(req, required = false) {
  const value = req.get('x-guest-id');
  if (!value && !required) return;
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(value || '')) {
    fail(400, 'x-guest-id must be a UUID');
  }
  return value.toLowerCase();
}

function owner(req, required = true) {
  if (req.user) return { user: req.user.id };
  const id = guestId(req, required);
  return id ? { guestId: id } : null;
}

async function cartView(cart) {
  if (!cart) return { items: [], subtotal: 0 };
  await cart.populate('items.product', 'name price images stock isActive');
  let subtotal = 0;
  const items = cart.items.flatMap(({ product, qty }) => {
    if (!product) return [];
    const available = product.isActive && product.stock >= qty && product.price > 0;
    const line = Math.round(product.price * 100) * qty;
    if (available) subtotal += line;
    return [{ productId: product.id, name: product.name, price: product.price,
      image: product.images[0]?.url, qty, stock: product.stock, available, lineTotal: line / 100 }];
  });
  return { items, subtotal: subtotal / 100 };
}

async function getOrCreate(filter) {
  return Cart.findOneAndUpdate(filter, { $setOnInsert: filter }, { upsert: true, new: true });
}

module.exports = { owner, guestId, cartView, getOrCreate };
