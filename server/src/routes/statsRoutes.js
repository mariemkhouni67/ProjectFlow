import { Router } from 'express';
import { getDashboardStats } from '../controllers/statsController.js';
import { authenticate } from '../middlewares/auth.js';

const router = Router();

router.get('/dashboard', authenticate, getDashboardStats);

export default router;
