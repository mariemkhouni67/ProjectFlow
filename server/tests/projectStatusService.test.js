import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  computeProjectStatus,
  validateTaskDueDate,
  buildProjectProgress,
  toDateOnlyString,
  normalizeTaskStatus,
  normalizeTaskPriority,
} from '../src/services/projectStatusService.js';
import { sanitizeLogPayload } from '../src/services/activityLogService.js';
import { authorizeRoles } from '../src/middlewares/auth.js';

describe('projectStatusService & sécurité — Tests unitaires', () => {
  it('retourne NOT_STARTED lorsqu’un projet n’a aucune tâche', () => {
    assert.equal(computeProjectStatus([]), 'NOT_STARTED');
  });

  it('retourne NOT_STARTED lorsque toutes les tâches sont NOT_STARTED', () => {
    assert.equal(
      computeProjectStatus([{ status: 'NOT_STARTED' }, { status: 'NOT_STARTED' }]),
      'NOT_STARTED'
    );
  });

  it('retourne IN_PROGRESS lorsqu’au moins une tâche est IN_PROGRESS ou mixte', () => {
    assert.equal(
      computeProjectStatus([{ status: 'NOT_STARTED' }, { status: 'IN_PROGRESS' }]),
      'IN_PROGRESS'
    );
    assert.equal(
      computeProjectStatus([{ status: 'COMPLETED' }, { status: 'NOT_STARTED' }]),
      'IN_PROGRESS'
    );
  });

  it('retourne COMPLETED uniquement lorsque toutes les tâches sont COMPLETED', () => {
    assert.equal(
      computeProjectStatus([{ status: 'COMPLETED' }, { status: 'COMPLETED' }]),
      'COMPLETED'
    );
  });

  it('valide une date d’échéance comprise dans la période du projet (bornes incluses)', () => {
    const start = new Date('2026-01-10');
    const end = new Date('2026-06-30');
    assert.equal(validateTaskDueDate('2026-01-10', start, end).valid, true);
    assert.equal(validateTaskDueDate('2026-03-15', start, end).valid, true);
    assert.equal(validateTaskDueDate('2026-06-30', start, end).valid, true);
  });

  it('rejette une date d’échéance hors des bornes du projet ou invalide', () => {
    const start = new Date('2026-01-10');
    const end = new Date('2026-06-30');
    assert.equal(validateTaskDueDate('2026-01-09', start, end).valid, false);
    assert.equal(validateTaskDueDate('2026-07-01', start, end).valid, false);
    assert.equal(validateTaskDueDate('invalid-date', start, end).valid, false);
  });

  it('calcule correctement le pourcentage d’avancement', () => {
    const summary = buildProjectProgress([
      { status: 'COMPLETED' },
      { status: 'COMPLETED' },
      { status: 'IN_PROGRESS' },
      { status: 'NOT_STARTED' },
    ]);
    assert.deepEqual(summary, {
      totalTasks: 4,
      completedTasks: 2,
      inProgressTasks: 1,
      notStartedTasks: 1,
      progress: 50,
    });
  });

  it('normalise les statuts et priorités canoniques ou français', () => {
    assert.equal(normalizeTaskStatus('NOT_STARTED'), 'NOT_STARTED');
    assert.equal(normalizeTaskStatus('En cours'), 'IN_PROGRESS');
    assert.equal(normalizeTaskStatus('Terminée'), 'COMPLETED');
    assert.equal(normalizeTaskPriority('HIGH'), 'HIGH');
    assert.equal(normalizeTaskPriority('Faible'), 'LOW');
    assert.equal(toDateOnlyString('2026-05-04T18:30:00.000Z'), '2026-05-04');
  });

  it('supprime les secrets, mots de passe et jetons dans les payloads d’audit', () => {
    const sanitized = sanitizeLogPayload({
      fullName: 'Test User',
      password: 'SecretPassword123',
      passwordHash: '$2a$10$hash',
      token: 'jwt-secret-token',
      nested: {
        currentPassword: 'old',
        newPassword: 'new',
        role: 'EMPLOYEE',
      },
    });
    assert.equal(sanitized.fullName, 'Test User');
    assert.equal(sanitized.password, undefined);
    assert.equal(sanitized.passwordHash, undefined);
    assert.equal(sanitized.token, undefined);
    assert.equal(sanitized.nested.currentPassword, undefined);
    assert.equal(sanitized.nested.newPassword, undefined);
    assert.equal(sanitized.nested.role, 'EMPLOYEE');
  });

  it('authorizeRoles autorise uniquement les rôles permis et rejette les autres avec HTTP 403', () => {
    const middleware = authorizeRoles('ADMIN', 'PROJECT_MANAGER');

    let calledNext = false;
    middleware({ user: { role: 'PROJECT_MANAGER' } }, {}, () => {
      calledNext = true;
    });
    assert.equal(calledNext, true);

    let statusCode = null;
    let payload = null;
    const mockRes = {
      status(code) {
        statusCode = code;
        return this;
      },
      json(body) {
        payload = body;
        return this;
      },
    };
    middleware({ user: { role: 'EMPLOYEE' } }, mockRes, () => {
      throw new Error('Ne doit pas appeler next()');
    });
    assert.equal(statusCode, 403);
    assert.equal(payload.success, false);
  });
});
