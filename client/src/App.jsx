import React, { useState, useCallback, useEffect } from 'react';
import { AuthProvider, useAuth } from './context/AuthContext';
import Login from './pages/Login';
import Dashboard from './pages/Dashboard';
import Projects from './pages/Projects';
import Tasks from './pages/Tasks';
import Employees from './pages/Employees';
import Users from './pages/Users';
import ActivityLogs from './pages/ActivityLogs';
import Statistics from './pages/Statistics';
import Settings from './pages/Settings';
import Sidebar from './components/Sidebar';
import Navbar from './components/Navbar';
import ProjectModal from './components/ProjectModal';
import Toast from './components/Toast';
import { projectService } from './services/api';

function AppContent() {
  const { user, isAuthenticated, loading } = useAuth();
  const [currentTab, setCurrentTab] = useState('dashboard');
  const [selectedProjectId, setSelectedProjectId] = useState(null);
  const [selectedProjectName, setSelectedProjectName] = useState('');
  const [taskQuickSearch, setTaskQuickSearch] = useState('');

  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const [isQuickCreateOpen, setIsQuickCreateOpen] = useState(false);
  const [quickCreateSubmitting, setQuickCreateSubmitting] = useState(false);

  const [toast, setToast] = useState(null);

  const notify = useCallback((message, type = 'success') => {
    setToast({ message, type });
  }, []);

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(null), 4000);
    return () => clearTimeout(timer);
  }, [toast]);

  useEffect(() => {
    if (!user) {
      setCurrentTab('dashboard');
      setSelectedProjectId(null);
      setSelectedProjectName('');
    }
  }, [user]);

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-50 flex flex-col items-center justify-center p-4">
        <div className="w-12 h-12 rounded-2xl bg-slate-900 flex items-center justify-center text-white font-bold text-xl shadow-md mb-4">
          P
        </div>
        <p className="text-sm font-semibold text-slate-700">Chargement de ProjectFlow...</p>
        <p className="text-xs text-slate-400 mt-1">Vérification de la session en cours</p>
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Login />;
  }

  const handleNavigate = (tab) => {
    setCurrentTab(tab);
    if (tab !== 'projects') {
      setSelectedProjectId(null);
      setSelectedProjectName('');
    }
    if (tab !== 'tasks') {
      setTaskQuickSearch('');
    }
  };

  const handleSelectProject = (project) => {
    if (!project) {
      setSelectedProjectId(null);
      setSelectedProjectName('');
      return;
    }
    setSelectedProjectId(project.id);
    setSelectedProjectName(project.name || '');
    setCurrentTab('projects');
  };

  const handleQuickSearch = (query) => {
    setTaskQuickSearch(query);
    setCurrentTab('tasks');
  };

  const handleQuickCreate = async (formData) => {
    setQuickCreateSubmitting(true);
    try {
      const res = await projectService.create(formData);
      setIsQuickCreateOpen(false);
      notify('Projet créé avec succès.');
      if (res?.project?.id) {
        handleSelectProject(res.project);
      } else {
        setCurrentTab('projects');
      }
    } finally {
      setQuickCreateSubmitting(false);
    }
  };

  const isAdmin = user?.role === 'ADMIN';
  const isPM = user?.role === 'PROJECT_MANAGER';

  return (
    <div className="min-h-screen bg-slate-50 flex">
      <Sidebar
        currentTab={currentTab}
        onNavigate={handleNavigate}
        collapsed={sidebarCollapsed}
        onToggleCollapse={() => setSidebarCollapsed((prev) => !prev)}
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
      />

      <div
        className={`flex-1 flex flex-col min-h-screen min-w-0 transition-all duration-200 ${
          sidebarCollapsed ? 'lg:ml-20' : 'lg:ml-64'
        }`}
      >
        <Navbar
          currentTab={currentTab}
          selectedProjectName={selectedProjectName}
          collapsed={sidebarCollapsed}
          onOpenMobile={() => setMobileMenuOpen(true)}
          onQuickSearch={handleQuickSearch}
          onNavigate={handleNavigate}
        />

        <main className="flex-1 px-4 sm:px-6 lg:px-8 pt-22 pb-10 max-w-7xl w-full mx-auto">
          {currentTab === 'dashboard' && (
            <Dashboard
              onNavigate={handleNavigate}
              onOpenCreateModal={() => setIsQuickCreateOpen(true)}
              onSelectProject={handleSelectProject}
            />
          )}

          {currentTab === 'projects' && (
            <Projects
              selectedProjectId={selectedProjectId}
              onSelectProjectId={(id) => {
                setSelectedProjectId(id);
                if (!id) setSelectedProjectName('');
              }}
              onSelectProject={handleSelectProject}
              onNotify={notify}
            />
          )}

          {currentTab === 'tasks' && (
            <Tasks initialSearch={taskQuickSearch} onNotify={notify} />
          )}

          {currentTab === 'employees' && (isAdmin || isPM) && (
            <Employees onNotify={notify} />
          )}

          {currentTab === 'users' && isAdmin && <Users onNotify={notify} />}

          {currentTab === 'activity' && <ActivityLogs />}

          {currentTab === 'statistics' && (
            <Statistics onSelectProject={handleSelectProject} />
          )}

          {currentTab === 'settings' && <Settings onNotify={notify} />}
        </main>
      </div>

      <ProjectModal
        isOpen={isQuickCreateOpen}
        onClose={() => setIsQuickCreateOpen(false)}
        onSave={handleQuickCreate}
        isSubmitting={quickCreateSubmitting}
      />

      <Toast toast={toast} onClose={() => setToast(null)} />
    </div>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <AppContent />
    </AuthProvider>
  );
}
