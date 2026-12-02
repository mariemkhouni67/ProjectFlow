import React, { useState } from 'react';
import {
  IconX,
  IconCalendar,
  IconFolder,
  IconUser,
  IconAlertTriangle,
} from './Icons';
import {
  formatDate,
  getTaskStatusLabel,
  getTaskStatusBadgeClass,
  getPriorityLabel,
  getPriorityBadgeClass,
} from '../utils/formatters';

export default function TaskDetailsModal({
  isOpen,
  onClose,
  task,
  canChangeStatus = false,
  onStatusChange,
}) {
  const [updating, setUpdating] = useState(false);

  if (!isOpen || !task) return null;

  const handleStatusSelect = async (newStatus) => {
    if (!onStatusChange || newStatus === task.status) return;
    setUpdating(true);
    try {
      await onStatusChange(task.id, newStatus);
    } finally {
      setUpdating(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-xs">
      <div className="bg-white rounded-2xl max-w-lg w-full border border-slate-200 shadow-xl overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between bg-slate-50/60">
          <div className="flex items-center gap-2 flex-wrap">
            <span
              className={`text-[11px] font-semibold px-2.5 py-0.5 rounded-full border ${getTaskStatusBadgeClass(
                task.status
              )}`}
            >
              {getTaskStatusLabel(task.status)}
            </span>
            <span
              className={`text-[11px] font-semibold px-2.5 py-0.5 rounded-full border ${getPriorityBadgeClass(
                task.priority
              )}`}
            >
              Priorité {getPriorityLabel(task.priority)}
            </span>
            {task.isOverdue && (
              <span className="inline-flex items-center gap-1 text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-rose-50 text-rose-700 border border-rose-200">
                <IconAlertTriangle className="w-3.5 h-3.5" />
                En retard
              </span>
            )}
          </div>
          <button
            onClick={onClose}
            className="text-slate-400 hover:text-slate-600 p-1 rounded-lg hover:bg-slate-100 transition-colors cursor-pointer"
          >
            <IconX className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 space-y-5">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
              Tâche #{task.id}
            </p>
            <h3 className="text-lg font-bold text-slate-900 mt-0.5">{task.title}</h3>
            <p className="text-sm text-slate-600 mt-2 whitespace-pre-line leading-relaxed">
              {task.description || 'Aucune description détaillée fournie pour cette tâche.'}
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 p-4 bg-slate-50/80 rounded-xl border border-slate-200/70">
            <div className="flex items-start gap-2.5">
              <IconFolder className="w-4 h-4 text-blue-600 mt-0.5 shrink-0" />
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                  Projet associé
                </p>
                <p className="text-xs font-semibold text-slate-800 mt-0.5">
                  {task.project?.name || '—'}
                </p>
              </div>
            </div>

            <div className="flex items-start gap-2.5">
              <IconUser className="w-4 h-4 text-emerald-600 mt-0.5 shrink-0" />
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                  Employé assigné
                </p>
                <p className="text-xs font-semibold text-slate-800 mt-0.5">
                  {task.assignedTo?.fullName || 'Non assignée'}
                </p>
              </div>
            </div>

            <div className="flex items-start gap-2.5">
              <IconCalendar className="w-4 h-4 text-indigo-600 mt-0.5 shrink-0" />
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                  Date d’échéance
                </p>
                <p
                  className={`text-xs font-semibold mt-0.5 ${
                    task.isOverdue ? 'text-rose-600' : 'text-slate-800'
                  }`}
                >
                  {formatDate(task.dueDate)}
                </p>
              </div>
            </div>

            <div className="flex items-start gap-2.5">
              <IconCalendar className="w-4 h-4 text-slate-400 mt-0.5 shrink-0" />
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                  Créée le
                </p>
                <p className="text-xs font-semibold text-slate-800 mt-0.5">
                  {formatDate(task.createdAt)}
                </p>
              </div>
            </div>
          </div>

          {canChangeStatus && (
            <div className="pt-2">
              <label className="block text-xs font-semibold text-slate-700 mb-2 uppercase tracking-wider">
                Mettre à jour le statut
              </label>
              <div className="grid grid-cols-3 gap-2">
                {[
                  { value: 'NOT_STARTED', label: 'Non commencée' },
                  { value: 'IN_PROGRESS', label: 'En cours' },
                  { value: 'COMPLETED', label: 'Terminée' },
                ].map((st) => (
                  <button
                    key={st.value}
                    type="button"
                    disabled={updating}
                    onClick={() => handleStatusSelect(st.value)}
                    className={`py-2 px-3 rounded-xl text-xs font-semibold border transition-all cursor-pointer ${
                      task.status === st.value
                        ? 'bg-blue-600 text-white border-blue-600 shadow-xs'
                        : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                    }`}
                  >
                    {st.label}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>

        <div className="px-6 py-3 border-t border-slate-100 flex justify-end bg-slate-50/50">
          <button
            onClick={onClose}
            className="px-4 py-2 text-xs font-semibold text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-xl transition-colors cursor-pointer"
          >
            Fermer
          </button>
        </div>
      </div>
    </div>
  );
}
