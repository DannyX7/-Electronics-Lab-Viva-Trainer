import { useState } from "react";
import { AlertCircle, CheckCircle2, ClipboardCheck, Loader2 } from "lucide-react";
import { api, extractErrorMessage } from "../api/client";
import { useAuth } from "../context/AuthContext";

const SAMPLE_CASES = [
  {
    experiment: "LAB-05 LM741 Op-Amp",
    question: "With R_f = 47k and R_in = 4.7k on an inverting op-amp, what is the voltage gain?",
    student_answer: "Gain is plus 11.",
  },
  {
    experiment: "LAB-02 PN Diode (1N4007)",
    question: "At what forward voltage does a silicon rectifier diode start conducting strongly?",
    student_answer: "Near 0.3 volts.",
  },
  {
    experiment: "LAB-03 RC Low-Pass Filter",
    question: "At f = f_c on an RC low-pass filter, what phase lag do we measure?",
    student_answer: "It shifts by minus 90 degrees at cutoff.",
  },
];

function slugifyTitle(text) {
  return (text || "electronics-lab")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 64) || "electronics-lab";
}

function parseEvaluationScore(feedbackText) {
  const parts = (feedbackText || "").split("|").map((p) => p.trim()).filter(Boolean);
  let verdict = "";
  let keyGap = "";
  for (const seg of parts) {
    const lower = seg.toLowerCase();
    const colon = seg.indexOf(":");
    const body = colon > 0 ? seg.slice(colon + 1).trim() : seg;
    if (lower.startsWith("verdict")) verdict = body.toLowerCase();
    if (lower.startsWith("key gap") || lower.startsWith("gap") || lower.startsWith("mistake")) {
      keyGap = body;
    }
  }
  let score = 65;
  if (verdict.includes("incorrect") || verdict.includes("wrong") || verdict.includes("needs work")) {
    score = 40;
  } else if (verdict.includes("partial")) {
    score = 70;
  } else if (verdict.includes("correct") || verdict.includes("accurate") || verdict.includes("excellent")) {
    score = 100;
  }
  return { score, gaps: keyGap ? [keyGap] : [] };
}

export default function Module4Page() {
  const { user } = useAuth();
  const [experiment, setExperiment] = useState(SAMPLE_CASES[0].experiment);
  const [question, setQuestion] = useState(SAMPLE_CASES[0].question);
  const [studentAnswer, setStudentAnswer] = useState(SAMPLE_CASES[0].student_answer);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [savedMsg, setSavedMsg] = useState("");
  const [feedback, setFeedback] = useState("");

  async function runEvaluate(e) {
    e.preventDefault();
    setLoading(true);
    setError("");
    setSavedMsg("");
    setFeedback("");
    try {
      const { data } = await api.post("/m4/feedback", {
        experiment,
        question,
        student_answer: studentAnswer,
        mode: "finetuned",
      });
      const text = data.finetuned_output || "";
      setFeedback(text);

      if (user?.role === "student" && text) {
        const { score, gaps } = parseEvaluationScore(text);
        try {
          await api.post("/auth/scores", {
            experiment_slug: slugifyTitle(experiment),
            experiment_title: experiment.trim() || "Viva Answer Practice",
            module: "module4_evaluator",
            score,
            max_score: 100,
            gaps,
          });
          setSavedMsg(`Attempt saved to your private Viva Scores (${score}/100).`);
        } catch {
          // Do not block feedback display if score logging is unavailable
        }
      }
    } catch (err) {
      setError(extractErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }

  return (
    <div>
      <div className="page-header">
        <div>
          <div className="vv-eyebrow">Workbench 04</div>
          <h1>Answer <span className="vv-heading-muted">Evaluator.</span></h1>
          <p>
            Submit your written or spoken viva response for any lab experiment to receive structured
            instructor feedback: verdict, missing concept, correction, and hint.
          </p>
        </div>
      </div>

      {error && (
        <div className="alert alert-error">
          <AlertCircle size={16} style={{ flexShrink: 0, marginTop: 2 }} />
          <span>{error}</span>
        </div>
      )}

      <div className="split-work">
        <form className="panel" onSubmit={runEvaluate}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 8, marginBottom: 14 }}>
            <h3 className="panel-title" style={{ margin: 0 }}>Your Viva Response</h3>
            <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
              {SAMPLE_CASES.map((sc, i) => (
                <button
                  key={i}
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={() => {
                    setExperiment(sc.experiment);
                    setQuestion(sc.question);
                    setStudentAnswer(sc.student_answer);
                    setFeedback("");
                    setSavedMsg("");
                  }}
                >
                  Example {i + 1}
                </button>
              ))}
            </div>
          </div>

          <div className="field">
            <label htmlFor="m4-exp">Lab Experiment</label>
            <input id="m4-exp" type="text" value={experiment} onChange={(e) => setExperiment(e.target.value)} required />
          </div>
          <div className="field">
            <label htmlFor="m4-q">Viva Question</label>
            <input id="m4-q" type="text" value={question} onChange={(e) => setQuestion(e.target.value)} required />
          </div>
          <div className="field">
            <label htmlFor="m4-ans">Your Answer</label>
            <textarea id="m4-ans" style={{ minHeight: 90 }} value={studentAnswer} onChange={(e) => setStudentAnswer(e.target.value)} required />
          </div>

          <button type="submit" className="btn btn-primary" disabled={loading}>
            {loading ? <Loader2 size={15} className="spin" /> : <ClipboardCheck size={15} />}
            {loading ? "Reviewing answer..." : "Check My Answer"}
          </button>
        </form>

        <div className="panel">
          <h3 className="panel-title" style={{ marginBottom: 12 }}>Instructor Feedback</h3>
          {savedMsg && (
            <div className="alert alert-success" role="status">
              <CheckCircle2 size={16} style={{ flexShrink: 0, marginTop: 2 }} />
              <span>{savedMsg}</span>
            </div>
          )}
          {!feedback && !loading && (
            <div className="empty-state">
              Enter your answer to receive a structured Verdict, Key Gap, Correction, and Hint.
            </div>
          )}
          {loading && (
            <div className="empty-state">
              <Loader2 size={22} className="spin" style={{ color: "var(--accent)", marginBottom: 8 }} />
              <div>Evaluating your electronics answer...</div>
            </div>
          )}
          {feedback && (
            <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
              {feedback.split("|").map((part, idx) => {
                const seg = part.trim();
                const colon = seg.indexOf(":");
                const label = colon > 0 ? seg.slice(0, colon) : `Note ${idx + 1}`;
                const body = colon > 0 ? seg.slice(colon + 1).trim() : seg;
                return (
                  <div key={idx} className="result-section">
                    <div className="result-kicker">{label}</div>
                    <p style={{ fontWeight: idx === 0 ? 600 : 400 }}>{body}</p>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
