import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { statsService } from '../services/api';
import StatCard from '../components/StatCard';
import { DonutChart, PriorityBarChart, ProjectProgressList } from '../components/Charts';
import {
  IconFolder,
  IconCheckCircle,
  IconAlertCircle,
  IconPlus,
  IconCalendar,
  IconTasks,
  IconAlertTriangle,
} from '../components/Icons';
import {
  formatDate,
  formatDateTime,
  getProjectStatusLabel,
  getProjectStatusBadgeClass,
  getTaskStatusLabel,
  getTaskStatusBadgeClass,
  getPriorityLabel,
  getPriorityBadgeClass,
  getActivityActionLabel,
  getActivityActionBadgeClass,
  getRoleLabel,
} from '../utils/formatters';

export default function Dashboard({ onNavigate, onOpenCreateModal, onSelectProject }) {
  const { user } = useAuth();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const isProjectManager = user?.role === 'PROJECT_MANAGER';

  useEffect(() => {
    const fetchStats = async () => {
      try {
        setLoading(true);
        setError('');
        const res = await statsService.getDashboardStats();
        if (res.success) {
          setData(res);
        }
      } catch (err) {
        setError('Impossible de charger les statistiques depuis la base de données.');
      } finally {
        setLoading(false);
      }
    };

    fetchStats();
  }, []);

  const stats = data?.stats || {
    totalProjects: 0,
    completedProjects: 0,
    inProgressProjects: 0,
    notStartedProjects: 0,
    totalTasks: 0,
    completedTasks: 0,
    inProgressTasks: 0,
    notStartedTasks: 0,
    overdueTasks: 0,
    completionRate: 0,
  };

  const charts = data?.charts || {
    tasksByStatus: [],
    tasksByPriority: [],
    projectsProgress: [],
  };

  const recentProjects = data?.recentProjects || [];
  const recentTasks = data?.recentTasks || [];
  const attentionTasks = data?.attentionTasks || [];
  const recentActivity = data?.recentActivity || [];

  return (
    <div className="space-y-6">
      <div className="bg-white rounded-2xl border border-slate-200/80 p-6 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-blue-700 bg-blue-50 px-2.5 py-0.5 rounded-full border border-blue-200">
              {getRoleLabel(user?.role)}
            </span>
            <span className="text-xs text-slate-400">
              Taux de complétion des tâches :{' '}
              <strong className="text-slate-700">{stats.completionRate}%</strong>
            </span>
          </div>
          <h2 className="text-2xl font-bold text-slate-900 mt-2 tracking-tight">
            Bonjour, {user?.fullName || user?.name}
          </h2>
          <p className="text-xs text-slate-500 mt-1">
            Vue synthétique en temps réel de vos projets, tâches et activités récentes.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 self-start sm:self-center">
          <button
            onClick={() => onNavigate('tasks')}
            className="px-3.5 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold text-xs rounded-xl transition-colors cursor-pointer"
          >
            Voir les tâches
          </button>
          {isProjectManager && (
            <button
              onClick={onOpenCreateModal}
              className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white font-semibold text-xs rounded-xl transition-colors shadow-xs flex items-center gap-1.5 cursor-pointer"
            >
              <IconPlus className="w-4 h-4" />
              <span>Nouveau projet</span>
            </button>
          )}
        </div>
      </div>

      {error && (
        <div className="p-4 bg-rose-50 border border-rose-200 text-rose-700 rounded-xl flex items-center gap-3 text-xs font-medium">
          <IconAlertCircle className="w-5 h-5 text-rose-500 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Primary KPIs */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          title="Total des projets"
          value={loading ? '—' : stats.totalProjects}
          icon={IconFolder}
          description={`${stats.inProgressProjects} en cours · ${stats.notStartedProjects} à démarrer`}
          colorScheme="blue"
        />
        <StatCard
          title="Projets terminés"
          value={loading ? '—' : stats.completedProjects}
          icon={IconCheckCircle}
          description="Projets avec 100% des tâches terminées"
          colorScheme="emerald"
        />
        <StatCard
          title="Total des tâches"
          value={loading ? '—' : stats.totalTasks}
          icon={IconTasks}
          description={`${stats.completedTasks} terminées · ${stats.inProgressTasks} en cours`}
          colorScheme="violet"
        />
        <StatCard
          title="Tâches en retard"
          value={loading ? '—' : stats.overdueTasks}
          icon={IconAlertTriangle}
          description="Échéance dépassée et non terminée"
          colorScheme={stats.overdueTasks > 0 ? 'rose' : 'slate'}
        />
      </div>

      {/* Task Status Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white rounded-2xl border border-slate-200/80 px-5 py-4 shadow-2xs flex items-center justify-between">
          <div>
            <p className="text-xs font-medium text-slate-500">Tâches non commencées</p>
            <p className="text-2xl font-bold text-slate-800 mt-1 tabular-nums">
              {loading ? '—' : stats.notStartedTasks}
            </p>
          </div>
          <span className="text-[11px] font-semibold px-2.5 py-1 rounded-full bg-slate-100 text-slate-700 border border-slate-200">
            En attente
          </span>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200/80 px-5 py-4 shadow-2xs flex items-center justify-between">
          <div>
            <p className="text-xs font-medium text-slate-500">Tâches en cours</p>
            <p className="text-2xl font-bold text-blue-600 mt-1 tabular-nums">
              {loading ? '—' : stats.inProgressTasks}
            </p>
          </div>
          <span className="text-[11px] font-semibold px-2.5 py-1 rounded-full bg-blue-50 text-blue-700 border border-blue-200">
            Actives
          </span>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200/80 px-5 py-4 shadow-2xs flex items-center justify-between">
          <div>
            <p className="text-xs font-medium text-slate-500">Tâches terminées</p>
            <p className="text-2xl font-bold text-emerald-600 mt-1 tabular-nums">
              {loading ? '—' : stats.completedTasks}
            </p>
          </div>
          <span className="text-[11px] font-semibold px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
            Validées
          </span>
        </div>
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <DonutChart
          title="Répartition des tâches par statut"
          subtitle="Données temps réel issues de la base de données"
          items={charts.tasksByStatus}
          centerLabel="Tâches"
        />
        <PriorityBarChart
          title="Répartition par niveau de priorité"
          subtitle="Distribution Haute, Moyenne et Faible"
          items={charts.tasksByPriority}
        />
      </div>

      {/* Progress & Attention Tasks */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <ProjectProgressList
          projects={charts.projectsProgress.slice(0, 5)}
          onSelectProject={(project) => onSelectProject(project)}
        />

        <div className="bg-white rounded-2xl border border-slate-200/80 p-6 shadow-xs">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-sm font-bold text-slate-900">Tâches nécessitant attention</h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Tâches en retard ou de priorité haute non terminées
              </p>
            </div>
            <button
              onClick={() => onNavigate('tasks')}
              className="text-xs font-semibold text-blue-600 hover:underline cursor-pointer"
            >
              Tout voir &rarr;
            </button>
          </div>

          {attentionTasks.length === 0 ? (
            <div className="py-10 text-center text-xs text-slate-400">
              Aucune tâche urgente ou en retard pour le moment.
            </div>
          ) : (
            <div className="space-y-2.5">
              {attentionTasks.map((task) => (
                <div
                  key={task.id}
                  onClick={() => onNavigate('tasks')}
                  className="p-3 rounded-xl border border-slate-200/70 hover:border-blue-200 hover:bg-slate-50/70 transition-colors cursor-pointer flex items-center justify-between gap-3"
                >
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-slate-800 truncate">{task.title}</p>
                    <p className="text-[11px] text-slate-500 truncate mt-0.5">
                      {task.project?.name} · {task.assignedTo?.fullName || 'Non assignée'}
                    </p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    {task.isOverdue && (
                      <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-rose-50 text-rose-700 border border-rose-200">
                        Retard
                      </span>
                    )}
                    <span
                      className={`text-[10px] font-semibold px-2 py-0.5 rounded-full border ${getPriorityBadgeClass(
                        task.priority
                      )}`}
                    >
                      {getPriorityLabel(task.priority)}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Recent Projects & Recent Tasks */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
            <h3 className="text-sm font-bold text-slate-900">Projets récents</h3>
            <button
              onClick={() => onNavigate('projects')}
              className="text-xs font-semibold text-blue-600 hover:underline cursor-pointer"
            >
              Voir tous &rarr;
            </button>
          </div>
          {recentProjects.length === 0 ? (
            <div className="p-10 text-center text-xs text-slate-400">Aucun projet enregistré.</div>
          ) : (
            <div className="divide-y divide-slate-100">
              {recentProjects.map((project) => (
                <div
                  key={project.id}
                  onClick={() => onSelectProject(project)}
                  className="p-4 hover:bg-slate-50/70 transition-colors cursor-pointer flex items-center justify-between gap-3"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-semibold text-slate-800 truncate">
                        {project.name}
                      </span>
                      <span
                        className={`text-[10px] font-semibold px-2 py-0.5 rounded-full border shrink-0 ${getProjectStatusBadgeClass(
                          project.status
                        )}`}
                      >
                        {getProjectStatusLabel(project.status)}
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-400 mt-1 flex items-center gap-1.5">
                      <IconCalendar className="w-3.5 h-3.5" />
                      <span>Échéance : {formatDate(project.endDate)}</span>
                    </p>
                  </div>
                  <span className="text-xs font-bold text-slate-600 tabular-nums shrink-0">
                    {project.progress ?? 0}%
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
            <h3 className="text-sm font-bold text-slate-900">Tâches récentes</h3>
            <button
              onClick={() => onNavigate('tasks')}
              className="text-xs font-semibold text-blue-600 hover:underline cursor-pointer"
            >
              Voir toutes &rarr;
            </button>
          </div>
          {recentTasks.length === 0 ? (
            <div className="p-10 text-center text-xs text-slate-400">Aucune tâche enregistrée.</div>
          ) : (
            <div className="divide-y divide-slate-100">
              {recentTasks.map((task) => (
                <div
                  key={task.id}
                  onClick={() => onNavigate('tasks')}
                  className="p-4 hover:bg-slate-50/70 transition-colors cursor-pointer flex items-center justify-between gap-3"
                >
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-slate-800 truncate">{task.title}</p>
                    <p className="text-[11px] text-slate-400 mt-1 truncate">
                      {task.project?.name} · Échéance : {formatDate(task.dueDate)}
                    </p>
                  </div>
                  <span
                    className={`text-[10px] font-semibold px-2 py-0.5 rounded-full border shrink-0 ${getTaskStatusBadgeClass(
                      task.status
                    )}`}
                  >
                    {getTaskStatusLabel(task.status)}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Recent Activity Section */}
      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
          <div>
            <h3 className="text-sm font-bold text-slate-900">Activité récente</h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Dernières opérations enregistrées automatiquement en base de données
            </p>
          </div>
          <button
            onClick={() => onNavigate('activity')}
            className="text-xs font-semibold text-blue-600 hover:underline cursor-pointer"
          >
            Voir tout l’historique &rarr;
          </button>
        </div>
        {recentActivity.length === 0 ? (
          <div className="p-10 text-center text-xs text-slate-400">
            Aucune activité récente enregistrée.
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {recentActivity.map((log) => (
              <div key={log.id} className="px-6 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
                <div className="flex items-center gap-3 min-w-0">
                  <span
                    className={`text-[10px] font-semibold px-2 py-0.5 rounded-full border shrink-0 ${getActivityActionBadgeClass(
                      log.action
                    )}`}
                  >
                    {getActivityActionLabel(log.action)}
                  </span>
                  <div className="min-w-0">
                    <p className="text-slate-800 font-medium truncate">{log.description}</p>
                    <p className="text-[11px] text-slate-400">Par {log.actorName}</p>
                  </div>
                </div>
                <span className="text-[11px] text-slate-400 whitespace-nowrap tabular-nums shrink-0">
                  {formatDateTime(log.createdAt)}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
