import bcrypt from 'bcryptjs';
import prisma from '../prisma.js';
import { USER_ROLES } from '../services/projectStatusService.js';
import { recordActivity } from '../services/activityLogService.js';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const USER_SELECT = {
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
    },
  },
  _count: {
    select: {
      projectsManaged: true,
      tasksAssigned: true,
    },
  },
};

/**
 * Lister tous les comptes utilisateurs (Administrateur uniquement)
 */
export const getAllUsers = async (req, res) => {
  try {
    const { search, role, isActive } = req.query;
    const whereClause = {};

    if (role && role !== 'ALL') {
      whereClause.role = role;
    }
    if (isActive === 'true') whereClause.isActive = true;
    if (isActive === 'false') whereClause.isActive = false;

    let users = await prisma.user.findMany({
      where: whereClause,
      select: USER_SELECT,
      orderBy: { createdAt: 'desc' },
    });

    if (search && search.trim()) {
      const q = search.trim().toLowerCase();
      users = users.filter(
        (u) =>
          u.fullName.toLowerCase().includes(q) ||
          u.email.toLowerCase().includes(q)
      );
    }

    return res.status(200).json({
      success: true,
      count: users.length,
      users,
    });
  } catch (error) {
    console.error('Erreur getAllUsers :', error);
    return res.status(500).json({
      success: false,
      message: 'Erreur lors de la récupération des utilisateurs.',
    });
  }
};

/**
 * Récupérer un utilisateur par ID (Administrateur uniquement)
 */
export const getUserById = async (req, res) => {
  try {
    const userId = parseInt(req.params.id, 10);
    if (Number.isNaN(userId)) {
      return res.status(400).json({
        success: false,
        message: 'Identifiant utilisateur invalide.',
      });
    }

    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: USER_SELECT,
    });

    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'Utilisateur introuvable.',
      });
    }

    return res.status(200).json({
      success: true,
      user,
    });
  } catch (error) {
    console.error('Erreur getUserById :', error);
    return res.status(500).json({
      success: false,
      message: 'Erreur lors de la récupération de l’utilisateur.',
    });
  }
};

/**
 * Créer un compte utilisateur (Administrateur uniquement)
 */
export const createUser = async (req, res) => {
  try {
    const rawName = req.body.fullName !== undefined ? req.body.fullName : req.body.name;
    const rawJobTitle = req.body.jobTitle !== undefined ? req.body.jobTitle : req.body.position;
    const { email, password, role = 'EMPLOYEE', isActive = true, department, phone } = req.body;

    if (!rawName || !rawName.trim()) {
      return res.status(400).json({
        success: false,
        message: 'Le nom complet est obligatoire.',
      });
    }

    if (!email || !EMAIL_REGEX.test(email.trim().toLowerCase())) {
      return res.status(400).json({
        success: false,
        message: 'Adresse email invalide.',
      });
    }

    if (!password || password.length < 6) {
      return res.status(400).json({
        success: false,
        message: 'Le mot de passe doit contenir au moins 6 caractères.',
      });
    }

    if (!USER_ROLES.includes(role)) {
      return res.status(400).json({
        success: false,
        message: `Rôle invalide. Rôles autorisés : ${USER_ROLES.join(', ')}.`,
      });
    }

    const cleanEmail = email.trim().toLowerCase();
    const existing = await prisma.user.findUnique({ where: { email: cleanEmail } });
    if (existing) {
      return res.status(400).json({
        success: false,
        message: 'Un utilisateur avec cette adresse email existe déjà.',
      });
    }

    const passwordHash = await bcrypt.hash(password, 10);

    const user = await prisma.$transaction(async (tx) => {
      const created = await tx.user.create({
        data: {
          fullName: rawName.trim(),
          email: cleanEmail,
          password: passwordHash,
          role,
          isActive: Boolean(isActive),
          ...(role === 'EMPLOYEE'
            ? {
                employeeProfile: {
                  create: {
                    jobTitle: rawJobTitle && rawJobTitle.trim() ? rawJobTitle.trim() : null,
                    department: department && department.trim() ? department.trim() : null,
                    phone: phone && phone.trim() ? phone.trim() : null,
                  },
                },
              }
            : {}),
        },
        select: USER_SELECT,
      });

      await recordActivity(
        {
          actorId: req.user.id,
          actorName: req.user.fullName,
          action: 'CREATE',
          entityType: 'USER',
          entityId: created.id,
          description: `Création du compte utilisateur ${created.fullName} (${created.role}).`,
          newValues: {
            fullName: created.fullName,
            email: created.email,
            role: created.role,
            isActive: created.isActive,
          },
        },
        tx
      );

      return created;
    });

    return res.status(201).json({
      success: true,
      message: 'Compte utilisateur créé avec succès.',
      user,
    });
  } catch (error) {
    console.error('Erreur createUser :', error);
    return res.status(500).json({
      success: false,
      message: 'Erreur lors de la création de l’utilisateur.',
    });
  }
};

