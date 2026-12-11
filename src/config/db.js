
const mongoose = require("mongoose");

module.exports = async () => {
  try {
    console.log("Connecting to MongoDB...");

    const connection = await mongoose.connect(
      process.env.MONGO_URI,
      {
        serverSelectionTimeoutMS: 20000,
        connectTimeoutMS: 20000,
      }
    );

    console.log("MONGODB_CONNECTED");
    console.log("Database:", connection.connection.name);

    return connection;
  } catch (error) {
    console.error("MONGODB_CONNECTION_ERROR");
    console.error("Error:", error.message);
    console.error("Code:", error.code);
    throw error;
  }
};
