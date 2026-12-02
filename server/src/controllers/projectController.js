import prisma from '../prisma.js';
import {
  buildProjectProgress,
  computeProjectStatus,
  toDateOnlyString,
  validateTaskDueDate,
} from '../services/projectStatusService.js';
import { recordActivity } from '../services/activityLogService.js';

const PROJECT_INCLUDE = {
  createdBy: {
    select: { id: true, fullName: true, email: true, role: true },
  },
  members: {
    include: {
      employee: {
        select: {
          id: true,
          userId: true,
          jobTitle: true,
          department: true,
          user: {
            select: { id: true, fullName: true, email: true, role: true, isActive: true },
          },
        },
      },
    },
    orderBy: { joinedAt: 'asc' },
  },
  tasks: {
    select: {
      id: true,
      title: true,
      description: true,
      status: true,
      priority: true,
      dueDate: true,
      completedAt: true,
      projectId: true,
      assignedToId: true,
      assignedTo: {
        select: { id: true, fullName: true, email: true, role: true },
      },
      createdAt: true,
    },
    orderBy: { dueDate: 'asc' },
  },
  _count: {
    select: { tasks: true },
  },
};

function enrichProject(project) {
  const summary = buildProjectProgress(project.tasks || []);
  const formattedMembers = (project.members || []).map((pm) => ({
    membershipId: pm.id,
    employeeId: pm.employeeId,
    userId: pm.employee.userId,
    id: pm.employee.userId,
    fullName: pm.employee.user.fullName,
    email: pm.employee.user.email,
    isActive: pm.employee.user.isActive,
    jobTitle: pm.employee.jobTitle,
    department: pm.employee.department,
    joinedAt: pm.joinedAt,
  }));

  return {
    ...project,
    members: formattedMembers,
    progress: summary.progress,
    taskSummary: summary,
  };
}

/**
 * Récupérer la liste des projets selon le rôle :
 * - ADMIN : tous les projets (lecture seule)
 * - PROJECT_MANAGER : ses propres projets
 * - EMPLOYEE : projets auxquels il participe (ProjectMember ou tâche assignée)
 */
export const getAllProjects = async (req, res) => {
  try {
    const { role, id: userId } = req.user;
    let whereClause = {};

    if (role === 'EMPLOYEE') {
      whereClause = {
        OR: [
          { members: { some: { employee: { userId } } } },
          { tasks: { some: { assignedToId: userId } } },
        ],
      };
    } else if (role === 'PROJECT_MANAGER') {
      whereClause = { createdById: userId };
    }

    const projects = await prisma.project.findMany({
      where: whereClause,
      include: PROJECT_INCLUDE,
      orderBy: { createdAt: 'desc' },
    });

    return res.status(200).json({
      success: true,
      count: projects.length,
      projects: projects.map(enrichProject),
    });
  } catch (error) {
    console.error('Erreur getAllProjects :', error);
    return res.status(500).json({
      success: false,
      message: 'Erreur lors de la récupération des projets.',
    });
  }
};

/**
 * Récupérer les détails d’un projet par ID
 */
export const getProjectById = async (req, res) => {
  try {
    const projectId = parseInt(req.params.id, 10);
    if (Number.isNaN(projectId)) {
      return res.status(400).json({
        success: false,
        message: 'Identifiant de projet invalide.',
      });
    }

    const project = await prisma.project.findUnique({
      where: { id: projectId },
      include: PROJECT_INCLUDE,
    });

    if (!project) {
      return res.status(404).json({
        success: false,
        message: 'Projet introuvable.',
      });
    }

    if (req.user.role === 'EMPLOYEE') {
      const isMember = project.members.some((m) => m.employee.userId === req.user.id);
      const hasTask = project.tasks.some((t) => t.assignedToId === req.user.id);
      if (!isMember && !hasTask) {
        return res.status(403).json({
          success: false,
          message: 'Accès refusé. Vous n’êtes pas affecté à ce projet.',
        });
      }
    } else if (req.user.role === 'PROJECT_MANAGER' && project.createdById !== req.user.id) {
      return res.status(403).json({
        success: false,
        message: 'Accès refusé. Ce projet appartient à un autre chef de projet.',
      });
    }

    return res.status(200).json({
      success: true,
      project: enrichProject(project),
    });
  } catch (error) {
    console.error('Erreur getProjectById :', error);
    return res.status(500).json({
      success: false,
      message: 'Erreur lors de la récupération des détails du projet.',
    });
  }
};

