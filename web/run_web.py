"""Run the React + Vite frontend standalone on http://localhost:5173 (no Docker required).

Generates local vite.config.js and index.html inside web/ (kept untracked) and launches Vite dev server,
proxying /api/* directly to the standalone Python services on ports 8001-8005.
"""

import shutil
import subprocess
import sys
from pathlib import Path

WEB_DIR = Path(__file__).resolve().parent

VITE_CONFIG = """import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    proxy: {
      "/api/auth": {
        target: "http://127.0.0.1:8001",
        changeOrigin: true,
        rewrite: (p) => p.replace(/^\\/api\\/auth/, ""),
      },
      "/api/m1": {
        target: "http://127.0.0.1:8002",
        changeOrigin: true,
        rewrite: (p) => p.replace(/^\\/api\\/m1/, ""),
      },
      "/api/m2": {
        target: "http://127.0.0.1:8003",
        changeOrigin: true,
        rewrite: (p) => p.replace(/^\\/api\\/m2/, ""),
      },
      "/api/m3": {
        target: "http://127.0.0.1:8004",
        changeOrigin: true,
        rewrite: (p) => p.replace(/^\\/api\\/m3/, ""),
      },
      "/api/m4": {
        target: "http://127.0.0.1:8005",
        changeOrigin: true,
        rewrite: (p) => p.replace(/^\\/api\\/m4/, ""),
      },
    },
  },
});
"""

INDEX_HTML = """<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>VoltViva — Electronics Lab Practical &amp; Viva Portal</title>
    <meta
      name="description"
      content="Electronics lab practicals, breadboard checks, component datasheets, and viva preparation portal."
    />
    <link rel="preconnect" href="https://fonts.googleapis.com" />
    <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
    <link
      href="https://fonts.googleapis.com/css2?family=JetBrains+Mono:wght@400;500;600&family=Plus+Jakarta+Sans:wght@400;500;600;700&display=swap"
      rel="stylesheet"
    />
  </head>
  <body>
    <div id="root"></div>
    <script type="module" src="/src/main.jsx"></script>
  </body>
</html>
"""


def main() -> None:
    (WEB_DIR / "vite.config.js").write_text(VITE_CONFIG, encoding="utf-8")
    (WEB_DIR / "index.html").write_text(INDEX_HTML, encoding="utf-8")

    npm_cmd = shutil.which("npm")
    if not npm_cmd:
        print("Node.js / npm was not found on PATH. Install Node.js 20+ and re-run.")
        sys.exit(1)

    if not (WEB_DIR / "node_modules").exists():
        print("Installing frontend packages...")
        subprocess.run([npm_cmd, "install", "--no-audit", "--no-fund"], cwd=WEB_DIR, check=True)

    if "--build-only" in sys.argv:
        subprocess.run([npm_cmd, "run", "build"], cwd=WEB_DIR, check=True)
        return

    print("Starting VoltViva frontend at http://localhost:5173 ...")
    subprocess.run([npm_cmd, "run", "dev"], cwd=WEB_DIR, check=True)


if __name__ == "__main__":
    main()
