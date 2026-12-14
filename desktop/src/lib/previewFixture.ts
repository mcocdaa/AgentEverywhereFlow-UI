import type { CdpTargetInfo, ConfigPatch, ConfigResponse, TargetInfo } from './types'

/**
 * Isolated browser-preview fixtures for `pnpm --filter aeflow-desktop dev`.
 *
 * Never imported by the production API client (`desktop/src/lib/api.ts`) and
 * only consulted outside the native Tauri shell when no live daemon is attached.
 */
export const PREVIEW_TARGETS: TargetInfo[] = [
  {
    target_id: 'display:1',
    target_type: 'display',
    title: 'Primary Display 1',
    native_handle: 0,
    process_name: 'Display',
    is_minimized: false,
    rect: { x: 0, y: 0, width: 2560, height: 1440 },
  },
  {
    target_id: 'win:chrome-q4',
    target_type: 'window',
    title: 'Chrome — Q4 Revenue Dashboard',
    native_handle: 102401,
    process_name: 'chrome',
    is_minimized: false,
    rect: { x: 110, y: 84, width: 1440, height: 900 },
  },
  {
    target_id: 'win:vscode-aef',
    target_type: 'window',
    title: 'Visual Studio Code — AgentEverywhereFlow',
    native_handle: 102402,
    process_name: 'code',
    is_minimized: false,
    rect: { x: 240, y: 120, width: 1380, height: 860 },
  },
  {
    target_id: 'win:figma-spec',
    target_type: 'window',
    title: 'Figma — Desktop Companion Spec',
    native_handle: 102403,
    process_name: 'figma',
    is_minimized: false,
    rect: { x: 460, y: 140, width: 1280, height: 800 },
  },
  {
    target_id: 'win:notes',
    target_type: 'window',
    title: 'Notes — Weekly Sync',
    native_handle: 102404,
    process_name: 'notes',
    is_minimized: true,
    rect: { x: 180, y: 200, width: 920, height: 640 },
  },
]

export const PREVIEW_TARGET_IDS = new Set(PREVIEW_TARGETS.map((item) => item.target_id))

export const PREVIEW_CDP_TARGETS: CdpTargetInfo[] = [
  {
    id: 'page-9222-1',
    target_id: 'cdp:page-9222-1',
    title: 'GitHub — AgentEverywhereFlow Pull Requests',
    url: 'https://github.com/mcocdaa/AgentEverywhereFlow/pulls',
    ws_url: 'ws://127.0.0.1:9222/devtools/page/page-9222-1',
  },
  {
    id: 'page-9222-2',
    target_id: 'cdp:page-9222-2',
    title: 'Linear — Active Sprint Board',
    url: 'https://linear.app/aeflow/board',
    ws_url: 'ws://127.0.0.1:9222/devtools/page/page-9222-2',
  },
]

export function hitTestPreviewTarget(x: number, y: number): TargetInfo {
  const hit = PREVIEW_TARGETS.find(
    (t) =>
      t.target_type === 'window' &&
      !t.is_minimized &&
      x >= t.rect.x &&
      x <= t.rect.x + Math.min(t.rect.width, 620) &&
      y >= t.rect.y &&
      y <= t.rect.y + Math.min(t.rect.height, 400),
  )
  return hit ?? PREVIEW_TARGETS[0]
}

export function getPreviewConfig(): ConfigResponse {
  return {
    model_name: 'gpt-4o',
    base_url: 'https://api.openai.com/v1',
    api_key_set: true,
    api_key_preview: 'preview-mode',
    default_mode: 'minimal',
    default_permission: 'auto',
    summon_hotkey: 'Alt+Space',
  }
}

export function patchPreviewConfig(patch: ConfigPatch): ConfigResponse {
  return {
    model_name: patch.model_name || 'gpt-4o',
    base_url: patch.base_url || 'https://api.openai.com/v1',
    api_key_set: Boolean(patch.api_key) || true,
    api_key_preview: patch.api_key
      ? `${patch.api_key.slice(0, 4)}...${patch.api_key.slice(-4)}`
      : 'preview-mode',
    default_mode: patch.default_mode || 'minimal',
    default_permission: patch.default_permission || 'auto',
    summon_hotkey: patch.summon_hotkey || 'Alt+Space',
  }
}
