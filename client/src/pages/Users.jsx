import React, { useState, useEffect, useCallback } from 'react';
import { useAuth } from '../context/AuthContext';
import { userService } from '../services/api';
import UserModal from '../components/UserModal';
import {
  IconPlus,
  IconSearch,
  IconShield,
  IconEdit,
  IconTrash,
  IconAlertCircle,
} from '../components/Icons';
import { formatDate, getRoleLabel, getRoleBadgeClass } from '../utils/formatters';

export default function Users({ onNotify }) {
  const { user: currentUser } = useAuth();
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState('ALL');
  const [statusFilter, setStatusFilter] = useState('ALL');

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingUser, setEditingUser] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  const fetchUsers = useCallback(async () => {
    try {
      setLoading(true);
      setError('');
      const res = await userService.getAll({
        search: search.trim() || undefined,
        role: roleFilter,
        isActive: statusFilter === 'ALL' ? undefined : statusFilter,
      });
      if (res.success) {
        setUsers(res.users || []);
      }
    } catch (err) {
      setError(err.message || 'Erreur lors du chargement des utilisateurs.');
    } finally {
      setLoading(false);
    }
  }, [search, roleFilter, statusFilter]);

  useEffect(() => {
    fetchUsers();
  }, [fetchUsers]);

  const handleSaveUser = async (formData) => {
    setSubmitting(true);
    try {
      if (editingUser) {
        await userService.update(editingUser.id, formData);
        onNotify && onNotify('Compte utilisateur mis à jour.');
      } else {
        await userService.create(formData);
        onNotify && onNotify('Compte utilisateur créé.');
      }
      setIsModalOpen(false);
      setEditingUser(null);
      await fetchUsers();
    } finally {
      setSubmitting(false);
    }
  };

  const handleToggleStatus = async (targetUser) => {
    try {
      await userService.toggleStatus(targetUser.id, !targetUser.isActive);
      onNotify &&
        onNotify(
          !targetUser.isActive
            ? `Compte de ${targetUser.fullName} activé.`
            : `Compte de ${targetUser.fullName} désactivé.`
        );
      await fetchUsers();
    } catch (err) {
      onNotify && onNotify(err.message || 'Impossible de modifier le statut.', 'error');
    }
  };

  const handleDeleteUser = async (targetUser) => {
    if (!window.confirm(`Supprimer définitivement le compte « ${targetUser.fullName} » ?`)) return;
    try {
      await userService.delete(targetUser.id);
      onNotify && onNotify('Compte utilisateur supprimé.');
      await fetchUsers();
    } catch (err) {
      onNotify && onNotify(err.message || 'Impossible de supprimer cet utilisateur.', 'error');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-slate-900 tracking-tight">
            Gestion des utilisateurs et rôles
          </h2>
          <p className="text-xs text-slate-500 mt-1">
            Administrez les comptes, attribuez les rôles et activez ou désactivez les accès.
          </p>
        </div>

        <button
          onClick={() => {
            setEditingUser(null);
            setIsModalOpen(true);
          }}
          className="self-start sm:self-auto inline-flex items-center gap-2 px-4 py-2.5 bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold rounded-xl shadow-xs cursor-pointer"
        >
          <IconPlus className="w-4 h-4" />
          <span>Nouvel utilisateur</span>
        </button>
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
            placeholder="Rechercher par nom ou email..."
            className="w-full pl-9 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 focus:bg-white"
          />
        </div>

        <select
          value={roleFilter}
          onChange={(e) => setRoleFilter(e.target.value)}
          className="w-full md:w-48 px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-700"
        >
          <option value="ALL">Tous les rôles</option>
          <option value="ADMIN">Administrateur</option>
          <option value="PROJECT_MANAGER">Chef de projet</option>
          <option value="EMPLOYEE">Employé</option>
        </select>

        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="w-full md:w-40 px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-700"
        >
          <option value="ALL">Tous les statuts</option>
          <option value="true">Actifs</option>
          <option value="false">Désactivés</option>
        </select>
      </div>

      {loading ? (
        <div className="bg-white rounded-2xl border border-slate-200/80 p-16 text-center text-sm text-slate-400">
          Chargement des utilisateurs...
        </div>
      ) : users.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200/80 p-16 text-center shadow-xs">
          <div className="w-12 h-12 mx-auto rounded-2xl bg-violet-50 text-violet-600 flex items-center justify-center mb-3">
            <IconShield className="w-6 h-6" />
          </div>
          <h3 className="text-base font-semibold text-slate-800">Aucun utilisateur trouvé</h3>
        </div>
      ) : (
        <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-100 bg-slate-50/70 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                  <th className="py-3 px-5">Utilisateur</th>
                  <th className="py-3 px-4">Rôle</th>
                  <th className="py-3 px-4">Statut</th>
                  <th className="py-3 px-4">Activité</th>
                  <th className="py-3 px-4">Créé le</th>
                  <th className="py-3 px-5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs">
                {users.map((u) => {
                  const isSelf = u.id === currentUser?.id;
                  return (
                    <tr key={u.id} className="hover:bg-slate-50/70 transition-colors">
                      <td className="py-3.5 px-5">
                        <div className="flex items-center gap-3">
                          <div className="w-8 h-8 rounded-full bg-slate-900 text-white font-bold flex items-center justify-center text-xs shrink-0">
                            {u.fullName.charAt(0).toUpperCase()}
                          </div>
                          <div>
                            <p className="font-semibold text-slate-900">
                              {u.fullName} {isSelf && <span className="text-[10px] text-blue-600">(Vous)</span>}
                            </p>
                            <p className="text-slate-400">{u.email}</p>
                          </div>
                        </div>
                      </td>
                      <td className="py-3.5 px-4">
                        <span
                          className={`inline-block text-[11px] font-semibold px-2.5 py-0.5 rounded-full border ${getRoleBadgeClass(
                            u.role
                          )}`}
                        >
                          {getRoleLabel(u.role)}
                        </span>
                      </td>
                      <td className="py-3.5 px-4">
                        <button
                          onClick={() => !isSelf && handleToggleStatus(u)}
                          disabled={isSelf}
                          title={isSelf ? 'Votre propre compte reste actif' : 'Cliquer pour basculer'}
                          className={`text-[11px] font-semibold px-2.5 py-0.5 rounded-full border transition-colors ${
                            u.isActive
                              ? 'bg-emerald-50 text-emerald-700 border-emerald-200 hover:bg-emerald-100'
                              : 'bg-slate-100 text-slate-600 border-slate-200 hover:bg-slate-200'
                          } ${isSelf ? 'opacity-70 cursor-not-allowed' : 'cursor-pointer'}`}
                        >
                          {u.isActive ? 'Actif' : 'Désactivé'}
                        </button>
                      </td>
                      <td className="py-3.5 px-4 text-slate-600">
                        {u.role === 'PROJECT_MANAGER'
                          ? `${u._count?.projectsManaged || 0} projet(s)`
                          : u.role === 'EMPLOYEE'
                          ? `${u._count?.tasksAssigned || 0} tâche(s)`
                          : 'Administration'}
                      </td>
                      <td className="py-3.5 px-4 text-slate-500">{formatDate(u.createdAt)}</td>
                      <td className="py-3.5 px-5 text-right">
                        <div className="inline-flex items-center gap-1">
                          <button
                            onClick={() => {
                              setEditingUser(u);
                              setIsModalOpen(true);
                            }}
                            title="Modifier"
                            className="p-1.5 text-slate-400 hover:text-amber-600 hover:bg-amber-50 rounded-lg cursor-pointer"
                          >
                            <IconEdit className="w-4 h-4" />
                          </button>
                          {!isSelf && (
                            <button
                              onClick={() => handleDeleteUser(u)}
                              title="Supprimer"
                              className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg cursor-pointer"
                            >
                              <IconTrash className="w-4 h-4" />
                            </button>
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

      <UserModal
        isOpen={isModalOpen}
        onClose={() => {
          setIsModalOpen(false);
          setEditingUser(null);
        }}
        onSave={handleSaveUser}
        user={editingUser}
        currentUserId={currentUser?.id}
        isSubmitting={submitting}
      />
    </div>
  );
}
