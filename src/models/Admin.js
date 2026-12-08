const { Schema, model } = require("mongoose");
module.exports = model(
  "Admin",
  new Schema(
    {
      email: {
        type: String,
        required: true,
        unique: true,
        lowercase: true,
        trim: true,
      },
      password: { type: String, required: true, select: false },
    },
    { timestamps: true },
  ),
);
