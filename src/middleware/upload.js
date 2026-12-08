const multer = require('multer');
const { fail } = require('../utils/http');

const uploader = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024, files: 5, fields: 25, fieldSize: 65536 },
  fileFilter(req, file, callback) {
    if (/\.(jpe?g|png|webp)$/i.test(file.originalname) && /^image\/(jpe?g|png|webp)$/.test(file.mimetype)) {
      return callback(null, true);
    }
    callback(Object.assign(new Error('Only JPG, PNG and WebP images are allowed'), { status: 400 }));
  }
});

function checkImages(req, res, next) {
  for (const file of req.files || (req.file ? [req.file] : [])) {
    const bytes = file.buffer;
    const jpeg = bytes.subarray(0, 3).equals(Buffer.from([255, 216, 255]));
    const png = bytes.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]));
    const webp = bytes.toString('ascii', 0, 4) === 'RIFF' && bytes.toString('ascii', 8, 12) === 'WEBP';
    if (!jpeg && !png && !webp) fail(400, 'Invalid image file');
  }
  next();
}

module.exports = { products: [uploader.array('images', 5), checkImages], category: [uploader.single('image'), checkImages] };
