# AgentEverywhereFlow-UI — AI Agent Guide

Instructions for coding agents working in **AgentEverywhereFlow-UI** (WebUI Studio + `@aeflow/client` + Tauri v2 Desktop). For user docs, see [README.md](README.md) and [desktop/README.md](desktop/README.md).

## Architectural Invariants

1. **Single Package Manager (`pnpm`)**: Use `pnpm` (`10.32.1`, single root `pnpm-lock.yaml` against `registry.npmjs.org`). Never commit `package-lock.json` files or mirror URLs.
2. **OpenAPI-Typed Client (`@aeflow/client`)**: `packages/aeflow-client/schema/openapi.json` (synced from `AgentEverywhereFlow/openapi.json`) is the single REST contract source. Run `pnpm contracts:generate` after schema updates and `pnpm contracts:check` before committing. Do not duplicate backend DTOs in `src/` or `desktop/src/`.
3. **Fail-Fast Production Clients**: Production API clients (`AEFlowClient` / `desktop/src/lib/api.ts`) must never fabricate mock targets or credentials when offline (`ApiError('DAEMON_OFFLINE', 0, 'OFFLINE')`). Keep browser-preview fixtures isolated in `desktop/src/lib/previewFixture.ts` and `command-popup/previewSimulation.ts`.
4. **Viewport Resolution Contract**: Always map pointer coordinates and action markers against local `(0, 0) -> (target.rect.width, target.rect.height)` dimensions.
5. **Release Parity**: Keep `version` aligned across `package.json`, `desktop/package.json`, `desktop/src-tauri/tauri.conf.json`, and `desktop/src-tauri/Cargo.toml`. Never commit host-specific paths.

## Workspace Layout

```text
AgentEverywhereFlow-UI/
├── packages/aeflow-client/  # OpenAPI schema, generated DTOs, AEFlowClient, pure stream reducer
├── src/                     # WebUI Studio (React 19, Vite, Tailwind v4, new-session/ tabs)
├── desktop/                 # AEFlow Desktop (Tauri v2 Rust shell + command-popup/ views)
├── scripts/                 # generate-client-types.mjs (OpenAPI -> TS generator & drift check)
└── vitest.config.ts         # Unit tests across client, stream reducer, desktop logic, hygiene
```

## Essential Commands

```bash
pnpm install                       # Install all workspace packages
pnpm contracts:check               # Verify generated client types match schema/openapi.json
pnpm lint                          # Oxlint across Web Studio, client, and Desktop
pnpm test                          # Vitest unit, contract, isolation, and hygiene tests
pnpm build:all                     # Build Web Studio (dist/) + Desktop frontend (desktop/dist/)
pnpm --filter aeflow-desktop dev   # Browser preview for Desktop views (http://localhost:1420)
cd desktop/src-tauri && cargo test # Rust daemon unit tests
```

## Verification Checklist

- [ ] `pnpm contracts:check`, `pnpm lint`, `pnpm test`, `pnpm build:all`, and `cargo test` pass.
- [ ] No host-specific paths or mirror URLs in tracked files (`pnpm test` guards tracked paths).
- [ ] Commits follow Conventional Commits (`feat/fix/refactor/test/docs`).
