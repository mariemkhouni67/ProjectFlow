import prisma from '../prisma.js';
import { buildProjectProgress, toDateOnlyString } from './projectStatusService.js';
import { formatActivityLog } from './activityLogService.js';
import { buildActivityLogScopeWhere } from '../controllers/activityLogController.js';

/**
 * Calcule les statistiques complètes du tableau de bord et l'activité récente selon le rôle.
 */
export async function computeDashboardStats(user, db = prisma) {
  const { role, id: userId } = user;

  let projectWhere = {};
  let taskWhere = {};

  if (role === 'EMPLOYEE') {
    projectWhere = {
      OR: [
        { members: { some: { employee: { userId } } } },
        { tasks: { some: { assignedToId: userId } } },
      ],
    };
    taskWhere = { assignedToId: userId };
  } else if (role === 'PROJECT_MANAGER') {
    projectWhere = { createdById: userId };
    taskWhere = { project: { createdById: userId } };
  }

  const activityWhere = await buildActivityLogScopeWhere(user, db);

  const [projects, tasks, recentLogs] = await Promise.all([
    db.project.findMany({
      where: projectWhere,
      include: {
        createdBy: { select: { id: true, fullName: true, email: true } },
        tasks: {
          select: { id: true, status: true, priority: true, dueDate: true },
        },
        _count: { select: { tasks: true, members: true } },
      },
      orderBy: { createdAt: 'desc' },
    }),
    db.task.findMany({
      where: taskWhere,
      include: {
        project: { select: { id: true, name: true, status: true } },
        assignedTo: { select: { id: true, fullName: true, email: true } },
      },
      orderBy: { createdAt: 'desc' },
    }),
    db.activityLog.findMany({
      where: activityWhere,
      include: {
        actor: { select: { id: true, fullName: true, email: true, role: true } },
      },
      orderBy: { createdAt: 'desc' },
      take: 8,
    }),
  ]);

  const todayStr = toDateOnlyString(new Date());

  const totalProjects = projects.length;
  const notStartedProjects = projects.filter((p) => p.status === 'NOT_STARTED').length;
  const inProgressProjects = projects.filter((p) => p.status === 'IN_PROGRESS').length;
  const completedProjects = projects.filter((p) => p.status === 'COMPLETED').length;

  const totalTasks = tasks.length;
  const completedTasks = tasks.filter((t) => t.status === 'COMPLETED').length;
  const inProgressTasks = tasks.filter((t) => t.status === 'IN_PROGRESS').length;
  const notStartedTasks = tasks.filter((t) => t.status === 'NOT_STARTED').length;
  const overdueTasks = tasks.filter(
    (t) => t.status !== 'COMPLETED' && toDateOnlyString(t.dueDate) < todayStr
  ).length;

  const completionRate = totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : 0;

  const tasksByStatus = [
    { key: 'NOT_STARTED', label: 'Non commencée', count: notStartedTasks },
    { key: 'IN_PROGRESS', label: 'En cours', count: inProgressTasks },
    { key: 'COMPLETED', label: 'Terminée', count: completedTasks },
  ];

  const tasksByPriority = [
    { key: 'HIGH', label: 'Haute', count: tasks.filter((t) => t.priority === 'HIGH').length },
    { key: 'MEDIUM', label: 'Moyenne', count: tasks.filter((t) => t.priority === 'MEDIUM').length },
    { key: 'LOW', label: 'Faible', count: tasks.filter((t) => t.priority === 'LOW').length },
  ];

  const projectsByStatus = [
    { key: 'NOT_STARTED', label: 'Non commencé', count: notStartedProjects },
    { key: 'IN_PROGRESS', label: 'En cours', count: inProgressProjects },
    { key: 'COMPLETED', label: 'Terminé', count: completedProjects },
  ];

  const projectsProgress = projects.map((project) => {
    const summary = buildProjectProgress(project.tasks);
    return {
      id: project.id,
      name: project.name,
      status: project.status,
      startDate: project.startDate,
      endDate: project.endDate,
      ...summary,
    };
  });

  const recentProjects = projects.slice(0, 5).map((project) => ({
    ...project,
    ...buildProjectProgress(project.tasks),
  }));

  const recentTasks = tasks.slice(0, 5).map((task) => ({
    ...task,
    isOverdue: task.status !== 'COMPLETED' && toDateOnlyString(task.dueDate) < todayStr,
  }));

  const attentionTasks = tasks
    .filter((task) => {
      if (task.status === 'COMPLETED') return false;
      const isOverdue = toDateOnlyString(task.dueDate) < todayStr;
      return isOverdue || task.priority === 'HIGH';
    })
    .sort((a, b) => new Date(a.dueDate) - new Date(b.dueDate))
    .slice(0, 6)
    .map((task) => ({
      ...task,
      isOverdue: toDateOnlyString(task.dueDate) < todayStr,
    }));

  let totalEmployees = 0;
  let activeEmployees = 0;
  let totalUsers = 0;
  let activeUsers = 0;
  let employeeWorkload = [];

  if (role === 'ADMIN' || role === 'PROJECT_MANAGER') {
    const employees = await db.user.findMany({
      where: { role: 'EMPLOYEE' },
      select: {
        id: true,
        fullName: true,
        email: true,
        isActive: true,
        employeeProfile: { select: { jobTitle: true, department: true } },
        tasksAssigned: {
          where: role === 'PROJECT_MANAGER' ? { project: { createdById: userId } } : undefined,
          select: { id: true, status: true, dueDate: true },
        },
      },
      orderBy: { fullName: 'asc' },
    });

    totalEmployees = employees.length;
    activeEmployees = employees.filter((e) => e.isActive).length;

    employeeWorkload = employees.map((emp) => {
      const empTasks = emp.tasksAssigned || [];
      return {
        id: emp.id,
        fullName: emp.fullName,
        jobTitle: emp.employeeProfile?.jobTitle || 'Employé',
        department: emp.employeeProfile?.department || 'Équipe',
        isActive: emp.isActive,
        totalTasks: empTasks.length,
        completedTasks: empTasks.filter((t) => t.status === 'COMPLETED').length,
        inProgressTasks: empTasks.filter((t) => t.status === 'IN_PROGRESS').length,
        notStartedTasks: empTasks.filter((t) => t.status === 'NOT_STARTED').length,
        overdueTasks: empTasks.filter(
          (t) => t.status !== 'COMPLETED' && toDateOnlyString(t.dueDate) < todayStr
        ).length,
      };
    });
  }

  if (role === 'ADMIN') {
    const [allUsers, activeUsersCount] = await Promise.all([
      db.user.count(),
      db.user.count({ where: { isActive: true } }),
    ]);
    totalUsers = allUsers;
    activeUsers = activeUsersCount;
  }

  return {
    stats: {
      totalProjects,
      notStartedProjects,
      inProgressProjects,
      completedProjects,
      totalTasks,
      completedTasks,
      inProgressTasks,
      notStartedTasks,
      overdueTasks,
      completionRate,
      totalEmployees,
      activeEmployees,
      totalUsers,
      activeUsers,
    },
    charts: {
      tasksByStatus,
      tasksByPriority,
      projectsByStatus,
      projectsProgress,
      employeeWorkload,
    },
    recentProjects,
    recentTasks,
    attentionTasks,
    recentActivity: recentLogs.map(formatActivityLog),
  };
}
