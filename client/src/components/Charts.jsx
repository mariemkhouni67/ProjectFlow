import React from 'react';
import { getProjectStatusBadgeClass, getProjectStatusLabel } from '../utils/formatters';

const STATUS_COLORS = {
  NOT_STARTED: '#94a3b8',
  IN_PROGRESS: '#2563eb',
  COMPLETED: '#10b981',
  'Non commencée': '#94a3b8',
  'En cours': '#2563eb',
  'Terminée': '#10b981',
  'Non commencé': '#94a3b8',
  'Terminé': '#10b981',
};

const PRIORITY_BAR_STYLES = {
  HIGH: { bar: 'bg-rose-500', track: 'bg-rose-50', text: 'text-rose-700', label: 'Haute' },
  MEDIUM: { bar: 'bg-amber-500', track: 'bg-amber-50', text: 'text-amber-700', label: 'Moyenne' },
  LOW: { bar: 'bg-slate-400', track: 'bg-slate-100', text: 'text-slate-600', label: 'Faible' },
  Haute: { bar: 'bg-rose-500', track: 'bg-rose-50', text: 'text-rose-700', label: 'Haute' },
  Moyenne: { bar: 'bg-amber-500', track: 'bg-amber-50', text: 'text-amber-700', label: 'Moyenne' },
  Faible: { bar: 'bg-slate-400', track: 'bg-slate-100', text: 'text-slate-600', label: 'Faible' },
};

