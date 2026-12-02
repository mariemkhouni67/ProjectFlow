import React, { useState, useEffect, useCallback } from 'react';
import { useAuth } from '../context/AuthContext';
import { employeeService } from '../services/api';
import EmployeeModal from '../components/EmployeeModal';
import EmployeeDetailsModal from '../components/EmployeeDetailsModal';
import {
  IconPlus,
  IconSearch,
  IconUsers,
  IconEdit,
  IconTrash,
  IconEye,
  IconAlertCircle,
} from '../components/Icons';

export default function Employees({ onNotify }) {
  const { user } = useAuth();
  const isAdmin = user?.role === 'ADMIN';

  const [employees, setEmployees] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [search, setSearch] = useState('');
  const [departmentFilter, setDepartmentFilter] = useState('ALL');
  const [statusFilter, setStatusFilter] = useState('ALL');

  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingEmployee, setEditingEmployee] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [detailsEmployee, setDetailsEmployee] = useState(null);

  const fetchEmployees = useCallback(async () => {
    try {
      setLoading(true);
      setError('');
      const res = await employeeService.getAll({
        search: search.trim() || undefined,
        department: departmentFilter,
        isActive: statusFilter === 'ALL' ? undefined : statusFilter,
      });
      if (res.success) {
        setEmployees(res.employees || []);
      }
    } catch (err) {
      setError(err.message || 'Erreur lors du chargement des employés.');
    } finally {
      setLoading(false);
    }
  }, [search, departmentFilter, statusFilter]);

  useEffect(() => {
    fetchEmployees();
  }, [fetchEmployees]);

  const departments = Array.from(
    new Set(employees.map((e) => e.employeeProfile?.department).filter(Boolean))
  );

  const handleSaveEmployee = async (formData) => {
    setSubmitting(true);
    try {
      if (editingEmployee) {
        await employeeService.update(editingEmployee.id, formData);
        onNotify && onNotify('Employé mis à jour avec succès.');
      } else {
        await employeeService.create(formData);
        onNotify && onNotify('Employé ajouté avec succès.');
      }
      setIsFormOpen(false);
      setEditingEmployee(null);
      await fetchEmployees();
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteEmployee = async (emp) => {
    if (emp.taskStats?.inProgressTasks > 0) {
      onNotify &&
        onNotify(
          `Suppression impossible : ${emp.fullName} possède ${emp.taskStats.inProgressTasks} tâche(s) en cours.`,
          'error'
        );
      return;
    }

    if (!window.confirm(`Supprimer définitivement l’employé « ${emp.fullName} » ?`)) return;

    try {
      await employeeService.delete(emp.id);
      onNotify && onNotify('Employé supprimé avec succès.');
      await fetchEmployees();
    } catch (err) {
      onNotify && onNotify(err.message || 'Impossible de supprimer cet employé.', 'error');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-slate-900 tracking-tight">Gestion des employés</h2>
          <p className="text-xs text-slate-500 mt-1">
            Annuaire de l’équipe, charge de tâches assignées et gestion administrative des fiches employés.
          </p>
        </div>

        {isAdmin && (
          <button
            onClick={() => {
              setEditingEmployee(null);
              setIsFormOpen(true);
            }}
            className="self-start sm:self-auto inline-flex items-center gap-2 px-4 py-2.5 bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold rounded-xl shadow-xs cursor-pointer"
          >
            <IconPlus className="w-4 h-4" />
            <span>Ajouter un employé</span>
          </button>
        )}
      </div>

      {error && (
        <div className="p-4 bg-rose-50 border border-rose-200 text-rose-700 rounded-xl flex items-center gap-3 text-xs font-medium">
          <IconAlertCircle className="w-5 h-5 text-rose-500 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-xs flex flex-col md:flex-row items-center gap-3">
        <div className="relative flex-1 w-full">
          <IconSearch className="w-4 h-4 text-slate-400 absolute left-3.5 top-2.5" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Rechercher par nom, email, poste ou département..."
            className="w-full pl-9 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 focus:bg-white"
          />
        </div>

        <select
          value={departmentFilter}
          onChange={(e) => setDepartmentFilter(e.target.value)}
          className="w-full md:w-48 px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-700"
        >
          <option value="ALL">Tous les départements</option>
          {departments.map((dept) => (
            <option key={dept} value={dept}>
              {dept}
            </option>
          ))}
        </select>

        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="w-full md:w-40 px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-700"
        >
          <option value="ALL">Tous les statuts</option>
          <option value="true">Actifs uniquement</option>
          <option value="false">Désactivés</option>
        </select>
      </div>

      {loading ? (
        <div className="bg-white rounded-2xl border border-slate-200/80 p-16 text-center text-sm text-slate-400">
          Chargement des employés...
        </div>
      ) : employees.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200/80 p-16 text-center shadow-xs">
          <div className="w-12 h-12 mx-auto rounded-2xl bg-blue-50 text-blue-600 flex items-center justify-center mb-3">
            <IconUsers className="w-6 h-6" />
          </div>
          <h3 className="text-base font-semibold text-slate-800">Aucun employé trouvé</h3>
          <p className="text-xs text-slate-500 max-w-sm mx-auto mt-1">
            Aucun employé ne correspond aux critères sélectionnés.
          </p>
        </div>
      ) : (
        <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-100 bg-slate-50/70 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                  <th className="py-3 px-5">Employé</th>
                  <th className="py-3 px-4">Poste & Département</th>
                  <th className="py-3 px-4">Statut compte</th>
                  <th className="py-3 px-4">En cours</th>
                  <th className="py-3 px-4">Terminées</th>
                  <th className="py-3 px-4">Total tâches</th>
                  <th className="py-3 px-5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs">
                {employees.map((emp) => {
                  const stats = emp.taskStats || {};
                  const hasInProgress = (stats.inProgressTasks || 0) > 0;

                  return (
                    <tr
                      key={emp.id}
                      onClick={() => setDetailsEmployee(emp)}
                      className="hover:bg-slate-50/70 transition-colors cursor-pointer"
                    >
                      <td className="py-3.5 px-5">
                        <div className="flex items-center gap-3">
                          <div className="w-8 h-8 rounded-full bg-blue-100 text-blue-700 font-bold flex items-center justify-center text-xs shrink-0">
                            {emp.fullName.charAt(0).toUpperCase()}
                          </div>
                          <div className="min-w-0">
                            <p className="font-semibold text-slate-900 truncate">{emp.fullName}</p>
                            <p className="text-slate-400 truncate">{emp.email}</p>
                          </div>
                        </div>
                      </td>
                      <td className="py-3.5 px-4">
                        <p className="font-medium text-slate-800">
                          {emp.employeeProfile?.jobTitle || 'Employé'}
                        </p>
                        <p className="text-slate-400">
                          {emp.employeeProfile?.department || 'Non renseigné'}
                        </p>
                      </td>
                      <td className="py-3.5 px-4">
                        <span
                          className={`inline-block text-[11px] font-semibold px-2.5 py-0.5 rounded-full border ${
                            emp.isActive
                              ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                              : 'bg-slate-100 text-slate-600 border-slate-200'
                          }`}
                        >
                          {emp.isActive ? 'Actif' : 'Désactivé'}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 font-semibold text-blue-600 tabular-nums">
                        {stats.inProgressTasks || 0}
                      </td>
                      <td className="py-3.5 px-4 font-semibold text-emerald-600 tabular-nums">
                        {stats.completedTasks || 0}
                      </td>
                      <td className="py-3.5 px-4 font-semibold text-slate-800 tabular-nums">
                        {stats.totalTasks || 0}
                      </td>
                      <td className="py-3.5 px-5 text-right" onClick={(e) => e.stopPropagation()}>
                        <div className="inline-flex items-center gap-1">
                          <button
                            onClick={() => setDetailsEmployee(emp)}
                            title="Voir la fiche et les tâches"
                            className="p-1.5 text-slate-400 hover:text-blue-600 hover:bg-blue-50 rounded-lg cursor-pointer"
                          >
                            <IconEye className="w-4 h-4" />
                          </button>
                          {isAdmin && (
                            <>
                              <button
                                onClick={() => {
                                  setEditingEmployee(emp);
                                  setIsFormOpen(true);
                                }}
                                title="Modifier"
                                className="p-1.5 text-slate-400 hover:text-amber-600 hover:bg-amber-50 rounded-lg cursor-pointer"
                              >
                                <IconEdit className="w-4 h-4" />
                              </button>
                              <button
                                onClick={() => handleDeleteEmployee(emp)}
                                title={
                                  hasInProgress
                                    ? 'Suppression bloquée : tâches en cours'
                                    : 'Supprimer l’employé'
                                }
                                className={`p-1.5 rounded-lg cursor-pointer ${
                                  hasInProgress
                                    ? 'text-slate-300 hover:text-rose-400 hover:bg-rose-50'
                                    : 'text-slate-400 hover:text-rose-600 hover:bg-rose-50'
                                }`}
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
      )}

      <EmployeeModal
        isOpen={isFormOpen}
        onClose={() => {
          setIsFormOpen(false);
          setEditingEmployee(null);
        }}
        onSave={handleSaveEmployee}
        employee={editingEmployee}
        isSubmitting={submitting}
      />

      <EmployeeDetailsModal
        isOpen={!!detailsEmployee}
        onClose={() => setDetailsEmployee(null)}
        employee={detailsEmployee}
      />
    </div>
  );
}
