import { Router } from 'express';
import { body } from 'express-validator';
import {
  createCategory,
  deleteCategory,
  getCategory,
  listCategories,
  updateCategory,
} from '../controllers/categoryController.js';
import { protectAdmin, optionalCustomer } from '../middleware/auth.js';
import validate from '../middleware/validate.js';

const router = Router();

router.get('/', optionalCustomer, listCategories);
router.get('/:id', optionalCustomer, getCategory);

router.post(
  '/',
  protectAdmin,
  body('name').trim().notEmpty().withMessage('Category name is required.'),
  body('order').optional().isInt({ min: 0 }),
  validate,
  createCategory,
);

router.put(
  '/:id',
  protectAdmin,
  body('name').optional().trim().notEmpty().withMessage('Category name cannot be empty.'),
  validate,
  updateCategory,
);

router.delete('/:id', protectAdmin, deleteCategory);

export default router;
