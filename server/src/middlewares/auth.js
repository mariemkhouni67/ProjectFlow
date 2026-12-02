import prisma from '../prisma.js';
import { verifyToken } from '../utils/jwt.js';

export const authenticate = async (req, res, next) => {
  try {
    let token = null;

    if (req.headers.authorization && req.headers.authorization.startsWith('Bearer ')) {
      token = req.headers.authorization.split(' ')[1];
    } else if (req.cookies && req.cookies.token) {
      token = req.cookies.token;
    }

    if (!token) {
      return res.status(401).json({
        success: false,
        message: 'Accès non autorisé. Aucun jeton d’authentification fourni.',
      });
    }

    const decoded = verifyToken(token);
    if (!decoded || !decoded.id) {
      return res.status(401).json({
        success: false,
        message: 'Jeton expiré ou invalide. Veuillez vous reconnecter.',
      });
    }

    const user = await prisma.user.findUnique({
      where: { id: decoded.id },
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

    if (!user) {
      return res.status(401).json({
        success: false,
        message: 'Utilisateur introuvable. Session invalide.',
      });
    }

    if (!user.isActive) {
      return res.status(403).json({
        success: false,
        message: 'Votre compte est désactivé. Veuillez contacter un administrateur.',
      });
    }

    req.user = user;
    next();
  } catch (error) {
    console.error('Erreur authentification middleware :', error);
    return res.status(500).json({
      success: false,
      message: 'Erreur interne du serveur lors de la vérification d’authentification.',
    });
  }
};

export const authorizeRoles = (...allowedRoles) => {
  return (req, res, next) => {
    if (!req.user || !allowedRoles.includes(req.user.role)) {
      return res.status(403).json({
        success: false,
        message: 'Accès interdit. Vos privilèges ne vous permettent pas d’effectuer cette action.',
      });
    }
    next();
  };
};
