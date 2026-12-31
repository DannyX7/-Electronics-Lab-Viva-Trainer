import { useRef, useState } from "react";
import {
  AlertCircle,
  CheckCircle2,
  FileText,
  Image as ImageIcon,
  Loader2,
  Mic,
  Square,
  Upload,
  Video,
} from "lucide-react";
import { api, extractErrorMessage } from "../api/client";
import { useAuth } from "../context/AuthContext";

const MODALITIES = [
  { id: "text", label: "Concept Question", icon: FileText },
  { id: "audio", label: "Spoken Viva", icon: Mic },
  { id: "video", label: "Lab Demo Clip", icon: Video },
  { id: "image", label: "Breadboard Check", icon: ImageIcon },
];

function slugifyTitle(text) {
  return (text || "electronics-lab")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 64) || "electronics-lab";
}

export default function Module1Page({ selectedExperiment }) {
  const { user } = useAuth();
  const [tab, setTab] = useState("text");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [savedMsg, setSavedMsg] = useState("");
  const [result, setResult] = useState(null);

  const [question, setQuestion] = useState(
    selectedExperiment
      ? `Explain the working principle and key formula for ${selectedExperiment.title}.`
      : "Why does an inverting LM741 op-amp create a virtual ground at the inverting terminal?"
  );
  const [expTitle, setExpTitle] = useState(
    selectedExperiment?.title || "Inverting & Non-Inverting Op-Amp (LM741)"
  );

  const [audioFile, setAudioFile] = useState(null);
  const [audioPrompt, setAudioPrompt] = useState(
    "What is the forward knee voltage of a silicon 1N4007 diode and why is a series resistor required?"
  );
  const [recording, setRecording] = useState(false);
  const mediaRecorderRef = useRef(null);
  const chunksRef = useRef([]);

  const [videoFile, setVideoFile] = useState(null);
  const [imageFile, setImageFile] = useState(null);
  const [imagePreview, setImagePreview] = useState("/images/breadboard-sample.jpg");

  function switchTab(next) {
    setTab(next);
    setResult(null);
    setError("");
    setSavedMsg("");
  }

  async function savePracticeScore({ moduleName, score, gaps }) {
    if (user?.role !== "student") return;
    try {
      const clamped = Math.max(0, Math.min(100, Number(score) || 0));
      await api.post("/auth/scores", {
        experiment_slug: selectedExperiment?.slug || slugifyTitle(expTitle),
        experiment_title: expTitle || "Electronics Lab Practice",
        module: moduleName,
        score: clamped,
        max_score: 100,
        gaps: Array.isArray(gaps) ? gaps.slice(0, 6) : [],
      });
      setSavedMsg(`Saved to your private Viva Scores (${Math.round(clamped)}/100).`);
    } catch {
      // Do not interrupt the review sheet if score persistence is temporarily unreachable
    }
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
      setError("Microphone access was denied. Please upload a WAV or MP3 recording instead.");
    }
  }

  function stopRecording() {
    mediaRecorderRef.current?.stop();
    setRecording(false);
  }

  async function submitText(e) {
    e.preventDefault();
    setLoading(true);
    setError("");
    setSavedMsg("");
    setResult(null);
    try {
      const { data } = await api.post("/m1/text", { question, experiment_title: expTitle });
      setResult(data);
    } catch (err) {
      setError(extractErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }

  async function submitAudio(e) {
    e.preventDefault();
    if (!audioFile) {
      setError("Record or upload a spoken answer before submitting.");
      return;
    }
    setLoading(true);
    setError("");
    setSavedMsg("");
    setResult(null);
    try {
      const form = new FormData();
      form.append("file", audioFile);
      form.append("question", audioPrompt);
      form.append("experiment_title", expTitle);
      const { data } = await api.post("/m1/audio", form);
      setResult(data);
      await savePracticeScore({
        moduleName: "module1_audio",
        score: data.accuracy_score,
        gaps: data.gaps,
      });
    } catch (err) {
      setError(extractErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }

  async function submitVideo(e) {
    e.preventDefault();
    if (!videoFile) {
      setError("Select a short lab demonstration clip (.mp4 / .webm) first.");
      return;
    }
    setLoading(true);
    setError("");
    setSavedMsg("");
    setResult(null);
    try {
      const form = new FormData();
      form.append("file", videoFile);
      form.append("experiment_title", expTitle);
      const { data } = await api.post("/m1/video", form);
      setResult(data);
    } catch (err) {
      setError(extractErrorMessage(err));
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
    setError("");
    setSavedMsg("");
    setResult(null);
    try {
      const form = new FormData();
      form.append("file", fileToSend);
      form.append("experiment_title", expTitle);
      const { data } = await api.post("/m1/image", form);
      setResult(data);
      const issues = Array.isArray(data.wiring_issues) ? data.wiring_issues : [];
      const inspectionScore = issues.length === 0 ? 100 : Math.max(40, 100 - issues.length * 15);
      await savePracticeScore({
        moduleName: "module1_image",
        score: inspectionScore,
        gaps: issues,
      });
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
          <div className="vv-eyebrow">Workbench 01</div>
          <h1>Viva &amp; Circuit <span className="vv-heading-muted">Studio.</span></h1>
          <p>
            Review circuit concepts, practice oral viva answers, break down lab demonstration
            videos, and inspect breadboard wiring photos before evaluation.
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
              <h3 className="panel-title">Circuit Concept Question</h3>
              <p className="panel-desc">Get a clear explanation, governing formula, and worked numerical example.</p>
              <div className="field">
                <label htmlFor="m1-exp-title">Experiment</label>
                <input id="m1-exp-title" type="text" value={expTitle} onChange={(e) => setExpTitle(e.target.value)} />
              </div>
              <div className="field">
                <label htmlFor="m1-question">Your Question</label>
                <textarea id="m1-question" value={question} onChange={(e) => setQuestion(e.target.value)} required />
              </div>
              <button type="submit" className="btn btn-primary" disabled={loading}>
                {loading && <Loader2 size={15} className="spin" />}
                {loading ? "Checking concept..." : "Explain Concept"}
              </button>
            </form>
          )}

          {tab === "audio" && (
            <form onSubmit={submitAudio}>
              <h3 className="panel-title">Spoken Viva Practice</h3>
              <p className="panel-desc">Record or upload your verbal answer to check accuracy and missing concepts.</p>
              <div className="field">
                <label htmlFor="m1-audio-prompt">Viva Question</label>
                <textarea id="m1-audio-prompt" value={audioPrompt} onChange={(e) => setAudioPrompt(e.target.value)} required />
              </div>
              <div className="field">
                <label>Voice Recording</label>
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
                    <input type="file" accept="audio/*" hidden onChange={(e) => setAudioFile(e.target.files?.[0] || null)} />
                  </label>
                </div>
                {audioFile && <div className="chip">{audioFile.name} ({Math.round(audioFile.size / 1024)} KB)</div>}
              </div>
              <button type="submit" className="btn btn-primary" disabled={loading}>
                {loading && <Loader2 size={15} className="spin" />}
                {loading ? "Evaluating answer..." : "Check Spoken Answer"}
              </button>
            </form>
          )}

          {tab === "video" && (
            <form onSubmit={submitVideo}>
              <h3 className="panel-title">Lab Demonstration Clip</h3>
              <p className="panel-desc">Upload a short practical clip to extract procedure steps and revision questions.</p>
              <div className="field">
                <label htmlFor="m1-video-title">Experiment Title</label>
                <input id="m1-video-title" type="text" value={expTitle} onChange={(e) => setExpTitle(e.target.value)} />
              </div>
              <div className="field">
                <label className="dropzone">
                  <Upload size={20} style={{ color: "var(--accent)", marginBottom: 6 }} />
                  <div style={{ fontWeight: 600, fontSize: 13.5 }}>{videoFile ? videoFile.name : "Choose a lab demonstration video"}</div>
                  <div style={{ fontSize: 12, color: "var(--ink-muted)", marginTop: 4 }}>MP4, WebM, or MOV · up to 40 MB</div>
                  <input type="file" accept="video/*" hidden onChange={(e) => setVideoFile(e.target.files?.[0] || null)} />
                </label>
              </div>
              <button type="submit" className="btn btn-primary" disabled={loading}>
                {loading && <Loader2 size={15} className="spin" />}
                {loading ? "Reviewing clip..." : "Extract Steps & Quiz"}
              </button>
            </form>
          )}

          {tab === "image" && (
            <form onSubmit={submitImage}>
              <h3 className="panel-title">Breadboard Photo Inspection</h3>
              <p className="panel-desc">Upload a clear overhead photo of your circuit to check components and wiring polarity.</p>
              <div className="field">
                <label htmlFor="m1-img-title">Expected Circuit</label>
                <input id="m1-img-title" type="text" value={expTitle} onChange={(e) => setExpTitle(e.target.value)} />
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
                        if (f) { setImageFile(f); setImagePreview(URL.createObjectURL(f)); }
                      }}
                    />
                  </label>
                  <button type="button" className="btn btn-ghost btn-sm" onClick={useSampleBreadboard}>
                    Use Sample Breadboard
                  </button>
                </div>
                {imagePreview && <img src={imagePreview} alt="Breadboard circuit photo for inspection" className="preview-img" />}
              </div>
              <button type="submit" className="btn btn-primary" disabled={loading}>
                {loading && <Loader2 size={15} className="spin" />}
                {loading ? "Inspecting wiring..." : "Inspect Circuit Photo"}
              </button>
            </form>
          )}
        </div>

        <div className="panel">
          <h3 className="panel-title" style={{ marginBottom: 14 }}>Lab Review Sheet</h3>

          {savedMsg && (
            <div className="alert alert-success" role="status">
              <CheckCircle2 size={16} style={{ flexShrink: 0, marginTop: 2 }} />
              <span>{savedMsg}</span>
            </div>
          )}

          {error && (
            <div className="alert alert-error" role="alert">
              <AlertCircle size={16} style={{ flexShrink: 0, marginTop: 2 }} />
              <span>{error}</span>
            </div>
          )}

          {!error && !result && !loading && (
            <div className="empty-state">
              Submit a circuit question, voice clip, demo video, or breadboard photo on the left to review your lab feedback.
            </div>
          )}

          {loading && (
            <div className="empty-state">
              <Loader2 size={22} className="spin" style={{ marginBottom: 8, color: "var(--accent)" }} />
              <div>Preparing your electronics review...</div>
            </div>
          )}

          {result && tab === "text" && (
            <div>
              <div className="result-section">
                <div className="result-kicker">Explanation</div>
                <p>{result.explanation}</p>
              </div>
              <div className="result-section">
                <div className="result-kicker">Governing Formula</div>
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
                <div className="result-kicker">Score</div>
                <div style={{ fontSize: 28, fontWeight: 700, color: "var(--accent)" }}>{result.accuracy_score}%</div>
              </div>
              <div className="result-section">
                <div className="result-kicker">Your Spoken Response</div>
                <p>{result.transcript}</p>
              </div>
              <div className="result-section">
                <div className="result-kicker">Points to Add</div>
                {result.gaps?.length ? (
                  <ul className="bullet-list">{result.gaps.map((g, idx) => <li key={idx}>{g}</li>)}</ul>
                ) : (
                  <p>All key points covered clearly.</p>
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
                <ol className="bullet-list">{result.steps?.map((s, idx) => <li key={idx}>{s}</li>)}</ol>
              </div>
              <div className="result-section">
                <div className="result-kicker">Quick Check Questions</div>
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
                <div className="result-kicker">Inspection Verdict</div>
                <p style={{ fontWeight: 600 }}>{result.verdict}</p>
              </div>
              <div className="result-section">
                <div className="result-kicker">Components Found</div>
                <div className="chip-list">{result.components?.map((c, idx) => <span key={idx} className="chip">{c}</span>)}</div>
              </div>
              <div className="result-section">
                <div className="result-kicker">Wiring &amp; Polarity Notes</div>
                {result.wiring_issues?.length ? (
                  <ul className="bullet-list">{result.wiring_issues.map((w, idx) => <li key={idx}>{w}</li>)}</ul>
                ) : (
                  <p>No wiring or polarity issues spotted.</p>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
