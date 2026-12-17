import { Router } from 'express';
import { body } from 'express-validator';
import {
  createPromo,
  deletePromo,
  listPromos,
  updatePromo,
  validatePromo,
} from '../controllers/promoController.js';
import { optionalCustomer, protectAdmin } from '../middleware/auth.js';
import validate from '../middleware/validate.js';

const router = Router();

router.post(
  '/validate',
  body('code').trim().notEmpty().withMessage('Promo code is required.'),
  body('subtotal').optional().isFloat({ min: 0 }),
  validate,
  validatePromo,
);

router.get('/', optionalCustomer, listPromos);

router.post(
  '/',
  protectAdmin,
  body('code').trim().notEmpty().withMessage('Promo code is required.'),
  body('type').isIn(['percent', 'flat', 'shipping']).withMessage('Invalid promo type.'),
  body('value').optional().isFloat({ min: 0 }),
  body('minSubtotal').optional().isFloat({ min: 0 }),
  validate,
  createPromo,
);

router.put('/:id', protectAdmin, updatePromo);
router.delete('/:id', protectAdmin, deletePromo);

export default router;
