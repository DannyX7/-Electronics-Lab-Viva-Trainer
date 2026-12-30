import { useEffect, useState } from "react";
import { ArrowRight, ArrowUpRight, Check, Clock, RotateCcw } from "lucide-react";
import { api, extractErrorMessage } from "../api/client";

const AI_MODULES = [
  {
    id: "module1",
    num: "01",
    badge: "Live · Gemini API",
    title: "Multimodal Viva Trainer",
    measures: ["Text", "Audio", "Video", "Image"],
    bullets: [
      "Circuit Q&A returning explanation, formula, and worked example",
      "Spoken viva grading with transcript, score, and conceptual gaps",
      "Lab demo video summary, steps, and viva MCQs",
      "Breadboard photo inspection with strict Pydantic JSON errors",
    ],
    footer: "4 Pydantic-validated JSON endpoints",
    svg: (
      <svg viewBox="0 0 260 90" width="100%" height="84" aria-hidden="true">
        <rect x="26" y="18" width="208" height="54" rx="8" fill="var(--bg-raised)" stroke="var(--line-strong)" />
        <path d="M52 45 L66 45 L72 31 L80 59 L88 28 L96 61 L104 45 L118 45" fill="none" stroke="var(--accent)" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
        <rect x="134" y="30" width="76" height="8" rx="4" fill="var(--accent-soft)" />
        <rect x="134" y="44" width="58" height="8" rx="4" fill="var(--accent-pink-soft)" />
        <circle cx="222" cy="28" r="4" fill="var(--accent-2)" />
      </svg>
    ),
  },
  {
    id: "module2",
    num: "02",
    badge: "Live · From Scratch",
    title: "Custom PyTorch Transformers",
    measures: ["Classifier", "Question Gen", "Summarizer"],
    bullets: [
      "Encoder-only topic classifier (100% test acc, Macro-F1 1.0)",
      "Decoder-only viva question generator with temp/top-k/top-p",
      "Encoder-decoder procedure summarizer (ROUGE-L 0.8879)",
      "Lossless JSON checkpoints + live loss curves & confusion matrix",
    ],
    footer: "3 architectures trained from random init",
    svg: (
      <svg viewBox="0 0 260 90" width="100%" height="84" aria-hidden="true">
        {[40, 108, 176].map((x, idx) => (
          <g key={x}>
            <rect x={x} y="20" width="46" height="50" rx="7" fill="var(--bg-raised)" stroke={idx === 1 ? "var(--accent-2)" : "var(--accent)"} strokeWidth="1.6" />
            <rect x={x + 8} y="30" width="30" height="7" rx="3" fill="var(--accent-soft)" />
            <rect x={x + 8} y="43" width="30" height="7" rx="3" fill="var(--accent-pink-soft)" />
            <rect x={x + 8} y="56" width="20" height="6" rx="3" fill="var(--line-strong)" />
            {idx < 2 && <line x1={x + 46} y1="45" x2={x + 68} y2="45" stroke="var(--accent)" strokeWidth="2" />}
          </g>
        ))}
      </svg>
    ),
  },
  {
    id: "module3",
    num: "03",
    badge: "Live · ChromaDB",
    title: "Multi-Source Lab Manual RAG",
    measures: ["Manuals", "Datasheets", "FAQs", "Guides"],
    bullets: [
      "40 indexed chunks across 4 diverse electronics source types",
      "Datasheet rows preserved intact; dense all-MiniLM-L6-v2 vectors",
      "Inline grounded citations with expandable top-k retrieved chunks",
      "95.8% Hit Rate@5 · 91.7% Hit Rate@1 · MRR 0.9306",
    ],
    footer: "Evaluated on 24 multi-source questions",
    svg: (
      <svg viewBox="0 0 260 90" width="100%" height="84" aria-hidden="true">
        <rect x="30" y="16" width="60" height="58" rx="7" fill="var(--bg-raised)" stroke="var(--line-strong)" />
        <line x1="40" y1="30" x2="80" y2="30" stroke="var(--accent)" strokeWidth="2.5" strokeLinecap="round" />
        <line x1="40" y1="42" x2="74" y2="42" stroke="var(--line-strong)" strokeWidth="2.5" strokeLinecap="round" />
        <line x1="40" y1="54" x2="78" y2="54" stroke="var(--accent-2)" strokeWidth="2.5" strokeLinecap="round" />
        <path d="M96 45 L136 45" stroke="var(--accent)" strokeWidth="2" strokeDasharray="4 3" />
        <rect x="142" y="18" width="88" height="54" rx="8" fill="var(--bg-raised)" stroke="var(--accent-2)" strokeWidth="1.6" />
        <circle cx="164" cy="45" r="10" fill="var(--accent-soft)" stroke="var(--accent)" strokeWidth="1.5" />
        <rect x="182" y="34" width="38" height="7" rx="3" fill="var(--accent-pink-soft)" />
        <rect x="182" y="48" width="28" height="7" rx="3" fill="var(--accent-soft)" />
      </svg>
    ),
  },
  {
    id: "module4",
    num: "04",
    badge: "Live · Offline LoRA",
    title: "Offline Open-Source Viva LLM",
    measures: ["Flan-T5-Small", "PEFT LoRA", "Compare"],
    bullets: [
      "Runs 100% offline with TRANSFORMERS_OFFLINE=1 (no API calls)",
      "Only 0.89% LoRA trainable weights (688,128 params in JSON)",
      "Base 3.4% → Fine-Tuned 59.8% (+56.4 pp, 24/24 wins)",
      "Live side-by-side comparison and 4-model selection matrix",
    ],
    footer: "Evaluated on 24 held-out viva cases",
    svg: (
      <svg viewBox="0 0 260 90" width="100%" height="84" aria-hidden="true">
        <rect x="28" y="20" width="90" height="50" rx="7" fill="var(--bg-raised)" stroke="var(--line-strong)" />
        <rect x="44" y="48" width="18" height="12" rx="2" fill="var(--line-strong)" />
        <text x="53" y="40" textAnchor="middle" fontSize="11" fill="var(--ink-muted)" className="mono">3%</text>
        <rect x="142" y="20" width="90" height="50" rx="7" fill="var(--bg-raised)" stroke="var(--accent)" strokeWidth="1.6" />
        <rect x="176" y="34" width="22" height="26" rx="3" fill="url(#vvMiniBar)" />
        <text x="187" y="29" textAnchor="middle" fontSize="11" fill="var(--accent)" fontWeight="700" className="mono">60%</text>
        <defs>
          <linearGradient id="vvMiniBar" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#f97316" />
            <stop offset="100%" stopColor="#ec4899" />
          </linearGradient>
        </defs>
      </svg>
    ),
  },
];

