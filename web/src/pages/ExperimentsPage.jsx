import { useEffect, useState } from "react";
import { ArrowRight, ArrowUpRight, Check, Clock, RotateCcw } from "lucide-react";
import { api, extractErrorMessage } from "../api/client";

const PRACTICE_TOOLS = [
  {
    id: "module1",
    num: "01",
    badge: "Practice",
    title: "Viva & Circuit Studio",
    measures: ["Concepts", "Spoken Viva", "Demo Clips", "Breadboard"],
    bullets: [
      "Get clear explanations, governing formulas, and worked circuit examples",
      "Record spoken viva answers for instant score and concept-gap checks",
      "Break down lab demonstration videos into ordered steps and quizzes",
      "Inspect breadboard photos for component orientation and wiring faults",
    ],
    footer: "4 interactive lab modes",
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
    badge: "Study",
    title: "Question & Study Tools",
    measures: ["Topic Finder", "Viva Drills", "Procedure Notes"],
    bullets: [
      "Sort any circuit question into its syllabus unit automatically",
      "Generate fresh viva drill questions for Ohm's Law, Diodes, Op-Amps & more",
      "Condense long experiment procedures into quick pre-viva revision notes",
      "Adjust question variety to match foundational or challenging drills",
    ],
    footer: "6 electronics syllabus topics",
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
    badge: "Reference",
    title: "Lab Manuals & Datasheets",
    measures: ["Manuals", "Datasheets", "FAQs", "Guides"],
    bullets: [
      "Look up exact pinouts, ratings, and formulas from verified lab sheets",
      "Covers 1N4007, BC547, LM741, NE555, LEDs, and standard passives",
      "Every answer cites the exact lab manual page, datasheet row, or guide",
      "Inspect full reference excerpts alongside every answer",
    ],
    footer: "4 verified reference collections",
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
    badge: "Feedback",
    title: "Answer Evaluator",
    measures: ["Verdict", "Key Gap", "Correction", "Hint"],
    bullets: [
      "Submit your written or spoken viva answer for any lab experiment",
      "Receive structured verdict, missing concept, formula fix, and hint",
      "Practice common mistakes before your practical assessment",
      "Works reliably anytime on the lab portal",
    ],
    footer: "Structured 4-part viva review",
    svg: (
      <svg viewBox="0 0 260 90" width="100%" height="84" aria-hidden="true">
        <rect x="28" y="16" width="204" height="58" rx="8" fill="var(--bg-raised)" stroke="var(--accent)" strokeWidth="1.5" />
        <circle cx="52" cy="45" r="12" fill="var(--success-soft)" stroke="var(--success)" strokeWidth="1.6" />
        <path d="M47 45 L51 49 L58 41" fill="none" stroke="var(--success)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
        <rect x="76" y="29" width="136" height="8" rx="4" fill="var(--accent-soft)" />
        <rect x="76" y="43" width="112" height="7" rx="3.5" fill="var(--accent-pink-soft)" />
        <rect x="76" y="55" width="88" height="7" rx="3.5" fill="var(--line-strong)" />
      </svg>
    ),
  },
];

const DATASHEET_ROWS = [
  { part: "1N4007", pkg: "DO-41 (silver band = cathode)", ratings: "PIV 1000 V · I_F 1.0 A · I_R 5 µA", notes: "V_F ≈ 0.7 V typical at low mA (1.1 V max at 1 A)" },
  { part: "BC547", pkg: "TO-92 (flat face: C-B-E)", ratings: "V_CEO 45 V · I_C 100 mA · 500 mW", notes: "h_FE 110–800 (BC547B: 200–450) · f_T 300 MHz" },
  { part: "LM741", pkg: "8-pin DIP (2 IN-, 3 IN+, 4 V-, 6 OUT, 7 V+)", ratings: "Supply ±5 V to ±18 V (lab ±12 V)", notes: "GBW 1.0 MHz · SR 0.5 V/µs · CMRR 90 dB" },
  { part: "NE555", pkg: "8-pin DIP (1 GND, 2 TRIG, 3 OUT, 8 VCC)", ratings: "4.5 V to 16 V · 200 mA drive", notes: "Astable: 1.44 / ((R1 + 2R2)C) · Mono: 1.1 RC" },
  { part: "5 mm Red LED", pkg: "Long leg = Anode (+), flat rim = Cathode (-)", ratings: "V_F 1.8–2.2 V · Max 20 mA (lab 10–15 mA)", notes: "Use 330 Ω series resistor on a 5 V rail" },
  { part: "Passives", pkg: "¼ W Carbon Resistor · Ceramic Cap", ratings: "0.25 W max · Gold band ±5%", notes: "1k = Brn-Blk-Red-Gld · 0.1 µF cap = code '104'" },
];

