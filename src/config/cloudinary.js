// const { v2: cloudinary } = require("cloudinary");

// module.exports = function getCloudinary() {
//   cloudinary.config({
//     cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
//     api_key: process.env.CLOUDINARY_API_KEY,
//     api_secret: process.env.CLOUDINARY_API_SECRET,
//   });
//   return cloudinary;
// };

const { v2: cloudinary } = require('cloudinary');

module.exports = function getCloudinary() {
  const cloud_name = process.env.CLOUDINARY_CLOUD_NAME?.trim();
  const api_key = process.env.CLOUDINARY_API_KEY?.trim();
  const api_secret = process.env.CLOUDINARY_API_SECRET?.trim();

  if (!cloud_name || !api_key || !api_secret) {
    const missing = [
      !cloud_name && 'CLOUDINARY_CLOUD_NAME',
      !api_key && 'CLOUDINARY_API_KEY',
      !api_secret && 'CLOUDINARY_API_SECRET',
    ].filter(Boolean);

    throw new Error(`Missing Cloudinary configuration: ${missing.join(', ')}`);
  }

  cloudinary.config({ cloud_name, api_key, api_secret });
  return cloudinary;
};