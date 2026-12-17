import { Router } from 'express';
import { body } from 'express-validator';
import {
  closeStore,
  getSettings,
  openStore,
  testWhatsApp,
  updateAdminPin,
  updateSettings,
} from '../controllers/settingController.js';
import { protectAdmin } from '../middleware/auth.js';
import validate from '../middleware/validate.js';

const router = Router();

router.get('/', getSettings);

router.put(
  '/',
  protectAdmin,
  body('taxRate').optional().isFloat({ min: 0, max: 100 }),
  body('deliveryFee').optional().isFloat({ min: 0 }),
  body('freeDeliveryAt').optional().isFloat({ min: 0 }),
  validate,
  updateSettings,
);

router.put(
  '/pin',
  protectAdmin,
  body('newPin').isLength({ min: 4 }).withMessage('New PIN must be at least 4 characters.'),
  validate,
  updateAdminPin,
);

router.post('/store/open', protectAdmin, openStore);
router.post('/store/close', protectAdmin, closeStore);
router.post('/whatsapp/test', protectAdmin, testWhatsApp);

export default router;
