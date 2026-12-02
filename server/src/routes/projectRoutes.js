import { Router } from 'express';
import {
  getAllProjects,
  getProjectById,
  createProject,
  updateProject,
  deleteProject,
} from '../controllers/projectController.js';
import { authenticate, authorizeRoles } from '../middlewares/auth.js';

const router = Router();

// Tout utilisateur authentifié peut consulter les projets (selon son périmètre d'autorisation)
router.get('/', authenticate, getAllProjects);
router.get('/:id', authenticate, getProjectById);

// Seul le Chef de projet peut créer, modifier et supprimer des projets
router.post('/', authenticate, authorizeRoles('PROJECT_MANAGER'), createProject);
router.put('/:id', authenticate, authorizeRoles('PROJECT_MANAGER'), updateProject);
router.delete('/:id', authenticate, authorizeRoles('PROJECT_MANAGER'), deleteProject);

export default router;