/**
 * Modifier un utilisateur et/ou son rôle (Administrateur uniquement)
 */
export const updateUser = async (req, res) => {
  try {
    const userId = parseInt(req.params.id, 10);
    if (Number.isNaN(userId)) {
      return res.status(400).json({
        success: false,
        message: 'Identifiant utilisateur invalide.',
      });
    }

    const existing = await prisma.user.findUnique({
      where: { id: userId },
      include: { employeeProfile: true },
    });

    if (!existing) {
      return res.status(404).json({
        success: false,
        message: 'Utilisateur introuvable.',
      });
    }

    const rawName = req.body.fullName !== undefined ? req.body.fullName : req.body.name;
    const rawJobTitle = req.body.jobTitle !== undefined ? req.body.jobTitle : req.body.position;
    const { email, password, role, isActive, department, phone } = req.body;
    const dataToUpdate = {};

    if (userId === req.user.id) {
      if (isActive === false) {
        return res.status(400).json({
          success: false,
          message: 'Vous ne pouvez pas désactiver votre propre compte administrateur.',
        });
      }
      if (role !== undefined && role !== 'ADMIN') {
        return res.status(400).json({
          success: false,
          message: 'Vous ne pouvez pas retirer vos propres droits administrateur.',
        });
      }
    }

    if (rawName !== undefined) {
      if (!rawName.trim()) {
        return res.status(400).json({
          success: false,
          message: 'Le nom ne peut pas être vide.',
        });
      }
      dataToUpdate.fullName = rawName.trim();
    }

    if (email !== undefined) {
      const cleanEmail = email.trim().toLowerCase();
      if (!EMAIL_REGEX.test(cleanEmail)) {
        return res.status(400).json({
          success: false,
          message: 'Format d’email invalide.',
        });
      }
      if (cleanEmail !== existing.email) {
        const duplicate = await prisma.user.findUnique({ where: { email: cleanEmail } });
        if (duplicate) {
          return res.status(400).json({
            success: false,
            message: 'Cette adresse email est déjà utilisée.',
          });
        }
      }
      dataToUpdate.email = cleanEmail;
    }

    if (role !== undefined) {
      if (!USER_ROLES.includes(role)) {
        return res.status(400).json({
          success: false,
          message: `Rôle invalide. Rôles autorisés : ${USER_ROLES.join(', ')}.`,
        });
      }
      dataToUpdate.role = role;
    }

    if (isActive !== undefined) {
      dataToUpdate.isActive = Boolean(isActive);
    }

    if (password && password.trim()) {
      if (password.length < 6) {
        return res.status(400).json({
          success: false,
          message: 'Le mot de passe doit contenir au moins 6 caractères.',
        });
      }
      dataToUpdate.password = await bcrypt.hash(password, 10);
    }

    const effectiveRole = role || existing.role;
    if (effectiveRole === 'EMPLOYEE' && !existing.employeeProfile) {
      dataToUpdate.employeeProfile = {
        create: {
          jobTitle: rawJobTitle && rawJobTitle.trim() ? rawJobTitle.trim() : null,
          department: department && department.trim() ? department.trim() : null,
          phone: phone && phone.trim() ? phone.trim() : null,
        },
      };
    } else if (
      existing.employeeProfile &&
      (rawJobTitle !== undefined || department !== undefined || phone !== undefined)
    ) {
      dataToUpdate.employeeProfile = {
        update: {
          ...(rawJobTitle !== undefined
            ? { jobTitle: rawJobTitle && rawJobTitle.trim() ? rawJobTitle.trim() : null }
            : {}),
          ...(department !== undefined
            ? { department: department && department.trim() ? department.trim() : null }
            : {}),
          ...(phone !== undefined ? { phone: phone ? phone.trim() : null } : {}),
        },
      };
    }

    const updated = await prisma.$transaction(async (tx) => {
      const user = await tx.user.update({
        where: { id: userId },
        data: dataToUpdate,
        select: USER_SELECT,
      });

      await recordActivity(
        {
          actorId: req.user.id,
          actorName: req.user.fullName,
          action: 'UPDATE',
          entityType: 'USER',
          entityId: user.id,
          description: `Mise à jour du compte utilisateur ${user.fullName}.`,
          oldValues: {
            fullName: existing.fullName,
            email: existing.email,
            role: existing.role,
            isActive: existing.isActive,
          },
          newValues: {
            fullName: user.fullName,
            email: user.email,
            role: user.role,
            isActive: user.isActive,
          },
        },
        tx
      );

      return user;
    });

    return res.status(200).json({
      success: true,
      message: 'Utilisateur mis à jour avec succès.',
      user: updated,
    });
  } catch (error) {
    console.error('Erreur updateUser :', error);
    return res.status(500).json({
      success: false,
      message: 'Erreur lors de la mise à jour de l’utilisateur.',
    });
  }
};

