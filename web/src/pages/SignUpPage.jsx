import { useState } from "react";
import { AlertCircle, ArrowRight, Loader2, Palette, UserPlus, Zap } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { useTheme } from "../context/ThemeContext";
import { extractErrorMessage } from "../api/client";

export default function SignUpPage({ onGoLogin }) {
  const { register, loading } = useAuth();
  const { theme, setTheme, themes } = useTheme();
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [role, setRole] = useState("student");
  const [inviteCode, setInviteCode] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [error, setError] = useState("");

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");
    if (fullName.trim().length < 2) {
      setError("Please enter your full name (at least 2 characters).");
      return;
    }
    if (role === "lab_instructor" && !inviteCode.trim()) {
      setError("Please enter the faculty invite code provided by your lab administrator.");
      return;
    }
    if (password.length < 8) {
      setError("Password must be at least 8 characters long.");
      return;
    }
    if (password !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }
    try {
      const cleanEmail = email.trim();
      await register({
        full_name: fullName.trim(),
        email: cleanEmail,
        password,
        role,
        invite_code: role === "lab_instructor" ? inviteCode.trim() : undefined,
      });
      onGoLogin?.(cleanEmail, "Account created! Please sign in with your email and password.");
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
              Create Lab Account
            </div>
            <h1>Join your electronics lab workspace.</h1>
            <p>
              Students get guided practical drills, datasheets, and private viva records.
              Lab instructors get class grading, experiment publishing, and FAQ management tools.
            </p>
          </div>
        </section>

        <section className="login-panel">
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 18 }}>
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

          <h2 style={{ fontSize: 22, fontWeight: 700, marginBottom: 4 }}>Create an account</h2>
          <p style={{ fontSize: 13.5, color: "var(--ink-secondary)", marginBottom: 16 }}>
            Your account is saved securely in the lab database. Administrator accounts are assigned by an existing admin.
          </p>

          {error && (
            <div className="alert alert-error" role="alert">
              <AlertCircle size={16} style={{ flexShrink: 0, marginTop: 2 }} />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit}>
            <div className="field">
              <label htmlFor="signup-name">Full Name</label>
              <input
                id="signup-name"
                type="text"
                placeholder="e.g., Priya Patel"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                required
              />
            </div>

            <div className="field">
              <label htmlFor="signup-email">University Email</label>
              <input
                id="signup-email"
                type="email"
                placeholder="you@voltviva.edu"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
            </div>

            <div className="field">
              <label htmlFor="signup-role">Account Role</label>
              <select
                id="signup-role"
                value={role}
                onChange={(e) => setRole(e.target.value)}
              >
                <option value="student">Student — Practicals, Viva Drills &amp; Private Scores</option>
                <option value="lab_instructor">Lab Instructor — Class Grading, Experiments &amp; FAQs</option>
              </select>
            </div>

            {role === "lab_instructor" && (
              <div className="field">
                <label htmlFor="signup-invite-code">Faculty Invite Code</label>
                <input
                  id="signup-invite-code"
                  type="password"
                  placeholder="Enter code from your lab administrator"
                  value={inviteCode}
                  onChange={(e) => setInviteCode(e.target.value)}
                  required
                />
                <div style={{ fontSize: 12, color: "var(--ink-muted)", marginTop: 4 }}>
                  Required to verify lab instructor access before creating your account.
                </div>
              </div>
            )}

            <div className="grid-2" style={{ gap: 10 }}>
              <div className="field">
                <label htmlFor="signup-password">Password</label>
                <input
                  id="signup-password"
                  type="password"
                  placeholder="Min 8 characters"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                />
              </div>
              <div className="field">
                <label htmlFor="signup-confirm">Confirm Password</label>
                <input
                  id="signup-confirm"
                  type="password"
                  placeholder="Re-enter password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  required
                />
              </div>
            </div>

            <button
              id="btn-signup-submit"
              type="submit"
              className="btn btn-primary btn-full btn-lg"
              disabled={loading}
              style={{ marginTop: 4 }}
            >
              {loading ? <Loader2 size={16} className="spin" /> : <UserPlus size={16} />}
              {loading ? "Creating account..." : "Create Account"}
            </button>
          </form>

          <div style={{ marginTop: 16, textAlign: "center", fontSize: 13.5, color: "var(--ink-secondary)" }}>
            Already have an account?{" "}
            <button
              id="btn-go-login"
              type="button"
              onClick={onGoLogin}
              style={{
                border: 0,
                background: "transparent",
                color: "var(--accent)",
                fontWeight: 600,
                cursor: "pointer",
                padding: 0,
                textDecoration: "underline",
                display: "inline-flex",
                alignItems: "center",
                gap: 3,
              }}
            >
              Sign in <ArrowRight size={13} />
            </button>
          </div>
        </section>
      </div>
    </div>
  );
}
