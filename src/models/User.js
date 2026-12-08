const { Schema, model } = require("mongoose");
module.exports = model(
  "User",
  new Schema(
    {
      googleId: { type: String, required: true, unique: true },
      name: String,
      email: { type: String, required: true, lowercase: true, index: true },
      avatar: String,
    },
    { timestamps: true },
  ),
);
