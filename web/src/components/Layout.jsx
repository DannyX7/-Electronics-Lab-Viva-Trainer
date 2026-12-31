import { useState } from "react";
import {
  Activity,
  BookOpen,
  ChevronDown,
  ClipboardCheck,
  ClipboardList,
  FlaskConical,
  HelpCircle,
  LayoutDashboard,
  LogOut,
  Menu,
  Mic,
  Palette,
  ShieldCheck,
  Users,
  X,
  Zap,
} from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { useTheme } from "../context/ThemeContext";

const STUDENT_TOOLS = [
  { id: "module1", title: "Viva & Circuit Studio", desc: "Concept Q&A, voice practice, demo clips & breadboard check", icon: Mic },
  { id: "module2", title: "Question & Study Tools", desc: "Topic finder, practice viva prompts & procedure notes", icon: HelpCircle },
  { id: "module3", title: "Lab Manuals & Datasheets", desc: "Verified specs, pinouts, formulas & lab procedures", icon: BookOpen },
  { id: "module4", title: "Answer Evaluator", desc: "Instant structured feedback on written or oral answers", icon: ClipboardCheck },
];

const INSTRUCTOR_TOOLS = [
  { id: "module2", title: "Question Builder", desc: "Generate syllabus viva prompts & condense lab procedures", icon: HelpCircle },
  { id: "module3", title: "Lab Manuals & Datasheets", desc: "Inspect verified reference sheets & component specs", icon: BookOpen },
];

const ADMIN_NAV = [
  { id: "admin_overview", label: "System Overview", icon: LayoutDashboard },
  { id: "admin_users", label: "Users & Roles", icon: Users },
  { id: "admin_audit", label: "Score Audit", icon: ShieldCheck },
];

const INSTRUCTOR_NAV = [
  { id: "instructor_grading", label: "Gradebook", icon: ClipboardList },
  { id: "instructor_experiments", label: "Experiments", icon: FlaskConical },
  { id: "instructor_faqs", label: "Viva FAQs", icon: HelpCircle },
];