export function DonutChart({ title, subtitle, items = [], centerLabel = 'Total' }) {
  const total = items.reduce((acc, item) => acc + (item.count || 0), 0);
  const radius = 56;
  const circumference = 2 * Math.PI * radius;

  let cumulativeOffset = 0;
  const segments = items.map((item) => {
    const ratio = total > 0 ? item.count / total : 0;
    const length = ratio * circumference;
    const colorKey = item.key || item.label;
    const segment = {
      ...item,
      color: STATUS_COLORS[colorKey] || '#3b82f6',
      dashArray: `${length} ${circumference - length}`,
      dashOffset: -cumulativeOffset,
      percentage: total > 0 ? Math.round(ratio * 100) : 0,
    };
    cumulativeOffset += length;
    return segment;
  });

  return (
    <div className="bg-white rounded-2xl border border-slate-200/80 p-6 shadow-xs flex flex-col justify-between">
      <div>
        <h3 className="text-sm font-bold text-slate-900">{title}</h3>
        {subtitle && <p className="text-xs text-slate-500 mt-0.5">{subtitle}</p>}
      </div>

      {total === 0 ? (
        <div className="py-12 text-center text-xs text-slate-400">
          Aucune donnée disponible pour ce graphique.
        </div>
      ) : (
        <div className="mt-5 flex flex-col sm:flex-row items-center gap-6">
          <div className="relative w-36 h-36 shrink-0 flex items-center justify-center">
            <svg viewBox="0 0 140 140" className="w-full h-full -rotate-90">
              <circle cx="70" cy="70" r={radius} fill="none" stroke="#f1f5f9" strokeWidth="16" />
              {segments.map(
                (seg) =>
                  seg.count > 0 && (
                    <circle
                      key={seg.label}
                      cx="70"
                      cy="70"
                      r={radius}
                      fill="none"
                      stroke={seg.color}
                      strokeWidth="16"
                      strokeDasharray={seg.dashArray}
                      strokeDashoffset={seg.dashOffset}
                      strokeLinecap="butt"
                      className="transition-all duration-500"
                    />
                  )
              )}
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
              <span className="text-2xl font-bold text-slate-900 tabular-nums">{total}</span>
              <span className="text-[11px] font-medium text-slate-400">{centerLabel}</span>
            </div>
          </div>

          <div className="flex-1 w-full space-y-2.5">
            {segments.map((seg) => (
              <div key={seg.label} className="flex items-center justify-between text-xs">
                <div className="flex items-center gap-2">
                  <span
                    className="w-2.5 h-2.5 rounded-full shrink-0"
                    style={{ backgroundColor: seg.color }}
                  />
                  <span className="font-medium text-slate-700">{seg.label}</span>
                </div>
                <div className="flex items-center gap-2 tabular-nums">
                  <span className="font-semibold text-slate-900">{seg.count}</span>
                  <span className="text-slate-400 w-9 text-right">{seg.percentage}%</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

export function PriorityBarChart({ title, subtitle, items = [] }) {
  const total = items.reduce((acc, item) => acc + (item.count || 0), 0);

  return (
    <div className="bg-white rounded-2xl border border-slate-200/80 p-6 shadow-xs flex flex-col justify-between">
      <div>
        <h3 className="text-sm font-bold text-slate-900">{title}</h3>
        {subtitle && <p className="text-xs text-slate-500 mt-0.5">{subtitle}</p>}
      </div>

      {total === 0 ? (
        <div className="py-12 text-center text-xs text-slate-400">
          Aucune tâche enregistrée pour le moment.
        </div>
      ) : (
        <div className="mt-5 space-y-4">
          {items.map((item) => {
            const pct = total > 0 ? Math.round((item.count / total) * 100) : 0;
            const style =
              PRIORITY_BAR_STYLES[item.key || item.label] || PRIORITY_BAR_STYLES.LOW;
            return (
              <div key={item.label} className="space-y-1.5">
                <div className="flex items-center justify-between text-xs">
                  <span className={`font-semibold ${style.text}`}>
                    Priorité {style.label.toLowerCase()}
                  </span>
                  <span className="font-semibold text-slate-700 tabular-nums">
                    {item.count} tâche{item.count > 1 ? 's' : ''} ({pct}%)
                  </span>
                </div>
                <div className={`w-full h-2.5 rounded-full overflow-hidden ${style.track}`}>
                  <div
                    className={`h-full rounded-full transition-all duration-500 ${style.bar}`}
                    style={{ width: `${pct}%` }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

export function ProjectProgressList({ projects = [], onSelectProject }) {
  return (
    <div className="bg-white rounded-2xl border border-slate-200/80 p-6 shadow-xs">
      <div className="mb-4">
        <h3 className="text-sm font-bold text-slate-900">Progression des projets</h3>
        <p className="text-xs text-slate-500 mt-0.5">
          Avancement calculé en direct à partir des tâches terminées
        </p>
      </div>

      {projects.length === 0 ? (
        <div className="py-8 text-center text-xs text-slate-400">Aucun projet à afficher.</div>
      ) : (
        <div className="space-y-4">
          {projects.map((project) => (
            <div
              key={project.id}
              onClick={() => onSelectProject && onSelectProject(project)}
              className={`space-y-1.5 ${onSelectProject ? 'cursor-pointer group' : ''}`}
            >
              <div className="flex items-center justify-between gap-2 text-xs">
                <div className="flex items-center gap-2 min-w-0">
                  <span className="font-semibold text-slate-800 truncate group-hover:text-blue-600 transition-colors">
                    {project.name}
                  </span>
                  <span
                    className={`text-[10px] font-semibold px-2 py-0.5 rounded-full border shrink-0 ${getProjectStatusBadgeClass(
                      project.status
                    )}`}
                  >
                    {getProjectStatusLabel(project.status)}
                  </span>
                </div>
                <span className="text-slate-600 font-semibold tabular-nums shrink-0">
                  {project.progress}% ({project.completedTasks}/{project.totalTasks})
                </span>
              </div>
              <div className="w-full h-2 rounded-full bg-slate-100 overflow-hidden">
                <div
                  className={`h-full rounded-full transition-all duration-500 ${
                    project.status === 'COMPLETED'
                      ? 'bg-emerald-500'
                      : project.status === 'IN_PROGRESS'
                      ? 'bg-blue-600'
                      : 'bg-slate-300'
                  }`}
                  style={{ width: `${project.progress}%` }}
                />
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
