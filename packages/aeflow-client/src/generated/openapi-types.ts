/*
 * AUTO-GENERATED from packages/aeflow-client/schema/openapi.json.
 * Do not edit manually; run `pnpm contracts:generate` instead.
 */

export const OPENAPI_SPEC_VERSION = "0.2.1rc1" as const

export const OPENAPI_PATHS = [
  "/api/v1/config",
  "/api/v1/health",
  "/api/v1/sessions",
  "/api/v1/sessions/{session_id}",
  "/api/v1/sessions/{session_id}/abort",
  "/api/v1/sessions/{session_id}/approval",
  "/api/v1/sessions/{session_id}/export",
  "/api/v1/sessions/{session_id}/history",
  "/api/v1/sessions/{session_id}/message",
  "/api/v1/sessions/{session_id}/permission",
  "/api/v1/sessions/{session_id}/reset",
  "/api/v1/sessions/{session_id}/screenshot",
  "/api/v1/sessions/{session_id}/target",
  "/api/v1/targets",
  "/api/v1/targets/at-point",
  "/api/v1/targets/cdp",
  "/api/v1/targets/{target_id}/move",
  "/api/v1/targets/{target_id}/thumbnail",
  "/api/v1/webui/status",
  "/api/v1/workflows/run",
] as const

export type OpenApiPath = (typeof OPENAPI_PATHS)[number]

export interface AppConfigResponse {
  api_key_preview: string
  api_key_set: boolean
  base_url: string
  default_mode: ExecutionMode
  default_permission: PermissionMode
  model_name: string
  summon_hotkey: string
}

export interface ApprovalStatusResponse {
  approved: boolean
  status: string
}

export interface AsyncMessageAckResponse {
  session_id: string
  status?: "processing"
  turn: number
}

export interface CdpTargetModel {
  description?: string
  id: string
  target_id: string
  target_type?: string
  title?: string
  url?: string
  ws_url: string
}

export interface CdpTargetsResponse {
  endpoint: string
  targets: CdpTargetModel[]
}

export interface CreateSessionRequest {
  cdp_endpoint?: string
  cdp_ws_url?: string | null
  mode?: ExecutionMode
  move_to_display?: string | null
  permission_mode?: PermissionMode
  region?: RegionSpec | null
  session_id?: string | null
  target_id?: string | null
  target_ids?: string[] | null
  title?: string | null
}

export interface CreateSessionResponse {
  backend: "os" | "cdp"
  mode: ExecutionMode
  permission_mode: PermissionMode
  session_id: string
  state: string
  target: SessionTargetModel
  targets: TargetModel[]
}

export type ExecutionMode = "minimal" | "guarded"

export interface ExportSessionResponse {
  content: string
  format: "python" | "yaml" | "markdown"
  session_id: string
  step_count: number
  workflow: Record<string, unknown>
}

export interface HTTPValidationError {
  detail?: ValidationError[]
}

export interface HealthResponse {
  active_sessions: number
  status: string
  version: string
}

export interface MoveTargetRequest {
  display_id: string
}

export interface MoveTargetResponse {
  display: MovedTargetRef
  success: boolean
  target: MovedTargetRef
}

export interface MovedTargetRef {
  rect: RectModel
  target_id: string
  title: string
}

export type PermissionMode = "auto" | "manual"

export interface PermissionStatusResponse {
  permission_mode: PermissionMode
  status: string
}

export interface RectModel {
  height: number
  width: number
  x: number
  y: number
}

export interface RegionSpec {
  height: number
  parent_target_id?: string | null
  title?: string | null
  width: number
  x: number
  y: number
}

export interface RunWorkflowRequest {
  dry_run?: boolean
  session_id?: string | null
  step_delay?: number
  target_id?: string | null
  workflow_yaml?: string | null
}

export interface RunWorkflowResponse {
  elapsed_seconds?: number | null
  error?: string | null
  status: string
  steps?: number | null
  steps_executed: number
  total_steps?: number | null
  workflow: Record<string, unknown>
}

export interface SendMessageRequest {
  async_execution?: boolean
  instruction: string
  max_steps?: number
}

export interface SessionDetailResponse {
  backend: "os" | "cdp"
  mode: ExecutionMode
  pending_approval?: Record<string, unknown> | null
  permission_mode: PermissionMode
  recorded_steps?: Record<string, unknown>[]
  session_id: string
  state: string
  target: SessionTargetModel
  targets: TargetModel[]
  title: string
  total_steps: number
  turn_count: number
}

export interface SessionHistoryResponse {
  events: Record<string, unknown>[]
  recorded_steps: Record<string, unknown>[]
  session_id: string
  total_steps: number
  turn_count: number
}

export interface SessionSummaryResponse {
  created_at: number
  mode: ExecutionMode
  permission_mode: PermissionMode
  session_id: string
  state: string
  target_id: string
  target_title: string
  title: string
  total_steps: number
  turn_count: number
}

export interface SessionTargetModel {
  rect: RectModel
  target_id: string
  target_type: "display" | "window" | "region" | "cdp" | string
  title: string
}

export interface StatusMessageResponse {
  message: string
  status: string
}

export interface SubmitApprovalRequest {
  approved: boolean
  reason?: string | null
}

export interface SwitchTargetRequest {
  cdp_endpoint?: string
  cdp_ws_url?: string | null
  region?: RegionSpec | null
  replace_targets?: boolean
  target_id?: string | null
  target_ids?: string[] | null
  title?: string | null
}

export interface SwitchTargetResponse {
  backend: "os" | "cdp"
  context_preserved: boolean
  status: string
  target: TargetModel
  targets: TargetModel[]
  turn_count: number
}

export interface TargetAtPointResponse {
  target?: TargetModel | null
}

export interface TargetModel {
  is_minimized?: boolean
  native_handle?: number
  pid?: number | null
  process_name?: string
  rect: RectModel
  target_id: string
  target_type: "display" | "window" | "region" | "cdp" | string
  title: string
}

export interface TurnResult {
  completed: boolean
  error?: string | null
  response: string
  steps_executed: number
  success: boolean
}

export interface UpdateConfigRequest {
  api_key?: string | null
  base_url?: string | null
  default_mode?: string | null
  default_permission?: string | null
  default_permission_mode?: string | null
  model_name?: string | null
  summon_hotkey?: string | null
}

export interface UpdatePermissionRequest {
  mode: PermissionMode
}

export interface UpdateSessionRequest {
  title?: string | null
}

export interface UpdateSessionResponse {
  session_id: string
  status: string
  title: string
}

export interface ValidationError {
  ctx?: Record<string, unknown>
  input?: unknown
  loc: Array<string | number>
  msg: string
  type: string
}

export interface WebUIStatusResponse {
  asset_count: number
  has_index: boolean
  installed: boolean
  is_embedded: boolean
  path?: string | null
  source?: string | null
  version?: string | null
}
