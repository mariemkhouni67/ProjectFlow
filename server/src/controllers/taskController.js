import prisma from '../prisma.js';
import {
  TASK_PRIORITIES,
  TASK_STATUSES,
  normalizeTaskPriority,
  normalizeTaskStatus,
  recalculateProjectStatus,
  syncProjectMemberByUserId,
  toDateOnlyString,
  validateTaskDueDate,
} from '../services/projectStatusService.js';
import { recordActivity } from '../services/activityLogService.js';

const PRIORITY_WEIGHT = { LOW: 1, MEDIUM: 2, HIGH: 3 };
const STATUS_WEIGHT = { NOT_STARTED: 1, IN_PROGRESS: 2, COMPLETED: 3 };

const TASK_INCLUDE = {
  project: {
    select: {
      id: true,
      name: true,
      status: true,
      startDate: true,
      endDate: true,
      createdById: true,
    },
  },
  assignedTo: {
    select: {
      id: true,
      fullName: true,
      email: true,
      role: true,
      isActive: true,
      employeeProfile: {
        select: { id: true, jobTitle: true, department: true },
      },
    },
  },
};

function enrichTask(task) {
  const todayStr = toDateOnlyString(new Date());
  const dueStr = toDateOnlyString(task.dueDate);
  const isOverdue = Boolean(dueStr && task.status !== 'COMPLETED' && dueStr < todayStr);
  return {
    ...task,
    isOverdue,
  };
}

/**
 * Lister les tâches avec recherche, filtres multicritères, tri et contrôle d'accès par rôle
 */
export const getAllTasks = async (req, res) => {
  try {
    const { role, id: userId } = req.user;
    const {
      search,
      projectId,
      assignedToId,
      status,
      priority,
      dueDate,
      dueDateFrom,
      dueDateTo,
      overdue,
      sortBy = 'dueDate',
      sortOrder = 'asc',
    } = req.query;

    const whereClause = {};

    if (role === 'EMPLOYEE') {
      whereClause.assignedToId = userId;
    } else if (role === 'PROJECT_MANAGER') {
      whereClause.project = { createdById: userId };
    }

    if (projectId && projectId !== 'ALL') {
      const parsedProjectId = parseInt(projectId, 10);
      if (!Number.isNaN(parsedProjectId)) {
        whereClause.projectId = parsedProjectId;
      }
    }

    if (assignedToId && assignedToId !== 'ALL') {
      if (assignedToId === 'UNASSIGNED') {
        whereClause.assignedToId = null;
      } else {
        const parsedEmployeeId = parseInt(assignedToId, 10);
        if (!Number.isNaN(parsedEmployeeId)) {
          whereClause.assignedToId = parsedEmployeeId;
        }
      }
    }

    if (status && status !== 'ALL') {
      const normalized = normalizeTaskStatus(status);
      whereClause.status = normalized || status;
    }

    if (priority && priority !== 'ALL') {
      const normalized = normalizeTaskPriority(priority);
      whereClause.priority = normalized || priority;
    }

    let tasks = await prisma.task.findMany({
      where: whereClause,
      include: TASK_INCLUDE,
      orderBy: { createdAt: 'desc' },
    });

    if (search && search.trim()) {
      const q = search.trim().toLowerCase();
      tasks = tasks.filter(
        (t) =>
          t.title.toLowerCase().includes(q) ||
          (t.description && t.description.toLowerCase().includes(q))
      );
    }

    if (dueDate) {
      tasks = tasks.filter((t) => toDateOnlyString(t.dueDate) === dueDate);
    }
    if (dueDateFrom) {
      tasks = tasks.filter((t) => toDateOnlyString(t.dueDate) >= dueDateFrom);
    }
    if (dueDateTo) {
      tasks = tasks.filter((t) => toDateOnlyString(t.dueDate) <= dueDateTo);
    }

    let enriched = tasks.map(enrichTask);

    if (overdue === 'true') {
      enriched = enriched.filter((t) => t.isOverdue);
    }

    const dir = sortOrder === 'desc' ? -1 : 1;
    enriched.sort((a, b) => {
      switch (sortBy) {
        case 'priority':
          return ((PRIORITY_WEIGHT[a.priority] || 0) - (PRIORITY_WEIGHT[b.priority] || 0)) * dir;
        case 'status':
          return ((STATUS_WEIGHT[a.status] || 0) - (STATUS_WEIGHT[b.status] || 0)) * dir;
        case 'title':
          return a.title.localeCompare(b.title, 'fr') * dir;
        case 'createdAt':
          return (new Date(a.createdAt) - new Date(b.createdAt)) * dir;
        case 'dueDate':
        default:
          return (new Date(a.dueDate) - new Date(b.dueDate)) * dir;
      }
    });

    return res.status(200).json({
      success: true,
      count: enriched.length,
      tasks: enriched,
    });
  } catch (error) {
    console.error('Erreur getAllTasks :', error);
    return res.status(500).json({
      success: false,
      message: 'Erreur lors de la récupération des tâches.',
    });
  }
};

