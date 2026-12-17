import { Router } from 'express';
import { body } from 'express-validator';
import {
  createReview,
  deleteReview,
  getReview,
  listReviews,
  toggleReviewApproval,
  updateReview,
} from '../controllers/reviewController.js';
import { optionalCustomer, protectAdmin } from '../middleware/auth.js';
import validate from '../middleware/validate.js';

const router = Router();

router.get('/', optionalCustomer, listReviews);
router.get('/:id', optionalCustomer, getReview);

router.post(
  '/',
  body('name').trim().notEmpty().withMessage('Name is required.').isLength({ max: 100 }),
  body('text').trim().notEmpty().withMessage('Review text is required.').isLength({ max: 2000 }),
  body('rating').optional().isInt({ min: 1, max: 5 }).withMessage('Rating must be 1–5.'),
  validate,
  createReview,
);

router.put(
  '/:id',
  protectAdmin,
  body('rating').optional().isInt({ min: 1, max: 5 }).withMessage('Rating must be 1–5.'),
  validate,
  updateReview,
);

router.patch('/:id/approval', protectAdmin, toggleReviewApproval);
router.delete('/:id', protectAdmin, deleteReview);

export default router;
