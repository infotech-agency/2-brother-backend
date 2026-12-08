const mongoose = require("mongoose");
const Cart = require("../models/Cart");
const Product = require("../models/Product");
const Order = require("../models/Order");
const getRazorpay = require("../config/razorpay");
const { matches } = require("../utils/signature");
const { fail, send } = require("../utils/http");

function paymentDetailsMatch(order, payment) {
  return (
    payment.order_id === order.payment.razorpayOrderId &&
    payment.currency === "INR" &&
    Number(payment.amount) === Math.round(order.totalAmount * 100)
  );
}

async function settle(orderId, payment, signature) {
  return mongoose.connection.transaction(async (session) => {
    const order = await Order.findById(orderId).session(session);
    if (
      !order ||
      !paymentDetailsMatch(order, payment) ||
      payment.status !== "captured"
    )
      fail(400, "Payment details do not match the order");
    if (order.payment.status === "paid") {
      if (order.payment.razorpayPaymentId !== payment.id)
        fail(409, "Another payment is already recorded");
      return order;
    }
    const products = await Product.find({
      _id: { $in: order.items.map((item) => item.product) },
    }).session(session);
    const byId = new Map(products.map((product) => [product.id, product]));
    order.inventoryIssue = order.items.some(
      (item) => (byId.get(String(item.product))?.stock ?? -1) < item.qty,
    );
    // Record captured funds even when staff must resolve an inventory shortfall.
    if (!order.inventoryIssue) {
      for (const item of order.items) {
        const product = byId.get(String(item.product));
        product.stock -= item.qty;
        await product.save();
      }
    }
    order.payment.status = "paid";
    order.payment.razorpayPaymentId = payment.id;
    if (signature) order.payment.razorpaySignature = signature;
    order.payment.paidAt = new Date();
    await order.save();

    const cart = order.cart
      ? await Cart.findById(order.cart).session(session)
      : null;
    if (cart) {
      const purchased = new Map(
        order.items.map((item) => [String(item.product), item.qty]),
      );
      for (const item of cart.items)
        item.qty -= purchased.get(String(item.product)) || 0;
      cart.items = cart.items.filter((item) => item.qty > 0);
      await cart.save();
    }
    return order;
  });
}

exports.verify = async (req, res) => {
  const { razorpay_order_id, razorpay_payment_id, razorpay_signature } =
    req.body;
  const order = await Order.findOne({
    "payment.razorpayOrderId": razorpay_order_id,
  });
  if (!order) fail(404, "Order not found");
  const message = order.payment.razorpayOrderId + "|" + razorpay_payment_id;
  if (!process.env.RAZORPAY_KEY_SECRET)
    fail(503, "Payment verification unavailable");
  if (!matches(message, razorpay_signature, process.env.RAZORPAY_KEY_SECRET)) {
    await Order.updateOne(
      { _id: order.id, "payment.status": "pending" },
      { $set: { "payment.status": "failed" }, $inc: { __v: 1 } },
    );
    fail(400, "Invalid payment signature");
  }
  if (
    order.payment.status === "paid" &&
    order.payment.razorpayPaymentId === razorpay_payment_id
  ) {
    await Order.updateOne(
      { _id: order.id, "payment.razorpaySignature": { $exists: false } },
      {
        $set: { "payment.razorpaySignature": razorpay_signature },
        $inc: { __v: 1 },
      },
    );
    return send(res, { orderId: order.id, paymentStatus: "paid" });
  }

  let payment;
  try {
    payment = await getRazorpay().payments.fetch(razorpay_payment_id);
  } catch (error) {
    if (error.statusCode === 400 || error.statusCode === 404)
      fail(400, "Razorpay payment not found");
    fail(502, "Could not check payment with Razorpay");
  }
  if (
    payment?.id !== razorpay_payment_id ||
    !paymentDetailsMatch(order, payment)
  )
    fail(400, "Payment details do not match the order");
  if (payment.status !== "captured")
    fail(409, "Payment has not been captured yet");
  const paid = await settle(order.id, payment, razorpay_signature);
  send(res, { orderId: paid.id, paymentStatus: paid.payment.status });
};

exports.webhook = async (req, res) => {
  if (!process.env.RAZORPAY_WEBHOOK_SECRET) fail(503, "Webhook unavailable");
  if (
    !Buffer.isBuffer(req.body) ||
    !matches(
      req.body,
      req.get("x-razorpay-signature"),
      process.env.RAZORPAY_WEBHOOK_SECRET,
    )
  ) {
    fail(400, "Invalid webhook signature");
  }
  let event;
  try {
    event = JSON.parse(req.body.toString("utf8"));
  } catch {
    fail(400, "Invalid webhook JSON");
  }
  if (!["payment.captured", "payment.failed"].includes(event?.event))
    return send(res, { received: true });
  const payment = event.payload?.payment?.entity;
  if (typeof payment?.id !== "string" || typeof payment.order_id !== "string")
    fail(400, "Missing webhook payment");
  const order = await Order.findOne({
    "payment.razorpayOrderId": payment.order_id,
  });
  if (!order) return send(res, { received: true });
  if (!paymentDetailsMatch(order, payment))
    fail(400, "Payment details do not match the order");
  if (event.event === "payment.captured") await settle(order.id, payment);
  else
    await Order.updateOne(
      { _id: order.id, "payment.status": "pending" },
      { $set: { "payment.status": "failed" }, $inc: { __v: 1 } },
    );
  send(res, { received: true });
};
