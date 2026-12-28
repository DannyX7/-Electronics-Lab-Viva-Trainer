import { useEffect, useState } from "react";
import { Activity, AlertCircle, Lock, RefreshCw, ShieldCheck, Users } from "lucide-react";
import { api, extractErrorMessage } from "../api/client";
import { useAuth } from "../context/AuthContext";

export default function ScoresAdminPage({ serviceHealth, onRefreshHealth }) {
  const { user } = useAuth();
  const [scores, setScores] = useState([]);
  const [scope, setScope] = useState("");
  const [users, setUsers] = useState([]);
  const [privacyCheck, setPrivacyCheck] = useState(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    async function load() {
      setLoading(true);
      setError("");
      try {
        const sRes = await api.get("/auth/scores");
        if (active) {
          setScores(sRes.data.scores || []);
          setScope(sRes.data.scope || "self");
        }
        if (user?.role === "admin") {
          const uRes = await api.get("/auth/users");
          if (active) setUsers(uRes.data.users || []);
        }
      } catch (err) {
        if (active) setError(extractErrorMessage(err));
      } finally {
        if (active) setLoading(false);
      }
    }
    load();
    return () => {
      active = false;
    };
  }, [user]);

  async function testUnauthorizedStudentAccess() {
    setPrivacyCheck(null);
    try {
      await api.get("/auth/scores/000000000000000000000000");
      setPrivacyCheck({ ok: true, msg: "Allowed (instructor/admin role)." });
    } catch (err) {
      setPrivacyCheck({
        ok: false,
        status: err.response?.status,
        data: err.response?.data,
      });
    }
  }

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 22 }}>
      <div className="page-header" style={{ marginBottom: 0 }}>
        <div>
          <h1>Scores, Privacy & Microservice Health</h1>
          <p>
            Scores are strictly scoped using one shared JWT + RBAC FastAPI dependency: students see
            only their own attempts, while lab instructors and admins can review all class records.
          </p>
        </div>
        <button type="button" className="btn btn-secondary btn-sm" onClick={onRefreshHealth}>
          <RefreshCw size={14} /> Refresh Health
        </button>
      </div>

      {error && (
        <div className="alert alert-error">
          <AlertCircle size={16} /> <span>{error}</span>
        </div>
      )}

      {/* Privacy Check Card */}
      <div className="panel panel-tight" style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 16, flexWrap: "wrap" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
          <Lock size={18} style={{ color: "var(--accent)" }} />
          <div>
            <div style={{ fontWeight: 600, fontSize: 14 }}>Verify Role-Based Score Isolation</div>
            <div style={{ fontSize: 12.75, color: "var(--ink-secondary)" }}>
              Signed in as <strong>{user?.email}</strong> ({user?.role}). Active score scope:{" "}
              <span className="mono">{scope === "all" ? "all_students" : "self_only"}</span>
            </div>
          </div>
        </div>
        <button type="button" className="btn btn-secondary btn-sm" onClick={testUnauthorizedStudentAccess}>
          <ShieldCheck size={14} /> Test Cross-Student Access
        </button>
      </div>

      {privacyCheck && !privacyCheck.ok && (
        <div className="panel panel-tight">
          <div className="alert alert-success" style={{ marginBottom: 8 }}>
            <ShieldCheck size={16} />
            <span>
              Blocked as expected with HTTP <strong>{privacyCheck.status}</strong> — student score
              privacy enforced.
            </span>
          </div>
          <pre className="json-block" style={{ marginTop: 0 }}>
            {JSON.stringify(privacyCheck.data, null, 2)}
          </pre>
        </div>
      )}
      {privacyCheck && privacyCheck.ok && (
        <div className="alert alert-info">
          <ShieldCheck size={16} /> <span>{privacyCheck.msg}</span>
        </div>
      )}

      {/* Scores table */}
      <div>
        <h2 style={{ fontSize: 17, marginBottom: 10 }}>
          {scope === "all" ? "All Student Viva Scores" : "Your Viva Scores"}
        </h2>
        {loading ? (
          <div className="empty-state">Loading scores...</div>
        ) : scores.length === 0 ? (
          <div className="empty-state">No viva scores recorded yet.</div>
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Student</th>
                  <th>Experiment</th>
                  <th>Module</th>
                  <th>Score</th>
                  <th>Key Gaps</th>
                </tr>
              </thead>
              <tbody>
                {scores.map((s) => (
                  <tr key={s.id}>
                    <td>
                      <div style={{ fontWeight: 600 }}>{s.student_name}</div>
                      <div style={{ fontSize: 12, color: "var(--ink-muted)" }}>{s.student_email}</div>
                    </td>
                    <td>{s.experiment_title}</td>
                    <td><span className="chip mono">{s.module}</span></td>
                    <td style={{ fontWeight: 700, color: "var(--accent)" }}>
                      {s.score} / {s.max_score}
                    </td>
                    <td style={{ fontSize: 12.75, color: "var(--ink-secondary)" }}>
                      {s.gaps?.length ? s.gaps.join("; ") : "None"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Microservice health */}
      <div>
        <h2 style={{ fontSize: 17, marginBottom: 10, display: "flex", alignItems: "center", gap: 8 }}>
          <Activity size={17} style={{ color: "var(--accent)" }} />
          Microservice Health Status
        </h2>
        <div className="grid-3">
          {(serviceHealth || []).map((svc) => (
            <div key={svc.name} className="panel panel-tight">
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 6 }}>
                <strong style={{ fontSize: 14 }}>{svc.name}</strong>
                <span className={`status-chip ${svc.status === "ok" ? "ok" : "err"}`}>
                  <span className="status-dot" />
                  {svc.status}
                </span>
              </div>
              <div className="mono" style={{ fontSize: 11.5, color: "var(--ink-muted)" }}>
                {svc.endpoint}
              </div>
              {svc.detail && (
                <div style={{ fontSize: 12, color: "var(--ink-secondary)", marginTop: 6 }}>
                  {svc.detail}
                </div>
              )}
            </div>
          ))}
        </div>
      </div>

      {/* Admin Users list */}
      {user?.role === "admin" && users.length > 0 && (
        <div>
          <h2 style={{ fontSize: 17, marginBottom: 10, display: "flex", alignItems: "center", gap: 8 }}>
            <Users size={17} style={{ color: "var(--accent)" }} />
            Registered Accounts (Admin Only)
          </h2>
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Name</th>
                  <th>Email</th>
                  <th>Role</th>
                </tr>
              </thead>
              <tbody>
                {users.map((u) => (
                  <tr key={u.user_id}>
                    <td style={{ fontWeight: 600 }}>{u.full_name}</td>
                    <td className="mono" style={{ fontSize: 12.5 }}>{u.email}</td>
                    <td><span className="chip">{u.role}</span></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
