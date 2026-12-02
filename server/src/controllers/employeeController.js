import bcrypt from 'bcryptjs';
import prisma from '../prisma.js';
import { toDateOnlyString } from '../services/projectStatusService.js';
import { recordActivity } from '../services/activityLogService.js';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const EMPLOYEE_SELECT = {
  id: true,
  email: true,
  fullName: true,
  role: true,
  isActive: true,
  createdAt: true,
  updatedAt: true,
  employeeProfile: {
    select: {
      id: true,
      jobTitle: true,
      department: true,
      phone: true,
      hireDate: true,
      projectMembers: {
        select: {
          project: {
            select: { id: true, name: true, status: true },
          },
        },
      },
    },
  },
  tasksAssigned: {
    select: {
      id: true,
      title: true,
      status: true,
      priority: true,
      dueDate: true,
      projectId: true,
      project: {
        select: { id: true, name: true, status: true },
      },
    },
    orderBy: { dueDate: 'asc' },
  },
};

function enrichEmployee(emp) {
  const tasks = emp.tasksAssigned || [];
  const todayStr = toDateOnlyString(new Date());
  const totalTasks = tasks.length;
  const inProgressTasks = tasks.filter((t) => t.status === 'IN_PROGRESS').length;
  const completedTasks = tasks.filter((t) => t.status === 'COMPLETED').length;
  const notStartedTasks = tasks.filter((t) => t.status === 'NOT_STARTED').length;
  const overdueTasks = tasks.filter(
    (t) => t.status !== 'COMPLETED' && toDateOnlyString(t.dueDate) < todayStr
  ).length;

  const projectsAssigned = (emp.employeeProfile?.projectMembers || []).map((pm) => pm.project);

  return {
    ...emp,
    projectsAssigned,
    taskStats: {
      totalTasks,
      inProgressTasks,
      completedTasks,
      notStartedTasks,
      overdueTasks,
    },
  };
}

/**
 * Lister les employés (Administrateur & Chef de projet)
 */
export const getAllEmployees = async (req, res) => {
  try {
    const { search, department, isActive } = req.query;

    const whereClause = {
      role: 'EMPLOYEE',
    };

    if (isActive === 'true') whereClause.isActive = true;
    if (isActive === 'false') whereClause.isActive = false;

    let employees = await prisma.user.findMany({
      where: whereClause,
      select: EMPLOYEE_SELECT,
      orderBy: { fullName: 'asc' },
    });

    if (search && search.trim()) {
      const q = search.trim().toLowerCase();
      employees = employees.filter(
        (e) =>
          e.fullName.toLowerCase().includes(q) ||
          e.email.toLowerCase().includes(q) ||
          (e.employeeProfile?.jobTitle && e.employeeProfile.jobTitle.toLowerCase().includes(q)) ||
          (e.employeeProfile?.department && e.employeeProfile.department.toLowerCase().includes(q))
      );
    }

    if (department && department !== 'ALL') {
      employees = employees.filter(
        (e) => e.employeeProfile?.department?.toLowerCase() === department.toLowerCase()
      );
    }

    const enriched = employees.map(enrichEmployee);

    return res.status(200).json({
      success: true,
      count: enriched.length,
      employees: enriched,
    });
  } catch (error) {
    console.error('Erreur getAllEmployees :', error);
    return res.status(500).json({
      success: false,
      message: 'Erreur lors de la récupération des employés.',
    });
  }
};

/**
 * Récupérer les détails d'un employé par ID utilisateur
 */
export const getEmployeeById = async (req, res) => {
  try {
    const employeeUserId = parseInt(req.params.id, 10);
    if (Number.isNaN(employeeUserId)) {
      return res.status(400).json({
        success: false,
        message: 'Identifiant d’employé invalide.',
      });
    }

    const employee = await prisma.user.findUnique({
      where: { id: employeeUserId },
      select: EMPLOYEE_SELECT,
    });

    if (!employee || employee.role !== 'EMPLOYEE') {
      return res.status(404).json({
        success: false,
        message: 'Employé introuvable.',
      });
    }

    return res.status(200).json({
      success: true,
      employee: enrichEmployee(employee),
    });
  } catch (error) {
    console.error('Erreur getEmployeeById :', error);
    return res.status(500).json({
      success: false,
      message: 'Erreur lors de la récupération des détails de l’employé.',
    });
  }
};

/**
 * Créer un nouvel employé (Administrateur uniquement)
 */
