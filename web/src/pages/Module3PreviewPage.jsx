import { BookOpen, Database, FileSpreadsheet, FileText, Globe } from "lucide-react";

export default function Module3PreviewPage() {
  const sources = [
    { icon: BookOpen, title: "Lab Manuals (PDF)", desc: "Diode, RC Filter, CE Amplifier, and Op-Amp lab procedures." },
    { icon: FileSpreadsheet, title: "Datasheet Tables (CSV)", desc: "1N4007, BC547, LM741, and 555 Timer ratings and pinouts." },
    { icon: FileText, title: "Viva FAQs (JSON)", desc: "Common mistakes, measurement tips, and troubleshooting notes." },
    { icon: Globe, title: "Course Guides (TXT/HTML)", desc: "Oscilloscope and digital multimeter safety guides." },
  ];

  return (
    <div>
      <div className="page-header">
        <div>
          <h1>Module 3 — Lab Manual RAG</h1>
          <p>
            Scheduled for <strong>Day 3</strong>. The `module3-service` and `chromadb` containers
            are already wired into Docker Compose and protected by the shared JWT RBAC dependency.
          </p>
        </div>
        <span className="status-chip warn">Scheduled · Day 3</span>
      </div>

      <div className="grid-2" style={{ marginBottom: 18 }}>
        {sources.map((s) => {
          const Icon = s.icon;
          return (
            <div key={s.title} className="panel panel-tight" style={{ display: "flex", gap: 14, alignItems: "flex-start" }}>
              <span className="brand-icon" style={{ background: "var(--accent-soft)", color: "var(--accent)", boxShadow: "none" }}>
                <Icon size={17} />
              </span>
              <div>
                <h3 style={{ fontSize: 15, fontWeight: 600 }}>{s.title}</h3>
                <p style={{ fontSize: 13.25, color: "var(--ink-secondary)", marginTop: 3 }}>{s.desc}</p>
              </div>
            </div>
          );
        })}
      </div>

      <div className="panel">
        <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 8 }}>
          <Database size={17} style={{ color: "var(--accent)" }} />
          <h3 className="panel-title" style={{ margin: 0 }}>Planned Pipeline & Evaluation</h3>
        </div>
        <ul className="bullet-list">
          <li>Chunking with configurable size/overlap while keeping datasheet CSV rows intact.</li>
          <li>Dense embeddings stored inside the dedicated ChromaDB container (`top_k = 5` default).</li>
          <li>Grounded citation prompt returning exact source file/page/row plus all retrieved chunks.</li>
          <li>Retrieval Hit Rate@5 and Answer Faithfulness benchmark on at least 20 test questions.</li>
        </ul>
      </div>
    </div>
  );
}