/**
 * Récupérer les détails d'une tâche par ID
 */
export const getTaskById = async (req, res) => {
  try {
    const taskId = parseInt(req.params.id, 10);
    if (Number.isNaN(taskId)) {
      return res.status(400).json({
        success: false,
        message: 'Identifiant de tâche invalide.',
      });
    }

    const task = await prisma.task.findUnique({
      where: { id: taskId },
      include: TASK_INCLUDE,
    });

    if (!task) {
      return res.status(404).json({
        success: false,
        message: 'Tâche introuvable.',
      });
    }

    if (req.user.role === 'EMPLOYEE' && task.assignedToId !== req.user.id) {
      return res.status(403).json({
        success: false,
        message: 'Accès refusé. Vous ne pouvez consulter que vos propres tâches.',
      });
    }

    if (req.user.role === 'PROJECT_MANAGER' && task.project.createdById !== req.user.id) {
      return res.status(403).json({
        success: false,
        message: 'Accès refusé. Cette tâche appartient au projet d’un autre chef de projet.',
      });
    }

    return res.status(200).json({
      success: true,
      task: enrichTask(task),
    });
  } catch (error) {
    console.error('Erreur getTaskById :', error);
    return res.status(500).json({
      success: false,
      message: 'Erreur lors de la récupération des détails de la tâche.',
    });
  }
};

/**
 * Créer une nouvelle tâche (Chef de projet uniquement)
 */
