import React from 'react';
import {
  IconX,
  IconCalendar,
  IconUser,
  IconClock,
  IconTasks,
  IconShield,
} from './Icons';

export default function ProjectDetailsModal({ isOpen, onClose, project }) {
  if (!isOpen || !project) return null;

  const formatDate = (dateString) => {
    if (!dateString) return 'Non définie';
    const date = new Date(dateString);
    return new Intl.DateTimeFormat('fr-FR', {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    }).format(date);
  };

  const getStatusBadge = (status) => {
    switch (status) {
      case 'Terminé':
        return 'bg-emerald-50 text-emerald-700 border-emerald-200';
      case 'En cours':
        return 'bg-blue-50 text-blue-700 border-blue-200';
      case 'Non commencé':
      default:
        return 'bg-slate-100 text-slate-700 border-slate-200';
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-xs animate-in fade-in">
      <div className="bg-white rounded-2xl max-w-xl w-full border border-slate-200 shadow-xl overflow-hidden">
        {/* Header */}
        <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between bg-slate-50/50">
          <div className="flex items-center gap-3">
            <h2 className="text-lg font-bold text-slate-800">Détails du projet</h2>
            <span
              className={`text-xs font-semibold px-2.5 py-0.5 rounded-full border ${getStatusBadge(
                project.status
              )}`}
            >
              {project.status}
            </span>
          </div>
          <button
            onClick={onClose}
            className="text-slate-400 hover:text-slate-600 p-1 rounded-lg hover:bg-slate-100 transition-colors"
          >
            <IconX className="w-5 h-5" />
          </button>
        </div>

        {/* Content */}
        <div className="p-6 space-y-6">
          <div>
            <h3 className="text-xl font-bold text-slate-900">{project.name}</h3>
            <p className="text-sm text-slate-600 mt-2 whitespace-pre-line leading-relaxed">
              {project.description || 'Aucune description fournie pour ce projet.'}
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 p-4 bg-slate-50/80 rounded-xl border border-slate-200/60">
            <div className="flex items-start gap-3">
              <IconCalendar className="w-5 h-5 text-blue-600 mt-0.5 shrink-0" />
              <div>
                <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider">
                  Date de début
                </p>
                <p className="text-sm font-semibold text-slate-800 mt-0.5">
                  {formatDate(project.startDate)}
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3">
              <IconCalendar className="w-5 h-5 text-indigo-600 mt-0.5 shrink-0" />
              <div>
                <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider">
                  Date d'échéance
                </p>
                <p className="text-sm font-semibold text-slate-800 mt-0.5">
                  {formatDate(project.endDate)}
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3">
              <IconUser className="w-5 h-5 text-purple-600 mt-0.5 shrink-0" />
              <div>
                <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider">
                  Créé par
                </p>
                <p className="text-sm font-semibold text-slate-800 mt-0.5">
                  {project.createdBy?.name || 'Chef de Projet'}
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3">
              <IconTasks className="w-5 h-5 text-amber-600 mt-0.5 shrink-0" />
              <div>
                <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider">
                  Tâches associées
                </p>
                <p className="text-sm font-semibold text-slate-800 mt-0.5">
                  {project._count?.tasks ?? (project.tasks?.length || 0)} tâche(s)
                </p>
              </div>
            </div>
          </div>

          {/* Members / Assigned employees section */}
          <div>
            <h4 className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2.5">
              Membres affectés ({project.members?.length || 0})
            </h4>
            {project.members && project.members.length > 0 ? (
              <div className="flex flex-wrap gap-2">
                {project.members.map((member) => (
                  <div
                    key={member.id}
                    className="flex items-center gap-2 px-3 py-1.5 bg-white border border-slate-200 rounded-lg text-xs font-medium text-slate-700 shadow-2xs"
                  >
                    <div className="w-5 h-5 rounded-full bg-blue-100 text-blue-700 flex items-center justify-center font-bold text-[10px]">
                      {member.name.charAt(0)}
                    </div>
                    <span>{member.name}</span>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-xs text-slate-500 italic">Aucun membre spécifiquement affecté.</p>
            )}
          </div>
        </div>

        {/* Footer */}
        <div className="px-6 py-3 border-t border-slate-100 flex justify-end bg-slate-50/50">
          <button
            onClick={onClose}
            className="px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-lg transition-colors shadow-2xs"
          >
            Fermer
          </button>
        </div>
      </div>
    </div>
  );
}
