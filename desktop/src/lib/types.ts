export type {
  CdpTargetInfo,
  ConfigPatch,
  ConfigResponse,
  CreateSessionRequest,
  ExecutionMode,
  GlobalBusEvent,
  HealthResponse,
  PendingApproval,
  PermissionMode,
  Rect,
  RegionSpec,
  SessionDetail,
  SessionEvent,
  SessionEventType,
  SessionState,
  SessionTargetInfo,
  SwitchTargetRequest,
  SwitchTargetResponse,
  TargetInfo,
  TargetType,
} from '@aeflow/client'

import type { CdpTargetInfo, RegionSpec, TargetInfo } from '@aeflow/client'

export interface DaemonDiscoveryResult {
  url: string | null
  mode: 'attached' | 'spawned' | 'missing_backend'
  install_hint: string
  has_uv: boolean
  version?: string | null
  message?: string | null
}

export interface BootstrapResult {
  success: boolean
  output: string
  error?: string | null
  daemon?: DaemonDiscoveryResult | null
}

export interface PickerSelectionPayload {
  targets: TargetInfo[]
  region?: RegionSpec
  cdpTarget?: CdpTargetInfo
}

export type DesktopView = 'command' | 'picker' | 'border' | 'pill'
