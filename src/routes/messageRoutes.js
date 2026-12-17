import { Router } from 'express';
import { body } from 'express-validator';
import {
  createMessage,
  deleteMessage,
  getMessage,
  listMessages,
  updateMessageStatus,
} from '../controllers/messageController.js';
import { protectAdmin } from '../middleware/auth.js';
import validate from '../middleware/validate.js';

const router = Router();

router.post(
  '/',
  body('name').trim().notEmpty().withMessage('Name is required.').isLength({ max: 100 }),
  body('email').trim().isEmail().withMessage('A valid email is required.'),
  body('message').trim().notEmpty().withMessage('Message is required.').isLength({ max: 5000 }),
  body('phone').optional({ values: 'falsy' }).trim().isLength({ max: 25 }),
  body('subject').optional().trim().isLength({ max: 150 }),
  validate,
  createMessage,
);

router.get('/', protectAdmin, listMessages);
router.get('/:id', protectAdmin, getMessage);

router.patch(
  '/:id/status',
  protectAdmin,
  body('status').isIn(['new', 'read', 'replied', 'archived']).withMessage('Invalid message status.'),
  validate,
  updateMessageStatus,
);

router.delete('/:id', protectAdmin, deleteMessage);

export default router;
