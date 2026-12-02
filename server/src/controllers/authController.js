import bcrypt from 'bcryptjs';
import prisma from '../prisma.js';
import { signToken } from '../utils/jwt.js';
import { recordActivity } from '../services/activityLogService.js';

export const login = async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({
        success: false,
        message: 'L’adresse email et le mot de passe sont obligatoires.',
      });
    }

    const cleanEmail = email.trim().toLowerCase();
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(cleanEmail)) {
      return res.status(400).json({
        success: false,
        message: 'Format d’adresse email invalide.',
      });
    }

    const user = await prisma.user.findUnique({
      where: { email: cleanEmail },
      include: {
        employeeProfile: {
          select: {
            id: true,
            jobTitle: true,
            department: true,
            phone: true,
            hireDate: true,
          },
        },
      },
    });

    if (!user) {
      return res.status(401).json({
        success: false,
        message: 'Identifiants incorrects. Veuillez vérifier votre email et mot de passe.',
      });
    }

    if (!user.isActive) {
      return res.status(403).json({
        success: false,
        message: 'Ce compte est désactivé. Veuillez contacter un administrateur.',
      });
    }

    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      return res.status(401).json({
        success: false,
        message: 'Identifiants incorrects. Veuillez vérifier votre email et mot de passe.',
      });
    }

    const token = signToken({ id: user.id, role: user.role });

    await recordActivity({
      actorId: user.id,
      actorName: user.fullName,
      action: 'LOGIN',
      entityType: 'AUTH',
      entityId: user.id,
      description: `Connexion réussie de ${user.fullName} (${user.role}).`,
      newValues: { email: user.email, role: user.role },
    });

    const isProduction = process.env.NODE_ENV === 'production';
    res.cookie('token', token, {
      httpOnly: true,
      secure: isProduction,
      sameSite: 'lax',
      maxAge: 7 * 24 * 60 * 60 * 1000,
    });

    return res.status(200).json({
      success: true,
      message: 'Connexion réussie.',
      token,
      user: {
        id: user.id,
        email: user.email,
        fullName: user.fullName,
        role: user.role,
        isActive: user.isActive,
        employeeProfile: user.employeeProfile,
        createdAt: user.createdAt,
      },
    });
  } catch (error) {
    console.error('Erreur login :', error);
    return res.status(500).json({
      success: false,
      message: 'Une erreur serveur est survenue lors de la tentative de connexion.',
    });
  }
};

export const getMe = async (req, res) => {
  try {
    return res.status(200).json({
      success: true,
      user: req.user,
    });
  } catch (error) {
    console.error('Erreur getMe :', error);
    return res.status(500).json({
      success: false,
      message: 'Erreur lors de la récupération du profil utilisateur.',
    });
  }
};

export const updateProfile = async (req, res) => {
  try {
    const rawName = req.body.fullName !== undefined ? req.body.fullName : req.body.name;
    const { phone } = req.body;

    if (!rawName || !rawName.trim()) {
      return res.status(400).json({
        success: false,
        message: 'Le nom complet est obligatoire.',
      });
    }

    const cleanName = rawName.trim();

    const updatedUser = await prisma.$transaction(async (tx) => {
      const oldValues = {
        fullName: req.user.fullName,
        ...(req.user.employeeProfile ? { phone: req.user.employeeProfile.phone } : {}),
      };

      const user = await tx.user.update({
        where: { id: req.user.id },
        data: { fullName: cleanName },
        select: {
          id: true,
          email: true,
          fullName: true,
          role: true,
          isActive: true,
          createdAt: true,
          employeeProfile: {
            select: {
              id: true,
              jobTitle: true,
              department: true,
              phone: true,
              hireDate: true,
            },
          },
        },
      });

      if (user.employeeProfile && phone !== undefined) {
        const updatedProfile = await tx.employee.update({
          where: { userId: req.user.id },
          data: { phone: phone ? phone.trim() : null },
          select: {
            id: true,
            jobTitle: true,
            department: true,
            phone: true,
            hireDate: true,
          },
        });
        user.employeeProfile = updatedProfile;
      }

      const newValues = {
        fullName: user.fullName,
        ...(user.employeeProfile ? { phone: user.employeeProfile.phone } : {}),
      };

      await recordActivity(
        {
          actorId: req.user.id,
          actorName: user.fullName,
          action: 'UPDATE',
          entityType: 'USER',
          entityId: user.id,
          description: `Mise à jour du profil personnel de ${user.fullName}.`,
          oldValues,
          newValues,
        },
        tx
      );

      return user;
    });

    return res.status(200).json({
      success: true,
      message: 'Profil mis à jour avec succès.',
      user: updatedUser,
    });
  } catch (error) {
    console.error('Erreur updateProfile :', error);
    return res.status(500).json({
      success: false,
      message: 'Erreur lors de la mise à jour du profil.',
    });
  }
};

export const changePassword = async (req, res) => {
  try {
    const { currentPassword, newPassword } = req.body;

    if (!currentPassword || !newPassword) {
      return res.status(400).json({
        success: false,
        message: 'L’ancien et le nouveau mot de passe sont obligatoires.',
      });
    }

    if (newPassword.length < 6) {
      return res.status(400).json({
        success: false,
        message: 'Le nouveau mot de passe doit contenir au moins 6 caractères.',
      });
    }

    const user = await prisma.user.findUnique({
      where: { id: req.user.id },
    });

    const isMatch = await bcrypt.compare(currentPassword, user.password);
    if (!isMatch) {
      return res.status(400).json({
        success: false,
        message: 'Le mot de passe actuel est incorrect.',
      });
    }

    const hashedPassword = await bcrypt.hash(newPassword, 10);

    await prisma.$transaction(async (tx) => {
      await tx.user.update({
        where: { id: req.user.id },
        data: { password: hashedPassword },
      });

      await recordActivity(
        {
          actorId: req.user.id,
          actorName: user.fullName,
          action: 'UPDATE',
          entityType: 'USER',
          entityId: user.id,
          description: `Modification du mot de passe de ${user.fullName}.`,
          newValues: { passwordChanged: true },
        },
        tx
      );
    });

    return res.status(200).json({
      success: true,
      message: 'Mot de passe modifié avec succès.',
    });
  } catch (error) {
    console.error('Erreur changePassword :', error);
    return res.status(500).json({
      success: false,
      message: 'Erreur lors de la modification du mot de passe.',
    });
  }
};

export const logout = async (req, res) => {
  try {
    await recordActivity({
      actorId: req.user.id,
      actorName: req.user.fullName,
      action: 'LOGOUT',
      entityType: 'AUTH',
      entityId: req.user.id,
      description: `Déconnexion de ${req.user.fullName}.`,
    });

    res.clearCookie('token', {
      httpOnly: true,
      sameSite: 'lax',
    });
    return res.status(200).json({
      success: true,
      message: 'Déconnexion effectuée avec succès.',
    });
  } catch (error) {
    console.error('Erreur logout :', error);
    return res.status(500).json({
      success: false,
      message: 'Erreur lors de la déconnexion.',
    });
  }
};
