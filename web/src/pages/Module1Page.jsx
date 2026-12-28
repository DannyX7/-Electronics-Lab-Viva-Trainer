import { useRef, useState } from "react";
import {
  AlertCircle,
  Code2,
  FileText,
  Image as ImageIcon,
  Loader2,
  Mic,
  Square,
  Upload,
  Video,
} from "lucide-react";
import { api, extractErrorMessage } from "../api/client";

const MODALITIES = [
  { id: "text", label: "Circuit Question", icon: FileText },
  { id: "audio", label: "Spoken Answer", icon: Mic },
  { id: "video", label: "Lab Demo Video", icon: Video },
  { id: "image", label: "Breadboard Photo", icon: ImageIcon },
];

export default function Module1Page({ selectedExperiment }) {
  const [tab, setTab] = useState("text");
  const [loading, setLoading] = useState(false);
  const [showJson, setShowJson] = useState(true);
  const [error, setError] = useState(null);
  const [result, setResult] = useState(null);

  // Text form
  const [question, setQuestion] = useState(
    selectedExperiment
      ? `Explain the working principle and key formula for ${selectedExperiment.title}.`
      : "Why does an inverting LM741 op-amp create a virtual ground at the inverting terminal?"
  );
  const [expTitle, setExpTitle] = useState(
    selectedExperiment?.title || "Inverting & Non-Inverting Op-Amp (LM741)"
  );

  // Audio form
  const [audioFile, setAudioFile] = useState(null);
  const [audioPrompt, setAudioPrompt] = useState(
    "What is the forward knee voltage of a silicon 1N4007 diode and why is a series resistor required?"
  );
  const [recording, setRecording] = useState(false);
  const mediaRecorderRef = useRef(null);
  const chunksRef = useRef([]);

  // Video form
  const [videoFile, setVideoFile] = useState(null);

  // Image form
  const [imageFile, setImageFile] = useState(null);
  const [imagePreview, setImagePreview] = useState("/images/breadboard-sample.jpg");

  function switchTab(next) {
    setTab(next);
    setResult(null);
    setError(null);
  }

  async function useSampleBreadboard() {
    const res = await fetch("/images/breadboard-sample.jpg");
    const blob = await res.blob();
    const f = new File([blob], "breadboard-sample.jpg", { type: "image/jpeg" });
    setImageFile(f);
    setImagePreview(URL.createObjectURL(blob));
    setExpTitle("PN Junction Diode (1N4007) I-V Characteristics");
  }

  async function startRecording() {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mr = new MediaRecorder(stream);
      chunksRef.current = [];
      mr.ondataavailable = (e) => {
        if (e.data.size > 0) chunksRef.current.push(e.data);
      };
      mr.onstop = () => {
        const blob = new Blob(chunksRef.current, { type: "audio/webm" });
        setAudioFile(new File([blob], "viva-answer.webm", { type: "audio/webm" }));
        stream.getTracks().forEach((t) => t.stop());
      };
      mr.start();
      mediaRecorderRef.current = mr;
      setRecording(true);
    } catch {
      setError({ code: 0, detail: "Microphone access was denied. Upload an audio file instead." });
    }
  }

  function stopRecording() {
    mediaRecorderRef.current?.stop();
    setRecording(false);
  }

  async function submitText(e) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    setResult(null);
    try {
      const { data } = await api.post("/m1/text", { question, experiment_title: expTitle });
      setResult(data);
    } catch (err) {
      setError(err.response?.data || { code: err.response?.status || 500, detail: extractErrorMessage(err) });
    } finally {
      setLoading(false);
    }
  }

  async function submitAudio(e) {
    e.preventDefault();
    if (!audioFile) {
      setError({ code: 400, detail: "Record or upload an audio answer before submitting." });
      return;
    }
    setLoading(true);
    setError(null);
    setResult(null);
    try {
      const form = new FormData();
      form.append("file", audioFile);
      form.append("question", audioPrompt);
      form.append("experiment_title", expTitle);
      const { data } = await api.post("/m1/audio", form);
      setResult(data);
    } catch (err) {
      setError(err.response?.data || { code: err.response?.status || 500, detail: extractErrorMessage(err) });
    } finally {
      setLoading(false);
    }
  }

  async function submitVideo(e) {
    e.preventDefault();
    if (!videoFile) {
      setError({ code: 400, detail: "Select a short lab demo video (.mp4 / .webm) first." });
      return;
    }
    setLoading(true);
    setError(null);
    setResult(null);
    try {
      const form = new FormData();
      form.append("file", videoFile);
      form.append("experiment_title", expTitle);
      const { data } = await api.post("/m1/video", form);
      setResult(data);
    } catch (err) {
      setError(err.response?.data || { code: err.response?.status || 500, detail: extractErrorMessage(err) });
    } finally {
      setLoading(false);
    }
  }

  async function submitImage(e) {
    e.preventDefault();
    let fileToSend = imageFile;
    if (!fileToSend) {
      const res = await fetch("/images/breadboard-sample.jpg");
      const blob = await res.blob();
      fileToSend = new File([blob], "breadboard-sample.jpg", { type: "image/jpeg" });
    }
    setLoading(true);
    setError(null);
    setResult(null);
    try {
      const form = new FormData();
      form.append("file", fileToSend);
      form.append("experiment_title", expTitle);
      const { data } = await api.post("/m1/image", form);
      setResult(data);
    } catch (err) {
      setError(err.response?.data || { code: err.response?.status || 500, detail: extractErrorMessage(err) });
    } finally {
      setLoading(false);
    }
  }

  return (
    <div>
      <div className="page-header">
        <div>
          <h1>Module 1 — Multimodal Viva Trainer</h1>
          <p>
            Calls existing multimodal AI models with strict Pydantic JSON response validation across
            text, audio, video, and breadboard photos. Errors are also returned as structured JSON.
          </p>
        </div>
      </div>

      <div className="tabs" role="tablist">
        {MODALITIES.map((m) => {
          const Icon = m.icon;
          return (
            <button
              key={m.id}
              id={`m1-tab-${m.id}`}
              type="button"
              role="tab"
              aria-selected={tab === m.id}
              className={`tab-btn ${tab === m.id ? "active" : ""}`}
              onClick={() => switchTab(m.id)}
            >
              <Icon size={15} />
              {m.label}
            </button>
          );
        })}
      </div>

      <div className="split-work">
        <div className="panel">
          {tab === "text" && (
            <form onSubmit={submitText}>
              <h3 className="panel-title">Circuit Question</h3>
              <p className="panel-desc">
                Schema: <span className="mono">{`{ explanation, formula, example }`}</span>
              </p>
              <div className="field">
                <label htmlFor="m1-exp-title">Experiment Context</label>
                <input
                  id="m1-exp-title"
                  type="text"
                  value={expTitle}
                  onChange={(e) => setExpTitle(e.target.value)}
                />
              </div>
              <div className="field">
                <label htmlFor="m1-question">Your Circuit Question</label>
                <textarea
                  id="m1-question"
                  value={question}
                  onChange={(e) => setQuestion(e.target.value)}
                  required
                />
              </div>
              <button type="submit" className="btn btn-primary" disabled={loading}>
                {loading && <Loader2 size={15} className="spin" />}
                {loading ? "Analyzing..." : "Ask AI Instructor"}
              </button>
            </form>
          )}

          {tab === "audio" && (
            <form onSubmit={submitAudio}>
              <h3 className="panel-title">Spoken Viva Answer</h3>
              <p className="panel-desc">
                Schema: <span className="mono">{`{ transcript, accuracy_score, gaps[] }`}</span>
              </p>
              <div className="field">
                <label htmlFor="m1-audio-prompt">Viva Question Asked</label>
                <textarea
                  id="m1-audio-prompt"
                  value={audioPrompt}
                  onChange={(e) => setAudioPrompt(e.target.value)}
                  required
                />
              </div>
              <div className="field">
                <label>Record or Upload Audio</label>
                <div style={{ display: "flex", gap: 10, flexWrap: "wrap", marginBottom: 10 }}>
                  {!recording ? (
                    <button type="button" className="btn btn-secondary btn-sm" onClick={startRecording}>
                      <Mic size={14} /> Record from Mic
                    </button>
                  ) : (
                    <button type="button" className="btn btn-primary btn-sm" onClick={stopRecording}>
                      <Square size={14} /> Stop Recording
                    </button>
                  )}
                  <label className="btn btn-secondary btn-sm" style={{ cursor: "pointer" }}>
                    <Upload size={14} /> Upload WAV / MP3
                    <input
                      type="file"
                      accept="audio/*"
                      hidden
                      onChange={(e) => setAudioFile(e.target.files?.[0] || null)}
                    />
                  </label>
                </div>
                {audioFile && (
                  <div className="chip">{audioFile.name} ({Math.round(audioFile.size / 1024)} KB)</div>
                )}
              </div>
              <button type="submit" className="btn btn-primary" disabled={loading}>
                {loading && <Loader2 size={15} className="spin" />}
                {loading ? "Transcribing & scoring..." : "Evaluate Spoken Answer"}
              </button>
            </form>
          )}

          {tab === "video" && (
            <form onSubmit={submitVideo}>
              <h3 className="panel-title">Lab Demo Video</h3>
              <p className="panel-desc">
                Schema: <span className="mono">{`{ summary, steps[], mcqs[] }`}</span>
              </p>
              <div className="field">
                <label htmlFor="m1-video-title">Experiment Title</label>
                <input
                  id="m1-video-title"
                  type="text"
                  value={expTitle}
                  onChange={(e) => setExpTitle(e.target.value)}
                />
              </div>
              <div className="field">
                <label className="dropzone">
                  <Upload size={20} style={{ color: "var(--accent)", marginBottom: 6 }} />
                  <div style={{ fontWeight: 600, fontSize: 13.5 }}>
                    {videoFile ? videoFile.name : "Choose a lab demonstration video"}
                  </div>
                  <div style={{ fontSize: 12, color: "var(--ink-muted)", marginTop: 4 }}>
                    MP4, WebM, or MOV · up to 40 MB
                  </div>
                  <input
                    type="file"
                    accept="video/*"
                    hidden
                    onChange={(e) => setVideoFile(e.target.files?.[0] || null)}
                  />
                </label>
              </div>
              <button type="submit" className="btn btn-primary" disabled={loading}>
                {loading && <Loader2 size={15} className="spin" />}
                {loading ? "Analyzing video..." : "Extract Steps & MCQs"}
              </button>
            </form>
          )}

          {tab === "image" && (
            <form onSubmit={submitImage}>
              <h3 className="panel-title">Breadboard / Circuit Photo Check</h3>
              <p className="panel-desc">
                Schema: <span className="mono">{`{ components[], wiring_issues[], verdict }`}</span>
              </p>
              <div className="field">
                <label htmlFor="m1-img-title">Expected Circuit</label>
                <input
                  id="m1-img-title"
                  type="text"
                  value={expTitle}
                  onChange={(e) => setExpTitle(e.target.value)}
                />
              </div>
              <div className="field">
                <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                  <label className="btn btn-secondary btn-sm" style={{ cursor: "pointer" }}>
                    <Upload size={14} /> Upload Photo
                    <input
                      type="file"
                      accept="image/png,image/jpeg,image/webp"
                      hidden
                      onChange={(e) => {
                        const f = e.target.files?.[0];
                        if (f) {
                          setImageFile(f);
                          setImagePreview(URL.createObjectURL(f));
                        }
                      }}
                    />
                  </label>
                  <button type="button" className="btn btn-ghost btn-sm" onClick={useSampleBreadboard}>
                    Use Sample Breadboard
                  </button>
                </div>
                {imagePreview && (
                  <img
                    src={imagePreview}
                    alt="Selected breadboard circuit for inspection"
                    className="preview-img"
                  />
                )}
              </div>
              <button type="submit" className="btn btn-primary" disabled={loading}>
                {loading && <Loader2 size={15} className="spin" />}
                {loading ? "Inspecting wiring..." : "Inspect Breadboard Photo"}
              </button>
            </form>
          )}
        </div>

        <div className="panel">
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 14 }}>
            <h3 className="panel-title" style={{ margin: 0 }}>Validated Response</h3>
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={() => setShowJson((v) => !v)}
            >
              <Code2 size={14} />
              {showJson ? "Hide JSON" : "Show JSON"}
            </button>
          </div>

          {error && (
            <div>
              <div className="alert alert-error" role="alert">
                <AlertCircle size={16} style={{ flexShrink: 0, marginTop: 2 }} />
                <span>
                  {typeof error.detail === "string" ? error.detail : "Structured JSON error returned."}
                </span>
              </div>
              {showJson && (
                <pre className="json-block">{JSON.stringify(error, null, 2)}</pre>
              )}
            </div>
          )}

          {!error && !result && !loading && (
            <div className="empty-state">
              Submit any modality on the left to view the structured evaluation report and raw
              Pydantic-validated JSON payload.
            </div>
          )}

          {loading && (
            <div className="empty-state">
              <Loader2 size={22} className="spin" style={{ marginBottom: 8, color: "var(--accent)" }} />
              <div>Calling multimodal endpoint and validating JSON schema...</div>
            </div>
          )}

          {result && tab === "text" && (
            <div>
              <div className="result-section">
                <div className="result-kicker">Explanation</div>
                <p>{result.explanation}</p>
              </div>
              <div className="result-section">
                <div className="result-kicker">Key Formula</div>
                <div className="formula-box">{result.formula}</div>
              </div>
              <div className="result-section">
                <div className="result-kicker">Worked Example</div>
                <p>{result.example}</p>
              </div>
            </div>
          )}

          {result && tab === "audio" && (
            <div>
              <div className="result-section">
                <div className="result-kicker">Accuracy Score</div>
                <div style={{ fontSize: 28, fontWeight: 700, color: "var(--accent)" }}>
                  {result.accuracy_score}%
                </div>
              </div>
              <div className="result-section">
                <div className="result-kicker">Transcript</div>
                <p>{result.transcript}</p>
              </div>
              <div className="result-section">
                <div className="result-kicker">Identified Gaps</div>
                {result.gaps?.length ? (
                  <ul className="bullet-list">
                    {result.gaps.map((g, idx) => <li key={idx}>{g}</li>)}
                  </ul>
                ) : (
                  <p>No major conceptual gaps detected.</p>
                )}
              </div>
            </div>
          )}

          {result && tab === "video" && (
            <div>
              <div className="result-section">
                <div className="result-kicker">Summary</div>
                <p>{result.summary}</p>
              </div>
              <div className="result-section">
                <div className="result-kicker">Procedure Steps</div>
                <ol className="bullet-list">
                  {result.steps?.map((s, idx) => <li key={idx}>{s}</li>)}
                </ol>
              </div>
              <div className="result-section">
                <div className="result-kicker">Generated Viva MCQs</div>
                {result.mcqs?.map((m, idx) => (
                  <div key={idx} style={{ marginBottom: 10 }}>
                    <strong style={{ fontSize: 13.5 }}>{idx + 1}. {m.question}</strong>
                    <div style={{ fontSize: 12.5, color: "var(--ink-secondary)", marginTop: 3 }}>
                      Answer: <span className="mono">{m.answer}</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {result && tab === "image" && (
            <div>
              <div className="result-section">
                <div className="result-kicker">Verdict</div>
                <p style={{ fontWeight: 600 }}>{result.verdict}</p>
              </div>
              <div className="result-section">
                <div className="result-kicker">Detected Components</div>
                <div className="chip-list">
                  {result.components?.map((c, idx) => <span key={idx} className="chip">{c}</span>)}
                </div>
              </div>
              <div className="result-section">
                <div className="result-kicker">Wiring & Polarity Issues</div>
                {result.wiring_issues?.length ? (
                  <ul className="bullet-list">
                    {result.wiring_issues.map((w, idx) => <li key={idx}>{w}</li>)}
                  </ul>
                ) : (
                  <p>No wiring issues detected.</p>
                )}
              </div>
            </div>
          )}

          {result && showJson && (
            <pre className="json-block">{JSON.stringify(result, null, 2)}</pre>
          )}
        </div>
      </div>
    </div>
  );
}
