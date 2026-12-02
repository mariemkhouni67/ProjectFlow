import React, { useState, useEffect } from 'react';
import { IconX, IconAlertCircle, IconCalendar } from './Icons';
import { formatDate, toDateInputValue } from '../utils/formatters';

export default function TaskModal({
  isOpen,
  onClose,
  onSave,
  task = null,
  projects = [],
  employees = [],
  defaultProjectId = null,
  isSubmitting = false,
}) {
  const [formData, setFormData] = useState({
    title: '',
    description: '',
    projectId: '',
    assignedToId: '',
    status: 'NOT_STARTED',
    priority: 'MEDIUM',
    dueDate: '',
  });
  const [error, setError] = useState('');

  useEffect(() => {
    if (!isOpen) return;

    if (task) {
      setFormData({
        title: task.title || '',
        description: task.description || '',
        projectId: String(task.projectId || ''),
        assignedToId: task.assignedToId ? String(task.assignedToId) : '',
        status: task.status || 'NOT_STARTED',
        priority: task.priority || 'MEDIUM',
        dueDate: toDateInputValue(task.dueDate),
      });
    } else {
      const initialProjectId = defaultProjectId
        ? String(defaultProjectId)
        : projects[0]?.id
        ? String(projects[0].id)
        : '';
      const initialProject = projects.find((p) => String(p.id) === initialProjectId);
      const todayStr = new Date().toISOString().split('T')[0];
      let suggestedDue = todayStr;
      if (initialProject) {
        const startStr = toDateInputValue(initialProject.startDate);
        const endStr = toDateInputValue(initialProject.endDate);
        if (todayStr < startStr) suggestedDue = startStr;
        else if (todayStr > endStr) suggestedDue = endStr;
      }

      setFormData({
        title: '',
        description: '',
        projectId: initialProjectId,
        assignedToId: '',
        status: 'NOT_STARTED',
        priority: 'MEDIUM',
        dueDate: suggestedDue,
      });
    }
    setError('');
  }, [task, isOpen, projects, defaultProjectId]);

  if (!isOpen) return null;

  const selectedProject = projects.find((p) => String(p.id) === String(formData.projectId));
  const minDate = selectedProject ? toDateInputValue(selectedProject.startDate) : '';
  const maxDate = selectedProject ? toDateInputValue(selectedProject.endDate) : '';

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
    if (error) setError('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (!formData.title.trim()) {
      setError('Le titre de la tâche est obligatoire.');
      return;
    }

    if (!formData.projectId) {
      setError('Veuillez sélectionner le projet associé.');
      return;
    }

    if (!formData.dueDate) {
      setError('La date d’échéance est obligatoire.');
      return;
    }

    if (selectedProject) {
      if (formData.dueDate < minDate || formData.dueDate > maxDate) {
        setError(
          `La date d’échéance doit être comprise entre le ${formatDate(
            selectedProject.startDate
          )} et le ${formatDate(selectedProject.endDate)}.`
        );
        return;
      }
    }

    try {
      await onSave({
        title: formData.title.trim(),
        description: formData.description.trim(),
        projectId: Number(formData.projectId),
        assignedToId: formData.assignedToId ? Number(formData.assignedToId) : null,
        status: formData.status,
        priority: formData.priority,
        dueDate: formData.dueDate,
      });
    } catch (err) {
      setError(err.message || 'Erreur lors de l’enregistrement de la tâche.');
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-xs">
      <div className="bg-white rounded-2xl max-w-xl w-full border border-slate-200 shadow-xl overflow-hidden max-h-[90vh] flex flex-col">
        <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between bg-slate-50/60 shrink-0">
          <h2 className="text-base font-bold text-slate-900">
            {task ? 'Modifier la tâche' : 'Créer une nouvelle tâche'}
          </h2>
          <button
            onClick={onClose}
            className="text-slate-400 hover:text-slate-600 p-1 rounded-lg hover:bg-slate-100 transition-colors cursor-pointer"
          >
            <IconX className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4 overflow-y-auto">
          {error && (
            <div className="p-3 bg-rose-50 border border-rose-200 text-rose-700 text-xs font-medium rounded-xl flex items-start gap-2">
              <IconAlertCircle className="w-4 h-4 shrink-0 text-rose-500 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5 uppercase tracking-wider">
              Titre de la tâche <span className="text-rose-500">*</span>
            </label>
            <input
              type="text"
              name="title"
              value={formData.title}
              onChange={handleChange}
              placeholder="Ex : Configurer les endpoints REST des tâches"
              required
              className="w-full px-3.5 py-2.5 bg-white border border-slate-300 rounded-xl text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5 uppercase tracking-wider">
              Description
            </label>
            <textarea
              name="description"
              value={formData.description}
              onChange={handleChange}
              rows={3}
              placeholder="Détails techniques et critères de validation..."
              className="w-full px-3.5 py-2.5 bg-white border border-slate-300 rounded-xl text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5 uppercase tracking-wider">
                Projet associé <span className="text-rose-500">*</span>
              </label>
              <select
                name="projectId"
                value={formData.projectId}
                onChange={handleChange}
                required
                className="w-full px-3.5 py-2.5 bg-white border border-slate-300 rounded-xl text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all"
              >
                <option value="">Sélectionner un projet</option>
                {projects.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5 uppercase tracking-wider">
                Employé assigné (optionnel)
              </label>
              <select
                name="assignedToId"
                value={formData.assignedToId}
                onChange={handleChange}
                className="w-full px-3.5 py-2.5 bg-white border border-slate-300 rounded-xl text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all"
              >
                <option value="">Non assignée</option>
                {employees.map((emp) => (
                  <option key={emp.id} value={emp.id}>
                    {emp.fullName} ({emp.employeeProfile?.jobTitle || 'Employé'})
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5 uppercase tracking-wider">
                Statut <span className="text-rose-500">*</span>
              </label>
              <select
                name="status"
                value={formData.status}
                onChange={handleChange}
                className="w-full px-3.5 py-2.5 bg-white border border-slate-300 rounded-xl text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all"
              >
                <option value="NOT_STARTED">Non commencée</option>
                <option value="IN_PROGRESS">En cours</option>
                <option value="COMPLETED">Terminée</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5 uppercase tracking-wider">
                Priorité <span className="text-rose-500">*</span>
              </label>
              <select
                name="priority"
                value={formData.priority}
                onChange={handleChange}
                className="w-full px-3.5 py-2.5 bg-white border border-slate-300 rounded-xl text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all"
              >
                <option value="LOW">Faible</option>
                <option value="MEDIUM">Moyenne</option>
                <option value="HIGH">Haute</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5 uppercase tracking-wider">
                Échéance <span className="text-rose-500">*</span>
              </label>
              <input
                type="date"
                name="dueDate"
                value={formData.dueDate}
                min={minDate}
                max={maxDate}
                onChange={handleChange}
                required
                className="w-full px-3.5 py-2.5 bg-white border border-slate-300 rounded-xl text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all"
              />
            </div>
          </div>

          {selectedProject && (
            <div className="p-3 bg-slate-50 border border-slate-200/80 rounded-xl flex items-center gap-2 text-xs text-slate-600">
              <IconCalendar className="w-4 h-4 text-blue-600 shrink-0" />
              <span>
                Période du projet : <strong>{formatDate(selectedProject.startDate)}</strong> au{' '}
                <strong>{formatDate(selectedProject.endDate)}</strong>
              </span>
            </div>
          )}

          <div className="pt-4 border-t border-slate-100 flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              disabled={isSubmitting}
              className="px-4 py-2 text-xs font-semibold text-slate-600 hover:text-slate-800 bg-slate-100 hover:bg-slate-200 rounded-xl transition-colors cursor-pointer"
            >
              Annuler
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="px-5 py-2 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-xl transition-colors shadow-xs disabled:opacity-50 cursor-pointer"
            >
              {isSubmitting ? 'Enregistrement...' : task ? 'Mettre à jour' : 'Créer la tâche'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
