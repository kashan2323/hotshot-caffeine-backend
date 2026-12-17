import { Router } from 'express';
import { body } from 'express-validator';
import {
  createProduct,
  deleteProduct,
  getProduct,
  listProducts,
  patchProduct,
  productSummary,
  updateProduct,
} from '../controllers/productController.js';
import { protectAdmin, optionalCustomer } from '../middleware/auth.js';
import validate from '../middleware/validate.js';

const router = Router();

const productValidators = [
  body('name').trim().notEmpty().withMessage('Product name is required.').isLength({ max: 120 }),
  body('category').trim().notEmpty().withMessage('Category is required.'),
  body('price').isNumeric().withMessage('Price must be a number.').custom((value) => Number(value) >= 0),
  body('rating').optional().isFloat({ min: 0, max: 5 }).withMessage('Rating must be 0–5.'),
  body('reviews').optional().isInt({ min: 0 }).withMessage('Reviews must be 0 or more.'),
  body('kcal').optional().isInt({ min: 0 }).withMessage('Calories must be 0 or more.'),
  body('featured').optional().isBoolean(),
  body('available').optional().isBoolean(),
];

router.get('/', optionalCustomer, listProducts);
router.get('/meta/summary', protectAdmin, productSummary);
router.get('/:id', optionalCustomer, getProduct);

router.post('/', protectAdmin, productValidators, validate, createProduct);
router.put('/:id', protectAdmin, productValidators, validate, updateProduct);
router.patch('/:id', protectAdmin, validate, patchProduct);
router.delete('/:id', protectAdmin, deleteProduct);

export default router;
