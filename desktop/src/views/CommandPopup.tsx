import {
  useCallback,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  type FormEvent,
  type KeyboardEvent,
} from 'react'
import { InlineConfigDrawer } from '../components/InlineConfigDrawer'
import type { Locale, Translations } from '../i18n/translations'
import {
  collapseToPill,
  hideCommand,
  isTauri,
  quitApp,
  resizeCommandWindow,
  showPicker,
  startWindowDrag,
} from '../lib/tauri'
import type { PickerSelectionPayload } from '../lib/types'
import { useToolbarRoving } from '../lib/useToolbarRoving'
import { CommandComposer } from './command-popup/CommandComposer'
import { CommandToolbar } from './command-popup/CommandToolbar'
import { ConversationStream } from './command-popup/ConversationStream'
import { MissingBackendBanner } from './command-popup/MissingBackendBanner'
import { SlashCommandMenu } from './command-popup/SlashCommandMenu'
import type { SlashCommandItem } from './command-popup/types'
import { useDesktopSession } from './command-popup/useDesktopSession'

interface CommandPopupProps {
  t: Translations
  locale: Locale
  onToggleLocale: () => void
  simulateMissingBackend?: boolean
  initialSelection?: PickerSelectionPayload | null
  onSelectionChange?: (selection: PickerSelectionPayload) => void
}

