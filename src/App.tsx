import { useCallback, useEffect, useRef, useState } from 'react'
import { api } from './api/client'
import type {
  ActionMarker,
  AppConfigResponse,
  PermissionMode,
  SessionDetail,
  SessionSummary,
} from './api/types'
import { ApprovalGate } from './components/ApprovalGate'
import { ChatStream } from './components/ChatStream'
import { EndpointModal } from './components/EndpointModal'
import { ExportModal } from './components/ExportModal'
import { Header } from './components/Header'
import { NewSessionModal } from './components/NewSessionModal'
import { PromptInput } from './components/PromptInput'
import { SettingsModal } from './components/SettingsModal'
import { ViewportMonitor } from './components/ViewportMonitor'
import { useSessionSocket } from './hooks/useSessionSocket'
import { useLanguage } from './i18n/LanguageContext'

function readSessionQueryParam(): string | null {
  if (typeof window === 'undefined') return null
  const val = new URLSearchParams(window.location.search).get('session')
  return val && val.trim() ? val.trim() : null
}

function syncSessionQueryParam(sessionId: string | null) {
  if (typeof window === 'undefined') return
  const url = new URL(window.location.href)
  if (sessionId) {
    url.searchParams.set('session', sessionId)
  } else {
    url.searchParams.delete('session')
  }
  const next = `${url.pathname}${url.search}${url.hash}`
  const current = `${window.location.pathname}${window.location.search}${window.location.hash}`
  if (next !== current) {
    window.history.replaceState(null, '', next)
  }
}