export const createTask = async (req, res) => {
  try {
    const { title, description, status, priority, dueDate, projectId, assignedToId } = req.body;

    if (!title || !title.trim()) {
      return res.status(400).json({
        success: false,
        message: 'Le titre de la tâche est obligatoire.',
      });
    }

    const parsedProjectId = parseInt(projectId, 10);
    if (Number.isNaN(parsedProjectId)) {
      return res.status(400).json({
        success: false,
        message: 'Une tâche doit obligatoirement être rattachée à un projet valide.',
      });
    }

    const project = await prisma.project.findUnique({
      where: { id: parsedProjectId },
    });

    if (!project) {
      return res.status(404).json({
        success: false,
        message: 'Projet associé introuvable.',
      });
    }

    if (project.createdById !== req.user.id) {
      return res.status(403).json({
        success: false,
        message: 'Accès refusé. Vous ne pouvez créer des tâches que dans vos propres projets.',
      });
    }

    if (!dueDate) {
      return res.status(400).json({
        success: false,
        message: 'La date d’échéance est obligatoire.',
      });
    }

    const parsedDueDate = new Date(dueDate);
    const dueCheck = validateTaskDueDate(parsedDueDate, project.startDate, project.endDate);
    if (!dueCheck.valid) {
      return res.status(400).json({
        success: false,
        message: dueCheck.message,
      });
    }

    const taskStatus = status ? normalizeTaskStatus(status) : 'NOT_STARTED';
    if (!taskStatus || !TASK_STATUSES.includes(taskStatus)) {
      return res.status(400).json({
        success: false,
        message: `Statut invalide. Valeurs autorisées : ${TASK_STATUSES.join(', ')}.`,
      });
    }

    const taskPriority = priority ? normalizeTaskPriority(priority) : 'MEDIUM';
    if (!taskPriority || !TASK_PRIORITIES.includes(taskPriority)) {
      return res.status(400).json({
        success: false,
        message: `Priorité invalide. Valeurs autorisées : ${TASK_PRIORITIES.join(', ')}.`,
      });
    }

    let assignedEmployeeUser = null;
    if (assignedToId !== undefined && assignedToId !== null && assignedToId !== '') {
      const parsedAssignee = parseInt(assignedToId, 10);
      if (Number.isNaN(parsedAssignee)) {
        return res.status(400).json({
          success: false,
          message: 'Identifiant d’employé invalide.',
        });
      }

      const employeeUser = await prisma.user.findUnique({
        where: { id: parsedAssignee },
        select: {
          id: true,
          fullName: true,
          role: true,
          isActive: true,
          employeeProfile: { select: { id: true } },
        },
      });

      if (!employeeUser || employeeUser.role !== 'EMPLOYEE' || !employeeUser.employeeProfile) {
        return res.status(400).json({
          success: false,
          message: 'Affectation impossible : cet employé n’existe pas.',
        });
      }

      if (!employeeUser.isActive) {
        return res.status(400).json({
          success: false,
          message: 'Affectation impossible : le compte de cet employé est désactivé.',
        });
      }

      assignedEmployeeUser = employeeUser;
    }

    const createdTask = await prisma.$transaction(async (tx) => {
      const task = await tx.task.create({
        data: {
          title: title.trim(),
          description: description ? description.trim() : null,
          status: taskStatus,
          priority: taskPriority,
          dueDate: parsedDueDate,
          completedAt: taskStatus === 'COMPLETED' ? new Date() : null,
          projectId: parsedProjectId,
          assignedToId: assignedEmployeeUser ? assignedEmployeeUser.id : null,
        },
        include: TASK_INCLUDE,
      });

      if (assignedEmployeeUser) {
        await syncProjectMemberByUserId(parsedProjectId, assignedEmployeeUser.id, tx);
      }

      const updatedStatus = await recalculateProjectStatus(parsedProjectId, tx);
      task.project.status = updatedStatus;

      await recordActivity(
        {
          actorId: req.user.id,
          actorName: req.user.fullName,
          action: 'CREATE',
          entityType: 'TASK',
          entityId: task.id,
          projectId: task.projectId,
          description: `Création de la tâche « ${task.title} » dans le projet « ${project.name} ».`,
          newValues: {
            title: task.title,
            status: task.status,
            priority: task.priority,
            dueDate: toDateOnlyString(task.dueDate),
            projectId: task.projectId,
            assignedToId: task.assignedToId,
          },
        },
        tx
      );

      if (assignedEmployeeUser) {
        await recordActivity(
          {
            actorId: req.user.id,
            actorName: req.user.fullName,
            action: 'ASSIGN',
            entityType: 'TASK',
            entityId: task.id,
            projectId: task.projectId,
            description: `Assignation de la tâche « ${task.title} » à ${assignedEmployeeUser.fullName}.`,
            newValues: {
              assignedToId: assignedEmployeeUser.id,
              assignedToName: assignedEmployeeUser.fullName,
            },
          },
          tx
        );
      }

      return task;
    });

    return res.status(201).json({
      success: true,
      message: 'Tâche créée avec succès.',
      task: enrichTask(createdTask),
    });
  } catch (error) {
    console.error('Erreur createTask :', error);
    return res.status(500).json({
      success: false,
      message: 'Erreur lors de la création de la tâche.',
    });
  }
};

