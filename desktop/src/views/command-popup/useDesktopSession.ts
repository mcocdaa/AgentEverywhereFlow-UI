import { useCallback, useEffect, useRef, useState } from 'react'
import type { Locale, Translations } from '../../i18n/translations'
import { ApiError, desktopApi } from '../../lib/api'
import {
  PREVIEW_TARGETS,
  PREVIEW_TARGET_IDS,
  getPreviewConfig,
  patchPreviewConfig,
} from '../../lib/previewFixture'
import {
  bootstrapViaUv,
  discoverOrStartDaemon,
  hideTargetBorder,
  isTauri,
  onPreviewAction,
  openStudioInBrowser,
  restartDaemon,
  showTargetBorder,
  tauriListen,
} from '../../lib/tauri'
import type {
  ConfigPatch,
  ConfigResponse,
  DaemonDiscoveryResult,
  ExecutionMode,
  PendingApproval,
  PermissionMode,
  PickerSelectionPayload,
  RegionSpec,
  SessionEvent,
  TargetInfo,
} from '../../lib/types'
import { extractPopupEventEffects, reducePopupEntries } from './actionSummary'
import {
  runPreviewApprovalContinuation,
  schedulePreviewSimulation,
} from './previewSimulation'
import type { ConversationEntry } from './types'

interface UseDesktopSessionOptions {
  t: Translations
  locale: Locale
  initialSelection: PickerSelectionPayload | null
  onSelectionChange?: (selection: PickerSelectionPayload) => void
  onFocusComposer: () => void
  onRequireConfigDrawer: (open: boolean) => void
  onResetScrollHints: () => void
}

