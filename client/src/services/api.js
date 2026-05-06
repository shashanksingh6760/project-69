import axios from 'axios';

/* ─────────────────────────────────────────────────────────────────────────────
 * Axios instance
 * baseURL '/api' is proxied to http://localhost:5000/api by Vite dev server.
 * In production, point VITE_API_URL to your deployed backend.
 * ───────────────────────────────────────────────────────────────────────────── */
const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || '/api',
  headers: { 'Content-Type': 'application/json' },
  timeout: 15000,   // 15 s — prevents silent hangs
});

/* ─────────────────────────────────────────────────────────────────────────────
 * REQUEST interceptor — attach JWT Bearer token to every outgoing request
 * ───────────────────────────────────────────────────────────────────────────── */
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (err) => Promise.reject(err)
);

/* ─────────────────────────────────────────────────────────────────────────────
 * RESPONSE interceptor
 *  401 → token expired / invalid → clear storage and redirect to /login
 *  403 → unauthorized (role check) → redirect to dashboard
 *  Network error → attach human-readable message
 * ───────────────────────────────────────────────────────────────────────────── */
api.interceptors.response.use(
  (res) => res,
  (err) => {
    if (err.response) {
      const { status } = err.response;

      if (status === 401) {
        // Only redirect if we had a token (avoids redirect loop on login page)
        const hadToken = Boolean(localStorage.getItem('token'));
        localStorage.removeItem('token');
        localStorage.removeItem('user');
        if (hadToken) {
          window.location.href = '/login';
        }
      }

      if (status === 403) {
        // Role-based block — go home; page can show its own error
        window.location.href = '/dashboard';
      }
    } else if (err.request) {
      // Request made but no response — server unreachable
      err.message = 'Cannot reach the server. Please check your connection.';
    }

    return Promise.reject(err);
  }
);

/* ─────────────────────────────────────────────────────────────────────────────
 * Thin typed helpers — keep components free of URL strings
 * ───────────────────────────────────────────────────────────────────────────── */

// ── Auth ─────────────────────────────────────────────────────────────────────
export const authAPI = {
  register:       (data)       => api.post('/auth/register', data),
  login:          (data)       => api.post('/auth/login', data),
  me:             ()           => api.get('/auth/me'),
  changePassword: (data)       => api.put('/auth/change-password', data),
};

// ── Dashboard ────────────────────────────────────────────────────────────────
export const dashboardAPI = {
  stats:    ()          => api.get('/dashboard'),
  activity: (days = 14) => api.get(`/dashboard/activity?days=${days}`),
};

// ── Tasks ────────────────────────────────────────────────────────────────────
export const tasksAPI = {
  getAll:       (params = {}) => api.get('/tasks',            { params }),
  getById:      (id)          => api.get(`/tasks/${id}`),
  getStats:     ()            => api.get('/tasks/stats'),
  create:       (data)        => api.post('/tasks', data),
  update:       (id, data)    => api.put(`/tasks/${id}`, data),
  updateStatus: (id, status)  => api.patch(`/tasks/${id}/status`, { status }),
  assign:       (id, userId)  => api.patch(`/tasks/${id}/assign`, { userId }),
  delete:       (id)          => api.delete(`/tasks/${id}`),
};

// ── Projects ─────────────────────────────────────────────────────────────────
export const projectsAPI = {
  getAll:       (params = {}) => api.get('/projects',          { params }),
  getMy:        ()            => api.get('/projects/my'),
  getById:      (id)          => api.get(`/projects/${id}`),
  create:       (data)        => api.post('/projects', data),
  update:       (id, data)    => api.put(`/projects/${id}`, data),
  delete:       (id)          => api.delete(`/projects/${id}`),
  addMember:    (id, userId)  => api.patch(`/projects/${id}/members`,        { userId }),
  removeMember: (id, userId)  => api.patch(`/projects/${id}/members/remove`, { userId }),
  bulkMembers:  (id, changes) => api.patch(`/projects/${id}/members/bulk`,   changes),
};

// ── Users (admin only) ───────────────────────────────────────────────────────
export const usersAPI = {
  getAll:   (params = {}) => api.get('/users',     { params }),
  getById:  (id)          => api.get(`/users/${id}`),
  update:   (id, data)    => api.put(`/users/${id}`, data),
  delete:   (id)          => api.delete(`/users/${id}`),
};

export default api;
