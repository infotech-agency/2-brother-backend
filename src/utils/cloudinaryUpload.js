const getCloudinary = require('../config/cloudinary');

function upload(file, folder) {
  return new Promise((resolve, reject) => {
    const stream = getCloudinary().uploader.upload_stream({
      folder, resource_type: 'image', allowed_formats: ['jpg', 'jpeg', 'png', 'webp']
    }, (error, result) => {
      if (error) return reject(Object.assign(new Error('Image upload failed'), { status: 502, cause: error }));
      resolve({ url: result.secure_url, public_id: result.public_id });
    });
    stream.on('error', reject);
    stream.end(file.buffer);
  });
}

async function remove(images) {
  const results = await Promise.allSettled(images.map(image =>
    Promise.resolve().then(() => getCloudinary().uploader.destroy(image.public_id, { invalidate: true }))));
  results.forEach((result, index) => {
    if (result.status === 'rejected' || !['ok', 'not found'].includes(result.value?.result)) {
      console.error('Cloudinary cleanup needs retry:', images[index].public_id);
    }
  });
}

module.exports = { upload, remove };
