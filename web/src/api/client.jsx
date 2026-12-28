import axios from "axios";

const STORAGE_KEY = "voltviva_session";

export function loadSession() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function saveSession(session) {
  if (!session) {
    localStorage.removeItem(STORAGE_KEY);
    return;
  }
  localStorage.setItem(STORAGE_KEY, JSON.stringify(session));
}

export const api = axios.create({
  baseURL: "/api",
  timeout: 120000,
});

let isRefreshing = false;
let waitQueue = [];

function resolveQueue(error, newToken = null) {
  waitQueue.forEach((p) => (error ? p.reject(error) : p.resolve(newToken)));
  waitQueue = [];
}

api.interceptors.request.use((config) => {
  const session = loadSession();
  if (session?.access_token && !config.headers.Authorization) {
    config.headers.Authorization = `Bearer ${session.access_token}`;
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const original = error.config;
    const status = error.response?.status;
    const isAuthCall =
      original?.url?.includes("/auth/login") ||
      original?.url?.includes("/auth/refresh") ||
      original?.url?.includes("/auth/register");

    if (status !== 401 || original?._retry || isAuthCall) {
      return Promise.reject(error);
    }

    const session = loadSession();
    if (!session?.refresh_token) {
      saveSession(null);
      return Promise.reject(error);
    }

    if (isRefreshing) {
      return new Promise((resolve, reject) => {
        waitQueue.push({ resolve, reject });
      }).then((token) => {
        original.headers.Authorization = `Bearer ${token}`;
        return api(original);
      });
    }

    original._retry = true;
    isRefreshing = true;
    try {
      const { data } = await axios.post("/api/auth/refresh", {
        refresh_token: session.refresh_token,
      });
      saveSession(data);
      resolveQueue(null, data.access_token);
      original.headers.Authorization = `Bearer ${data.access_token}`;
      return api(original);
    } catch (refreshErr) {
      resolveQueue(refreshErr, null);
      saveSession(null);
      window.dispatchEvent(new Event("voltviva:logout"));
      return Promise.reject(refreshErr);
    } finally {
      isRefreshing = false;
    }
  }
);

export function extractErrorMessage(err) {
  const data = err?.response?.data;
  if (typeof data?.detail === "string") return data.detail;
  if (Array.isArray(data?.detail)) {
    return data.detail.map((d) => d.msg || JSON.stringify(d)).join("; ");
  }
  if (data?.error) return `${data.error} (${data.code || err?.response?.status})`;
  return err?.message || "Request failed. Please check that the backend service is running.";
}
