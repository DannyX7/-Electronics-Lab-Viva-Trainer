import { useState } from "react";
import { AlertCircle, BookOpen, ChevronDown, ChevronUp, Loader2, Search } from "lucide-react";
import { api, extractErrorMessage } from "../api/client";

const SAMPLE_QUESTIONS = [
  "What is the Peak Inverse Voltage (PIV) and max forward current of the 1N4007 diode?",
  "Calculate the cutoff frequency and phase shift of an RC low-pass filter with R=1k ohm and C=0.1 uF.",
  "Why is the negative half of my LM741 sine wave clipped at zero volts?",
  "How do you compensate a 10x oscilloscope probe before lab measurements?",
];

export default function Module3Page({ selectedExperiment }) {
  const [question, setQuestion] = useState(
    selectedExperiment
      ? `What are the key formulas and measurement rules for ${selectedExperiment.title}?`
      : SAMPLE_QUESTIONS[0]
  );
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [result, setResult] = useState(null);
  const [showRefs, setShowRefs] = useState(true);

  async function runQuery(e) {
    e.preventDefault();
    setLoading(true);
    setError("");
    setResult(null);
    try {
      const { data } = await api.post("/m3/query", {
        question,
        top_k: 5,
        use_llm: true,
      });
      setResult(data);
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
          <div className="vv-eyebrow">Workbench 03</div>
          <h1>Lab Manuals &amp; <span className="vv-heading-muted">Datasheets.</span></h1>
          <p>
            Search across course lab manuals, component specification tables (1N4007, BC547, LM741,
            NE555), troubleshooting FAQs, and instrument setup guides with exact citations.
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
        <form className="panel" onSubmit={runQuery}>
          <h3 className="panel-title">Search Course Reference Library</h3>
          <p className="panel-desc">Ask about pinouts, formulas, component ratings, or bench measurement errors.</p>

          <div className="field">
            <label htmlFor="m3-question">Your Electronics Question</label>
            <textarea id="m3-question" value={question} onChange={(e) => setQuestion(e.target.value)} required />
          </div>

          <div style={{ marginBottom: 14 }}>
            <div className="result-kicker">Common Lab Lookups</div>
            <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
              {SAMPLE_QUESTIONS.map((sq) => (
                <button
                  key={sq}
                  type="button"
                  className="btn btn-secondary btn-sm"
                  style={{ justifyContent: "flex-start", textAlign: "left", fontWeight: 500 }}
                  onClick={() => setQuestion(sq)}
                >
                  <Search size={13} style={{ flexShrink: 0, color: "var(--accent)" }} />
                  <span>{sq}</span>
                </button>
              ))}
            </div>
          </div>

          <button type="submit" className="btn btn-primary" disabled={loading}>
            {loading ? <Loader2 size={15} className="spin" /> : <BookOpen size={15} />}
            {loading ? "Looking up manuals..." : "Look Up Answer"}
          </button>
        </form>

        <div className="panel">
          <h3 className="panel-title" style={{ marginBottom: 12 }}>Reference Answer</h3>

          {!result && !loading && (
            <div className="empty-state">
              Ask any question about a component rating, formula, or instrument procedure to inspect the cited lab manual answer.
            </div>
          )}

          {loading && (
            <div className="empty-state">
              <Loader2 size={22} className="spin" style={{ color: "var(--accent)", marginBottom: 8 }} />
              <div>Searching lab manuals and component datasheets...</div>
            </div>
          )}

          {result && (
            <div>
              <div className="result-section">
                <div className="result-kicker">Answer</div>
                <p style={{ lineHeight: 1.65 }}>{result.answer}</p>
              </div>

              <div className="result-section">
                <div className="result-kicker">Cited Lab Sources</div>
                <div className="chip-list">
                  {result.citations.map((c) => (
                    <span key={c} className="chip mono" style={{ color: "var(--accent)", background: "var(--accent-soft)", borderColor: "transparent" }}>
                      {c}
                    </span>
                  ))}
                </div>
              </div>

              <div>
                <button
                  type="button"
                  className="btn btn-ghost btn-sm"
                  onClick={() => setShowRefs((v) => !v)}
                  style={{ paddingLeft: 0 }}
                >
                  {showRefs ? <ChevronUp size={15} /> : <ChevronDown size={15} />}
                  {showRefs ? "Hide" : "Show"} Manual Excerpts ({result.retrieved_chunks.length})
                </button>

                {showRefs && (
                  <div style={{ display: "flex", flexDirection: "column", gap: 10, marginTop: 10 }}>
                    {result.retrieved_chunks.map((ch, idx) => (
                      <div key={idx} className="formula-box" style={{ fontFamily: "var(--font-sans)", background: "var(--bg-panel)" }}>
                        <div style={{ marginBottom: 4, fontSize: 12 }}>
                          <strong style={{ color: "var(--accent)" }}>
                            {idx + 1}. {ch.citation}
                          </strong>
                        </div>
                        <div style={{ fontSize: 12.75, color: "var(--ink-secondary)", lineHeight: 1.5 }}>
                          {ch.text}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
