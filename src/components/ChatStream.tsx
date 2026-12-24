import React, { useEffect, useRef, useState } from 'react'
import {
  AlertCircle,
  Bot,
  BrainCircuit,
  CheckCircle,
  ChevronDown,
  ChevronRight,
  Code2,
  Play,
  Sparkles,
  Terminal,
  User,
  Zap,
} from 'lucide-react'
import type { SessionEvent, StreamingTextState } from '../api/types'
import { useLanguage } from '../i18n/LanguageContext'
import { formatEventText, formatTargetTitle } from '../i18n/translations'

interface ChatStreamProps {
  sessionId?: string | null
  events: SessionEvent[]
  streaming?: StreamingTextState
  isExecuting: boolean
}

export const ChatStream: React.FC<ChatStreamProps> = ({
  sessionId,
  events,
  streaming,
  isExecuting,
}) => {
  const { t, language } = useLanguage()
  const bottomRef = useRef<HTMLDivElement | null>(null)
  const containerRef = useRef<HTMLDivElement | null>(null)
  const prevSessionIdRef = useRef<string | null>(null)
  const prevEventsLenRef = useRef<number>(0)
  const sessionLoadTimeRef = useRef<number>(0)
  const [autoScroll, setAutoScroll] = useState(true)
  const [expandedThinking, setExpandedThinking] = useState<Record<string, boolean>>({})

  const liveReasoning = streaming?.reasoning || ''
  const liveTalk = streaming?.talk || ''
  const hasLiveStream = Boolean(liveReasoning || liveTalk)

  // Auto-scroll logic: scroll to top on initial session load so the top OPERATOR bubble is never clipped,
  // and only scroll to bottom when new events or live tokens append within the same active session.
  useEffect(() => {
    const el = containerRef.current
    if (!el) return
    const currentSessionId = sessionId ?? events[0]?.session_id ?? null

    if (currentSessionId !== prevSessionIdRef.current) {
      prevSessionIdRef.current = currentSessionId
      prevEventsLenRef.current = events.length
      sessionLoadTimeRef.current = Date.now()
      el.scrollTop = 0
      return
    }

    const prevLen = prevEventsLenRef.current
    prevEventsLenRef.current = events.length

    if (hasLiveStream && autoScroll) {
      el.scrollTop = el.scrollHeight
      return
    }

    if (prevLen === 0 || Date.now() - sessionLoadTimeRef.current < 400) {
      el.scrollTop = 0
      return
    }

    if (events.length > prevLen && autoScroll) {
      el.scrollTo({ top: el.scrollHeight, behavior: 'smooth' })
    }
  }, [sessionId, events, liveReasoning, liveTalk, hasLiveStream, autoScroll])

  const handleScroll = () => {
    if (!containerRef.current) return
    const { scrollTop, scrollHeight, clientHeight } = containerRef.current
    const atBottom = scrollHeight - scrollTop - clientHeight < 40
    setAutoScroll(atBottom)
  }

  const toggleThinking = (key: string) => {
    setExpandedThinking((prev) => ({ ...prev, [key]: !prev[key] }))
  }

  const renderToolCallBadge = (line: string, idx: number) => {
    const clean = line.replace(/^⚡\s*/, '').replace(/^\[Tool Call\]\s*/, '').trim()
    const [callPart, targetPart] = clean.split('──▶')

    return (
      <div
        key={idx}
        className="flex flex-wrap items-center gap-2 py-1 px-2.5 bg-slate-950/80 rounded-lg border border-slate-800 text-[11px] font-mono shadow-sm"
      >
        <span className="px-1.5 py-0.5 rounded text-[10px] font-bold bg-amber-500/15 text-amber-300 border border-amber-500/30 flex items-center gap-1 whitespace-nowrap shrink-0">
          <Zap className="w-2.5 h-2.5 fill-amber-300 text-amber-300 shrink-0" />
          {t('stream.toolCall')}
        </span>
        <span className="text-cyan-300 font-semibold whitespace-nowrap">{callPart?.trim()}</span>
        {targetPart && (
          <span className="text-emerald-400 text-[10px] bg-emerald-500/10 px-1.5 py-0.5 rounded border border-emerald-500/20 whitespace-nowrap shrink-0">
            ▶ {formatEventText(targetPart.trim(), language)}
          </span>
        )}
      </div>
    )
  }

  return (
    <div
      ref={containerRef}
      onScroll={handleScroll}
      className="flex-1 overflow-y-auto pt-2.5 lg:pt-3.5 pb-2.5 lg:pb-3 px-3 lg:px-4 space-y-1.5 lg:space-y-2 font-sans text-xs select-text"
    >
      {events.length === 0 && !hasLiveStream ? (
        <div className="h-full flex flex-col items-center justify-center text-center p-8 space-y-3">
          <div className="w-12 h-12 rounded-2xl bg-indigo-500/10 text-indigo-400 flex items-center justify-center border border-indigo-500/20">
            <Bot className="w-6 h-6" />
          </div>
          <div>
            <p className="text-sm font-semibold text-slate-200">{t('stream.sessionReady')}</p>
            <p className="text-xs text-slate-400 max-w-sm mt-1">
              {t('stream.sessionReadyDesc')}
            </p>
          </div>
        </div>
      ) : (
        events.map((ev, index) => {
          const key = `${ev.timestamp}-${index}`

          switch (ev.event_type) {
            case 'turn_start': {
              const instruction = formatEventText(ev.payload.instruction as string, language)
              const targetTitle = formatTargetTitle((ev.payload.target_title as string) || '', language)
              return (
                <div key={key} className="flex gap-2.5 lg:gap-3 justify-end items-start animate-in fade-in duration-150">
                  <div className="bg-indigo-600 text-white rounded-2xl rounded-tr-sm px-3 lg:px-3.5 py-1.5 lg:py-2 max-w-[88%] shadow-md">
                    <div className="flex items-center justify-between gap-2 mb-0.5">
                      <span className="text-[10px] font-semibold text-indigo-200 whitespace-nowrap shrink-0">{t('stream.operator')}</span>
                      {targetTitle && (
                        <span className="text-[9px] font-medium bg-indigo-950/60 text-indigo-200 px-1.5 py-0.5 rounded border border-indigo-400/30 truncate max-w-[160px] whitespace-nowrap shrink-0">
                          {targetTitle}
                        </span>
                      )}
                    </div>
                    <div className="text-[11px] lg:text-xs leading-snug whitespace-pre-wrap">{instruction}</div>
                  </div>
                  <div className="w-6 h-6 lg:w-7 lg:h-7 rounded-lg bg-indigo-500 flex items-center justify-center text-white shrink-0 mt-0.5">
                    <User className="w-3.5 h-3.5 lg:w-4 lg:h-4" />
                  </div>
                </div>
              )
            }

            case 'reasoning': {
              const thinking = formatEventText(((ev.payload.thinking || ev.payload.content) as string) || '', language)
              const isExpanded = expandedThinking[key] ?? true
              if (!thinking.trim()) return null

              return (
                <div key={key} className="flex gap-2.5 lg:gap-3 items-start animate-in fade-in duration-150">
                  <div className="w-6 h-6 lg:w-7 lg:h-7 rounded-lg bg-purple-500/20 text-purple-400 flex items-center justify-center shrink-0 border border-purple-500/30 mt-0.5">
                    <BrainCircuit className="w-3.5 h-3.5 lg:w-4 lg:h-4" />
                  </div>
                  <div className="flex-1 min-w-0 bg-slate-900 border border-purple-500/20 rounded-2xl rounded-tl-sm overflow-hidden shadow-sm">
                    <button
                      type="button"
                      onClick={() => toggleThinking(key)}
                      aria-expanded={isExpanded}
                      className="w-full px-2.5 lg:px-3 py-1 lg:py-1.5 bg-purple-950/20 flex items-center justify-between cursor-pointer select-none border-b border-purple-500/10 hover:bg-purple-950/30 transition"
                    >
                      <div className="flex items-center gap-1.5 lg:gap-2 text-purple-300 font-semibold text-[11px] min-w-0">
                        <Sparkles className="w-3.5 h-3.5 text-purple-400 shrink-0" />
                        <span className="truncate">{t('stream.agentReasoning')}</span>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        {ev.step ? (
                          <span className="text-[10px] text-purple-600 dark:text-purple-400/80 font-mono tabular-nums whitespace-nowrap">{t('stream.step')} {ev.step}</span>
                        ) : null}
                        {isExpanded ? (
                          <ChevronDown className="w-3.5 h-3.5 text-purple-400 shrink-0" />
                        ) : (
                          <ChevronRight className="w-3.5 h-3.5 text-purple-400 shrink-0" />
                        )}
                      </div>
                    </button>
                    {isExpanded && (
                      <div className="p-1.5 lg:p-2 text-[10px] lg:text-[11px] text-slate-200 whitespace-pre-wrap leading-snug bg-slate-950/60 font-sans">
                        {thinking}
                      </div>
                    )}
                  </div>
                </div>
              )
            }

            case 'action_proposed': {
              const code = ev.payload.code as string | undefined
              const guardedPayload =
                ev.payload.type === 'guarded' ||
                (ev.payload.payload && typeof ev.payload.payload === 'object')
                  ? (ev.payload.payload as Record<string, unknown> | undefined)
                  : undefined
              const action =
                (guardedPayload?.action as string | undefined) ||
                (ev.payload.action as string | undefined) ||
                'action'
              const params =
                (ev.payload.params as Record<string, unknown> | undefined) ||
                (guardedPayload?.params && typeof guardedPayload.params === 'object'
                  ? (guardedPayload.params as Record<string, unknown>)
                  : guardedPayload
                  ? Object.fromEntries(
                      Object.entries(guardedPayload).filter(([k]) => k !== 'action')
                    )
                  : {})

              return (
                <div key={key} className="flex gap-2.5 lg:gap-3 items-start animate-in fade-in duration-150">
                  <div className="w-6 h-6 lg:w-7 lg:h-7 rounded-lg bg-amber-500/20 text-amber-400 flex items-center justify-center shrink-0 border border-amber-500/30 mt-0.5">
                    <Code2 className="w-3.5 h-3.5 lg:w-4 lg:h-4" />
                  </div>
                  <div className="flex-1 min-w-0 bg-slate-900 border border-amber-500/30 rounded-2xl rounded-tl-sm overflow-hidden shadow-sm">
                    <div className="px-2.5 lg:px-3 py-1 lg:py-1.5 bg-amber-950/20 flex items-center justify-between gap-2 border-b border-amber-500/20">
                      <div className="flex items-center gap-1.5 text-[11px] font-mono text-amber-300 font-semibold min-w-0">
                        <Play className="w-3 h-3 text-amber-400 shrink-0" />
                        <span className="truncate">{code ? t('stream.executingCodeAct') : `${t('stream.action')}: ${action}`}</span>
                      </div>
                      <span className="text-[10px] text-amber-600 dark:text-amber-400/80 font-mono tabular-nums whitespace-nowrap shrink-0">{t('stream.step')} {ev.step}</span>
                    </div>

                    <div className="p-2 lg:p-2.5 bg-slate-950 font-mono text-[10px] lg:text-[11px] text-emerald-300 overflow-x-auto leading-snug">
                      {code ? (
                        <pre className="whitespace-pre">{code}</pre>
                      ) : (
                        <pre className="whitespace-pre">
                          {action}({JSON.stringify(params, null, 2)})
                        </pre>
                      )}
                    </div>
                  </div>
                </div>
              )
            }

            case 'action_executed': {
              const success = ev.payload.success as boolean
              const output = ev.payload.output as string | undefined
              const error = ev.payload.error as string | undefined
              const rejected = ev.payload.rejected as boolean | undefined
              const rawToolCalls = (ev.payload.tool_calls as string[] | undefined) || []

              // Also check if output itself contains tool calls
              const toolCalls = [...rawToolCalls]
              let remainingOutput = output || ''
              if (!rawToolCalls.length && output && output.includes('[Tool Call]')) {
                const lines = output.split('\n')
                const tcLines: string[] = []
                const otherLines: string[] = []
                for (const l of lines) {
                  if (l.includes('[Tool Call]')) {
                    tcLines.push(l)
                  } else {
                    otherLines.push(l)
                  }
                }
                toolCalls.push(...tcLines)
                remainingOutput = otherLines.join('\n').trim()
              }

              return (
                <div key={key} className="flex gap-3 items-start ml-6 animate-in fade-in duration-150">
                  <div className="w-6 h-6 rounded-lg bg-slate-800 flex items-center justify-center shrink-0 mt-0.5">
                    {rejected ? (
                      <AlertCircle className="w-4 h-4 text-amber-400" />
                    ) : success ? (
                      <CheckCircle className="w-4 h-4 text-emerald-400" />
                    ) : (
                      <AlertCircle className="w-4 h-4 text-rose-400" />
                    )}
                  </div>
                  <div className="flex-1 min-w-0 space-y-1.5">
                    <div className="flex items-center gap-2">
                      <span
                        className={`font-semibold text-xs whitespace-nowrap ${
                          rejected
                            ? 'text-amber-400'
                            : success
                            ? 'text-emerald-400'
                            : 'text-rose-400'
                        }`}
                      >
                        {rejected
                          ? t('stream.actionRejected')
                          : success
                          ? t('stream.actionsSuccess')
                          : t('stream.executionFailed')}
                      </span>
                      {ev.step ? (
                        <span className="text-[10px] text-slate-500 font-mono tabular-nums whitespace-nowrap shrink-0">{t('stream.step')} {ev.step}</span>
                      ) : null}
                    </div>

                    {/* Rich CLI-style Tool Call Items */}
                    {toolCalls.length > 0 && (
                      <div className="space-y-1 pt-0.5">
                        {toolCalls.map((tc, idx) => renderToolCallBadge(tc, idx))}
                      </div>
                    )}

                    {/* Standard text output if present */}
                    {remainingOutput && remainingOutput.trim() && (
                      <div className="font-mono text-[10px] text-slate-300 bg-slate-950 p-2 rounded-lg border border-slate-800 whitespace-pre-wrap leading-snug">
                        <div className="text-[9px] text-slate-500 font-bold mb-0.5">{t('stream.stdout')}</div>
                        {formatEventText(remainingOutput, language)}
                      </div>
                    )}

                    {error && (
                      <div className="font-mono text-[10px] text-rose-300 bg-rose-950/40 p-2 rounded-lg border border-rose-500/30 whitespace-pre-wrap leading-snug">
                        <div className="text-[9px] text-rose-400 font-bold mb-0.5">{t('stream.errorTrace')}</div>
                        {formatEventText(error, language)}
                      </div>
                    )}
                  </div>
                </div>
              )
            }

            case 'talk':
            case 'message': {
              const text = formatEventText(
                ((ev.payload.text || ev.payload.message || ev.payload.content) as string) || '',
                language
              )
              if (!text.trim()) return null

              return (
                <div key={key} className="flex gap-3 items-start animate-in fade-in duration-150">
                  <div className="w-7 h-7 rounded-lg bg-indigo-500/20 text-indigo-400 flex items-center justify-center shrink-0 border border-indigo-500/30 mt-0.5">
                    <Bot className="w-4 h-4" />
                  </div>
                  <div className="flex-1 bg-slate-900 border border-indigo-500/20 rounded-2xl rounded-tl-sm p-3.5 shadow-sm">
                    <div className="flex items-center justify-between gap-2 mb-1.5">
                      <span className="text-[10px] font-semibold text-indigo-300">
                        {t('stream.agent')}
                      </span>
                      {ev.step ? (
                        <span className="text-[10px] text-slate-500 font-mono tabular-nums">
                          {t('stream.step')} {ev.step}
                        </span>
                      ) : null}
                    </div>
                    <div className="text-xs text-slate-200 leading-relaxed whitespace-pre-wrap font-sans">
                      {text}
                    </div>
                  </div>
                </div>
              )
            }

            case 'task_completed': {
              if (ev.payload.conversational) {
                // Conversational turns are rendered via 'message' bubbles
                return null
              }
              const summary = formatEventText(ev.payload.summary as string, language)
              return (
                <div key={key} className="flex gap-3 items-start animate-in fade-in duration-150">
                  <div className="w-7 h-7 rounded-lg bg-emerald-500/20 text-emerald-400 flex items-center justify-center shrink-0 border border-emerald-500/30 mt-0.5">
                    <CheckCircle className="w-4 h-4" />
                  </div>
                  <div className="flex-1 bg-emerald-950/30 border border-emerald-500/40 rounded-2xl rounded-tl-sm p-2.5 shadow-sm">
                    <div className="text-[11px] font-bold text-emerald-300 mb-0.5 flex items-center gap-1.5">
                      <span>{t('stream.taskCompleted')}</span>
                    </div>
                    <div className="text-xs text-slate-200 leading-snug whitespace-pre-wrap">
                      {summary || t('stream.goalReached')}
                    </div>
                  </div>
                </div>
              )
            }

            case 'aborted': {
              const msg = formatEventText(
                (ev.payload.message as string) || t('stream.abortedDefault'),
                language
              )
              return (
                <div key={key} className="flex gap-3 items-start animate-in fade-in duration-150">
                  <div className="w-7 h-7 rounded-lg bg-rose-500/20 text-rose-400 flex items-center justify-center shrink-0 border border-rose-500/30 mt-0.5">
                    <AlertCircle className="w-4 h-4" />
                  </div>
                  <div className="flex-1 bg-rose-950/30 border border-rose-500/40 rounded-2xl rounded-tl-sm p-3.5 shadow-sm">
                    <div className="text-[11px] font-bold text-rose-300 mb-1 flex items-center gap-1.5">
                      <span>{t('stream.executionAborted')}</span>
                    </div>
                    <div className="text-xs text-rose-200 leading-relaxed whitespace-pre-wrap">
                      {msg} {t('stream.abortedDesc')}
                    </div>
                  </div>
                </div>
              )
            }

            case 'error': {
              const errorMsg = formatEventText(ev.payload.error as string, language)
              return (
                <div key={key} className="flex gap-3 items-start animate-in fade-in duration-150">
                  <div className="w-7 h-7 rounded-lg bg-rose-500/20 text-rose-400 flex items-center justify-center shrink-0 border border-rose-500/30 mt-0.5">
                    <AlertCircle className="w-4 h-4" />
                  </div>
                  <div className="flex-1 bg-rose-950/30 border border-rose-500/40 rounded-2xl rounded-tl-sm p-3.5 shadow-sm">
                    <div className="text-[11px] font-bold text-rose-300 mb-1">{t('stream.executionError')}</div>
                    <div className="text-xs text-rose-200 font-mono whitespace-pre-wrap leading-relaxed">
                      {errorMsg}
                    </div>
                  </div>
                </div>
              )
            }

            default:
              return null
          }
        })
      )}

      {/* Live Streaming Reasoning Delta Card */}
      {liveReasoning && (
        <div className="flex gap-2.5 lg:gap-3 items-start animate-in fade-in duration-150">
          <div className="w-6 h-6 lg:w-7 lg:h-7 rounded-lg bg-purple-500/20 text-purple-400 flex items-center justify-center shrink-0 border border-purple-500/30 mt-0.5">
            <BrainCircuit className="w-3.5 h-3.5 lg:w-4 lg:h-4 animate-pulse" aria-hidden="true" />
          </div>
          <div className="flex-1 min-w-0 bg-slate-900 border border-purple-500/30 rounded-2xl rounded-tl-sm overflow-hidden shadow-sm">
            <div className="px-2.5 lg:px-3 py-1 lg:py-1.5 bg-purple-950/25 flex items-center justify-between border-b border-purple-500/15">
              <div className="flex items-center gap-1.5 text-purple-300 font-semibold text-[11px] min-w-0">
                <Sparkles className="w-3.5 h-3.5 text-purple-400 shrink-0" aria-hidden="true" />
                <span className="truncate">{t('stream.agentReasoning')}</span>
              </div>
              <span className="text-[10px] text-purple-300/90 font-mono flex items-center gap-1.5 whitespace-nowrap shrink-0">
                <span className="w-1.5 h-1.5 rounded-full bg-purple-400 animate-pulse" />
                <span>{t('stream.streaming')}</span>
              </span>
            </div>
            <div className="p-2 text-[10px] lg:text-[11px] text-slate-200 whitespace-pre-wrap leading-snug bg-slate-950/60 font-sans">
              {liveReasoning}
              <span className="inline-block w-1.5 h-3.5 ml-0.5 bg-purple-400/80 align-middle animate-pulse" />
            </div>
          </div>
        </div>
      )}

      {/* Live Streaming Talk / Content Delta Bubble */}
      {liveTalk && (
        <div className="flex gap-3 items-start animate-in fade-in duration-150">
          <div className="w-7 h-7 rounded-lg bg-indigo-500/20 text-indigo-400 flex items-center justify-center shrink-0 border border-indigo-500/30 mt-0.5">
            <Bot className="w-4 h-4 animate-pulse" aria-hidden="true" />
          </div>
          <div className="flex-1 bg-slate-900 border border-indigo-500/30 rounded-2xl rounded-tl-sm p-3.5 shadow-sm">
            <div className="flex items-center justify-between gap-2 mb-1.5">
              <span className="text-[10px] font-semibold text-indigo-300">
                {t('stream.agent')}
              </span>
              <span className="text-[10px] text-indigo-300/90 font-mono flex items-center gap-1.5 whitespace-nowrap shrink-0">
                <span className="w-1.5 h-1.5 rounded-full bg-indigo-400 animate-pulse" />
                <span>{t('stream.streaming')}</span>
              </span>
            </div>
            <div className="text-xs text-slate-200 leading-relaxed whitespace-pre-wrap font-sans">
              {liveTalk}
              <span className="inline-block w-1.5 h-3.5 ml-0.5 bg-indigo-400/80 align-middle animate-pulse" />
            </div>
          </div>
        </div>
      )}

      {/* Active Running Pulse Indicator */}
      {isExecuting && !hasLiveStream && (
        <div className="flex items-center gap-2.5 text-xs text-indigo-300 bg-indigo-950/30 border border-indigo-500/30 px-3 py-2 rounded-xl animate-pulse">
          <Terminal className="w-4 h-4 animate-spin text-indigo-400" aria-hidden="true" />
          <span>{t('stream.executing')}</span>
        </div>
      )}

      <div ref={bottomRef} />
    </div>
  )
}
