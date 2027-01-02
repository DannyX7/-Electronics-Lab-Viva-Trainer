import { useEffect, useState } from "react";
import { AlertCircle, ArrowRight, CheckCircle2, Loader2, Palette, Zap } from "lucide-react";
import { DEMO_ACCOUNTS, useAuth } from "../context/AuthContext";
import { useTheme } from "../context/ThemeContext";
import { extractErrorMessage } from "../api/client";

export default function LoginPage({ onGoSignUp, initialEmail = "", notice = "" }) {
  const { login, loading } = useAuth();
  const { theme, setTheme, themes } = useTheme();
  const [email, setEmail] = useState(initialEmail || DEMO_ACCOUNTS[0].email);
  const [password, setPassword] = useState(initialEmail ? "" : DEMO_ACCOUNTS[0].password);
  const [selectedRole, setSelectedRole] = useState(initialEmail ? "" : DEMO_ACCOUNTS[0].key);
  const [error, setError] = useState("");
  const [infoNotice, setInfoNotice] = useState(notice);

  useEffect(() => {
    if (initialEmail) {
      setEmail(initialEmail);
      setPassword("");
      setSelectedRole("");
    }
    setInfoNotice(notice);
  }, [initialEmail, notice]);

  function pickDemo(acc) {
    setSelectedRole(acc.key);
    setEmail(acc.email);
    setPassword(acc.password);
    setError("");
    setInfoNotice("");
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");
    setInfoNotice("");
    try {
      await login(email, password);
    } catch (err) {
      setError(extractErrorMessage(err));
    }
  }

  return (
    <div className="login-shell">
      <div className="vv-window-aura" aria-hidden="true" />

      <div className="login-grid">
        <section className="login-visual" aria-label="Laboratory preview">
          <img
            src="/images/workbench-hero.jpg"
            alt="Electronics laboratory bench with breadboard, multimeter, and oscilloscope"
          />
          <div className="login-visual-copy">
            <div className="vv-eyebrow" style={{ background: "rgba(255,255,255,0.16)", color: "#fff", borderColor: "rgba(255,255,255,0.3)" }}>
              Electronics Lab Track
            </div>
            <h1>Pass your electronics lab practicals and viva.</h1>
            <p>
              Dedicated workspaces for students, lab instructors, and administrators — manage
              practicals, grade vivas, review component datasheets, and administer lab accounts.
            </p>
          </div>
        </section>

        <section className="login-panel">
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 22 }}>
            <div className="vv-brand" style={{ cursor: "default" }}>
              <span className="vv-brand-mark"><Zap size={16} strokeWidth={2.3} /></span>
              <span>VoltViva</span>
            </div>
            <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
              <Palette size={14} style={{ color: "var(--ink-muted)" }} />
              {themes.map((t) => (
                <button
                  key={t.id}
                  type="button"
                  title={t.name}
                  aria-label={`Switch to ${t.name}`}
                  onClick={() => setTheme(t.id)}
                  style={{
                    width: 18,
                    height: 18,
                    borderRadius: "50%",
                    background: t.swatch,
                    border: theme === t.id ? "2px solid var(--ink-primary)" : "1px solid var(--line)",
                    cursor: "pointer",
                    padding: 0,
                  }}
                />
              ))}
            </div>
          </div>

          <h2 style={{ fontSize: 23, fontWeight: 700, marginBottom: 6 }}>Sign in to the lab portal</h2>
          <p style={{ fontSize: 13.75, color: "var(--ink-secondary)", marginBottom: 18 }}>
            Choose a portal account or enter your university credentials.
          </p>

          <div className="vv-micro-label" style={{ marginBottom: 8 }}>Demo Accounts</div>
          <div className="demo-btn-row">
            {DEMO_ACCOUNTS.map((acc) => (
              <button
                key={acc.key}
                id={`demo-${acc.key}`}
                type="button"
                className={`demo-role-btn ${selectedRole === acc.key ? "active" : ""}`}
                onClick={() => pickDemo(acc)}
              >
                <strong>{acc.label}</strong>
                <span>{acc.desc}</span>
              </button>
            ))}
          </div>

          {infoNotice && (
            <div className="alert alert-success" role="status">
              <CheckCircle2 size={16} style={{ flexShrink: 0, marginTop: 2 }} />
              <span>{infoNotice}</span>
            </div>
          )}

          {error && (
            <div className="alert alert-error" role="alert">
              <AlertCircle size={16} style={{ flexShrink: 0, marginTop: 2 }} />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit}>
            <div className="field">
              <label htmlFor="login-email">University Email</label>
              <input
                id="login-email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
            </div>
            <div className="field">
              <label htmlFor="login-password">Password</label>
              <input
                id="login-password"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
              />
            </div>
            <button
              id="btn-login-submit"
              type="submit"
              className="btn btn-primary btn-full btn-lg"
              disabled={loading}
              style={{ marginTop: 4 }}
            >
              {loading ? <Loader2 size={16} className="spin" /> : <ArrowRight size={16} />}
              {loading ? "Signing in..." : "Enter Lab Portal"}
            </button>
          </form>

          <div style={{ marginTop: 18, textAlign: "center", fontSize: 13.5, color: "var(--ink-secondary)" }}>
            New to VoltViva?{" "}
            <button
              id="btn-go-signup"
              type="button"
              onClick={onGoSignUp}
              style={{
                border: 0,
                background: "transparent",
                color: "var(--accent)",
                fontWeight: 600,
                cursor: "pointer",
                padding: 0,
                textDecoration: "underline",
              }}
            >
              Create an account
            </button>
          </div>
        </section>
      </div>
    </div>
  );
}