export function useDesktopSession({
  t,
  locale,
  initialSelection,
  onSelectionChange,
  onFocusComposer,
  onRequireConfigDrawer,
  onResetScrollHints,
}: UseDesktopSessionOptions) {
  const [daemon, setDaemon] = useState<DaemonDiscoveryResult | null>(null)
  const [config, setConfig] = useState<ConfigResponse | null>(null)
  const [bootstrapping, setBootstrapping] = useState(false)
  const [bootstrapLog, setBootstrapLog] = useState<string | null>(null)
  const [bootstrapError, setBootstrapError] = useState<string | null>(null)

  const [selectedTargets, setSelectedTargets] = useState<TargetInfo[]>(() =>
    initialSelection?.targets ?? (isTauri() ? [] : [PREVIEW_TARGETS[1]]),
  )
  const [selectedRegion, setSelectedRegion] = useState<RegionSpec | undefined>(
    initialSelection?.region,
  )
  const [selectedCdpWsUrl, setSelectedCdpWsUrl] = useState<string | undefined>(
    initialSelection?.cdpTarget?.ws_url,
  )

  const [mode, setMode] = useState<ExecutionMode>('minimal')
  const [permissionMode, setPermissionMode] = useState<PermissionMode>('auto')
  const [sessionId, setSessionId] = useState<string | null>(null)
  const [isRunning, setIsRunning] = useState(false)
  const [currentStep, setCurrentStep] = useState(0)
  const [pendingApproval, setPendingApproval] = useState<PendingApproval | null>(null)
  const [entries, setEntries] = useState<ConversationEntry[]>([])

  const wsRef = useRef<WebSocket | null>(null)
  const previewTimersRef = useRef<number[]>([])
  const sessionIdRef = useRef<string | null>(sessionId)
  const isRunningRef = useRef<boolean>(isRunning)
  const pendingSwitchRef = useRef<Promise<void> | null>(null)

  useEffect(() => {
    sessionIdRef.current = sessionId
    isRunningRef.current = isRunning
  }, [sessionId, isRunning])

  const primaryTarget = selectedTargets[0] ?? null

  const hydrateLiveDefaultTarget = useCallback(async () => {
    if (!desktopApi.isLive()) return
    try {
      const liveTargets = await desktopApi.listTargets()
      if (liveTargets.length === 0) return
      const preferred =
        liveTargets.find((item) => item.target_type === 'window' && !item.is_minimized) ??
        liveTargets[0]
      setSelectedTargets((prev) => {
        const isUnsetOrPreview =
          prev.length === 0 || prev.every((item) => PREVIEW_TARGET_IDS.has(item.target_id))
        return isUnsetOrPreview ? [preferred] : prev
      })
    } catch {
      // ignore transient target list failure
    }
  }, [])

  const initDaemon = useCallback(async () => {
    try {
      const info = await discoverOrStartDaemon()
      setDaemon(info)
      desktopApi.setBaseUrl(info.url)

      if (info.mode !== 'missing_backend') {
        if (info.url) void hydrateLiveDefaultTarget()
        try {
          const cfg = desktopApi.isLive()
            ? await desktopApi.getConfig()
            : !isTauri()
              ? getPreviewConfig()
              : null
          if (cfg) {
            setConfig(cfg)
            if (cfg.default_mode) setMode(cfg.default_mode)
            if (cfg.default_permission) setPermissionMode(cfg.default_permission)
            if (cfg.api_key_set === false) onRequireConfigDrawer(true)
          }
        } catch {
          // config endpoint may not exist on older daemons
        }
      }
    } catch {
      setDaemon({
        url: null,
        mode: 'missing_backend',
        install_hint: 'uv tool install agenteverywhereflow',
        has_uv: false,
      })
    }
  }, [hydrateLiveDefaultTarget, onRequireConfigDrawer])

  useEffect(() => {
    void initDaemon()
  }, [initDaemon])

  const applySelection = useCallback(
    (sel: PickerSelectionPayload) => {
      if (sel.targets.length > 0) {
        const primary = sel.targets[0]
        const targetIds =
          sel.targets.length > 1 ? sel.targets.map((item) => item.target_id) : undefined
        const cdpWsUrl = sel.cdpTarget?.ws_url ?? primary.cdp_ws_url

        setSelectedTargets(sel.targets)
        setSelectedRegion(sel.region)
        setSelectedCdpWsUrl(cdpWsUrl)
        onSelectionChange?.(sel)

        const activeSessionId = sessionIdRef.current
        if (activeSessionId && desktopApi.isLive()) {
          const switchPromise = desktopApi
            .switchTarget(activeSessionId, {
              target_id: primary.target_id,
              target_ids: targetIds,
              region: sel.region,
              cdp_ws_url: cdpWsUrl,
              title: primary.title,
              replace_targets: true,
            })
            .then(() => {})
            .catch((err) => {
              const msg = err instanceof Error ? err.message : String(err)
              const isNotFound =
                (err instanceof ApiError && err.status === 404) ||
                msg.includes('404') ||
                msg.toLowerCase().includes('not found')
              if (isNotFound) {
                wsRef.current?.close()
                wsRef.current = null
                sessionIdRef.current = null
                setSessionId(null)
              }
            })
            .finally(() => {
              if (pendingSwitchRef.current === switchPromise) {
                pendingSwitchRef.current = null
              }
            })
          pendingSwitchRef.current = switchPromise
        }

        if (isRunningRef.current && primary.rect.width > 0 && primary.rect.height > 0) {
          void showTargetBorder(
            primary.rect.x,
            primary.rect.y,
            primary.rect.width,
            primary.rect.height,
            primary.title,
          )
        }

        setEntries((prev) => {
          if (prev.length === 0) return prev
          return [
            ...prev,
            {
              id: `sys-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
              role: 'system',
              text: primary.title,
              meta: {
                kind: 'target_switch',
                targetTitle: primary.title,
                targetType: primary.target_type,
                extraCount: sel.targets.length > 1 ? sel.targets.length - 1 : 0,
              },
            },
          ]
        })
      }
      window.setTimeout(onFocusComposer, 40)
    },
    [onFocusComposer, onSelectionChange],
  )

  const applySelectionRef = useRef(applySelection)
  useEffect(() => {
    applySelectionRef.current = applySelection
  }, [applySelection])

  useEffect(() => {
    const cleanups: Array<() => void> = []

    if (isTauri()) {
      void tauriListen<string>('aeflow://target-selected', (jsonStr) => {
        try {
          applySelectionRef.current(JSON.parse(jsonStr) as PickerSelectionPayload)
        } catch {
          // ignore malformed payload
        }
      }).then((fn) => cleanups.push(fn))

      void tauriListen<DaemonDiscoveryResult>('aeflow://daemon-status', (status) => {
        setDaemon(status)
        desktopApi.setBaseUrl(status.url)
        if (status.url) void hydrateLiveDefaultTarget()
      }).then((fn) => cleanups.push(fn))

      void tauriListen<string>('aeflow://bootstrap-log', (line) => {
        setBootstrapLog(line)
      }).then((fn) => cleanups.push(fn))

      void tauriListen<void>('aeflow://command-summoned', () => {
        window.setTimeout(onFocusComposer, 30)
      }).then((fn) => cleanups.push(fn))
    } else {
      cleanups.push(
        onPreviewAction((action) => {
          if (action.type === 'target-selected') {
            applySelectionRef.current(action.payload)
          }
        }),
      )
    }

    return () => cleanups.forEach((fn) => fn())
  }, [hydrateLiveDefaultTarget, onFocusComposer])

  useEffect(() => {
    return () => {
      wsRef.current?.close()
      previewTimersRef.current.forEach((id) => window.clearTimeout(id))
    }
  }, [])

  const applySessionEvent = useCallback((assistantId: string, ev: SessionEvent) => {
    const effects = extractPopupEventEffects(ev)
    if (effects.step !== undefined) setCurrentStep(effects.step)
    if (effects.running !== undefined) setIsRunning(effects.running)
    if (effects.pendingApproval !== undefined) setPendingApproval(effects.pendingApproval)
    if (effects.hideBorder) void hideTargetBorder()
    setEntries((prev) => reducePopupEntries(prev, assistantId, ev))
  }, [])

  const handleTogglePermission = useCallback(
    async (next: PermissionMode) => {
      setPermissionMode(next)
      if (sessionId && desktopApi.isLive()) {
        try {
          await desktopApi.updatePermission(sessionId, next)
        } catch {
          // ignore if session hasn't synced yet
        }
      }
    },
    [sessionId],
  )

  const handleOpenStudio = useCallback(() => {
    void openStudioInBrowser(desktopApi.getStudioUrl(sessionId))
  }, [sessionId])

  const handleNewChat = useCallback(() => {
    previewTimersRef.current.forEach((id) => window.clearTimeout(id))
    previewTimersRef.current = []
    if (isRunningRef.current && sessionIdRef.current && desktopApi.isLive()) {
      void desktopApi.abortSession(sessionIdRef.current).catch(() => {})
    }
    wsRef.current?.close()
    wsRef.current = null
    pendingSwitchRef.current = null
    sessionIdRef.current = null
    setSessionId(null)
    setEntries([])
    setPendingApproval(null)
    setCurrentStep(0)
    setIsRunning(false)
    onResetScrollHints()
    void hideTargetBorder()
    window.setTimeout(onFocusComposer, 20)
  }, [onFocusComposer, onResetScrollHints])

  const handleClearEntries = useCallback(() => {
    setEntries([])
    setPendingApproval(null)
    setCurrentStep(0)
    onResetScrollHints()
    if (sessionId && desktopApi.isLive()) {
      void desktopApi.resetSession(sessionId)
    }
  }, [onResetScrollHints, sessionId])

  const handleRestartDaemon = useCallback(() => {
    void restartDaemon().then((res) => {
      setDaemon(res)
      desktopApi.setBaseUrl(res.url)
    })
  }, [])

  const handleBootstrapUv = useCallback(async () => {
    setBootstrapping(true)
    setBootstrapError(null)
    setBootstrapLog(t.installingViaUv)
    try {
      const res = await bootstrapViaUv()
      if (res.success && res.daemon) {
        setDaemon(res.daemon)
        desktopApi.setBaseUrl(res.daemon.url)
        setBootstrapLog(null)
        if (res.daemon.url) void hydrateLiveDefaultTarget()
      } else {
        setBootstrapError(res.error || t.installFailed)
      }
    } catch (err) {
      setBootstrapError(err instanceof Error ? err.message : t.installFailed)
    } finally {
      setBootstrapping(false)
    }
  }, [hydrateLiveDefaultTarget, t.installFailed, t.installingViaUv])

  const handleSaveConfig = useCallback(
    async (patch: ConfigPatch) => {
      const updated =
        !desktopApi.isLive() && !isTauri()
          ? patchPreviewConfig(patch)
          : await desktopApi.patchConfig(patch)
      setConfig(updated)
      if (updated.api_key_set) {
        window.setTimeout(() => onRequireConfigDrawer(false), 750)
      }
    },
    [onRequireConfigDrawer],
  )

  const submitPrompt = useCallback(
    async (text: string) => {
      const userId = `u-${Date.now()}`
      const assistantId = `a-${Date.now() + 1}`

      setIsRunning(true)
      setCurrentStep(1)
      setPendingApproval(null)
      setEntries((prev) => [
        ...prev,
        { id: userId, role: 'user', text },
        { id: assistantId, role: 'assistant', text: '', status: 'streaming', actions: [] },
      ])

      if (primaryTarget && primaryTarget.rect.width > 0 && primaryTarget.rect.height > 0) {
        void showTargetBorder(
          primaryTarget.rect.x,
          primaryTarget.rect.y,
          primaryTarget.rect.width,
          primaryTarget.rect.height,
          primaryTarget.title,
        )
      }

      if (!desktopApi.isLive()) {
        if (!isTauri()) {
          previewTimersRef.current.forEach((id) => window.clearTimeout(id))
          previewTimersRef.current = schedulePreviewSimulation({
            assistantId,
            promptText: text,
            locale,
            permissionMode,
            targetTitle: primaryTarget?.title,
            onEvent: applySessionEvent,
          })
          return
        }
        applySessionEvent(assistantId, {
          session_id: 'offline',
          event_type: 'error',
          step: 0,
          payload: { error: 'Local AEFlow daemon is offline.' },
          timestamp: Date.now(),
        })
        return
      }

      try {
        if (pendingSwitchRef.current) await pendingSwitchRef.current

        let activeSessionId = sessionIdRef.current
        if (!activeSessionId) {
          const targetIds =
            selectedTargets.length > 1 ? selectedTargets.map((item) => item.target_id) : undefined
          const created = await desktopApi.createSession({
            target_id: primaryTarget?.target_id || 'display:1',
            target_ids: targetIds,
            region: selectedRegion,
            cdp_ws_url: selectedCdpWsUrl,
            mode,
            permission_mode: permissionMode,
          })
          activeSessionId = created.session_id
          sessionIdRef.current = created.session_id
          setSessionId(created.session_id)
        }

        const wsUrl = desktopApi.getSessionWsUrl(activeSessionId)
        if (wsUrl) {
          wsRef.current?.close()
          const ws = new WebSocket(wsUrl)
          wsRef.current = ws
          ws.onopen = () => {
            ws.send(JSON.stringify({ action: 'message', instruction: text, max_steps: 50 }))
          }
          ws.onmessage = (msg) => {
            try {
              applySessionEvent(assistantId, JSON.parse(msg.data) as SessionEvent)
            } catch {
              // ignore non-JSON frames
            }
          }
          ws.onerror = () => {
            void desktopApi.sendMessage(activeSessionId!, text).catch((err) => {
              applySessionEvent(assistantId, {
                session_id: activeSessionId!,
                event_type: 'error',
                step: 0,
                payload: { error: err instanceof Error ? err.message : String(err) },
                timestamp: Date.now(),
              })
            })
          }
        } else {
          await desktopApi.sendMessage(activeSessionId, text)
        }
      } catch (err) {
        applySessionEvent(assistantId, {
          session_id: sessionIdRef.current || 'error',
          event_type: 'error',
          step: 0,
          payload: { error: err instanceof Error ? err.message : String(err) },
          timestamp: Date.now(),
        })
      }
    },
    [
      applySessionEvent,
      locale,
      mode,
      permissionMode,
      primaryTarget,
      selectedCdpWsUrl,
      selectedRegion,
      selectedTargets,
    ],
  )

  const handleStop = useCallback(async () => {
    previewTimersRef.current.forEach((id) => window.clearTimeout(id))
    previewTimersRef.current = []
    if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
      wsRef.current.send(JSON.stringify({ action: 'abort' }))
    } else if (sessionId && desktopApi.isLive()) {
      await desktopApi.abortSession(sessionId).catch(() => {})
    }
    setIsRunning(false)
    setPendingApproval(null)
    void hideTargetBorder()
    setEntries((prev) =>
      prev.map((item, idx) =>
        idx === prev.length - 1 && item.role === 'assistant'
          ? { ...item, status: 'aborted' }
          : item,
      ),
    )
  }, [sessionId])

  const handleApprovalDecision = useCallback(
    async (approved: boolean) => {
      setPendingApproval(null)
      if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
        wsRef.current.send(JSON.stringify({ action: 'approval', approved }))
        return
      }
      if (sessionId && desktopApi.isLive()) {
        await desktopApi.submitApproval(sessionId, approved).catch(() => {})
        return
      }
      if (!isTauri()) {
        const lastAssistant = [...entries].reverse().find((e) => e.role === 'assistant')
        if (!lastAssistant) return
        const timer = runPreviewApprovalContinuation(
          lastAssistant.id,
          approved,
          currentStep,
          locale,
          applySessionEvent,
        )
        if (timer !== null) previewTimersRef.current.push(timer)
      }
    },
    [applySessionEvent, currentStep, entries, locale, sessionId],
  )

  return {
    daemon,
    config,
    bootstrapping,
    bootstrapLog,
    bootstrapError,
    selectedTargets,
    primaryTarget,
    mode,
    setMode,
    permissionMode,
    sessionId,
    isRunning,
    currentStep,
    pendingApproval,
    entries,
    handleTogglePermission,
    handleOpenStudio,
    handleNewChat,
    handleClearEntries,
    handleRestartDaemon,
    handleBootstrapUv,
    handleSaveConfig,
    submitPrompt,
    handleStop,
    handleApprovalDecision,
  }
}