/**
 * Résout une liste d'identifiants (userIds ou employeeIds) en employeeIds valides et actifs.
 */
async function resolveValidEmployees({ memberUserIds, memberEmployeeIds }) {
  if (Array.isArray(memberEmployeeIds)) {
    const empIds = [...new Set(memberEmployeeIds.map(Number).filter((n) => !Number.isNaN(n)))];
    if (empIds.length === 0) return { valid: true, employeeIds: [] };
    const found = await prisma.employee.findMany({
      where: { id: { in: empIds }, user: { role: 'EMPLOYEE', isActive: true } },
      select: { id: true },
    });
    if (found.length !== empIds.length) {
      return { valid: false };
    }
    return { valid: true, employeeIds: found.map((e) => e.id) };
  }

  if (Array.isArray(memberUserIds)) {
    const uIds = [...new Set(memberUserIds.map(Number).filter((n) => !Number.isNaN(n)))];
    if (uIds.length === 0) return { valid: true, employeeIds: [] };
    const found = await prisma.employee.findMany({
      where: { userId: { in: uIds }, user: { role: 'EMPLOYEE', isActive: true } },
      select: { id: true },
    });
    if (found.length !== uIds.length) {
      return { valid: false };
    }
    return { valid: true, employeeIds: found.map((e) => e.id) };
  }

  return { valid: true, employeeIds: null };
}

/**
 * Créer un nouveau projet (Chef de projet uniquement)
 */
export const createProject = async (req, res) => {
  try {
    const { name, description, startDate, endDate, memberIds, employeeIds } = req.body;

    if (!name || !name.trim()) {
      return res.status(400).json({
        success: false,
        message: 'Le nom du projet est obligatoire.',
      });
    }

    if (!startDate || !endDate) {
      return res.status(400).json({
        success: false,
        message: 'Les dates de début et de fin sont obligatoires.',
      });
    }

    const parsedStart = new Date(startDate);
    const parsedEnd = new Date(endDate);

    if (Number.isNaN(parsedStart.getTime()) || Number.isNaN(parsedEnd.getTime())) {
      return res.status(400).json({
        success: false,
        message: 'Format de date invalide. Veuillez saisir des dates valides.',
      });
    }

    if (toDateOnlyString(parsedEnd) < toDateOnlyString(parsedStart)) {
      return res.status(400).json({
        success: false,
        message: 'La date de fin ne peut pas être antérieure à la date de début.',
      });
    }

    const trimmedName = name.trim();
    const existingProjects = await prisma.project.findMany({
      select: { id: true, name: true },
    });
    const nameTaken = existingProjects.some(
      (p) => p.name.trim().toLowerCase() === trimmedName.toLowerCase()
    );

    if (nameTaken) {
      return res.status(400).json({
        success: false,
        message: 'Un projet avec ce nom existe déjà. Veuillez choisir un autre nom.',
      });
    }

    const resolvedMembers = await resolveValidEmployees({
      memberUserIds: memberIds,
      memberEmployeeIds: employeeIds,
    });
    if (!resolvedMembers.valid) {
      return res.status(400).json({
        success: false,
        message: 'Un ou plusieurs employés sélectionnés sont invalides ou inactifs.',
      });
    }

    const newProject = await prisma.$transaction(async (tx) => {
      const created = await tx.project.create({
        data: {
          name: trimmedName,
          description: description ? description.trim() : null,
          startDate: parsedStart,
          endDate: parsedEnd,
          status: 'NOT_STARTED',
          createdById: req.user.id,
          ...(resolvedMembers.employeeIds && resolvedMembers.employeeIds.length > 0
            ? {
                members: {
                  create: resolvedMembers.employeeIds.map((empId) => ({ employeeId: empId })),
                },
              }
            : {}),
        },
        include: PROJECT_INCLUDE,
      });

      await recordActivity(
        {
          actorId: req.user.id,
          actorName: req.user.fullName,
          action: 'CREATE',
          entityType: 'PROJECT',
          entityId: created.id,
          projectId: created.id,
          description: `Création du projet « ${created.name} ».`,
          newValues: {
            name: created.name,
            startDate: toDateOnlyString(created.startDate),
            endDate: toDateOnlyString(created.endDate),
            status: created.status,
            memberCount: created.members.length,
          },
        },
        tx
      );

      return created;
    });

    return res.status(201).json({
      success: true,
      message: 'Projet créé avec succès.',
      project: enrichProject(newProject),
    });
  } catch (error) {
    console.error('Erreur createProject :', error);
    return res.status(500).json({
      success: false,
      message: 'Erreur interne lors de la création du projet.',
    });
  }
};