/**
 * Modifier une tâche :
 * - Chef de projet propriétaire : modification complète
 * - Employé assigné : modification du statut uniquement
 */
export const updateTask = async (req, res) => {
  try {
    const taskId = parseInt(req.params.id, 10);
    if (Number.isNaN(taskId)) {
      return res.status(400).json({
        success: false,
        message: 'Identifiant de tâche invalide.',
      });
    }

    const existingTask = await prisma.task.findUnique({
      where: { id: taskId },
      include: {
        project: true,
        assignedTo: { select: { id: true, fullName: true } },
      },
    });

    if (!existingTask) {
      return res.status(404).json({
        success: false,
        message: 'Tâche introuvable.',
      });
    }

    const { role, id: userId } = req.user;

    if (role === 'EMPLOYEE') {
      if (existingTask.assignedToId !== userId) {
        return res.status(403).json({
          success: false,
          message: 'Accès refusé. Vous ne pouvez modifier que vos propres tâches.',
        });
      }

      const forbiddenKeys = ['title', 'description', 'priority', 'dueDate', 'projectId', 'assignedToId'];
      const attemptedForbidden = forbiddenKeys.some((key) => req.body[key] !== undefined);
      if (attemptedForbidden) {
        return res.status(403).json({
          success: false,
          message: 'Un employé ne peut modifier que le statut de sa tâche.',
        });
      }

      const nextStatus = normalizeTaskStatus(req.body.status);
      if (!nextStatus || !TASK_STATUSES.includes(nextStatus)) {
        return res.status(400).json({
          success: false,
          message: `Statut invalide. Valeurs autorisées : ${TASK_STATUSES.join(', ')}.`,
        });
      }

      const updated = await prisma.$transaction(async (tx) => {
        const task = await tx.task.update({
          where: { id: taskId },
          data: {
            status: nextStatus,
            completedAt:
              nextStatus === 'COMPLETED' ? existingTask.completedAt || new Date() : null,
          },
          include: TASK_INCLUDE,
        });

        const updatedProjectStatus = await recalculateProjectStatus(existingTask.projectId, tx);
        task.project.status = updatedProjectStatus;

        await recordActivity(
          {
            actorId: req.user.id,
            actorName: req.user.fullName,
            action: 'STATUS_CHANGE',
            entityType: 'TASK',
            entityId: task.id,
            projectId: task.projectId,
            description: `Changement du statut de la tâche « ${task.title} » (${existingTask.status} → ${nextStatus}).`,
            oldValues: { status: existingTask.status },
            newValues: { status: nextStatus },
          },
          tx
        );

        return task;
      });

      return res.status(200).json({
        success: true,
        message: 'Statut de la tâche mis à jour.',
        task: enrichTask(updated),
      });
    }

    if (role !== 'PROJECT_MANAGER' || existingTask.project.createdById !== userId) {
      return res.status(403).json({
        success: false,
        message: 'Accès refusé. Seul le chef de projet responsable peut modifier cette tâche.',
      });
    }

    const { title, description, status, priority, dueDate, projectId, assignedToId } = req.body;
    const dataToUpdate = {};

    if (title !== undefined) {
      if (!title.trim()) {
        return res.status(400).json({
          success: false,
          message: 'Le titre de la tâche ne peut pas être vide.',
        });
      }
      dataToUpdate.title = title.trim();
    }

    if (description !== undefined) {
      dataToUpdate.description = description ? description.trim() : null;
    }

    if (status !== undefined) {
      const normalizedStatus = normalizeTaskStatus(status);
      if (!normalizedStatus || !TASK_STATUSES.includes(normalizedStatus)) {
        return res.status(400).json({
          success: false,
          message: `Statut invalide. Valeurs autorisées : ${TASK_STATUSES.join(', ')}.`,
        });
      }
      dataToUpdate.status = normalizedStatus;
      dataToUpdate.completedAt =
        normalizedStatus === 'COMPLETED' ? existingTask.completedAt || new Date() : null;
    }

    if (priority !== undefined) {
      const normalizedPriority = normalizeTaskPriority(priority);
      if (!normalizedPriority || !TASK_PRIORITIES.includes(normalizedPriority)) {
        return res.status(400).json({
          success: false,
          message: `Priorité invalide. Valeurs autorisées : ${TASK_PRIORITIES.join(', ')}.`,
        });
      }
      dataToUpdate.priority = normalizedPriority;
    }

    let targetProject = existingTask.project;
    if (projectId !== undefined && Number(projectId) !== existingTask.projectId) {
      const parsedProjectId = parseInt(projectId, 10);
      if (Number.isNaN(parsedProjectId)) {
        return res.status(400).json({
          success: false,
          message: 'Identifiant de projet invalide.',
        });
      }
      const foundProject = await prisma.project.findUnique({
        where: { id: parsedProjectId },
      });
      if (!foundProject) {
        return res.status(404).json({
          success: false,
          message: 'Projet cible introuvable.',
        });
      }
      if (foundProject.createdById !== userId) {
        return res.status(403).json({
          success: false,
          message: 'Vous ne pouvez pas déplacer une tâche vers un projet qui ne vous appartient pas.',
        });
      }
      targetProject = foundProject;
      dataToUpdate.projectId = parsedProjectId;
    }

    const targetDueDate = dueDate !== undefined ? new Date(dueDate) : existingTask.dueDate;
    const dueCheck = validateTaskDueDate(targetDueDate, targetProject.startDate, targetProject.endDate);
    if (!dueCheck.valid) {
      return res.status(400).json({
        success: false,
        message: dueCheck.message,
      });
    }
    if (dueDate !== undefined) {
      dataToUpdate.dueDate = targetDueDate;
    }

    let newAssigneeUser = null;
    if (assignedToId !== undefined) {
      if (assignedToId === null || assignedToId === '') {
        dataToUpdate.assignedToId = null;
      } else {
        const parsedAssignee = parseInt(assignedToId, 10);
        if (Number.isNaN(parsedAssignee)) {
          return res.status(400).json({
            success: false,
            message: 'Identifiant d’employé invalide.',
          });
        }
        const employeeUser = await prisma.user.findUnique({
          where: { id: parsedAssignee },
          select: {
            id: true,
            fullName: true,
            role: true,
            isActive: true,
            employeeProfile: { select: { id: true } },
          },
        });
        if (!employeeUser || employeeUser.role !== 'EMPLOYEE' || !employeeUser.employeeProfile) {
          return res.status(400).json({
            success: false,
            message: 'Affectation impossible : cet employé n’existe pas.',
          });
        }
        if (!employeeUser.isActive) {
          return res.status(400).json({
            success: false,
            message: 'Affectation impossible : le compte de cet employé est désactivé.',
          });
        }
        dataToUpdate.assignedToId = employeeUser.id;
        newAssigneeUser = employeeUser;
      }
    }

    const updatedTask = await prisma.$transaction(async (tx) => {
      const task = await tx.task.update({
        where: { id: taskId },
        data: dataToUpdate,
        include: TASK_INCLUDE,
      });

      if (task.assignedToId) {
        await syncProjectMemberByUserId(task.projectId, task.assignedToId, tx);
      }

      if (existingTask.projectId !== task.projectId) {
        await recalculateProjectStatus(existingTask.projectId, tx);
      }
      const nextStatus = await recalculateProjectStatus(task.projectId, tx);
      task.project.status = nextStatus;

      const statusChanged = dataToUpdate.status && dataToUpdate.status !== existingTask.status;
      const assigneeChanged =
        assignedToId !== undefined && task.assignedToId !== existingTask.assignedToId;

      await recordActivity(
        {
          actorId: req.user.id,
          actorName: req.user.fullName,
          action: 'UPDATE',
          entityType: 'TASK',
          entityId: task.id,
          projectId: task.projectId,
          description: `Modification de la tâche « ${task.title} ».`,
          oldValues: {
            title: existingTask.title,
            status: existingTask.status,
            priority: existingTask.priority,
            dueDate: toDateOnlyString(existingTask.dueDate),
            projectId: existingTask.projectId,
            assignedToId: existingTask.assignedToId,
          },
          newValues: {
            title: task.title,
            status: task.status,
            priority: task.priority,
            dueDate: toDateOnlyString(task.dueDate),
            projectId: task.projectId,
            assignedToId: task.assignedToId,
          },
        },
        tx
      );

      if (statusChanged) {
        await recordActivity(
          {
            actorId: req.user.id,
            actorName: req.user.fullName,
            action: 'STATUS_CHANGE',
            entityType: 'TASK',
            entityId: task.id,
            projectId: task.projectId,
            description: `Statut de « ${task.title} » modifié : ${existingTask.status} → ${task.status}.`,
            oldValues: { status: existingTask.status },
            newValues: { status: task.status },
          },
          tx
        );
      }

      if (assigneeChanged) {
        await recordActivity(
          {
            actorId: req.user.id,
            actorName: req.user.fullName,
            action: 'ASSIGN',
            entityType: 'TASK',
            entityId: task.id,
            projectId: task.projectId,
            description: newAssigneeUser
              ? `Réassignation de « ${task.title} » à ${newAssigneeUser.fullName}.`
              : `Retrait de l’assignation sur la tâche « ${task.title} ».`,
            oldValues: {
              assignedToId: existingTask.assignedToId,
              assignedToName: existingTask.assignedTo?.fullName || null,
            },
            newValues: {
              assignedToId: task.assignedToId,
              assignedToName: newAssigneeUser?.fullName || null,
            },
          },
          tx
        );
      }

      return task;
    });

    return res.status(200).json({
      success: true,
      message: 'Tâche mise à jour avec succès.',
      task: enrichTask(updatedTask),
    });
  } catch (error) {
    console.error('Erreur updateTask :', error);
    return res.status(500).json({
      success: false,
      message: 'Erreur lors de la mise à jour de la tâche.',
    });
  }
};

