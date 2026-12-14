import {
  AEFlowClient,
  ApiError,
  type AppConfigResponse,
  type CdpTargetsResponse,
  type CreateSessionRequest,
  type ExportSessionResponse,
  type HealthResponse,
  type PatchConfigRequest,
  type PendingApproval,
  type PermissionMode,
  type RunWorkflowRequest,
  type RunWorkflowResponse,
  type SendMessageRequest,
  type SessionDetail,
  type SessionHistory,
  type SessionSummary,
  type StatusMessageResponse,
  type SubmitApprovalRequest,
  type SwitchTargetRequest,
  type SwitchTargetResponse,
  type TargetInfo,
  type UpdateSessionRequest,
  type UpdateSessionResponse,
} from '@aeflow/client'

export { ApiError }

const DEFAULT_BASE_URL =
  typeof window !== 'undefined' ? '' : 'http://127.0.0.1:8000'

function readStoredBaseUrl(): string {
  if (typeof window === 'undefined') return DEFAULT_BASE_URL
  try {
    return window.localStorage.getItem('aef_api_base') || DEFAULT_BASE_URL
  } catch {
    return DEFAULT_BASE_URL
  }
}

class StudioApiClient {
  private readonly client: AEFlowClient

  constructor() {
    this.client = new AEFlowClient({
      baseUrl: readStoredBaseUrl(),
      requireBaseUrl: false,
    })
  }

  getBaseUrl(): string {
    return this.client.getBaseUrl() ?? ''
  }

  setBaseUrl(url: string): void {
    const normalized = url.replace(/\/$/, '')
    this.client.setBaseUrl(normalized)
    if (typeof window !== 'undefined') {
      try {
        window.localStorage.setItem('aef_api_base', normalized)
      } catch {
        // ignore storage restrictions
      }
    }
  }

  checkHealth(): Promise<HealthResponse> {
    return this.client.checkHealth()
  }

  listTargets(displaysOnly = false, windowsOnly = false): Promise<TargetInfo[]> {
    return this.client.listTargets({ displaysOnly, windowsOnly })
  }

  getTargetThumbnailUrl(targetId: string, width = 360, cacheBust?: number): string {
    return (
      this.client.getTargetThumbnailUrl(targetId, width, { cacheBust }) ?? ''
    )
  }

  listCdpTargets(endpoint?: string): Promise<CdpTargetsResponse> {
    return this.client.listCdpTargets(endpoint)
  }

  getConfig(): Promise<AppConfigResponse> {
    return this.client.getConfig()
  }

  patchConfig(payload: PatchConfigRequest): Promise<AppConfigResponse> {
    return this.client.patchConfig(payload)
  }

  listSessions(): Promise<SessionSummary[]> {
    return this.client.listSessions()
  }

  createSession(req: CreateSessionRequest): Promise<SessionDetail> {
    return this.client.createSession(req)
  }

  getSession(sessionId: string): Promise<SessionDetail> {
    return this.client.getSession(sessionId)
  }

  getSessionHistory(sessionId: string): Promise<SessionHistory> {
    return this.client.getSessionHistory(sessionId)
  }

  sendMessage(sessionId: string, req: SendMessageRequest): Promise<unknown> {
    return this.client.sendMessage(sessionId, req)
  }

  getPendingApproval(sessionId: string): Promise<PendingApproval | null> {
    return this.client.getPendingApproval(sessionId)
  }

  submitApproval(
    sessionId: string,
    req: SubmitApprovalRequest,
  ): Promise<{ status: string; approved: boolean }> {
    return this.client.submitApproval(sessionId, req)
  }

  updatePermission(
    sessionId: string,
    mode: PermissionMode,
  ): Promise<{ status: string; permission_mode: string }> {
    return this.client.updatePermission(sessionId, mode)
  }

  switchTarget(
    sessionId: string,
    targetIdOrReq: string | SwitchTargetRequest,
  ): Promise<SwitchTargetResponse> {
    const payload =
      typeof targetIdOrReq === 'string'
        ? { target_id: targetIdOrReq }
        : targetIdOrReq
    return this.client.switchTarget(sessionId, payload)
  }

  resetSession(sessionId: string): Promise<StatusMessageResponse> {
    return this.client.resetSession(sessionId)
  }

  abortSession(sessionId: string): Promise<StatusMessageResponse> {
    return this.client.abortSession(sessionId)
  }

  updateSession(
    sessionId: string,
    data: UpdateSessionRequest,
  ): Promise<UpdateSessionResponse> {
    return this.client.updateSession(sessionId, data)
  }

  deleteSession(sessionId: string): Promise<StatusMessageResponse> {
    return this.client.deleteSession(sessionId)
  }

  exportSession(
    sessionId: string,
    format: 'python' | 'yaml' | 'markdown',
    workflowName?: string,
  ): Promise<ExportSessionResponse> {
    return this.client.exportSession(sessionId, format, workflowName)
  }

  runWorkflow(params: RunWorkflowRequest): Promise<RunWorkflowResponse> {
    return this.client.runWorkflow(params)
  }

  getScreenshotUrl(sessionId: string): string {
    return this.client.getScreenshotUrl(sessionId)
  }

  getWebSocketUrl(sessionId: string): string {
    return this.client.getSessionWebSocketUrl(sessionId) ?? ''
  }
}

export const api = new StudioApiClient()
