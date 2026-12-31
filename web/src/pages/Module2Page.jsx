import { useState } from "react";
import { AlertCircle, FileText, HelpCircle, Loader2, Tag } from "lucide-react";
import { api, extractErrorMessage } from "../api/client";

const TOPICS = [
  "Ohm's Law",
  "Diodes",
  "Filters",
  "BJT Amplifiers",
  "Op-Amps",
  "Measurements",
];

const SAMPLE_PROCEDURE =
  "Check pin assignments of the LM741 operational amplifier and wire dual +12V and -12V power rails with power off. Connect a 10k ohm input resistor and 100k ohm feedback resistor for inverting gain of -10. Apply a 0.5 Vpp 1 kHz sine wave from the function generator and observe input and output on the oscilloscope. Verify virtual ground voltage near zero at the inverting terminal and increase amplitude until output clipping occurs.";

export default function Module2Page({ selectedExperiment }) {
  const [tab, setTab] = useState("classify");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const [clsQuestion, setClsQuestion] = useState(
    selectedExperiment
      ? `How do you verify the key measurement for ${selectedExperiment.title}?`
      : "What is the phase shift of a low pass rc filter at the cutoff frequency?"
  );
  const [clsResult, setClsResult] = useState(null);

  const [topic, setTopic] = useState(selectedExperiment?.topic || "Op-Amps");
  const [variety, setVariety] = useState(0.7);
  const [genHistory, setGenHistory] = useState([]);

  const [procedure, setProcedure] = useState(SAMPLE_PROCEDURE);
  const [sumResult, setSumResult] = useState(null);

  async function runClassify(e) {
    e.preventDefault();
    setLoading(true);
    setError("");
    try {
      const { data } = await api.post("/m2/classify", { question: clsQuestion });
      setClsResult(data);
    } catch (err) {
      setError(extractErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }

  async function runGenerate(e) {
    e.preventDefault();
    setLoading(true);
    setError("");
    try {
      const { data } = await api.post("/m2/generate", {
        topic,
        temperature: Number(variety),
        top_k: variety <= 0.4 ? 5 : variety <= 0.85 ? 20 : 45,
        top_p: variety <= 0.4 ? 0.7 : 0.9,
      });
      setGenHistory((prev) => [data, ...prev].slice(0, 6));
    } catch (err) {
      setError(extractErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }

  async function runSummarize(e) {
    e.preventDefault();
    setLoading(true);
    setError("");
    try {
      const { data } = await api.post("/m2/summarize", { procedure });
      setSumResult(data);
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
          <div className="vv-eyebrow">Workbench 02</div>
          <h1>Question &amp; Study <span className="vv-heading-muted">Tools.</span></h1>
          <p>
            Sort electronics questions into syllabus topics, drill fresh viva prompts, and turn
            long experiment procedures into short revision notes.
          </p>
        </div>
      </div>

      <div className="tabs" role="tablist">
        <button type="button" className={`tab-btn ${tab === "classify" ? "active" : ""}`} onClick={() => { setTab("classify"); setError(""); }}>
          <Tag size={15} /> Topic Finder
        </button>
        <button type="button" className={`tab-btn ${tab === "generate" ? "active" : ""}`} onClick={() => { setTab("generate"); setError(""); }}>
          <HelpCircle size={15} /> Viva Question Drill
        </button>
        <button type="button" className={`tab-btn ${tab === "summarize" ? "active" : ""}`} onClick={() => { setTab("summarize"); setError(""); }}>
          <FileText size={15} /> Procedure Notes
        </button>
      </div>

      {error && (
        <div className="alert alert-error">
          <AlertCircle size={16} style={{ flexShrink: 0, marginTop: 2 }} />
          <span>{error}</span>
        </div>
      )}

      {tab === "classify" && (
        <div className="split-work">
          <form className="panel" onSubmit={runClassify}>
            <h3 className="panel-title">Syllabus Topic Finder</h3>
            <p className="panel-desc">Paste any circuit or lab question to match it to its electronics unit.</p>
            <div className="field">
              <label htmlFor="m2-cls-q">Circuit or Lab Question</label>
              <textarea id="m2-cls-q" value={clsQuestion} onChange={(e) => setClsQuestion(e.target.value)} required />
            </div>
            <button type="submit" className="btn btn-primary" disabled={loading}>
              {loading && <Loader2 size={15} className="spin" />}
              Identify Topic
            </button>
          </form>

          <div className="panel">
            <h3 className="panel-title">Matched Lab Unit</h3>
            {!clsResult ? (
              <div className="empty-state" style={{ marginTop: 12 }}>
                Submit an electronics question to see which syllabus topic it belongs to.
              </div>
            ) : (
              <div style={{ marginTop: 12 }}>
                <div className="result-section">
                  <div className="result-kicker">Best Match</div>
                  <div style={{ fontSize: 22, fontWeight: 700, color: "var(--accent)" }}>
                    {clsResult.predicted_topic}{" "}
                    <span style={{ fontSize: 14, color: "var(--ink-secondary)", fontWeight: 500 }}>
                      ({(clsResult.confidence * 100).toFixed(0)}% match)
                    </span>
                  </div>
                </div>
                {clsResult.distribution.map((row, idx) => (
                  <div key={row.topic} className="prob-row">
                    <span style={{ fontWeight: idx === 0 ? 600 : 400 }}>{row.topic}</span>
                    <div className="prob-track">
                      <div className={`prob-fill ${idx === 0 ? "" : "muted"}`} style={{ width: `${Math.max(row.probability * 100, 1)}%` }} />
                    </div>
                    <span className="mono" style={{ fontSize: 12, textAlign: "right" }}>{(row.probability * 100).toFixed(0)}%</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {tab === "generate" && (
        <div className="split-work">
          <form className="panel" onSubmit={runGenerate}>
            <h3 className="panel-title">Viva Question Practice</h3>
            <p className="panel-desc">Choose a lab unit to get a fresh oral-exam question to answer aloud.</p>
            <div className="field">
              <label htmlFor="m2-topic">Lab Unit</label>
              <select id="m2-topic" value={topic} onChange={(e) => setTopic(e.target.value)}>
                {TOPICS.map((t) => <option key={t} value={t}>{t}</option>)}
              </select>
            </div>
            <div className="field">
              <label>
                <span>Question Variety</span>
                <span className="mono">{variety <= 0.4 ? "Focused" : variety <= 0.85 ? "Balanced" : "Exploratory"}</span>
              </label>
              <input
                type="range"
                min="0.2"
                max="1.1"
                step="0.05"
                value={variety}
                onChange={(e) => setVariety(Number(e.target.value))}
                className="range-input"
              />
            </div>
            <button type="submit" className="btn btn-primary" disabled={loading}>
              {loading && <Loader2 size={15} className="spin" />}
              New Viva Question
            </button>
          </form>

          <div className="panel">
            <h3 className="panel-title">Practice Queue</h3>
            <p className="panel-desc">Recent questions generated for your revision session.</p>
            {genHistory.length === 0 ? (
              <div className="empty-state">Select a lab unit and click New Viva Question to start drilling.</div>
            ) : (
              genHistory.map((item, idx) => (
                <div key={idx} className="result-section">
                  <div className="result-kicker">{item.topic}</div>
                  <p style={{ fontWeight: 500, fontSize: 14.5 }}>{item.generated_question}</p>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {tab === "summarize" && (
        <div className="split-work">
          <form className="panel" onSubmit={runSummarize}>
            <h3 className="panel-title">Experiment Procedure Notes</h3>
            <p className="panel-desc">Condense a multi-step lab manual procedure into concise pre-viva revision notes.</p>
            <div className="field">
              <label htmlFor="m2-proc">Procedure Steps</label>
              <textarea id="m2-proc" style={{ minHeight: 150 }} value={procedure} onChange={(e) => setProcedure(e.target.value)} required />
            </div>
            <button type="submit" className="btn btn-primary" disabled={loading}>
              {loading && <Loader2 size={15} className="spin" />}
              Create Revision Notes
            </button>
          </form>

          <div className="panel">
            <h3 className="panel-title">Concise Summary</h3>
            {!sumResult ? (
              <div className="empty-state" style={{ marginTop: 12 }}>
                Paste an experiment procedure on the left to produce quick revision notes.
              </div>
            ) : (
              <div className="result-section" style={{ marginTop: 12 }}>
                <div className="result-kicker">Key Steps</div>
                <p style={{ fontSize: 15, fontWeight: 500 }}>{sumResult.summary}</p>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