/**
 * Mettre à jour uniquement le statut d'une tâche (Employé assigné ou Chef de projet propriétaire)
 */
export const updateTaskStatus = async (req, res) => {
  try {
    const taskId = parseInt(req.params.id, 10);
    if (Number.isNaN(taskId)) {
      return res.status(400).json({
        success: false,
        message: 'Identifiant de tâche invalide.',
      });
    }

    const existingTask = await prisma.task.findUnique({
      where: { id: taskId },
      include: { project: true },
    });

    if (!existingTask) {
      return res.status(404).json({
        success: false,
        message: 'Tâche introuvable.',
      });
    }

    const { role, id: userId } = req.user;
    const isAssignedEmployee = role === 'EMPLOYEE' && existingTask.assignedToId === userId;
    const isOwningManager = role === 'PROJECT_MANAGER' && existingTask.project.createdById === userId;

    if (!isAssignedEmployee && !isOwningManager) {
      return res.status(403).json({
        success: false,
        message: 'Accès refusé. Vous n’êtes pas autorisé à modifier le statut de cette tâche.',
      });
    }

    const nextStatus = normalizeTaskStatus(req.body.status);
    if (!nextStatus || !TASK_STATUSES.includes(nextStatus)) {
      return res.status(400).json({
        success: false,
        message: `Statut invalide. Valeurs autorisées : ${TASK_STATUSES.join(', ')}.`,
      });
    }

    const updated = await prisma.$transaction(async (tx) => {
      const task = await tx.task.update({
        where: { id: taskId },
        data: {
          status: nextStatus,
          completedAt:
            nextStatus === 'COMPLETED' ? existingTask.completedAt || new Date() : null,
        },
        include: TASK_INCLUDE,
      });

      const updatedProjectStatus = await recalculateProjectStatus(existingTask.projectId, tx);
      task.project.status = updatedProjectStatus;

      await recordActivity(
        {
          actorId: req.user.id,
          actorName: req.user.fullName,
          action: 'STATUS_CHANGE',
          entityType: 'TASK',
          entityId: task.id,
          projectId: task.projectId,
          description: `Statut de la tâche « ${task.title} » modifié (${existingTask.status} → ${nextStatus}).`,
          oldValues: { status: existingTask.status },
          newValues: { status: nextStatus },
        },
        tx
      );

      return task;
    });

    return res.status(200).json({
      success: true,
      message: 'Statut de la tâche mis à jour avec succès.',
      task: enrichTask(updated),
    });
  } catch (error) {
    console.error('Erreur updateTaskStatus :', error);
    return res.status(500).json({
      success: false,
      message: 'Erreur lors de la mise à jour du statut de la tâche.',
    });
  }
};

