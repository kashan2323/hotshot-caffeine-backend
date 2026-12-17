import { v2 as cloudinary } from 'cloudinary';
import env from './env.js';

const configured = Boolean(
  env.cloudinaryCloudName && env.cloudinaryApiKey && env.cloudinaryApiSecret,
);

if (configured) {
  cloudinary.config({
    cloud_name: env.cloudinaryCloudName,
    api_key: env.cloudinaryApiKey,
    api_secret: env.cloudinaryApiSecret,
    secure: true,
  });
}

export function isCloudinaryConfigured() {
  return configured;
}

/**
 * Upload a file buffer to Cloudinary using an upload stream.
 * Returns the full Cloudinary result (secure_url, public_id, ...).
 */
export function uploadBuffer(buffer, options = {}) {
  if (!configured) {
    const error = new Error(
      'Cloudinary is not configured. Add CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY and CLOUDINARY_API_SECRET to backend/.env.',
    );
    error.statusCode = 503;
    throw error;
  }

  if (!buffer || !Buffer.isBuffer(buffer) || buffer.length === 0) {
    const error = new Error('Image file is empty.');
    error.statusCode = 400;
    throw error;
  }

  return new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(
      {
        folder: env.cloudinaryFolder,
        resource_type: 'image',
        unique_filename: true,
        overwrite: false,
        ...options,
      },
      (error, result) => {
        if (error) {
          const uploadError = new Error(error.message || 'Cloudinary upload failed.');
          uploadError.statusCode = 502;
          reject(uploadError);
          return;
        }
        resolve(result);
      },
    );

    stream.end(buffer);
  });
}

export default cloudinary;
