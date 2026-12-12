const getCloudinary = require('../config/cloudinary');

// function upload(file, folder) {
//   return new Promise((resolve, reject) => {
//     const stream = getCloudinary().uploader.upload_stream({
//       folder, resource_type: 'image', allowed_formats: ['jpg', 'jpeg', 'png', 'webp']
//     }, (error, result) => {
//       if (error) return reject(Object.assign(new Error('Image upload failed'), { status: 502, cause: error }));
//       resolve({ url: result.secure_url, public_id: result.public_id });
//     });
//     stream.on('error', reject);
//     stream.end(file.buffer);
//   });
// }

function upload(file, folder) {
  return new Promise((resolve, reject) => {
    let settled = false;

    function fail(error) {
      if (settled) return;
      settled = true;

      // Log only selected fields. Never log the full error or request.
      const providerStatus = [
        error?.http_code,
        error?.statusCode,
        error?.status,
      ].map(Number).find(code => Number.isInteger(code) && code >= 400 && code <= 599);

      const message = String(error?.message || 'No provider message')
        .replace(/(?:https?|mongodb(?:\+srv)?|cloudinary):\/\/\S+/gi, '[redacted URL]')
        .replace(/\b(api[_ -]?(?:key|secret)|signature|authorization|password|token)\b\s*[:=]\s*["']?[^,\s"']+/gi, '$1=[redacted]')
        .replace(/\bBearer\s+\S+/gi, 'Bearer [redacted]')
        .replace(/[\r\n]+/g, ' ')
        .slice(0, 250);

      console.error('[Cloudinary upload failed]', {
        status: providerStatus,
        message,
      });

      reject(Object.assign(new Error('Image upload failed'), { status: 502 }));
    }

    try {
      const stream = getCloudinary().uploader.upload_stream(
        {
          folder,
          resource_type: 'image',
          allowed_formats: ['jpg', 'jpeg', 'png', 'webp'],
        },
        (error, result) => {
          if (error) return fail(error);
          if (settled) return;

          settled = true;
          resolve({ url: result.secure_url, public_id: result.public_id });
        }
      );

      stream.on('error', fail);
      stream.end(file.buffer);
    } catch (error) {
      fail(error);
    }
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
