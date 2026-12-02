import prisma from '../prisma.js';

export const LOG_ACTIONS = [
  'CREATE',
  'UPDATE',
  'DELETE',
  'LOGIN',
  'LOGOUT',
  'ASSIGN',
  'STATUS_CHANGE',
];

export const LOG_ENTITY_TYPES = ['USER', 'EMPLOYEE', 'PROJECT', 'TASK', 'AUTH'];

const SENSITIVE_KEYS = new Set([
  'password',
  'passwordhash',
  'currentpassword',
  'newpassword',
  'token',
  'accesstoken',
  'refreshtoken',
  'jwt',
  'secret',
  'cookie',
]);

/**
 * Supprime récursivement tout champ sensible avant enregistrement dans l'historique.
 */
export function sanitizeLogPayload(input) {
  if (input === null || input === undefined) return null;

  if (Array.isArray(input)) {
    return input.map((item) => sanitizeLogPayload(item));
  }

  if (input instanceof Date) {
    return input.toISOString();
  }

  if (typeof input === 'object') {
    const clean = {};
    for (const [key, value] of Object.entries(input)) {
      if (SENSITIVE_KEYS.has(key.toLowerCase())) {
        continue;
      }
      clean[key] = sanitizeLogPayload(value);
    }
    return Object.keys(clean).length > 0 ? clean : null;
  }

  return input;
}

/**
 * Enregistre une entrée d'activité métier ou d'authentification.
 * Utilise idéalement la même transaction Prisma (tx) que l'opération métier.
 */
export async function recordActivity(
  {
    actorId = null,
    actorName = null,
    action,
    entityType,
    entityId = null,
    projectId = null,
    description,
    oldValues = null,
    newValues = null,
  },
  tx = prisma
) {
  if (!LOG_ACTIONS.includes(action)) {
    throw new Error(`Action d'audit invalide : ${action}`);
  }
  if (!LOG_ENTITY_TYPES.includes(entityType)) {
    throw new Error(`Type d'entité d'audit invalide : ${entityType}`);
  }

  const cleanOld = sanitizeLogPayload(oldValues);
  const cleanNew = sanitizeLogPayload(newValues);

  return tx.activityLog.create({
    data: {
      actorId,
      actorName,
      action,
      entityType,
      entityId,
      projectId,
      description,
      oldValues: cleanOld ? JSON.stringify(cleanOld) : null,
      newValues: cleanNew ? JSON.stringify(cleanNew) : null,
    },
  });
}

/**
 * Formate un enregistrement ActivityLog pour la réponse API.
 */
export function formatActivityLog(log) {
  let parsedOld = null;
  let parsedNew = null;

  try {
    parsedOld = log.oldValues ? JSON.parse(log.oldValues) : null;
  } catch {
    parsedOld = null;
  }

  try {
    parsedNew = log.newValues ? JSON.parse(log.newValues) : null;
  } catch {
    parsedNew = null;
  }

  return {
    id: log.id,
    actorId: log.actorId,
    actor: log.actor || null,
    actorName: log.actor?.fullName || log.actorName || 'Système',
    action: log.action,
    entityType: log.entityType,
    entityId: log.entityId,
    projectId: log.projectId,
    description: log.description,
    oldValues: parsedOld,
    newValues: parsedNew,
    createdAt: log.createdAt,
  };
}
