import React, { useState, useEffect, useCallback } from 'react';
import { useAuth } from '../context/AuthContext';
import { projectService, taskService, employeeService } from '../services/api';
import TaskModal from '../components/TaskModal';
import TaskDetailsModal from '../components/TaskDetailsModal';
import ProjectModal from '../components/ProjectModal';
import DeleteConfirmModal from '../components/DeleteConfirmModal';
import {
  IconChevronLeft,
  IconCalendar,
  IconUser,
  IconTasks,
  IconPlus,
  IconEdit,
  IconTrash,
  IconEye,
  IconAlertTriangle,
  IconAlertCircle,
} from '../components/Icons';
import {
  formatDate,
  getProjectStatusLabel,
  getProjectStatusBadgeClass,
  getTaskStatusLabel,
  getTaskStatusBadgeClass,
  getPriorityLabel,
  getPriorityBadgeClass,
} from '../utils/formatters';

export default function ProjectDetails({
  projectId,
  onBack,
  onProjectDeleted,
  onNotify,
}) {
  const { user } = useAuth();
  const isPM = user?.role === 'PROJECT_MANAGER';
  const isEmployee = user?.role === 'EMPLOYEE';

  const [project, setProject] = useState(null);
  const [employees, setEmployees] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [isTaskModalOpen, setIsTaskModalOpen] = useState(false);
  const [editingTask, setEditingTask] = useState(null);
  const [taskSubmitting, setTaskSubmitting] = useState(false);

  const [detailsTask, setDetailsTask] = useState(null);
  const [isEditProjectOpen, setIsEditProjectOpen] = useState(false);
  const [projectSubmitting, setProjectSubmitting] = useState(false);
  const [isDeleteProjectOpen, setIsDeleteProjectOpen] = useState(false);
  const [projectDeleting, setProjectDeleting] = useState(false);

  const loadProject = useCallback(async () => {
    try {
      setLoading(true);
      setError('');
      const res = await projectService.getById(projectId);
      if (res.success) {
        setProject(res.project);
      }
    } catch (err) {
      setError(err.message || 'Impossible de charger les détails du projet.');
    } finally {
      setLoading(false);
    }
  }, [projectId]);

  useEffect(() => {
    loadProject();
    if (isPM) {
      employeeService
        .getAll({ isActive: 'true' })
        .then((res) => {
          if (res.success) setEmployees(res.employees || []);
        })
        .catch(() => {});
    }
  }, [loadProject, isPM]);

  const handleSaveTask = async (taskData) => {
    setTaskSubmitting(true);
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
      await loadProject();
    } finally {
      setTaskSubmitting(false);
    }
  };

  const handleStatusChange = async (taskId, nextStatus) => {
    try {
      const res = await taskService.updateStatus(taskId, nextStatus);
      onNotify && onNotify('Statut de la tâche mis à jour.');
      await loadProject();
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
      await loadProject();
    } catch (err) {
      onNotify && onNotify(err.message || 'Erreur lors de la suppression de la tâche.', 'error');
    }
  };

  const handleSaveProject = async (formData) => {
    setProjectSubmitting(true);
    try {
      await projectService.update(project.id, formData);
      setIsEditProjectOpen(false);
      onNotify && onNotify('Projet mis à jour avec succès.');
      await loadProject();
    } finally {
      setProjectSubmitting(false);
    }
  };

  const handleDeleteProject = async (id) => {
    setProjectDeleting(true);
    try {
      await projectService.delete(id);
      setIsDeleteProjectOpen(false);
      onNotify && onNotify('Projet supprimé avec succès.');
      if (onProjectDeleted) onProjectDeleted();
      else onBack();
    } finally {
      setProjectDeleting(false);
    }
  };

  if (loading) {
    return (
      <div className="bg-white rounded-2xl border border-slate-200/80 p-16 text-center text-sm text-slate-400">
        Chargement des détails du projet...
      </div>
    );
  }

  if (error || !project) {
    return (
      <div className="space-y-4">
        <button
          onClick={onBack}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-slate-900 cursor-pointer"
        >
          <IconChevronLeft className="w-4 h-4" />
          <span>Retour aux projets</span>
        </button>
        <div className="p-6 bg-rose-50 border border-rose-200 rounded-2xl text-rose-700 text-sm flex items-center gap-3">
          <IconAlertCircle className="w-5 h-5 shrink-0" />
          <span>{error || 'Projet introuvable.'}</span>
        </div>
      </div>
    );
  }

  const tasks = project.tasks || [];
  const summary = project.taskSummary || {
    totalTasks: tasks.length,
    completedTasks: tasks.filter((t) => t.status === 'COMPLETED').length,
    inProgressTasks: tasks.filter((t) => t.status === 'IN_PROGRESS').length,
    notStartedTasks: tasks.filter((t) => t.status === 'NOT_STARTED').length,
    progress: project.progress || 0,
  };
  const isOwnerPM = isPM && project.createdById === user?.id;
  const todayStr = new Date().toISOString().slice(0, 10);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <button
          onClick={onBack}
          className="self-start inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition-colors cursor-pointer"
        >
          <IconChevronLeft className="w-4 h-4" />
          <span>Retour à la liste des projets</span>
        </button>

        {isOwnerPM && (
          <div className="flex flex-wrap items-center gap-2">
            <button
              onClick={() => setIsEditProjectOpen(true)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
            >
              <IconEdit className="w-4 h-4" />
              <span>Modifier le projet</span>
            </button>
            <button
              onClick={() => setIsDeleteProjectOpen(true)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white border border-rose-200 text-xs font-semibold text-rose-600 hover:bg-rose-50 cursor-pointer"
            >
              <IconTrash className="w-4 h-4" />
              <span>Supprimer</span>
            </button>
            <button
              onClick={() => {
                setEditingTask(null);
                setIsTaskModalOpen(true);
              }}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold shadow-xs cursor-pointer"
            >
              <IconPlus className="w-4 h-4" />
              <span>Nouvelle tâche</span>
            </button>
          </div>
        )}
      </div>

      <div className="bg-white rounded-2xl border border-slate-200/80 p-6 shadow-xs space-y-6">
        <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-4">
          <div className="space-y-2 max-w-3xl">
            <div className="flex items-center gap-2.5 flex-wrap">
              <span
                className={`text-xs font-semibold px-2.5 py-0.5 rounded-full border ${getProjectStatusBadgeClass(
                  project.status
                )}`}
              >
                {getProjectStatusLabel(project.status)}
              </span>
              <span className="text-xs text-slate-400">Projet #{project.id}</span>
            </div>
            <h2 className="text-2xl font-bold text-slate-900 tracking-tight">{project.name}</h2>
            <p className="text-sm text-slate-600 leading-relaxed whitespace-pre-line">
              {project.description || 'Aucune description fournie pour ce projet.'}
            </p>
          </div>

          <div className="bg-slate-50 border border-slate-200/70 rounded-2xl p-4 min-w-60 shrink-0">
            <div className="flex items-center justify-between text-xs mb-2">
              <span className="font-semibold text-slate-600">Avancement global</span>
              <span className="text-base font-bold text-slate-900 tabular-nums">
                {summary.progress}%
              </span>
            </div>
            <div className="w-full h-2.5 bg-slate-200 rounded-full overflow-hidden">
              <div
                className={`h-full rounded-full transition-all duration-500 ${
                  project.status === 'COMPLETED'
                    ? 'bg-emerald-500'
                    : project.status === 'IN_PROGRESS'
                    ? 'bg-blue-600'
                    : 'bg-slate-400'
                }`}
                style={{ width: `${summary.progress}%` }}
              />
            </div>
            <div className="grid grid-cols-3 gap-2 mt-3 pt-3 border-t border-slate-200/70 text-center">
              <div>
                <p className="text-sm font-bold text-slate-800 tabular-nums">
                  {summary.notStartedTasks}
                </p>
                <p className="text-[10px] text-slate-500">À démarrer</p>
              </div>
              <div>
                <p className="text-sm font-bold text-blue-600 tabular-nums">
                  {summary.inProgressTasks}
                </p>
                <p className="text-[10px] text-slate-500">En cours</p>
              </div>
              <div>
                <p className="text-sm font-bold text-emerald-600 tabular-nums">
                  {summary.completedTasks}
                </p>
                <p className="text-[10px] text-slate-500">Terminées</p>
              </div>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-4 border-t border-slate-100 text-xs">
          <div className="flex items-center gap-2.5 text-slate-600">
            <IconCalendar className="w-4 h-4 text-blue-600 shrink-0" />
            <span>
              Période : <strong className="text-slate-800">{formatDate(project.startDate)}</strong> &rarr;{' '}
              <strong className="text-slate-800">{formatDate(project.endDate)}</strong>
            </span>
          </div>
          <div className="flex items-center gap-2.5 text-slate-600">
            <IconUser className="w-4 h-4 text-violet-600 shrink-0" />
            <span>
              Chef de projet :{' '}
              <strong className="text-slate-800">{project.createdBy?.fullName || '—'}</strong>
            </span>
          </div>
          <div className="flex items-center gap-2.5 text-slate-600">
            <IconTasks className="w-4 h-4 text-amber-600 shrink-0" />
            <span>
              Volume : <strong className="text-slate-800">{summary.totalTasks} tâche(s)</strong>
            </span>
          </div>
        </div>

        <div>
          <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 mb-2">
            Membres affectés ({project.members?.length || 0})
          </p>
          {project.members && project.members.length > 0 ? (
            <div className="flex flex-wrap gap-2">
              {project.members.map((member) => (
                <div
                  key={member.userId || member.id}
                  className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl bg-slate-50 border border-slate-200/80 text-xs font-medium text-slate-700"
                >
                  <span className="w-5 h-5 rounded-full bg-blue-100 text-blue-700 font-bold text-[10px] flex items-center justify-center">
                    {(member.fullName || 'U').charAt(0).toUpperCase()}
                  </span>
                  <span>{member.fullName}</span>
                  {member.jobTitle && <span className="text-slate-400">· {member.jobTitle}</span>}
                </div>
              ))}
            </div>
          ) : (
            <p className="text-xs text-slate-400 italic">Aucun employé spécifiquement affecté.</p>
          )}
        </div>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
          <div>
            <h3 className="text-sm font-bold text-slate-900">Tâches du projet ({tasks.length})</h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Le statut du projet est mis à jour automatiquement selon l’avancement de ces tâches.
            </p>
          </div>
        </div>

        {tasks.length === 0 ? (
          <div className="p-12 text-center">
            <p className="text-sm font-semibold text-slate-700">Aucune tâche associée à ce projet</p>
            <p className="text-xs text-slate-400 mt-1 mb-4">
              {isOwnerPM
                ? 'Créez la première tâche pour démarrer le suivi opérationnel.'
                : 'Aucune tâche n’a encore été créée pour ce projet.'}
            </p>
            {isOwnerPM && (
              <button
                onClick={() => {
                  setEditingTask(null);
                  setIsTaskModalOpen(true);
                }}
                className="inline-flex items-center gap-1.5 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold rounded-xl cursor-pointer"
              >
                <IconPlus className="w-4 h-4" />
                <span>Ajouter une tâche</span>
              </button>
            )}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-100 bg-slate-50/70 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                  <th className="py-3 px-5">Tâche</th>
                  <th className="py-3 px-4">Assigné à</th>
                  <th className="py-3 px-4">Priorité</th>
                  <th className="py-3 px-4">Échéance</th>
                  <th className="py-3 px-4">Statut</th>
                  <th className="py-3 px-5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs">
                {tasks.map((task) => {
                  const dueStr = task.dueDate ? new Date(task.dueDate).toISOString().slice(0, 10) : '';
                  const isOverdue = task.status !== 'COMPLETED' && dueStr < todayStr;
                  const canUpdateStatus =
                    isOwnerPM || (isEmployee && task.assignedToId === user?.id);

                  return (
                    <tr key={task.id} className="hover:bg-slate-50/70 transition-colors">
                      <td className="py-3.5 px-5">
                        <p className="font-semibold text-slate-800">{task.title}</p>
                        {task.description && (
                          <p className="text-slate-400 line-clamp-1 mt-0.5">{task.description}</p>
                        )}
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
                      <td className="py-3.5 px-4">
                        <div className="flex items-center gap-1.5">
                          <span className={isOverdue ? 'text-rose-600 font-semibold' : 'text-slate-600'}>
                            {formatDate(task.dueDate)}
                          </span>
                          {isOverdue && (
                            <IconAlertTriangle className="w-3.5 h-3.5 text-rose-500" title="En retard" />
                          )}
                        </div>
                      </td>
                      <td className="py-3.5 px-4">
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
                      <td className="py-3.5 px-5 text-right">
                        <div className="inline-flex items-center gap-1">
                          <button
                            onClick={() => setDetailsTask({ ...task, project, isOverdue })}
                            title="Voir les détails"
                            className="p-1.5 text-slate-400 hover:text-blue-600 hover:bg-blue-50 rounded-lg cursor-pointer"
                          >
                            <IconEye className="w-4 h-4" />
                          </button>
                          {isOwnerPM && (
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
        )}
      </div>

      <TaskModal
        isOpen={isTaskModalOpen}
        onClose={() => {
          setIsTaskModalOpen(false);
          setEditingTask(null);
        }}
        onSave={handleSaveTask}
        task={editingTask}
        projects={[project]}
        employees={employees}
        defaultProjectId={project.id}
        isSubmitting={taskSubmitting}
      />

      <TaskDetailsModal
        isOpen={!!detailsTask}
        onClose={() => setDetailsTask(null)}
        task={detailsTask}
        canChangeStatus={
          detailsTask && (isOwnerPM || (isEmployee && detailsTask.assignedToId === user?.id))
        }
        onStatusChange={handleStatusChange}
      />

      <ProjectModal
        isOpen={isEditProjectOpen}
        onClose={() => setIsEditProjectOpen(false)}
        onSave={handleSaveProject}
        project={project}
        isSubmitting={projectSubmitting}
      />

      <DeleteConfirmModal
        isOpen={isDeleteProjectOpen}
        onClose={() => setIsDeleteProjectOpen(false)}
        onConfirm={handleDeleteProject}
        project={project}
        isDeleting={projectDeleting}
      />
    </div>
  );
}
