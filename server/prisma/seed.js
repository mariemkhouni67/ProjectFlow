import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';
import { recalculateProjectStatus } from '../src/services/projectStatusService.js';
import { recordActivity } from '../src/services/activityLogService.js';

const prisma = new PrismaClient();

async function ensureUserWithProfile({ email, passwordHash, fullName, role, isActive = true, profile }) {
  const existing = await prisma.user.findUnique({
    where: { email },
    include: { employeeProfile: true },
  });

  if (existing) {
    return prisma.user.update({
      where: { id: existing.id },
      data: {
        fullName,
        role,
        isActive,
        ...(role === 'EMPLOYEE' && profile && !existing.employeeProfile
          ? { employeeProfile: { create: profile } }
          : {}),
      },
      include: { employeeProfile: true },
    });
  }

  return prisma.user.create({
    data: {
      email,
      password: passwordHash,
      fullName,
      role,
      isActive,
      ...(role === 'EMPLOYEE' && profile ? { employeeProfile: { create: profile } } : {}),
    },
    include: { employeeProfile: true },
  });
}

async function ensureProject({ name, description, startDate, endDate, createdById, employeeIds }) {
  let project = await prisma.project.findUnique({ where: { name } });
  if (project) {
    project = await prisma.project.update({
      where: { id: project.id },
      data: {
        description,
        startDate,
        endDate,
        createdById,
      },
    });
  } else {
    project = await prisma.project.create({
      data: {
        name,
        description,
        startDate,
        endDate,
        status: 'NOT_STARTED',
        createdById,
      },
    });
  }

  for (const empId of employeeIds) {
    await prisma.projectMember.upsert({
      where: {
        projectId_employeeId: {
          projectId: project.id,
          employeeId: empId,
        },
      },
      update: {},
      create: {
        projectId: project.id,
        employeeId: empId,
      },
    });
  }

  return project;
}

async function ensureTask({ title, description, status, priority, dueDate, projectId, assignedToId }) {
  const existing = await prisma.task.findFirst({
    where: { title, projectId },
  });
  if (existing) return existing;

  return prisma.task.create({
    data: {
      title,
      description,
      status,
      priority,
      dueDate,
      completedAt: status === 'COMPLETED' ? new Date() : null,
      projectId,
      assignedToId,
    },
  });
}

