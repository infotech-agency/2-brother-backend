// const { randomBytes } = require("node:crypto");
// const { matchedData } = require("express-validator");
// const Cart = require("../models/Cart");
// const Product = require("../models/Product");
// const Order = require("../models/Order");
// const getRazorpay = require("../config/razorpay");
// const { owner } = require("../utils/cart");
// const { fail, send } = require("../utils/http");

// exports.checkout = async (req, res) => {
//   const {
//     customer: input,
//     items,
//     fulfillmentMethod = "delivery",
//   } = matchedData(req, { locations: ["body"] });
//   const { name, email, phone, gstNumber } = input;
//   const customer = { name, email, phone, gstNumber };
//   if (fulfillmentMethod === "delivery") {
//     const { line1, line2, city, state, pincode } = input.address;
//     customer.address = { line1, line2, city, state, pincode };
//   }
//   const cartOwner = owner(req, false);
//   const cart = cartOwner ? await Cart.findOne(cartOwner) : null;
//   const rows =
//     items ||
//     cart?.items.map((item) => ({
//       productId: String(item.product),
//       qty: item.qty,
//     }));
//   if (!rows?.length || rows.length > 100)
//     fail(400, "Provide 1 to 100 checkout items");
//   const quantities = new Map();
//   for (const { productId, qty } of rows) {
//     const id = productId.toLowerCase();
//     quantities.set(id, (quantities.get(id) || 0) + qty);
//   }

//   const products = await Product.find({
//     _id: { $in: [...quantities.keys()] },
//     isActive: true,
//   });
//   const byId = new Map(products.map((product) => [product.id, product]));
//   let subtotalPaise = 0;
//   const snapshots = [];
//   for (const [id, qty] of quantities) {
//     const product = byId.get(id);
//     if (!product || product.price <= 0) fail(409, "A product is unavailable");
//     if (product.stock < qty)
//       fail(409, "Insufficient stock for " + product.name);
//     const linePaise = Math.round(product.price * 100) * qty;
//     subtotalPaise += linePaise;
//     snapshots.push({
//       product: product.id,
//       name: product.name,
//       itemCode: product.itemCode,
//       image: product.images[0]?.url,
//       price: product.price,
//       qty,
//       lineTotal: linePaise / 100,
//     });
//   }

//   const configuredCharge = Number(process.env.SHIPPING_CHARGE || 0);
//   const shippingPaise =
//     fulfillmentMethod === "pickup" ? 0 : Math.round(configuredCharge * 100);
//   // const amount = subtotalPaise + shippingPaise;
//   const gstPaise = Math.round((subtotalPaise * 18) / 100);
// const amount = subtotalPaise + gstPaise + shippingPaise;
//   if (!Number.isSafeInteger(amount) || amount < 100 || shippingPaise < 0)
//     fail(400, "Invalid checkout amount");
//   const orderNumber =
//     "CT-" +
//     new Date().getUTCFullYear() +
//     "-" +
//     randomBytes(6).toString("hex").toUpperCase();
//   const order = await Order.create({
//     orderNumber,
//     user: req.user?.id,
//     cart: cart?.id,
//     isGuest: !req.user,
//     customer,
//     items: snapshots,
//     subtotal: subtotalPaise / 100,
//     shippingCharge: shippingPaise / 100,
//     totalAmount: amount / 100,
//     fulfillmentMethod,
//   });

//   let razorpayOrder;
//   try {
//     razorpayOrder = await getRazorpay().orders.create({
//       amount,
//       currency: "INR",
//       receipt: orderNumber,
//     });
//   } catch (error) {
//     await Order.updateOne(
//       { _id: order.id },
//       { $set: { "payment.status": "failed" } },
//     );
//     fail(502, "Payment provider could not start checkout");
//   }
//   order.payment.razorpayOrderId = razorpayOrder.id;
//   await order.save();
//   send(
//     res,
//     {
//       orderId: order.id,
//       orderNumber,
//       razorpayOrderId: razorpayOrder.id,
//       amount,
//       currency: "INR",
//       razorpayKeyId: process.env.RAZORPAY_KEY_ID,
//       fulfillmentMethod,
//       subtotal: order.subtotal,
//       shippingCharge: order.shippingCharge,
//       totalAmount: order.totalAmount,
//     },
//     201,
//   );
// };

