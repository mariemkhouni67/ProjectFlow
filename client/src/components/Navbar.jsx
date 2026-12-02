import React, { useState, useRef, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { IconLogout, IconMenu, IconSearch, IconSettings } from './Icons';
import { getRoleLabel, getRoleBadgeClass } from '../utils/formatters';

export default function Navbar({
  currentTab,
  selectedProjectName,
  collapsed,
  onOpenMobile,
  onQuickSearch,
  onNavigate,
}) {
  const { user, logout } = useAuth();
  const [searchText, setSearchText] = useState('');
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef(null);

  useEffect(() => {
    const handleOutside = (e) => {
      if (menuRef.current && !menuRef.current.contains(e.target)) {
        setMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  const getTabMeta = () => {
    switch (currentTab) {
      case 'dashboard':
        return { title: 'Tableau de bord', breadcrumb: 'Accueil' };
      case 'projects':
        return selectedProjectName
          ? { title: selectedProjectName, breadcrumb: 'Projets / Détails' }
          : { title: 'Projets', breadcrumb: 'Portefeuille projets' };
      case 'tasks':
        return { title: 'Tâches', breadcrumb: 'Suivi opérationnel' };
      case 'employees':
        return { title: 'Employés', breadcrumb: 'Équipe & affectations' };
      case 'users':
        return { title: 'Utilisateurs', breadcrumb: 'Administration des accès' };
      case 'activity':
        return { title: 'Historique d’activité', breadcrumb: 'Journal d’audit' };
      case 'statistics':
        return { title: 'Statistiques', breadcrumb: 'Rapports & indicateurs' };
      case 'settings':
        return { title: 'Paramètres', breadcrumb: 'Compte & sécurité' };
      default:
        return { title: 'ProjectFlow', breadcrumb: 'Espace de travail' };
    }
  };

  const meta = getTabMeta();
  const displayName = user?.fullName || user?.name || 'Utilisateur';

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    if (onQuickSearch) {
      onQuickSearch(searchText);
    }
  };

  return (
    <header
      className={`h-16 bg-white/90 backdrop-blur-md border-b border-slate-200/80 fixed top-0 right-0 left-0 z-30 flex items-center justify-between px-4 sm:px-6 lg:px-8 transition-all duration-200 ${
        collapsed ? 'lg:left-20' : 'lg:left-64'
      }`}
    >
      <div className="flex items-center gap-3 min-w-0">
        <button
          onClick={onOpenMobile}
          className="lg:hidden p-2 text-slate-600 hover:text-slate-900 hover:bg-slate-100 rounded-xl transition-colors"
          aria-label="Ouvrir le menu"
        >
          <IconMenu className="w-5 h-5" />
        </button>

        <div className="min-w-0">
          <p className="text-[11px] font-medium text-slate-400 uppercase tracking-wider truncate">
            {meta.breadcrumb}
          </p>
          <h1 className="text-base sm:text-lg font-bold text-slate-900 truncate leading-tight">
            {meta.title}
          </h1>
        </div>
      </div>

      <div className="flex items-center gap-3 sm:gap-4">
        <form onSubmit={handleSearchSubmit} className="hidden md:block relative w-64">
          <IconSearch className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
          <input
            type="text"
            value={searchText}
            onChange={(e) => setSearchText(e.target.value)}
            placeholder="Rechercher une tâche..."
            className="w-full pl-9 pr-3 py-1.5 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 focus:bg-white transition-all"
          />
        </form>

        <div className="relative" ref={menuRef}>
          <button
            onClick={() => setMenuOpen((prev) => !prev)}
            className="flex items-center gap-2.5 pl-2 pr-3 py-1.5 bg-slate-50 hover:bg-slate-100 border border-slate-200/80 rounded-full transition-colors cursor-pointer"
          >
            <div className="w-7 h-7 rounded-full bg-blue-600 text-white flex items-center justify-center font-bold text-xs shrink-0">
              {displayName.charAt(0).toUpperCase()}
            </div>
            <div className="hidden sm:flex items-center gap-2">
              <span className="text-xs font-semibold text-slate-700 max-w-32 truncate">
                {displayName}
              </span>
              <span
                className={`text-[10px] font-semibold px-2 py-0.5 rounded-full border ${getRoleBadgeClass(
                  user?.role
                )}`}
              >
                {getRoleLabel(user?.role)}
              </span>
            </div>
          </button>

          {menuOpen && (
            <div className="absolute right-0 mt-2 w-56 bg-white rounded-2xl border border-slate-200 shadow-lg py-2 z-50">
              <div className="px-4 py-2.5 border-b border-slate-100">
                <p className="text-xs font-semibold text-slate-900 truncate">{displayName}</p>
                <p className="text-[11px] text-slate-500 truncate">{user?.email}</p>
              </div>
              <button
                onClick={() => {
                  setMenuOpen(false);
                  onNavigate('settings');
                }}
                className="w-full px-4 py-2 text-left text-xs font-medium text-slate-700 hover:bg-slate-50 flex items-center gap-2.5 cursor-pointer"
              >
                <IconSettings className="w-4 h-4 text-slate-400" />
                <span>Mon profil & Paramètres</span>
              </button>
              <button
                onClick={() => {
                  setMenuOpen(false);
                  logout();
                }}
                className="w-full px-4 py-2 text-left text-xs font-medium text-rose-600 hover:bg-rose-50 flex items-center gap-2.5 cursor-pointer"
              >
                <IconLogout className="w-4 h-4" />
                <span>Déconnexion</span>
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
