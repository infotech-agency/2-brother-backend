const { Schema, model } = require("mongoose");

const item = new Schema(
  {
    product: { type: Schema.Types.ObjectId, ref: "Product", required: true },
    qty: { type: Number, required: true, min: 1, validate: Number.isInteger },
  },
  { _id: false },
);

module.exports = model(
  "Cart",
  new Schema(
    {
      user: {
        type: Schema.Types.ObjectId,
        ref: "User",
        unique: true,
        sparse: true,
      },
      guestId: { type: String, unique: true, sparse: true },
      items: [item],
    },
    { timestamps: true, optimisticConcurrency: true },
  ),
);