async function main() {
  console.log('🌱 Début de l’initialisation / mise à jour de la base de données (Seeding)...');

  const saltRounds = 10;
  const adminHash = await bcrypt.hash('Admin123!', saltRounds);
  const pmHash = await bcrypt.hash('Chef123!', saltRounds);
  const empHash = await bcrypt.hash('Employe123!', saltRounds);

  const admin = await ensureUserWithProfile({
    email: 'admin@projectflow.com',
    passwordHash: adminHash,
    fullName: 'Sophie Martin',
    role: 'ADMIN',
  });

  const pm = await ensureUserWithProfile({
    email: 'chef@projectflow.com',
    passwordHash: pmHash,
    fullName: 'Alexandre Dubois',
    role: 'PROJECT_MANAGER',
  });

  const emp1 = await ensureUserWithProfile({
    email: 'employe@projectflow.com',
    passwordHash: empHash,
    fullName: 'Camille Bernard',
    role: 'EMPLOYEE',
    profile: {
      jobTitle: 'Développeur Full-Stack',
      department: 'Ingénierie Web',
      phone: '+216 77 210 340',
      hireDate: new Date('2024-02-15'),
    },
  });

  const emp2 = await ensureUserWithProfile({
    email: 'lucas.moreau@projectflow.com',
    passwordHash: empHash,
    fullName: 'Lucas Moreau',
    role: 'EMPLOYEE',
    profile: {
      jobTitle: 'Designer UI/UX',
      department: 'Produit & Design',
      phone: '+216 77 210 412',
      hireDate: new Date('2024-06-01'),
    },
  });

  const emp3 = await ensureUserWithProfile({
    email: 'nadia.benali@projectflow.com',
    passwordHash: empHash,
    fullName: 'Nadia Benali',
    role: 'EMPLOYEE',
    profile: {
      jobTitle: 'Ingénieure QA & DevOps',
      department: 'Qualité & Infrastructure',
      phone: '+216 77 210 589',
      hireDate: new Date('2023-11-10'),
    },
  });

  const project1 = await ensureProject({
    name: 'Refonte du Portail Web Client',
    description:
      'Modernisation de l’interface utilisateur et migration vers une architecture moderne avec React et Node.js.',
    startDate: new Date('2026-01-10'),
    endDate: new Date('2026-12-30'),
    createdById: pm.id,
    employeeIds: [emp1.employeeProfile.id, emp2.employeeProfile.id, emp3.employeeProfile.id],
  });

  const project2 = await ensureProject({
    name: 'Application Mobile Logistique',
    description:
      'Développement de l’application de suivi des livraisons pour les chauffeurs et gestionnaires d’entrepôt.',
    startDate: new Date('2026-06-01'),
    endDate: new Date('2027-02-15'),
    createdById: pm.id,
    employeeIds: [emp1.employeeProfile.id, emp2.employeeProfile.id],
  });

  const project3 = await ensureProject({
    name: 'Audit Sécurité & Conformité RGPD',
    description:
      'Vérification de l’infrastructure cloud, durcissement des accès et mise aux normes des registres de traitement.',
    startDate: new Date('2025-09-01'),
    endDate: new Date('2025-12-20'),
    createdById: pm.id,
    employeeIds: [emp1.employeeProfile.id, emp3.employeeProfile.id],
  });

  const project4 = await ensureProject({
    name: 'Migration Cloud & Pipeline CI/CD',
    description:
      'Automatisation des déploiements continus et conteneurisation des services applicatifs.',
    startDate: new Date('2026-11-01'),
    endDate: new Date('2027-03-31'),
    createdById: pm.id,
    employeeIds: [emp3.employeeProfile.id],
  });

  const demoTasks = [
    {
      title: 'Concevoir les maquettes Figma du tableau de bord',
      description: 'Créer le design system 2026 et les écrans responsive desktop/mobile.',
      status: 'COMPLETED',
      priority: 'HIGH',
      dueDate: new Date('2026-03-15'),
      projectId: project1.id,
      assignedToId: emp2.id,
    },
    {
      title: 'Développer l’API REST d’authentification JWT',
      description: 'Implémenter la connexion sécurisée, bcrypt et le contrôle d’accès RBAC.',
      status: 'COMPLETED',
      priority: 'HIGH',
      dueDate: new Date('2026-04-20'),
      projectId: project1.id,
      assignedToId: emp1.id,
    },
    {
      title: 'Intégrer le module de gestion des tâches React',
      description: 'Tableaux filtrables, recherche instantanée, tri et formulaires modaux.',
      status: 'IN_PROGRESS',
      priority: 'HIGH',
      dueDate: new Date('2026-11-15'),
      projectId: project1.id,
      assignedToId: emp1.id,
    },
    {
      title: 'Rédiger la suite de tests d’intégration backend',
      description: 'Couvrir les règles métier critiques et les validations d’API.',
      status: 'IN_PROGRESS',
      priority: 'MEDIUM',
      dueDate: new Date('2026-12-18'),
      projectId: project1.id,
      assignedToId: emp3.id,
    },
    {
      title: 'Optimiser les performances et l’accessibilité WCAG',
      description: 'Audit Lighthouse, contrastes et navigation clavier.',
      status: 'NOT_STARTED',
      priority: 'LOW',
      dueDate: new Date('2026-12-26'),
      projectId: project1.id,
      assignedToId: null,
    },
    {
      title: 'Spécifier l’architecture hors-ligne mobile',
      description: 'Définir le mécanisme de synchronisation des tournées en zone blanche.',
      status: 'NOT_STARTED',
      priority: 'HIGH',
      dueDate: new Date('2026-12-20'),
      projectId: project2.id,
      assignedToId: emp1.id,
    },
    {
      title: 'Prototyper le scanner de colis par QR Code',
      description: 'Maquette interactive et tests ergonomiques terrain.',
      status: 'NOT_STARTED',
      priority: 'MEDIUM',
      dueDate: new Date('2027-01-15'),
      projectId: project2.id,
      assignedToId: emp2.id,
    },
    {
      title: 'Cartographier les flux de données personnelles',
      description: 'Inventaire complet des tables et traitements conformes RGPD.',
      status: 'COMPLETED',
      priority: 'HIGH',
      dueDate: new Date('2025-10-15'),
      projectId: project3.id,
      assignedToId: emp3.id,
    },
    {
      title: 'Durcir les politiques de hachage et sessions',
      description: 'Validation bcrypt et cookies httpOnly.',
      status: 'COMPLETED',
      priority: 'HIGH',
      dueDate: new Date('2025-11-30'),
      projectId: project3.id,
      assignedToId: emp1.id,
    },
  ];

  for (const taskData of demoTasks) {
    await ensureTask(taskData);
  }

  for (const proj of [project1, project2, project3, project4]) {
    await recalculateProjectStatus(proj.id, prisma);
  }

  // Initialiser un historique de base si aucun log n'existe encore
  const existingLogsCount = await prisma.activityLog.count();
  if (existingLogsCount === 0) {
    await recordActivity({
      actorId: pm.id,
      actorName: pm.fullName,
      action: 'CREATE',
      entityType: 'PROJECT',
      entityId: project1.id,
      projectId: project1.id,
      description: `Initialisation du projet « ${project1.name} ».`,
      newValues: { name: project1.name, status: 'IN_PROGRESS' },
    });
    await recordActivity({
      actorId: admin.id,
      actorName: admin.fullName,
      action: 'CREATE',
      entityType: 'EMPLOYEE',
      entityId: emp1.employeeProfile.id,
      description: `Enregistrement de l’employé ${emp1.fullName}.`,
      newValues: { fullName: emp1.fullName, jobTitle: emp1.employeeProfile.jobTitle },
    });
  }

  console.log('✅ Seeding terminé avec succès !');
}

main()
  .catch((e) => {
    console.error('❌ Erreur lors du seeding :', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
