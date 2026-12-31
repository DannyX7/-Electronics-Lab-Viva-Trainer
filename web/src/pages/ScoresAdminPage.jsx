import { useEffect, useState } from "react";
import { Activity, AlertCircle, Lock, RefreshCw, ShieldCheck, Users } from "lucide-react";
import { api, extractErrorMessage } from "../api/client";
import { useAuth } from "../context/AuthContext";

const FRIENDLY_NAMES = {
  "auth-service": "Lab Portal & Accounts",
  "module1-service": "Viva & Circuit Studio",
  "module2-service": "Question & Study Tools",
  "module3-service": "Lab Manuals & Datasheets",
  "module4-service": "Answer Evaluator",
};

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
    return () => { active = false; };
  }, [user]);

  async function testUnauthorizedStudentAccess() {
    setPrivacyCheck(null);
    try {
      await api.get("/auth/scores/000000000000000000000000");
      setPrivacyCheck({ ok: true, msg: "Access permitted for instructor/admin account." });
    } catch (err) {
      setPrivacyCheck({
        ok: false,
        status: err.response?.status,
        msg: extractErrorMessage(err),
      });
    }
  }

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 22 }}>
      <div className="page-header" style={{ marginBottom: 0 }}>
        <div>
          <div className="vv-eyebrow">Lab Records</div>
          <h1>Viva <span className="vv-heading-muted">Scores.</span></h1>
          <p>
            Individual scores remain private to each student and their assigned lab instructor.
          </p>
        </div>
        <button type="button" className="btn btn-secondary btn-sm" onClick={onRefreshHealth}>
          <RefreshCw size={14} /> Refresh Status
        </button>
      </div>

      {error && (
        <div className="alert alert-error">
          <AlertCircle size={16} /> <span>{error}</span>
        </div>
      )}

      <div className="panel panel-tight" style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 16, flexWrap: "wrap" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
          <Lock size={18} style={{ color: "var(--accent)" }} />
          <div>
            <div style={{ fontWeight: 600, fontSize: 14 }}>Student Record Privacy</div>
            <div style={{ fontSize: 12.75, color: "var(--ink-secondary)" }}>
              Signed in as <strong>{user?.email}</strong> · Viewing:{" "}
              <strong>{scope === "all" ? "All lab students" : "Your records only"}</strong>
            </div>
          </div>
        </div>
        <button type="button" className="btn btn-secondary btn-sm" onClick={testUnauthorizedStudentAccess}>
          <ShieldCheck size={14} /> Verify Privacy
        </button>
      </div>

      {privacyCheck && !privacyCheck.ok && (
        <div className="alert alert-success" style={{ marginBottom: 0 }}>
          <ShieldCheck size={16} />
          <span>Access blocked (HTTP {privacyCheck.status}): {privacyCheck.msg}</span>
        </div>
      )}
      {privacyCheck && privacyCheck.ok && (
        <div className="alert alert-info" style={{ marginBottom: 0 }}>
          <ShieldCheck size={16} /> <span>{privacyCheck.msg}</span>
        </div>
      )}

      <div>
        <h2 style={{ fontSize: 17, marginBottom: 10 }}>
          {scope === "all" ? "Class Viva Attempts" : "Your Viva Attempts"}
        </h2>
        {loading ? (
          <div className="empty-state">Loading viva records...</div>
        ) : scores.length === 0 ? (
          <div className="empty-state">No viva scores recorded yet.</div>
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Student</th>
                  <th>Experiment</th>
                  <th>Score</th>
                  <th>Feedback Notes</th>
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
                    <td style={{ fontWeight: 700, color: "var(--accent)" }}>
                      {s.score} / {s.max_score}
                    </td>
                    <td style={{ fontSize: 12.75, color: "var(--ink-secondary)" }}>
                      {s.gaps?.length ? s.gaps.join("; ") : "Complete"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <div>
        <h2 style={{ fontSize: 17, marginBottom: 10, display: "flex", alignItems: "center", gap: 8 }}>
          <Activity size={17} style={{ color: "var(--accent)" }} />
          Lab Workbench Status
        </h2>
        <div className="grid-3">
          {(serviceHealth || []).map((svc) => (
            <div key={svc.name} className="panel panel-tight">
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <strong style={{ fontSize: 14 }}>{FRIENDLY_NAMES[svc.name] || svc.name}</strong>
                <span className={`status-chip ${svc.status === "ok" ? "ok" : "err"}`}>
                  <span className="status-dot" />
                  {svc.status === "ok" ? "online" : svc.status}
                </span>
              </div>
            </div>
          ))}
        </div>
      </div>

      {user?.role === "admin" && users.length > 0 && (
        <div>
          <h2 style={{ fontSize: 17, marginBottom: 10, display: "flex", alignItems: "center", gap: 8 }}>
            <Users size={17} style={{ color: "var(--accent)" }} />
            Registered Lab Accounts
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
