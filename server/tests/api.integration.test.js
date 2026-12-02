import { describe, it, before, after } from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import fs from 'node:fs';
import { execSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import bcrypt from 'bcryptjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const testDbPath = path.resolve(__dirname, 'test.db');

if (fs.existsSync(testDbPath)) {
  fs.unlinkSync(testDbPath);
}

process.env.DATABASE_URL = `file:${testDbPath}`;
process.env.JWT_SECRET = 'projectflow_test_secret_key';
process.env.NODE_ENV = 'test';

execSync('npx prisma db push --skip-generate --accept-data-loss', {
  cwd: path.resolve(__dirname, '..'),
  env: { ...process.env, DATABASE_URL: `file:${testDbPath}` },
  stdio: 'pipe',
});

const { default: prisma } = await import('../src/prisma.js');
const { default: app } = await import('../src/app.js');

let server;
let baseUrl;
let adminToken;
let pm1Token;
let pm2Token;
let emp1Token;
let emp2Token;
let pm1User;
let pm2User;
let emp1User;
let emp2User;

async function api(pathUrl, { method = 'GET', token, body } = {}) {
  const headers = { 'Content-Type': 'application/json' };
  if (token) headers.Authorization = `Bearer ${token}`;

  const res = await fetch(`${baseUrl}${pathUrl}`, {
    method,
    headers,
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });
  const data = await res.json();
  return { status: res.status, data };
}

describe('ProjectFlow API — Permissions, Règles métier & Audit automatique', () => {
  before(async () => {
    const hash = await bcrypt.hash('Test123!', 10);

    await prisma.user.create({
      data: { email: 'admin@test.local', password: hash, fullName: 'Admin Test', role: 'ADMIN' },
    });
    pm1User = await prisma.user.create({
      data: { email: 'pm1@test.local', password: hash, fullName: 'PM Un', role: 'PROJECT_MANAGER' },
    });
    pm2User = await prisma.user.create({
      data: { email: 'pm2@test.local', password: hash, fullName: 'PM Deux', role: 'PROJECT_MANAGER' },
    });
    emp1User = await prisma.user.create({
      data: {
        email: 'emp1@test.local',
        password: hash,
        fullName: 'Employe Un',
        role: 'EMPLOYEE',
        employeeProfile: { create: { jobTitle: 'Développeur', department: 'IT' } },
      },
    });
    emp2User = await prisma.user.create({
      data: {
        email: 'emp2@test.local',
        password: hash,
        fullName: 'Employe Deux',
        role: 'EMPLOYEE',
        employeeProfile: { create: { jobTitle: 'QA', department: 'Qualité' } },
      },
    });

    await new Promise((resolve) => {
      server = app.listen(0, () => {
        const { port } = server.address();
        baseUrl = `http://127.0.0.1:${port}/api`;
        resolve();
      });
    });
  });

  after(async () => {
    await prisma.$disconnect();
    if (server) {
      await new Promise((resolve) => server.close(resolve));
    }
    if (fs.existsSync(testDbPath)) {
      fs.unlinkSync(testDbPath);
    }
  });

  it('authentifie les acteurs, enregistre les logs LOGIN et ne divulgue jamais de mot de passe', async () => {
    const resAdmin = await api('/auth/login', {
      method: 'POST',
      body: { email: 'admin@test.local', password: 'Test123!' },
    });
    const resPm1 = await api('/auth/login', {
      method: 'POST',
      body: { email: 'pm1@test.local', password: 'Test123!' },
    });
    const resPm2 = await api('/auth/login', {
      method: 'POST',
      body: { email: 'pm2@test.local', password: 'Test123!' },
    });
    const resEmp1 = await api('/auth/login', {
      method: 'POST',
      body: { email: 'emp1@test.local', password: 'Test123!' },
    });
    const resEmp2 = await api('/auth/login', {
      method: 'POST',
      body: { email: 'emp2@test.local', password: 'Test123!' },
    });

    assert.equal(resAdmin.status, 200);
    assert.equal(resAdmin.data.user.password, undefined);
    assert.equal(resPm1.status, 200);
    assert.equal(resPm2.status, 200);
    assert.equal(resEmp1.status, 200);
    assert.equal(resEmp2.status, 200);

    adminToken = resAdmin.data.token;
    pm1Token = resPm1.data.token;
    pm2Token = resPm2.data.token;
    emp1Token = resEmp1.data.token;
    emp2Token = resEmp2.data.token;

    const badLogin = await api('/auth/login', {
      method: 'POST',
      body: { email: 'admin@test.local', password: 'WrongPassword' },
    });
    assert.equal(badLogin.status, 401);

    const logs = await prisma.activityLog.findMany({ where: { action: 'LOGIN' } });
    assert.equal(logs.length, 5);
  });

  it('Admin gère les utilisateurs/employés, consulte tous les projets et statistiques, sans droits PM', async () => {
    // Admin peut créer et modifier un employé
    const createEmp = await api('/employees', {
      method: 'POST',
      token: adminToken,
      body: {
        fullName: 'Nouveau Collaborateur',
        email: 'collab@test.local',
        password: 'SecretPassword123',
        jobTitle: 'Analyst',
        department: 'Produit',
      },
    });
    assert.equal(createEmp.status, 201);
    assert.equal(createEmp.data.employee.password, undefined);
    const createdCollabId = createEmp.data.employee.id;

    // Admin peut activer/désactiver un utilisateur
    const toggle = await api(`/users/${createdCollabId}/status`, {
      method: 'PATCH',
      token: adminToken,
      body: { isActive: false },
    });
    assert.equal(toggle.status, 200);
    assert.equal(toggle.data.user.isActive, false);

    // Compte désactivé ne peut plus se connecter
    const blockedLogin = await api('/auth/login', {
      method: 'POST',
      body: { email: 'collab@test.local', password: 'SecretPassword123' },
    });
    assert.equal(blockedLogin.status, 403);

    // Admin ne peut PAS créer de projet (réservé Chef de projet)
    const adminCreateProj = await api('/projects', {
      method: 'POST',
      token: adminToken,
      body: { name: 'Interdit Admin', startDate: '2026-01-01', endDate: '2026-02-01' },
    });
    assert.equal(adminCreateProj.status, 403);

    // Supprimer l'employé temporaire
    const delCollab = await api(`/employees/${createdCollabId}`, {
      method: 'DELETE',
      token: adminToken,
    });
    assert.equal(delCollab.status, 200);
  });

  let project1Id;

  it('Chef de projet crée/modifie ses projets, mais ne peut modifier le projet d’un autre chef', async () => {
    const p1 = await api('/projects', {
      method: 'POST',
      token: pm1Token,
      body: {
        name: 'Projet Principal',
        description: 'Projet géré par PM1',
        startDate: '2026-01-01',
        endDate: '2026-12-31',
      },
    });
    assert.equal(p1.status, 201);
    assert.equal(p1.data.project.status, 'NOT_STARTED');
    project1Id = p1.data.project.id;

    // Nom dupliqué rejeté (et aucun log CREATE supplémentaire ne doit être écrit)
    const beforeLogCount = await prisma.activityLog.count();
    const dup = await api('/projects', {
      method: 'POST',
      token: pm1Token,
      body: {
        name: 'projet principal',
        startDate: '2026-01-01',
        endDate: '2026-06-01',
      },
    });
    assert.equal(dup.status, 400);
    const afterLogCount = await prisma.activityLog.count();
    assert.equal(afterLogCount, beforeLogCount);

    // PM1 modifie son projet
    const editOk = await api(`/projects/${project1Id}`, {
      method: 'PUT',
      token: pm1Token,
      body: { description: 'Description mise à jour' },
    });
    assert.equal(editOk.status, 200);

    // PM2 ne peut pas modifier ou supprimer le projet de PM1
    const pm2Edit = await api(`/projects/${project1Id}`, {
      method: 'PUT',
      token: pm2Token,
      body: { name: 'Détourné' },
    });
    assert.equal(pm2Edit.status, 403);

    const pm2Delete = await api(`/projects/${project1Id}`, {
      method: 'DELETE',
      token: pm2Token,
    });
    assert.equal(pm2Delete.status, 403);

    // Admin consulte tous les projets
    const adminList = await api('/projects', { token: adminToken });
    assert.equal(adminList.status, 200);
    assert.equal(adminList.data.count, 1);
  });

  let task1Id;
  let task2Id;

  it('valide les règles métier des tâches, met à jour ProjectMember et recalcule le statut du projet', async () => {
    const beforeLogCount = await prisma.activityLog.count();

    // Tâche sans projet
    const noProj = await api('/tasks', {
      method: 'POST',
      token: pm1Token,
      body: { title: 'Sans projet', dueDate: '2026-05-01' },
    });
    assert.equal(noProj.status, 400);

    // Assignation employé inexistant
    const badEmp = await api('/tasks', {
      method: 'POST',
      token: pm1Token,
      body: { title: 'Bad Emp', projectId: project1Id, assignedToId: 99999, dueDate: '2026-05-01' },
    });
    assert.equal(badEmp.status, 400);

    // Date incohérente
    const badDate = await api('/tasks', {
      method: 'POST',
      token: pm1Token,
      body: { title: 'Bad Date', projectId: project1Id, dueDate: '2027-02-01' },
    });
    assert.equal(badDate.status, 400);

    // Aucun log d'échec trompeur créé
    assert.equal(await prisma.activityLog.count(), beforeLogCount);

    // Tâche 1 non assignée (optionnel)
    const t1 = await api('/tasks', {
      method: 'POST',
      token: pm1Token,
      body: {
        title: 'Tâche Architecture',
        projectId: project1Id,
        priority: 'HIGH',
        status: 'NOT_STARTED',
        dueDate: '2026-06-01',
      },
    });
    assert.equal(t1.status, 201);
    assert.equal(t1.data.task.project.status, 'NOT_STARTED');
    task1Id = t1.data.task.id;

    // Tâche 2 assignée à emp1 -> statut IN_PROGRESS -> Project devient IN_PROGRESS + ProjectMember créé
    const t2 = await api('/tasks', {
      method: 'POST',
      token: pm1Token,
      body: {
        title: 'Tâche Développement',
        projectId: project1Id,
        assignedToId: emp1User.id,
        priority: 'MEDIUM',
        status: 'IN_PROGRESS',
        dueDate: '2026-12-25',
      },
    });
    assert.equal(t2.status, 201);
    assert.equal(t2.data.task.project.status, 'IN_PROGRESS');
    task2Id = t2.data.task.id;

    const membership = await prisma.projectMember.findFirst({
      where: { projectId: project1Id, employee: { userId: emp1User.id } },
    });
    assert.ok(membership);
  });

  it('applique strictement les permissions Employé et empêche la suppression projet/employé selon les règles', async () => {
    // Emp2 n'est ni membre ni assigné -> ne voit pas le projet ni la tâche de Emp1
    const emp2Proj = await api(`/projects/${project1Id}`, { token: emp2Token });
    assert.equal(emp2Proj.status, 403);

    const emp2Task = await api(`/tasks/${task2Id}`, { token: emp2Token });
    assert.equal(emp2Task.status, 403);

    // Emp1 voit le projet et sa tâche, mais ne peut ni changer la priorité ni assigner ni supprimer
    const emp1Proj = await api(`/projects/${project1Id}`, { token: emp1Token });
    assert.equal(emp1Proj.status, 200);

    const emp1ChangePriority = await api(`/tasks/${task2Id}/priority`, {
      method: 'PATCH',
      token: emp1Token,
      body: { priority: 'HIGH' },
    });
    assert.equal(emp1ChangePriority.status, 403);

    const emp1Assign = await api(`/tasks/${task2Id}/assign`, {
      method: 'PATCH',
      token: emp1Token,
      body: { assignedToId: emp2User.id },
    });
    assert.equal(emp1Assign.status, 403);

    // Projet avec tâches non supprimable
    const delProj = await api(`/projects/${project1Id}`, { method: 'DELETE', token: pm1Token });
    assert.equal(delProj.status, 400);

    // Employé avec tâche IN_PROGRESS non supprimable
    const delEmp = await api(`/employees/${emp1User.id}`, { method: 'DELETE', token: adminToken });
    assert.equal(delEmp.status, 400);

    // Emp1 termine sa tâche -> log STATUS_CHANGE créé
    const completeT2 = await api(`/tasks/${task2Id}/status`, {
      method: 'PATCH',
      token: emp1Token,
      body: { status: 'COMPLETED' },
    });
    assert.equal(completeT2.status, 200);
    assert.equal(completeT2.data.task.status, 'COMPLETED');

    // PM1 termine task1 -> Projet devient COMPLETED automatiquement
    const completeT1 = await api(`/tasks/${task1Id}/status`, {
      method: 'PATCH',
      token: pm1Token,
      body: { status: 'COMPLETED' },
    });
    assert.equal(completeT1.status, 200);
    assert.equal(completeT1.data.task.project.status, 'COMPLETED');
  });

  it('vérifie les statistiques réelles, la traçabilité ActivityLog et l’absence de fuite de secrets', async () => {
    const adminStats = await api('/stats/dashboard', { token: adminToken });
    assert.equal(adminStats.status, 200);
    assert.equal(adminStats.data.stats.totalProjects, 1);
    assert.equal(adminStats.data.stats.completedProjects, 1);
    assert.equal(adminStats.data.stats.totalTasks, 2);
    assert.equal(adminStats.data.stats.completedTasks, 2);

    const emp1Stats = await api('/stats/dashboard', { token: emp1Token });
    assert.equal(emp1Stats.status, 200);
    assert.equal(emp1Stats.data.stats.totalTasks, 1);

    const adminLogs = await api('/activity-logs', { token: adminToken });
    assert.equal(adminLogs.status, 200);
    assert.ok(adminLogs.data.logs.length > 0);

    // Vérifier qu'aucun secret/mot de passe ne figure dans les logs
    const serialized = JSON.stringify(adminLogs.data.logs);
    assert.equal(serialized.includes('SecretPassword123'), false);
    assert.equal(serialized.includes('Test123!'), false);

    // Vérifier que les logs ne peuvent être ni modifiés ni supprimés via API
    const tryDeleteLog = await api(`/activity-logs/${adminLogs.data.logs[0].id}`, {
      method: 'DELETE',
      token: adminToken,
    });
    assert.equal(tryDeleteLog.status, 404);
  });
});
