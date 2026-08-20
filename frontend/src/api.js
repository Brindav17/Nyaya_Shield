// Central axios instance for the whole frontend.
// Members 1, 3, 4 can import this same `api` for their endpoints.
import axios from "axios";

export const API_BASE = import.meta.env.VITE_API_BASE || "http://localhost:8000";

const api = axios.create({ baseURL: `${API_BASE}/api` });

// The JWT is kept in memory only (never localStorage/sessionStorage) so a
// stolen/leaked storage dump can't be replayed as a session. This means a
// full page refresh logs the user out — see AuthContext.jsx.
let authToken = null;
export const setAuthToken = (token) => { authToken = token; };
export const getAuthToken = () => authToken;

api.interceptors.request.use((config) => {
  if (authToken) config.headers.Authorization = `Bearer ${authToken}`;
  return config;
});

export default api;

// -------- Auth API --------
export const authApi = {
  register: (payload) => api.post("/auth/register", payload).then(r => r.data),
  login:    (payload) => api.post("/auth/login", payload).then(r => r.data),
  refresh:  (refresh_token) => api.post("/auth/refresh", { refresh_token }).then(r => r.data),
  profile:  () => api.get("/user/profile").then(r => r.data),
};

// -------- Legal Q&A (RAG, with an automatic server-side fallback) --------
export const legalQaApi = {
  ask: (question, session_id, language) => api.post("/legal-qa", { question, session_id, language }).then(r => r.data),
};

// -------- Chat API --------
export const chatApi = {
  send: (payload) => api.post("/chat", payload).then(r => r.data),
};

// -------- Evidence API --------
export const evidenceApi = {
  upload: (file, complaintId, onProgress) => {
    const formData = new FormData();
    formData.append("file", file);
    if (complaintId) formData.append("complaint_id", complaintId);
    return api.post("/upload-evidence", formData, {
      headers: { "Content-Type": "multipart/form-data" },
      onUploadProgress: onProgress
        ? (evt) => onProgress(Math.round((evt.loaded * 100) / (evt.total || evt.loaded || 1)))
        : undefined,
    }).then(r => r.data);
  },
};

// -------- Generate-complaint API (chat-driven, session based) --------
export const generateComplaintApi = {
  generate: (session_id, evidence_ids, language) =>
    api.post("/generate-complaint", { session_id, evidence_ids, language }).then(r => r.data),
  get: (id) => api.get(`/complaints/${id}`).then(r => r.data),
};

// -------- Member 2: legacy manual-form Complaint API (kept working) --------
export const complaintApi = {
  generate: (payload) => api.post("/complaint/generate", payload).then(r => r.data),
  history:  ()        => api.get("/complaint/history").then(r => r.data),
  remove:   (id)      => api.delete(`/complaint/${id}`).then(r => r.data),
  pdfUrl:   (id)      => `${API_BASE}/api/complaint/${id}/pdf`,
};
