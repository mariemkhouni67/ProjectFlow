import { Router } from 'express';
import { getActivityLogs } from '../controllers/activityLogController.js';
import { authenticate } from '../middlewares/auth.js';

const router = Router();

// Lecture seule uniquement : aucune route de création, modification ou suppression exposée
router.get('/', authenticate, getActivityLogs);

export default router;