export function App() {
  const { t } = useLanguage()
  const [sessions, setSessions] = useState<SessionSummary[]>([])
  const [activeSessionId, setActiveSessionId] = useState<string | null>(() =>
    readSessionQueryParam()
  )
  const [activeSession, setActiveSession] = useState<SessionDetail | null>(null)
  const [backendVersion, setBackendVersion] = useState<string | null>(null)
  const [backendOnline, setBackendOnline] = useState<boolean>(false)
  const [apiKeyUnconfigured, setApiKeyUnconfigured] = useState<boolean>(false)
  const [permissionMode, setPermissionMode] = useState<PermissionMode>('auto')
  const [refreshTrigger, setRefreshTrigger] = useState(0)
  const [actionMarkers, setActionMarkers] = useState<ActionMarker[]>([])
  const [isNewSessionModalOpen, setIsNewSessionModalOpen] = useState(false)
  const [isExportModalOpen, setIsExportModalOpen] = useState(false)
  const [isEndpointModalOpen, setIsEndpointModalOpen] = useState(false)
  const [isSettingsModalOpen, setIsSettingsModalOpen] = useState(false)

  const activeSessionIdRef = useRef<string | null>(activeSessionId)
  const deepLinkPendingRef = useRef<string | null>(readSessionQueryParam())

  useEffect(() => {
    activeSessionIdRef.current = activeSessionId
  }, [activeSessionId])

  // Trigger snapshot refresh
  const triggerScreenshotRefresh = useCallback(() => {
    setRefreshTrigger((prev) => prev + 1)
  }, [])

  // Handle new action marker with auto-removal after 4 seconds
  const handleNewActionMarker = useCallback((marker: ActionMarker) => {
    setActionMarkers((prev) => [...prev, marker])
    window.setTimeout(() => {
      setActionMarkers((prev) => prev.filter((m) => m.id !== marker.id))
    }, 4000)
  }, [])

  // Sync updated session metadata (turn_count, total_steps, target)
  const handleSessionUpdated = useCallback((detail: SessionDetail) => {
    setActiveSession(detail)
    setPermissionMode(detail.permission_mode)
    setSessions((curr) =>
      curr.map((s) =>
        s.session_id === detail.session_id
          ? {
              ...s,
              title: detail.title || s.title,
              target_id: detail.target.target_id,
              target_title: detail.target.title,
              state: detail.state,
              turn_count: detail.turn_count,
              total_steps: detail.total_steps,
              permission_mode: detail.permission_mode,
            }
          : s
      )
    )
  }, [])

  // Hook for WebSocket connection
  const {
    status: connectionStatus,
    events,
    streaming,
    pendingApproval,
    isExecuting,
    setPendingApproval,
    setIsExecuting,
    sendInstruction,
    abortExecution,
    submitApproval,
    setPermissionMode: updateSocketPermission,
    clearEvents,
  } = useSessionSocket(
    activeSessionId,
    handleNewActionMarker,
    triggerScreenshotRefresh,
    handleSessionUpdated
  )

  // Check if backend model API key is configured (non-blocking onboarding hint)
  const refreshConfigStatus = useCallback(async () => {
    try {
      const cfg = await api.getConfig()
      setApiKeyUnconfigured(!cfg.api_key_set)
    } catch {
      // Older backend without /api/v1/config — keep indicator hidden
      setApiKeyUnconfigured(false)
    }
  }, [])

  // Load backend status and sessions
  const refreshSessions = useCallback(async () => {
    try {
      const health = await api.checkHealth()
      setBackendVersion(health.version)
      setBackendOnline(true)

      void refreshConfigStatus()

      const sessionList = await api.listSessions()
      setSessions(sessionList)

      // Honor ?session=<id> deep-link on initial load before falling back to first session
      const requestedDeepLink = deepLinkPendingRef.current
      if (requestedDeepLink) {
        deepLinkPendingRef.current = null
        setActiveSessionId(requestedDeepLink)
        return
      }

      if (sessionList.length > 0 && !activeSessionIdRef.current) {
        setActiveSessionId(sessionList[0].session_id)
      }
    } catch (e) {
      console.warn('Backend not available yet:', e)
      setBackendOnline(false)
      setBackendVersion(null)
    }
  }, [refreshConfigStatus])

  useEffect(() => {
    void refreshSessions()
  }, [refreshSessions])

  // Keep URL ?session=<id> in sync once active session resolves
  useEffect(() => {
    if (activeSession && activeSession.session_id === activeSessionId) {
      syncSessionQueryParam(activeSession.session_id)
    } else if (!activeSessionId) {
      syncSessionQueryParam(null)
    }
  }, [activeSession, activeSessionId])

  // Load active session detail when activeSessionId changes
  useEffect(() => {
    setActionMarkers([])
    if (!activeSessionId) {
      setActiveSession(null)
      return
    }

    let cancelled = false
    api
      .getSession(activeSessionId)
      .then((detail) => {
        if (cancelled) return
        setActiveSession(detail)
        setPermissionMode(detail.permission_mode)
        if (detail.pending_approval) {
          const raw = detail.pending_approval as unknown as Record<string, unknown>
          setPendingApproval({
            action: (raw.action_type || raw.action || 'unknown') as string,
            params: (raw.details || raw.params || {}) as Record<string, unknown>,
            context: (raw.description || raw.context || '') as string,
            code_snippet: raw.code_snippet as string | undefined,
            requested_at: Date.now(),
          })
        } else {
          setPendingApproval(null)
        }
        setIsExecuting(detail.state === 'running' || detail.state === 'waiting_approval')
      })
      .catch((err) => {
        if (cancelled) return
        console.error('Failed to load session details:', err)
        setActiveSession(null)
        setSessions((curr) => {
          const remaining = curr.filter((s) => s.session_id !== activeSessionId)
          if (remaining.length > 0) {
            setActiveSessionId(remaining[0].session_id)
          } else {
            setActiveSessionId(null)
          }
          return remaining
        })
      })

    return () => {
      cancelled = true
    }
  }, [activeSessionId, setPendingApproval, setIsExecuting])

  // Handle session switching
  const handleSelectSession = (id: string) => {
    setActiveSessionId(id)
  }

  // Handle session created from modal
  const handleSessionCreated = async (newId: string) => {
    setActiveSessionId(newId)
    await refreshSessions()
  }

  // Handle switching active bound target for the current session
  const handleSwitchTarget = useCallback(
    async (targetId: string) => {
      if (!activeSessionId) return
      await api.switchTarget(activeSessionId, targetId)
      const detail = await api.getSession(activeSessionId)
      handleSessionUpdated(detail)
      triggerScreenshotRefresh()
    },
    [activeSessionId, handleSessionUpdated, triggerScreenshotRefresh]
  )

  // Handle config saved from SettingsModal
  const handleConfigSaved = useCallback((updated: AppConfigResponse) => {
    setApiKeyUnconfigured(!updated.api_key_set)
  }, [])

  // Handle permission toggle
  const handleTogglePermission = () => {
    if (!activeSessionId) return
    const newMode: PermissionMode = permissionMode === 'auto' ? 'manual' : 'auto'
    setPermissionMode(newMode)
    updateSocketPermission(newMode)
  }

  // Handle reset session history
  const handleResetSession = async () => {
    if (!activeSessionId) return
    if (confirm(t('header.resetConfirm'))) {
      try {
        await api.resetSession(activeSessionId)
        clearEvents()
        triggerScreenshotRefresh()
      } catch (e) {
        console.error('Failed to reset session:', e)
      }
    }
  }

  // Handle session deletion
  const handleDeleteSession = async (id: string) => {
    try {
      await api.deleteSession(id)
      setSessions((curr) => {
        const remaining = curr.filter((s) => s.session_id !== id)
        if (activeSessionId === id) {
          setActiveSessionId(remaining.length > 0 ? remaining[0].session_id : null)
        }
        return remaining
      })
    } catch (e) {
      console.error('Failed to delete session:', e)
    }
  }

  // Handle session title rename
  const handleRenameSession = async (id: string, newTitle: string) => {
    try {
      await api.updateSession(id, { title: newTitle })
      setSessions((curr) =>
        curr.map((s) => (s.session_id === id ? { ...s, title: newTitle } : s))
      )
      if (activeSession && activeSession.session_id === id) {
        setActiveSession({ ...activeSession, title: newTitle })
      }
    } catch (e) {
      console.error('Failed to rename session:', e)
    }
  }

  return (
    <div className="flex flex-col h-screen w-screen bg-slate-950 text-slate-100 overflow-hidden font-sans">
      {/* 1. Header Bar */}
      <Header
        sessions={sessions}
        activeSession={activeSession}
        activeSessionId={activeSessionId}
        backendOnline={backendOnline}
        connectionStatus={connectionStatus}
        backendVersion={backendVersion}
        permissionMode={permissionMode}
        apiKeyUnconfigured={apiKeyUnconfigured}
        onSelectSession={handleSelectSession}
        onOpenNewSessionModal={() => setIsNewSessionModalOpen(true)}
        onTogglePermission={handleTogglePermission}
        onOpenExportModal={() => setIsExportModalOpen(true)}
        onResetSession={handleResetSession}
        onOpenEndpointModal={() => setIsEndpointModalOpen(true)}
        onOpenSettingsModal={() => setIsSettingsModalOpen(true)}
        onDeleteSession={handleDeleteSession}
        onRenameSession={handleRenameSession}
      />

      {/* 2. Main Workspace Layout */}
      <main className="flex-1 grid grid-cols-12 gap-3 lg:gap-4 p-2.5 lg:p-4 overflow-hidden">
        {/* Left: Viewport Monitor (7 columns) */}
        <section className="col-span-12 md:col-span-7 h-full overflow-hidden">
          <ViewportMonitor
            session={activeSession}
            markers={actionMarkers}
            refreshTrigger={refreshTrigger}
            onManualRefresh={triggerScreenshotRefresh}
            onOpenNewSessionModal={() => setIsNewSessionModalOpen(true)}
            onSwitchTarget={handleSwitchTarget}
          />
        </section>

        {/* Right: Interaction Stream & Prompt Input (5 columns) */}
        <section className="col-span-12 md:col-span-5 h-full flex flex-col bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden shadow-xl">
          <div className="h-9 lg:h-11 px-4 bg-slate-950/80 border-b border-slate-800 flex items-center justify-between select-none shrink-0">
            <span className="text-xs font-semibold text-slate-200 whitespace-nowrap">{t('stream.title')}</span>
            {activeSession && (
              <span className="text-[10px] text-indigo-600 dark:text-indigo-400 bg-indigo-500/10 border border-indigo-500/20 px-2 py-0.5 rounded font-mono whitespace-nowrap shrink-0">
                {t('header.mode')}:{' '}
                {activeSession.mode === 'minimal'
                  ? t('newSession.modeMinimalBadge')
                  : activeSession.mode === 'guarded'
                  ? t('newSession.modeGuardedBadge')
                  : activeSession.mode}
              </span>
            )}
          </div>

          {/* Chat Event List */}
          <ChatStream
            sessionId={activeSessionId}
            events={events}
            streaming={streaming}
            isExecuting={isExecuting && !pendingApproval}
          />

          {/* Docked Approval Gate OR Prompt Input Dock */}
          {pendingApproval ? (
            <ApprovalGate
              pending={pendingApproval}
              onApprove={() => submitApproval(true)}
              onReject={(reason) => submitApproval(false, reason)}
            />
          ) : (
            <PromptInput
              disabled={!activeSessionId}
              isExecuting={isExecuting}
              onSubmit={(inst, steps) => sendInstruction(inst, steps)}
              onAbort={abortExecution}
            />
          )}
        </section>
      </main>

      {/* 3. Modals */}
      <NewSessionModal
        isOpen={isNewSessionModalOpen}
        onClose={() => setIsNewSessionModalOpen(false)}
        onSessionCreated={handleSessionCreated}
      />

      <ExportModal
        isOpen={isExportModalOpen}
        session={activeSession}
        events={events}
        onClose={() => setIsExportModalOpen(false)}
      />

      <EndpointModal
        isOpen={isEndpointModalOpen}
        onClose={() => setIsEndpointModalOpen(false)}
        onEndpointChanged={() => void refreshSessions()}
      />

      <SettingsModal
        isOpen={isSettingsModalOpen}
        onClose={() => setIsSettingsModalOpen(false)}
        onConfigSaved={handleConfigSaved}
        onOpenEndpointModal={() => setIsEndpointModalOpen(true)}
      />
    </div>
  )
}

export default App
