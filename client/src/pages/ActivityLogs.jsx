import React, { useState, useEffect, useCallback } from 'react';
import { activityLogService } from '../services/api';
import { IconClock, IconSearch, IconAlertCircle, IconFilter } from '../components/Icons';
import {
  formatDateTime,
  getActivityActionLabel,
  getActivityActionBadgeClass,
  getEntityTypeLabel,
  getRoleLabel,
} from '../utils/formatters';

function formatValuesSummary(values) {
  if (!values || typeof values !== 'object') return null;
  const entries = Object.entries(values);
  if (entries.length === 0) return null;
  return entries
    .map(([k, v]) => `${k}: ${v === null || v === undefined ? '—' : String(v)}`)
    .join(' · ');
}

export default function ActivityLogs() {
  const [logs, setLogs] = useState([]);
  const [actors, setActors] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Filters
  const [search, setSearch] = useState('');
  const [actorId, setActorId] = useState('ALL');
  const [action, setAction] = useState('ALL');
  const [entityType, setEntityType] = useState('ALL');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');

  const fetchLogs = useCallback(async () => {
    try {
      setLoading(true);
      setError('');
      const res = await activityLogService.getAll({
        search: search.trim() || undefined,
        actorId,
        action,
        entityType,
        startDate: startDate || undefined,
        endDate: endDate || undefined,
        limit: 150,
      });
      if (res.success) {
        setLogs(res.logs || []);
        setActors(res.actors || []);
      }
    } catch (err) {
      setError(err.message || 'Impossible de charger l’historique d’activité.');
    } finally {
      setLoading(false);
    }
  }, [search, actorId, action, entityType, startDate, endDate]);

  useEffect(() => {
    fetchLogs();
  }, [fetchLogs]);

  const handleReset = () => {
    setSearch('');
    setActorId('ALL');
    setAction('ALL');
    setEntityType('ALL');
    setStartDate('');
    setEndDate('');
  };

  const hasFilters =
    search || actorId !== 'ALL' || action !== 'ALL' || entityType !== 'ALL' || startDate || endDate;

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-slate-900 tracking-tight">Historique d’activité</h2>
        <p className="text-xs text-slate-500 mt-1">
          Journal d’audit immuable des actions métier et événements d’authentification enregistrés automatiquement.
        </p>
      </div>

      {error && (
        <div className="p-4 bg-rose-50 border border-rose-200 text-rose-700 rounded-xl flex items-center gap-3 text-xs font-medium">
          <IconAlertCircle className="w-5 h-5 text-rose-500 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Filters */}
      <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-xs space-y-3">
        <div className="relative">
          <IconSearch className="w-4 h-4 text-slate-400 absolute left-3.5 top-2.5" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Rechercher dans les descriptions ou par utilisateur..."
            className="w-full pl-9 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 focus:bg-white"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-2.5 pt-2 border-t border-slate-100 items-center">
          <select
            value={actorId}
            onChange={(e) => setActorId(e.target.value)}
            aria-label="Filtrer par utilisateur"
            className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-700"
          >
            <option value="ALL">Tous les utilisateurs</option>
            {actors.map((a) => (
              <option key={a.id} value={a.id}>
                {a.fullName} ({getRoleLabel(a.role)})
              </option>
            ))}
          </select>

          <select
            value={action}
            onChange={(e) => setAction(e.target.value)}
            aria-label="Filtrer par action"
            className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-700"
          >
            <option value="ALL">Toutes les actions</option>
            <option value="CREATE">Création</option>
            <option value="UPDATE">Modification</option>
            <option value="DELETE">Suppression</option>
            <option value="ASSIGN">Assignation</option>
            <option value="STATUS_CHANGE">Statut modifié</option>
            <option value="LOGIN">Connexion</option>
            <option value="LOGOUT">Déconnexion</option>
          </select>

          <select
            value={entityType}
            onChange={(e) => setEntityType(e.target.value)}
            aria-label="Filtrer par entité"
            className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-700"
          >
            <option value="ALL">Toutes les entités</option>
            <option value="PROJECT">Projet</option>
            <option value="TASK">Tâche</option>
            <option value="EMPLOYEE">Employé</option>
            <option value="USER">Utilisateur</option>
            <option value="AUTH">Authentification</option>
          </select>

          <input
            type="date"
            value={startDate}
            onChange={(e) => setStartDate(e.target.value)}
            title="Date de début"
            className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-700"
          />

          <input
            type="date"
            value={endDate}
            onChange={(e) => setEndDate(e.target.value)}
            title="Date de fin"
            className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-700"
          />

          <div className="flex items-center justify-end">
            {hasFilters ? (
              <button
                onClick={handleReset}
                className="text-xs font-semibold text-blue-600 hover:underline cursor-pointer"
              >
                Réinitialiser
              </button>
            ) : (
              <span className="text-[11px] text-slate-400 tabular-nums">
                {logs.length} entrée(s)
              </span>
            )}
          </div>
        </div>
      </div>

      {/* Table */}
      {loading ? (
        <div className="bg-white rounded-2xl border border-slate-200/80 p-16 text-center text-sm text-slate-400">
          Chargement de l’historique...
        </div>
      ) : logs.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200/80 p-16 text-center shadow-xs">
          <div className="w-12 h-12 mx-auto rounded-2xl bg-slate-100 text-slate-500 flex items-center justify-center mb-3">
            <IconClock className="w-6 h-6" />
          </div>
          <h3 className="text-base font-semibold text-slate-800">Aucune activité trouvée</h3>
          <p className="text-xs text-slate-500 max-w-sm mx-auto mt-1 mb-4">
            Aucune entrée ne correspond aux critères sélectionnés.
          </p>
          {hasFilters && (
            <button
              onClick={handleReset}
              className="inline-flex items-center gap-1.5 px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold rounded-xl cursor-pointer"
            >
              <IconFilter className="w-4 h-4" />
              <span>Réinitialiser les filtres</span>
            </button>
          )}
        </div>
      ) : (
        <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-slate-100 bg-slate-50/70 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                  <th className="py-3 px-5">Date & Heure</th>
                  <th className="py-3 px-4">Acteur</th>
                  <th className="py-3 px-4">Action</th>
                  <th className="py-3 px-4">Entité</th>
                  <th className="py-3 px-5">Détails</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {logs.map((log) => {
                  const oldStr = formatValuesSummary(log.oldValues);
                  const newStr = formatValuesSummary(log.newValues);

                  return (
                    <tr key={log.id} className="hover:bg-slate-50/60 transition-colors align-top">
                      <td className="py-3.5 px-5 whitespace-nowrap text-slate-500 tabular-nums">
                        {formatDateTime(log.createdAt)}
                      </td>
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <p className="font-semibold text-slate-800">{log.actorName}</p>
                        {log.actor?.role && (
                          <p className="text-[11px] text-slate-400">{getRoleLabel(log.actor.role)}</p>
                        )}
                      </td>
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <span
                          className={`inline-block text-[11px] font-semibold px-2.5 py-0.5 rounded-full border ${getActivityActionBadgeClass(
                            log.action
                          )}`}
                        >
                          {getActivityActionLabel(log.action)}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 whitespace-nowrap text-slate-600 font-medium">
                        {getEntityTypeLabel(log.entityType)}
                        {log.entityId ? ` #${log.entityId}` : ''}
                      </td>
                      <td className="py-3.5 px-5">
                        <p className="font-medium text-slate-800">{log.description}</p>
                        {(oldStr || newStr) && (
                          <div className="mt-1.5 space-y-0.5 text-[11px] text-slate-500 font-mono bg-slate-50 border border-slate-200/70 rounded-lg px-2.5 py-1.5">
                            {oldStr && (
                              <p className="truncate">
                                <span className="text-rose-600 font-semibold">Avant :</span> {oldStr}
                              </p>
                            )}
                            {newStr && (
                              <p className="truncate">
                                <span className="text-emerald-600 font-semibold">Après :</span> {newStr}
                              </p>
                            )}
                          </div>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