export const createEmployee = async (req, res) => {
  try {
    const rawName = req.body.fullName !== undefined ? req.body.fullName : req.body.name;
    const rawJobTitle = req.body.jobTitle !== undefined ? req.body.jobTitle : req.body.position;
    const { email, password, department, phone, hireDate, isActive } = req.body;

    if (!rawName || !rawName.trim()) {
      return res.status(400).json({
        success: false,
        message: 'Le nom complet de l’employé est obligatoire.',
      });
    }

    if (!email || !EMAIL_REGEX.test(email.trim().toLowerCase())) {
      return res.status(400).json({
        success: false,
        message: 'Une adresse email valide est obligatoire.',
      });
    }

    if (!password || password.length < 6) {
      return res.status(400).json({
        success: false,
        message: 'Le mot de passe initial doit contenir au moins 6 caractères.',
      });
    }

    const cleanEmail = email.trim().toLowerCase();
    const existing = await prisma.user.findUnique({
      where: { email: cleanEmail },
    });

    if (existing) {
      return res.status(400).json({
        success: false,
        message: 'Un compte utilisateur avec cette adresse email existe déjà.',
      });
    }

    const parsedHireDate = hireDate ? new Date(hireDate) : new Date();
    if (Number.isNaN(parsedHireDate.getTime())) {
      return res.status(400).json({
        success: false,
        message: 'Date d’embauche invalide.',
      });
    }

    const passwordHash = await bcrypt.hash(password, 10);

    const created = await prisma.$transaction(async (tx) => {
      const empUser = await tx.user.create({
        data: {
          fullName: rawName.trim(),
          email: cleanEmail,
          password: passwordHash,
          role: 'EMPLOYEE',
          isActive: isActive !== undefined ? Boolean(isActive) : true,
          employeeProfile: {
            create: {
              jobTitle: rawJobTitle && rawJobTitle.trim() ? rawJobTitle.trim() : null,
              department: department && department.trim() ? department.trim() : null,
              phone: phone && phone.trim() ? phone.trim() : null,
              hireDate: parsedHireDate,
            },
          },
        },
        select: EMPLOYEE_SELECT,
      });

      await recordActivity(
        {
          actorId: req.user.id,
          actorName: req.user.fullName,
          action: 'CREATE',
          entityType: 'EMPLOYEE',
          entityId: empUser.employeeProfile.id,
          description: `Création de l’employé ${empUser.fullName} (${empUser.email}).`,
          newValues: {
            userId: empUser.id,
            fullName: empUser.fullName,
            email: empUser.email,
            jobTitle: empUser.employeeProfile.jobTitle,
            department: empUser.employeeProfile.department,
            isActive: empUser.isActive,
          },
        },
        tx
      );

      return empUser;
    });

    return res.status(201).json({
      success: true,
      message: 'Employé créé avec succès.',
      employee: enrichEmployee(created),
    });
  } catch (error) {
    console.error('Erreur createEmployee :', error);
    return res.status(500).json({
      success: false,
      message: 'Erreur lors de la création de l’employé.',
    });
  }
};

/**
 * Modifier les informations d'un employé (Administrateur uniquement)
 */