/**
 * Assigner ou désassigner une tâche (Chef de projet propriétaire uniquement)
 */
export const assignTask = async (req, res) => {
  try {
    const taskId = parseInt(req.params.id, 10);
    if (Number.isNaN(taskId)) {
      return res.status(400).json({ success: false, message: 'Identifiant de tâche invalide.' });
    }

    const existingTask = await prisma.task.findUnique({
      where: { id: taskId },
      include: {
        project: true,
        assignedTo: { select: { id: true, fullName: true } },
      },
    });

    if (!existingTask) {
      return res.status(404).json({ success: false, message: 'Tâche introuvable.' });
    }

    if (existingTask.project.createdById !== req.user.id) {
      return res.status(403).json({
        success: false,
        message: 'Accès refusé. Seul le chef de projet responsable peut assigner cette tâche.',
      });
    }

    const { assignedToId } = req.body;
    let assignee = null;

    if (assignedToId !== null && assignedToId !== '' && assignedToId !== undefined) {
      const parsedId = parseInt(assignedToId, 10);
      if (Number.isNaN(parsedId)) {
        return res.status(400).json({ success: false, message: 'Identifiant d’employé invalide.' });
      }
      assignee = await prisma.user.findUnique({
        where: { id: parsedId },
        select: {
          id: true,
          fullName: true,
          role: true,
          isActive: true,
          employeeProfile: { select: { id: true } },
        },
      });
      if (!assignee || assignee.role !== 'EMPLOYEE' || !assignee.employeeProfile) {
        return res.status(400).json({
          success: false,
          message: 'Affectation impossible : cet employé n’existe pas.',
        });
      }
      if (!assignee.isActive) {
        return res.status(400).json({
          success: false,
          message: 'Affectation impossible : le compte de cet employé est désactivé.',
        });
      }
    }

    const updated = await prisma.$transaction(async (tx) => {
      const task = await tx.task.update({
        where: { id: taskId },
        data: { assignedToId: assignee ? assignee.id : null },
        include: TASK_INCLUDE,
      });

      if (assignee) {
        await syncProjectMemberByUserId(task.projectId, assignee.id, tx);
      }

      await recordActivity(
        {
          actorId: req.user.id,
          actorName: req.user.fullName,
          action: 'ASSIGN',
          entityType: 'TASK',
          entityId: task.id,
          projectId: task.projectId,
          description: assignee
            ? `Tâche « ${task.title} » assignée à ${assignee.fullName}.`
            : `Tâche « ${task.title} » désassignée.`,
          oldValues: {
            assignedToId: existingTask.assignedToId,
            assignedToName: existingTask.assignedTo?.fullName || null,
          },
          newValues: {
            assignedToId: assignee ? assignee.id : null,
            assignedToName: assignee ? assignee.fullName : null,
          },
        },
        tx
      );

      return task;
    });

    return res.status(200).json({
      success: true,
      message: 'Affectation mise à jour avec succès.',
      task: enrichTask(updated),
    });
  } catch (error) {
    console.error('Erreur assignTask :', error);
    return res.status(500).json({ success: false, message: 'Erreur lors de l’assignation.' });
  }
};