/**
 * Activer ou désactiver un compte utilisateur (Administrateur uniquement)
 */
export const toggleUserStatus = async (req, res) => {
  try {
    const userId = parseInt(req.params.id, 10);
    if (Number.isNaN(userId)) {
      return res.status(400).json({
        success: false,
        message: 'Identifiant utilisateur invalide.',
      });
    }

    if (userId === req.user.id) {
      return res.status(400).json({
        success: false,
        message: 'Vous ne pouvez pas désactiver votre propre compte.',
      });
    }

    const existing = await prisma.user.findUnique({ where: { id: userId } });
    if (!existing) {
      return res.status(404).json({
        success: false,
        message: 'Utilisateur introuvable.',
      });
    }

    const nextActive = req.body.isActive !== undefined ? Boolean(req.body.isActive) : !existing.isActive;

    const updated = await prisma.$transaction(async (tx) => {
      const user = await tx.user.update({
        where: { id: userId },
        data: { isActive: nextActive },
        select: USER_SELECT,
      });

      await recordActivity(
        {
          actorId: req.user.id,
          actorName: req.user.fullName,
          action: 'UPDATE',
          entityType: 'USER',
          entityId: user.id,
          description: nextActive
            ? `Activation du compte utilisateur ${user.fullName}.`
            : `Désactivation du compte utilisateur ${user.fullName}.`,
          oldValues: { isActive: existing.isActive },
          newValues: { isActive: nextActive },
        },
        tx
      );

      return user;
    });

    return res.status(200).json({
      success: true,
      message: nextActive ? 'Compte activé avec succès.' : 'Compte désactivé avec succès.',
      user: updated,
    });
  } catch (error) {
    console.error('Erreur toggleUserStatus :', error);
    return res.status(500).json({
      success: false,
      message: 'Erreur lors du changement de statut du compte.',
    });
  }
};

/**
 * Supprimer un utilisateur (Administrateur uniquement)
 */
export const deleteUser = async (req, res) => {
  try {
    const userId = parseInt(req.params.id, 10);
    if (Number.isNaN(userId)) {
      return res.status(400).json({
        success: false,
        message: 'Identifiant utilisateur invalide.',
      });
    }

    if (userId === req.user.id) {
      return res.status(400).json({
        success: false,
        message: 'Vous ne pouvez pas supprimer votre propre compte.',
      });
    }

    const user = await prisma.user.findUnique({
      where: { id: userId },
      include: {
        tasksAssigned: {
          where: { status: 'IN_PROGRESS' },
          select: { id: true },
        },
      },
    });

    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'Utilisateur introuvable.',
      });
    }

    if (user.tasksAssigned.length > 0) {
      return res.status(400).json({
        success: false,
        message: `Suppression impossible : cet utilisateur possède encore ${user.tasksAssigned.length} tâche(s) en cours.`,
      });
    }

    await prisma.$transaction(async (tx) => {
      await tx.user.delete({
        where: { id: userId },
      });

      await recordActivity(
        {
          actorId: req.user.id,
          actorName: req.user.fullName,
          action: 'DELETE',
          entityType: 'USER',
          entityId: userId,
          description: `Suppression du compte utilisateur ${user.fullName} (${user.email}).`,
          oldValues: {
            id: user.id,
            fullName: user.fullName,
            email: user.email,
            role: user.role,
          },
        },
        tx
      );
    });

    return res.status(200).json({
      success: true,
      message: 'Compte utilisateur supprimé avec succès.',
    });
  } catch (error) {
    console.error('Erreur deleteUser :', error);
    return res.status(500).json({
      success: false,
      message: 'Erreur lors de la suppression de l’utilisateur.',
    });
  }
};
