// Central axios instance for the whole frontend.
// Members 1, 3, 4 can import this same `api` for their endpoints.
import axios from "axios";

export const API_BASE = import.meta.env.VITE_API_BASE || "http://localhost:8000";

const api = axios.create({ baseURL: API_BASE });

// Attach JWT (saved at login by Member 1) on every request.
api.interceptors.request.use((config) => {
  const token = localStorage.getItem("nyaya_token");
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

export default api;

// -------- Member 2: Complaint API --------
export const complaintApi = {
  generate: (payload) => api.post("/complaint/generate", payload).then(r => r.data),
  history:  ()        => api.get("/complaint/history").then(r => r.data),
  remove:   (id)      => api.delete(`/complaint/${id}`).then(r => r.data),
  pdfUrl:   (id)      => `${API_BASE}/complaint/${id}/pdf`,
};
