import { Router } from 'express';
import { body } from 'express-validator';
import {
  adminLogin,
  adminMe,
  customerLogin,
  customerMe,
  requestCustomerOtp,
  updateCustomerProfile,
  verifyCustomerOtp,
} from '../controllers/authController.js';
import { protectAdmin, protectCustomer } from '../middleware/auth.js';
import validate from '../middleware/validate.js';

const router = Router();

router.post(
  '/admin/login',
  body('pin').notEmpty().withMessage('Admin PIN is required.'),
  validate,
  adminLogin,
);

router.get('/admin/me', protectAdmin, adminMe);

router.post(
  '/customer/request-otp',
  body('phone')
    .trim()
    .notEmpty()
    .withMessage('Phone number is required.')
    .isLength({ min: 6, max: 25 })
    .withMessage('Enter a valid phone number.'),
  body('name').optional().trim().isLength({ max: 80 }),
  validate,
  requestCustomerOtp,
);

router.post(
  '/customer/verify-otp',
  body('phone')
    .trim()
    .notEmpty()
    .withMessage('Phone number is required.')
    .isLength({ min: 6, max: 25 })
    .withMessage('Enter a valid phone number.'),
  body('otp')
    .trim()
    .notEmpty()
    .withMessage('OTP code is required.')
    .isLength({ min: 6, max: 6 })
    .withMessage('OTP must be 6 digits.')
    .isNumeric()
    .withMessage('OTP must be numeric.'),
  body('name').optional().trim().isLength({ max: 80 }),
  body('email').optional({ values: 'falsy' }).trim().isEmail().withMessage('Enter a valid email.'),
  validate,
  verifyCustomerOtp,
);

router.post(
  '/customer/login',
  body('phone')
    .trim()
    .notEmpty()
    .withMessage('Phone number is required.')
    .isLength({ min: 6, max: 25 })
    .withMessage('Enter a valid phone number.'),
  body('name').optional().trim().isLength({ max: 80 }),
  body('email').optional({ values: 'falsy' }).trim().isEmail().withMessage('Enter a valid email.'),
  validate,
  customerLogin,
);

router.get('/customer/me', protectCustomer, customerMe);

router.patch(
  '/customer/me',
  protectCustomer,
  body('name').optional().trim().isLength({ min: 1, max: 80 }),
  body('email').optional({ values: 'falsy' }).trim().isEmail().withMessage('Enter a valid email.'),
  validate,
  updateCustomerProfile,
);

export default router;
