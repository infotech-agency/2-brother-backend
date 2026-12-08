const { Schema, model } = require("mongoose");

const imageSchema = new Schema(
  { url: String, public_id: String },
  { _id: false },
);
const specificationSchema = new Schema(
  {
    key: { type: String, required: true },
    value: { type: String, required: true },
  },
  { _id: false },
);

module.exports = model(
  "Product",
  new Schema(
    {
      name: { type: String, required: true, trim: true },
      slug: { type: String, required: true, unique: true },
      itemCode: {
        type: String,
        required: true,
        unique: true,
        uppercase: true,
        trim: true,
      },
      category: {
        type: Schema.Types.ObjectId,
        ref: "Category",
        required: true,
        index: true,
      },
      description: { type: String, required: true },
      dimensions: String,
      material: String,
      capacity: String,
      power: String,
      price: { type: Number, required: true, min: 0 },
      stock: {
        type: Number,
        required: true,
        min: 0,
        validate: Number.isInteger,
      },
      specifications: [specificationSchema],
      images: { type: [imageSchema], validate: (images) => images.length <= 5 },
      isActive: { type: Boolean, default: true },
    },
    { timestamps: true, optimisticConcurrency: true },
  ),
);
