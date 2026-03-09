// API client helper
const API = {
  async request(method, path, body) {
    const opts = {
      method,
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
    };
    if (body) opts.body = JSON.stringify(body);

    const res = await fetch('/api' + path, opts);
    const data = await res.json().catch(() => ({}));

    if (!res.ok) {
      if (res.status === 401) {
        localStorage.removeItem('user');
        window.location.hash = '#login';
        throw new Error(data.error || 'Nao autenticado');
      }
      throw new Error(data.error || `Erro ${res.status}`);
    }
    return data;
  },

  get: (path) => API.request('GET', path),
  post: (path, body) => API.request('POST', path, body),
  put: (path, body) => API.request('PUT', path, body),
  delete: (path) => API.request('DELETE', path),

  // Auth
  login: (email, password) => API.post('/auth/login', { email, password }),
  logout: () => API.post('/auth/logout'),
  me: () => API.get('/auth/me'),

  // Users
  getUsers: () => API.get('/users'),
  createUser: (data) => API.post('/users', data),
  updateUser: (id, data) => API.put('/users/' + id, data),
  deleteUser: (id) => API.delete('/users/' + id),

  // Schedules
  getSchedules: (params = {}) => {
    const q = new URLSearchParams(params).toString();
    return API.get('/schedules' + (q ? '?' + q : ''));
  },
  getTodaySchedule: () => API.get('/schedules/today'),
  createSchedule: (data) => API.post('/schedules', data),
  bulkCreateSchedules: (schedules) => API.post('/schedules/bulk', { schedules }),
  updateSchedule: (id, data) => API.put('/schedules/' + id, data),
  deleteSchedule: (id) => API.delete('/schedules/' + id),

  // Checkins
  checkIn: () => API.post('/checkins/on'),
  checkOut: () => API.post('/checkins/off'),
  getStatus: () => API.get('/checkins/status'),

  // Swaps
  getSwaps: (params = {}) => {
    const q = new URLSearchParams(params).toString();
    return API.get('/swaps' + (q ? '?' + q : ''));
  },
  requestSwap: (data) => API.post('/swaps', data),
  respondSwap: (id, action) => API.post('/swaps/' + id + '/respond', { action }),
  cancelSwap: (id) => API.delete('/swaps/' + id),

  // Notifications
  getNotifications: () => API.get('/notifications'),
  getUnreadCount: () => API.get('/notifications/unread-count'),
  readAll: () => API.post('/notifications/read-all'),
};
