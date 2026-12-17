import { Router } from 'express';
import { body } from 'express-validator';
import {
  createOrder,
  deleteCancelledOrders,
  deleteOrder,
  getMyOrders,
  getOrder,
  listOrders,
  resendOrderWhatsApp,
  updateOrder,
  updateOrderStatus,
} from '../controllers/orderController.js';
import { optionalCustomer, protectAdmin } from '../middleware/auth.js';
import validate from '../middleware/validate.js';

const router = Router();

router.post(
  '/',
  optionalCustomer,
  body('items').isArray({ min: 1 }).withMessage('Order must contain at least one item.'),
  body('items.*.id').notEmpty().withMessage('Item id is required.'),
  body('items.*.name').notEmpty().withMessage('Item name is required.'),
  body('items.*.price').isNumeric().withMessage('Item price must be numeric.'),
  body('items.*.qty').isInt({ min: 1 }).withMessage('Item quantity must be at least 1.'),
  body('customer.name').trim().notEmpty().withMessage('Customer name is required.'),
  body('customer.phone').trim().notEmpty().withMessage('Customer phone is required.'),
  body('customer.email').optional({ values: 'falsy' }).isEmail().withMessage('Enter a valid email.'),
  body('customer.deliveryType').optional().isIn(['delivery', 'pickup']),
  validate,
  createOrder,
);

router.get('/my', optionalCustomer, getMyOrders);
router.delete('/cancelled', protectAdmin, deleteCancelledOrders);

router.get('/', protectAdmin, listOrders);
router.get('/:id', optionalCustomer, getOrder);

router.patch(
  '/:id/status',
  protectAdmin,
  body('status')
    .isIn(['pending', 'preparing', 'ready', 'delivered', 'cancelled'])
    .withMessage('Invalid order status.'),
  validate,
  updateOrderStatus,
);

router.post('/:id/whatsapp', protectAdmin, resendOrderWhatsApp);
router.patch('/:id', protectAdmin, updateOrder);
router.delete('/:id', protectAdmin, deleteOrder);

export default router;
