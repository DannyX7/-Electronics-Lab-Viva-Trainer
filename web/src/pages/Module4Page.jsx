import { useEffect, useState } from "react";
import { AlertCircle, BarChart3, GitCompare, Loader2, Sparkles } from "lucide-react";
import { api, extractErrorMessage } from "../api/client";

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

export default function Module4Page() {
  const [tab, setTab] = useState("compare");
  const [experiment, setExperiment] = useState(SAMPLE_CASES[0].experiment);
  const [question, setQuestion] = useState(SAMPLE_CASES[0].question);
  const [studentAnswer, setStudentAnswer] = useState(SAMPLE_CASES[0].student_answer);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [result, setResult] = useState(null);
  const [report, setReport] = useState(null);

  useEffect(() => {
    if (tab === "report" && !report) {
      api
        .get("/m4/report")
        .then(({ data }) => setReport(data))
        .catch((err) => setError(extractErrorMessage(err)));
    }
  }, [tab, report]);

  async function runCompare(e) {
    e.preventDefault();
    setLoading(true);
    setError("");
    setResult(null);
    try {
      const { data } = await api.post("/m4/feedback", {
        experiment,
        question,
        student_answer: studentAnswer,
        mode: "compare",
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
          <h1>Module 4 — Offline Fine-Tuned Viva LLM</h1>
          <p>
            Runs <strong>100% offline</strong> inside Docker (`TRANSFORMERS_OFFLINE=1`) using{" "}
            <span className="mono">google/flan-t5-small</span> adapted with LoRA (PEFT) on curated
            electronics lab viva feedback pairs.
          </p>
        </div>
        <span className="status-chip ok">
          <span className="status-dot" />
          Offline · LoRA Active
        </span>
      </div>

      <div className="tabs" role="tablist">
        <button
          type="button"
          className={`tab-btn ${tab === "compare" ? "active" : ""}`}
          onClick={() => { setTab("compare"); setError(""); }}
        >
          <GitCompare size={15} /> Live Base vs. Fine-Tuned
        </button>
        <button
          type="button"
          className={`tab-btn ${tab === "report" ? "active" : ""}`}
          onClick={() => { setTab("report"); setError(""); }}
        >
          <BarChart3 size={15} /> Held-Out Evaluation (24 Cases)
        </button>
      </div>

      {error && (
        <div className="alert alert-error">
          <AlertCircle size={16} style={{ flexShrink: 0, marginTop: 2 }} />
          <span>{error}</span>
        </div>
      )}

      {tab === "compare" && (
        <div style={{ display: "flex", flexDirection: "column", gap: 18 }}>
          <form className="panel" onSubmit={runCompare}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 10, marginBottom: 14 }}>
              <div>
                <h3 className="panel-title">Test Student Viva Answer</h3>
                <p className="panel-desc" style={{ marginBottom: 0 }}>
                  Runs both the unmodified base model and our LoRA fine-tuned model side-by-side offline.
                </p>
              </div>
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
                    }}
                  >
                    Case {i + 1}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid-2">
              <div className="field">
                <label htmlFor="m4-exp">Experiment</label>
                <input id="m4-exp" type="text" value={experiment} onChange={(e) => setExperiment(e.target.value)} required />
              </div>
              <div className="field">
                <label htmlFor="m4-q">Viva Question</label>
                <input id="m4-q" type="text" value={question} onChange={(e) => setQuestion(e.target.value)} required />
              </div>
            </div>

            <div className="field">
              <label htmlFor="m4-ans">Student&apos;s Spoken / Written Answer</label>
              <textarea
                id="m4-ans"
                style={{ minHeight: 74 }}
                value={studentAnswer}
                onChange={(e) => setStudentAnswer(e.target.value)}
                required
              />
            </div>

            <button type="submit" className="btn btn-primary" disabled={loading}>
              {loading ? <Loader2 size={15} className="spin" /> : <Sparkles size={15} />}
              {loading ? "Running offline models..." : "Compare Base vs. Fine-Tuned"}
            </button>
          </form>

          {result && (
            <div className="grid-2">
              <div className="panel">
                <div className="result-kicker">Base Model (Zero-Shot)</div>
                <div className="chip mono" style={{ marginBottom: 10 }}>{result.base_model}</div>
                <p style={{ color: "var(--ink-secondary)", lineHeight: 1.6 }}>{result.base_output || "(empty output)"}</p>
              </div>
              <div className="panel" style={{ background: "var(--accent-soft)", borderColor: "#bddcd3" }}>
                <div className="result-kicker" style={{ color: "var(--accent)" }}>LoRA Fine-Tuned (Offline)</div>
                <div className="chip mono" style={{ marginBottom: 10, background: "#fff" }}>
                  {result.base_model} + LoRA adapter
                </div>
                <p style={{ color: "var(--ink-primary)", fontWeight: 500, lineHeight: 1.6 }}>
                  {result.finetuned_output}
                </p>
              </div>
            </div>
          )}
        </div>
      )}

      {tab === "report" && (
        <div>
          {!report ? (
            <div className="empty-state">Loading Module 4 evaluation report and training curves...</div>
          ) : (
            <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
              <div className="grid-4">
                <div className="metric-tile">
                  <div className="metric-label">Base Model Accuracy</div>
                  <div className="metric-val">{report.evaluation.base_model.avg_accuracy_pct}%</div>
                  <div className="metric-sub">{report.evaluation.base_model.avg_score_out_of_5} / 5 rubric</div>
                </div>
                <div className="metric-tile">
                  <div className="metric-label">Fine-Tuned Accuracy</div>
                  <div className="metric-val" style={{ color: "var(--accent)" }}>
                    {report.evaluation.finetuned_model.avg_accuracy_pct}%
                  </div>
                  <div className="metric-sub">{report.evaluation.finetuned_model.avg_score_out_of_5} / 5 rubric</div>
                </div>
                <div className="metric-tile">
                  <div className="metric-label">Net Improvement</div>
                  <div className="metric-val">+{report.evaluation.improvement_pct_points} pp</div>
                  <div className="metric-sub">
                    Wins: {report.evaluation.finetuned_wins}/{report.evaluation.total_cases} cases
                  </div>
                </div>
                <div className="metric-tile">
                  <div className="metric-label">Trainable LoRA Params</div>
                  <div className="metric-val">{report.fine_tuning.trainable_pct}%</div>
                  <div className="metric-sub">
                    {report.fine_tuning.trainable_params.toLocaleString()} params
                  </div>
                </div>
              </div>

              <div className="grid-2">
                <div className="panel panel-tight">
                  <div className="result-kicker">LoRA Training & Validation Loss</div>
                  <img className="plot-img" src="/api/m4/plots/module4_training_loss.png" alt="LoRA training loss curve" />
                </div>
                <div className="panel panel-tight">
                  <div className="result-kicker">Base vs. Fine-Tuned Breakdown</div>
                  <img className="plot-img" src="/api/m4/plots/module4_comparison.png" alt="Base vs Fine-tuned comparison" />
                </div>
              </div>

              <div className="panel">
                <h3 className="panel-title">Model Selection Matrix & Justification</h3>
                <p style={{ fontSize: 13.5, color: "var(--ink-secondary)", marginBottom: 14 }}>
                  {report.fine_tuning.method_justification}
                </p>
                <div className="table-wrap">
                  <table>
                    <thead>
                      <tr>
                        <th>Model</th>
                        <th>Params</th>
                        <th>License</th>
                        <th>CPU RAM</th>
                        <th>CPU Speed</th>
                        <th>Fit</th>
                      </tr>
                    </thead>
                    <tbody>
                      {report.selected_model.comparison_matrix.map((m) => (
                        <tr key={m.model}>
                          <td style={{ fontWeight: m.model.includes("Selected") ? 700 : 400 }}>{m.model}</td>
                          <td className="mono">{m.params}</td>
                          <td>{m.license}</td>
                          <td className="mono">{m.ram_cpu}</td>
                          <td>{m.cpu_speed}</td>
                          <td>{m.fit}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              <div>
                <h3 style={{ fontSize: 16, marginBottom: 10 }}>Side-by-Side Held-Out Examples (24 Cases)</h3>
                <div className="table-wrap">
                  <table>
                    <thead>
                      <tr>
                        <th>ID</th>
                        <th>Question & Student Answer</th>
                        <th>Base Output</th>
                        <th>Fine-Tuned Output</th>
                      </tr>
                    </thead>
                    <tbody>
                      {report.side_by_side_examples.map((ex) => (
                        <tr key={ex.id}>
                          <td className="mono">{ex.id}</td>
                          <td style={{ minWidth: 200 }}>
                            <div style={{ fontWeight: 600, fontSize: 12.75 }}>{ex.question}</div>
                            <div style={{ fontSize: 12, color: "var(--ink-muted)", marginTop: 3 }}>
                              Student: &ldquo;{ex.student_answer}&rdquo;
                            </div>
                          </td>
                          <td style={{ fontSize: 12.25, color: "var(--ink-secondary)", minWidth: 160 }}>
                            <div className="mono" style={{ fontSize: 11, marginBottom: 4 }}>
                              {ex.base_score.accuracy_pct}%
                            </div>
                            {ex.base_output}
                          </td>
                          <td style={{ fontSize: 12.25, minWidth: 220 }}>
                            <div className="mono" style={{ fontSize: 11, color: "var(--accent)", fontWeight: 600, marginBottom: 4 }}>
                              {ex.finetuned_score.accuracy_pct}%
                            </div>
                            {ex.finetuned_output}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
