import React from 'react';
import {
  IconDashboard,
  IconFolder,
  IconTasks,
  IconUsers,
  IconShield,
  IconChart,
  IconClock,
  IconSettings,
  IconLogout,
  IconChevronLeft,
  IconChevronRight,
  IconX,
} from './Icons';
import { useAuth } from '../context/AuthContext';
import { getRoleLabel, getRoleBadgeClass } from '../utils/formatters';

export default function Sidebar({
  currentTab,
  onNavigate,
  collapsed,
  onToggleCollapse,
  mobileOpen,
  onCloseMobile,
}) {
  const { user, logout } = useAuth();

  const allNavItems = [
    { id: 'dashboard', label: 'Tableau de bord', icon: IconDashboard, roles: ['ADMIN', 'PROJECT_MANAGER', 'EMPLOYEE'] },
    { id: 'projects', label: 'Projets', icon: IconFolder, roles: ['ADMIN', 'PROJECT_MANAGER', 'EMPLOYEE'] },
    { id: 'tasks', label: 'Tâches', icon: IconTasks, roles: ['ADMIN', 'PROJECT_MANAGER', 'EMPLOYEE'] },
    { id: 'employees', label: 'Employés', icon: IconUsers, roles: ['ADMIN', 'PROJECT_MANAGER'] },
    { id: 'users', label: 'Utilisateurs', icon: IconShield, roles: ['ADMIN'] },
    { id: 'activity', label: 'Historique', icon: IconClock, roles: ['ADMIN', 'PROJECT_MANAGER', 'EMPLOYEE'] },
    { id: 'statistics', label: 'Statistiques', icon: IconChart, roles: ['ADMIN', 'PROJECT_MANAGER', 'EMPLOYEE'] },
    { id: 'settings', label: 'Paramètres', icon: IconSettings, roles: ['ADMIN', 'PROJECT_MANAGER', 'EMPLOYEE'] },
  ];

  const visibleNavItems = allNavItems.filter((item) => item.roles.includes(user?.role));

  const handleSelect = (tabId) => {
    onNavigate(tabId);
    if (onCloseMobile) onCloseMobile();
  };

  const displayName = user?.fullName || user?.name || 'Utilisateur';

  return (
    <>
      {mobileOpen && (
        <div
          onClick={onCloseMobile}
          className="fixed inset-0 bg-slate-900/40 backdrop-blur-xs z-40 lg:hidden"
        />
      )}

      <aside
        className={`fixed top-0 left-0 h-screen bg-white border-r border-slate-200/90 flex flex-col z-50 transition-all duration-200 shadow-sm ${
          collapsed ? 'lg:w-20' : 'lg:w-64'
        } w-64 ${mobileOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'}`}
      >
        <div className="h-16 flex items-center justify-between px-4 border-b border-slate-100 shrink-0">
          <button
            onClick={() => handleSelect('dashboard')}
            className={`flex items-center gap-3 text-left overflow-hidden cursor-pointer ${
              collapsed ? 'lg:justify-center lg:w-full' : ''
            }`}
          >
            <div className="w-9 h-9 rounded-xl bg-slate-900 flex items-center justify-center text-white font-bold shadow-sm text-base shrink-0">
              P
            </div>
            <div className={`${collapsed ? 'lg:hidden' : ''} min-w-0`}>
              <span className="font-bold text-slate-900 text-base tracking-tight block leading-tight">
                ProjectFlow
              </span>
              <span className="text-[11px] font-medium text-slate-400 block">
                Gestion de projets
              </span>
            </div>
          </button>

          <button
            onClick={onCloseMobile}
            className="lg:hidden p-1.5 text-slate-400 hover:text-slate-700 hover:bg-slate-100 rounded-lg"
            aria-label="Fermer le menu"
          >
            <IconX className="w-5 h-5" />
          </button>

          <button
            onClick={onToggleCollapse}
            title={collapsed ? 'Développer le menu' : 'Réduire le menu'}
            className="hidden lg:flex p-1.5 text-slate-400 hover:text-slate-700 hover:bg-slate-100 rounded-lg transition-colors cursor-pointer"
          >
            {collapsed ? <IconChevronRight className="w-4 h-4" /> : <IconChevronLeft className="w-4 h-4" />}
          </button>
        </div>

        <nav className="flex-1 px-3 py-5 space-y-1 overflow-y-auto">
          {!collapsed && (
            <div className="px-3 mb-2 text-[11px] font-semibold text-slate-400 uppercase tracking-wider">
              Navigation
            </div>
          )}

          {visibleNavItems.map((item) => {
            const Icon = item.icon;
            const isActive = currentTab === item.id;

            return (
              <button
                key={item.id}
                onClick={() => handleSelect(item.id)}
                title={collapsed ? item.label : undefined}
                className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all cursor-pointer ${
                  collapsed ? 'lg:justify-center lg:px-2' : ''
                } ${
                  isActive
                    ? 'bg-blue-50 text-blue-700 font-semibold shadow-2xs ring-1 ring-blue-100'
                    : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                }`}
              >
                <Icon className={`w-5 h-5 shrink-0 ${isActive ? 'text-blue-600' : 'text-slate-400'}`} />
                <span className={`${collapsed ? 'lg:hidden' : ''} truncate`}>{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="p-3 border-t border-slate-100 bg-slate-50/70 shrink-0">
          <div className={`flex items-center gap-3 mb-3 ${collapsed ? 'lg:justify-center' : 'px-1'}`}>
            <div className="w-9 h-9 rounded-full bg-blue-600 text-white font-semibold flex items-center justify-center text-sm shrink-0">
              {displayName.charAt(0).toUpperCase()}
            </div>
            <div className={`flex-1 min-w-0 ${collapsed ? 'lg:hidden' : ''}`}>
              <p className="text-sm font-semibold text-slate-800 truncate">{displayName}</p>
              <span
                className={`inline-block text-[10px] font-semibold px-2 py-0.5 rounded-full border mt-0.5 ${getRoleBadgeClass(
                  user?.role
                )}`}
              >
                {getRoleLabel(user?.role)}
              </span>
            </div>
          </div>

          <button
            onClick={logout}
            title="Déconnexion"
            className={`w-full flex items-center justify-center gap-2 px-3 py-2 text-xs font-semibold text-rose-600 hover:text-rose-700 bg-white hover:bg-rose-50 border border-rose-200/80 rounded-xl transition-colors cursor-pointer ${
              collapsed ? 'lg:px-2' : ''
            }`}
          >
            <IconLogout className="w-4 h-4 shrink-0" />
            <span className={collapsed ? 'lg:hidden' : ''}>Déconnexion</span>
          </button>
        </div>
      </aside>
    </>
  );
}
