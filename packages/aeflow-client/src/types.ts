import type {
  AppConfigResponse,
  ApprovalStatusResponse,
  CdpTargetModel,
  CreateSessionRequest as OpenApiCreateSessionRequest,
  ExecutionMode,
  ExportSessionResponse,
  HealthResponse,
  PermissionMode,
  PermissionStatusResponse,
  RectModel,
  RegionSpec as OpenApiRegionSpec,
  RunWorkflowRequest as OpenApiRunWorkflowRequest,
  RunWorkflowResponse,
  SendMessageRequest,
  SessionDetailResponse,
  SessionHistoryResponse,
  SessionSummaryResponse,
  SessionTargetModel,
  StatusMessageResponse,
  SubmitApprovalRequest as OpenApiSubmitApprovalRequest,
  SwitchTargetRequest as OpenApiSwitchTargetRequest,
  SwitchTargetResponse as OpenApiSwitchTargetResponse,
  TargetModel,
  UpdateConfigRequest,
  UpdateSessionRequest,
  UpdateSessionResponse,
} from './generated/openapi-types.ts'

export {
  OPENAPI_PATHS,
  OPENAPI_SPEC_VERSION,
  type OpenApiPath,
} from './generated/openapi-types.ts'

export type {
  AppConfigResponse,
  ApprovalStatusResponse,
  ExecutionMode,
  ExportSessionResponse,
  HealthResponse,
  PermissionMode,
  PermissionStatusResponse,
  RunWorkflowResponse,
  SendMessageRequest,
  StatusMessageResponse,
  UpdateSessionRequest,
  UpdateSessionResponse,
}

export type Rect = RectModel
export type TargetType = 'display' | 'window' | 'region' | 'cdp'

export interface TargetInfo
  extends Omit<
    TargetModel,
    'target_type' | 'native_handle' | 'process_name' | 'is_minimized'
  > {
  target_type: TargetType
  native_handle: number
  process_name: string
  is_minimized: boolean
  cdp_ws_url?: string
  url?: string
}

export interface RegionSpec extends Omit<OpenApiRegionSpec, 'title' | 'parent_target_id'> {
  title?: string
  parent_target_id?: string
}

export interface CdpTargetInfo extends Omit<CdpTargetModel, 'title' | 'url'> {
  title: string
  url: string
}

export interface CdpTargetsResponse {
  endpoint: string
  targets: CdpTargetInfo[]
}

export type SessionState =
  | 'idle'
  | 'running'
  | 'waiting_approval'
  | 'waiting_input'
  | 'aborted'
  | 'error'
  | 'closed'

export type ConfigResponse = AppConfigResponse

export interface PatchConfigRequest
  extends Omit<
    UpdateConfigRequest,
    'api_key' | 'model_name' | 'base_url' | 'default_mode' | 'default_permission' | 'summon_hotkey'
  > {
  api_key?: string
  model_name?: string
  base_url?: string
  default_mode?: ExecutionMode
  default_permission?: PermissionMode
  summon_hotkey?: string
}

export type ConfigPatch = PatchConfigRequest

export interface PendingApproval {
  action: string
  params?: Record<string, unknown>
  code_snippet?: string
  context?: string
  requested_at?: number
  action_type?: string
  details?: Record<string, unknown>
  description?: string
}

export interface SessionTargetInfo extends Omit<SessionTargetModel, 'target_type'> {
  target_type?: TargetType
}

export interface SessionSummary extends Omit<SessionSummaryResponse, 'state' | 'created_at' | 'target_title'> {
  target_title?: string
  state: SessionState
  created_at?: number
}

export interface SessionDetail
  extends Omit<
    SessionDetailResponse,
    'state' | 'target' | 'targets' | 'pending_approval' | 'backend' | 'title'
  > {
  backend?: 'os' | 'cdp'
  title?: string
  target: SessionTargetInfo
  targets?: SessionTargetInfo[]
  state: SessionState
  pending_approval: PendingApproval | null
}

export type SessionEventType =
  | 'session_start'
  | 'turn_start'
  | 'observe'
  | 'reasoning'
  | 'reasoning_delta'
  | 'message'
  | 'talk'
  | 'talk_delta'
  | 'content_delta'
  | 'action_proposed'
  | 'approval_required'
  | 'approval_resolved'
  | 'action_executed'
  | 'step_finished'
  | 'turn_finished'
  | 'task_completed'
  | 'aborted'
  | 'error'

export interface SessionEvent {
  session_id: string
  event_type: SessionEventType
  step: number
  payload: Record<string, unknown>
  timestamp: number
}

export interface SessionHistory extends Omit<SessionHistoryResponse, 'events'> {
  events: SessionEvent[]
}

export interface GlobalBusEvent {
  event_type: string
  session_id?: string
  step?: number
  state?: SessionState
  label?: string
  approval?: PendingApproval
  payload?: Record<string, unknown>
}

export interface StreamingTextState {
  reasoning: string
  talk: string
  step: number
}

export interface ActionMarker {
  id: string
  x: number
  y: number
  action: string
  timestamp: number
}

export interface CreateSessionRequest
  extends Omit<
    OpenApiCreateSessionRequest,
    'target_id' | 'target_ids' | 'region' | 'cdp_ws_url' | 'session_id' | 'title' | 'move_to_display'
  > {
  target_id?: string
  target_ids?: string[]
  region?: RegionSpec
  cdp_ws_url?: string
  session_id?: string
  title?: string
  move_to_display?: string
}

export interface SubmitApprovalRequest extends Omit<OpenApiSubmitApprovalRequest, 'reason'> {
  reason?: string
}

export interface SwitchTargetRequest
  extends Omit<
    OpenApiSwitchTargetRequest,
    'target_id' | 'target_ids' | 'region' | 'cdp_ws_url' | 'title'
  > {
  target_id?: string
  target_ids?: string[]
  region?: RegionSpec
  cdp_ws_url?: string
  title?: string
}

export interface SwitchTargetResponse extends Omit<OpenApiSwitchTargetResponse, 'target' | 'targets'> {
  target: SessionTargetInfo
  targets: SessionTargetInfo[]
}

export interface RunWorkflowRequest
  extends Omit<OpenApiRunWorkflowRequest, 'workflow_yaml' | 'session_id' | 'target_id'> {
  workflow_yaml?: string
  session_id?: string
  target_id?: string
}
