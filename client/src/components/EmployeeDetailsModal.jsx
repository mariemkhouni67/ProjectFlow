import React from 'react';
import { IconX, IconBriefcase, IconCalendar, IconTasks } from './Icons';
import {
  formatDate,
  getTaskStatusLabel,
  getTaskStatusBadgeClass,
  getPriorityLabel,
  getPriorityBadgeClass,
} from '../utils/formatters';

export default function EmployeeDetailsModal({ isOpen, onClose, employee }) {
  if (!isOpen || !employee) return null;

  const tasks = employee.tasksAssigned || [];
  const stats = employee.taskStats || {};
  const displayName = employee.fullName || 'Employé';

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-xs">
      <div className="bg-white rounded-2xl max-w-2xl w-full border border-slate-200 shadow-xl overflow-hidden max-h-[90vh] flex flex-col">
        <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between bg-slate-50/60 shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-blue-600 text-white font-bold flex items-center justify-center text-sm">
              {displayName.charAt(0).toUpperCase()}
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-900">{displayName}</h2>
              <p className="text-xs text-slate-500">{employee.email}</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="text-slate-400 hover:text-slate-600 p-1 rounded-lg hover:bg-slate-100 transition-colors cursor-pointer"
          >
            <IconX className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 space-y-6 overflow-y-auto">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 p-4 bg-slate-50/80 rounded-xl border border-slate-200/70 text-xs">
            <div className="flex items-start gap-2.5">
              <IconBriefcase className="w-4 h-4 text-blue-600 mt-0.5 shrink-0" />
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                  Poste & Département
                </p>
                <p className="font-semibold text-slate-800 mt-0.5">
                  {employee.employeeProfile?.jobTitle || 'Employé'}
                </p>
                <p className="text-slate-500">
                  {employee.employeeProfile?.department || 'Non renseigné'}
                </p>
              </div>
            </div>

            <div className="flex items-start gap-2.5">
              <IconCalendar className="w-4 h-4 text-indigo-600 mt-0.5 shrink-0" />
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                  Embauche & Statut
                </p>
                <p className="font-semibold text-slate-800 mt-0.5">
                  {formatDate(employee.employeeProfile?.hireDate)}
                </p>
                <span
                  className={`inline-block mt-1 text-[10px] font-semibold px-2 py-0.5 rounded-full border ${
                    employee.isActive
                      ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                      : 'bg-slate-100 text-slate-600 border-slate-200'
                  }`}
                >
                  {employee.isActive ? 'Compte actif' : 'Compte désactivé'}
                </span>
              </div>
            </div>

            <div className="flex items-start gap-2.5">
              <IconTasks className="w-4 h-4 text-amber-600 mt-0.5 shrink-0" />
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                  Charge de travail
                </p>
                <p className="font-semibold text-slate-800 mt-0.5">
                  {stats.totalTasks || 0} tâche(s) assignée(s)
                </p>
                <p className="text-slate-500">
                  {stats.inProgressTasks || 0} en cours · {stats.completedTasks || 0} terminée(s)
                </p>
              </div>
            </div>
          </div>

          <div>
            <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-400 mb-3">
              Tâches assignées ({tasks.length})
            </h3>
            {tasks.length === 0 ? (
              <div className="p-6 text-center bg-slate-50 rounded-xl border border-slate-200/70 text-xs text-slate-500">
                Aucune tâche n’est actuellement assignée à cet employé.
              </div>
            ) : (
              <div className="divide-y divide-slate-100 border border-slate-200/80 rounded-xl overflow-hidden">
                {tasks.map((task) => (
                  <div key={task.id} className="p-3.5 bg-white flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-slate-800 truncate">{task.title}</p>
                      <p className="text-xs text-slate-500 mt-0.5">
                        Projet : <span className="font-medium text-slate-700">{task.project?.name}</span> · Échéance :{' '}
                        {formatDate(task.dueDate)}
                      </p>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <span
                        className={`text-[10px] font-semibold px-2 py-0.5 rounded-full border ${getPriorityBadgeClass(
                          task.priority
                        )}`}
                      >
                        {getPriorityLabel(task.priority)}
                      </span>
                      <span
                        className={`text-[10px] font-semibold px-2 py-0.5 rounded-full border ${getTaskStatusBadgeClass(
                          task.status
                        )}`}
                      >
                        {getTaskStatusLabel(task.status)}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        <div className="px-6 py-3 border-t border-slate-100 flex justify-end bg-slate-50/50 shrink-0">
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
