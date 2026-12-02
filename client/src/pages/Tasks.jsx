import React, { useState, useEffect, useCallback } from 'react';
import { useAuth } from '../context/AuthContext';
import { taskService, projectService, employeeService } from '../services/api';
import TaskModal from '../components/TaskModal';
import TaskDetailsModal from '../components/TaskDetailsModal';
import {
  IconPlus,
  IconSearch,
  IconTasks,
  IconEdit,
  IconTrash,
  IconEye,
  IconAlertCircle,
  IconAlertTriangle,
  IconList,
  IconKanban,
  IconFilter,
} from '../components/Icons';
import {
  formatDate,
  getTaskStatusLabel,
  getTaskStatusBadgeClass,
  getPriorityLabel,
  getPriorityBadgeClass,
} from '../utils/formatters';

export default function Tasks({ initialSearch = '', onNotify }) {
  const { user } = useAuth();
  const isPM = user?.role === 'PROJECT_MANAGER';
  const isEmployee = user?.role === 'EMPLOYEE';
  const isAdmin = user?.role === 'ADMIN';

  const [tasks, setTasks] = useState([]);
  const [projects, setProjects] = useState([]);
  const [employees, setEmployees] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [viewMode, setViewMode] = useState('table');
  const [search, setSearch] = useState(initialSearch);
  const [projectId, setProjectId] = useState('ALL');
  const [assignedToId, setAssignedToId] = useState('ALL');
  const [status, setStatus] = useState('ALL');
  const [priority, setPriority] = useState('ALL');
  const [dueDate, setDueDate] = useState('');
  const [overdueOnly, setOverdueOnly] = useState(false);
  const [sortBy, setSortBy] = useState('dueDate');
  const [sortOrder, setSortOrder] = useState('asc');

  const [isTaskModalOpen, setIsTaskModalOpen] = useState(false);
  const [editingTask, setEditingTask] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [detailsTask, setDetailsTask] = useState(null);

  useEffect(() => {
    setSearch(initialSearch);
  }, [initialSearch]);

  useEffect(() => {
    projectService
      .getAll()
      .then((res) => {
        if (res.success) setProjects(res.projects || []);
      })
      .catch(() => {});

    if (isPM || isAdmin) {
      employeeService
        .getAll()
        .then((res) => {
          if (res.success) setEmployees(res.employees || []);
        })
        .catch(() => {});
    }
  }, [isPM, isAdmin]);

  const fetchTasks = useCallback(async () => {
    try {
      setLoading(true);
      setError('');
      const res = await taskService.getAll({
        search: search.trim() || undefined,
        projectId,
        assignedToId,
        status,
        priority,
        dueDate: dueDate || undefined,
        overdue: overdueOnly ? 'true' : undefined,
        sortBy,
        sortOrder,
      });
      if (res.success) {
        setTasks(res.tasks || []);
      }
    } catch (err) {
      setError(err.message || 'Erreur lors du chargement des tâches.');
    } finally {
      setLoading(false);
    }
  }, [search, projectId, assignedToId, status, priority, dueDate, overdueOnly, sortBy, sortOrder]);

  useEffect(() => {
    fetchTasks();
  }, [fetchTasks]);

  const handleResetFilters = () => {
    setSearch('');
    setProjectId('ALL');
    setAssignedToId('ALL');
    setStatus('ALL');
    setPriority('ALL');
    setDueDate('');
    setOverdueOnly(false);
    setSortBy('dueDate');
    setSortOrder('asc');
  };

  const handleSaveTask = async (taskData) => {
    setSubmitting(true);
    try {
      if (editingTask) {
        await taskService.update(editingTask.id, taskData);
        onNotify && onNotify('Tâche mise à jour avec succès.');
      } else {
        await taskService.create(taskData);
        onNotify && onNotify('Tâche créée avec succès.');
      }
      setIsTaskModalOpen(false);
      setEditingTask(null);
      await fetchTasks();
    } finally {
      setSubmitting(false);
    }
  };

  const handleStatusChange = async (taskId, nextStatus) => {
    try {
      const res = await taskService.updateStatus(taskId, nextStatus);
      onNotify && onNotify('Statut mis à jour.');
      await fetchTasks();
      if (detailsTask && detailsTask.id === taskId && res.task) {
        setDetailsTask(res.task);
      }
    } catch (err) {
      onNotify && onNotify(err.message || 'Impossible de modifier le statut.', 'error');
    }
  };

  const handleDeleteTask = async (task) => {
    if (!window.confirm(`Supprimer définitivement la tâche « ${task.title} » ?`)) return;
    try {
      await taskService.delete(task.id);
      onNotify && onNotify('Tâche supprimée avec succès.');
      await fetchTasks();
    } catch (err) {
      onNotify && onNotify(err.message || 'Erreur lors de la suppression.', 'error');
    }
  };

  const hasActiveFilters =
    search ||
    projectId !== 'ALL' ||
    assignedToId !== 'ALL' ||
    status !== 'ALL' ||
    priority !== 'ALL' ||
    dueDate ||
    overdueOnly;

  const summaryCounts = {
    total: tasks.length,
    notStarted: tasks.filter((t) => t.status === 'NOT_STARTED').length,
    inProgress: tasks.filter((t) => t.status === 'IN_PROGRESS').length,
    completed: tasks.filter((t) => t.status === 'COMPLETED').length,
    overdue: tasks.filter((t) => t.isOverdue).length,
  };

  const activeEmployees = employees.filter((e) => e.isActive);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-slate-900 tracking-tight">
            {isEmployee ? 'Mes tâches assignées' : 'Gestion des tâches'}
          </h2>
          <p className="text-xs text-slate-500 mt-1">
            {isEmployee
              ? 'Consultez vos tâches et mettez à jour leur avancement en temps réel.'
              : 'Planifiez, assignez, filtrez et suivez l’ensemble des tâches par projet.'}
          </p>
        </div>

        <div className="flex items-center gap-2.5 self-start sm:self-auto">
          <div className="inline-flex bg-white border border-slate-200 rounded-xl p-1 shadow-2xs">
            <button
              onClick={() => setViewMode('table')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                viewMode === 'table' ? 'bg-blue-50 text-blue-700' : 'text-slate-500 hover:text-slate-800'
              }`}
            >
              <IconList className="w-4 h-4" />
              <span>Liste</span>
            </button>
            <button
              onClick={() => setViewMode('kanban')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                viewMode === 'kanban' ? 'bg-blue-50 text-blue-700' : 'text-slate-500 hover:text-slate-800'
              }`}
            >
              <IconKanban className="w-4 h-4" />
              <span>Kanban</span>
            </button>
          </div>

          {isPM && (
            <button
              onClick={() => {
                setEditingTask(null);
                setIsTaskModalOpen(true);
              }}
              disabled={projects.length === 0}
              className="inline-flex items-center gap-2 px-4 py-2.5 bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold rounded-xl transition-colors shadow-xs disabled:opacity-50 cursor-pointer"
            >
              <IconPlus className="w-4 h-4" />
              <span>Nouvelle tâche</span>
            </button>
          )}
        </div>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
        {[
          { label: 'Affichées', value: summaryCounts.total, cls: 'text-slate-900' },
          { label: 'Non commencées', value: summaryCounts.notStarted, cls: 'text-slate-600' },
          { label: 'En cours', value: summaryCounts.inProgress, cls: 'text-blue-600' },
          { label: 'Terminées', value: summaryCounts.completed, cls: 'text-emerald-600' },
          { label: 'En retard', value: summaryCounts.overdue, cls: 'text-rose-600' },
        ].map((item) => (
          <div
            key={item.label}
            className="bg-white rounded-xl border border-slate-200/80 px-4 py-3 shadow-2xs"
          >
            <p className="text-[11px] font-medium text-slate-400">{item.label}</p>
            <p className={`text-xl font-bold mt-0.5 tabular-nums ${item.cls}`}>{item.value}</p>
          </div>
        ))}
      </div>

      {error && (
        <div className="p-4 bg-rose-50 border border-rose-200 text-rose-700 rounded-xl flex items-center gap-3 text-xs font-medium">
          <IconAlertCircle className="w-5 h-5 text-rose-500 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-xs space-y-3">
        <div className="flex flex-col lg:flex-row gap-3">
          <div className="relative flex-1">
            <IconSearch className="w-4 h-4 text-slate-400 absolute left-3.5 top-2.5" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Rechercher une tâche par titre..."
              className="w-full pl-9 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 focus:bg-white"
            />
          </div>

          <div className="flex items-center gap-2">
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              aria-label="Trier par"
              className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium text-slate-700 focus:outline-none focus:border-blue-500"
            >
              <option value="dueDate">Trier : Échéance</option>
              <option value="priority">Trier : Priorité</option>
              <option value="status">Trier : Statut</option>
              <option value="title">Trier : Titre</option>
              <option value="createdAt">Trier : Date de création</option>
            </select>

            <button
              onClick={() => setSortOrder((prev) => (prev === 'asc' ? 'desc' : 'asc'))}
              className="px-3 py-2 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-xl text-xs font-semibold text-slate-700 cursor-pointer"
            >
              {sortOrder === 'asc' ? '↑ Croissant' : '↓ Décroissant'}
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-2.5 pt-2 border-t border-slate-100 items-center">
          <select
            value={projectId}
            onChange={(e) => setProjectId(e.target.value)}
            className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-700 focus:outline-none focus:border-blue-500"
          >
            <option value="ALL">Tous les projets</option>
            {projects.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
          </select>

          {!isEmployee && (
            <select
              value={assignedToId}
              onChange={(e) => setAssignedToId(e.target.value)}
              className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-700 focus:outline-none focus:border-blue-500"
            >
              <option value="ALL">Tous les employés</option>
              <option value="UNASSIGNED">Non assignée</option>
              {employees.map((emp) => (
                <option key={emp.id} value={emp.id}>
                  {emp.fullName}
                </option>
              ))}
            </select>
          )}

          <select
            value={status}
            onChange={(e) => setStatus(e.target.value)}
            className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-700 focus:outline-none focus:border-blue-500"
          >
            <option value="ALL">Tous les statuts</option>
            <option value="NOT_STARTED">Non commencée</option>
            <option value="IN_PROGRESS">En cours</option>
            <option value="COMPLETED">Terminée</option>
          </select>

          <select
            value={priority}
            onChange={(e) => setPriority(e.target.value)}
            className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-700 focus:outline-none focus:border-blue-500"
          >
            <option value="ALL">Toutes les priorités</option>
            <option value="HIGH">Haute</option>
            <option value="MEDIUM">Moyenne</option>
            <option value="LOW">Faible</option>
          </select>

          <input
            type="date"
            value={dueDate}
            onChange={(e) => setDueDate(e.target.value)}
            title="Filtrer par date d'échéance exacte"
            className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-700 focus:outline-none focus:border-blue-500"
          />

          <div className="flex items-center justify-between gap-2">
            <label className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={overdueOnly}
                onChange={(e) => setOverdueOnly(e.target.checked)}
                className="rounded border-slate-300 text-rose-600 focus:ring-rose-500"
              />
              <span>En retard</span>
            </label>

            {hasActiveFilters && (
              <button
                onClick={handleResetFilters}
                className="text-xs font-semibold text-blue-600 hover:text-blue-800 hover:underline cursor-pointer"
              >
                Réinitialiser
              </button>
            )}
          </div>
        </div>
      </div>

      {loading ? (
        <div className="bg-white rounded-2xl border border-slate-200/80 p-16 text-center text-sm text-slate-400">
          Chargement des tâches...
        </div>
      ) : tasks.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200/80 p-16 text-center shadow-xs">
          <div className="w-12 h-12 mx-auto rounded-2xl bg-blue-50 text-blue-600 flex items-center justify-center mb-3">
            <IconTasks className="w-6 h-6" />
          </div>
          <h3 className="text-base font-semibold text-slate-800">Aucune tâche trouvée</h3>
          <p className="text-xs text-slate-500 max-w-sm mx-auto mt-1 mb-4">
            {hasActiveFilters
              ? 'Aucune tâche ne correspond aux filtres sélectionnés.'
              : 'Aucune tâche enregistrée pour le moment.'}
          </p>
          {hasActiveFilters ? (
            <button
              onClick={handleResetFilters}
              className="inline-flex items-center gap-1.5 px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold rounded-xl cursor-pointer"
            >
              <IconFilter className="w-4 h-4" />
              <span>Réinitialiser les filtres</span>
            </button>
          ) : (
            isPM &&
            projects.length > 0 && (
              <button
                onClick={() => {
                  setEditingTask(null);
                  setIsTaskModalOpen(true);
                }}
                className="inline-flex items-center gap-1.5 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold rounded-xl cursor-pointer"
              >
                <IconPlus className="w-4 h-4" />
                <span>Créer la première tâche</span>
              </button>
            )
          )}
        </div>
      ) : viewMode === 'table' ? (
        <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-100 bg-slate-50/70 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                  <th className="py-3 px-5">Tâche</th>
                  <th className="py-3 px-4">Projet</th>
                  <th className="py-3 px-4">Assigné à</th>
                  <th className="py-3 px-4">Priorité</th>
                  <th className="py-3 px-4">Échéance</th>
                  <th className="py-3 px-4">Statut</th>
                  <th className="py-3 px-5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs">
                {tasks.map((task) => {
                  const canUpdateStatus =
                    (isPM && task.project?.createdById === user?.id) ||
                    (isEmployee && task.assignedToId === user?.id);
                  const canManage = isPM && task.project?.createdById === user?.id;

                  return (
                    <tr
                      key={task.id}
                      onClick={() => setDetailsTask(task)}
                      className="hover:bg-slate-50/70 transition-colors cursor-pointer"
                    >
                      <td className="py-3.5 px-5 max-w-xs">
                        <p className="font-semibold text-slate-800 truncate">{task.title}</p>
                        {task.description && (
                          <p className="text-slate-400 truncate mt-0.5">{task.description}</p>
                        )}
                      </td>
                      <td className="py-3.5 px-4 text-slate-700 font-medium">
                        {task.project?.name || '—'}
                      </td>
                      <td className="py-3.5 px-4 text-slate-600">
                        {task.assignedTo?.fullName || (
                          <span className="text-slate-400 italic">Non assignée</span>
                        )}
                      </td>
                      <td className="py-3.5 px-4">
                        <span
                          className={`inline-block text-[11px] font-semibold px-2.5 py-0.5 rounded-full border ${getPriorityBadgeClass(
                            task.priority
                          )}`}
                        >
                          {getPriorityLabel(task.priority)}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <div className="flex items-center gap-1.5">
                          <span className={task.isOverdue ? 'text-rose-600 font-semibold' : 'text-slate-600'}>
                            {formatDate(task.dueDate)}
                          </span>
                          {task.isOverdue && (
                            <IconAlertTriangle className="w-3.5 h-3.5 text-rose-500" title="En retard" />
                          )}
                        </div>
                      </td>
                      <td className="py-3.5 px-4" onClick={(e) => e.stopPropagation()}>
                        {canUpdateStatus ? (
                          <select
                            value={task.status}
                            onChange={(e) => handleStatusChange(task.id, e.target.value)}
                            className={`text-[11px] font-semibold px-2.5 py-1 rounded-full border cursor-pointer focus:outline-none ${getTaskStatusBadgeClass(
                              task.status
                            )}`}
                          >
                            <option value="NOT_STARTED">Non commencée</option>
                            <option value="IN_PROGRESS">En cours</option>
                            <option value="COMPLETED">Terminée</option>
                          </select>
                        ) : (
                          <span
                            className={`inline-block text-[11px] font-semibold px-2.5 py-0.5 rounded-full border ${getTaskStatusBadgeClass(
                              task.status
                            )}`}
                          >
                            {getTaskStatusLabel(task.status)}
                          </span>
                        )}
                      </td>
                      <td className="py-3.5 px-5 text-right" onClick={(e) => e.stopPropagation()}>
                        <div className="inline-flex items-center gap-1">
                          <button
                            onClick={() => setDetailsTask(task)}
                            title="Détails"
                            className="p-1.5 text-slate-400 hover:text-blue-600 hover:bg-blue-50 rounded-lg cursor-pointer"
                          >
                            <IconEye className="w-4 h-4" />
                          </button>
                          {canManage && (
                            <>
                              <button
                                onClick={() => {
                                  setEditingTask(task);
                                  setIsTaskModalOpen(true);
                                }}
                                title="Modifier"
                                className="p-1.5 text-slate-400 hover:text-amber-600 hover:bg-amber-50 rounded-lg cursor-pointer"
                              >
                                <IconEdit className="w-4 h-4" />
                              </button>
                              <button
                                onClick={() => handleDeleteTask(task)}
                                title="Supprimer"
                                className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg cursor-pointer"
                              >
                                <IconTrash className="w-4 h-4" />
                              </button>
                            </>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
          {['NOT_STARTED', 'IN_PROGRESS', 'COMPLETED'].map((columnStatus) => {
            const columnTasks = tasks.filter((t) => t.status === columnStatus);
            return (
              <div
                key={columnStatus}
                className="bg-slate-100/70 rounded-2xl border border-slate-200/80 p-4 space-y-3"
              >
                <div className="flex items-center justify-between px-1">
                  <span
                    className={`text-xs font-semibold px-2.5 py-0.5 rounded-full border ${getTaskStatusBadgeClass(
                      columnStatus
                    )}`}
                  >
                    {getTaskStatusLabel(columnStatus)}
                  </span>
                  <span className="text-xs font-bold text-slate-500 tabular-nums">
                    {columnTasks.length}
                  </span>
                </div>

                {columnTasks.length === 0 ? (
                  <div className="p-6 text-center text-xs text-slate-400 bg-white/60 rounded-xl border border-dashed border-slate-200">
                    Aucune tâche
                  </div>
                ) : (
                  <div className="space-y-3">
                    {columnTasks.map((task) => {
                      const canUpdateStatus =
                        (isPM && task.project?.createdById === user?.id) ||
                        (isEmployee && task.assignedToId === user?.id);

                      return (
                        <div
                          key={task.id}
                          onClick={() => setDetailsTask(task)}
                          className="bg-white rounded-xl border border-slate-200/80 p-4 shadow-2xs hover:shadow-sm hover:border-blue-200 transition-all cursor-pointer space-y-2.5"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span
                              className={`text-[10px] font-semibold px-2 py-0.5 rounded-full border ${getPriorityBadgeClass(
                                task.priority
                              )}`}
                            >
                              {getPriorityLabel(task.priority)}
                            </span>
                            {task.isOverdue && (
                              <span className="text-[10px] font-semibold text-rose-600 flex items-center gap-1">
                                <IconAlertTriangle className="w-3 h-3" />
                                Retard
                              </span>
                            )}
                          </div>

                          <h4 className="text-sm font-bold text-slate-900 leading-snug">
                            {task.title}
                          </h4>

                          <p className="text-[11px] text-slate-500">
                            {task.project?.name} · {task.assignedTo?.fullName || 'Non assignée'}
                          </p>

                          <div
                            className="pt-2 border-t border-slate-100 flex items-center justify-between gap-2 text-[11px]"
                            onClick={(e) => e.stopPropagation()}
                          >
                            <span className={task.isOverdue ? 'text-rose-600 font-semibold' : 'text-slate-500'}>
                              {formatDate(task.dueDate)}
                            </span>

                            {canUpdateStatus && (
                              <select
                                value={task.status}
                                onChange={(e) => handleStatusChange(task.id, e.target.value)}
                                className="text-[11px] font-semibold px-2 py-1 rounded-lg border border-slate-200 bg-slate-50 text-slate-700 cursor-pointer"
                              >
                                <option value="NOT_STARTED">Non commencée</option>
                                <option value="IN_PROGRESS">En cours</option>
                                <option value="COMPLETED">Terminée</option>
                              </select>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      <TaskModal
        isOpen={isTaskModalOpen}
        onClose={() => {
          setIsTaskModalOpen(false);
          setEditingTask(null);
        }}
        onSave={handleSaveTask}
        task={editingTask}
        projects={projects}
        employees={activeEmployees}
        isSubmitting={submitting}
      />

      <TaskDetailsModal
        isOpen={!!detailsTask}
        onClose={() => setDetailsTask(null)}
        task={detailsTask}
        canChangeStatus={
          detailsTask &&
          ((isPM && detailsTask.project?.createdById === user?.id) ||
            (isEmployee && detailsTask.assignedToId === user?.id))
        }
        onStatusChange={handleStatusChange}
      />
    </div>
  );
}