export default function Layout({ activePage, onNavigate, serviceHealth, children }) {
  const { user, logout } = useAuth();
  const { theme, setTheme, themes } = useTheme();
  const [menuOpen, setMenuOpen] = useState(false);
  const [themeOpen, setThemeOpen] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  const role = user?.role || "student";
  const isAdmin = role === "admin";
  const isInstructor = role === "lab_instructor";

  const homePage = isAdmin ? "admin_overview" : isInstructor ? "instructor_grading" : "experiments";
  const statusPage = isAdmin ? "admin_overview" : isInstructor ? "instructor_library" : "scores";
  const toolLinks = isInstructor ? INSTRUCTOR_TOOLS : STUDENT_TOOLS;
  const isToolPage = activePage.startsWith("module");

  const healthyCount = serviceHealth ? serviceHealth.filter((s) => s.status === "ok").length : 0;
  const totalCount = serviceHealth ? serviceHealth.length : 0;

  function go(id) {
    onNavigate(id);
    setMenuOpen(false);
    setMobileOpen(false);
  }

  return (
    <div className="vv-page-root">
      <div className="vv-window-aura" aria-hidden="true" />

      <header className="vv-header">
        <div className="vv-header-inner">
          <div className="vv-header-left">
            <button type="button" className="vv-brand" onClick={() => go(homePage)}>
              <span className="vv-brand-mark">
                <Zap size={16} strokeWidth={2.3} />
              </span>
              <span>VoltViva</span>
            </button>

            <nav className="vv-nav" aria-label="Primary navigation">
              {!isAdmin && !isInstructor && (
                <>
                  <button
                    type="button"
                    className={`vv-nav-btn ${activePage === "experiments" ? "active" : ""}`}
                    onClick={() => go("experiments")}
                  >
                    <FlaskConical size={15} /> Labs &amp; Reference
                  </button>

                  <div className="vv-dropdown-wrap">
                    <button
                      type="button"
                      className={`vv-nav-btn ${isToolPage ? "active" : ""}`}
                      onClick={() => { setMenuOpen((v) => !v); setThemeOpen(false); }}
                    >
                      Practice Tools <ChevronDown size={14} />
                    </button>
                    {menuOpen && (
                      <div className="vv-dropdown" role="menu">
                        {STUDENT_TOOLS.map((m) => {
                          const Icon = m.icon;
                          return (
                            <button key={m.id} type="button" className="vv-dropdown-item" onClick={() => go(m.id)}>
                              <span className="vv-dropdown-ico"><Icon size={16} /></span>
                              <span>
                                <strong>{m.title}</strong>
                                <span>{m.desc}</span>
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    )}
                  </div>

                  <button
                    type="button"
                    className={`vv-nav-btn ${activePage === "scores" ? "active" : ""}`}
                    onClick={() => go("scores")}
                  >
                    <ShieldCheck size={15} /> Scores
                  </button>
                </>
              )}

              {isInstructor && (
                <>
                  {INSTRUCTOR_NAV.map((item) => {
                    const Icon = item.icon;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        className={`vv-nav-btn ${activePage === item.id ? "active" : ""}`}
                        onClick={() => go(item.id)}
                      >
                        <Icon size={15} /> {item.label}
                      </button>
                    );
                  })}

                  <div className="vv-dropdown-wrap">
                    <button
                      type="button"
                      className={`vv-nav-btn ${isToolPage || activePage === "instructor_library" ? "active" : ""}`}
                      onClick={() => { setMenuOpen((v) => !v); setThemeOpen(false); }}
                    >
                      Reference Tools <ChevronDown size={14} />
                    </button>
                    {menuOpen && (
                      <div className="vv-dropdown" role="menu">
                        <button
                          type="button"
                          className="vv-dropdown-item"
                          onClick={() => go("instructor_library")}
                        >
                          <span className="vv-dropdown-ico"><BookOpen size={16} /></span>
                          <span>
                            <strong>Manual Library Sync</strong>
                            <span>Refresh searchable manuals &amp; datasheets</span>
                          </span>
                        </button>
                        {INSTRUCTOR_TOOLS.map((m) => {
                          const Icon = m.icon;
                          return (
                            <button key={m.id} type="button" className="vv-dropdown-item" onClick={() => go(m.id)}>
                              <span className="vv-dropdown-ico"><Icon size={16} /></span>
                              <span>
                                <strong>{m.title}</strong>
                                <span>{m.desc}</span>
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    )}
                  </div>
                </>
              )}

              {isAdmin &&
                ADMIN_NAV.map((item) => {
                  const Icon = item.icon;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      className={`vv-nav-btn ${activePage === item.id ? "active" : ""}`}
                      onClick={() => go(item.id)}
                    >
                      <Icon size={15} /> {item.label}
                    </button>
                  );
                })}
            </nav>
          </div>

          <div className="vv-header-right">
            {totalCount > 0 && (
              <button
                type="button"
                className={`status-chip ${healthyCount === totalCount ? "ok" : "warn"}`}
                style={{ cursor: "pointer" }}
                onClick={() => go(statusPage)}
                title="View lab platform status"
              >
                <Activity size={13} />
                <span>{healthyCount === totalCount ? "Lab Online" : `${healthyCount}/${totalCount} Online`}</span>
              </button>
            )}

            <div className="vv-dropdown-wrap">
              <button
                id="btn-theme-toggle"
                type="button"
                className="vv-icon-btn"
                title="Switch color theme"
                aria-label="Switch color theme"
                onClick={() => { setThemeOpen((v) => !v); setMenuOpen(false); }}
              >
                <Palette size={16} />
              </button>
              {themeOpen && (
                <div className="vv-theme-menu" role="menu">
                  <div className="vv-micro-label" style={{ padding: "4px 10px 6px" }}>Themes</div>
                  {themes.map((t) => (
                    <button
                      key={t.id}
                      type="button"
                      className={`vv-theme-opt ${theme === t.id ? "active" : ""}`}
                      onClick={() => { setTheme(t.id); setThemeOpen(false); }}
                    >
                      <span className="vv-swatch" style={{ background: t.swatch }} />
                      <span style={{ minWidth: 0 }}>
                        <strong style={{ display: "block", fontSize: 13 }}>{t.name}</strong>
                        <span style={{ display: "block", fontSize: 11.5, color: "var(--ink-muted)" }}>{t.desc}</span>
                      </span>
                    </button>
                  ))}
                </div>
              )}
            </div>

            <span className="vv-chip" style={{ textTransform: "capitalize" }}>
              {role.replace("_", " ")}
            </span>

            <button
              id="btn-logout"
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={logout}
            >
              <LogOut size={14} /> Sign out
            </button>

            <button
              type="button"
              className="vv-icon-btn vv-mobile-btn"
              onClick={() => setMobileOpen((v) => !v)}
              aria-label="Toggle navigation"
            >
              {mobileOpen ? <X size={17} /> : <Menu size={17} />}
            </button>
          </div>
        </div>
        <div className="vv-grad-ribbon" />

        {mobileOpen && (
          <div className="vv-mobile-drawer">
            {!isAdmin && !isInstructor && (
              <>
                <button type="button" className={`vv-nav-btn ${activePage === "experiments" ? "active" : ""}`} onClick={() => go("experiments")}>Labs &amp; Reference</button>
                {STUDENT_TOOLS.map((m) => (
                  <button key={m.id} type="button" className={`vv-nav-btn ${activePage === m.id ? "active" : ""}`} onClick={() => go(m.id)}>
                    {m.title}
                  </button>
                ))}
                <button type="button" className={`vv-nav-btn ${activePage === "scores" ? "active" : ""}`} onClick={() => go("scores")}>Scores</button>
              </>
            )}

            {isInstructor && (
              <>
                {INSTRUCTOR_NAV.map((item) => (
                  <button key={item.id} type="button" className={`vv-nav-btn ${activePage === item.id ? "active" : ""}`} onClick={() => go(item.id)}>
                    {item.label}
                  </button>
                ))}
                <button type="button" className={`vv-nav-btn ${activePage === "instructor_library" ? "active" : ""}`} onClick={() => go("instructor_library")}>Manual Library Sync</button>
                {toolLinks.map((m) => (
                  <button key={m.id} type="button" className={`vv-nav-btn ${activePage === m.id ? "active" : ""}`} onClick={() => go(m.id)}>
                    {m.title}
                  </button>
                ))}
              </>
            )}

            {isAdmin &&
              ADMIN_NAV.map((item) => (
                <button key={item.id} type="button" className={`vv-nav-btn ${activePage === item.id ? "active" : ""}`} onClick={() => go(item.id)}>
                  {item.label}
                </button>
              ))}
          </div>
        )}
      </header>

      <main className={activePage === "experiments" ? "" : "page-content"} style={{ flex: 1 }}>
        {children}
      </main>

      <footer className="vv-footer">
        <div className="vv-footer-inner">
          <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
            <span className="status-dot" style={{ color: "var(--success)" }} />
            <span>
              <strong>VoltViva</strong> · Department of Electronics Engineering ·{" "}
              {isAdmin ? "Admin Console" : isInstructor ? "Instructor Workbench" : "Practical & Viva Portal"}
            </span>
          </div>
          <span>Signed in as <strong style={{ color: "var(--ink-primary)" }}>{user?.full_name}</strong></span>
        </div>
      </footer>
    </div>
  );
}