export function CommandPopup({
  t,
  locale,
  onToggleLocale,
  simulateMissingBackend = false,
  initialSelection = null,
  onSelectionChange,
}: CommandPopupProps) {
  const [input, setInput] = useState('')
  const [expandedChips, setExpandedChips] = useState<Record<string, boolean>>({})
  const [expandedReasoning, setExpandedReasoning] = useState<Record<string, boolean>>({})
  const [showConfigDrawer, setShowConfigDrawer] = useState(false)
  const [slashIndex, setSlashIndex] = useState(0)
  const [scrollHints, setScrollHints] = useState<{ top: boolean; bottom: boolean }>({
    top: false,
    bottom: false,
  })

  const cardRef = useRef<HTMLDivElement | null>(null)
  const toolbarRef = useRef<HTMLDivElement | null>(null)
  const formRef = useRef<HTMLFormElement | null>(null)
  const textareaRef = useRef<HTMLTextAreaElement | null>(null)
  const streamScrollRef = useRef<HTMLDivElement | null>(null)
  const streamEndRef = useRef<HTMLDivElement | null>(null)

  const inputId = useId()
  useToolbarRoving(toolbarRef)

  const focusComposer = useCallback(() => {
    textareaRef.current?.focus()
  }, [])

  const resetScrollHints = useCallback(() => {
    setScrollHints({ top: false, bottom: false })
  }, [])

  const session = useDesktopSession({
    t,
    locale,
    initialSelection,
    onSelectionChange,
    onFocusComposer: focusComposer,
    onRequireConfigDrawer: setShowConfigDrawer,
    onResetScrollHints: resetScrollHints,
  })

  const updateScrollHints = useCallback(() => {
    const el = streamScrollRef.current
    if (!el) {
      setScrollHints((prev) => (prev.top || prev.bottom ? { top: false, bottom: false } : prev))
      return
    }
    const top = el.scrollTop > 4
    const bottom = el.scrollHeight - el.scrollTop - el.clientHeight > 4
    setScrollHints((prev) => (prev.top === top && prev.bottom === bottom ? prev : { top, bottom }))
  }, [])

  useEffect(() => {
    if (!isTauri() || !cardRef.current) return
    const el = cardRef.current
    const syncHeight = () => {
      const cardHeight = el.getBoundingClientRect().height
      if (cardHeight <= 0) return
      const targetHeight = Math.min(620, Math.max(156, Math.ceil(cardHeight) + 48))
      void resizeCommandWindow(targetHeight)
    }
    syncHeight()
    const observer = new ResizeObserver(syncHeight)
    observer.observe(el)
    return () => observer.disconnect()
  }, [])

  useEffect(() => {
    streamEndRef.current?.scrollIntoView({ behavior: 'auto', block: 'end' })
    const raf = requestAnimationFrame(() => updateScrollHints())
    return () => cancelAnimationFrame(raf)
  }, [
    session.entries,
    session.pendingApproval,
    expandedChips,
    expandedReasoning,
    updateScrollHints,
  ])

  const slashCommands: SlashCommandItem[] = useMemo(
    () => [
      { cmd: '/pick', label: '/pick', desc: t.slashPickDesc },
      {
        cmd: '/mode',
        label: '/mode',
        desc: t.slashModeDesc,
        meta: session.mode === 'minimal' ? t.modeMinimal : t.modeGuarded,
      },
      {
        cmd: '/perm',
        label: '/perm',
        desc: t.slashPermDesc,
        meta: session.permissionMode === 'auto' ? t.permAuto : t.permManual,
      },
      { cmd: '/studio', label: '/studio', desc: t.slashStudioDesc },
      { cmd: '/settings', label: '/settings', desc: t.slashSettingsDesc },
      { cmd: '/new', label: '/new', desc: t.slashNewDesc },
      { cmd: '/clear', label: '/clear', desc: t.slashClearDesc },
    ],
    [t, session.mode, session.permissionMode],
  )

  const trimmedInput = input.trimStart()
  const isSlashOpen = trimmedInput.startsWith('/') && !trimmedInput.includes('\n')
  const filteredSlash = useMemo(() => {
    if (!isSlashOpen) return []
    const q = trimmedInput.toLowerCase()
    return slashCommands.filter((item) => item.cmd.startsWith(q))
  }, [isSlashOpen, trimmedInput, slashCommands])

  useEffect(() => {
    setSlashIndex(0)
  }, [trimmedInput])

  const effectiveMissingBackend =
    simulateMissingBackend || session.daemon?.mode === 'missing_backend'

  const executeSlashCommand = useCallback(
    (cmd: string) => {
      setInput('')
      switch (cmd) {
        case '/pick':
          void showPicker()
          break
        case '/mode':
          session.setMode((prev) => (prev === 'minimal' ? 'guarded' : 'minimal'))
          break
        case '/perm':
          void session.handleTogglePermission(
            session.permissionMode === 'auto' ? 'manual' : 'auto',
          )
          break
        case '/studio':
          session.handleOpenStudio()
          break
        case '/settings':
          setShowConfigDrawer((prev) => !prev)
          break
        case '/new':
          session.handleNewChat()
          return
        case '/clear':
          session.handleClearEntries()
          break
      }
      window.setTimeout(focusComposer, 20)
    },
    [focusComposer, session],
  )

  const handleSubmit = useCallback(
    async (event?: FormEvent) => {
      event?.preventDefault()
      const text = input.trim()
      if (!text || session.isRunning) return

      if (text.startsWith('/')) {
        const match =
          filteredSlash[slashIndex] ?? slashCommands.find((c) => c.cmd === text.toLowerCase())
        if (match) {
          executeSlashCommand(match.cmd)
          return
        }
      }

      if (effectiveMissingBackend) return
      setInput('')
      await session.submitPrompt(text)
    },
    [
      effectiveMissingBackend,
      executeSlashCommand,
      filteredSlash,
      input,
      session,
      slashCommands,
      slashIndex,
    ],
  )

  const handleTextareaKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    if (isSlashOpen && filteredSlash.length > 0) {
      if (event.key === 'ArrowDown') {
        event.preventDefault()
        setSlashIndex((idx) => (idx + 1) % filteredSlash.length)
        return
      }
      if (event.key === 'ArrowUp') {
        event.preventDefault()
        setSlashIndex((idx) => (idx - 1 + filteredSlash.length) % filteredSlash.length)
        return
      }
      if (event.key === 'Tab') {
        event.preventDefault()
        setInput(filteredSlash[slashIndex].cmd)
        return
      }
    }

    if (event.key === 'Escape') {
      event.preventDefault()
      if (isSlashOpen) {
        setInput('')
      } else if (showConfigDrawer) {
        setShowConfigDrawer(false)
      } else {
        void hideCommand()
      }
      return
    }

    if (event.key === 'Enter' && !event.shiftKey) {
      event.preventDefault()
      if (event.nativeEvent.isComposing || event.nativeEvent.keyCode === 229) return
      if (isSlashOpen && filteredSlash.length > 0) {
        executeSlashCommand(filteredSlash[slashIndex].cmd)
        return
      }
      formRef.current?.requestSubmit()
    }
  }

  const targetSummaryText = session.primaryTarget
    ? `${session.primaryTarget.title} · ${Math.round(session.primaryTarget.rect.width)}×${Math.round(session.primaryTarget.rect.height)}`
    : t.pickTargetPrompt

  const hasText = input.trim().length > 0
  const canCollapseToPill = session.isRunning || session.entries.length > 0

  return (
    <div className="flex w-full justify-center px-6 pt-4 pb-8">
      <div
        ref={cardRef}
        className="aef-glass relative flex w-full max-w-[640px] flex-col overflow-hidden rounded-[22px] text-slate-100"
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-10 top-0 z-10 h-px bg-gradient-to-r from-transparent via-indigo-400/55 to-transparent"
        />

        <div className="flex flex-col divide-y divide-white/[0.07]">
          <CommandToolbar
            t={t}
            toolbarRef={toolbarRef}
            primaryTarget={session.primaryTarget}
            selectedCount={session.selectedTargets.length}
            targetSummaryText={targetSummaryText}
            permissionMode={session.permissionMode}
            showConfigDrawer={showConfigDrawer}
            canCollapseToPill={canCollapseToPill}
            onStartDrag={() => void startWindowDrag()}
            onShowPicker={() => void showPicker()}
            onTogglePermission={(next) => void session.handleTogglePermission(next)}
            onOpenStudio={session.handleOpenStudio}
            onToggleConfigDrawer={() => setShowConfigDrawer((prev) => !prev)}
            onToggleLocale={onToggleLocale}
            onCollapseOrHide={() => {
              if (canCollapseToPill) {
                void collapseToPill(
                  session.sessionId || 'preview-session',
                  session.primaryTarget?.title || t.appName,
                )
              } else {
                void hideCommand()
              }
            }}
            onQuit={() => void quitApp()}
          />

          {effectiveMissingBackend && (
            <MissingBackendBanner
              t={t}
              installHint={session.daemon?.install_hint || 'uv tool install agenteverywhereflow'}
              bootstrapping={session.bootstrapping}
              bootstrapLog={session.bootstrapLog}
              bootstrapError={session.bootstrapError}
              onRestart={session.handleRestartDaemon}
              onBootstrap={() => void session.handleBootstrapUv()}
            />
          )}

          {showConfigDrawer && !effectiveMissingBackend && (
            <InlineConfigDrawer
              config={session.config}
              t={t}
              missingKeyBanner={session.config?.api_key_set === false}
              onSave={session.handleSaveConfig}
              onClose={() => setShowConfigDrawer(false)}
            />
          )}

          {session.entries.length > 0 && !effectiveMissingBackend && (
            <ConversationStream
              t={t}
              entries={session.entries}
              pendingApproval={session.pendingApproval}
              isRunning={session.isRunning}
              currentStep={session.currentStep}
              mode={session.mode}
              daemon={session.daemon}
              expandedChips={expandedChips}
              expandedReasoning={expandedReasoning}
              scrollHints={scrollHints}
              streamScrollRef={streamScrollRef}
              streamEndRef={streamEndRef}
              onScroll={updateScrollHints}
              onToggleReasoning={(id) =>
                setExpandedReasoning((prev) => ({ ...prev, [id]: !prev[id] }))
              }
              onToggleChip={(id) =>
                setExpandedChips((prev) => ({ ...prev, [id]: !prev[id] }))
              }
              onApprovalDecision={(approved) => void session.handleApprovalDecision(approved)}
              onNewChat={session.handleNewChat}
            />
          )}

          {isSlashOpen && filteredSlash.length > 0 && (
            <SlashCommandMenu
              t={t}
              items={filteredSlash}
              activeIndex={slashIndex}
              onHoverIndex={setSlashIndex}
              onSelectCommand={executeSlashCommand}
            />
          )}

          <CommandComposer
            t={t}
            inputId={inputId}
            formRef={formRef}
            textareaRef={textareaRef}
            input={input}
            hasText={hasText}
            isRunning={session.isRunning}
            disabled={effectiveMissingBackend}
            onInputChange={setInput}
            onKeyDown={handleTextareaKeyDown}
            onSubmit={(e) => void handleSubmit(e)}
            onStop={() => void session.handleStop()}
          />
        </div>
      </div>
    </div>
  )
}