function CircuitHeroDemo() {
  const [resistance, setResistance] = useState("510");
  const [result, setResult] = useState(() => evaluateR(510));

  function evaluateR(val) {
    const r = Number(val);
    if (!Number.isFinite(r) || r <= 0) {
      return { pass: false, ma: null, text: "Enter a positive resistance value in ohms (e.g., 510)." };
    }
    const ma = (5 / r) * 1000;
    const pass = ma >= 9.5 && ma <= 10.5;
    if (pass) {
      return {
        pass: true,
        ma,
        text: `Passed, within 5%. Measured ${ma.toFixed(3)} mA (target 10 mA ±0.5 mA).`,
        why: "R = V / I = 5 V / 0.01 A = 500 Ω. 510 Ω is the nearest E24 standard resistor (9.804 mA).",
      };
    }
    const hint = ma < 9.5 ? "Too little current means too much resistance — pick a smaller R1." : "Too much current means too little resistance — pick a larger R1.";
    return {
      pass: false,
      ma,
      text: `Not yet. Measured ${ma.toFixed(3)} mA (target 10 mA ±0.5 mA). ${hint}`,
    };
  }

  function onCheck(e) {
    e.preventDefault();
    setResult(evaluateR(resistance));
  }

  return (
    <figure className="vv-demo-card" aria-label="Interactive Ohm's Law resistor challenge">
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8 }}>
        <div>
          <span className="vv-micro-label">Lab 01 · Interactive Warm-Up</span>
          <h2 style={{ fontSize: 17, fontWeight: 700, marginTop: 2 }}>Choose a resistor for 10 mA</h2>
        </div>
        <button
          type="button"
          className="btn btn-ghost btn-sm"
          onClick={() => { setResistance("1000"); setResult(evaluateR(1000)); }}
          title="Try a wrong value (1 kΩ)"
        >
          <RotateCcw size={13} /> Try 1k
        </button>
      </div>
      <p style={{ fontSize: 13, color: "var(--ink-secondary)", marginTop: 4 }}>
        A 5 V DC supply feeds <span className="mono">R1</span> alone. Pick <span className="mono">R1</span> so 10 mA flows, within ±5%.
      </p>

      <div className="vv-demo-canvas">
        <svg viewBox="0 0 360 118" width="100%" height="114" role="img" aria-label="5V DC source with R1 resistor and series ammeter">
          <rect x="26" y="34" width="44" height="50" rx="8" fill="var(--bg-raised)" stroke="var(--line-strong)" strokeWidth="1.5" />
          <text x="48" y="63" textAnchor="middle" fontSize="13" fontWeight="700" fill="var(--ink-primary)" className="mono">5 V</text>
          <path d="M48 34 V20 H126" fill="none" stroke="var(--accent)" strokeWidth="2.4" />
          <rect x="126" y="9" width="76" height="22" rx="5" fill="var(--bg-raised)" stroke="var(--accent)" strokeWidth="1.8" />
          <text x="164" y="24" textAnchor="middle" fontSize="12" fontWeight="600" fill="var(--ink-primary)" className="mono">R1: {resistance || "?"}Ω</text>
          <path d="M202 20 H306 V36" fill="none" stroke="var(--accent-2)" strokeWidth="2.4" />
          <rect x="242" y="36" width="96" height="46" rx="8" fill="var(--bg-raised)" stroke={result.pass ? "var(--success)" : "var(--danger)"} strokeWidth="2" />
          <text x="290" y="54" textAnchor="middle" fontSize="10" fill="var(--ink-muted)" className="mono">AMMETER</text>
          <text x="290" y="72" textAnchor="middle" fontSize="13" fontWeight="700" fill={result.pass ? "var(--success)" : "var(--danger)"} className="mono">
            {result.ma !== null ? `${result.ma.toFixed(3)} mA` : "— mA"}
          </text>
          <path d="M290 82 V98 H48 V84" fill="none" stroke="var(--line-strong)" strokeWidth="2.4" />
        </svg>
      </div>

      <form className="vv-demo-controls" onSubmit={onCheck}>
        <label htmlFor="demo-r1" className="mono" style={{ fontSize: 13, fontWeight: 600 }}>R1</label>
        <input
          id="demo-r1"
          type="number"
          className="vv-demo-input"
          value={resistance}
          onChange={(e) => setResistance(e.target.value)}
        />
        <span className="mono" style={{ color: "var(--ink-muted)" }}>Ω</span>
        <button type="submit" className="btn btn-primary btn-sm">Check my work</button>
      </form>

      <div className={`vv-demo-feedback ${result.pass ? "pass" : "fail"}`}>
        <strong>{result.pass ? "✓ " : "✗ "}{result.text}</strong>
        {result.why && (
          <div style={{ marginTop: 4, fontSize: 12.25, color: "var(--ink-secondary)" }}>
            <strong>Why:</strong> {result.why}
          </div>
        )}
      </div>
    </figure>
  );
}

