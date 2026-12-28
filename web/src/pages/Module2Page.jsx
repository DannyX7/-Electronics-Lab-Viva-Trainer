import { useEffect, useState } from "react";
import { AlertCircle, BarChart3, FileText, Loader2, Sparkles, Tag } from "lucide-react";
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

  // Encoder
  const [clsQuestion, setClsQuestion] = useState(
    selectedExperiment
      ? `How do you verify the key measurement for ${selectedExperiment.title}?`
      : "What is the phase shift of a low pass rc filter at the cutoff frequency?"
  );
  const [clsResult, setClsResult] = useState(null);

  // Decoder
  const [topic, setTopic] = useState(selectedExperiment?.topic || "Op-Amps");
  const [temperature, setTemperature] = useState(0.7);
  const [topK, setTopK] = useState(20);
  const [topP, setTopP] = useState(0.9);
  const [genHistory, setGenHistory] = useState([]);

  // Seq2Seq
  const [procedure, setProcedure] = useState(SAMPLE_PROCEDURE);
  const [sumResult, setSumResult] = useState(null);

  // Report
  const [report, setReport] = useState(null);

  useEffect(() => {
    if (tab === "report" && !report) {
      api
        .get("/m2/report")
        .then(({ data }) => setReport(data))
        .catch((err) => setError(extractErrorMessage(err)));
    }
  }, [tab, report]);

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
        temperature: Number(temperature),
        top_k: Number(topK),
        top_p: Number(topP),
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
          <h1>Module 2 — Custom Transformers (From Scratch)</h1>
          <p>
            Three compact PyTorch Transformers initialized randomly and trained on our Electronics
            Lab corpus with a custom tokenizer — no pretrained weights.
          </p>
        </div>
      </div>

      <div className="tabs" role="tablist">
        <button
          type="button"
          className={`tab-btn ${tab === "classify" ? "active" : ""}`}
          onClick={() => { setTab("classify"); setError(""); }}
        >
          <Tag size={15} /> Topic Classifier (Encoder)
        </button>
        <button
          type="button"
          className={`tab-btn ${tab === "generate" ? "active" : ""}`}
          onClick={() => { setTab("generate"); setError(""); }}
        >
          <Sparkles size={15} /> Question Gen (Decoder)
        </button>
        <button
          type="button"
          className={`tab-btn ${tab === "summarize" ? "active" : ""}`}
          onClick={() => { setTab("summarize"); setError(""); }}
        >
          <FileText size={15} /> Summarizer (Enc-Dec)
        </button>
        <button
          type="button"
          className={`tab-btn ${tab === "report" ? "active" : ""}`}
          onClick={() => { setTab("report"); setError(""); }}
        >
          <BarChart3 size={15} /> Training Report & Curves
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
            <h3 className="panel-title">Encoder-Only Topic Classifier</h3>
            <p className="panel-desc">
              BERT-style 2-layer pre-norm Transformer encoder predicting one of 6 lab topics.
            </p>
            <div className="field">
              <label htmlFor="m2-cls-q">Circuit / Viva Question</label>
              <textarea
                id="m2-cls-q"
                value={clsQuestion}
                onChange={(e) => setClsQuestion(e.target.value)}
                required
              />
            </div>
            <button type="submit" className="btn btn-primary" disabled={loading}>
              {loading && <Loader2 size={15} className="spin" />}
              Classify Topic
            </button>
          </form>

          <div className="panel">
            <h3 className="panel-title">Prediction Distribution</h3>
            {!clsResult ? (
              <div className="empty-state" style={{ marginTop: 12 }}>
                Enter any electronics question to inspect softmax topic probabilities.
              </div>
            ) : (
              <div style={{ marginTop: 12 }}>
                <div className="result-section">
                  <div className="result-kicker">Predicted Topic</div>
                  <div style={{ fontSize: 22, fontWeight: 700, color: "var(--accent)" }}>
                    {clsResult.predicted_topic}{" "}
                    <span style={{ fontSize: 14, color: "var(--ink-secondary)", fontWeight: 500 }}>
                      ({(clsResult.confidence * 100).toFixed(1)}%)
                    </span>
                  </div>
                </div>
                {clsResult.distribution.map((row, idx) => (
                  <div key={row.topic} className="prob-row">
                    <span style={{ fontWeight: idx === 0 ? 600 : 400 }}>{row.topic}</span>
                    <div className="prob-track">
                      <div
                        className={`prob-fill ${idx === 0 ? "" : "muted"}`}
                        style={{ width: `${Math.max(row.probability * 100, 1)}%` }}
                      />
                    </div>
                    <span className="mono" style={{ fontSize: 12, textAlign: "right" }}>
                      {(row.probability * 100).toFixed(1)}%
                    </span>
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
            <h3 className="panel-title">Decoder-Only Viva Question Generator</h3>
            <p className="panel-desc">
              GPT-style causal self-attention Transformer. Adjust sampling controls to compare
              conservative vs. creative outputs.
            </p>
            <div className="field">
              <label htmlFor="m2-topic">Conditioning Topic Token</label>
              <select id="m2-topic" value={topic} onChange={(e) => setTopic(e.target.value)}>
                {TOPICS.map((t) => (
                  <option key={t} value={t}>{t}</option>
                ))}
              </select>
            </div>
            <div className="field">
              <label>
                <span>Temperature</span>
                <span className="mono">{Number(temperature).toFixed(2)}</span>
              </label>
              <input
                type="range"
                min="0.1"
                max="1.5"
                step="0.05"
                value={temperature}
                onChange={(e) => setTemperature(e.target.value)}
                className="range-input"
              />
            </div>
            <div className="field">
              <label>
                <span>Top-K</span>
                <span className="mono">{topK}</span>
              </label>
              <input
                type="range"
                min="1"
                max="60"
                step="1"
                value={topK}
                onChange={(e) => setTopK(e.target.value)}
                className="range-input"
              />
            </div>
            <div className="field">
              <label>
                <span>Top-P (Nucleus)</span>
                <span className="mono">{Number(topP).toFixed(2)}</span>
              </label>
              <input
                type="range"
                min="0.2"
                max="1.0"
                step="0.05"
                value={topP}
                onChange={(e) => setTopP(e.target.value)}
                className="range-input"
              />
            </div>
            <button type="submit" className="btn btn-primary" disabled={loading}>
              {loading && <Loader2 size={15} className="spin" />}
              Generate Viva Question
            </button>
          </form>

          <div className="panel">
            <h3 className="panel-title">Generated History</h3>
            <p className="panel-desc">Recent outputs with their exact decoding settings.</p>
            {genHistory.length === 0 ? (
              <div className="empty-state">
                Click generate to compare outputs across temperature, top-k, and top-p values.
              </div>
            ) : (
              genHistory.map((item, idx) => (
                <div key={idx} className="result-section">
                  <div className="result-kicker" style={{ display: "flex", justifyContent: "space-between" }}>
                    <span>{item.topic}</span>
                    <span className="mono">
                      T={item.sampling.temperature} · k={item.sampling.top_k} · p={item.sampling.top_p}
                    </span>
                  </div>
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
            <h3 className="panel-title">Encoder-Decoder Procedure Summarizer</h3>
            <p className="panel-desc">
              T5-style Transformer with cross-attention condensing long lab procedures into a concise summary.
            </p>
            <div className="field">
              <label htmlFor="m2-proc">Experiment Procedure Text</label>
              <textarea
                id="m2-proc"
                style={{ minHeight: 148 }}
                value={procedure}
                onChange={(e) => setProcedure(e.target.value)}
                required
              />
            </div>
            <button type="submit" className="btn btn-primary" disabled={loading}>
              {loading && <Loader2 size={15} className="spin" />}
              Summarize Procedure
            </button>
          </form>

          <div className="panel">
            <h3 className="panel-title">Generated Summary</h3>
            {!sumResult ? (
              <div className="empty-state" style={{ marginTop: 12 }}>
                Submit an experiment procedure to produce a condensed viva revision summary.
              </div>
            ) : (
              <div style={{ marginTop: 12 }}>
                <div className="result-section">
                  <div className="result-kicker">Summary</div>
                  <p style={{ fontSize: 15, fontWeight: 500 }}>{sumResult.summary}</p>
                </div>
                <div className="chip-list">
                  <span className="chip mono">Input: {sumResult.input_tokens} tokens</span>
                  <span className="chip mono">Output: {sumResult.output_tokens} tokens</span>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {tab === "report" && (
        <div>
          {!report ? (
            <div className="empty-state">Loading saved training metrics and loss curves...</div>
          ) : (
            <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
              <div className="grid-3">
                <div className="metric-tile">
                  <div className="metric-label">Encoder-Only (Test)</div>
                  <div className="metric-val">{(report.encoder.test_accuracy * 100).toFixed(1)}%</div>
                  <div className="metric-sub">
                    Macro-F1 {report.encoder.test_macro_f1} · {report.encoder.params.toLocaleString()} params
                  </div>
                </div>
                <div className="metric-tile">
                  <div className="metric-label">Decoder-Only (Test)</div>
                  <div className="metric-val">PPL {report.decoder.test_perplexity}</div>
                  <div className="metric-sub">
                    Test Loss {report.decoder.test_loss} · {report.decoder.params.toLocaleString()} params
                  </div>
                </div>
                <div className="metric-tile">
                  <div className="metric-label">Encoder-Decoder (Test)</div>
                  <div className="metric-val">ROUGE-L {report.seq2seq.rouge.rougeL}</div>
                  <div className="metric-sub">
                    R1 {report.seq2seq.rouge.rouge1} · R2 {report.seq2seq.rouge.rouge2}
                  </div>
                </div>
              </div>

              <div className="panel">
                <h3 className="panel-title">Hyperparameter Justification</h3>
                <p style={{ color: "var(--ink-secondary)", fontSize: 13.75 }}>
                  {report.hyperparameters.justification}
                </p>
                <div className="chip-list" style={{ marginTop: 12 }}>
                  <span className="chip mono">vocab={report.tokenizer.vocab_size}</span>
                  <span className="chip mono">d_model={report.hyperparameters.d_model}</span>
                  <span className="chip mono">heads={report.hyperparameters.n_heads}</span>
                  <span className="chip mono">d_ff={report.hyperparameters.d_ff}</span>
                  <span className="chip mono">dropout={report.hyperparameters.dropout}</span>
                </div>
              </div>

              <div className="grid-2">
                <div className="panel panel-tight">
                  <div className="result-kicker">Encoder Loss Curve</div>
                  <img className="plot-img" src="/api/m2/plots/encoder_loss.png" alt="Encoder loss curve" />
                </div>
                <div className="panel panel-tight">
                  <div className="result-kicker">Encoder Confusion Matrix</div>
                  <img className="plot-img" src="/api/m2/plots/encoder_cm.png" alt="Encoder confusion matrix" />
                </div>
                <div className="panel panel-tight">
                  <div className="result-kicker">Decoder Loss Curve</div>
                  <img className="plot-img" src="/api/m2/plots/decoder_loss.png" alt="Decoder loss curve" />
                </div>
                <div className="panel panel-tight">
                  <div className="result-kicker">Encoder-Decoder Loss Curve</div>
                  <img className="plot-img" src="/api/m2/plots/seq2seq_loss.png" alt="Seq2Seq loss curve" />
                </div>
              </div>

              <div>
                <h3 style={{ fontSize: 16, marginBottom: 10 }}>Decoder Sampling Comparison Table</h3>
                <div className="table-wrap">
                  <table>
                    <thead>
                      <tr>
                        <th>Topic</th>
                        <th>Temperature</th>
                        <th>Top-K</th>
                        <th>Top-P</th>
                        <th>Generated Question</th>
                      </tr>
                    </thead>
                    <tbody>
                      {report.decoder.sampling_tests.map((s, idx) => (
                        <tr key={idx}>
                          <td>{s.topic}</td>
                          <td className="mono">{s.temperature}</td>
                          <td className="mono">{s.top_k}</td>
                          <td className="mono">{s.top_p}</td>
                          <td>{s.output}</td>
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