/**
 * Modifier uniquement la priorité d'une tâche (Chef de projet propriétaire uniquement)
 */
export const updateTaskPriority = async (req, res) => {
  try {
    const taskId = parseInt(req.params.id, 10);
    if (Number.isNaN(taskId)) {
      return res.status(400).json({ success: false, message: 'Identifiant de tâche invalide.' });
    }

    const existingTask = await prisma.task.findUnique({
      where: { id: taskId },
      include: { project: true },
    });

    if (!existingTask) {
      return res.status(404).json({ success: false, message: 'Tâche introuvable.' });
    }

    if (existingTask.project.createdById !== req.user.id) {
      return res.status(403).json({
        success: false,
        message: 'Accès refusé. Seul le chef de projet responsable peut modifier la priorité.',
      });
    }

    const nextPriority = normalizeTaskPriority(req.body.priority);
    if (!nextPriority || !TASK_PRIORITIES.includes(nextPriority)) {
      return res.status(400).json({
        success: false,
        message: `Priorité invalide. Valeurs autorisées : ${TASK_PRIORITIES.join(', ')}.`,
      });
    }

    const updated = await prisma.$transaction(async (tx) => {
      const task = await tx.task.update({
        where: { id: taskId },
        data: { priority: nextPriority },
        include: TASK_INCLUDE,
      });

      await recordActivity(
        {
          actorId: req.user.id,
          actorName: req.user.fullName,
          action: 'UPDATE',
          entityType: 'TASK',
          entityId: task.id,
          projectId: task.projectId,
          description: `Priorité de « ${task.title} » modifiée (${existingTask.priority} → ${nextPriority}).`,
          oldValues: { priority: existingTask.priority },
          newValues: { priority: nextPriority },
        },
        tx
      );

      return task;
    });

    return res.status(200).json({
      success: true,
      message: 'Priorité mise à jour avec succès.',
      task: enrichTask(updated),
    });
  } catch (error) {
    console.error('Erreur updateTaskPriority :', error);
    return res.status(500).json({ success: false, message: 'Erreur lors de la mise à jour de la priorité.' });
  }
};

