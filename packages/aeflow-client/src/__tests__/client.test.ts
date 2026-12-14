import { describe, expect, it, vi } from 'vitest'
import { AEFlowClient, ApiError, OPENAPI_PATHS } from '../index.ts'

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  })
}

describe('AEFlowClient OpenAPI contract & transport', () => {
  it('exposes canonical OpenAPI REST paths synced from backend schema', () => {
    const paths = new Set<string>(OPENAPI_PATHS)
    expect(paths.has('/api/v1/health')).toBe(true)
    expect(paths.has('/api/v1/config')).toBe(true)
    expect(paths.has('/api/v1/targets')).toBe(true)
    expect(paths.has('/api/v1/targets/cdp')).toBe(true)
    expect(paths.has('/api/v1/targets/at-point')).toBe(true)
    expect(paths.has('/api/v1/sessions')).toBe(true)
    expect(paths.has('/api/v1/sessions/{session_id}/export')).toBe(true)
    expect(paths.has('/api/v1/workflows/run')).toBe(true)
  })

  it('fails fast with DAEMON_OFFLINE when requireBaseUrl is enabled and baseUrl is null', async () => {
    const fetchMock = vi.fn()
    const client = new AEFlowClient({
      baseUrl: null,
      requireBaseUrl: true,
      fetchImpl: fetchMock as unknown as typeof fetch,
    })

    expect(client.isConfigured()).toBe(false)
    expect(client.getSessionWebSocketUrl('s1')).toBeNull()
    expect(client.getGlobalEventsWebSocketUrl()).toBeNull()
    expect(client.getTargetThumbnailUrl('display:1')).toBeNull()

    await expect(client.listTargets()).rejects.toMatchObject({
      name: 'ApiError',
      message: 'DAEMON_OFFLINE',
      status: 0,
      code: 'OFFLINE',
    })
    await expect(client.getConfig()).rejects.toBeInstanceOf(ApiError)
    await expect(client.createSession({ target_id: 'display:1' })).rejects.toBeInstanceOf(ApiError)
    expect(fetchMock).not.toHaveBeenCalled()
  })

  it('serializes query parameters, request payloads, and WS URLs accurately', async () => {
    const calls: Array<{ url: string; init?: RequestInit }> = []
    const fetchImpl = (async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = String(input)
      calls.push({ url, init })
      if (url.includes('/api/v1/targets/at-point')) {
        return jsonResponse({
          target: {
            target_id: 'window:0x1',
            target_type: 'window',
            title: 'Chrome',
            native_handle: 1,
            process_name: 'chrome',
            is_minimized: false,
            rect: { x: 0, y: 0, width: 1280, height: 720 },
          },
        })
      }
      if (url.includes('/api/v1/targets/cdp')) {
        return jsonResponse({ endpoint: 'http://127.0.0.1:9222', targets: [] })
      }
      if (url.includes('/api/v1/sessions/s-1/export')) {
        return jsonResponse({
          session_id: 's-1',
          format: 'yaml',
          content: 'name: demo\nsteps: []\n',
          step_count: 0,
          workflow: {},
        })
      }
      return jsonResponse({ status: 'ok', version: '0.2.1rc1', active_sessions: 0 })
    }) as typeof fetch

    const client = new AEFlowClient({
      baseUrl: 'http://127.0.0.1:8000/',
      requireBaseUrl: true,
      fetchImpl,
    })

    const hit = await client.targetAtPoint(100.4, 200.6, 42)
    expect(hit?.target_id).toBe('window:0x1')
    expect(calls[0].url).toBe(
      'http://127.0.0.1:8000/api/v1/targets/at-point?x=100&y=201&exclude_pid=42',
    )

    const cdp = await client.listCdpTargets('http://127.0.0.1:9333')
    expect(cdp.endpoint).toBe('http://127.0.0.1:9222')
    expect(calls[1].url).toBe(
      'http://127.0.0.1:8000/api/v1/targets/cdp?endpoint=http%3A%2F%2F127.0.0.1%3A9333',
    )

    const exported = await client.exportSession('s-1', 'yaml', 'my_flow')
    expect(exported.format).toBe('yaml')
    expect(calls[2].url).toBe(
      'http://127.0.0.1:8000/api/v1/sessions/s-1/export?format=yaml&workflow_name=my_flow',
    )

    expect(client.getSessionWebSocketUrl('s-1')).toBe('ws://127.0.0.1:8000/api/v1/sessions/s-1/ws')
    expect(client.getGlobalEventsWebSocketUrl()).toBe('ws://127.0.0.1:8000/api/v1/events')
  })

  it('surfaces FastAPI error detail inside ApiError', async () => {
    const fetchImpl = (async () =>
      jsonResponse({ detail: 'Session not found' }, 404)) as typeof fetch
    const client = new AEFlowClient({
      baseUrl: 'http://127.0.0.1:8000',
      requireBaseUrl: true,
      fetchImpl,
    })

    await expect(client.getSession('missing')).rejects.toMatchObject({
      name: 'ApiError',
      message: 'Session not found',
      status: 404,
      code: 'HTTP',
    })
  })
})
