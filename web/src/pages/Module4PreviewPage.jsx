import { Cpu, GitCompare, ShieldAlert } from "lucide-react";

export default function Module4PreviewPage() {
  return (
    <div>
      <div className="page-header">
        <div>
          <h1>Module 4 — Offline Fine-Tuned LLM</h1>
          <p>
            Scheduled for <strong>Day 4</strong>. The `module4-service` container is pre-wired in
            Docker Compose with `TRANSFORMERS_OFFLINE=1` and protected by the shared JWT dependency.
          </p>
        </div>
        <span className="status-chip warn">Scheduled · Day 4</span>
      </div>

      <div className="grid-3">
        <div className="panel">
          <Cpu size={19} style={{ color: "var(--accent)", marginBottom: 10 }} />
          <h3 className="panel-title">Offline Model Selection</h3>
          <p style={{ fontSize: 13.5, color: "var(--ink-secondary)" }}>
            Compact Apache-2.0 instruction model (`Qwen2.5-0.5B` or `1.5B-Instruct`) justified by
            size, license, domain fit, memory footprint, and CPU/GPU speed.
          </p>
        </div>
        <div className="panel">
          <ShieldAlert size={19} style={{ color: "var(--accent)", marginBottom: 10 }} />
          <h3 className="panel-title">LoRA / QLoRA Fine-Tuning</h3>
          <p style={{ fontSize: 13.5, color: "var(--ink-secondary)" }}>
            Parameter-efficient fine-tuning on curated electronics lab Q&A feedback triples with
            training loss curves saved for the final report.
          </p>
        </div>
        <div className="panel">
          <GitCompare size={19} style={{ color: "var(--accent)", marginBottom: 10 }} />
          <h3 className="panel-title">Base vs. Fine-Tuned Demo</h3>
          <p style={{ fontSize: 13.5, color: "var(--ink-secondary)" }}>
            Side-by-side comparison across 20+ strictly held-out viva cases scored using
            instructor-rated accuracy directly inside this workspace.
          </p>
        </div>
      </div>
    </div>
  );
}
