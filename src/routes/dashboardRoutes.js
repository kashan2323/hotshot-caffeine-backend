import { Router } from 'express';
import {
  getDashboard,
  getRecentOrders,
  getTopProducts,
} from '../controllers/dashboardController.js';
import { protectAdmin } from '../middleware/auth.js';

const router = Router();

router.get('/stats', protectAdmin, getDashboard);
router.get('/recent-orders', protectAdmin, getRecentOrders);
router.get('/top-products', protectAdmin, getTopProducts);

export default router;