const LAB_FAQS = [
  {
    q: "Why does an LED burn out immediately on a 5 V supply without a resistor?",
    a: "Above its ~2 V forward drop, an LED has a steep exponential I-V curve. Without a series current-limiting resistor (such as 330 Ω on a 5 V rail), excess current far above 20 mA overheats and destroys the junction.",
  },
  {
    q: "Why did the digital multimeter fuse blow while measuring current?",
    a: "An ammeter has very low internal shunt resistance and must always be connected in series with a branch. Placing it in parallel across a voltage source creates a near short circuit and blows the fuse.",
  },
  {
    q: "Can I measure resistance while the breadboard power supply is ON?",
    a: "No. Always switch power OFF and isolate at least one component leg before reading ohms. External circuit voltages interfere with the meter's tiny test current and can damage the instrument.",
  },
  {
    q: "Why is the negative half of my LM741 sine wave clipped at 0 V?",
    a: "The LM741 requires dual rails (+12 V on pin 7 and -12 V on pin 4). If pin 4 is accidentally wired to ground instead of -12 V, the output cannot swing negative and clips the lower half-cycle.",
  },
  {
    q: "Why is there 0 V on the right half of my breadboard power rail?",
    a: "Many full-size solderless breadboards split their red and blue power rails at the center gap. Add short jumper wires bridging both halves of the + and - rails.",
  },
  {
    q: "Why did connecting two oscilloscope ground clips to different nodes short the circuit?",
    a: "On standard multi-channel bench oscilloscopes, all channel ground alligator clips are internally tied together to earth ground. Attach them only to your circuit's common 0 V reference node.",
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
    const hint = ma < 9.5
      ? "Too little current means too much resistance — pick a smaller R1."
      : "Too much current means too little resistance — pick a larger R1.";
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
      {/* 1. HERO BAND */}
      <section className="vv-hero">
        <div className="vv-container">
          <div className="vv-hero-grid">
            <div>
              <div className="vv-eyebrow">Electronics Engineering Lab Track</div>
              <h1>
                Master your electronics lab practicals{" "}
                <span className="vv-heading-muted">and viva.</span>
              </h1>
              <p className="vv-hero-sub">
                Drill Ohm&apos;s Law, PN diodes, RC filters, BJT amplifiers, and LM741 op-amps.
                Verify breadboard wiring, record spoken explanations, and check component ratings
                straight from your course lab manuals.
              </p>
              <div className="vv-hero-actions">
                <button
                  type="button"
                  className="btn btn-primary btn-lg"
                  onClick={() => onNavigate?.("module1")}
                >
                  Start Viva Practice <ArrowRight size={17} />
                </button>
                <a href="#lab-syllabus" className="btn btn-secondary btn-lg">
                  Explore lab syllabus
                </a>
              </div>
              <div className="vv-chip-row">
                <span className="vv-chip"><Check size={13} /> 5 core experiments</span>
                <span className="vv-chip"><Check size={13} /> 6 component datasheets</span>
                <span className="vv-chip"><Check size={13} /> Breadboard checks</span>
                <span className="vv-chip"><Check size={13} /> Spoken viva drills</span>
              </div>
            </div>

            <CircuitHeroDemo />
          </div>
        </div>
      </section>

      {/* 2. TRACK OVERVIEW + HOW A LAB WORKS */}
      <section className="vv-band vv-band-panel">
        <div className="vv-container">
          <div className="vv-sec-head">
            <span className="vv-micro-label">The Curriculum</span>
            <h2>Everything for lab day, <span className="vv-heading-muted">in one workbench.</span></h2>
          </div>
          <div className="vv-grid-3" style={{ marginBottom: 48 }}>
            <div className="vv-card">
              <div className="metric-val" style={{ fontSize: 30, fontWeight: 700, color: "var(--accent)" }}>5 Core Labs</div>
              <div style={{ fontSize: 13.5, color: "var(--ink-secondary)", marginTop: 6 }}>Ohm&apos;s Law, 1N4007 Diode, RC Low-Pass Filter, BC547 CE Amplifier, and LM741 Op-Amp.</div>
            </div>
            <div className="vv-card">
              <div className="metric-val" style={{ fontSize: 30, fontWeight: 700, color: "var(--accent-2)" }}>6 Datasheets</div>
              <div style={{ fontSize: 13.5, color: "var(--ink-secondary)", marginTop: 6 }}>Pinouts, max ratings, knee voltages, color codes, and formulas ready to check before powering up.</div>
            </div>
            <div className="vv-card">
              <div className="metric-val" style={{ fontSize: 30, fontWeight: 700 }}>4 Guides</div>
              <div style={{ fontSize: 13.5, color: "var(--ink-secondary)", marginTop: 6 }}>DMM safety, 10x oscilloscope probe compensation, RMS/phase math, and percentage error analysis.</div>
            </div>
          </div>

          <div className="vv-sec-head">
            <span className="vv-micro-label">How a Lab Session Works</span>
            <h2>Read it, wire it, <span className="vv-heading-muted">defend it in viva.</span></h2>
          </div>
          <div className="vv-grid-3">
            {[
              { n: "1", t: "Review theory & ratings", d: "Check the governing equation, pinout orientation, and safe voltage/current limits before energizing the board." },
              { n: "2", t: "Wire & measure safely", d: "Verify series ammeter placement, parallel voltmeter probes, 10x scope compensation, and split power rails." },
              { n: "3", t: "Practice viva answers", d: "Speak or write your explanation, inspect breadboard photos, and close concept gaps before your practical exam." },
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

      {/* 3. PRACTICE TOOLS 2x2 GRID (Zero ML jargon) */}
      <section className="vv-band" id="practice-tools">
        <div className="vv-container">
          <div className="vv-sec-head">
            <span className="vv-micro-label">Practice Suite</span>
            <h2>4 ways to prepare, <span className="vv-heading-muted">one structure.</span></h2>
            <p>Move smoothly between concept practice, fresh drill questions, verified manuals, and instant answer feedback.</p>
          </div>
          <div className="vv-grid-2">
            {PRACTICE_TOOLS.map((m) => (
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
                    <div className="vv-micro-label">Workbench {m.num}</div>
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
      <section className="vv-band vv-band-panel" id="lab-syllabus">
        <div className="vv-container">
          <div className="vv-sec-head">
            <span className="vv-micro-label">Lab Syllabus</span>
            <h2>5 core experiments, <span className="vv-heading-muted">ready to drill.</span></h2>
          </div>

          {error && <div className="alert alert-error">{error}</div>}
          {loading ? (
            <div className="empty-state">Loading electronics lab experiments...</div>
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
                        <button type="button" className="btn btn-secondary btn-sm" onClick={() => onSelectExperiment(exp, "module2")}>Drill Questions</button>
                        <button type="button" className="btn btn-secondary btn-sm" onClick={() => onSelectExperiment(exp, "module3")}>Lab Manual</button>
                      </div>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* 5. COMPONENT DATASHEET QUICK REFERENCE */}
      <section className="vv-band">
        <div className="vv-container">
          <div className="vv-sec-head">
            <span className="vv-micro-label">Bench Reference</span>
            <h2>Component datasheets, <span className="vv-heading-muted">at a glance.</span></h2>
            <p>Check lead assignments, voltage limits, and color codes before wiring your breadboard.</p>
          </div>
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Part</th>
                  <th>Package &amp; Pinout</th>
                  <th>Key Ratings</th>
                  <th>Lab Notes</th>
                </tr>
              </thead>
              <tbody>
                {DATASHEET_ROWS.map((row) => (
                  <tr key={row.part}>
                    <td className="mono" style={{ fontWeight: 700, color: "var(--accent)", whiteSpace: "nowrap" }}>{row.part}</td>
                    <td>{row.pkg}</td>
                    <td className="mono" style={{ fontSize: 12.25 }}>{row.ratings}</td>
                    <td style={{ color: "var(--ink-secondary)", fontSize: 13 }}>{row.notes}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      {/* 6. COMMON LAB MISTAKES & TROUBLESHOOTING FAQS */}
      <section className="vv-band vv-band-panel">
        <div className="vv-container">
          <div className="vv-faq-split">
            <div>
              <span className="vv-micro-label">Troubleshooting &amp; Viva FAQ</span>
              <h2 style={{ fontSize: "clamp(24px, 3vw, 32px)", fontWeight: 700, marginTop: 8 }}>
                Mistakes examiners <span className="vv-heading-muted">ask about.</span>
              </h2>
              <p style={{ color: "var(--ink-secondary)", fontSize: 14, marginTop: 10 }}>
                Review the most frequent breadboard, multimeter, oscilloscope, and op-amp faults encountered during practical vivas.
              </p>
            </div>
            <div className="vv-faq-box">
              {LAB_FAQS.map((item, i) => (
                <details key={item.q} open={i === 0}>
                  <summary>{item.q} <span>+</span></summary>
                  <p>{item.a}</p>
                </details>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* 7. FULL-BLEED ANIMATED ORANGE -> PINK CTA BAND */}
      <section className="vv-cta-band">
        <div className="vv-container" style={{ display: "flex", flexWrap: "wrap", alignItems: "center", justifyContent: "space-between", gap: 24 }}>
          <div>
            <h2>Ready for your next lab viva?</h2>
            <p>Look up exact ratings in Lab Manuals &amp; Datasheets, or test your explanation inside Answer Evaluator.</p>
            <div style={{ display: "flex", gap: 12, flexWrap: "wrap" }}>
              <button type="button" className="btn btn-white btn-lg" onClick={() => onNavigate?.("module4")}>
                Evaluate My Answer
              </button>
              <button type="button" className="btn btn-lg" style={{ background: "rgba(255,255,255,0.18)", color: "#fff", borderColor: "rgba(255,255,255,0.38)" }} onClick={() => onNavigate?.("module3")}>
                Open Lab Manuals
              </button>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
