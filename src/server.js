require("dotenv").config({ quiet: true });
const mongoose = require("mongoose");
const connect = require("./config/db");
const app = require("./app");
console.log(process.env.MONGO_URI);
async function start() {
  if (!process.env.MONGO_URI || (process.env.JWT_SECRET || "").length < 32) {
    throw new Error("Set MONGO_URI and a JWT_SECRET of at least 32 characters");
  }
  const fee = process.env.SHIPPING_CHARGE || "0";
  if (!/^(?:0|[1-9]\d{0,7})(?:\.\d{1,2})?$/.test(fee))
    throw new Error("Invalid SHIPPING_CHARGE");
  await connect();
  await Promise.all(
    Object.values(mongoose.models).map((model) => model.init()),
  );
  const server = app.listen(Number(process.env.PORT || 4000), () => {
    console.log("Cooktech API listening on port " + server.address().port);
  });
  const stop = () => server.close(() => mongoose.disconnect());
  process.once("SIGINT", stop);
  process.once("SIGTERM", stop);
}

start().catch(async (error) => {
  console.error("Startup failed:", error.message);
  await mongoose.disconnect();
  process.exitCode = 1;
});
