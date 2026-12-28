import { useState } from "react";
import { AlertCircle, ArrowRight, Loader2, Zap } from "lucide-react";
import { DEMO_ACCOUNTS, useAuth } from "../context/AuthContext";
import { extractErrorMessage } from "../api/client";

export default function LoginPage() {
  const { login, loading } = useAuth();
  const [email, setEmail] = useState(DEMO_ACCOUNTS[0].email);
  const [password, setPassword] = useState(DEMO_ACCOUNTS[0].password);
  const [selectedRole, setSelectedRole] = useState(DEMO_ACCOUNTS[0].key);
  const [error, setError] = useState("");

  function pickDemo(acc) {
    setSelectedRole(acc.key);
    setEmail(acc.email);
    setPassword(acc.password);
    setError("");
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");
    try {
      await login(email, password);
    } catch (err) {
      setError(extractErrorMessage(err));
    }
  }

  return (
    <div className="login-shell">
      <section className="login-visual" aria-label="Laboratory preview">
        <img
          src="/images/workbench-hero.jpg"
          alt="University electronics laboratory bench with breadboard, multimeter, and oscilloscope"
        />
        <div className="login-visual-copy">
          <div className="eyebrow">Department of Electronics Engineering</div>
          <h1>Practice lab vivas before stepping up to the bench.</h1>
          <p>
            Review breadboard wiring, drill spoken circuit explanations, classify and generate viva
            questions with custom PyTorch transformers, and keep evaluation scores private with
            role-based access control.
          </p>
          <div className="login-meta-row">
            <div>
              <strong>5 Experiments</strong>
              <span>Preloaded lab syllabus</span>
            </div>
            <div>
              <strong>4 Modalities</strong>
              <span>Text, audio, video, image</span>
            </div>
            <div>
              <strong>3 Transformers</strong>
              <span>Trained from scratch</span>
            </div>
          </div>
        </div>
      </section>

      <section className="login-panel">
        <div className="login-card">
          <div className="brand-mark">
            <span className="brand-icon">
              <Zap size={18} strokeWidth={2.2} />
            </span>
            <div>
              <span className="brand-name">VoltViva</span>
              <span className="brand-sub">Electronics Lab Viva Trainer</span>
            </div>
          </div>

          <h2>Sign in to the lab portal</h2>
          <p className="login-subtitle">
            Use a demo role below or enter your registered credentials.
          </p>

          <div className="demo-roles">
            <div className="demo-label">Demo Accounts (Evaluators)</div>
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
          </div>

          <div className="divider-line">Credentials</div>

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
                autoComplete="email"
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
                autoComplete="current-password"
              />
            </div>

            <button
              id="btn-login-submit"
              type="submit"
              className="btn btn-primary btn-full"
              disabled={loading}
              style={{ marginTop: 6 }}
            >
              {loading ? <Loader2 size={16} className="spin" /> : <ArrowRight size={16} />}
              {loading ? "Signing in..." : "Sign in"}
            </button>
          </form>

          <p style={{ marginTop: 20, fontSize: 12, color: "var(--ink-muted)", lineHeight: 1.5 }}>
            Sessions issue short-lived 15-minute JWT access tokens paired with revocable refresh
            tokens. Passwords are hashed using Argon2id.
          </p>
        </div>
      </section>
    </div>
  );
}
