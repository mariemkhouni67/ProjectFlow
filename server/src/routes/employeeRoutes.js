import { Router } from 'express';
import {
  getAllEmployees,
  getEmployeeById,
  createEmployee,
  updateEmployee,
  deleteEmployee,
} from '../controllers/employeeController.js';
import { authenticate, authorizeRoles } from '../middlewares/auth.js';

const router = Router();

router.get('/', authenticate, authorizeRoles('ADMIN', 'PROJECT_MANAGER'), getAllEmployees);
router.get('/:id', authenticate, authorizeRoles('ADMIN', 'PROJECT_MANAGER'), getEmployeeById);
router.post('/', authenticate, authorizeRoles('ADMIN'), createEmployee);
router.put('/:id', authenticate, authorizeRoles('ADMIN'), updateEmployee);
router.delete('/:id', authenticate, authorizeRoles('ADMIN'), deleteEmployee);

export default router;
