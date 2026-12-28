import { useState } from "react";
import {
  Activity,
  BookOpen,
  Cpu,
  FlaskConical,
  LogOut,
  Menu,
  Mic,
  ShieldCheck,
  Sparkles,
  X,
  Zap,
} from "lucide-react";
import { useAuth } from "../context/AuthContext";

const NAV_ITEMS = [
  { id: "experiments", label: "Lab Experiments", section: "Workspace", icon: FlaskConical },
  { id: "module1", label: "Multimodal Trainer", section: "AI Modules", icon: Mic, tag: "M1" },
  { id: "module2", label: "Custom Transformers", section: "AI Modules", icon: Cpu, tag: "M2" },
  { id: "module3", label: "Lab Manual RAG", section: "AI Modules", icon: BookOpen, tag: "Day 3" },
  { id: "module4", label: "Offline Feedback LLM", section: "AI Modules", icon: Sparkles, tag: "Day 4" },
  { id: "scores", label: "Scores & Security", section: "Administration", icon: ShieldCheck },
];

export default function Layout({ activePage, onNavigate, serviceHealth, children }) {
  const { user, logout } = useAuth();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const initials = (user?.full_name || "U")
    .split(" ")
    .map((w) => w[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  const currentNav = NAV_ITEMS.find((n) => n.id === activePage) || NAV_ITEMS[0];
  const healthyCount = serviceHealth ? serviceHealth.filter((s) => s.status === "ok").length : 0;
  const totalCount = serviceHealth ? serviceHealth.length : 0;

  function renderSection(sectionName) {
    return (
      <div key={sectionName}>
        <div className="nav-section-label">{sectionName}</div>
        <div className="nav-list">
          {NAV_ITEMS.filter((item) => item.section === sectionName).map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.id}
                id={`nav-${item.id}`}
                type="button"
                className={`nav-item ${activePage === item.id ? "active" : ""}`}
                onClick={() => {
                  onNavigate(item.id);
                  setSidebarOpen(false);
                }}
              >
                <Icon size={17} strokeWidth={1.85} />
                <span>{item.label}</span>
                {item.tag && <span className="nav-tag">{item.tag}</span>}
              </button>
            );
          })}
        </div>
      </div>
    );
  }

  return (
    <div className="app-shell">
      <aside className={`sidebar ${sidebarOpen ? "open" : ""}`} aria-label="Primary navigation">
        <div className="brand-mark">
          <span className="brand-icon">
            <Zap size={18} strokeWidth={2.2} />
          </span>
          <div>
            <span className="brand-name">VoltViva</span>
            <span className="brand-sub">Electronics Lab Trainer</span>
          </div>
          {sidebarOpen && (
            <button
              type="button"
              className="btn-ghost"
              style={{ marginLeft: "auto", border: 0, cursor: "pointer", padding: 4 }}
              onClick={() => setSidebarOpen(false)}
              aria-label="Close navigation"
            >
              <X size={18} />
            </button>
          )}
        </div>

        <nav>
          {renderSection("Workspace")}
          {renderSection("AI Modules")}
          {renderSection("Administration")}
        </nav>

        <div className="sidebar-footer">
          <div className="user-tile">
            <span className="avatar">{initials}</span>
            <div className="user-meta">
              <strong>{user?.full_name || "Signed in user"}</strong>
              <span>{(user?.role || "").replace("_", " ")}</span>
            </div>
          </div>
          <button
            id="btn-logout"
            type="button"
            className="btn btn-secondary btn-full btn-sm"
            onClick={logout}
          >
            <LogOut size={14} />
            Sign out
          </button>
        </div>
      </aside>

      <div className="main-area">
        <header className="topbar">
          <div className="topbar-title">
            <button
              type="button"
              className="mobile-menu-btn"
              onClick={() => setSidebarOpen(true)}
              aria-label="Open navigation"
            >
              <Menu size={18} />
            </button>
            <span>VoltViva</span>
            <span>/</span>
            <strong>{currentNav.label}</strong>
          </div>

          <div className="topbar-actions">
            {totalCount > 0 && (
              <button
                type="button"
                className={`status-chip ${healthyCount === totalCount ? "ok" : healthyCount > 0 ? "warn" : "err"}`}
                style={{ cursor: "pointer" }}
                onClick={() => onNavigate("scores")}
                title="View microservice health status"
              >
                <Activity size={13} />
                <span>
                  {healthyCount}/{totalCount} services online
                </span>
              </button>
            )}
            <span className="status-chip">
              <span className="status-dot" style={{ color: "var(--accent)" }} />
              <span>{(user?.role || "").replace("_", " ")}</span>
            </span>
          </div>
        </header>

        <main className="page-content">{children}</main>
      </div>
    </div>
  );
}
