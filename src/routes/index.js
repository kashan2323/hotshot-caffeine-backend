import { Router } from 'express';
import authRoutes from './authRoutes.js';
import categoryRoutes from './categoryRoutes.js';
import productRoutes from './productRoutes.js';
import orderRoutes from './orderRoutes.js';
import messageRoutes from './messageRoutes.js';
import reviewRoutes from './reviewRoutes.js';
import reportRoutes from './reportRoutes.js';
import settingRoutes from './settingRoutes.js';
import promoRoutes from './promoRoutes.js';
import dashboardRoutes from './dashboardRoutes.js';
import heroSlideRoutes from './heroSlideRoutes.js';
import uploadRoutes from './uploadRoutes.js';

const router = Router();

router.use('/auth', authRoutes);
router.use('/categories', categoryRoutes);
router.use('/products', productRoutes);
router.use('/orders', orderRoutes);
router.use('/messages', messageRoutes);
router.use('/reviews', reviewRoutes);
router.use('/reports', reportRoutes);
router.use('/settings', settingRoutes);
router.use('/promos', promoRoutes);
router.use('/dashboard', dashboardRoutes);
router.use('/hero-slides', heroSlideRoutes);
router.use('/uploads', uploadRoutes);

export default router;
