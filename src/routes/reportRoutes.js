import { Router } from 'express';
import { body } from 'express-validator';
import {
  closeStoreAndSaveReport,
  deleteReport,
  getDailyReport,
  getReport,
  listReportDates,
  listReports,
  reopenStore,
} from '../controllers/reportController.js';
import { protectAdmin } from '../middleware/auth.js';
import validate from '../middleware/validate.js';

const router = Router();

router.get('/daily', protectAdmin, getDailyReport);
router.get('/dates', protectAdmin, listReportDates);

router.post(
  '/close-store',
  protectAdmin,
  body('date').optional().matches(/^\d{4}-\d{2}-\d{2}$/).withMessage('Date must be YYYY-MM-DD.'),
  validate,
  closeStoreAndSaveReport,
);

router.post('/open-store', protectAdmin, reopenStore);

router.get('/', protectAdmin, listReports);
router.get('/:id', protectAdmin, getReport);
router.delete('/:id', protectAdmin, deleteReport);

export default router;
