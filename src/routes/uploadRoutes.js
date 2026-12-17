import { Router } from 'express';
import multer from 'multer';
import { uploadImage, uploadStatus } from '../controllers/uploadController.js';
import { protectAdmin } from '../middleware/auth.js';

const router = Router();

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 50 * 1024 * 1024, files: 1 },
  fileFilter: (_req, file, callback) => {
    const ok = file.mimetype && (file.mimetype.startsWith('image/') || file.mimetype.startsWith('video/'));
    if (ok) {
      callback(null, true);
      return;
    }
    const error = new Error('Only image or video files can be uploaded.');
    error.statusCode = 400;
    callback(error, false);
  },
});

router.get('/status', protectAdmin, uploadStatus);
router.post('/image', protectAdmin, upload.single('image'), uploadImage);

export default router;
