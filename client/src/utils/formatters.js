export function formatDate(
  dateString,
  options = { day: 'numeric', month: 'short', year: 'numeric' }
) {
  if (!dateString) return 'Non définie';
  const date = new Date(dateString);
  if (Number.isNaN(date.getTime())) return 'Date invalide';
  return new Intl.DateTimeFormat('fr-FR', options).format(date);
}

export function formatDateTime(dateString) {
  if (!dateString) return '—';
  const date = new Date(dateString);
  if (Number.isNaN(date.getTime())) return 'Date invalide';
  return new Intl.DateTimeFormat('fr-FR', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(date);
}

export function toDateInputValue(dateString) {
  if (!dateString) return '';
  const date = new Date(dateString);
  if (Number.isNaN(date.getTime())) return '';
  return date.toISOString().split('T')[0];
}

export function getRoleLabel(role) {
  switch (role) {
    case 'ADMIN':
      return 'Administrateur';
    case 'PROJECT_MANAGER':
      return 'Chef de projet';
    case 'EMPLOYEE':
      return 'Employé';
    default:
      return role || 'Utilisateur';
  }
}

export function getRoleBadgeClass(role) {
  switch (role) {
    case 'ADMIN':
      return 'bg-violet-50 text-violet-700 border-violet-200';
    case 'PROJECT_MANAGER':
      return 'bg-blue-50 text-blue-700 border-blue-200';
    case 'EMPLOYEE':
      return 'bg-emerald-50 text-emerald-700 border-emerald-200';
    default:
      return 'bg-slate-100 text-slate-700 border-slate-200';
  }
}

export function getProjectStatusLabel(status) {
  switch (status) {
    case 'COMPLETED':
    case 'Terminé':
      return 'Terminé';
    case 'IN_PROGRESS':
    case 'En cours':
      return 'En cours';
    case 'NOT_STARTED':
    case 'Non commencé':
    default:
      return 'Non commencé';
  }
}

export function getProjectStatusBadgeClass(status) {
  switch (status) {
    case 'COMPLETED':
    case 'Terminé':
      return 'bg-emerald-50 text-emerald-700 border-emerald-200';
    case 'IN_PROGRESS':
    case 'En cours':
      return 'bg-blue-50 text-blue-700 border-blue-200';
    case 'NOT_STARTED':
    case 'Non commencé':
    default:
      return 'bg-slate-100 text-slate-700 border-slate-200';
  }
}

export function getTaskStatusLabel(status) {
  switch (status) {
    case 'COMPLETED':
    case 'Terminée':
      return 'Terminée';
    case 'IN_PROGRESS':
    case 'En cours':
      return 'En cours';
    case 'NOT_STARTED':
    case 'Non commencée':
    default:
      return 'Non commencée';
  }
}

export function getTaskStatusBadgeClass(status) {
  switch (status) {
    case 'COMPLETED':
    case 'Terminée':
      return 'bg-emerald-50 text-emerald-700 border-emerald-200';
    case 'IN_PROGRESS':
    case 'En cours':
      return 'bg-blue-50 text-blue-700 border-blue-200';
    case 'NOT_STARTED':
    case 'Non commencée':
    default:
      return 'bg-slate-100 text-slate-700 border-slate-200';
  }
}

export function getPriorityLabel(priority) {
  switch (priority) {
    case 'HIGH':
    case 'Haute':
      return 'Haute';
    case 'MEDIUM':
    case 'Moyenne':
      return 'Moyenne';
    case 'LOW':
    case 'Faible':
    default:
      return 'Faible';
  }
}

export function getPriorityBadgeClass(priority) {
  switch (priority) {
    case 'HIGH':
    case 'Haute':
      return 'bg-rose-50 text-rose-700 border-rose-200';
    case 'MEDIUM':
    case 'Moyenne':
      return 'bg-amber-50 text-amber-700 border-amber-200';
    case 'LOW':
    case 'Faible':
    default:
      return 'bg-slate-100 text-slate-600 border-slate-200';
  }
}

export function getActivityActionLabel(action) {
  switch (action) {
    case 'CREATE':
      return 'Création';
    case 'UPDATE':
      return 'Modification';
    case 'DELETE':
      return 'Suppression';
    case 'LOGIN':
      return 'Connexion';
    case 'LOGOUT':
      return 'Déconnexion';
    case 'ASSIGN':
      return 'Assignation';
    case 'STATUS_CHANGE':
      return 'Statut modifié';
    default:
      return action;
  }
}

export function getActivityActionBadgeClass(action) {
  switch (action) {
    case 'CREATE':
      return 'bg-emerald-50 text-emerald-700 border-emerald-200';
    case 'UPDATE':
      return 'bg-amber-50 text-amber-700 border-amber-200';
    case 'DELETE':
      return 'bg-rose-50 text-rose-700 border-rose-200';
    case 'ASSIGN':
      return 'bg-violet-50 text-violet-700 border-violet-200';
    case 'STATUS_CHANGE':
      return 'bg-blue-50 text-blue-700 border-blue-200';
    case 'LOGIN':
    case 'LOGOUT':
    default:
      return 'bg-slate-100 text-slate-700 border-slate-200';
  }
}

export function getEntityTypeLabel(entityType) {
  switch (entityType) {
    case 'PROJECT':
      return 'Projet';
    case 'TASK':
      return 'Tâche';
    case 'EMPLOYEE':
      return 'Employé';
    case 'USER':
      return 'Utilisateur';
    case 'AUTH':
      return 'Authentification';
    default:
      return entityType;
  }
}
