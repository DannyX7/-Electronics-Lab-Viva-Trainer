import { useEffect, useState } from "react";
import { AlertCircle, BarChart3, BookOpen, ChevronDown, ChevronUp, Loader2, Search } from "lucide-react";
import { api, extractErrorMessage } from "../api/client";

const SAMPLE_QUESTIONS = [
  "What is the Peak Inverse Voltage (PIV) and max forward current of the 1N4007 diode?",
  "Calculate the cutoff frequency and phase shift of an RC low-pass filter with R=1k ohm and C=0.1 uF.",
  "Why is the negative half of my LM741 sine wave clipped at zero volts?",
  "How do you compensate a 10x oscilloscope probe before lab measurements?",
];

export default function Module3Page({ selectedExperiment }) {
  const [tab, setTab] = useState("ask");
  const [question, setQuestion] = useState(
    selectedExperiment
      ? `What are the key formulas and measurement rules for ${selectedExperiment.title}?`
      : SAMPLE_QUESTIONS[0]
  );
  const [topK, setTopK] = useState(5);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [result, setResult] = useState(null);
  const [showChunks, setShowChunks] = useState(true);
  const [sources, setSources] = useState(null);
  const [report, setReport] = useState(null);

  useEffect(() => {
    api.get("/m3/sources").then(({ data }) => setSources(data)).catch(() => {});
  }, []);

  useEffect(() => {
    if (tab === "report" && !report) {
      api
        .get("/m3/report")
        .then(({ data }) => setReport(data))
        .catch((err) => setError(extractErrorMessage(err)));
    }
  }, [tab, report]);

  async function runQuery(e) {
    e.preventDefault();
    setLoading(true);
    setError("");
    setResult(null);
    try {
      const { data } = await api.post("/m3/query", {
        question,
        top_k: Number(topK),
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
          <h1>Module 3 — Lab Manual RAG</h1>
          <p>
            Grounded answers backed by lab manuals, component datasheet tables, viva FAQs, and
            course guides stored inside ChromaDB (`all-MiniLM-L6-v2` embeddings). Every response
            includes exact citations and retrieved chunks.
          </p>
        </div>
        {sources && (
          <span className="status-chip ok">
            <span className="status-dot" />
            {sources.total_chunks} indexed chunks
          </span>
        )}
      </div>

      <div className="tabs" role="tablist">
        <button
          type="button"
          className={`tab-btn ${tab === "ask" ? "active" : ""}`}
          onClick={() => { setTab("ask"); setError(""); }}
        >
          <BookOpen size={15} /> Ask Knowledge Base
        </button>
        <button
          type="button"
          className={`tab-btn ${tab === "report" ? "active" : ""}`}
          onClick={() => { setTab("report"); setError(""); }}
        >
          <BarChart3 size={15} /> Evaluation Report (24 Qs)
        </button>
      </div>

      {error && (
        <div className="alert alert-error">
          <AlertCircle size={16} style={{ flexShrink: 0, marginTop: 2 }} />
          <span>{error}</span>
        </div>
      )}

      {tab === "ask" && (
        <div className="split-work">
          <form className="panel" onSubmit={runQuery}>
            <h3 className="panel-title">Query Grounded Lab Sources</h3>
            <p className="panel-desc">
              Searches across lab manuals, datasheets (rows kept intact), FAQs, and course pages.
            </p>

            <div className="field">
              <label htmlFor="m3-question">Your Electronics Question</label>
              <textarea
                id="m3-question"
                value={question}
                onChange={(e) => setQuestion(e.target.value)}
                required
              />
            </div>

            <div className="field">
              <label>
                <span>Top-K Chunks Retrieved</span>
                <span className="mono">{topK}</span>
              </label>
              <input
                type="range"
                min="1"
                max="8"
                step="1"
                value={topK}
                onChange={(e) => setTopK(e.target.value)}
                className="range-input"
              />
            </div>

            <div style={{ marginBottom: 14 }}>
              <div className="result-kicker">Try a Sample Question</div>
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
              {loading && <Loader2 size={15} className="spin" />}
              {loading ? "Retrieving & citing..." : "Retrieve & Answer"}
            </button>
          </form>

          <div className="panel">
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12 }}>
              <h3 className="panel-title" style={{ margin: 0 }}>Cited Answer</h3>
              {result && (
                <span className="chip mono">{result.generator_mode}</span>
              )}
            </div>

            {!result && !loading && (
              <div className="empty-state">
                Ask any electronics lab, datasheet, or instrument question to see the cited answer
                alongside all top-k retrieved chunks from ChromaDB.
              </div>
            )}

            {loading && (
              <div className="empty-state">
                <Loader2 size={22} className="spin" style={{ color: "var(--accent)", marginBottom: 8 }} />
                <div>Querying ChromaDB embeddings and synthesizing cited response...</div>
              </div>
            )}

            {result && (
              <div>
                <div className="result-section">
                  <div className="result-kicker">Grounded Answer</div>
                  <p style={{ lineHeight: 1.65 }}>{result.answer}</p>
                </div>

                <div className="result-section">
                  <div className="result-kicker">Sources Cited</div>
                  <div className="chip-list">
                    {result.citations.map((c) => (
                      <span key={c} className="chip mono" style={{ color: "var(--accent)", background: "var(--accent-soft)", borderColor: "#c2dfd7" }}>
                        {c}
                      </span>
                    ))}
                  </div>
                </div>

                <div>
                  <button
                    type="button"
                    className="btn btn-ghost btn-sm"
                    onClick={() => setShowChunks((v) => !v)}
                    style={{ paddingLeft: 0 }}
                  >
                    {showChunks ? <ChevronUp size={15} /> : <ChevronDown size={15} />}
                    {showChunks ? "Hide" : "Show"} Retrieved Chunks ({result.retrieved_chunks.length})
                  </button>

                  {showChunks && (
                    <div style={{ display: "flex", flexDirection: "column", gap: 10, marginTop: 10 }}>
                      {result.retrieved_chunks.map((ch, idx) => (
                        <div key={idx} className="formula-box" style={{ fontFamily: "var(--font-sans)", background: "var(--bg-canvas)" }}>
                          <div style={{ display: "flex", justifyContent: "space-between", gap: 8, marginBottom: 4, fontSize: 11.5 }}>
                            <strong style={{ color: "var(--accent)" }}>
                              #{idx + 1} · {ch.citation}
                            </strong>
                            <span className="mono" style={{ color: "var(--ink-muted)" }}>
                              sim={ch.score} · {ch.source_type}
                            </span>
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
      )}

      {tab === "report" && (
        <div>
          {!report ? (
            <div className="empty-state">Loading 24-question RAG benchmark results...</div>
          ) : (
            <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
              <div className="grid-4">
                <div className="metric-tile">
                  <div className="metric-label">Hit Rate@5</div>
                  <div className="metric-val">{(report.metrics.hit_rate_at_5 * 100).toFixed(1)}%</div>
                  <div className="metric-sub">{report.num_questions} test questions</div>
                </div>
                <div className="metric-tile">
                  <div className="metric-label">Hit Rate@1</div>
                  <div className="metric-val">{(report.metrics.hit_rate_at_1 * 100).toFixed(1)}%</div>
                  <div className="metric-sub">MRR {report.metrics.mrr}</div>
                </div>
                <div className="metric-tile">
                  <div className="metric-label">Answer Faithfulness</div>
                  <div className="metric-val">{(report.metrics.avg_answer_faithfulness * 100).toFixed(1)}%</div>
                  <div className="metric-sub">Grounded in top-5 chunks</div>
                </div>
                <div className="metric-tile">
                  <div className="metric-label">Indexed Chunks</div>
                  <div className="metric-val">{report.ingestion.total_chunks}</div>
                  <div className="metric-sub">chunk={report.ingestion.chunk_size} / ov={report.ingestion.chunk_overlap}</div>
                </div>
              </div>

              <div className="panel panel-tight">
                <div className="result-kicker">Performance by Source Type</div>
                <img className="plot-img" src="/api/m3/plots/module3_eval.png" alt="Module 3 RAG evaluation chart" />
              </div>

              <div className="table-wrap">
                <table>
                  <thead>
                    <tr>
                      <th>ID</th>
                      <th>Question</th>
                      <th>Source Type</th>
                      <th>Rank</th>
                      <th>Hit@5</th>
                      <th>Faithfulness</th>
                    </tr>
                  </thead>
                  <tbody>
                    {report.questions.map((row) => (
                      <tr key={row.id}>
                        <td className="mono">{row.id}</td>
                        <td>{row.question}</td>
                        <td><span className="chip">{row.expected_source_type}</span></td>
                        <td className="mono">{row.rank_found ?? "—"}</td>
                        <td>
                          <span className={`status-chip ${row.hit_at_5 ? "ok" : "err"}`}>
                            {row.hit_at_5 ? "Hit" : "Miss"}
                          </span>
                        </td>
                        <td className="mono">{(row.faithfulness * 100).toFixed(0)}%</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
