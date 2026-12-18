import axios from "axios";

const API_BASE = import.meta.env.VITE_API_URL || "http://localhost:5000/api";
const SERVER_ORIGIN = API_BASE.replace(/\/api\/?$/, "");

export function getAssetUrl(path) {
  if (!path) return "";
  if (path.startsWith("http://") || path.startsWith("https://")) return path;
  return `${SERVER_ORIGIN}${path.startsWith("/") ? path : `/${path}`}`;
}

const api = axios.create({
  baseURL: API_BASE
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem("cc_token");
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401 && localStorage.getItem("cc_token")) {
      localStorage.removeItem("cc_token");
    }
    return Promise.reject(error);
  }
);

export const authApi = {
  register: (payload) => api.post("/auth/register", payload).then((r) => r.data),
  login: (payload) => api.post("/auth/login", payload).then((r) => r.data),
  me: () => api.get("/auth/me").then((r) => r.data),
  changePassword: (payload) => api.put("/auth/change-password", payload).then((r) => r.data)
};

export const publicApi = {
  getStats: () => api.get("/public/stats").then((r) => r.data),
  eventsUrl: `${API_BASE}/public/events`
};

export const userApi = {
  getDashboard: () => api.get("/users/dashboard").then((r) => r.data),
  getProfile: () => api.get("/users/profile").then((r) => r.data),
  updateProfile: (payload) => api.put("/users/profile", payload).then((r) => r.data)
};

export const reportsApi = {
  list: (params) => api.get("/reports", { params }).then((r) => r.data),
  getById: (id) => api.get(`/reports/${id}`).then((r) => r.data),
  create: (formData) =>
    api.post("/reports", formData, { headers: { "Content-Type": "multipart/form-data" } }).then((r) => r.data),
  update: (id, formData) =>
    api.put(`/reports/${id}`, formData, { headers: { "Content-Type": "multipart/form-data" } }).then((r) => r.data),
  addFieldUpdate: (id, formData) =>
    api.post(`/reports/${id}/updates`, formData, { headers: { "Content-Type": "multipart/form-data" } }).then((r) => r.data),
  remove: (id) => api.delete(`/reports/${id}`).then((r) => r.data)
};

export const sheltersApi = {
  list: (params) => api.get("/shelters", { params }).then((r) => r.data),
  create: (payload) => api.post("/shelters", payload).then((r) => r.data),
  update: (id, payload) => api.put(`/shelters/${id}`, payload).then((r) => r.data),
  remove: (id) => api.delete(`/shelters/${id}`).then((r) => r.data)
};

export const notificationsApi = {
  list: () => api.get("/notifications").then((r) => r.data),
  markRead: (id) => api.patch(`/notifications/${id}/read`).then((r) => r.data),
  markAllRead: () => api.patch("/notifications/read-all").then((r) => r.data)
};

export const volunteersApi = {
  getOpportunities: () => api.get("/volunteers/opportunities").then((r) => r.data),
  getMyApplication: () => api.get("/volunteers/my-application").then((r) => r.data),
  apply: (payload) => api.post("/volunteers/apply", payload).then((r) => r.data),
  updateMyApplication: (payload) => api.put("/volunteers/my-application", payload).then((r) => r.data)
};

export const lostFoundApi = {
  list: (params) => api.get("/lost-found", { params }).then((r) => r.data),
  getById: (id) => api.get(`/lost-found/${id}`).then((r) => r.data),
  create: (formData) =>
    api.post("/lost-found", formData, { headers: { "Content-Type": "multipart/form-data" } }).then((r) => r.data),
  update: (id, formData) =>
    api.put(`/lost-found/${id}`, formData, { headers: { "Content-Type": "multipart/form-data" } }).then((r) => r.data),
  claim: (id, payload) => api.post(`/lost-found/${id}/claim`, payload).then((r) => r.data),
  verifyClaim: (id, claimId, decision) =>
    api.patch(`/lost-found/${id}/claims/${claimId}`, { decision }).then((r) => r.data),
  confirmReceipt: (id, ownerReceiptNote) =>
    api.patch(`/lost-found/${id}/confirm-receipt`, { ownerReceiptNote }).then((r) => r.data),
  markRecovered: (id) => api.patch(`/lost-found/${id}/recover`).then((r) => r.data),
  remove: (id) => api.delete(`/lost-found/${id}`).then((r) => r.data)
};

export const adminApi = {
  getOverview: () => api.get("/admin/overview").then((r) => r.data),
  // Users
  getUsers: (params) => api.get("/admin/users", { params }).then((r) => r.data),
  getUserById: (id) => api.get(`/admin/users/${id}`).then((r) => r.data),
  updateUser: (id, payload) => api.put(`/admin/users/${id}`, payload).then((r) => r.data),
  deleteUser: (id) => api.delete(`/admin/users/${id}`).then((r) => r.data),
  // Reports
  getReports: (params) => api.get("/admin/reports", { params }).then((r) => r.data),
  createReport: (formData) =>
    api.post("/admin/reports", formData, { headers: { "Content-Type": "multipart/form-data" } }).then((r) => r.data),
  updateReport: (id, payload) => api.put(`/admin/reports/${id}`, payload).then((r) => r.data),
  updateReportStatus: (id, payload) => api.patch(`/admin/reports/${id}/status`, payload).then((r) => r.data),
  assignVolunteers: (id, volunteerIds) =>
    api.patch(`/admin/reports/${id}/assign`, { volunteerIds }).then((r) => r.data),
  deleteReport: (id) => api.delete(`/admin/reports/${id}`).then((r) => r.data),
  // Volunteers
  getVolunteers: (params) => api.get("/admin/volunteers", { params }).then((r) => r.data),
  updateVolunteerStatus: (id, applicationStatus) =>
    api.patch(`/admin/volunteers/${id}/status`, { applicationStatus }).then((r) => r.data),
  updateVolunteer: (id, payload) => api.put(`/admin/volunteers/${id}`, payload).then((r) => r.data),
  deleteVolunteer: (id) => api.delete(`/admin/volunteers/${id}`).then((r) => r.data),
  // Lost & Found
  getLostFound: (params) => api.get("/admin/lost-found", { params }).then((r) => r.data),
  createLostFound: (formData) =>
    api.post("/admin/lost-found", formData, { headers: { "Content-Type": "multipart/form-data" } }).then((r) => r.data),
  updateLostFound: (id, payload) => api.put(`/admin/lost-found/${id}`, payload).then((r) => r.data),
  deleteLostFound: (id) => api.delete(`/admin/lost-found/${id}`).then((r) => r.data),
  // Activity
  getActivities: (params) => api.get("/admin/activities", { params }).then((r) => r.data)
};

export default api;
