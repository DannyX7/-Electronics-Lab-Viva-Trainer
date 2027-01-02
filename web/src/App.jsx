import { useCallback, useEffect, useState } from "react";
import { api } from "./api/client";
import Layout from "./components/Layout";
import { AuthProvider, useAuth } from "./context/AuthContext";
import { ThemeProvider } from "./context/ThemeContext";
import AdminDashboard from "./pages/AdminDashboard";
import ExperimentsPage from "./pages/ExperimentsPage";
import InstructorDashboard from "./pages/InstructorDashboard";
import LoginPage from "./pages/LoginPage";
import Module1Page from "./pages/Module1Page";
import Module2Page from "./pages/Module2Page";
import Module3Page from "./pages/Module3Page";
import Module4Page from "./pages/Module4Page";
import ScoresAdminPage from "./pages/ScoresAdminPage";
import SignUpPage from "./pages/SignUpPage";

const HEALTH_TARGETS = [
  { name: "auth-service", endpoint: "/auth/health" },
  { name: "module1-service", endpoint: "/m1/health" },
  { name: "module2-service", endpoint: "/m2/health" },
  { name: "module3-service", endpoint: "/m3/health" },
  { name: "module4-service", endpoint: "/m4/health" },
];

function defaultPageForRole(role) {
  if (role === "admin") return "admin_overview";
  if (role === "lab_instructor") return "instructor_grading";
  return "experiments";
}

function Workspace() {
  const { isAuthenticated, user } = useAuth();
  const role = user?.role || "student";
  const [authMode, setAuthMode] = useState("login");
  const [authNotice, setAuthNotice] = useState("");
  const [prefillEmail, setPrefillEmail] = useState("");
  const [page, setPage] = useState(() => defaultPageForRole(role));
  const [selectedExperiment, setSelectedExperiment] = useState(null);
  const [serviceHealth, setServiceHealth] = useState([]);

  const refreshHealth = useCallback(async () => {
    const checks = await Promise.all(
      HEALTH_TARGETS.map(async (t) => {
        try {
          const { data } = await api.get(t.endpoint, { timeout: 5000 });
          return {
            name: t.name,
            endpoint: `/api${t.endpoint}`,
            status: data.status || "ok",
          };
        } catch {
          return {
            name: t.name,
            endpoint: `/api${t.endpoint}`,
            status: "offline",
          };
        }
      })
    );
    setServiceHealth(checks);
  }, []);

  useEffect(() => {
    if (isAuthenticated) {
      setPage(defaultPageForRole(user?.role));
      setAuthNotice("");
      setPrefillEmail("");
      refreshHealth();
    } else {
      setAuthMode("login");
    }
  }, [isAuthenticated, user?.role, refreshHealth]);

  if (!isAuthenticated) {
    if (authMode === "signup") {
      return (
        <SignUpPage
          onGoLogin={(registeredEmail, message) => {
            setPrefillEmail(typeof registeredEmail === "string" ? registeredEmail : "");
            setAuthNotice(typeof message === "string" ? message : "");
            setAuthMode("login");
          }}
        />
      );
    }
    return (
      <LoginPage
        initialEmail={prefillEmail}
        notice={authNotice}
        onGoSignUp={() => {
          setAuthNotice("");
          setAuthMode("signup");
        }}
      />
    );
  }

  function handleSelectExperiment(exp, targetModule) {
    setSelectedExperiment(exp);
    setPage(targetModule);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function handleNavigate(targetPage) {
    setPage(targetPage);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function renderAdminView() {
    const tabMap = {
      admin_overview: "overview",
      admin_users: "users",
      admin_audit: "audit",
    };
    return (
      <AdminDashboard
        serviceHealth={serviceHealth}
        onRefreshHealth={refreshHealth}
        initialTab={tabMap[page] || "overview"}
      />
    );
  }

  function renderInstructorView() {
    if (page === "module2") return <Module2Page selectedExperiment={selectedExperiment} />;
    if (page === "module3") return <Module3Page selectedExperiment={selectedExperiment} />;
    const tabMap = {
      instructor_grading: "grading",
      instructor_experiments: "experiments",
      instructor_faqs: "faqs",
      instructor_library: "library",
    };
    return (
      <InstructorDashboard
        onNavigate={handleNavigate}
        initialTab={tabMap[page] || "grading"}
      />
    );
  }

  function renderStudentView() {
    if (page === "module1") return <Module1Page selectedExperiment={selectedExperiment} />;
    if (page === "module2") return <Module2Page selectedExperiment={selectedExperiment} />;
    if (page === "module3") return <Module3Page selectedExperiment={selectedExperiment} />;
    if (page === "module4") return <Module4Page />;
    if (page === "scores") {
      return <ScoresAdminPage serviceHealth={serviceHealth} onRefreshHealth={refreshHealth} />;
    }
    return (
      <ExperimentsPage onSelectExperiment={handleSelectExperiment} onNavigate={handleNavigate} />
    );
  }

  return (
    <Layout activePage={page} onNavigate={handleNavigate} serviceHealth={serviceHealth}>
      {role === "admin" && renderAdminView()}
      {role === "lab_instructor" && renderInstructorView()}
      {role !== "admin" && role !== "lab_instructor" && renderStudentView()}
    </Layout>
  );
}

export default function App() {
  return (
    <ThemeProvider>
      <AuthProvider>
        <Workspace />
      </AuthProvider>
    </ThemeProvider>
  );
}
