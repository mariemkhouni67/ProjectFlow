import prisma from '../prisma.js';

export const PROJECT_STATUSES = ['NOT_STARTED', 'IN_PROGRESS', 'COMPLETED'];
export const TASK_STATUSES = ['NOT_STARTED', 'IN_PROGRESS', 'COMPLETED'];
export const TASK_PRIORITIES = ['LOW', 'MEDIUM', 'HIGH'];
export const USER_ROLES = ['ADMIN', 'PROJECT_MANAGER', 'EMPLOYEE'];

const STATUS_ALIASES = {
  NOT_STARTED: 'NOT_STARTED',
  'NON COMMENCÉ': 'NOT_STARTED',
  'NON COMMENCÉE': 'NOT_STARTED',
  'NON_COMMENCE': 'NOT_STARTED',
  IN_PROGRESS: 'IN_PROGRESS',
  'EN COURS': 'IN_PROGRESS',
  COMPLETED: 'COMPLETED',
  'TERMINÉ': 'COMPLETED',
  'TERMINÉE': 'COMPLETED',
};

const PRIORITY_ALIASES = {
  LOW: 'LOW',
  FAIBLE: 'LOW',
  MEDIUM: 'MEDIUM',
  MOYENNE: 'MEDIUM',
  HIGH: 'HIGH',
  HAUTE: 'HIGH',
};

export function normalizeTaskStatus(value) {
  if (!value || typeof value !== 'string') return null;
  return STATUS_ALIASES[value.trim().toUpperCase()] || null;
}

export function normalizeTaskPriority(value) {
  if (!value || typeof value !== 'string') return null;
  return PRIORITY_ALIASES[value.trim().toUpperCase()] || null;
}

/**
 * Calcule le statut d'un projet à partir des statuts de ses tâches :
 * - Projet sans tâche : NOT_STARTED
 * - Toutes les tâches COMPLETED : COMPLETED
 * - Toutes les tâches NOT_STARTED : NOT_STARTED
 * - Sinon (au moins une IN_PROGRESS ou avancement mixte) : IN_PROGRESS
 */
export function computeProjectStatus(tasks = []) {
  if (!Array.isArray(tasks) || tasks.length === 0) {
    return 'NOT_STARTED';
  }

  if (tasks.every((task) => task.status === 'COMPLETED')) {
    return 'COMPLETED';
  }

  if (tasks.every((task) => task.status === 'NOT_STARTED')) {
    return 'NOT_STARTED';
  }

  return 'IN_PROGRESS';
}

/**
 * Extrait la date calendaire YYYY-MM-DD (UTC).
 */
export function toDateOnlyString(dateInput) {
  const date = dateInput instanceof Date ? dateInput : new Date(dateInput);
  if (Number.isNaN(date.getTime())) {
    return null;
  }
  return date.toISOString().slice(0, 10);
}

/**
 * Vérifie que la date d'échéance d'une tâche est cohérente avec les bornes du projet.
 */
export function validateTaskDueDate(dueDate, projectStartDate, projectEndDate) {
  const dueStr = toDateOnlyString(dueDate);
  const startStr = toDateOnlyString(projectStartDate);
  const endStr = toDateOnlyString(projectEndDate);

  if (!dueStr) {
    return { valid: false, message: 'La date d’échéance de la tâche est invalide.' };
  }

  if (startStr && dueStr < startStr) {
    return {
      valid: false,
      message: `La date d’échéance (${dueStr}) ne peut pas être antérieure à la date de début du projet (${startStr}).`,
    };
  }

  if (endStr && dueStr > endStr) {
    return {
      valid: false,
      message: `La date d’échéance (${dueStr}) ne peut pas être postérieure à la date de fin du projet (${endStr}).`,
    };
  }

  return { valid: true };
}

/**
 * Recalcule et persiste le statut d'un projet dans la base de données.
 */
export async function recalculateProjectStatus(projectId, tx = prisma) {
  const tasks = await tx.task.findMany({
    where: { projectId },
    select: { status: true },
  });

  const nextStatus = computeProjectStatus(tasks);

  await tx.project.update({
    where: { id: projectId },
    data: { status: nextStatus },
  });

  return nextStatus;
}

/**
 * S'assure qu'un employé (via userId) figure bien dans la table ProjectMember du projet.
 */
export async function syncProjectMemberByUserId(projectId, userId, tx = prisma) {
  if (!userId) return;
  const employee = await tx.employee.findUnique({
    where: { userId },
    select: { id: true },
  });
  if (!employee) return;

  await tx.projectMember.upsert({
    where: {
      projectId_employeeId: {
        projectId,
        employeeId: employee.id,
      },
    },
    update: {},
    create: {
      projectId,
      employeeId: employee.id,
    },
  });
}

/**
 * Calcule les indicateurs d'avancement d'un projet à partir de ses tâches.
 */
export function buildProjectProgress(tasks = []) {
  const totalTasks = tasks.length;
  const completedTasks = tasks.filter((t) => t.status === 'COMPLETED').length;
  const inProgressTasks = tasks.filter((t) => t.status === 'IN_PROGRESS').length;
  const notStartedTasks = tasks.filter((t) => t.status === 'NOT_STARTED').length;
  const progress = totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : 0;

  return {
    totalTasks,
    completedTasks,
    inProgressTasks,
    notStartedTasks,
    progress,
  };
}
