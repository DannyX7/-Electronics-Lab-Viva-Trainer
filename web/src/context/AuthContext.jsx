import { createContext, useContext, useEffect, useState } from "react";
import { api, loadSession, saveSession } from "../api/client";

const AuthContext = createContext(null);

export const DEMO_ACCOUNTS = [
  {
    key: "student",
    label: "Student",
    name: "Aarav Sharma",
    email: "student@voltviva.edu",
    password: "Student@123",
    desc: "Own scores only",
  },
  {
    key: "lab_instructor",
    label: "Instructor",
    name: "Dr. Meera Kulkarni",
    email: "instructor@voltviva.edu",
    password: "Instructor@123",
    desc: "Grading & syllabus",
  },
  {
    key: "admin",
    label: "Admin",
    name: "Rohan Verma",
    email: "admin@voltviva.edu",
    password: "Admin@123",
    desc: "Users & health",
  },
];

export function AuthProvider({ children }) {
  const [session, setSession] = useState(() => loadSession());
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const onLogout = () => setSession(null);
    window.addEventListener("voltviva:logout", onLogout);
    return () => window.removeEventListener("voltviva:logout", onLogout);
  }, []);

  async function login(email, password) {
    setLoading(true);
    try {
      const { data } = await api.post("/auth/login", { email, password });
      saveSession(data);
      setSession(data);
      return data;
    } finally {
      setLoading(false);
    }
  }

  async function register({ full_name, email, password, role, invite_code }) {
    setLoading(true);
    try {
      const body = { full_name, email, password, role };
      if (role === "lab_instructor" && invite_code) {
        body.invite_code = invite_code;
      }
      const { data } = await api.post("/auth/register", body);
      if (data?.refresh_token) {
        await api.post("/auth/logout", { refresh_token: data.refresh_token }).catch(() => {});
      }
      return data;
    } finally {
      setLoading(false);
    }
  }

  async function logout() {
    try {
      if (session?.refresh_token) {
        await api.post("/auth/logout", { refresh_token: session.refresh_token });
      }
    } catch {
      // Ignore network errors on logout
    }
    saveSession(null);
    setSession(null);
  }

  const value = {
    session,
    user: session?.user || null,
    isAuthenticated: Boolean(session?.access_token && session?.user),
    loading,
    login,
    register,
    logout,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  return useContext(AuthContext);
}
