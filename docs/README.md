# Documentation & Decision Ledger

Single entry point for binding user decisions and active documentation in **AgentEverywhereFlow-UI** (WebUI Studio, `@aeflow/client`, and Tauri v2 Desktop). Read this ledger before proposing architecture changes, altering client contracts, or modifying release pipelines.

## User-Approved Anchors (`Authority: user-approved`)

Binding decisions approved by the owner. Never override silently; surface tradeoffs and obtain explicit approval before changing any row.

| Domain | Binding Decision / Anchor | Scope | Date | Canonical Doc |
| --- | --- | --- | --- | --- |
| Package Manager | Single workspace package manager: `pnpm` (`10.32.1`, single root `pnpm-lock.yaml` against `registry.npmjs.org`); zero `package-lock.json` files or mirror registries. | Entire repo | 2026-12-14 | [AGENTS.md](../AGENTS.md#non-negotiable-local-invariants) |
| OpenAPI Client SSoT | `packages/aeflow-client/schema/openapi.json` (synced bit-for-bit from `AgentEverywhereFlow/openapi.json`) is the single REST schema source; generate/verify via `pnpm contracts:generate` and `pnpm contracts:check`, and never duplicate backend DTOs in `src/` or `desktop/src/`. | `packages/aeflow-client/`, `src/`, `desktop/src/` | 2026-12-14 | [README.md](../README.md) |
| Fail-Fast Production Clients | Production API clients (`AEFlowClient`, `desktop/src/lib/api.ts`) fail fast with `ApiError('DAEMON_OFFLINE', 0, 'OFFLINE')` when offline and never fabricate mock targets or credentials; browser preview fixtures stay isolated in `previewFixture.ts` and `previewSimulation.ts`. | `packages/aeflow-client/`, `desktop/src/lib/` | 2026-12-14 | [desktop/README.md](../desktop/README.md#architecture-overview) |
| Viewport Resolution Contract | Always project pointer coordinates and action markers against local target dimensions `(0, 0) -> (target.rect.width, target.rect.height)`. | `src/components/ViewportMonitor.tsx`, `desktop/src/views/` | 2026-12-14 | [README.md](../README.md) |
| Release Version Parity | Keep `version` aligned across `package.json`, `desktop/package.json`, `desktop/src-tauri/tauri.conf.json`, and `desktop/src-tauri/Cargo.toml`; release packaging runs exclusively in `release.yml` on `v*` tags with `SHA256SUMS`. | Root & `desktop/` manifests, `.github/workflows/` | 2026-12-14 | [desktop/README.md](../desktop/README.md#development) |

## Active Docs Routing Table

Every tracked documentation guide and operational entry point must appear here with `Status`, `Authority`, and a concrete read trigger.

| Document | Status | Authority | When to Read (Trigger) |
| --- | --- | --- | --- |
| [desktop/README.md](../desktop/README.md) | `active` | `ai-derived` | Before modifying Tauri v2 desktop windows (`command`, `picker`, `border`, `pill`), daemon auto-attach/spawn lifecycle, global shortcuts, or desktop installer bundling. |
| [README.md](../README.md) | `active` | `ai-derived` | Before changing workspace install commands, Web Studio dev/build scripts, or OpenAPI sync instructions. |
| [README_CN.md](../README_CN.md) | `active` | `ai-derived` | Whenever updating `README.md`, to preserve strict 1:1 bilingual parity. |
