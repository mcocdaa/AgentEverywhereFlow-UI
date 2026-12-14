<div align="center">

# AgentEverywhereFlow UI

**[AgentEverywhereFlow](https://github.com/mcocdaa/AgentEverywhereFlow) 官方 UI 套件：内置 React WebUI Studio 控制台与轻量级 Tauri v2 桌面启动器。**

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

## ✨ 核心特性

- 🖥️ **Zoom 风格可视化目标选择器** — 支持屏幕与窗口实时缩略图网格预览、多目标池勾选（Multi-Target）、自定义屏幕裁剪区域（**Region**）快捷预设，以及**无头浏览器（CDP）**标签页扫描（`--remote-debugging-port=9222`），实现零焦点干扰的后台点击与输入。
- 🎯 **隔离视口实时监控与活跃目标切换** — 严格对齐 `(0, 0, width, height)` 局部坐标契约，内置 `(X, Y)` 鼠标坐标 HUD、动作落点动态雷达波纹、全屏检视，以及视口顶部一键切换会话目标池或活动窗口。
- ⚡ **Token 级流式思维链与动作流** — 基于双向 WebSocket 事件总线，平滑流式呈现 `reasoning_delta` / `talk_delta` 实时推理输出、CodeAct Python 代码载荷，并支持 `?session=<id>` URL 深度直达会话。
- ⚙️ **零终端模型与密钥配置** — 内置服务商快捷预设（OpenAI、DeepSeek、OpenRouter、Ollama、自定义）、仅写入不回显明文的 API 密钥管理、默认执行/审批模式及全局召唤快捷键展示。
- 🛡️ **人机协同安全审批门控与工作流导出** — 运行时一键切换全自动（`AUTO`）与人工审批（`MANUAL`）模式；支持从后端导出可执行 Python（`.py`）、YAML（`.yaml`）与 Markdown 审计报告（`.md`）（并在前端格式化预览 `.json` 工作流），支持 Dry-Run 预演回放。
- 🧩 **轻量级桌面端伴侣（`desktop/`）** — 位于 [`desktop/`](desktop/) 的 Tauri v2 桌面端，提供系统托盘、全局召唤快捷键（`Alt+Space`）、悬停/框选可视化拾取器、点击穿透目标发光边框，以及一键跳转本工作台（`?session=<id>`）。

---

## 🚀 快速开始

### 方式一：通过 `AgentEverywhereFlow` 内置服务启动（推荐）

本 WebUI 的生产构建产物已直接内置于 `AgentEverywhereFlow` 核心库中：

```bash
# 在 AgentEverywhereFlow 仓库或 uv 安装环境中直接运行
aef ui
# 或单独启动后端守护进程：
aef serve --host 127.0.0.1 --port 8000
```

在浏览器打开 **`http://127.0.0.1:8000`** 即可直接使用完整工作台，并可在右上角**设置**弹窗中直接配置视觉大模型与 API 密钥。

### 方式二：独立前端开发调试

在已启动 `aef serve` 后端服务（`http://127.0.0.1:8000`）的前提下启动本地 Vite 开发服务器：

```bash
git clone https://github.com/mcocdaa/AgentEverywhereFlow-UI.git
cd AgentEverywhereFlow-UI

pnpm install
pnpm dev
```

在浏览器打开 **`http://localhost:5173`**。开发模式下 Vite 默认将 `/api` 的 HTTP 与 WebSocket 请求代理至 `http://127.0.0.1:8000`（见 `vite.config.ts`）。如需运行时切换自定义后端地址或端口，请直接点击顶部状态胶囊打开**后端服务连接设置**（配置保存在浏览器 `localStorage['aef_api_base']` 中）。

### 方式三：轻量级桌面伴侣（`AEFlow Desktop`）

直接前往 **[GitHub Releases](https://github.com/mcocdaa/AgentEverywhereFlow-UI/releases)** 下载对应平台的原生安装包——**无需 `git clone`、无需 Node.js、无需 Rust 环境**：

- **macOS (Apple Silicon & Intel)**：`.dmg`（Universal 通用包）
- **Ubuntu / Linux**：`.deb` 或 `.AppImage`
- **Windows**：`.msi` 或 `*-setup.exe`

桌面端启动后会自动附着已运行的 `aef serve` 守护进程、托管拉起 `aef`/`uvx`，或在缺失后端时引导通过 `uv tool install agenteverywhereflow` 一键安装。如需本地开发或从源码构建，请参阅 [`desktop/README.md`](desktop/README.md)。

---

## 🏗️ 架构与构建命令

```mermaid
flowchart LR
    subgraph Desktop["AEFlow Desktop (desktop/, Tauri v2)"]
        Launcher["全局热键 + 可视化拾取器 + 悬浮指令栏"]
    end

    subgraph WebUI["AgentEverywhereFlow-UI (pnpm 工作区)"]
        UI["工作台控制台 (React 19 + Vite + Tailwind v4)"]
        Client["共享 @aeflow/client (OpenAPI 类型 + REST + 流式状态机)"]
    end

    subgraph Backend["AgentEverywhereFlow (aef serve)"]
        API["FastAPI /api/v1 + /ws (openapi.json)"]
        Runtime["ChatSession + ActionBackend (OS / CDP) + Capturer"]
    end

    Launcher -- "打开工作台 (?session=id)" --> UI
    Launcher --> Client
    UI --> Client
    Client -- "HTTP JSON / JPEG / WS 流" --> API
    API --> Runtime
```

| 命令 | 说明 |
| :--- | :--- |
| `pnpm dev` | 启动 Web Studio 热更新开发服务器（`http://localhost:5173`） |
| `pnpm test` | 运行 Vitest 客户端契约、流式状态机与隔离性单元测试 |
| `pnpm lint` | 使用 `oxlint` 检查整个工作区代码质量 |
| `pnpm contracts:check` | 校验 `@aeflow/client` 生成类型与 `openapi.json` 一致 |
| `pnpm build` | 执行 TypeScript 检查（`tsc -b`）并打包 Web Studio 至 `dist/` |
| `pnpm build:desktop` | 执行桌面端 TypeScript 检查并打包至 `desktop/dist/` |
| `pnpm preview` | 本地预览 Web Studio 生产构建产物 |

---

## 📄 开源协议

基于 [MIT License](LICENSE) 开源，隶属于 `*Flow` 生态家族。
