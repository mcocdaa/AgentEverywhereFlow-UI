import { useCallback, useEffect, useRef, useState } from 'react'
import {
  EMPTY_STREAMING,
  createInitialStreamState,
  mergeHistoryEvents,
  reduceSessionEvent,
  type ActionMarker,
  type PendingApproval,
  type PermissionMode,
  type SessionDetail,
  type SessionEvent,
  type SessionStreamState,
} from '@aeflow/client'
import { api } from '../api/client'

export type ConnectionStatus = 'connected' | 'connecting' | 'disconnected'

export function useSessionSocket(
  sessionId: string | null,
  onNewActionMarker?: (marker: ActionMarker) => void,
  onScreenshotRefresh?: () => void,
  onSessionUpdated?: (detail: SessionDetail) => void,
) {
  const [status, setStatus] = useState<ConnectionStatus>('disconnected')
  const [streamState, setStreamState] = useState<SessionStreamState>(createInitialStreamState)

  const streamStateRef = useRef<SessionStreamState>(streamState)
  const socketRef = useRef<WebSocket | null>(null)
  const boundSessionIdRef = useRef<string | null>(null)
  const reconnectTimeoutRef = useRef<number | null>(null)
  const activeSessionIdRef = useRef<string | null>(sessionId)

  useEffect(() => {
    streamStateRef.current = streamState
  }, [streamState])

  useEffect(() => {
    activeSessionIdRef.current = sessionId
  }, [sessionId])

  const updateStreamState = useCallback(
    (updater: (prev: SessionStreamState) => SessionStreamState) => {
      setStreamState((prev) => {
        const next = updater(prev)
        streamStateRef.current = next
        return next
      })
    },
    [],
  )

  // Load session history and reset state when session changes
  useEffect(() => {
    const reset = createInitialStreamState()
    streamStateRef.current = reset
    setStreamState(reset)

    if (!sessionId) return

    let cancelled = false
    api
      .getSessionHistory(sessionId)
      .then((history) => {
        if (cancelled) return
        if (history && Array.isArray(history.events)) {
          updateStreamState((prev) => ({
            ...prev,
            events: mergeHistoryEvents(history.events, prev.events),
            currentTurn: history.turn_count
              ? Math.max(prev.currentTurn, history.turn_count)
              : prev.currentTurn,
            currentStep: history.total_steps
              ? Math.max(prev.currentStep, history.total_steps)
              : prev.currentStep,
          }))
        }
      })
      .catch((err) => {
        console.warn(`Failed to fetch history for session '${sessionId}':`, err)
      })

    return () => {
      cancelled = true
    }
  }, [sessionId, updateStreamState])

  useEffect(() => {
    let isCleanedUp = false
    const currentTargetSessionId = sessionId

    const closeSocket = () => {
      if (!socketRef.current) return
      const ws = socketRef.current
      ws.onopen = null
      ws.onmessage = null
      ws.onerror = null
      ws.onclose = null
      try {
        ws.close()
      } catch {
        // ignore close errors
      }
      socketRef.current = null
      boundSessionIdRef.current = null
    }

    if (!currentTargetSessionId) {
      closeSocket()
      setStatus('disconnected')
      return
    }

    const connect = () => {
      if (isCleanedUp || activeSessionIdRef.current !== currentTargetSessionId) return

      closeSocket()
      setStatus('connecting')
      const wsUrl = api.getWebSocketUrl(currentTargetSessionId)
      const ws = new WebSocket(wsUrl)
      socketRef.current = ws
      boundSessionIdRef.current = currentTargetSessionId

      ws.onopen = () => {
        if (isCleanedUp || activeSessionIdRef.current !== currentTargetSessionId) return
        setStatus('connected')
      }

      ws.onmessage = (event) => {
        if (isCleanedUp || activeSessionIdRef.current !== currentTargetSessionId) return
        try {
          const ev: SessionEvent = JSON.parse(event.data)

          if (ev.session_id && ev.session_id !== currentTargetSessionId) {
            console.warn(
              `[AEFlow WS] Dropping event for mismatched session: ${ev.session_id} (active: ${currentTargetSessionId})`,
            )
            return
          }

          const { state: nextState, effects } = reduceSessionEvent(
            streamStateRef.current,
            ev,
            currentTargetSessionId,
          )
          streamStateRef.current = nextState
          setStreamState(nextState)

          for (const marker of effects.actionMarkers) {
            onNewActionMarker?.(marker)
          }
          if (effects.refreshScreenshot) {
            onScreenshotRefresh?.()
          }
          if (effects.refreshSessionDetail) {
            api
              .getSession(currentTargetSessionId)
              .then((detail) => {
                if (isCleanedUp || activeSessionIdRef.current !== currentTargetSessionId) return
                updateStreamState((prev) => ({
                  ...prev,
                  currentTurn: detail.turn_count,
                  currentStep: detail.total_steps,
                }))
                onSessionUpdated?.(detail)
              })
              .catch((err) => {
                console.warn('Failed to refresh session metadata:', err)
              })
          }
        } catch (e) {
          console.error('Failed to parse WebSocket message:', e)
        }
      }

      ws.onclose = (event: CloseEvent) => {
        if (isCleanedUp || activeSessionIdRef.current !== currentTargetSessionId) return
        setStatus('disconnected')

        if (event.code === 1008 || event.code === 4404) {
          console.warn(
            `[AEFlow WS] Session '${currentTargetSessionId}' was closed by server (code ${event.code}): ${event.reason || 'session not found'}. Stopping reconnect loop.`,
          )
          return
        }

        reconnectTimeoutRef.current = window.setTimeout(() => {
          if (!isCleanedUp && activeSessionIdRef.current === currentTargetSessionId) {
            connect()
          }
        }, 3000)
      }

      ws.onerror = (err) => {
        if (isCleanedUp || activeSessionIdRef.current !== currentTargetSessionId) return
        console.warn(`[AEFlow WS] WebSocket error on session '${currentTargetSessionId}':`, err)
        ws.close()
      }
    }

    connect()

    return () => {
      isCleanedUp = true
      if (reconnectTimeoutRef.current) {
        window.clearTimeout(reconnectTimeoutRef.current)
        reconnectTimeoutRef.current = null
      }
      closeSocket()
    }
  }, [sessionId, onNewActionMarker, onScreenshotRefresh, onSessionUpdated, updateStreamState])

  const setPendingApproval = useCallback(
    (approval: PendingApproval | null) => {
      updateStreamState((prev) => ({ ...prev, pendingApproval: approval }))
    },
    [updateStreamState],
  )

  const setIsExecuting = useCallback(
    (executing: boolean) => {
      updateStreamState((prev) => ({ ...prev, isExecuting: executing }))
    },
    [updateStreamState],
  )

  const sendInstruction = useCallback(
    (instruction: string, maxSteps = 50) => {
      const curId = activeSessionIdRef.current
      if (!curId) return

      updateStreamState((prev) => ({
        ...prev,
        streaming: EMPTY_STREAMING,
        isExecuting: true,
      }))

      if (
        socketRef.current &&
        socketRef.current.readyState === WebSocket.OPEN &&
        boundSessionIdRef.current === curId
      ) {
        socketRef.current.send(
          JSON.stringify({
            action: 'message',
            instruction,
            max_steps: maxSteps,
          }),
        )
      } else {
        api
          .sendMessage(curId, { instruction, max_steps: maxSteps, async_execution: true })
          .catch((err) => {
            console.error(
              `Failed to send instruction to session '${curId}' via REST fallback:`,
              err,
            )
            updateStreamState((prev) => ({ ...prev, isExecuting: false }))
          })
      }
    },
    [updateStreamState],
  )

  const submitApproval = useCallback(
    (approved: boolean, reason?: string) => {
      const curId = activeSessionIdRef.current
      if (!curId) return

      if (
        socketRef.current &&
        socketRef.current.readyState === WebSocket.OPEN &&
        boundSessionIdRef.current === curId
      ) {
        socketRef.current.send(
          JSON.stringify({
            action: 'approval',
            approved,
            reason,
          }),
        )
      } else {
        api.submitApproval(curId, { approved, reason }).catch(console.error)
      }
      updateStreamState((prev) => ({ ...prev, pendingApproval: null }))
    },
    [updateStreamState],
  )

  const setPermissionMode = useCallback((mode: PermissionMode) => {
    const curId = activeSessionIdRef.current
    if (!curId) return

    if (
      socketRef.current &&
      socketRef.current.readyState === WebSocket.OPEN &&
      boundSessionIdRef.current === curId
    ) {
      socketRef.current.send(
        JSON.stringify({
          action: 'permission',
          mode,
        }),
      )
    } else {
      api.updatePermission(curId, mode).catch(console.error)
    }
  }, [])

  const abortExecution = useCallback(() => {
    const curId = activeSessionIdRef.current
    if (!curId) return

    if (
      socketRef.current &&
      socketRef.current.readyState === WebSocket.OPEN &&
      boundSessionIdRef.current === curId
    ) {
      socketRef.current.send(JSON.stringify({ action: 'abort' }))
    } else {
      api.abortSession(curId).catch((err) => {
        console.error(`Failed to abort session '${curId}' via REST:`, err)
      })
    }
    updateStreamState((prev) => ({
      ...prev,
      isExecuting: false,
      pendingApproval: null,
      streaming: EMPTY_STREAMING,
    }))
  }, [updateStreamState])

  const clearEvents = useCallback(() => {
    updateStreamState((prev) => ({
      ...prev,
      events: [],
      streaming: EMPTY_STREAMING,
    }))
  }, [updateStreamState])

  return {
    status,
    events: streamState.events,
    streaming: streamState.streaming,
    pendingApproval: streamState.pendingApproval,
    isExecuting: streamState.isExecuting,
    currentTurn: streamState.currentTurn,
    currentStep: streamState.currentStep,
    setPendingApproval,
    setIsExecuting,
    sendInstruction,
    abortExecution,
    submitApproval,
    setPermissionMode,
    clearEvents,
  }
}
