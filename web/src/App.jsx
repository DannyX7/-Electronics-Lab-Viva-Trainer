import { useCallback, useEffect, useState } from "react";
import { api } from "./api/client";
import Layout from "./components/Layout";
import { AuthProvider, useAuth } from "./context/AuthContext";
import ExperimentsPage from "./pages/ExperimentsPage";
import LoginPage from "./pages/LoginPage";
import Module1Page from "./pages/Module1Page";
import Module2Page from "./pages/Module2Page";
import Module3PreviewPage from "./pages/Module3PreviewPage";
import Module4PreviewPage from "./pages/Module4PreviewPage";
import ScoresAdminPage from "./pages/ScoresAdminPage";

const HEALTH_TARGETS = [
  { name: "auth-service", endpoint: "/auth/health" },
  { name: "module1-service", endpoint: "/m1/health" },
  { name: "module2-service", endpoint: "/m2/health" },
  { name: "module3-service", endpoint: "/m3/health" },
  { name: "module4-service", endpoint: "/m4/health" },
];

function Workspace() {
  const { isAuthenticated } = useAuth();
  const [page, setPage] = useState("experiments");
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
            detail: data.details ? Object.entries(data.details).map(([k, v]) => `${k}: ${v}`).join(" · ") : "",
          };
        } catch {
          return {
            name: t.name,
            endpoint: `/api${t.endpoint}`,
            status: "offline",
            detail: "Unreachable",
          };
        }
      })
    );
    setServiceHealth(checks);
  }, []);

  useEffect(() => {
    if (isAuthenticated) refreshHealth();
  }, [isAuthenticated, refreshHealth]);

  if (!isAuthenticated) {
    return <LoginPage />;
  }

  function handleSelectExperiment(exp, targetModule) {
    setSelectedExperiment(exp);
    setPage(targetModule);
  }

  return (
    <Layout activePage={page} onNavigate={setPage} serviceHealth={serviceHealth}>
      {page === "experiments" && <ExperimentsPage onSelectExperiment={handleSelectExperiment} />}
      {page === "module1" && <Module1Page selectedExperiment={selectedExperiment} />}
      {page === "module2" && <Module2Page selectedExperiment={selectedExperiment} />}
      {page === "module3" && <Module3PreviewPage />}
      {page === "module4" && <Module4PreviewPage />}
      {page === "scores" && (
        <ScoresAdminPage serviceHealth={serviceHealth} onRefreshHealth={refreshHealth} />
      )}
    </Layout>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <Workspace />
    </AuthProvider>
  );
}
