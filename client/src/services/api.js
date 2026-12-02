const API_BASE_URL = 'http://localhost:5000/api';

function buildQueryString(params = {}) {
  const searchParams = new URLSearchParams();
  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== '' && value !== 'ALL') {
      searchParams.append(key, String(value));
    }
  });
  const qs = searchParams.toString();
  return qs ? `?${qs}` : '';
}

export async function apiRequest(endpoint, options = {}) {
  const token = localStorage.getItem('projectflow_token');

  const headers = {
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...options.headers,
  };

  const config = {
    ...options,
    headers,
    credentials: 'include',
  };

  const response = await fetch(`${API_BASE_URL}${endpoint}`, config);
  const data = await response.json();

  if (!response.ok) {
    throw new Error(data.message || 'Une erreur est survenue lors de la requête.');
  }

  return data;
}

export const authService = {
  login: (email, password) =>
    apiRequest('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    }),
  getMe: () => apiRequest('/auth/me', { method: 'GET' }),
  updateProfile: (profileData) =>
    apiRequest('/auth/profile', {
      method: 'PUT',
      body: JSON.stringify(profileData),
    }),
  changePassword: (passwordData) =>
    apiRequest('/auth/password', {
      method: 'PUT',
      body: JSON.stringify(passwordData),
    }),
  logout: () => apiRequest('/auth/logout', { method: 'POST' }),
};

export const projectService = {
  getAll: () => apiRequest('/projects', { method: 'GET' }),
  getById: (id) => apiRequest(`/projects/${id}`, { method: 'GET' }),
  create: (projectData) =>
    apiRequest('/projects', {
      method: 'POST',
      body: JSON.stringify(projectData),
    }),
  update: (id, projectData) =>
    apiRequest(`/projects/${id}`, {
      method: 'PUT',
      body: JSON.stringify(projectData),
    }),
  delete: (id) =>
    apiRequest(`/projects/${id}`, {
      method: 'DELETE',
    }),
};

export const taskService = {
  getAll: (filters = {}) => apiRequest(`/tasks${buildQueryString(filters)}`, { method: 'GET' }),
  getById: (id) => apiRequest(`/tasks/${id}`, { method: 'GET' }),
  create: (taskData) =>
    apiRequest('/tasks', {
      method: 'POST',
      body: JSON.stringify(taskData),
    }),
  update: (id, taskData) =>
    apiRequest(`/tasks/${id}`, {
      method: 'PUT',
      body: JSON.stringify(taskData),
    }),
  updateStatus: (id, status) =>
    apiRequest(`/tasks/${id}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    }),
  assign: (id, assignedToId) =>
    apiRequest(`/tasks/${id}/assign`, {
      method: 'PATCH',
      body: JSON.stringify({ assignedToId }),
    }),
  updatePriority: (id, priority) =>
    apiRequest(`/tasks/${id}/priority`, {
      method: 'PATCH',
      body: JSON.stringify({ priority }),
    }),
  delete: (id) =>
    apiRequest(`/tasks/${id}`, {
      method: 'DELETE',
    }),
};

export const employeeService = {
  getAll: (filters = {}) => apiRequest(`/employees${buildQueryString(filters)}`, { method: 'GET' }),
  getById: (id) => apiRequest(`/employees/${id}`, { method: 'GET' }),
  create: (employeeData) =>
    apiRequest('/employees', {
      method: 'POST',
      body: JSON.stringify(employeeData),
    }),
  update: (id, employeeData) =>
    apiRequest(`/employees/${id}`, {
      method: 'PUT',
      body: JSON.stringify(employeeData),
    }),
  delete: (id) =>
    apiRequest(`/employees/${id}`, {
      method: 'DELETE',
    }),
};

export const userService = {
  getAll: (filters = {}) => apiRequest(`/users${buildQueryString(filters)}`, { method: 'GET' }),
  getById: (id) => apiRequest(`/users/${id}`, { method: 'GET' }),
  create: (userData) =>
    apiRequest('/users', {
      method: 'POST',
      body: JSON.stringify(userData),
    }),
  update: (id, userData) =>
    apiRequest(`/users/${id}`, {
      method: 'PUT',
      body: JSON.stringify(userData),
    }),
  toggleStatus: (id, isActive) =>
    apiRequest(`/users/${id}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ isActive }),
    }),
  delete: (id) =>
    apiRequest(`/users/${id}`, {
      method: 'DELETE',
    }),
};

export const statsService = {
  getDashboardStats: () => apiRequest('/stats/dashboard', { method: 'GET' }),
};

export const activityLogService = {
  getAll: (filters = {}) =>
    apiRequest(`/activity-logs${buildQueryString(filters)}`, { method: 'GET' }),
};
