import { computeDashboardStats } from '../services/statsService.js';

export const getDashboardStats = async (req, res) => {
  try {
    const dashboardData = await computeDashboardStats(req.user);

    return res.status(200).json({
      success: true,
      ...dashboardData,
    });
  } catch (error) {
    console.error('Erreur getDashboardStats :', error);
    return res.status(500).json({
      success: false,
      message: 'Erreur lors du calcul des statistiques du tableau de bord.',
    });
  }
};