export default function ExperimentsPage({ onSelectExperiment, onNavigate }) {
  const [experiments, setExperiments] = useState([]);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    api
      .get("/auth/experiments")
      .then(({ data }) => { if (active) setExperiments(data.experiments || []); })
      .catch((err) => { if (active) setError(extractErrorMessage(err)); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, []);

  return (
    <div>
      {/* 1. HERO BAND (Mokxi 1fr : 1.08fr split) */}
      <section className="vv-hero">
        <div className="vv-container">
          <div className="vv-hero-grid">
            <div>
              <div className="vv-eyebrow">EE Viva &amp; Lab Track</div>
              <h1>
                Pass your electronics lab practicals{" "}
                <span className="vv-heading-muted">and viva.</span>
              </h1>
              <p className="vv-hero-sub">
                Practice circuits by voice, inspect breadboard photos, generate viva questions with
                custom PyTorch transformers, and check answers against grounded lab manuals and
                offline fine-tuned models.
              </p>
              <div className="vv-hero-actions">
                <button
                  type="button"
                  className="btn btn-primary btn-lg"
                  onClick={() => onNavigate?.("module1")}
                >
                  Open Module 1 <ArrowRight size={17} />
                </button>
                <a href="#modules-syllabus" className="btn btn-secondary btn-lg">
                  See the syllabus
                </a>
              </div>
              <div className="vv-chip-row">
                <span className="vv-chip"><Check size={13} /> 5 seeded lab experiments</span>
                <span className="vv-chip"><Check size={13} /> 4 live AI modules</span>
                <span className="vv-chip"><Check size={13} /> ChromaDB citations</span>
                <span className="vv-chip"><Check size={13} /> Offline LoRA LLM</span>
              </div>
            </div>

            <CircuitHeroDemo />
          </div>
        </div>
      </section>

      {/* 2. TRACK STATS + HOW A LAB WORKS */}
      <section className="vv-band vv-band-panel">
        <div className="vv-container">
          <div className="vv-sec-head">
            <span className="vv-micro-label">The Track</span>
            <h2>Practice that is checked, <span className="vv-heading-muted">not guessed.</span></h2>
          </div>
          <div className="vv-grid-3" style={{ marginBottom: 48 }}>
            <div className="vv-card">
              <div className="metric-val" style={{ fontSize: 30, fontWeight: 700, color: "var(--accent)" }}>4 AI Modules</div>
              <div style={{ fontSize: 13.5, color: "var(--ink-secondary)", marginTop: 6 }}>Multimodal API, 3 from-scratch Transformers, ChromaDB RAG, and offline LoRA fine-tuning.</div>
            </div>
            <div className="vv-card">
              <div className="metric-val" style={{ fontSize: 30, fontWeight: 700, color: "var(--accent-2)" }}>95.8% Hit@5</div>
              <div style={{ fontSize: 13.5, color: "var(--ink-secondary)", marginTop: 6 }}>Evaluated across 24 multi-source questions with 100% grounded citation faithfulness.</div>
            </div>
            <div className="vv-card">
              <div className="metric-val" style={{ fontSize: 30, fontWeight: 700 }}>+56.4 pp</div>
              <div style={{ fontSize: 13.5, color: "var(--ink-secondary)", marginTop: 6 }}>Offline Flan-T5-Small LoRA jump (3.4% → 59.8%, 24/24 wins on held-out viva cases).</div>
            </div>
          </div>

          <div className="vv-sec-head">
            <span className="vv-micro-label">How It Works</span>
            <h2>Learn it, build it, <span className="vv-heading-muted">get it checked.</span></h2>
          </div>
          <div className="vv-grid-3">
            {[
              { n: "1", t: "Pick an experiment", d: "Start from 5 preloaded university labs with governing equations, component lists, and objectives." },
              { n: "2", t: "Drill with all 4 modules", d: "Check breadboard photos, record spoken explanations, tune decoding sliders, or query manuals." },
              { n: "3", t: "Track private progress", d: "Every viva attempt is scoped by JWT + Argon2id RBAC so student scores stay strictly private." },
            ].map((s) => (
              <div key={s.n} className="vv-card">
                <div className="vv-step-circle">{s.n}</div>
                <h3 style={{ fontSize: 16.5, fontWeight: 700, marginBottom: 6 }}>{s.t}</h3>
                <p style={{ fontSize: 13.75, color: "var(--ink-secondary)" }}>{s.d}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 3. AI MODULES 2x2 SYLLABUS GRID */}
      <section className="vv-band" id="modules-syllabus">
        <div className="vv-container">
          <div className="vv-sec-head">
            <span className="vv-micro-label">Core Architecture</span>
            <h2>4 AI modules, <span className="vv-heading-muted">one path.</span></h2>
            <p>Each module runs in its own Docker microservice behind one Nginx gateway and shared JWT dependency.</p>
          </div>
          <div className="vv-grid-2">
            {AI_MODULES.map((m) => (
              <button
                key={m.id}
                type="button"
                className="vv-mod-card"
                style={{ cursor: "pointer", padding: 0 }}
                onClick={() => onNavigate?.(m.id)}
              >
                <div className="vv-mod-thumb">{m.svg}</div>
                <div className="vv-mod-body">
                  <div className="vv-mod-top">
                    <span className="vv-num-badge">{m.num}</span>
                    <span className="vv-pill live">{m.badge}</span>
                  </div>
                  <div>
                    <div className="vv-micro-label">Module {m.num}</div>
                    <h3 style={{ fontSize: 18, fontWeight: 700, marginTop: 2 }}>{m.title}</h3>
                  </div>
                  <div className="vv-chip-row">
                    {m.measures.map((tag) => <span key={tag} className="vv-chip">{tag}</span>)}
                  </div>
                  <ul className="vv-mod-list">
                    {m.bullets.map((b) => <li key={b}>{b}</li>)}
                  </ul>
                  <div className="vv-mod-foot">
                    <span>{m.footer}</span>
                    <span style={{ color: "var(--accent)", fontWeight: 600, display: "inline-flex", alignItems: "center", gap: 4 }}>
                      Open <ArrowUpRight size={14} />
                    </span>
                  </div>
                </div>
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* 4. PRELOADED LAB EXPERIMENTS */}
      <section className="vv-band vv-band-panel">
        <div className="vv-container">
          <div className="vv-sec-head">
            <span className="vv-micro-label">Preloaded Syllabus</span>
            <h2>5 lab experiments, <span className="vv-heading-muted">ready to drill.</span></h2>
          </div>

          {error && <div className="alert alert-error">{error}</div>}
          {loading ? (
            <div className="empty-state">Loading preloaded electronics experiments...</div>
          ) : (
            <div className="vv-grid-2">
              {experiments.map((exp, idx) => (
                <article key={exp.slug} className="vv-mod-card">
                  <div className="vv-mod-body">
                    <div className="vv-mod-top">
                      <span className="vv-num-badge">{String(idx + 1).padStart(2, "0")}</span>
                      <span className="vv-pill" style={{ display: "inline-flex", alignItems: "center", gap: 5 }}>
                        <Clock size={12} /> {exp.duration_minutes} min · {exp.difficulty}
                      </span>
                    </div>
                    <div>
                      <div className="vv-micro-label">{exp.code} · {exp.topic}</div>
                      <h3 style={{ fontSize: 17, fontWeight: 700, marginTop: 2 }}>{exp.title}</h3>
                      <p style={{ fontSize: 13.5, color: "var(--ink-secondary)", marginTop: 6 }}>{exp.summary}</p>
                    </div>
                    <div className="formula-box">{exp.key_formula}</div>
                    <div className="chip-list">
                      {exp.components.map((c) => <span key={c} className="chip">{c}</span>)}
                    </div>
                    <div className="vv-mod-foot" style={{ flexWrap: "wrap" }}>
                      <button type="button" className="btn btn-primary btn-sm" onClick={() => onSelectExperiment(exp, "module1")}>
                        Practice Viva
                      </button>
                      <div style={{ display: "flex", gap: 6 }}>
                        <button type="button" className="btn btn-secondary btn-sm" onClick={() => onSelectExperiment(exp, "module2")}>Questions</button>
                        <button type="button" className="btn btn-secondary btn-sm" onClick={() => onSelectExperiment(exp, "module3")}>Ask RAG</button>
                      </div>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* 5. FAQ ACCORDION */}
      <section className="vv-band">
        <div className="vv-container">
          <div className="vv-faq-split">
            <div>
              <span className="vv-micro-label">FAQ</span>
              <h2 style={{ fontSize: "clamp(24px, 3vw, 32px)", fontWeight: 700, marginTop: 8 }}>
                Questions students <span className="vv-heading-muted">ask.</span>
              </h2>
              <p style={{ color: "var(--ink-secondary)", fontSize: 14, marginTop: 10 }}>
                Everything runs securely inside Docker Compose with role-based JWT privacy and reproducible metrics.
              </p>
            </div>
            <div className="vv-faq-box">
              <details open>
                <summary>Are student viva scores private? <span>+</span></summary>
                <p>Yes. Every API route uses one shared JWT + RBAC dependency (`shared/auth_dep.py`). Students can read only their own attempts (cross-student requests return HTTP 403), while lab instructors and admins can inspect class records.</p>
              </details>
              <details>
                <summary>Are Module 2 Transformers really built from scratch? <span>+</span></summary>
                <p>Yes. The Encoder-only classifier, Decoder-only viva question generator, and Encoder-Decoder summarizer are pure PyTorch implementations with random weight initialization and a custom tokenizer saved in JSON.</p>
              </details>
              <details>
                <summary>How does Module 3 ground its answers? <span>+</span></summary>
                <p>Answers retrieve the top-5 chunks from ChromaDB across lab manuals, component datasheet tables, viva FAQs, and course guides. Every response displays exact inline citations and the retrieved source chunks.</p>
              </details>
              <details>
                <summary>Does Module 4 run completely offline? <span>+</span></summary>
                <p>Yes. `google/flan-t5-small` is cached inside the Docker image during build time, and the container enforces `TRANSFORMERS_OFFLINE=1` while loading our PEFT LoRA weights from `lora_adapter.json`.</p>
              </details>
            </div>
          </div>
        </div>
      </section>

      {/* 6. FULL-BLEED ANIMATED ORANGE -> PINK CTA BAND */}
      <section className="vv-cta-band">
        <div className="vv-container" style={{ display: "flex", flexWrap: "wrap", alignItems: "center", justifyContent: "space-between", gap: 24 }}>
          <div>
            <h2>Ready for your next lab viva?</h2>
            <p>Jump straight into Module 3 grounded manual lookup or compare Base vs. LoRA Fine-Tuned feedback offline in Module 4.</p>
            <div style={{ display: "flex", gap: 12, flexWrap: "wrap" }}>
              <button type="button" className="btn btn-white btn-lg" onClick={() => onNavigate?.("module4")}>
                Compare Offline LLM
              </button>
              <button type="button" className="btn btn-lg" style={{ background: "rgba(255,255,255,0.18)", color: "#fff", borderColor: "rgba(255,255,255,0.38)" }} onClick={() => onNavigate?.("scores")}>
                View Scores &amp; Health
              </button>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
