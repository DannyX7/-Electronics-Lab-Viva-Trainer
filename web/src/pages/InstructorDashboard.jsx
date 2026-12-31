import { useEffect, useState } from "react";
import {
  AlertCircle,
  BookOpen,
  CheckCircle2,
  ClipboardList,
  Edit3,
  FlaskConical,
  HelpCircle,
  Loader2,
  Plus,
  RefreshCw,
  Trash2,
} from "lucide-react";
import { api, extractErrorMessage } from "../api/client";

export default function InstructorDashboard({ onNavigate, initialTab = "grading" }) {
  const [tab, setTab] = useState(initialTab);
  const [scores, setScores] = useState([]);
  const [students, setStudents] = useState([]);
  const [experiments, setExperiments] = useState([]);
  const [faqs, setFaqs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  // New Grade Form
  const [gradeStudentId, setGradeStudentId] = useState("");
  const [gradeExpSlug, setGradeExpSlug] = useState("");
  const [gradeScore, setGradeScore] = useState("85");
  const [gradeNotes, setGradeNotes] = useState("");
  const [submitting, setSubmitting] = useState(false);

  // Inline Edit Grade
  const [editingId, setEditingId] = useState(null);
  const [editScore, setEditScore] = useState("");
  const [editNotes, setEditNotes] = useState("");

  // New Experiment Form
  const [expCode, setExpCode] = useState("LAB-06");
  const [expTitle, setExpTitle] = useState("");
  const [expTopic, setExpTopic] = useState("Filters");
  const [expDifficulty, setExpDifficulty] = useState("Intermediate");
  const [expDuration, setExpDuration] = useState("60");
  const [expFormula, setExpFormula] = useState("");
  const [expSummary, setExpSummary] = useState("");
  const [expComponents, setExpComponents] = useState("");

  // New FAQ Form
  const [faqQuestion, setFaqQuestion] = useState("");
  const [faqAnswer, setFaqAnswer] = useState("");

  useEffect(() => {
    setTab(initialTab);
  }, [initialTab]);

  async function loadAll() {
    setLoading(true);
    setError("");
    try {
      const [scRes, stRes, exRes, fqRes] = await Promise.all([
        api.get("/auth/scores"),
        api.get("/auth/students"),
        api.get("/auth/experiments"),
        api.get("/auth/faqs"),
      ]);
      const sc = scRes.data.scores || [];
      const st = stRes.data.students || [];
      const ex = exRes.data.experiments || [];
      setScores(sc);
      setStudents(st);
      setExperiments(ex);
      setFaqs(fqRes.data.faqs || []);
      if (!gradeStudentId && st.length > 0) setGradeStudentId(st[0].user_id);
      if (!gradeExpSlug && ex.length > 0) setGradeExpSlug(ex[0].slug);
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

  const avgScore =
    scores.length > 0
      ? (scores.reduce((acc, s) => acc + Number(s.score || 0), 0) / scores.length).toFixed(1)
      : "—";

  async function handleRecordGrade(e) {
    e.preventDefault();
    setError("");
    setSubmitting(true);
    const exp = experiments.find((x) => x.slug === gradeExpSlug);
    if (!gradeStudentId || !exp) {
      setError("Please select both a student and a lab experiment.");
      setSubmitting(false);
      return;
    }
    try {
      await api.post("/auth/scores", {
        student_id: gradeStudentId,
        experiment_slug: exp.slug,
        experiment_title: exp.title,
        module: "instructor_viva",
        score: Number(gradeScore),
        max_score: 100,
        gaps: gradeNotes.trim() ? [gradeNotes.trim()] : [],
      });
      setGradeNotes("");
      flash("Student viva grade saved to database.");
      await loadAll();
    } catch (err) {
      setError(extractErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  }

  async function handleSaveEdit(scoreId) {
    setError("");
    try {
      await api.patch(`/auth/scores/${scoreId}`, {
        score: Number(editScore),
        gaps: editNotes.trim() ? [editNotes.trim()] : [],
      });
      setEditingId(null);
      flash("Updated grade and feedback notes.");
      await loadAll();
    } catch (err) {
      setError(extractErrorMessage(err));
    }
  }

  async function handleDeleteScore(scoreId) {
    setError("");
    try {
      await api.delete(`/auth/scores/${scoreId}`);
      flash("Score entry deleted.");
      await loadAll();
    } catch (err) {
      setError(extractErrorMessage(err));
    }
  }

  async function handleCreateExperiment(e) {
    e.preventDefault();
    setError("");
    setSubmitting(true);
    try {
      await api.post("/auth/experiments", {
        code: expCode,
        title: expTitle,
        topic: expTopic,
        difficulty: expDifficulty,
        duration_minutes: Number(expDuration),
        key_formula: expFormula,
        summary: expSummary,
        components: expComponents.split(",").map((c) => c.trim()).filter(Boolean),
        objectives: [],
      });
      setExpTitle("");
      setExpFormula("");
      setExpSummary("");
      setExpComponents("");
      setExpCode(`LAB-${String(experiments.length + 2).padStart(2, "0")}`);
      flash("New lab experiment published — students can view it immediately.");
      await loadAll();
    } catch (err) {
      setError(extractErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  }

  async function handleDeleteExperiment(slug) {
    setError("");
    try {
      await api.delete(`/auth/experiments/${slug}`);
      flash("Lab experiment removed.");
      await loadAll();
    } catch (err) {
      setError(extractErrorMessage(err));
    }
  }

  async function handleCreateFaq(e) {
    e.preventDefault();
    setError("");
    setSubmitting(true);
    try {
      await api.post("/auth/faqs", {
        question: faqQuestion,
        answer: faqAnswer,
      });
      setFaqQuestion("");
      setFaqAnswer("");
      flash("Troubleshooting FAQ published to student portal.");
      await loadAll();
    } catch (err) {
      setError(extractErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  }

  async function handleDeleteFaq(faqId) {
    setError("");
    try {
      await api.delete(`/auth/faqs/${faqId}`);
      flash("FAQ removed.");
      await loadAll();
    } catch (err) {
      setError(extractErrorMessage(err));
    }
  }

  async function handleRefreshLibrary() {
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
          `Reference library refreshed (${data.total_chunks} entries, including ${synced.experiments} live labs & ${synced.faqs} new FAQs).`
        );
      } else {
        flash(`Lab manual & datasheet library refreshed (${data?.total_chunks ?? 0} entries).`);
      }
    } catch (err) {
      setError(extractErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 22 }}>
      <div className="page-header" style={{ marginBottom: 0 }}>
        <div>
          <div className="vv-eyebrow">Instructor Workspace</div>
          <h1>Class Grading &amp; <span className="vv-heading-muted">Lab Management.</span></h1>
          <p>
            Review student viva submissions, record official practical grades, publish new lab
            experiments, and maintain troubleshooting FAQs. All updates save directly to the database.
          </p>
        </div>
        <button type="button" className="btn btn-secondary btn-sm" onClick={loadAll}>
          <RefreshCw size={14} /> Refresh Data
        </button>
      </div>

      <div className="grid-4">
        <div className="metric-tile">
          <div className="metric-label">Registered Students</div>
          <div className="metric-val" style={{ color: "var(--accent)" }}>{students.length}</div>
          <div className="metric-sub">Active student accounts</div>
        </div>
        <div className="metric-tile">
          <div className="metric-label">Viva Submissions</div>
          <div className="metric-val">{scores.length}</div>
          <div className="metric-sub">Across all labs</div>
        </div>
        <div className="metric-tile">
          <div className="metric-label">Class Average</div>
          <div className="metric-val" style={{ color: "var(--accent-2)" }}>{avgScore}%</div>
          <div className="metric-sub">Recorded scores mean</div>
        </div>
        <div className="metric-tile">
          <div className="metric-label">Published Labs / FAQs</div>
          <div className="metric-val">{experiments.length} / {faqs.length}</div>
          <div className="metric-sub">Live on student portal</div>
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

      <div className="tabs" role="tablist">
        <button type="button" className={`tab-btn ${tab === "grading" ? "active" : ""}`} onClick={() => setTab("grading")}>
          <ClipboardList size={15} /> Gradebook &amp; Submissions
        </button>
        <button type="button" className={`tab-btn ${tab === "experiments" ? "active" : ""}`} onClick={() => setTab("experiments")}>
          <FlaskConical size={15} /> Manage Experiments
        </button>
        <button type="button" className={`tab-btn ${tab === "faqs" ? "active" : ""}`} onClick={() => setTab("faqs")}>
          <HelpCircle size={15} /> Manage Viva FAQs
        </button>
        <button type="button" className={`tab-btn ${tab === "library" ? "active" : ""}`} onClick={() => setTab("library")}>
          <BookOpen size={15} /> Question &amp; Manual Tools
        </button>
      </div>

      {loading ? (
        <div className="empty-state">Loading instructor workspace data...</div>
      ) : null}

      {!loading && tab === "grading" && (
        <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
          <form className="panel" onSubmit={handleRecordGrade}>
            <h3 className="panel-title">Record Official Viva Grade</h3>
            <p className="panel-desc">Assign a score and feedback note directly to any registered student.</p>
            <div className="grid-3">
              <div className="field">
                <label htmlFor="gr-student">Student</label>
                <select id="gr-student" value={gradeStudentId} onChange={(e) => setGradeStudentId(e.target.value)} required>
                  {students.length === 0 && <option value="">No students yet</option>}
                  {students.map((s) => (
                    <option key={s.user_id} value={s.user_id}>{s.full_name} ({s.email})</option>
                  ))}
                </select>
              </div>
              <div className="field">
                <label htmlFor="gr-exp">Lab Experiment</label>
                <select id="gr-exp" value={gradeExpSlug} onChange={(e) => setGradeExpSlug(e.target.value)} required>
                  {experiments.map((ex) => (
                    <option key={ex.slug} value={ex.slug}>{ex.code} — {ex.title}</option>
                  ))}
                </select>
              </div>
              <div className="field">
                <label htmlFor="gr-score">Score (0–100)</label>
                <input id="gr-score" type="number" min="0" max="100" step="0.5" value={gradeScore} onChange={(e) => setGradeScore(e.target.value)} required />
              </div>
            </div>
            <div className="field">
              <label htmlFor="gr-notes">Instructor Remarks / Concept Gap</label>
              <input id="gr-notes" type="text" placeholder="e.g., Clear virtual ground derivation; double-check dual rail polarity." value={gradeNotes} onChange={(e) => setGradeNotes(e.target.value)} />
            </div>
            <button type="submit" className="btn btn-primary" disabled={submitting || students.length === 0}>
              {submitting ? <Loader2 size={15} className="spin" /> : <Plus size={15} />}
              Save Grade
            </button>
          </form>

          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Student</th>
                  <th>Experiment</th>
                  <th>Score</th>
                  <th>Feedback Notes</th>
                  <th>Graded By</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {scores.length === 0 ? (
                  <tr><td colSpan={6} style={{ textAlign: "center", color: "var(--ink-muted)", padding: 28 }}>No student viva records yet.</td></tr>
                ) : scores.map((s) => (
                  <tr key={s.id}>
                    <td>
                      <div style={{ fontWeight: 600 }}>{s.student_name}</div>
                      <div style={{ fontSize: 12, color: "var(--ink-muted)" }}>{s.student_email}</div>
                    </td>
                    <td>{s.experiment_title}</td>
                    <td>
                      {editingId === s.id ? (
                        <input type="number" min="0" max="100" step="0.5" value={editScore} onChange={(e) => setEditScore(e.target.value)} style={{ width: 78, padding: "4px 6px", borderRadius: 6, border: "1px solid var(--line-strong)" }} />
                      ) : (
                        <strong style={{ color: "var(--accent)" }}>{s.score} / {s.max_score}</strong>
                      )}
                    </td>
                    <td style={{ fontSize: 12.75, color: "var(--ink-secondary)", minWidth: 200 }}>
                      {editingId === s.id ? (
                        <input type="text" value={editNotes} onChange={(e) => setEditNotes(e.target.value)} style={{ width: "100%", padding: "4px 8px", borderRadius: 6, border: "1px solid var(--line-strong)" }} />
                      ) : (
                        s.gaps?.length ? s.gaps.join("; ") : "Complete"
                      )}
                    </td>
                    <td className="mono" style={{ fontSize: 11.5, color: "var(--ink-muted)" }}>
                      {s.graded_by || "practice"}
                    </td>
                    <td style={{ whiteSpace: "nowrap" }}>
                      {editingId === s.id ? (
                        <div style={{ display: "flex", gap: 6 }}>
                          <button type="button" className="btn btn-primary btn-sm" onClick={() => handleSaveEdit(s.id)}>Save</button>
                          <button type="button" className="btn btn-ghost btn-sm" onClick={() => setEditingId(null)}>Cancel</button>
                        </div>
                      ) : (
                        <div style={{ display: "flex", gap: 6 }}>
                          <button type="button" className="btn btn-secondary btn-sm" onClick={() => { setEditingId(s.id); setEditScore(String(s.score)); setEditNotes((s.gaps || []).join("; ")); }}>
                            <Edit3 size={13} /> Edit
                          </button>
                          <button type="button" className="btn btn-ghost btn-sm" onClick={() => handleDeleteScore(s.id)} title="Delete record">
                            <Trash2 size={14} style={{ color: "var(--danger)" }} />
                          </button>
                        </div>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {!loading && tab === "experiments" && (
        <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
          <form className="panel" onSubmit={handleCreateExperiment}>
            <h3 className="panel-title">Publish New Lab Experiment</h3>
            <p className="panel-desc">Experiments saved here appear immediately on every student&apos;s lab portal.</p>
            <div className="grid-3">
              <div className="field">
                <label htmlFor="ex-code">Lab Code</label>
                <input id="ex-code" type="text" value={expCode} onChange={(e) => setExpCode(e.target.value)} required />
              </div>
              <div className="field">
                <label htmlFor="ex-topic">Topic Unit</label>
                <input id="ex-topic" type="text" placeholder="e.g., Oscillators" value={expTopic} onChange={(e) => setExpTopic(e.target.value)} required />
              </div>
              <div className="field">
                <label htmlFor="ex-diff">Difficulty</label>
                <select id="ex-diff" value={expDifficulty} onChange={(e) => setExpDifficulty(e.target.value)}>
                  <option value="Foundational">Foundational</option>
                  <option value="Intermediate">Intermediate</option>
                  <option value="Advanced">Advanced</option>
                </select>
              </div>
            </div>
            <div className="grid-2">
              <div className="field">
                <label htmlFor="ex-title">Experiment Title</label>
                <input id="ex-title" type="text" placeholder="e.g., NE555 Astable Multivibrator" value={expTitle} onChange={(e) => setExpTitle(e.target.value)} required />
              </div>
              <div className="field">
                <label htmlFor="ex-dur">Duration (minutes)</label>
                <input id="ex-dur" type="number" min="15" max="240" value={expDuration} onChange={(e) => setExpDuration(e.target.value)} required />
              </div>
            </div>
            <div className="field">
              <label htmlFor="ex-formula">Governing Formula</label>
              <input id="ex-formula" type="text" placeholder="e.g., f = 1.44 / ((R1 + 2*R2) * C)" value={expFormula} onChange={(e) => setExpFormula(e.target.value)} required />
            </div>
            <div className="field">
              <label htmlFor="ex-summary">Summary</label>
              <textarea id="ex-summary" style={{ minHeight: 74 }} placeholder="Short description of objectives and measurements..." value={expSummary} onChange={(e) => setExpSummary(e.target.value)} required />
            </div>
            <div className="field">
              <label htmlFor="ex-comp">Components (comma-separated)</label>
              <input id="ex-comp" type="text" placeholder="NE555 IC, 10k Resistor, 10 uF Capacitor, Oscilloscope" value={expComponents} onChange={(e) => setExpComponents(e.target.value)} />
            </div>
            <button type="submit" className="btn btn-primary" disabled={submitting}>
              {submitting ? <Loader2 size={15} className="spin" /> : <Plus size={15} />}
              Publish Experiment
            </button>
          </form>

          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Code</th>
                  <th>Experiment</th>
                  <th>Topic</th>
                  <th>Formula</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {experiments.map((ex) => (
                  <tr key={ex.slug}>
                    <td className="mono" style={{ fontWeight: 700, color: "var(--accent)", whiteSpace: "nowrap" }}>{ex.code}</td>
                    <td><strong>{ex.title}</strong></td>
                    <td><span className="chip">{ex.topic}</span></td>
                    <td className="mono" style={{ fontSize: 12 }}>{ex.key_formula}</td>
                    <td>
                      <button type="button" className="btn btn-ghost btn-sm" onClick={() => handleDeleteExperiment(ex.slug)} title="Remove experiment">
                        <Trash2 size={14} style={{ color: "var(--danger)" }} />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {!loading && tab === "faqs" && (
        <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
          <form className="panel" onSubmit={handleCreateFaq}>
            <h3 className="panel-title">Add Troubleshooting / Viva FAQ</h3>
            <p className="panel-desc">Published FAQs automatically update the student portal FAQ section.</p>
            <div className="field">
              <label htmlFor="fq-q">Question</label>
              <input id="fq-q" type="text" placeholder="e.g., Why does my NE555 output stay stuck HIGH?" value={faqQuestion} onChange={(e) => setFaqQuestion(e.target.value)} required />
            </div>
            <div className="field">
              <label htmlFor="fq-a">Answer / Troubleshooting Guidance</label>
              <textarea id="fq-a" style={{ minHeight: 86 }} placeholder="Explain the root cause and step-by-step fix..." value={faqAnswer} onChange={(e) => setFaqAnswer(e.target.value)} required />
            </div>
            <button type="submit" className="btn btn-primary" disabled={submitting}>
              {submitting ? <Loader2 size={15} className="spin" /> : <Plus size={15} />}
              Publish FAQ
            </button>
          </form>

          <div className="panel" style={{ padding: 0, overflow: "hidden" }}>
            {faqs.map((f, idx) => (
              <div key={f.id} style={{ padding: "16px 20px", borderBottom: idx < faqs.length - 1 ? "1px solid var(--line)" : 0, display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 14 }}>
                <div>
                  <strong style={{ fontSize: 14.5 }}>{f.question}</strong>
                  <p style={{ fontSize: 13.25, color: "var(--ink-secondary)", marginTop: 4 }}>{f.answer}</p>
                </div>
                <button type="button" className="btn btn-ghost btn-sm" onClick={() => handleDeleteFaq(f.id)} title="Delete FAQ">
                  <Trash2 size={14} style={{ color: "var(--danger)" }} />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {!loading && tab === "library" && (
        <div className="grid-2">
          <div className="panel">
            <h3 className="panel-title">Draft Viva Questions &amp; Notes</h3>
            <p className="panel-desc">Use Question &amp; Study Tools to prepare oral exam prompts and condense lab procedures before class.</p>
            <button type="button" className="btn btn-primary btn-sm" onClick={() => onNavigate("module2")}>
              Open Question Builder
            </button>
          </div>
          <div className="panel">
            <h3 className="panel-title">Lab Manuals &amp; Reference Library</h3>
            <p className="panel-desc">Search verified component specs or refresh the manual index after updating course documents.</p>
            <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
              <button type="button" className="btn btn-secondary btn-sm" onClick={() => onNavigate("module3")}>
                Open Reference Library
              </button>
              <button type="button" className="btn btn-primary btn-sm" onClick={handleRefreshLibrary} disabled={submitting}>
                <RefreshCw size={14} /> Refresh Library Index
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
