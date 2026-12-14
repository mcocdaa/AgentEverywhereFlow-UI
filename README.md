<div align="center">

# AgentEverywhereFlow UI

**Official UI suite for [AgentEverywhereFlow](https://github.com/mcocdaa/AgentEverywhereFlow): embedded React WebUI Studio & lightweight Tauri v2 Desktop Launcher.**

[![Family: *Flow](https://img.shields.io/badge/family-*Flow-8A2BE2.svg)](https://github.com/mcocdaa)
[![CI Status](https://github.com/mcocdaa/AgentEverywhereFlow-UI/actions/workflows/ci.yml/badge.svg)](https://github.com/mcocdaa/AgentEverywhereFlow-UI/actions)
[![React 19](https://img.shields.io/badge/React-19-61DAFB.svg?logo=react&logoColor=black)](package.json)
[![Tailwind v4](https://img.shields.io/badge/Tailwind-v4-38B2AC.svg?logo=tailwindcss&logoColor=white)](package.json)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)

[English](README.md) · [简体中文](README_CN.md)

<br />

<img src="docs/assets/demo_webui.gif" alt="AgentEverywhereFlow WebUI Demo" width="840">

</div>

---

## ✨ Highlights

- 🖥️ **Zoom-Style Visual Target Picker** — Live thumbnail preview cards for screens and windows with multi-target pool checkboxes, custom screen crop **Region** presets, and **Headless Browser (CDP)** tab discovery (`--remote-debugging-port=9222`) for zero-interference background control.
- 🎯 **Isolated Viewport Monitor & Active Target Switcher** — Live pixel-accurate `(0, 0, width, height)` target frame stream with interactive `(X, Y)` cursor HUD, dynamic radar ripple markers, fullscreen inspection, and in-place target switching across bound pools or live desktop windows.
- ⚡ **Token-Streaming CoT & CodeAct Dialogue** — Bidirectional WebSocket stream rendering live `reasoning_delta` / `talk_delta` tokens smoothly alongside CodeAct Python blocks, tool-call telemetry, and `?session=<id>` URL deep-linking.
- ⚙️ **Zero-Terminal Model & API Key Settings** — Built-in provider presets (OpenAI, DeepSeek, OpenRouter, Ollama, Custom), write-only API key setup with masked preview, default execution/permission modes, and global hotkey display.
- 🛡️ **Human-in-the-Loop Guarded Mode & Workflow Export** — Toggle autonomous (`AUTO`) vs. supervised (`MANUAL`) approval gates on the fly; export trajectories to Python (`.py`), YAML (`.yaml`), or Markdown (`.md`) from the daemon (plus client-formatted `.json` workflow views) with one-click Dry-Run replay.
- 🧩 **Companion Desktop Launcher (`desktop/`)** — Lightweight Tauri v2 companion app in [`desktop/`](desktop/) providing system tray, global summon hotkey (`Alt+Space`), hover/drag visual picker overlay, click-through target border, and one-click escalation (`?session=<id>`) into this Studio console.

---

## 🚀 Quick Start

### Option 1: Built into `AgentEverywhereFlow` (Recommended)

The production build of this Studio WebUI is bundled directly inside `AgentEverywhereFlow`:

```bash
# In the AgentEverywhereFlow repository or uv-installed environment
aef ui
# or start the headless daemon directly:
aef serve --host 127.0.0.1 --port 8000
```

Open **`http://127.0.0.1:8000`** in your browser to launch the studio console immediately and configure your VLM provider inside the **Settings** modal.

### Option 2: Standalone Frontend Development

Run the Vite development server against a running `aef serve` backend (`http://127.0.0.1:8000`):

```bash
git clone https://github.com/mcocdaa/AgentEverywhereFlow-UI.git
cd AgentEverywhereFlow-UI

pnpm install
pnpm dev
```

Open **`http://localhost:5173`** in your browser. Vite proxies `/api` HTTP and WebSocket traffic to `http://127.0.0.1:8000` by default (see `vite.config.ts`). To connect to a different host or port at runtime, click the **Online / Offline** status pill in the Studio header to set a custom Backend Endpoint URL (saved in `localStorage['aef_api_base']`).

### Option 3: Lightweight Desktop Companion (`AEFlow Desktop`)

Download the prebuilt native installer directly from **[GitHub Releases](https://github.com/mcocdaa/AgentEverywhereFlow-UI/releases)** — zero `git clone`, zero Node.js, and zero Rust required:

- **macOS (Apple Silicon & Intel)**: `.dmg` (Universal binary)
- **Ubuntu / Linux**: `.deb` or `.AppImage`
- **Windows**: `.msi` or `*-setup.exe`

On launch, `AEFlow Desktop` automatically attaches to a running `aef serve` daemon, spawns `aef`/`uvx`, or lets you bootstrap the backend via `uv tool install agenteverywhereflow` in one click. For local development or building from source, see [`desktop/README.md`](desktop/README.md).

---

## 🏗️ Architecture & Scripts

```mermaid
flowchart LR
    subgraph Desktop["AEFlow Desktop (desktop/, Tauri v2)"]
        Launcher["Global Hotkey + Visual Picker + Floating Bar"]
    end

    subgraph WebUI["AgentEverywhereFlow-UI (pnpm Workspace)"]
        UI["Studio Console (React 19 + Vite + Tailwind v4)"]
        Client["Shared @aeflow/client (OpenAPI Types + REST + Stream Reducer)"]
    end

    subgraph Backend["AgentEverywhereFlow (aef serve)"]
        API["FastAPI /api/v1 + /ws (openapi.json)"]
        Runtime["ChatSession + ActionBackend (OS / CDP) + Capturer"]
    end

    Launcher -- "Open Studio (?session=id)" --> UI
    Launcher --> Client
    UI --> Client
    Client -- "HTTP JSON / JPEG / WS Stream" --> API
    API --> Runtime
```

| Command | Description |
| :--- | :--- |
| `pnpm dev` | Start Web Studio Vite dev server with HMR at `http://localhost:5173` |
| `pnpm test` | Run Vitest unit, OpenAPI contract, isolation, and hygiene tests |
| `pnpm lint` | Run fast static analysis with `oxlint` across all workspace packages |
| `pnpm contracts:check` | Verify `@aeflow/client` types match `packages/aeflow-client/schema/openapi.json` |
| `pnpm build` | Typecheck (`tsc -b`) and build Web Studio production assets into `dist/` |
| `pnpm build:desktop` | Typecheck and build Desktop frontend assets into `desktop/dist/` |
| `pnpm preview` | Preview the Web Studio production bundle locally |

---

## 📄 License

Released under the [MIT License](LICENSE). Part of the `*Flow` ecosystem.
