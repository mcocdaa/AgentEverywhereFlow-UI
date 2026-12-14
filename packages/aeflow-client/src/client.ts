import type {
  AppConfigResponse,
  ApprovalStatusResponse,
  CdpTargetInfo,
  CdpTargetsResponse,
  CreateSessionRequest,
  ExportSessionResponse,
  HealthResponse,
  PatchConfigRequest,
  PendingApproval,
  PermissionMode,
  PermissionStatusResponse,
  RunWorkflowRequest,
  RunWorkflowResponse,
  SendMessageRequest,
  SessionDetail,
  SessionHistory,
  SessionSummary,
  StatusMessageResponse,
  SubmitApprovalRequest,
  SwitchTargetRequest,
  SwitchTargetResponse,
  TargetInfo,
  UpdateSessionRequest,
  UpdateSessionResponse,
} from './types.ts'

export type ApiErrorCode = 'OFFLINE' | 'HTTP'

export class ApiError extends Error {
  status: number
  code: ApiErrorCode

  constructor(message: string, status: number, code: ApiErrorCode = 'HTTP') {
    super(message)
    this.name = 'ApiError'
    this.status = status
    this.code = code
  }
}

export interface AEFlowClientOptions {
  /** Initial backend base URL. Empty string means same-origin relative URLs. */
  baseUrl?: string | null
  /** When true (e.g. desktop shell), a null/empty baseUrl fails fast with DAEMON_OFFLINE. */
  requireBaseUrl?: boolean
  /** Custom fetch implementation (useful for unit tests). */
  fetchImpl?: typeof fetch
}

export class AEFlowClient {
  private baseUrl: string | null
  private readonly requireBaseUrl: boolean
  private readonly fetchImpl: typeof fetch

  constructor(options: AEFlowClientOptions = {}) {
    this.requireBaseUrl = options.requireBaseUrl ?? false
    this.baseUrl =
      options.baseUrl === undefined
        ? this.requireBaseUrl
          ? null
          : ''
        : options.baseUrl === null
          ? null
          : options.baseUrl.replace(/\/$/, '')
    this.fetchImpl = options.fetchImpl ?? ((...args) => fetch(...args))
  }

  getBaseUrl(): string | null {
    return this.baseUrl
  }

  setBaseUrl(url: string | null): void {
    this.baseUrl = url === null ? null : url.replace(/\/$/, '')
  }

  isConfigured(): boolean {
    if (this.requireBaseUrl) {
      return Boolean(this.baseUrl)
    }
    return this.baseUrl !== null
  }

  private resolvePrefix(): string {
    if (this.requireBaseUrl && !this.baseUrl) {
      throw new ApiError('DAEMON_OFFLINE', 0, 'OFFLINE')
    }
    return this.baseUrl ?? ''
  }

  private async request<T>(path: string, init: RequestInit = {}): Promise<T> {
    const prefix = this.resolvePrefix()
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
      ...((init.headers as Record<string, string> | undefined) ?? {}),
    }

    const response = await this.fetchImpl(`${prefix}${path}`, { ...init, headers })
    if (!response.ok) {
      let detail = `HTTP ${response.status} ${response.statusText}`.trim()
      try {
        const errJson = (await response.json()) as { detail?: unknown }
        if (errJson.detail !== undefined && errJson.detail !== null) {
          detail =
            typeof errJson.detail === 'string'
              ? errJson.detail
              : JSON.stringify(errJson.detail)
        }
      } catch {
        // retain HTTP status text
      }
      throw new ApiError(detail, response.status, 'HTTP')
    }

