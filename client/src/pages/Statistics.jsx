import React, { useState, useEffect } from 'react';
import { statsService } from '../services/api';
import { useAuth } from '../context/AuthContext';
import StatCard from '../components/StatCard';
import { DonutChart, PriorityBarChart, ProjectProgressList } from '../components/Charts';
import {
  IconFolder,
  IconTasks,
  IconCheckCircle,
  IconAlertTriangle,
  IconAlertCircle,
} from '../components/Icons';

export default function Statistics({ onSelectProject }) {
  const { user } = useAuth();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    statsService
      .getDashboardStats()
      .then((res) => {
        if (res.success) setData(res);
      })
      .catch((err) => setError(err.message || 'Erreur lors du chargement des statistiques.'))
      .finally(() => setLoading(false));
  }, []);

  const stats = data?.stats || {};
  const charts = data?.charts || {};
  const workload = charts.employeeWorkload || [];

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-slate-900 tracking-tight">Statistiques & Rapports</h2>
        <p className="text-xs text-slate-500 mt-1">
          Indicateurs consolidés calculés dynamiquement depuis la base de données SQLite.
        </p>
      </div>

      {error && (
        <div className="p-4 bg-rose-50 border border-rose-200 text-rose-700 rounded-xl flex items-center gap-3 text-xs">
          <IconAlertCircle className="w-5 h-5 text-rose-500 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {loading ? (
        <div className="bg-white rounded-2xl border border-slate-200/80 p-16 text-center text-sm text-slate-400">
          Calcul des statistiques en cours...
        </div>
      ) : (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <StatCard
              title="Taux de complétion"
              value={`${stats.completionRate || 0}%`}
              icon={IconCheckCircle}
              description={`${stats.completedTasks || 0} sur ${stats.totalTasks || 0} tâches`}
              colorScheme="emerald"
            />
            <StatCard
              title="Projets actifs"
              value={stats.inProgressProjects || 0}
              icon={IconFolder}
              description={`Sur ${stats.totalProjects || 0} projet(s) au total`}
              colorScheme="blue"
            />
            <StatCard
              title="Tâches en cours"
              value={stats.inProgressTasks || 0}
              icon={IconTasks}
              description={`${stats.notStartedTasks || 0} non commencée(s)`}
              colorScheme="violet"
            />
            <StatCard
              title="Tâches en retard"
              value={stats.overdueTasks || 0}
              icon={IconAlertTriangle}
              description="Action requise"
              colorScheme={stats.overdueTasks > 0 ? 'rose' : 'slate'}
            />
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
            <DonutChart
              title="Statuts des projets"
              subtitle="Calcul automatique selon les tâches"
              items={charts.projectsByStatus || []}
              centerLabel="Projets"
            />
            <DonutChart
              title="Statuts des tâches"
              subtitle="Répartition globale"
              items={charts.tasksByStatus || []}
              centerLabel="Tâches"
            />
            <PriorityBarChart
              title="Priorités des tâches"
              subtitle="Volume par criticité"
              items={charts.tasksByPriority || []}
            />
          </div>

          <ProjectProgressList
            projects={charts.projectsProgress || []}
            onSelectProject={onSelectProject}
          />

          {(user?.role === 'ADMIN' || user?.role === 'PROJECT_MANAGER') && (
            <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden">
              <div className="px-6 py-4 border-b border-slate-100">
                <h3 className="text-sm font-bold text-slate-900">
                  Charge de travail par employé
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Répartition des tâches assignées par collaborateur
                </p>
              </div>
              {workload.length === 0 ? (
                <div className="p-8 text-center text-xs text-slate-400">
                  Aucun employé enregistré.
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="border-b border-slate-100 bg-slate-50/70 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                        <th className="py-3 px-5">Employé</th>
                        <th className="py-3 px-4">Département</th>
                        <th className="py-3 px-4">À démarrer</th>
                        <th className="py-3 px-4">En cours</th>
                        <th className="py-3 px-4">Terminées</th>
                        <th className="py-3 px-4">En retard</th>
                        <th className="py-3 px-5 text-right">Total</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {workload.map((emp) => (
                        <tr key={emp.id} className="hover:bg-slate-50/70">
                          <td className="py-3 px-5 font-semibold text-slate-800">{emp.fullName}</td>
                          <td className="py-3 px-4 text-slate-500">{emp.department}</td>
                          <td className="py-3 px-4 tabular-nums text-slate-600">{emp.notStartedTasks}</td>
                          <td className="py-3 px-4 tabular-nums font-semibold text-blue-600">{emp.inProgressTasks}</td>
                          <td className="py-3 px-4 tabular-nums font-semibold text-emerald-600">{emp.completedTasks}</td>
                          <td className="py-3 px-4 tabular-nums font-semibold text-rose-600">{emp.overdueTasks}</td>
                          <td className="py-3 px-5 text-right tabular-nums font-bold text-slate-900">{emp.totalTasks}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}
        </>
      )}
    </div>
  );
}
