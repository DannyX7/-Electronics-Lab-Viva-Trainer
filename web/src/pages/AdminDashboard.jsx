import { useEffect, useState } from "react";
import {
  Activity,
  AlertCircle,
  CheckCircle2,
  ClipboardList,
  Database,
  Loader2,
  Plus,
  RefreshCw,
  ShieldCheck,
  Trash2,
  Users,
} from "lucide-react";
import { api, extractErrorMessage } from "../api/client";
import { useAuth } from "../context/AuthContext";

const FRIENDLY_NAMES = {
  "auth-service": "Lab Portal & Accounts",
  "module1-service": "Viva & Circuit Studio",
  "module2-service": "Question & Study Tools",
  "module3-service": "Lab Manuals & Datasheets",
  "module4-service": "Answer Evaluator",
};

export default function AdminDashboard({ serviceHealth, onRefreshHealth, initialTab = "overview" }) {
  const { user: currentUser } = useAuth();
  const [tab, setTab] = useState(initialTab);
  const [summary, setSummary] = useState(null);
  const [users, setUsers] = useState([]);
  const [scores, setScores] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [submitting, setSubmitting] = useState(false);

  // Create User Form
  const [newName, setNewName] = useState("");
  const [newEmail, setNewEmail] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [newRole, setNewRole] = useState("student");

  useEffect(() => {
    setTab(initialTab);
  }, [initialTab]);

  async function loadAll() {
    setLoading(true);
    setError("");
    try {
      const [sumRes, uRes, sRes] = await Promise.all([
        api.get("/auth/admin/summary"),
        api.get("/auth/users"),
        api.get("/auth/scores"),
      ]);
      setSummary(sumRes.data);
      setUsers(uRes.data.users || []);
      setScores(sRes.data.scores || []);
    } catch (err) {
      setError(extractErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadAll();
  }, []);

  function flash(msg) {
    setNotice(msg);
    setTimeout(() => setNotice(""), 4000);
  }

  async function handleCreateUser(e) {
    e.preventDefault();
    setError("");
    setSubmitting(true);
    try {
      await api.post("/auth/users", {
        full_name: newName.trim(),
        email: newEmail.trim(),
        password: newPassword,
        role: newRole,
      });
      setNewName("");
      setNewEmail("");
      setNewPassword("");
      setNewRole("student");
      flash("Account created and stored in MongoDB.");
      await loadAll();
    } catch (err) {
      setError(extractErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  }

  async function handleRoleChange(userId, nextRole) {
    setError("");
    try {
      await api.patch(`/auth/users/${userId}/role`, { role: nextRole });
      flash("User role updated in database.");
      await loadAll();
    } catch (err) {
      setError(extractErrorMessage(err));
    }
  }

  async function handleDeleteUser(userId) {
    setError("");
    try {
      await api.delete(`/auth/users/${userId}`);
      flash("Account removed and active sessions revoked.");
      await loadAll();
    } catch (err) {
      setError(extractErrorMessage(err));
    }
  }

  async function handleRefreshIndex() {
    setError("");
    setSubmitting(true);
    try {
      const { data } = await api.post("/m3/ingest", {
        chunk_size: 500,
        chunk_overlap: 100,
        include_mongodb: true,
      });
      const synced = data?.mongo_synced;
      if (synced && synced.status === "connected") {
        flash(
          `Reference library index refreshed (${data.total_chunks} entries, ${synced.experiments} live labs & ${synced.faqs} new FAQs synced).`
        );
      } else {
        flash(`Reference library index refreshed (${data?.total_chunks ?? 0} entries).`);
      }
    } catch (err) {
      setError(extractErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  }

  const onlineCount = (serviceHealth || []).filter((s) => s.status === "ok").length;

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 22 }}>
      <div className="page-header" style={{ marginBottom: 0 }}>
        <div>
          <div className="vv-eyebrow">Admin Operations</div>
          <h1>Portal Administration &amp; <span className="vv-heading-muted">Access Control.</span></h1>
          <p>
            Manage registered student, instructor, and admin accounts, monitor live lab service
            availability, and audit database records.
          </p>
        </div>
        <div style={{ display: "flex", gap: 8 }}>
          <button type="button" className="btn btn-secondary btn-sm" onClick={() => { loadAll(); onRefreshHealth?.(); }}>
            <RefreshCw size={14} /> Refresh All
          </button>
        </div>
      </div>

      {error && (
        <div className="alert alert-error" role="alert">
          <AlertCircle size={16} style={{ flexShrink: 0, marginTop: 2 }} />
          <span>{error}</span>
        </div>
      )}
      {notice && (
        <div className="alert alert-success" role="status">
          <CheckCircle2 size={16} style={{ flexShrink: 0, marginTop: 2 }} />
          <span>{notice}</span>
        </div>
      )}

      <div className="grid-4">
        <div className="metric-tile">
          <div className="metric-label">Total Accounts</div>
          <div className="metric-val" style={{ color: "var(--accent)" }}>{summary?.total_users ?? users.length}</div>
          <div className="metric-sub">
            {summary ? `${summary.users_by_role.student} std · ${summary.users_by_role.lab_instructor} inst · ${summary.users_by_role.admin} adm` : "Stored in MongoDB"}
          </div>
        </div>
        <div className="metric-tile">
          <div className="metric-label">Active Sessions</div>
          <div className="metric-val">{summary?.active_sessions ?? "—"}</div>
          <div className="metric-sub">Unrevoked refresh tokens</div>
        </div>
        <div className="metric-tile">
          <div className="metric-label">Lab Content</div>
          <div className="metric-val">{summary ? `${summary.total_experiments} / ${summary.total_faqs}` : "—"}</div>
          <div className="metric-sub">Experiments / FAQs</div>
        </div>
        <div className="metric-tile">
          <div className="metric-label">Services Online</div>
          <div className="metric-val" style={{ color: onlineCount === (serviceHealth?.length || 0) ? "var(--success)" : "var(--amber)" }}>
            {onlineCount}/{(serviceHealth || []).length}
          </div>
          <div className="metric-sub">Live health checks</div>
        </div>
      </div>

      <div className="tabs" role="tablist">
        <button type="button" className={`tab-btn ${tab === "overview" ? "active" : ""}`} onClick={() => setTab("overview")}>
          <Activity size={15} /> System Health &amp; Overview
        </button>
        <button type="button" className={`tab-btn ${tab === "users" ? "active" : ""}`} onClick={() => setTab("users")}>
          <Users size={15} /> User &amp; Role Management
        </button>
        <button type="button" className={`tab-btn ${tab === "audit" ? "active" : ""}`} onClick={() => setTab("audit")}>
          <ClipboardList size={15} /> Score Records Audit
        </button>
      </div>

      {loading && <div className="empty-state">Loading administration console...</div>}

      {!loading && tab === "overview" && (
        <div style={{ display: "flex", flexDirection: "column", gap: 18 }}>
          <div className="grid-3">
            {(serviceHealth || []).map((svc) => (
              <div key={svc.name} className="panel panel-tight">
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8 }}>
                  <strong style={{ fontSize: 14 }}>{FRIENDLY_NAMES[svc.name] || svc.name}</strong>
                  <span className={`status-chip ${svc.status === "ok" ? "ok" : "err"}`}>
                    <span className="status-dot" />
                    {svc.status === "ok" ? "online" : svc.status}
                  </span>
                </div>
              </div>
            ))}
          </div>

          <div className="grid-2">
            <div className="panel">
              <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 6 }}>
                <Database size={17} style={{ color: "var(--accent)" }} />
                <h3 className="panel-title" style={{ margin: 0 }}>Database Collections</h3>
              </div>
              <p className="panel-desc">All portal records persist automatically inside MongoDB.</p>
              <div className="chip-list">
                <span className="chip mono">users ({summary?.total_users ?? 0})</span>
                <span className="chip mono">refresh_tokens ({summary?.active_sessions ?? 0} active)</span>
                <span className="chip mono">experiments ({summary?.total_experiments ?? 0})</span>
                <span className="chip mono">faqs ({summary?.total_faqs ?? 0})</span>
                <span className="chip mono">scores ({summary?.total_scores ?? 0})</span>
              </div>
            </div>
            <div className="panel">
              <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 6 }}>
                <ShieldCheck size={17} style={{ color: "var(--accent)" }} />
                <h3 className="panel-title" style={{ margin: 0 }}>Reference Library Maintenance</h3>
              </div>
              <p className="panel-desc">Re-index lab manuals, component datasheets, and guides after updates.</p>
              <button type="button" className="btn btn-primary btn-sm" onClick={handleRefreshIndex} disabled={submitting}>
                {submitting ? <Loader2 size={14} className="spin" /> : <RefreshCw size={14} />}
                Refresh Reference Index
              </button>
            </div>
          </div>
        </div>
      )}

      {!loading && tab === "users" && (
        <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
          <form className="panel" onSubmit={handleCreateUser}>
            <h3 className="panel-title">Create New Account</h3>
            <p className="panel-desc">Provision student, lab instructor, or administrator accounts directly into the database.</p>
            <div className="grid-4">
              <div className="field">
                <label htmlFor="adm-name">Full Name</label>
                <input id="adm-name" type="text" value={newName} onChange={(e) => setNewName(e.target.value)} required />
              </div>
              <div className="field">
                <label htmlFor="adm-email">Email</label>
                <input id="adm-email" type="email" value={newEmail} onChange={(e) => setNewEmail(e.target.value)} required />
              </div>
              <div className="field">
                <label htmlFor="adm-pass">Password (8+ chars)</label>
                <input id="adm-pass" type="password" value={newPassword} onChange={(e) => setNewPassword(e.target.value)} required />
              </div>
              <div className="field">
                <label htmlFor="adm-role">Role</label>
                <select id="adm-role" value={newRole} onChange={(e) => setNewRole(e.target.value)}>
                  <option value="student">Student</option>
                  <option value="lab_instructor">Lab Instructor</option>
                  <option value="admin">Admin</option>
                </select>
              </div>
            </div>
            <button type="submit" className="btn btn-primary" disabled={submitting}>
              {submitting ? <Loader2 size={15} className="spin" /> : <Plus size={15} />}
              Add Account
            </button>
          </form>

          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Name</th>
                  <th>Email</th>
                  <th>Role</th>
                  <th>Created</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {users.map((u) => {
                  const isSelf = u.user_id === currentUser?.user_id;
                  return (
                    <tr key={u.user_id}>
                      <td style={{ fontWeight: 600 }}>
                        {u.full_name} {isSelf && <span className="chip" style={{ marginLeft: 4 }}>You</span>}
                      </td>
                      <td className="mono" style={{ fontSize: 12.5 }}>{u.email}</td>
                      <td>
                        <select
                          aria-label={`Role for ${u.email}`}
                          value={u.role}
                          disabled={isSelf}
                          onChange={(e) => handleRoleChange(u.user_id, e.target.value)}
                          style={{ padding: "5px 8px", borderRadius: 6, border: "1px solid var(--line-strong)", background: "var(--bg-panel)" }}
                        >
                          <option value="student">student</option>
                          <option value="lab_instructor">lab_instructor</option>
                          <option value="admin">admin</option>
                        </select>
                      </td>
                      <td style={{ fontSize: 12, color: "var(--ink-muted)" }}>
                        {u.created_at ? new Date(u.created_at).toLocaleDateString() : "—"}
                      </td>
                      <td>
                        <button
                          type="button"
                          className="btn btn-ghost btn-sm"
                          disabled={isSelf}
                          onClick={() => handleDeleteUser(u.user_id)}
                          title={isSelf ? "Cannot delete active admin" : "Delete user"}
                        >
                          <Trash2 size={14} style={{ color: isSelf ? "var(--ink-muted)" : "var(--danger)" }} />
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {!loading && tab === "audit" && (
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Student</th>
                <th>Experiment</th>
                <th>Score</th>
                <th>Graded By</th>
                <th>Notes</th>
              </tr>
            </thead>
            <tbody>
              {scores.length === 0 ? (
                <tr><td colSpan={5} style={{ textAlign: "center", padding: 26, color: "var(--ink-muted)" }}>No score records yet.</td></tr>
              ) : scores.map((s) => (
                <tr key={s.id}>
                  <td>
                    <div style={{ fontWeight: 600 }}>{s.student_name}</div>
                    <div style={{ fontSize: 12, color: "var(--ink-muted)" }}>{s.student_email}</div>
                  </td>
                  <td>{s.experiment_title}</td>
                  <td style={{ fontWeight: 700, color: "var(--accent)" }}>{s.score} / {s.max_score}</td>
                  <td className="mono" style={{ fontSize: 12 }}>{s.graded_by || "practice"}</td>
                  <td style={{ fontSize: 12.5, color: "var(--ink-secondary)" }}>{s.gaps?.length ? s.gaps.join("; ") : "Complete"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
