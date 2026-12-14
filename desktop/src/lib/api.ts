import {
  AEFlowClient,
  ApiError,
  type CdpTargetInfo,
  type ConfigPatch,
  type ConfigResponse,
  type CreateSessionRequest,
  type HealthResponse,
  type PermissionMode,
  type SessionDetail,
  type SwitchTargetRequest,
  type SwitchTargetResponse,
  type TargetInfo,
} from '@aeflow/client'

export { ApiError }

/**
 * Production desktop daemon API client.
 *
 * Strictly fail-fast: when no daemon URL is bound (`baseUrl === null`), every
 * HTTP method rejects with `ApiError('DAEMON_OFFLINE', 0, 'OFFLINE')` instead
 * of returning fabricated mock targets or fake credentials.
 */
export class DesktopApiClient {
  private readonly client: AEFlowClient

  constructor(fetchImpl?: typeof fetch) {
    this.client = new AEFlowClient({
      baseUrl: null,
      requireBaseUrl: true,
      fetchImpl,
    })
  }

  setBaseUrl(url: string | null): void {
    this.client.setBaseUrl(url)
  }

  getBaseUrl(): string | null {
    return this.client.getBaseUrl()
  }

  isLive(): boolean {
    return this.client.isConfigured()
  }

  checkHealth(): Promise<HealthResponse> {
    return this.client.checkHealth()
  }

  getConfig(): Promise<ConfigResponse> {
    return this.client.getConfig()
  }

  patchConfig(patch: ConfigPatch): Promise<ConfigResponse> {
    return this.client.patchConfig(patch)
  }

  listTargets(): Promise<TargetInfo[]> {
    return this.client.listTargets()
  }

  targetAtPoint(
    x: number,
    y: number,
    excludePid?: number | null,
  ): Promise<TargetInfo | null> {
    return this.client.targetAtPoint(x, y, excludePid)
  }

  getThumbnailUrl(targetId: string, width = 360): string | null {
    return this.client.getTargetThumbnailUrl(targetId, width, { quality: 70 })
  }

  async listCdpTargets(endpoint = 'http://127.0.0.1:9222'): Promise<CdpTargetInfo[]> {
    const res = await this.client.listCdpTargets(endpoint)
    return res.targets
  }

  createSession(req: CreateSessionRequest): Promise<SessionDetail> {
    return this.client.createSession(req)
  }

  switchTarget(
    sessionId: string,
    req: SwitchTargetRequest,
  ): Promise<SwitchTargetResponse> {
    return this.client.switchTarget(sessionId, req)
  }

  async sendMessage(
    sessionId: string,
    instruction: string,
    maxSteps = 50,
  ): Promise<void> {
    await this.client.sendMessage(sessionId, {
      instruction,
      max_steps: maxSteps,
      async_execution: true,
    })
  }

  async submitApproval(
    sessionId: string,
    approved: boolean,
    reason?: string,
  ): Promise<void> {
    await this.client.submitApproval(sessionId, { approved, reason })
  }

  async updatePermission(sessionId: string, mode: PermissionMode): Promise<void> {
    await this.client.updatePermission(sessionId, mode)
  }

  async abortSession(sessionId: string): Promise<void> {
    await this.client.abortSession(sessionId)
  }

  async resetSession(sessionId: string): Promise<void> {
    await this.client.resetSession(sessionId)
  }

  getSessionWsUrl(sessionId: string): string | null {
    return this.client.getSessionWebSocketUrl(sessionId)
  }

  getGlobalEventsWsUrl(): string | null {
    return this.client.getGlobalEventsWebSocketUrl()
  }

  getStudioUrl(sessionId?: string | null): string {
    return this.client.getStudioUrl(sessionId)
  }
}

export const desktopApi = new DesktopApiClient()
