import type { RefObject } from 'react'
import {
  Check,
  ChevronDown,
  ChevronRight,
  CornerDownRight,
  RotateCcw,
  ShieldAlert,
  X,
} from 'lucide-react'
import type { Translations } from '../../i18n/translations'
import type { DaemonDiscoveryResult, ExecutionMode, PendingApproval } from '../../lib/types'
import type { ConversationEntry } from './types'

interface ConversationStreamProps {
  t: Translations
  entries: ConversationEntry[]
  pendingApproval: PendingApproval | null
  isRunning: boolean
  currentStep: number
  mode: ExecutionMode
  daemon: DaemonDiscoveryResult | null
  expandedChips: Record<string, boolean>
  expandedReasoning: Record<string, boolean>
  scrollHints: { top: boolean; bottom: boolean }
  streamScrollRef: RefObject<HTMLDivElement | null>
  streamEndRef: RefObject<HTMLDivElement | null>
  onScroll: () => void
  onToggleReasoning: (entryId: string) => void
  onToggleChip: (chipId: string) => void
  onApprovalDecision: (approved: boolean) => void
  onNewChat: () => void
}

export function ConversationStream({
  t,
  entries,
  pendingApproval,
  isRunning,
  currentStep,
  mode,
  daemon,
  expandedChips,
  expandedReasoning,
  scrollHints,
  streamScrollRef,
  streamEndRef,
  onScroll,
  onToggleReasoning,
  onToggleChip,
  onApprovalDecision,
  onNewChat,
}: ConversationStreamProps) {
  return (
    <div className="aef-fade-in bg-slate-950/40">
      <div className="relative">
        <div
          aria-hidden="true"
          className={`pointer-events-none absolute inset-x-0 top-0 z-10 h-5 bg-gradient-to-b from-slate-950/85 to-transparent transition-opacity duration-150 ${
            scrollHints.top ? 'opacity-100' : 'opacity-0'
          }`}
        />

        <div
          ref={streamScrollRef}
          onScroll={onScroll}
          className="max-h-[300px] space-y-3 overflow-y-auto px-4 py-3"
        >
          {entries.map((entry) => {
            if (entry.role === 'user') {
              return (
                <div key={entry.id} className="flex justify-end">
                  <div className="max-w-[85%] rounded-2xl rounded-tr-sm border border-indigo-400/25 bg-indigo-500/15 px-3 py-1.5 text-xs leading-relaxed text-indigo-50">
                    {entry.text}
                  </div>
                </div>
              )
            }

            if (entry.role === 'system') {
              const targetTitle = entry.meta?.targetTitle ?? entry.text
              const extraCount = entry.meta?.extraCount ?? 0
              return (
                <div key={entry.id} className="flex items-center gap-2 py-0.5">
                  <span className="h-px flex-1 bg-white/[0.07]" aria-hidden="true" />
                  <div className="inline-flex max-w-[92%] items-center gap-1.5 rounded-full border border-cyan-400/20 bg-cyan-500/[0.08] px-2.5 py-0.5 text-[11px] text-cyan-200/95">
                    <CornerDownRight
                      className="w-3 h-3 text-cyan-300/85 shrink-0"
                      aria-hidden="true"
                    />
                    <span className="truncate">
                      {t.targetSwitchedPrefix}
                      <strong className="font-medium text-cyan-100">{targetTitle}</strong>
                      {extraCount > 0 ? ` +${extraCount}` : ''}
                      {t.targetSwitchedSuffix}
                    </span>
                  </div>
                  <span className="h-px flex-1 bg-white/[0.07]" aria-hidden="true" />
                </div>
              )
            }

            const reasoningOpen = expandedReasoning[entry.id] ?? false

            return (
              <div key={entry.id} className="space-y-2">
                {entry.reasoning && (
                  <div className="rounded-xl border border-white/[0.07] bg-white/[0.025] px-2.5 py-1.5">
                    <button
                      type="button"
                      aria-expanded={reasoningOpen}
                      onClick={() => onToggleReasoning(entry.id)}
                      className="flex w-full items-center gap-1.5 text-left text-[11px] font-medium text-slate-400 hover:text-slate-200"
                    >
                      {reasoningOpen ? (
                        <ChevronDown className="w-3 h-3 shrink-0" aria-hidden="true" />
                      ) : (
                        <ChevronRight className="w-3 h-3 shrink-0" aria-hidden="true" />
                      )}
                      <span className="whitespace-nowrap shrink-0">{t.thinkingLabel}</span>
                      {!reasoningOpen && (
                        <span className="truncate font-normal text-slate-500">
                          — {entry.reasoning}
                        </span>
                      )}
                    </button>
                    {reasoningOpen && (
                      <p className="mt-1.5 whitespace-pre-wrap text-[11px] leading-relaxed text-slate-400">
                        {entry.reasoning}
                      </p>
                    )}
                  </div>
                )}

                {entry.actions && entry.actions.length > 0 && (
                  <div className="flex flex-wrap gap-1.5">
                    {entry.actions.map((chip) => {
                      const open = expandedChips[chip.id] ?? false
                      return (
                        <div key={chip.id} className="max-w-full">
                          <button
                            type="button"
                            aria-expanded={open}
                            onClick={() => onToggleChip(chip.id)}
                            className="aef-smooth-transition inline-flex max-w-full items-center gap-1.5 rounded-lg border border-white/10 bg-slate-900/75 px-2 py-1 font-mono text-[11px] text-slate-300 hover:border-indigo-400/35 hover:text-white"
                          >
                            <span
                              className={`h-1.5 w-1.5 rounded-full shrink-0 ${
                                chip.status === 'executed' ? 'bg-emerald-400' : 'bg-cyan-400'
                              }`}
                              aria-hidden="true"
                            />
                            <span className="text-slate-500 tabular-nums shrink-0">
                              {t.stepPrefix} {chip.step}
                            </span>
                            <span className="truncate">{chip.summary}</span>
                          </button>
                          {open && (
                            <pre className="mt-1 overflow-x-auto rounded-lg border border-white/10 bg-slate-950/90 p-2 font-mono text-[11px] text-cyan-200/90">
                              <code>{chip.detail}</code>
                            </pre>
                          )}
                        </div>
                      )
                    })}
                  </div>
                )}

                {entry.text ? (
                  <p className="whitespace-pre-wrap text-[13px] leading-relaxed text-slate-100">
                    {entry.text}
                  </p>
                ) : entry.status === 'streaming' || entry.status === 'running' ? (
                  <div className="flex items-center gap-2 text-xs text-slate-400">
                    <span className="aef-pulse-dot h-1.5 w-1.5 rounded-full bg-indigo-400" />
                    <span>{t.noOutputYet}</span>
                  </div>
                ) : null}

                {entry.error && (
                  <p
                    role="alert"
                    className="rounded-lg border border-rose-500/25 bg-rose-500/10 px-2.5 py-1.5 text-xs text-rose-200"
                  >
                    {entry.error}
                  </p>
                )}
              </div>
            )
          })}

          {pendingApproval && (
            <div className="aef-fade-in rounded-xl border border-amber-400/30 bg-amber-950/30 p-3">
              <div className="flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5 text-xs font-semibold text-amber-200">
                    <ShieldAlert
                      className="w-3.5 h-3.5 text-amber-400 shrink-0"
                      aria-hidden="true"
                    />
                    <span>{t.approvalRequiredTitle}</span>
                  </div>
                  <p className="mt-1 truncate font-mono text-[11px] text-amber-100/90">
                    {pendingApproval.code_snippet ||
                      pendingApproval.description ||
                      pendingApproval.action}
                  </p>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => onApprovalDecision(false)}
                    className="aef-smooth-transition inline-flex items-center gap-1 rounded-lg border border-white/15 bg-white/5 px-2.5 py-1 text-xs font-medium text-slate-200 hover:border-rose-400/40 hover:bg-rose-500/20 hover:text-rose-100 whitespace-nowrap shrink-0"
                  >
                    <X className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>{t.rejectAction}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onApprovalDecision(true)}
                    className="aef-smooth-transition inline-flex items-center gap-1 rounded-lg bg-emerald-500 px-3 py-1 text-xs font-semibold text-slate-950 hover:bg-emerald-400 whitespace-nowrap shrink-0"
                  >
                    <Check className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>{t.approveAction}</span>
                  </button>
                </div>
              </div>
            </div>
          )}

          <div ref={streamEndRef} />
        </div>

        <div
          aria-hidden="true"
          className={`pointer-events-none absolute inset-x-0 bottom-0 z-10 h-5 bg-gradient-to-t from-slate-950/85 to-transparent transition-opacity duration-150 ${
            scrollHints.bottom ? 'opacity-100' : 'opacity-0'
          }`}
        />
      </div>

      <div className="flex items-center justify-between border-t border-white/[0.06] px-4 py-1.5 text-[11px] text-slate-400">
        <div className="flex items-center gap-2 min-w-0">
          <span
            className={`h-1.5 w-1.5 rounded-full shrink-0 ${
              pendingApproval
                ? 'aef-pulse-dot bg-amber-400'
                : isRunning
                  ? 'aef-pulse-dot bg-emerald-400'
                  : 'bg-slate-500'
            }`}
            aria-hidden="true"
          />
          <span className="truncate tabular-nums">
            {pendingApproval
              ? t.statusWaitingApproval
              : isRunning
                ? `${t.statusRunning} · ${t.stepPrefix} ${currentStep}`
                : daemon?.version === 'preview'
                  ? t.daemonDemoMode
                  : daemon?.mode === 'spawned'
                    ? t.daemonSpawned
                    : t.daemonAttached}
          </span>
          <span className="text-slate-600">·</span>
          <span className="text-slate-500">
            {mode === 'minimal' ? t.modeMinimal : t.modeGuarded}
          </span>
        </div>

        <button
          type="button"
          onClick={onNewChat}
          className="aef-smooth-transition inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 text-slate-400 hover:bg-white/[0.06] hover:text-slate-100 whitespace-nowrap shrink-0"
        >
          <RotateCcw className="w-3 h-3" aria-hidden="true" />
          <span>{t.newChat}</span>
        </button>
      </div>
    </div>
  )
}
