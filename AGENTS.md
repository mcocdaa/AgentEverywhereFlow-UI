# AgentEverywhereFlow-UI — AI Agent Guide

WebUI Studio (React 19 + Vite + Tailwind v4), OpenAPI-typed `@aeflow/client`, and Tauri v2 Desktop companion for **AgentEverywhereFlow**. Owns browser/desktop presentation, viewport coordinate rendering, typed API/WebSocket client state, and native installer packaging. Refuses to own backend capture/execution logic (`AgentEverywhereFlow` lives in its own repository). For user docs, see [README.md](README.md) and [desktop/README.md](desktop/README.md).

## Navigation & Pre-Decision Gate (Read First)

- **Decision & Doc Ledger**: [docs/README.md](docs/README.md) — **read before any UI architecture change, client contract edit, desktop lifecycle change, or release update** (lists all `user-approved` anchors and active docs with concrete read triggers).
- **Parent / Umbrella Workspace Check**: Directory-based rule loaders stop at `.git`. Before cross-repo schema sync (`AgentEverywhereFlow/openapi.json`), deployment, or release tasks, inspect any umbrella `AGENTS.md` via `git rev-parse --show-superproject-working-tree` (or ancestor directories).
- **Desktop Companion Architecture**: [desktop/README.md](desktop/README.md) — read before modifying Tauri v2 windows (`command`, `picker`, `border`, `pill`), daemon discovery/spawn, or native bundles.

## Non-Negotiable Local Invariants

1. **Single Package Manager (`pnpm`)**: Use `pnpm` (`10.32.1`, single root `pnpm-lock.yaml` against `registry.npmjs.org`). Never commit `package-lock.json` files or mirror URLs.
2. **OpenAPI-Typed Client (`@aeflow/client`)**: `packages/aeflow-client/schema/openapi.json` (synced from `AgentEverywhereFlow/openapi.json`) is the single REST contract source. Run `pnpm contracts:generate` after schema updates and `pnpm contracts:check` before committing. Do not duplicate backend DTOs in `src/` or `desktop/src/`.
3. **Fail-Fast Production Clients**: Production API clients (`AEFlowClient` / `desktop/src/lib/api.ts`) must never fabricate mock targets or credentials when offline (`ApiError('DAEMON_OFFLINE', 0, 'OFFLINE')`). Keep browser-preview fixtures isolated in `desktop/src/lib/previewFixture.ts` and `command-popup/previewSimulation.ts`.
4. **Viewport Resolution Contract**: Always map pointer coordinates and action markers against local `(0, 0) -> (target.rect.width, target.rect.height)` dimensions.
5. **Release Parity & Doc Hygiene**: Keep `version` aligned across `package.json`, `desktop/package.json`, `desktop/src-tauri/tauri.conf.json`, and `desktop/src-tauri/Cargo.toml`. Never commit host-specific paths. Keep `AGENTS.md` linked to [docs/README.md](docs/README.md) and every tracked `docs/**/*.md` indexed with `Status:`/`Authority:` headers (`pnpm docs:check`).

## Essential Commands

```bash
pnpm install                       # Install all workspace packages
pnpm contracts:check               # Verify generated client types match schema/openapi.json
pnpm docs:check                    # Verify docs/README.md ledger, metadata & markdown links
pnpm lint                          # Oxlint across Web Studio, client, and Desktop
pnpm test                          # Vitest unit, contract, isolation, and hygiene tests
pnpm build:all                     # Build Web Studio (dist/) + Desktop frontend (desktop/dist/)
pnpm --filter aeflow-desktop dev   # Browser preview for Desktop views (http://localhost:1420)
cd desktop/src-tauri && cargo test # Rust daemon unit tests
```

## Verification Checklist

- [ ] `pnpm contracts:check`, `pnpm docs:check`, `pnpm lint`, `pnpm test`, `pnpm build:all`, and `cargo test` pass.
- [ ] No host-specific paths or mirror URLs in tracked files (`pnpm test` guards tracked paths).
- [ ] Commits follow Conventional Commits (`feat/fix/refactor/test/docs`).