/**
 * Modifier un projet (Chef de projet propriétaire uniquement)
 */
export const updateProject = async (req, res) => {
  try {
    const projectId = parseInt(req.params.id, 10);
    if (Number.isNaN(projectId)) {
      return res.status(400).json({
        success: false,
        message: 'Identifiant de projet invalide.',
      });
    }

    const existingProject = await prisma.project.findUnique({
      where: { id: projectId },
      include: {
        tasks: {
          select: { id: true, title: true, status: true, dueDate: true },
        },
        members: {
          select: { employeeId: true },
        },
      },
    });

    if (!existingProject) {
      return res.status(404).json({
        success: false,
        message: 'Projet introuvable.',
      });
    }

    if (existingProject.createdById !== req.user.id) {
      return res.status(403).json({
        success: false,
        message: 'Accès refusé. Vous ne pouvez modifier que vos propres projets.',
      });
    }

    const { name, description, startDate, endDate, memberIds, employeeIds } = req.body;
    const dataToUpdate = {};

    if (name !== undefined) {
      const trimmedName = name.trim();
      if (!trimmedName) {
        return res.status(400).json({
          success: false,
          message: 'Le nom du projet ne peut pas être vide.',
        });
      }

      const allProjects = await prisma.project.findMany({
        select: { id: true, name: true },
      });
      const duplicate = allProjects.find(
        (p) => p.id !== projectId && p.name.trim().toLowerCase() === trimmedName.toLowerCase()
      );
      if (duplicate) {
        return res.status(400).json({
          success: false,
          message: 'Un autre projet porte déjà ce nom.',
        });
      }
      dataToUpdate.name = trimmedName;
    }

    if (description !== undefined) {
      dataToUpdate.description = description ? description.trim() : null;
    }

    const targetStart = startDate ? new Date(startDate) : existingProject.startDate;
    const targetEnd = endDate ? new Date(endDate) : existingProject.endDate;

    if (startDate !== undefined || endDate !== undefined) {
      if (Number.isNaN(targetStart.getTime()) || Number.isNaN(targetEnd.getTime())) {
        return res.status(400).json({
          success: false,
          message: 'Date(s) invalide(s).',
        });
      }

      if (toDateOnlyString(targetEnd) < toDateOnlyString(targetStart)) {
        return res.status(400).json({
          success: false,
          message: 'La date de fin ne peut pas être antérieure à la date de début.',
        });
      }

      for (const task of existingProject.tasks) {
        const check = validateTaskDueDate(task.dueDate, targetStart, targetEnd);
        if (!check.valid) {
          return res.status(400).json({
            success: false,
            message: `Impossible de modifier la période : la tâche « ${task.title} » a une échéance incompatible (${toDateOnlyString(task.dueDate)}).`,
          });
        }
      }

      dataToUpdate.startDate = targetStart;
      dataToUpdate.endDate = targetEnd;
    }

    const resolvedMembers = await resolveValidEmployees({
      memberUserIds: memberIds,
      memberEmployeeIds: employeeIds,
    });
    if (!resolvedMembers.valid) {
      return res.status(400).json({
        success: false,
        message: 'Un ou plusieurs employés sélectionnés sont invalides ou inactifs.',
      });
    }

    dataToUpdate.status = computeProjectStatus(existingProject.tasks);

    const updated = await prisma.$transaction(async (tx) => {
      if (resolvedMembers.employeeIds !== null) {
        await tx.projectMember.deleteMany({ where: { projectId } });
        if (resolvedMembers.employeeIds.length > 0) {
          await tx.projectMember.createMany({
            data: resolvedMembers.employeeIds.map((empId) => ({ projectId, employeeId: empId })),
          });
        }
      }

      const project = await tx.project.update({
        where: { id: projectId },
        data: dataToUpdate,
        include: PROJECT_INCLUDE,
      });

      await recordActivity(
        {
          actorId: req.user.id,
          actorName: req.user.fullName,
          action: 'UPDATE',
          entityType: 'PROJECT',
          entityId: project.id,
          projectId: project.id,
          description: `Modification du projet « ${project.name} ».`,
          oldValues: {
            name: existingProject.name,
            description: existingProject.description,
            startDate: toDateOnlyString(existingProject.startDate),
            endDate: toDateOnlyString(existingProject.endDate),
            status: existingProject.status,
          },
          newValues: {
            name: project.name,
            description: project.description,
            startDate: toDateOnlyString(project.startDate),
            endDate: toDateOnlyString(project.endDate),
            status: project.status,
          },
        },
        tx
      );

      return project;
    });

    return res.status(200).json({
      success: true,
      message: 'Projet mis à jour avec succès.',
      project: enrichProject(updated),
    });
  } catch (error) {
    console.error('Erreur updateProject :', error);
    return res.status(500).json({
      success: false,
      message: 'Erreur interne lors de la mise à jour du projet.',
    });
  }
};