/**
 * Supprimer une tâche (Chef de projet propriétaire uniquement)
 */
export const deleteTask = async (req, res) => {
  try {
    const taskId = parseInt(req.params.id, 10);
    if (Number.isNaN(taskId)) {
      return res.status(400).json({
        success: false,
        message: 'Identifiant de tâche invalide.',
      });
    }

    const existingTask = await prisma.task.findUnique({
      where: { id: taskId },
      include: { project: true },
    });

    if (!existingTask) {
      return res.status(404).json({
        success: false,
        message: 'Tâche introuvable.',
      });
    }

    if (existingTask.project.createdById !== req.user.id) {
      return res.status(403).json({
        success: false,
        message: 'Accès refusé. Vous ne pouvez supprimer que les tâches de vos propres projets.',
      });
    }

    await prisma.$transaction(async (tx) => {
      await tx.task.delete({
        where: { id: taskId },
      });
      await recalculateProjectStatus(existingTask.projectId, tx);
      await recordActivity(
        {
          actorId: req.user.id,
          actorName: req.user.fullName,
          action: 'DELETE',
          entityType: 'TASK',
          entityId: taskId,
          projectId: existingTask.projectId,
          description: `Suppression de la tâche « ${existingTask.title} ».`,
          oldValues: {
            id: existingTask.id,
            title: existingTask.title,
            status: existingTask.status,
            priority: existingTask.priority,
            projectId: existingTask.projectId,
          },
        },
        tx
      );
    });

    return res.status(200).json({
      success: true,
      message: 'Tâche supprimée avec succès.',
    });
  } catch (error) {
    console.error('Erreur deleteTask :', error);
    return res.status(500).json({
      success: false,
      message: 'Erreur lors de la suppression de la tâche.',
    });
  }
};
