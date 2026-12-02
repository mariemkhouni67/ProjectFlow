import React, { useState } from 'react';
import { IconAlertCircle, IconX } from './Icons';

export default function DeleteConfirmModal({ isOpen, onClose, onConfirm, project, isDeleting = false }) {
  const [error, setError] = useState('');

  if (!isOpen || !project) return null;

  const taskCount = project._count?.tasks ?? (project.tasks?.length || 0);
  const hasTasks = taskCount > 0;

  const handleConfirm = async () => {
    if (hasTasks) {
      setError(`Suppression impossible : ce projet possède ${taskCount} tâche(s) associée(s).`);
      return;
    }
    setError('');
    try {
      await onConfirm(project.id);
    } catch (err) {
      setError(err.message || 'Erreur lors de la suppression du projet.');
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-xs animate-in fade-in">
      <div className="bg-white rounded-2xl max-w-md w-full border border-slate-200 shadow-xl overflow-hidden">
        {/* Header */}
        <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between bg-slate-50/50">
          <h2 className="text-lg font-bold text-slate-800">Confirmer la suppression</h2>
          <button
            onClick={onClose}
            className="text-slate-400 hover:text-slate-600 p-1 rounded-lg hover:bg-slate-100 transition-colors"
          >
            <IconX className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="p-6">
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-full bg-red-100 text-red-600 flex items-center justify-center shrink-0">
              <IconAlertCircle className="w-6 h-6" />
            </div>
            <div>
              <p className="text-sm font-semibold text-slate-800">
                Êtes-vous sûr de vouloir supprimer ce projet ?
              </p>
              <p className="text-xs text-slate-500 mt-1">
                Projet : <span className="font-semibold text-slate-700">« {project.name} »</span>
              </p>
            </div>
          </div>

          {hasTasks ? (
            <div className="mt-4 p-3.5 bg-amber-50 border border-amber-200 rounded-lg text-amber-800 text-xs flex items-start gap-2">
              <IconAlertCircle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
              <div>
                <p className="font-semibold">Règle de sécurité active</p>
                <p className="mt-0.5">
                  Ce projet comporte <strong>{taskCount} tâche(s)</strong> associée(s). Conformément aux règles de gestion, un projet ne peut être supprimé que s'il ne contient aucune tâche.
                </p>
              </div>
            </div>
          ) : (
            <p className="text-xs text-slate-500 mt-4 leading-relaxed">
              Cette action est irréversible. Le projet sera définitivement supprimé de la base de données.
            </p>
          )}

          {error && (
            <div className="mt-3 p-3 bg-red-50 border border-red-200 rounded-lg text-red-700 text-xs">
              {error}
            </div>
          )}

          <div className="mt-6 flex items-center justify-end gap-3 pt-3 border-t border-slate-100">
            <button
              type="button"
              onClick={onClose}
              disabled={isDeleting}
              className="px-4 py-2 text-sm font-medium text-slate-600 hover:text-slate-800 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors"
            >
              Annuler
            </button>
            <button
              type="button"
              onClick={handleConfirm}
              disabled={isDeleting || hasTasks}
              className="px-4 py-2 text-sm font-medium text-white bg-red-600 hover:bg-red-700 rounded-lg transition-colors shadow-xs disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
            >
              {isDeleting && (
                <svg className="animate-spin h-4 w-4 text-white" viewBox="0 0 24 24" fill="none">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8H4z"></path>
                </svg>
              )}
              <span>Supprimer définitivement</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