/**
 * Supprimer un projet (Chef de projet propriétaire uniquement, seulement si 0 tâche associée)
 */
export const deleteProject = async (req, res) => {
  try {
    const projectId = parseInt(req.params.id, 10);
    if (Number.isNaN(projectId)) {
      return res.status(400).json({
        success: false,
        message: 'Identifiant de projet invalide.',
      });
    }

    const existingProject = await prisma.project.findUnique({
      where: { id: projectId },
      include: {
        _count: {
          select: { tasks: true },
        },
      },
    });

    if (!existingProject) {
      return res.status(404).json({
        success: false,
        message: 'Projet introuvable.',
      });
    }

    if (existingProject.createdById !== req.user.id) {
      return res.status(403).json({
        success: false,
        message: 'Accès refusé. Vous ne pouvez supprimer que vos propres projets.',
      });
    }

    if (existingProject._count.tasks > 0) {
      return res.status(400).json({
        success: false,
        message: `Suppression impossible : ce projet contient ${existingProject._count.tasks} tâche(s) associée(s). Supprimez d’abord les tâches.`,
      });
    }

    await prisma.$transaction(async (tx) => {
      await tx.project.delete({
        where: { id: projectId },
      });

      await recordActivity(
        {
          actorId: req.user.id,
          actorName: req.user.fullName,
          action: 'DELETE',
          entityType: 'PROJECT',
          entityId: projectId,
          projectId,
          description: `Suppression du projet « ${existingProject.name} ».`,
          oldValues: {
            id: existingProject.id,
            name: existingProject.name,
            status: existingProject.status,
          },
        },
        tx
      );
    });

    return res.status(200).json({
      success: true,
      message: 'Projet supprimé avec succès.',
    });
  } catch (error) {
    console.error('Erreur deleteProject :', error);
    return res.status(500).json({
      success: false,
      message: 'Erreur lors de la suppression du projet.',
    });
  }
};
