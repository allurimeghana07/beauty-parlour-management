import axios from 'axios';

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || '/api';

const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('lumiere_token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401 && localStorage.getItem('lumiere_token')) {
      const path = window.location.pathname;
      if (!path.startsWith('/login') && !path.startsWith('/register')) {
        localStorage.removeItem('lumiere_token');
        localStorage.removeItem('lumiere_user');
      }
    }
    return Promise.reject(error);
  }
);

export const formatCurrency = (val, symbol = '₹') => {
  const num = Number(val || 0);
  return `${symbol}${num.toLocaleString('en-IN', { maximumFractionDigits: 0 })}`;
};

export const formatDate = (dateStr) => {
  if (!dateStr) return '—';
  const d = new Date(`${dateStr}T00:00:00`);
  if (Number.isNaN(d.getTime())) return dateStr;
  return d.toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
};

export const getErrorMessage = (err, fallback = 'Something went wrong. Please try again.') => {
  const detail = err?.response?.data?.detail;
  if (typeof detail === 'string') return detail;
  if (Array.isArray(detail) && detail.length > 0) {
    return detail.map((d) => d.msg || String(d)).join(', ');
  }
  return err?.message || fallback;
};

export const apiService = {
  // Public
  getSalonInfo: () => api.get('/salon-info'),
  getHomeSummary: () => api.get('/home-summary'),
  submitContact: (data) => api.post('/contact', data),

  // Auth
  login: (data) => api.post('/auth/login', data),
  register: (data) => api.post('/auth/register', data),
  logout: () => api.post('/auth/logout'),
  getMe: () => api.get('/auth/me'),
  changePassword: (data) => api.post('/auth/change-password', data),

  // Categories & Services
  getCategories: () => api.get('/categories'),
  createCategory: (data) => api.post('/categories', data),
  getServices: (params) => api.get('/services', { params }),
  getService: (id) => api.get(`/services/${id}`),
  createService: (data) => api.post('/services', data),
  updateService: (id, data) => api.put(`/services/${id}`, data),
  deleteService: (id) => api.delete(`/services/${id}`),

  // Beauticians
  getBeauticians: (params) => api.get('/beauticians', { params }),
  getBeautician: (id) => api.get(`/beauticians/${id}`),
  getBeauticianDashboard: () => api.get('/beauticians/dashboard/me'),
  getMyAvailability: () => api.get('/beauticians/me/availability'),
  upsertMyAvailability: (data) => api.post('/beauticians/me/availability', data),
  deleteMyAvailability: (id) => api.delete(`/beauticians/me/availability/${id}`),

  // Appointments
  getAvailableSlots: (params) => api.get('/appointments/available-slots', { params }),
  getAppointments: (params) => api.get('/appointments', { params }),
  getAppointment: (id) => api.get(`/appointments/${id}`),
  getAppointmentByCode: (code) => api.get(`/appointments/code/${code}`),
  createAppointment: (data) => api.post('/appointments', data),
  rescheduleAppointment: (id, data) => api.put(`/appointments/${id}/reschedule`, data),
  cancelAppointment: (id, data) => api.put(`/appointments/${id}/cancel`, data),
  updateAppointmentStatus: (id, data) => api.put(`/appointments/${id}/status`, data),

  // Customers
  getCustomerProfile: () => api.get('/customers/profile'),
  updateCustomerProfile: (data) => api.put('/customers/profile', data),
  getCustomerDashboard: () => api.get('/customers/dashboard'),
  getCustomerPayments: () => api.get('/customers/payments'),

  // Payments
  getPayments: (params) => api.get('/payments', { params }),
  payAppointment: (id, data) => api.post(`/payments/pay-appointment/${id}`, data),
  updatePayment: (id, data) => api.put(`/payments/${id}`, data),

  // Reviews
  getReviews: (params) => api.get('/reviews', { params }),
  submitReview: (data) => api.post('/reviews', data),
  toggleReviewPublish: (id) => api.put(`/reviews/${id}/toggle-publish`),
  deleteReview: (id) => api.delete(`/reviews/${id}`),

  // Offers
  getOffers: (params) => api.get('/offers', { params }),
  validateOffer: (data) => api.post('/offers/validate', data),
  createOffer: (data) => api.post('/offers', data),
  updateOffer: (id, data) => api.put(`/offers/${id}`, data),
  deleteOffer: (id) => api.delete(`/offers/${id}`),

  // Notifications
  getNotifications: () => api.get('/notifications'),
  getUnreadCount: () => api.get('/notifications/unread-count'),
  markNotificationRead: (id) => api.put(`/notifications/${id}/read`),
  markAllNotificationsRead: () => api.put('/notifications/mark-all-read'),

  // Admin
  getAdminDashboard: () => api.get('/admin/dashboard'),
  getAdminReports: () => api.get('/admin/reports'),
  exportReportsCsv: () => api.get('/admin/reports/export-csv', { responseType: 'blob' }),
  getAdminCustomers: () => api.get('/admin/customers'),
  toggleCustomerActive: (id) => api.put(`/admin/customers/${id}/toggle-active`),
  createBeautician: (data) => api.post('/admin/beauticians', data),
  updateBeautician: (id, data) => api.put(`/admin/beauticians/${id}`, data),
  setBeauticianAvailability: (id, data) => api.post(`/admin/beauticians/${id}/availability`, data),
  getAdminTimeSlots: () => api.get('/admin/time-slots'),
  createTimeSlot: (data) => api.post('/admin/time-slots', data),
  updateTimeSlot: (id, data) => api.put(`/admin/time-slots/${id}`, data),
  deleteTimeSlot: (id) => api.delete(`/admin/time-slots/${id}`),
  updateSalonSettings: (data) => api.put('/admin/settings', data),
};

export default api;