const { randomBytes } = require("node:crypto");
const { matchedData } = require("express-validator");
const Cart = require("../models/Cart");
const Product = require("../models/Product");
const Order = require("../models/Order");
const getRazorpay = require("../config/razorpay");
const { owner } = require("../utils/cart");
const { fail, send } = require("../utils/http");

const GST_RATE_PERCENT = 18;

exports.checkout = async (req, res) => {
  const {
    customer: input,
    items,
    fulfillmentMethod = "delivery",
  } = matchedData(req, { locations: ["body"] });

  const { name, email, phone, gstNumber } = input;
  const customer = { name, email, phone, gstNumber };

  if (fulfillmentMethod === "delivery") {
    const { line1, line2, city, state, pincode } = input.address;
    customer.address = { line1, line2, city, state, pincode };
  }

  const cartOwner = owner(req, false);
  const cart = cartOwner ? await Cart.findOne(cartOwner) : null;
  const rows =
    items ||
    cart?.items.map((item) => ({
      productId: String(item.product),
      qty: item.qty,
    }));

  if (!rows?.length || rows.length > 100) {
    fail(400, "Provide 1 to 100 checkout items");
  }

  const quantities = new Map();

  for (const { productId, qty } of rows) {
    const id = productId.toLowerCase();
    quantities.set(id, (quantities.get(id) || 0) + qty);
  }

  const products = await Product.find({
    _id: { $in: [...quantities.keys()] },
    isActive: true,
  });

  const byId = new Map(products.map((product) => [product.id, product]));
  let subtotalPaise = 0;
  const snapshots = [];

  for (const [id, qty] of quantities) {
    const product = byId.get(id);

    if (!product || product.price <= 0) {
      fail(409, "A product is unavailable");
    }

    if (product.stock < qty) {
      fail(409, "Insufficient stock for " + product.name);
    }

    const linePaise = Math.round(product.price * 100) * qty;
    subtotalPaise += linePaise;

    snapshots.push({
      product: product.id,
      name: product.name,
      itemCode: product.itemCode,
      image: product.images[0]?.url,
      price: product.price,
      qty,
      lineTotal: linePaise / 100,
    });
  }

  const gstPaise = Math.round((subtotalPaise * GST_RATE_PERCENT) / 100);
  const configuredCharge = Number(process.env.SHIPPING_CHARGE || 0);
  const shippingPaise =
    fulfillmentMethod === "pickup" ? 0 : Math.round(configuredCharge * 100);
  const amount = subtotalPaise + gstPaise + shippingPaise;

  if (!Number.isSafeInteger(amount) || amount < 100 || shippingPaise < 0) {
    fail(400, "Invalid checkout amount");
  }

  const orderNumber =
    "CT-" +
    new Date().getUTCFullYear() +
    "-" +
    randomBytes(6).toString("hex").toUpperCase();

  const order = await Order.create({
    orderNumber,
    user: req.user?.id,
    cart: cart?.id,
    isGuest: !req.user,
    customer,
    items: snapshots,
    subtotal: subtotalPaise / 100,
    gstAmount: gstPaise / 100,
    shippingCharge: shippingPaise / 100,
    totalAmount: amount / 100,
    fulfillmentMethod,
  });

  let razorpayOrder;

  try {
    razorpayOrder = await getRazorpay().orders.create({
      amount,
      currency: "INR",
      receipt: orderNumber,
    });
  } catch (error) {
    await Order.updateOne(
      { _id: order.id },
      { $set: { "payment.status": "failed" } },
    );
    fail(502, "Payment provider could not start checkout");
  }

  order.payment.razorpayOrderId = razorpayOrder.id;
  await order.save();

  send(
    res,
    {
      orderId: order.id,
      orderNumber,
      razorpayOrderId: razorpayOrder.id,
      amount,
      currency: "INR",
      razorpayKeyId: process.env.RAZORPAY_KEY_ID,
      fulfillmentMethod,
      subtotal: order.subtotal,
      gstAmount: order.gstAmount,
      shippingCharge: order.shippingCharge,
      totalAmount: order.totalAmount,
    },
    201,
  );
};