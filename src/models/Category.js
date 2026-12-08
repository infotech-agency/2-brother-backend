const { Schema, model } = require("mongoose");
module.exports = model(
  "Category",
  new Schema(
    {
      name: { type: String, required: true, trim: true },
      slug: { type: String, required: true, unique: true },
      description: String,
      image: { url: String, public_id: String },
      isActive: { type: Boolean, default: true },
    },
    { timestamps: true, optimisticConcurrency: true },
  ),
);