    return response.json() as Promise<T>
  }

  async checkHealth(): Promise<HealthResponse> {
    return this.request<HealthResponse>('/api/v1/health')
  }

  async getConfig(): Promise<AppConfigResponse> {
    return this.request<AppConfigResponse>('/api/v1/config')
  }

  async patchConfig(payload: PatchConfigRequest): Promise<AppConfigResponse> {
    return this.request<AppConfigResponse>('/api/v1/config', {
      method: 'PATCH',
      body: JSON.stringify(payload),
    })
  }

  async listTargets(options?: {
    displaysOnly?: boolean
    windowsOnly?: boolean
  }): Promise<TargetInfo[]> {
    const params = new URLSearchParams()
    if (options?.displaysOnly) params.append('displays_only', 'true')
    if (options?.windowsOnly) params.append('windows_only', 'true')
    const qs = params.toString() ? `?${params.toString()}` : ''
    return this.request<TargetInfo[]>(`/api/v1/targets${qs}`)
  }

  async targetAtPoint(
    x: number,
    y: number,
    excludePid?: number | null,
  ): Promise<TargetInfo | null> {
    const params = new URLSearchParams({
      x: String(Math.round(x)),
      y: String(Math.round(y)),
    })
    if (excludePid) {
      params.set('exclude_pid', String(excludePid))
    }
    const res = await this.request<{ target?: TargetInfo | null } | TargetInfo | null>(
      `/api/v1/targets/at-point?${params.toString()}`,
    )
    if (!res) return null
    if ('target' in res) return res.target ?? null
    if ('target_id' in res) return res
    return null
  }

  getTargetThumbnailUrl(
    targetId: string,
    width = 360,
    options?: { quality?: number; cacheBust?: number },
  ): string | null {
    if (this.requireBaseUrl && !this.baseUrl) return null
    const base =
      this.baseUrl || (typeof window !== 'undefined' ? window.location.origin : '')
    const params = new URLSearchParams({ width: String(width) })
    if (options?.quality !== undefined) {
      params.set('quality', String(options.quality))
    }
    if (options?.cacheBust !== undefined) {
      params.set('t', String(options.cacheBust))
    }
    return `${base}/api/v1/targets/${encodeURIComponent(targetId)}/thumbnail?${params.toString()}`
  }

  async listCdpTargets(endpoint?: string): Promise<CdpTargetsResponse> {
    const params = new URLSearchParams()
    if (endpoint && endpoint.trim()) {
      params.append('endpoint', endpoint.trim())
    }
    const qs = params.toString() ? `?${params.toString()}` : ''
    const res = await this.request<CdpTargetsResponse | CdpTargetInfo[]>(
      `/api/v1/targets/cdp${qs}`,
    )
    const fallbackEndpoint = endpoint?.trim() || 'http://127.0.0.1:9222'
    if (Array.isArray(res)) {
      return { endpoint: fallbackEndpoint, targets: res }
    }
    return {
      endpoint: res.endpoint || fallbackEndpoint,
      targets: Array.isArray(res.targets) ? res.targets : [],
    }
  }

  async listSessions(): Promise<SessionSummary[]> {
    return this.request<SessionSummary[]>('/api/v1/sessions')
  }

  async createSession(req: CreateSessionRequest): Promise<SessionDetail> {
    return this.request<SessionDetail>('/api/v1/sessions', {
      method: 'POST',
      body: JSON.stringify(req),
    })
  }

  async getSession(sessionId: string): Promise<SessionDetail> {
    return this.request<SessionDetail>(
      `/api/v1/sessions/${encodeURIComponent(sessionId)}`,
    )
  }

  async getSessionHistory(sessionId: string): Promise<SessionHistory> {
    return this.request<SessionHistory>(
      `/api/v1/sessions/${encodeURIComponent(sessionId)}/history`,
    )
  }

  async sendMessage(sessionId: string, req: SendMessageRequest): Promise<unknown> {
    return this.request(`/api/v1/sessions/${encodeURIComponent(sessionId)}/message`, {
      method: 'POST',
      body: JSON.stringify(req),
    })
  }

  async getPendingApproval(sessionId: string): Promise<PendingApproval | null> {
    return this.request<PendingApproval | null>(
      `/api/v1/sessions/${encodeURIComponent(sessionId)}/approval`,
    )
  }

  async submitApproval(
    sessionId: string,
    req: SubmitApprovalRequest,
  ): Promise<ApprovalStatusResponse> {
    return this.request<ApprovalStatusResponse>(
      `/api/v1/sessions/${encodeURIComponent(sessionId)}/approval`,
      {
        method: 'POST',
        body: JSON.stringify(req),
      },
    )
  }

  async updatePermission(
    sessionId: string,
    mode: PermissionMode,
  ): Promise<PermissionStatusResponse> {
    return this.request<PermissionStatusResponse>(
      `/api/v1/sessions/${encodeURIComponent(sessionId)}/permission`,
      {
        method: 'POST',
        body: JSON.stringify({ mode }),
      },
    )
  }

  async switchTarget(
    sessionId: string,
    req: SwitchTargetRequest,
  ): Promise<SwitchTargetResponse> {
    return this.request<SwitchTargetResponse>(
      `/api/v1/sessions/${encodeURIComponent(sessionId)}/target`,
      {
        method: 'POST',
        body: JSON.stringify(req),
      },
    )
  }

  async resetSession(sessionId: string): Promise<StatusMessageResponse> {
    return this.request<StatusMessageResponse>(
      `/api/v1/sessions/${encodeURIComponent(sessionId)}/reset`,
      { method: 'POST' },
    )
  }

  async abortSession(sessionId: string): Promise<StatusMessageResponse> {
    return this.request<StatusMessageResponse>(
      `/api/v1/sessions/${encodeURIComponent(sessionId)}/abort`,
      { method: 'POST' },
    )
  }

  async updateSession(
    sessionId: string,
    data: UpdateSessionRequest,
  ): Promise<UpdateSessionResponse> {
    return this.request<UpdateSessionResponse>(
      `/api/v1/sessions/${encodeURIComponent(sessionId)}`,
      {
        method: 'PATCH',
        body: JSON.stringify(data),
      },
    )
  }

  async deleteSession(sessionId: string): Promise<StatusMessageResponse> {
    return this.request<StatusMessageResponse>(
      `/api/v1/sessions/${encodeURIComponent(sessionId)}`,
      { method: 'DELETE' },
    )
  }

  async exportSession(
    sessionId: string,
    format: 'python' | 'yaml' | 'markdown',
    workflowName?: string,
  ): Promise<ExportSessionResponse> {
    const params = new URLSearchParams({ format })
    if (workflowName) {
      params.append('workflow_name', workflowName)
    }
    return this.request<ExportSessionResponse>(
      `/api/v1/sessions/${encodeURIComponent(sessionId)}/export?${params.toString()}`,
    )
  }

  async runWorkflow(req: RunWorkflowRequest): Promise<RunWorkflowResponse> {
    return this.request<RunWorkflowResponse>('/api/v1/workflows/run', {
      method: 'POST',
      body: JSON.stringify(req),
    })
  }

  getScreenshotUrl(sessionId: string): string {
    const base =
      this.baseUrl || (typeof window !== 'undefined' ? window.location.origin : '')
    return `${base}/api/v1/sessions/${encodeURIComponent(sessionId)}/screenshot?t=${Date.now()}`
  }

  getSessionWebSocketUrl(sessionId: string): string | null {
    if (this.requireBaseUrl && !this.baseUrl) return null
    const path = `/api/v1/sessions/${encodeURIComponent(sessionId)}/ws`
    if (!this.baseUrl) {
      if (typeof window === 'undefined') return `ws://127.0.0.1:8000${path}`
      const proto = window.location.protocol === 'https:' ? 'wss:' : 'ws:'
      return `${proto}//${window.location.host}${path}`
    }
    const wsBase = this.baseUrl
      .replace(/^http:\/\//, 'ws://')
      .replace(/^https:\/\//, 'wss://')
    return `${wsBase}${path}`
  }

  getGlobalEventsWebSocketUrl(): string | null {
    if (this.requireBaseUrl && !this.baseUrl) return null
    if (!this.baseUrl) {
      if (typeof window === 'undefined') return 'ws://127.0.0.1:8000/api/v1/events'
      const proto = window.location.protocol === 'https:' ? 'wss:' : 'ws:'
      return `${proto}//${window.location.host}/api/v1/events`
    }
    const wsBase = this.baseUrl
      .replace(/^http:\/\//, 'ws://')
      .replace(/^https:\/\//, 'wss://')
    return `${wsBase}/api/v1/events`
  }

  getStudioUrl(sessionId?: string | null): string {
    const base = this.baseUrl || 'http://127.0.0.1:8000'
    return sessionId
      ? `${base}/?session=${encodeURIComponent(sessionId)}`
      : `${base}/`
  }
}
