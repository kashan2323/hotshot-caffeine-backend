import { Router } from 'express';
import { body } from 'express-validator';
import {
  createHeroSlide,
  deleteHeroSlide,
  listHeroSlides,
  updateHeroSlide,
} from '../controllers/heroSlideController.js';
import { optionalCustomer, protectAdmin } from '../middleware/auth.js';
import validate from '../middleware/validate.js';

const router = Router();

router.get('/', optionalCustomer, listHeroSlides);

router.post(
  '/',
  protectAdmin,
  body('id').isInt({ min: 1 }).withMessage('Slide id must be a positive number.'),
  body('title').trim().notEmpty().withMessage('Title is required.'),
  validate,
  createHeroSlide,
);

router.put('/:id', protectAdmin, updateHeroSlide);
router.delete('/:id', protectAdmin, deleteHeroSlide);

export default router;
