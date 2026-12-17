import { uploadBuffer, isCloudinaryConfigured } from '../config/cloudinary.js';
import ApiError from '../utils/ApiError.js';
import asyncHandler from '../utils/asyncHandler.js';
import { sendSuccess } from '../utils/response.js';

/** GET /api/uploads/status - admin (checks Cloudinary configuration) */
export const uploadStatus = asyncHandler(async (_req, res) => {
  return sendSuccess(res, {
    configured: isCloudinaryConfigured(),
    provider: 'cloudinary',
  });
});

/** POST /api/uploads/image - admin (multipart field: image). Supports image or video. */
export const uploadImage = asyncHandler(async (req, res) => {
  if (!isCloudinaryConfigured()) {
    throw new ApiError(
      503,
      'Cloudinary is not configured. Add CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY and CLOUDINARY_API_SECRET to backend/.env.',
    );
  }

  if (!req.file) {
    throw ApiError.badRequest('Please choose an image or video file to upload (multipart field: image).');
  }

  const isVideo = String(req.file.mimetype || '').startsWith('video/');
  const allowedImages = ['image/jpeg', 'image/png', 'image/webp', 'image/avif', 'image/gif'];
  const allowedVideos = ['video/mp4', 'video/webm', 'video/quicktime', 'video/x-m4v'];

  if (isVideo) {
    if (!allowedVideos.includes(req.file.mimetype)) {
      throw ApiError.badRequest('Only MP4, WebM, or MOV videos are allowed.');
    }
  } else if (!allowedImages.includes(req.file.mimetype)) {
    throw ApiError.badRequest('Only JPG, PNG, WebP, AVIF, GIF images or MP4/WebM/MOV videos are allowed.');
  }

  const result = await uploadBuffer(
    req.file.buffer,
    isVideo
      ? { resource_type: 'video' }
      : {
          resource_type: 'image',
          transformation: [
            { width: 1400, height: 1400, crop: 'limit' },
            { quality: 'auto:good', fetch_format: 'auto' },
          ],
        },
  );

  return sendSuccess(
    res,
    {
      url: result.secure_url,
      publicId: result.public_id,
      width: result.width,
      height: result.height,
      format: result.format,
      bytes: result.bytes,
      resourceType: result.resource_type || (isVideo ? 'video' : 'image'),
    },
    201,
    isVideo ? 'Video uploaded to Cloudinary.' : 'Image uploaded to Cloudinary.',
  );
});
