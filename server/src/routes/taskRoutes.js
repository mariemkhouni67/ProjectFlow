import { Router } from 'express';
import {
  getAllTasks,
  getTaskById,
  createTask,
  updateTask,
  updateTaskStatus,
  assignTask,
  updateTaskPriority,
  deleteTask,
} from '../controllers/taskController.js';
import { authenticate, authorizeRoles } from '../middlewares/auth.js';

const router = Router();

router.get('/', authenticate, getAllTasks);
router.get('/:id', authenticate, getTaskById);
router.post('/', authenticate, authorizeRoles('PROJECT_MANAGER'), createTask);
router.put('/:id', authenticate, authorizeRoles('PROJECT_MANAGER', 'EMPLOYEE'), updateTask);
router.patch('/:id/status', authenticate, authorizeRoles('PROJECT_MANAGER', 'EMPLOYEE'), updateTaskStatus);
router.patch('/:id/assign', authenticate, authorizeRoles('PROJECT_MANAGER'), assignTask);
router.patch('/:id/priority', authenticate, authorizeRoles('PROJECT_MANAGER'), updateTaskPriority);
router.delete('/:id', authenticate, authorizeRoles('PROJECT_MANAGER'), deleteTask);

export default router;
