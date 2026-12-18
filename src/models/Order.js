const { Schema, model } = require("mongoose");

const item = new Schema(
  {
    product: { type: Schema.Types.ObjectId, ref: "Product", required: true },
    name: String,
    itemCode: String,
    image: String,
    price: Number,
    qty: Number,
    lineTotal: Number,
  },
  { _id: false },
);

const schema = new Schema(
  {
    orderNumber: { type: String, required: true, unique: true },
    user: { type: Schema.Types.ObjectId, ref: "User", index: true },
    cart: { type: Schema.Types.ObjectId, ref: "Cart" },
    isGuest: { type: Boolean, required: true },
    customer: {
      name: String,
      phone: String,
      email: String,
      gstNumber: String,
      address: {
        line1: String,
        line2: String,
        city: String,
        state: String,
        pincode: String,
      },
    },
    items: [item],
    subtotal: Number,
    gstAmount: Number,
    shippingCharge: Number,
    totalAmount: Number,
    fulfillmentMethod: {
      type: String,
      enum: ["delivery", "pickup"],
      default: "delivery",
    },
    payment: {
      method: { type: String, default: "razorpay" },
      razorpayOrderId: { type: String, unique: true, sparse: true },
      razorpayPaymentId: { type: String, unique: true, sparse: true },
      razorpaySignature: { type: String, select: false },
      status: {
        type: String,
        enum: ["pending", "paid", "failed"],
        default: "pending",
      },
      paidAt: Date,
    },
    inventoryIssue: { type: Boolean, default: false },
    orderStatus: {
      type: String,
      enum: [
        "placed",
        "packed",
        "shipped",
        "delivered",
        "cancelled",
        "picked_up",
      ],
      default: "placed",
    },
    shipping: {
      courierName: String,
      trackingNumber: String,
      shippedAt: Date,
      deliveredAt: Date,
      pickedUpAt: Date,
    },
  },
  { timestamps: true, optimisticConcurrency: true },
);

schema.index({ "payment.status": 1, createdAt: -1 });
schema.index({ "customer.email": 1, "payment.status": 1 });
module.exports = model("Order", schema);
