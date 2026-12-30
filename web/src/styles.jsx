const CSS_TEXT = `/* VoltViva — Mokxi-inspired structured lab UI with 4 switchable themes
   and smooth animated orange -> pink linear gradients across the window. */

@keyframes vvGradientFlow {
  0% { background-position: 0% 50%; }
  50% { background-position: 100% 50%; }
  100% { background-position: 0% 50%; }
}

@keyframes vvAuraDrift {
  0% { transform: translate3d(-4%, -2%, 0) scale(1); }
  50% { transform: translate3d(4%, 3%, 0) scale(1.06); }
  100% { transform: translate3d(-4%, -2%, 0) scale(1); }
}

@keyframes vvFadeUp {
  from { opacity: 0; transform: translateY(5px); }
  to { opacity: 1; transform: translateY(0); }
}

/* =========================================================
   THEMES (All share exact structure + animated orange/pink gradients)
   ========================================================= */
:root,
[data-theme="sunset-light"] {
  --bg: #eef0f5;
  --bg-panel: #f7f8fc;
  --bg-raised: #ffffff;
  --bg-inset: #f2f3f8;
  --header-bg: rgba(255, 255, 255, 0.82);

  --ink-primary: #161923;
  --ink-secondary: #4a5264;
  --ink-muted: #5c6579;

  --line: #d9deea;
  --line-strong: #c4cbda;

  --accent: #ea580c;
  --accent-2: #ec4899;
  --accent-soft: rgba(249, 115, 22, 0.11);
  --accent-pink-soft: rgba(236, 72, 153, 0.10);
  --accent-ink: #ffffff;

  --grad-main: linear-gradient(120deg, #ff7a18, #ff4d6d, #ec4899, #f97316);
  --grad-aura: linear-gradient(135deg, rgba(255, 122, 24, 0.22), rgba(244, 63, 94, 0.18), rgba(236, 72, 153, 0.20), rgba(251, 146, 60, 0.16));
  --canvas-bg: #e7eaf2;
  --canvas-dot: #c1c8d8;

  --success: #15803d;
  --success-soft: rgba(21, 128, 61, 0.11);
  --amber: #b45309;
  --amber-soft: rgba(245, 158, 11, 0.13);
  --danger: #dc2626;
  --danger-soft: rgba(220, 38, 38, 0.10);

  --shadow-sm: 0 1px 2px rgba(15, 23, 42, 0.05);
  --shadow-md: 0 10px 26px rgba(15, 23, 42, 0.08);
  --shadow-menu: 0 18px 40px rgba(15, 23, 42, 0.14);
}

[data-theme="sunset-dark"] {
  --bg: #0f1218;
  --bg-panel: #151923;
  --bg-raised: #1c212e;
  --bg-inset: #131720;
  --header-bg: rgba(15, 18, 24, 0.80);

  --ink-primary: #eef1f7;
  --ink-secondary: #b4bdd0;
  --ink-muted: #8b95ab;

  --line: #2a3142;
  --line-strong: #394359;

  --accent: #ff8533;
  --accent-2: #ff4f9a;
  --accent-soft: rgba(255, 133, 51, 0.16);
  --accent-pink-soft: rgba(255, 79, 154, 0.15);
  --accent-ink: #ffffff;

  --grad-main: linear-gradient(120deg, #ff7a18, #ff3d81, #ec4899, #fb923c);
  --grad-aura: linear-gradient(135deg, rgba(255, 122, 24, 0.24), rgba(255, 61, 129, 0.20), rgba(236, 72, 153, 0.18), rgba(251, 146, 60, 0.14));
  --canvas-bg: #121620;
  --canvas-dot: #2b3346;

  --success: #4ade80;
  --success-soft: rgba(74, 222, 128, 0.13);
  --amber: #fbbf24;
  --amber-soft: rgba(251, 191, 36, 0.14);
  --danger: #f87171;
  --danger-soft: rgba(248, 113, 113, 0.14);

  --shadow-sm: 0 1px 2px rgba(0, 0, 0, 0.28);
  --shadow-md: 0 12px 30px rgba(0, 0, 0, 0.35);
  --shadow-menu: 0 20px 48px rgba(0, 0, 0, 0.50);
}

[data-theme="peach-daylight"] {
  --bg: #fff5ef;
  --bg-panel: #fff9f5;
  --bg-raised: #ffffff;
  --bg-inset: #fdf0e8;
  --header-bg: rgba(255, 250, 246, 0.84);

  --ink-primary: #23191b;
  --ink-secondary: #5c464a;
  --ink-muted: #7a6066;

  --line: #ebd8ce;
  --line-strong: #d9bfb2;

  --accent: #e85d04;
  --accent-2: #e11d74;
  --accent-soft: rgba(251, 146, 60, 0.15);
  --accent-pink-soft: rgba(244, 114, 182, 0.15);
  --accent-ink: #ffffff;

  --grad-main: linear-gradient(120deg, #fb923c, #fb7185, #f472b6, #f97316);
  --grad-aura: linear-gradient(135deg, rgba(251, 146, 60, 0.28), rgba(251, 113, 133, 0.22), rgba(244, 114, 182, 0.22), rgba(253, 186, 116, 0.20));
  --canvas-bg: #fae9df;
  --canvas-dot: #dec0b1;

  --success: #15803d;
  --success-soft: rgba(21, 128, 61, 0.11);
  --amber: #b45309;
  --amber-soft: rgba(245, 158, 11, 0.14);
  --danger: #dc2626;
  --danger-soft: rgba(220, 38, 38, 0.10);

  --shadow-sm: 0 1px 2px rgba(67, 20, 7, 0.05);
  --shadow-md: 0 12px 26px rgba(67, 20, 7, 0.09);
  --shadow-menu: 0 20px 44px rgba(67, 20, 7, 0.14);
}

[data-theme="ember-night"] {
  --bg: #141014;
  --bg-panel: #1c161c;
  --bg-raised: #241c24;
  --bg-inset: #191319;
  --header-bg: rgba(20, 16, 20, 0.82);

  --ink-primary: #f6eef2;
  --ink-secondary: #cbb9c3;
  --ink-muted: #9a8592;

  --line: #362936;
  --line-strong: #4a394a;

  --accent: #ff6b2b;
  --accent-2: #f43f5e;
  --accent-soft: rgba(255, 107, 43, 0.17);
  --accent-pink-soft: rgba(217, 70, 239, 0.15);
  --accent-ink: #ffffff;

  --grad-main: linear-gradient(120deg, #ff6b2b, #f43f5e, #e879f9, #ff7a18);
  --grad-aura: linear-gradient(135deg, rgba(255, 107, 43, 0.28), rgba(244, 63, 94, 0.22), rgba(217, 70, 239, 0.18), rgba(251, 146, 60, 0.16));
  --canvas-bg: #181218;
  --canvas-dot: #3a2b3a;

  --success: #4ade80;
  --success-soft: rgba(74, 222, 128, 0.13);
  --amber: #fbbf24;
  --amber-soft: rgba(251, 191, 36, 0.14);
  --danger: #fb7185;
  --danger-soft: rgba(251, 113, 133, 0.15);

  --shadow-sm: 0 1px 2px rgba(0, 0, 0, 0.34);
  --shadow-md: 0 14px 32px rgba(0, 0, 0, 0.42);
  --shadow-menu: 0 22px 48px rgba(0, 0, 0, 0.56);
}

/* =========================================================
   BASE & ANIMATED WINDOW GRADIENT LAYER
   ========================================================= */
:root {
  --font-sans: "Plus Jakarta Sans", ui-sans-serif, system-ui, -apple-system, "Segoe UI", sans-serif;
  --font-mono: "JetBrains Mono", ui-monospace, SFMono-Regular, Menlo, monospace;
  --radius-s: 6px;
  --radius-input: 8px;
  --radius: 10px;
  --radius-num: 12px;
  --radius-card: 16px;
  --container: 1160px;
}

*, *::before, *::after { box-sizing: border-box; }

html, body, #root {
  margin: 0;
  padding: 0;
  min-height: 100%;
  background: var(--bg);
  color: var(--ink-primary);
  font-family: var(--font-sans);
  font-size: 15px;
  line-height: 1.6;
  -webkit-font-smoothing: antialiased;
  overflow-x: hidden;
}

/* Ambient flowing orange-pink linear gradient inside the window */
.vv-window-aura {
  position: fixed;
  inset: -12% -10% -10% -10%;
  z-index: 0;
  pointer-events: none;
  background: var(--grad-aura);
  background-size: 320% 320%;
  filter: blur(56px);
  animation: vvGradientFlow 14s ease infinite, vvAuraDrift 20s ease-in-out infinite;
  opacity: 0.92;
}

.vv-page-root {
  position: relative;
  z-index: 1;
  min-height: 100vh;
  display: flex;
  flex-direction: column;
}

button, input, textarea, select { font-family: inherit; font-size: inherit; color: inherit; }
h1, h2, h3, h4 { margin: 0; letter-spacing: -0.03em; line-height: 1.1; }
p { margin: 0; }
.mono { font-family: var(--font-mono); }

.vv-container {
  max-width: var(--container);
  width: 100%;
  margin: 0 auto;
  padding: 0 28px;
}

/* Two-tone Mokxi heading accent */
.vv-heading-muted { color: var(--ink-muted); font-weight: 600; }

/* Animated gradient ribbon */
.vv-grad-ribbon {
  height: 3px;
  width: 100%;
  background: var(--grad-main);
  background-size: 280% 280%;
  animation: vvGradientFlow 9s ease infinite;
}

/* =========================================================
   STICKY TRANSLUCENT HEADER (Mokxi 54px bar)
   ========================================================= */
.vv-header {
  position: sticky;
  top: 0;
  z-index: 40;
  background: var(--header-bg);
  backdrop-filter: blur(14px);
  -webkit-backdrop-filter: blur(14px);
  border-bottom: 1px solid var(--line);
}

.vv-header-inner {
  max-width: var(--container);
  margin: 0 auto;
  padding: 0 28px;
  height: 56px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
}

.vv-header-left {
  display: flex;
  align-items: center;
  gap: 20px;
  min-width: 0;
}

.vv-brand {
  border: 0;
  background: transparent;
  padding: 0;
  cursor: pointer;
  display: inline-flex;
  align-items: center;
  gap: 9px;
  font-weight: 700;
  font-size: 16.5px;
  letter-spacing: -0.03em;
  color: var(--ink-primary);
  flex-shrink: 0;
}

.vv-brand-mark {
  width: 30px;
  height: 30px;
  border-radius: 8px;
  background: var(--grad-main);
  background-size: 250% 250%;
  animation: vvGradientFlow 9s ease infinite;
  color: #ffffff;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  box-shadow: 0 4px 12px rgba(236, 72, 153, 0.28);
}

.vv-nav {
  display: flex;
  align-items: center;
  gap: 4px;
}

.vv-nav-btn {
  border: 0;
  background: transparent;
  padding: 6px 11px;
  border-radius: 8px;
  font-size: 13.75px;
  font-weight: 500;
  color: var(--ink-secondary);
  cursor: pointer;
  display: inline-flex;
  align-items: center;
  gap: 5px;
  transition: background 0.14s ease, color 0.14s ease;
  white-space: nowrap;
}

.vv-nav-btn:hover { background: var(--accent-soft); color: var(--ink-primary); }
.vv-nav-btn.active { background: var(--accent-soft); color: var(--accent); font-weight: 600; }

.vv-dropdown-wrap { position: relative; }

.vv-dropdown {
  position: absolute;
  top: calc(100% + 8px);
  left: 0;
  width: 290px;
  background: var(--bg-raised);
  border: 1px solid var(--line);
  border-radius: var(--radius-card);
  padding: 8px;
  box-shadow: var(--shadow-menu);
  animation: vvFadeUp 0.18s ease;
  z-index: 60;
}

.vv-dropdown-item {
  width: 100%;
  border: 0;
  background: transparent;
  border-radius: 10px;
  padding: 9px 10px;
  display: flex;
  align-items: flex-start;
  gap: 10px;
  text-align: left;
  cursor: pointer;
  transition: background 0.12s ease;
}

.vv-dropdown-item:hover { background: var(--bg-panel); }

.vv-dropdown-ico {
  width: 32px;
  height: 32px;
  border-radius: 8px;
  background: var(--accent-soft);
  color: var(--accent);
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
}

.vv-dropdown-item strong { display: block; font-size: 13.5px; color: var(--ink-primary); }
.vv-dropdown-item span { display: block; font-size: 12px; color: var(--ink-muted); line-height: 1.35; }

.vv-header-right {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-shrink: 0;
}

.vv-icon-btn {
  width: 36px;
  height: 36px;
  border-radius: 50%;
  border: 1px solid var(--line);
  background: var(--bg-raised);
  color: var(--ink-secondary);
  display: inline-flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  transition: border-color 0.14s ease, color 0.14s ease;
}

.vv-icon-btn:hover { border-color: var(--accent); color: var(--accent); }

.vv-theme-menu {
  position: absolute;
  top: calc(100% + 8px);
  right: 0;
  width: 248px;
  background: var(--bg-raised);
  border: 1px solid var(--line);
  border-radius: var(--radius-card);
  padding: 8px;
  box-shadow: var(--shadow-menu);
  animation: vvFadeUp 0.18s ease;
  z-index: 60;
}

.vv-theme-opt {
  width: 100%;
  border: 1px solid transparent;
  background: transparent;
  border-radius: 10px;
  padding: 8px 10px;
  display: flex;
  align-items: center;
  gap: 10px;
  text-align: left;
  cursor: pointer;
}

.vv-theme-opt:hover { background: var(--bg-panel); }
.vv-theme-opt.active { border-color: var(--accent); background: var(--accent-soft); }

.vv-swatch {
  width: 24px;
  height: 24px;
  border-radius: 50%;
  flex-shrink: 0;
  border: 1px solid rgba(255, 255, 255, 0.35);
}

.vv-mobile-btn { display: none; }

.vv-mobile-drawer {
  background: var(--bg-raised);
  border-bottom: 1px solid var(--line);
  padding: 12px 20px 18px;
  display: flex;
  flex-direction: column;
  gap: 6px;
}

/* =========================================================
   BANDS & MOKXI HERO
   ========================================================= */
.vv-band {
  padding: 64px 0;
  border-bottom: 1px solid var(--line);
}

.vv-band-panel { background: rgba(255, 255, 255, 0.35); }
[data-theme="sunset-dark"] .vv-band-panel,
[data-theme="ember-night"] .vv-band-panel { background: rgba(255, 255, 255, 0.02); }

.vv-hero {
  padding: 58px 0 64px;
  border-bottom: 1px solid var(--line);
}

.vv-hero-grid {
  display: grid;
  grid-template-columns: minmax(0, 1fr) minmax(0, 1.08fr);
  gap: 32px 52px;
  align-items: start;
}

.vv-eyebrow {
  display: inline-flex;
  align-items: center;
  gap: 7px;
  height: 30px;
  padding: 0 12px;
  border-radius: var(--radius-s);
  font-size: 13px;
  font-weight: 600;
  background: linear-gradient(120deg, var(--accent-soft), var(--accent-pink-soft));
  border: 1px solid var(--line);
  color: var(--accent);
  margin-bottom: 18px;
}

.vv-hero h1 {
  font-size: clamp(34px, 4.2vw, 52px);
  font-weight: 700;
  line-height: 1.05;
  letter-spacing: -0.04em;
  margin-bottom: 16px;
}

.vv-hero-sub {
  font-size: 16.5px;
  color: var(--ink-secondary);
  line-height: 1.55;
  max-width: 500px;
  margin-bottom: 24px;
}

.vv-hero-actions {
  display: flex;
  align-items: center;
  gap: 14px;
  flex-wrap: wrap;
  margin-bottom: 24px;
}

.vv-chip-row { display: flex; flex-wrap: wrap; gap: 8px; }

.vv-chip {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  min-height: 26px;
  padding: 2px 10px;
  border-radius: var(--radius-s);
  font-size: 12px;
  font-weight: 500;
  background: var(--bg-raised);
  border: 1px solid var(--line);
  color: var(--ink-secondary);
}

/* Interactive Circuit Demo Card (Mokxi .lt-demo) */
.vv-demo-card {
  background: var(--bg-raised);
  border: 1px solid var(--line);
  border-radius: var(--radius-card);
  padding: 20px;
  box-shadow: var(--shadow-md);
}

.vv-demo-canvas {
  background-color: var(--canvas-bg);
  background-image: radial-gradient(var(--canvas-dot) 1px, transparent 1px);
  background-size: 14px 14px;
  border-radius: 12px;
  border: 1px solid var(--line);
  padding: 14px;
  margin: 12px 0;
}

.vv-demo-controls {
  display: flex;
  align-items: center;
  gap: 10px;
  flex-wrap: wrap;
  margin-bottom: 12px;
}

.vv-demo-input {
  width: 112px;
  height: 36px;
  padding: 0 10px;
  border-radius: var(--radius-input);
  border: 1px solid var(--line-strong);
  background: var(--bg-panel);
  font-family: var(--font-mono);
  font-size: 14px;
}

.vv-demo-feedback {
  border-radius: 10px;
  padding: 11px 13px;
  font-size: 13px;
  border: 1px solid var(--line);
  animation: vvFadeUp 0.25s ease;
}

.vv-demo-feedback.pass { background: var(--success-soft); border-color: var(--success); color: var(--ink-primary); }
.vv-demo-feedback.fail { background: var(--danger-soft); border-color: var(--danger); color: var(--ink-primary); }

/* Section headers */
.vv-sec-head { margin-bottom: 28px; }
.vv-sec-head h2 { font-size: clamp(24px, 3vw, 34px); font-weight: 700; margin-top: 8px; }
.vv-sec-head p { color: var(--ink-secondary); margin-top: 8px; max-width: 620px; }

/* Grids */
.vv-grid-2 { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 18px; }
.vv-grid-3 { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 18px; }
.vv-grid-4 { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 14px; }
.vv-split-work { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1.06fr); gap: 20px; align-items: start; }

/* Mokxi Module Card (.lt-card) */
.vv-mod-card {
  background: var(--bg-raised);
  border: 1px solid var(--line);
  border-radius: var(--radius-card);
  overflow: hidden;
  display: flex;
  flex-direction: column;
  box-shadow: var(--shadow-sm);
  transition: transform 0.16s ease, box-shadow 0.16s ease, border-color 0.16s ease;
  text-align: left;
}

.vv-mod-card:hover {
  transform: translateY(-2px);
  box-shadow: var(--shadow-md);
  border-color: var(--accent);
}

.vv-mod-thumb {
  width: 100%;
  aspect-ratio: 16 / 7;
  background-color: var(--canvas-bg);
  background-image: radial-gradient(var(--canvas-dot) 1px, transparent 1px);
  background-size: 14px 14px;
  border-bottom: 1px solid var(--line);
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 12px;
}

.vv-mod-body {
  padding: 20px 22px 18px;
  display: flex;
  flex-direction: column;
  flex: 1;
  gap: 11px;
}

.vv-mod-top {
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.vv-num-badge {
  width: 38px;
  height: 38px;
  border-radius: var(--radius-num);
  background: linear-gradient(120deg, var(--accent-soft), var(--accent-pink-soft));
  color: var(--accent);
  font-family: var(--font-mono);
  font-weight: 700;
  font-size: 14px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  border: 1px solid var(--line);
}

.vv-pill {
  padding: 3px 10px;
  border-radius: 999px;
  font-size: 11.5px;
  font-weight: 600;
  border: 1px solid var(--line);
  background: var(--bg-panel);
  color: var(--ink-secondary);
}

.vv-pill.live {
  background: var(--accent-soft);
  color: var(--accent);
  border-color: transparent;
}

.vv-micro-label {
  font-size: 11px;
  font-weight: 600;
  letter-spacing: 0.06em;
  text-transform: uppercase;
  color: var(--ink-muted);
}

.vv-mod-list {
  margin: 0;
  padding-left: 18px;
  font-size: 13.5px;
  color: var(--ink-secondary);
  flex: 1;
}

.vv-mod-list li { margin-bottom: 4px; }

.vv-mod-foot {
  margin-top: auto;
  padding-top: 12px;
  border-top: 1px solid var(--line);
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  font-size: 12.5px;
  color: var(--ink-muted);
}

/* Step & Stat cards */
.vv-card {
  background: var(--bg-raised);
  border: 1px solid var(--line);
  border-radius: var(--radius-card);
  padding: 22px;
  box-shadow: var(--shadow-sm);
}

.vv-step-circle {
  width: 30px;
  height: 30px;
  border-radius: 50%;
  background: var(--grad-main);
  background-size: 240% 240%;
  animation: vvGradientFlow 10s ease infinite;
  color: #fff;
  font-size: 13px;
  font-weight: 700;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  margin-bottom: 12px;
}

/* FAQ accordion */
.vv-faq-split {
  display: grid;
  grid-template-columns: minmax(0, 0.85fr) minmax(0, 1.35fr);
  gap: 32px;
  align-items: start;
}

.vv-faq-box {
  background: var(--bg-raised);
  border: 1px solid var(--line);
  border-radius: var(--radius-card);
  overflow: hidden;
}

.vv-faq-box details { border-bottom: 1px solid var(--line); }
.vv-faq-box details:last-child { border-bottom: 0; }
.vv-faq-box summary {
  padding: 16px 20px;
  font-weight: 600;
  font-size: 14.5px;
  cursor: pointer;
  list-style: none;
  display: flex;
  justify-content: space-between;
  align-items: center;
}
.vv-faq-box summary::-webkit-details-marker { display: none; }
.vv-faq-box details p {
  padding: 0 20px 16px;
  font-size: 13.75px;
  color: var(--ink-secondary);
  line-height: 1.55;
}

/* Full-bleed gradient CTA band */
.vv-cta-band {
  background: var(--grad-main);
  background-size: 260% 260%;
  animation: vvGradientFlow 11s ease infinite;
  color: #ffffff;
  padding: 56px 0;
  margin-top: auto;
}

.vv-cta-band h2 { color: #ffffff; font-size: clamp(24px, 3vw, 34px); margin-bottom: 10px; }
.vv-cta-band p { color: rgba(255, 255, 255, 0.9); max-width: 520px; margin-bottom: 20px; }

/* =========================================================
   SHARED MODULE PAGE CONTROLS (Matches same Mokxi structure)
   ========================================================= */
.page-header {
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  gap: 16px;
  margin-bottom: 24px;
  flex-wrap: wrap;
}

.page-header h1 { font-size: clamp(26px, 3.2vw, 34px); font-weight: 700; }
.page-header p { margin-top: 8px; color: var(--ink-secondary); max-width: 680px; font-size: 14.75px; }

.page-content {
  max-width: var(--container);
  width: 100%;
  margin: 0 auto;
  padding: 36px 28px 64px;
  flex: 1;
}

.panel {
  background: var(--bg-raised);
  border: 1px solid var(--line);
  border-radius: var(--radius-card);
  padding: 22px;
  box-shadow: var(--shadow-sm);
}

.panel-tight { padding: 16px 18px; }
.panel-title { font-size: 16px; font-weight: 600; margin-bottom: 4px; }
.panel-desc { font-size: 13.25px; color: var(--ink-secondary); margin-bottom: 16px; }

.metric-tile {
  background: var(--bg-raised);
  border: 1px solid var(--line);
  border-radius: var(--radius-card);
  padding: 18px 20px;
  box-shadow: var(--shadow-sm);
}
.metric-tile .metric-label { font-size: 12px; font-weight: 500; color: var(--ink-muted); margin-bottom: 6px; }
.metric-tile .metric-val { font-size: 26px; font-weight: 700; letter-spacing: -0.03em; color: var(--ink-primary); }
.metric-tile .metric-sub { font-size: 12px; color: var(--ink-secondary); margin-top: 3px; }

.grid-2 { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 18px; }
.grid-3 { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 18px; }
.grid-4 { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 14px; }
.split-work { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1.06fr); gap: 20px; align-items: start; }

.field { margin-bottom: 15px; }
.field label { display: flex; align-items: center; justify-content: space-between; font-size: 13px; font-weight: 600; margin-bottom: 6px; }
.field input[type="text"],
.field input[type="email"],
.field input[type="password"],
.field textarea,
.field select {
  width: 100%;
  padding: 9px 12px;
  border-radius: var(--radius-input);
  border: 1px solid var(--line-strong);
  background: var(--bg-panel);
  color: var(--ink-primary);
  outline: none;
  transition: border-color 0.14s ease, box-shadow 0.14s ease;
}
.field textarea { resize: vertical; min-height: 92px; }
.field input:focus, .field textarea:focus, .field select:focus {
  border-color: var(--accent);
  box-shadow: 0 0 0 3px var(--accent-soft);
}

.btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  padding: 9px 16px;
  border-radius: var(--radius);
  font-size: 13.75px;
  font-weight: 600;
  cursor: pointer;
  border: 1px solid transparent;
  transition: transform 0.1s ease, opacity 0.14s ease, border-color 0.14s ease, background 0.14s ease;
}
.btn:active { transform: scale(0.97); }
.btn:disabled { opacity: 0.6; cursor: not-allowed; }
.btn-lg { padding: 12px 22px; font-size: 15px; }
.btn-sm { padding: 6px 12px; font-size: 12.75px; }
.btn-full { width: 100%; }

.btn-primary {
  background: var(--grad-main);
  background-size: 240% 240%;
  animation: vvGradientFlow 8s ease infinite;
  color: #ffffff;
  box-shadow: 0 4px 14px rgba(236, 72, 153, 0.24);
}
.btn-primary:hover:not(:disabled) { opacity: 0.94; }

.btn-white { background: #ffffff; color: #161923; box-shadow: 0 6px 20px rgba(0, 0, 0, 0.16); }
.btn-white:hover { opacity: 0.94; }

.btn-secondary { background: var(--bg-raised); color: var(--ink-primary); border-color: var(--line-strong); }
.btn-secondary:hover:not(:disabled) { border-color: var(--accent); color: var(--accent); }

.btn-ghost { background: transparent; color: var(--ink-secondary); }
.btn-ghost:hover:not(:disabled) { background: var(--accent-soft); color: var(--ink-primary); }

.tabs {
  display: inline-flex;
  gap: 4px;
  padding: 4px;
  background: var(--bg-panel);
  border: 1px solid var(--line);
  border-radius: var(--radius);
  margin-bottom: 20px;
  flex-wrap: wrap;
}
.tab-btn {
  border: 0;
  background: transparent;
  padding: 7px 14px;
  border-radius: 7px;
  font-size: 13.25px;
  font-weight: 500;
  color: var(--ink-secondary);
  cursor: pointer;
  display: inline-flex;
  align-items: center;
  gap: 7px;
}
.tab-btn.active { background: var(--bg-raised); color: var(--ink-primary); font-weight: 600; box-shadow: var(--shadow-sm); border: 1px solid var(--line); }

.formula-box {
  background: var(--bg-inset);
  border: 1px solid var(--line);
  border-radius: var(--radius-input);
  padding: 10px 12px;
  font-family: var(--font-mono);
  font-size: 12.25px;
  overflow-x: auto;
}

.chip-list { display: flex; flex-wrap: wrap; gap: 6px; }
.chip {
  font-size: 11.75px;
  padding: 3px 9px;
  border-radius: var(--radius-s);
  background: var(--bg-panel);
  color: var(--ink-secondary);
  border: 1px solid var(--line);
}

.status-chip {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 4px 10px;
  border-radius: 999px;
  font-size: 12px;
  font-weight: 600;
  background: var(--bg-panel);
  color: var(--ink-secondary);
  border: 1px solid var(--line);
}
.status-chip.ok { background: var(--success-soft); color: var(--success); border-color: transparent; }
.status-chip.warn { background: var(--amber-soft); color: var(--amber); border-color: transparent; }
.status-chip.err { background: var(--danger-soft); color: var(--danger); border-color: transparent; }
.status-dot { width: 7px; height: 7px; border-radius: 50%; background: currentColor; }

.dropzone { border: 1.5px dashed var(--line-strong); border-radius: var(--radius-card); background: var(--bg-panel); padding: 20px; text-align: center; cursor: pointer; display: block; }
.dropzone:hover { border-color: var(--accent); background: var(--accent-soft); }
.preview-img { width: 100%; max-height: 240px; object-fit: cover; border-radius: 10px; border: 1px solid var(--line); margin-top: 10px; }

.json-block {
  background: #141720;
  color: #f3e8ee;
  font-family: var(--font-mono);
  font-size: 12px;
  line-height: 1.55;
  padding: 14px 16px;
  border-radius: 10px;
  overflow-x: auto;
  margin-top: 10px;
  max-height: 360px;
}

.alert { padding: 11px 14px; border-radius: 10px; font-size: 13.25px; display: flex; align-items: flex-start; gap: 10px; margin-bottom: 14px; border: 1px solid transparent; }
.alert-error { background: var(--danger-soft); color: var(--danger); border-color: var(--danger); }
.alert-success { background: var(--success-soft); color: var(--success); border-color: var(--success); }
.alert-info { background: var(--accent-soft); color: var(--accent); border-color: var(--accent); }

.result-section { padding-bottom: 14px; margin-bottom: 14px; border-bottom: 1px solid var(--line); }
.result-section:last-child { border-bottom: 0; margin-bottom: 0; padding-bottom: 0; }
.result-kicker { font-size: 11px; font-weight: 600; text-transform: uppercase; letter-spacing: 0.06em; color: var(--ink-muted); margin-bottom: 6px; }
.bullet-list { margin: 6px 0 0; padding-left: 18px; color: var(--ink-secondary); }
.bullet-list li { margin-bottom: 4px; }

.prob-row { display: grid; grid-template-columns: 124px 1fr 56px; align-items: center; gap: 10px; margin-bottom: 9px; font-size: 13px; }
.prob-track { height: 8px; background: var(--bg-panel); border-radius: 99px; overflow: hidden; border: 1px solid var(--line); }
.prob-fill { height: 100%; background: var(--grad-main); background-size: 200% 200%; animation: vvGradientFlow 8s ease infinite; border-radius: 99px; }
.prob-fill.muted { background: var(--line-strong); animation: none; }

.range-input { width: 100%; accent-color: var(--accent); }

.table-wrap { overflow-x: auto; border: 1px solid var(--line); border-radius: var(--radius-card); background: var(--bg-raised); }
table { width: 100%; border-collapse: collapse; font-size: 13.25px; }
thead th { text-align: left; padding: 11px 14px; background: var(--bg-panel); color: var(--ink-secondary); font-weight: 600; font-size: 12px; border-bottom: 1px solid var(--line); white-space: nowrap; }
tbody td { padding: 12px 14px; border-bottom: 1px solid var(--line); vertical-align: top; }
tbody tr:last-child td { border-bottom: 0; }
.plot-img { width: 100%; height: auto; border-radius: 10px; border: 1px solid var(--line); background: #ffffff; }
.empty-state { padding: 36px 22px; text-align: center; color: var(--ink-muted); border: 1px dashed var(--line-strong); border-radius: var(--radius-card); background: var(--bg-panel); }

/* Login screen */
.login-shell {
  min-height: 100vh;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 28px;
  position: relative;
}

.login-grid {
  max-width: 1020px;
  width: 100%;
  display: grid;
  grid-template-columns: 1.05fr 0.95fr;
  background: var(--bg-raised);
  border: 1px solid var(--line);
  border-radius: 20px;
  overflow: hidden;
  box-shadow: var(--shadow-menu);
  position: relative;
  z-index: 2;
}

.login-visual {
  position: relative;
  min-height: 480px;
  padding: 36px;
  display: flex;
  flex-direction: column;
  justify-content: flex-end;
  background: #1a1216;
  color: #fff;
}

.login-visual img { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; opacity: 0.72; }
.login-visual::after {
  content: "";
  position: absolute;
  inset: 0;
  background: linear-gradient(155deg, rgba(249, 115, 22, 0.36) 0%, rgba(236, 72, 153, 0.34) 45%, rgba(16, 14, 22, 0.88) 100%);
  background-size: 240% 240%;
  animation: vvGradientFlow 12s ease infinite;
}
.login-visual-copy { position: relative; z-index: 2; }
.login-visual-copy h1 { color: #fff; font-size: 30px; margin-bottom: 10px; }
.login-visual-copy p { color: rgba(255, 255, 255, 0.9); font-size: 14.5px; }

.login-panel { padding: 38px 34px; display: flex; flex-direction: column; justify-content: center; }
.demo-btn-row { display: grid; grid-template-columns: repeat(3, 1fr); gap: 8px; margin-bottom: 16px; }
.demo-role-btn { border: 1px solid var(--line); background: var(--bg-panel); border-radius: 10px; padding: 9px 8px; cursor: pointer; text-align: left; }
.demo-role-btn.active { border-color: var(--accent); background: var(--accent-soft); }
.demo-role-btn strong { display: block; font-size: 12.5px; }
.demo-role-btn span { display: block; font-size: 11px; color: var(--ink-muted); }

/* Footer */
.vv-footer {
  border-top: 1px solid var(--line);
  background: var(--bg-panel);
  padding: 26px 0;
  font-size: 13px;
  color: var(--ink-muted);
}

.vv-footer-inner {
  max-width: var(--container);
  margin: 0 auto;
  padding: 0 28px;
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
}

@keyframes spin { to { transform: rotate(360deg); } }
.spin { animation: spin 0.8s linear infinite; }

@media (max-width: 960px) {
  .vv-hero-grid, .vv-grid-3, .vv-faq-split, .login-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); }
  .vv-hero-grid, .vv-faq-split, .login-grid { grid-template-columns: 1fr; }
  .vv-grid-4 { grid-template-columns: repeat(2, minmax(0, 1fr)); }
  .vv-split-work, .grid-2, .grid-3, .grid-4, .split-work { grid-template-columns: 1fr; }
}

@media (max-width: 780px) {
  .vv-nav { display: none; }
  .vv-mobile-btn { display: inline-flex; }
  .vv-grid-2, .vv-grid-3, .vv-grid-4 { grid-template-columns: 1fr; }
  .vv-container, .vv-header-inner, .page-content, .vv-footer-inner { padding-left: 18px; padding-right: 18px; }
  .vv-band { padding: 44px 0; }
  .vv-hero { padding: 36px 0 44px; }
}

@media (prefers-reduced-motion: reduce) {
  .vv-window-aura, .vv-grad-ribbon, .vv-brand-mark, .vv-step-circle, .vv-cta-band, .btn-primary, .prob-fill, .login-visual::after {
    animation: none !important;
  }
  .vv-mod-card:hover { transform: none; }
}
`;

export default function GlobalStyles() {
  return <style>{CSS_TEXT}</style>;
}
