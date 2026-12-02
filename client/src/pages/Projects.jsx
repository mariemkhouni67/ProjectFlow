import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { projectService } from '../services/api';
import ProjectModal from '../components/ProjectModal';
import DeleteConfirmModal from '../components/DeleteConfirmModal';
import ProjectDetails from './ProjectDetails';
import {
  IconPlus,
  IconSearch,
  IconCalendar,
  IconUser,
  IconTasks,
  IconEdit,
  IconTrash,
  IconEye,
  IconFolder,
  IconAlertCircle,
} from '../components/Icons';
import {
  formatDate,
  getProjectStatusLabel,
  getProjectStatusBadgeClass,
} from '../utils/formatters';

export default function Projects({
  selectedProjectId,
  onSelectProjectId,
  onSelectProject,
  onNotify,
}) {
  const { user } = useAuth();
  const isProjectManager = user?.role === 'PROJECT_MANAGER';

  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');

  const [isFormModalOpen, setIsFormModalOpen] = useState(false);
  const [editingProject, setEditingProject] = useState(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const [deletingProject, setDeletingProject] = useState(null);
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);

  const fetchProjects = async () => {
    try {
      setLoading(true);
      setError('');
      const data = await projectService.getAll();
      if (data.success) {
        setProjects(data.projects || []);
      }
    } catch (err) {
      setError(err.message || 'Erreur lors du chargement des projets.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchProjects();
  }, []);

  if (selectedProjectId) {
    return (
      <ProjectDetails
        projectId={selectedProjectId}
        onBack={() => {
          onSelectProjectId(null);
          fetchProjects();
        }}
        onProjectDeleted={() => {
          onSelectProjectId(null);
          fetchProjects();
        }}
        onNotify={onNotify}
      />
    );
  }

  const handleOpenCreate = () => {
    setEditingProject(null);
    setIsFormModalOpen(true);
  };

  const handleOpenEdit = (project, e) => {
    e.stopPropagation();
    setEditingProject(project);
    setIsFormModalOpen(true);
  };

  const handleOpenDelete = (project, e) => {
    e.stopPropagation();
    setDeletingProject(project);
    setIsDeleteModalOpen(true);
  };

  const handleSaveProject = async (formData) => {
    setIsSubmitting(true);
    try {
      if (editingProject) {
        await projectService.update(editingProject.id, formData);
        onNotify && onNotify('Projet mis à jour avec succès.');
      } else {
        await projectService.create(formData);
        onNotify && onNotify('Projet créé avec succès.');
      }
      setIsFormModalOpen(false);
      setEditingProject(null);
      await fetchProjects();
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDeleteProject = async (id) => {
    setIsDeleting(true);
    try {
      await projectService.delete(id);
      setIsDeleteModalOpen(false);
      setDeletingProject(null);
      onNotify && onNotify('Projet supprimé avec succès.');
      await fetchProjects();
    } finally {
      setIsDeleting(false);
    }
  };

  const filteredProjects = projects.filter((p) => {
    const matchesSearch =
      p.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (p.description && p.description.toLowerCase().includes(searchQuery.toLowerCase()));

    const matchesStatus = statusFilter === 'ALL' || p.status === statusFilter;

    return matchesSearch && matchesStatus;
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-slate-900 tracking-tight">Liste des projets</h2>
          <p className="text-xs text-slate-500 mt-1">
            Consultez les projets, leur avancement calculé en direct et leurs tâches associées.
          </p>
        </div>

        {isProjectManager && (
          <button
            onClick={handleOpenCreate}
            className="self-start sm:self-auto inline-flex items-center gap-2 px-4 py-2.5 bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold rounded-xl transition-all shadow-xs cursor-pointer"
          >
            <IconPlus className="w-4 h-4" />
            <span>Nouveau projet</span>
          </button>
        )}
      </div>

      {error && (
        <div className="p-4 bg-rose-50 border border-rose-200 text-rose-700 rounded-xl flex items-center gap-3 text-xs font-medium">
          <IconAlertCircle className="w-5 h-5 text-rose-500 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-xs flex flex-col md:flex-row items-center justify-between gap-4">
        <div className="relative w-full md:w-80">
          <IconSearch className="w-4 h-4 text-slate-400 absolute left-3.5 top-2.5" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Rechercher par nom ou description..."
            className="w-full pl-9 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 focus:bg-white transition-all"
          />
        </div>

        <div className="flex items-center gap-1.5 w-full md:w-auto overflow-x-auto pb-1 md:pb-0">
          {[
            { id: 'ALL', label: 'Tous' },
            { id: 'NOT_STARTED', label: 'Non commencé' },
            { id: 'IN_PROGRESS', label: 'En cours' },
            { id: 'COMPLETED', label: 'Terminé' },
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setStatusFilter(tab.id)}
              className={`px-3 py-1.5 text-xs font-medium rounded-xl transition-colors whitespace-nowrap cursor-pointer ${
                statusFilter === tab.id
                  ? 'bg-blue-50 text-blue-700 border border-blue-200 font-semibold'
                  : 'text-slate-600 hover:bg-slate-100 border border-transparent'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {loading ? (
        <div className="bg-white rounded-2xl border border-slate-200/80 p-16 text-center text-slate-400 text-sm">
          Chargement des projets...
        </div>
      ) : filteredProjects.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200/80 p-16 text-center shadow-xs">
          <div className="w-12 h-12 mx-auto rounded-2xl bg-blue-50 text-blue-600 flex items-center justify-center mb-3">
            <IconFolder className="w-6 h-6" />
          </div>
          <h3 className="text-base font-semibold text-slate-800">Aucun projet trouvé</h3>
          <p className="text-xs text-slate-500 max-w-sm mx-auto mt-1 mb-4">
            {searchQuery || statusFilter !== 'ALL'
              ? 'Aucun projet ne correspond à vos critères de recherche.'
              : 'Aucun projet n’est disponible pour votre profil actuellement.'}
          </p>
          {isProjectManager && !searchQuery && statusFilter === 'ALL' && (
            <button
              onClick={handleOpenCreate}
              className="inline-flex items-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold rounded-xl cursor-pointer"
            >
              <IconPlus className="w-4 h-4" />
              <span>Créer un projet</span>
            </button>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {filteredProjects.map((project) => {
            const taskCount = project._count?.tasks ?? (project.tasks?.length || 0);
            const progress = project.progress ?? 0;
            const canEdit = isProjectManager && project.createdById === user?.id;

            return (
              <div
                key={project.id}
                onClick={() =>
                  onSelectProject ? onSelectProject(project) : onSelectProjectId(project.id)
                }
                className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-xs hover:shadow-md hover:border-blue-200 transition-all flex flex-col justify-between cursor-pointer group"
              >
                <div>
                  <div className="flex items-center justify-between mb-3">
                    <span
                      className={`text-[11px] font-semibold px-2.5 py-0.5 rounded-full border ${getProjectStatusBadgeClass(
                        project.status
                      )}`}
                    >
                      {getProjectStatusLabel(project.status)}
                    </span>

                    <div className="flex items-center gap-1" onClick={(e) => e.stopPropagation()}>
                      <button
                        onClick={() =>
                          onSelectProject ? onSelectProject(project) : onSelectProjectId(project.id)
                        }
                        title="Voir les détails"
                        className="p-1.5 text-slate-400 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-colors cursor-pointer"
                      >
                        <IconEye className="w-4 h-4" />
                      </button>

                      {canEdit && (
                        <>
                          <button
                            onClick={(e) => handleOpenEdit(project, e)}
                            title="Modifier"
                            className="p-1.5 text-slate-400 hover:text-amber-600 hover:bg-amber-50 rounded-lg transition-colors cursor-pointer"
                          >
                            <IconEdit className="w-4 h-4" />
                          </button>
                          <button
                            onClick={(e) => handleOpenDelete(project, e)}
                            title="Supprimer"
                            className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors cursor-pointer"
                          >
                            <IconTrash className="w-4 h-4" />
                          </button>
                        </>
                      )}
                    </div>
                  </div>

                  <h3 className="text-base font-bold text-slate-900 group-hover:text-blue-600 transition-colors line-clamp-1">
                    {project.name}
                  </h3>
                  <p className="text-xs text-slate-500 mt-1 line-clamp-2 leading-relaxed min-h-8">
                    {project.description || 'Aucune description disponible.'}
                  </p>

                  <div className="mt-4 space-y-1.5">
                    <div className="flex items-center justify-between text-[11px]">
                      <span className="text-slate-500 font-medium">Progression</span>
                      <span className="font-semibold text-slate-700 tabular-nums">{progress}%</span>
                    </div>
                    <div className="w-full h-1.5 bg-slate-100 rounded-full overflow-hidden">
                      <div
                        className={`h-full rounded-full transition-all duration-300 ${
                          project.status === 'COMPLETED'
                            ? 'bg-emerald-500'
                            : project.status === 'IN_PROGRESS'
                            ? 'bg-blue-600'
                            : 'bg-slate-300'
                        }`}
                        style={{ width: `${progress}%` }}
                      />
                    </div>
                  </div>
                </div>

                <div className="mt-4 pt-3.5 border-t border-slate-100 space-y-2 text-xs text-slate-500">
                  <div className="flex items-center gap-1.5">
                    <IconCalendar className="w-4 h-4 text-slate-400 shrink-0" />
                    <span>
                      {formatDate(project.startDate)} &rarr; {formatDate(project.endDate)}
                    </span>
                  </div>

                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-1.5 min-w-0">
                      <IconUser className="w-4 h-4 text-slate-400 shrink-0" />
                      <span className="truncate">{project.createdBy?.fullName || 'Chef de projet'}</span>
                    </div>

                    <div className="flex items-center gap-1 text-slate-500 font-medium shrink-0">
                      <IconTasks className="w-3.5 h-3.5 text-slate-400" />
                      <span>{taskCount} tâche(s)</span>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      <ProjectModal
        isOpen={isFormModalOpen}
        onClose={() => {
          setIsFormModalOpen(false);
          setEditingProject(null);
        }}
        onSave={handleSaveProject}
        project={editingProject}
        isSubmitting={isSubmitting}
      />

      <DeleteConfirmModal
        isOpen={isDeleteModalOpen}
        onClose={() => {
          setIsDeleteModalOpen(false);
          setDeletingProject(null);
        }}
        onConfirm={handleDeleteProject}
        project={deletingProject}
        isDeleting={isDeleting}
      />
    </div>
  );
}