export const updateEmployee = async (req, res) => {
  try {
    const employeeUserId = parseInt(req.params.id, 10);
    if (Number.isNaN(employeeUserId)) {
      return res.status(400).json({
        success: false,
        message: 'Identifiant d’employé invalide.',
      });
    }

    const existing = await prisma.user.findUnique({
      where: { id: employeeUserId },
      include: { employeeProfile: true },
    });

    if (!existing || existing.role !== 'EMPLOYEE') {
      return res.status(404).json({
        success: false,
        message: 'Employé introuvable.',
      });
    }

    const rawName = req.body.fullName !== undefined ? req.body.fullName : req.body.name;
    const rawJobTitle = req.body.jobTitle !== undefined ? req.body.jobTitle : req.body.position;
    const { email, password, department, phone, hireDate, isActive } = req.body;
    const userData = {};

    if (rawName !== undefined) {
      if (!rawName.trim()) {
        return res.status(400).json({
          success: false,
          message: 'Le nom de l’employé ne peut pas être vide.',
        });
      }
      userData.fullName = rawName.trim();
    }

    if (email !== undefined) {
      const cleanEmail = email.trim().toLowerCase();
      if (!EMAIL_REGEX.test(cleanEmail)) {
        return res.status(400).json({
          success: false,
          message: 'Format d’adresse email invalide.',
        });
      }
      if (cleanEmail !== existing.email) {
        const duplicate = await prisma.user.findUnique({ where: { email: cleanEmail } });
        if (duplicate) {
          return res.status(400).json({
            success: false,
            message: 'Cette adresse email est déjà utilisée par un autre compte.',
          });
        }
      }
      userData.email = cleanEmail;
    }

    if (password && password.trim()) {
      if (password.length < 6) {
        return res.status(400).json({
          success: false,
          message: 'Le mot de passe doit contenir au moins 6 caractères.',
        });
      }
      userData.password = await bcrypt.hash(password, 10);
    }

    if (isActive !== undefined) {
      userData.isActive = Boolean(isActive);
    }

    const profileData = {};
    if (rawJobTitle !== undefined) {
      profileData.jobTitle = rawJobTitle && rawJobTitle.trim() ? rawJobTitle.trim() : null;
    }
    if (department !== undefined) {
      profileData.department = department && department.trim() ? department.trim() : null;
    }
    if (phone !== undefined) {
      profileData.phone = phone ? phone.trim() : null;
    }
    if (hireDate !== undefined) {
      const parsed = new Date(hireDate);
      if (Number.isNaN(parsed.getTime())) {
        return res.status(400).json({
          success: false,
          message: 'Date d’embauche invalide.',
        });
      }
      profileData.hireDate = parsed;
    }

    const updated = await prisma.$transaction(async (tx) => {
      const empUser = await tx.user.update({
        where: { id: employeeUserId },
        data: {
          ...userData,
          employeeProfile: existing.employeeProfile
            ? { update: profileData }
            : {
                create: {
                  jobTitle: profileData.jobTitle ?? null,
                  department: profileData.department ?? null,
                  phone: profileData.phone ?? null,
                  hireDate: profileData.hireDate || new Date(),
                },
              },
        },
        select: EMPLOYEE_SELECT,
      });

      await recordActivity(
        {
          actorId: req.user.id,
          actorName: req.user.fullName,
          action: 'UPDATE',
          entityType: 'EMPLOYEE',
          entityId: empUser.employeeProfile?.id || employeeUserId,
          description: `Modification de la fiche employé ${empUser.fullName}.`,
          oldValues: {
            fullName: existing.fullName,
            email: existing.email,
            isActive: existing.isActive,
            jobTitle: existing.employeeProfile?.jobTitle || null,
            department: existing.employeeProfile?.department || null,
            phone: existing.employeeProfile?.phone || null,
          },
          newValues: {
            fullName: empUser.fullName,
            email: empUser.email,
            isActive: empUser.isActive,
            jobTitle: empUser.employeeProfile?.jobTitle || null,
            department: empUser.employeeProfile?.department || null,
            phone: empUser.employeeProfile?.phone || null,
          },
        },
        tx
      );

      return empUser;
    });

    return res.status(200).json({
      success: true,
      message: 'Employé mis à jour avec succès.',
      employee: enrichEmployee(updated),
    });
  } catch (error) {
    console.error('Erreur updateEmployee :', error);
    return res.status(500).json({
      success: false,
      message: 'Erreur lors de la mise à jour de l’employé.',
    });
  }
};

/**
 * Supprimer un employé (Administrateur uniquement)
 * Règle métier : impossible de supprimer un employé s'il a encore des tâches IN_PROGRESS
 */
export const deleteEmployee = async (req, res) => {
  try {
    const employeeUserId = parseInt(req.params.id, 10);
    if (Number.isNaN(employeeUserId)) {
      return res.status(400).json({
        success: false,
        message: 'Identifiant d’employé invalide.',
      });
    }

    const employee = await prisma.user.findUnique({
      where: { id: employeeUserId },
      include: {
        employeeProfile: true,
        tasksAssigned: {
          where: { status: 'IN_PROGRESS' },
          select: { id: true, title: true },
        },
      },
    });

    if (!employee || employee.role !== 'EMPLOYEE') {
      return res.status(404).json({
        success: false,
        message: 'Employé introuvable.',
      });
    }

    if (employee.tasksAssigned.length > 0) {
      return res.status(400).json({
        success: false,
        message: `Suppression impossible : cet employé possède encore ${employee.tasksAssigned.length} tâche(s) en cours.`,
      });
    }

    await prisma.$transaction(async (tx) => {
      await tx.user.delete({
        where: { id: employeeUserId },
      });

      await recordActivity(
        {
          actorId: req.user.id,
          actorName: req.user.fullName,
          action: 'DELETE',
          entityType: 'EMPLOYEE',
          entityId: employee.employeeProfile?.id || employeeUserId,
          description: `Suppression de l’employé ${employee.fullName} (${employee.email}).`,
          oldValues: {
            userId: employee.id,
            fullName: employee.fullName,
            email: employee.email,
            jobTitle: employee.employeeProfile?.jobTitle || null,
            department: employee.employeeProfile?.department || null,
          },
        },
        tx
      );
    });

    return res.status(200).json({
      success: true,
      message: 'Employé supprimé avec succès.',
    });
  } catch (error) {
    console.error('Erreur deleteEmployee :', error);
    return res.status(500).json({
      success: false,
      message: 'Erreur lors de la suppression de l’employé.',
    });
  }
};
