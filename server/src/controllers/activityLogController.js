import prisma from '../prisma.js';
import { formatActivityLog } from '../services/activityLogService.js';

/**
 * Construit le périmètre de visibilité des logs selon le rôle de l'utilisateur.
 */
export async function buildActivityLogScopeWhere(user, db = prisma) {
  if (user.role === 'ADMIN') {
    return {};
  }

  if (user.role === 'PROJECT_MANAGER') {
    const managedProjects = await db.project.findMany({
      where: { createdById: user.id },
      select: { id: true },
    });
    const projectIds = managedProjects.map((p) => p.id);

    return {
      OR: [
        { actorId: user.id },
        ...(projectIds.length > 0
          ? [
              { projectId: { in: projectIds } },
              { entityType: 'PROJECT', entityId: { in: projectIds } },
            ]
          : []),
      ],
    };
  }

  // EMPLOYEE : ses propres actions + activités sur ses tâches assignées
  const assignedTasks = await db.task.findMany({
    where: { assignedToId: user.id },
    select: { id: true },
  });
  const taskIds = assignedTasks.map((t) => t.id);

  return {
    OR: [
      { actorId: user.id },
      ...(taskIds.length > 0 ? [{ entityType: 'TASK', entityId: { in: taskIds } }] : []),
    ],
  };
}

/**
 * Consulter l'historique des activités (lecture seule, filtrable et scopé par rôle)
 */
export const getActivityLogs = async (req, res) => {
  try {
    const { actorId, action, entityType, startDate, endDate, search, limit = '100' } = req.query;

    const scopeWhere = await buildActivityLogScopeWhere(req.user);
    const filters = [scopeWhere];

    if (actorId && actorId !== 'ALL') {
      const parsedActorId = parseInt(actorId, 10);
      if (!Number.isNaN(parsedActorId)) {
        filters.push({ actorId: parsedActorId });
      }
    }

    if (action && action !== 'ALL') {
      filters.push({ action });
    }

    if (entityType && entityType !== 'ALL') {
      filters.push({ entityType });
    }

    if (startDate || endDate) {
      const dateFilter = {};
      if (startDate) {
        const parsedStart = new Date(`${startDate}T00:00:00.000Z`);
        if (!Number.isNaN(parsedStart.getTime())) {
          dateFilter.gte = parsedStart;
        }
      }
      if (endDate) {
        const parsedEnd = new Date(`${endDate}T23:59:59.999Z`);
        if (!Number.isNaN(parsedEnd.getTime())) {
          dateFilter.lte = parsedEnd;
        }
      }
      if (Object.keys(dateFilter).length > 0) {
        filters.push({ createdAt: dateFilter });
      }
    }

    const takeLimit = Math.min(Math.max(parseInt(limit, 10) || 100, 1), 250);

    let logs = await prisma.activityLog.findMany({
      where: filters.length > 1 ? { AND: filters } : scopeWhere,
      include: {
        actor: {
          select: { id: true, fullName: true, email: true, role: true },
        },
      },
      orderBy: { createdAt: 'desc' },
      take: takeLimit,
    });

    if (search && search.trim()) {
      const q = search.trim().toLowerCase();
      logs = logs.filter(
        (l) =>
          l.description.toLowerCase().includes(q) ||
          (l.actor?.fullName && l.actor.fullName.toLowerCase().includes(q)) ||
          (l.actorName && l.actorName.toLowerCase().includes(q))
      );
    }

    let actors = [];
    if (req.user.role === 'ADMIN') {
      actors = await prisma.user.findMany({
        select: { id: true, fullName: true, role: true },
        orderBy: { fullName: 'asc' },
      });
    } else if (req.user.role === 'PROJECT_MANAGER') {
      actors = await prisma.user.findMany({
        where: {
          OR: [{ id: req.user.id }, { role: 'EMPLOYEE' }],
        },
        select: { id: true, fullName: true, role: true },
        orderBy: { fullName: 'asc' },
      });
    } else {
      actors = [{ id: req.user.id, fullName: req.user.fullName, role: req.user.role }];
    }

    return res.status(200).json({
      success: true,
      count: logs.length,
      logs: logs.map(formatActivityLog),
      actors,
    });
  } catch (error) {
    console.error('Erreur getActivityLogs :', error);
    return res.status(500).json({
      success: false,
      message: 'Erreur lors de la récupération de l’historique des activités.',
    });
  }
};
