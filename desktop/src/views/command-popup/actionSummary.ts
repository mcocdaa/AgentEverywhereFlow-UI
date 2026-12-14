import type { PendingApproval, SessionEvent } from '../../lib/types'
import type { ActionChipItem, ConversationEntry } from './types'

export function summarizeAction(
  payload: Record<string, unknown>,
): { summary: string; detail: string } {
  // Unwrap Guarded Mode action_proposed envelope: { type: "guarded", payload: { action, ... } }
  const nested =
    payload.payload && typeof payload.payload === 'object'
      ? (payload.payload as Record<string, unknown>)
      : null
  const src = nested ?? payload

  const code = typeof src.code === 'string' ? src.code.trim() : ''
  const action = typeof src.action === 'string' ? src.action : ''
  const toolName = typeof src.tool === 'string' ? src.tool : action
  const rawParams = src.params && typeof src.params === 'object' ? src.params : null
  const restParams =
    !rawParams && nested && action
      ? Object.fromEntries(Object.entries(nested).filter(([k]) => k !== 'action'))
      : null
  const params =
    rawParams ?? (restParams && Object.keys(restParams).length > 0 ? restParams : null)

  if (code) {
    const firstLine = code.split('\n').find((l) => l.trim().length > 0) || code
    return {
      summary: firstLine.length > 42 ? `${firstLine.slice(0, 42)}…` : firstLine,
      detail: code,
    }
  }
  if (toolName) {
    const serialized = params ? JSON.stringify(params) : ''
    return {
      summary: serialized ? `${toolName}(${serialized.slice(0, 30)})` : toolName,
      detail: serialized ? JSON.stringify({ action: toolName, params }, null, 2) : toolName,
    }
  }
  const fallback = JSON.stringify(src)
  return {
    summary: fallback.slice(0, 38),
    detail: JSON.stringify(src, null, 2),
  }
}

export interface PopupEventEffects {
  step?: number
  running?: boolean
  pendingApproval?: PendingApproval | null
  hideBorder?: boolean
}

export function extractPopupEventEffects(ev: SessionEvent): PopupEventEffects {
  const payload = ev.payload || {}
  const step = typeof ev.step === 'number' && ev.step > 0 ? ev.step : undefined

  switch (ev.event_type) {
    case 'approval_required':
      return {
        step,
        pendingApproval: {
          action: String(payload.action ?? payload.action_type ?? 'action'),
          code_snippet:
            typeof payload.code_snippet === 'string' ? payload.code_snippet : undefined,
          description:
            typeof payload.description === 'string'
              ? payload.description
              : typeof payload.context === 'string'
                ? payload.context
                : undefined,
          params:
            payload.params && typeof payload.params === 'object'
              ? (payload.params as Record<string, unknown>)
              : undefined,
        },
      }
    case 'approval_resolved':
      return { step, pendingApproval: null }
    case 'task_completed':
    case 'turn_finished':
    case 'aborted':
    case 'error':
      return {
        step,
        running: false,
        pendingApproval: null,
        hideBorder: true,
      }
    default:
      return { step }
  }
}

export function reducePopupEntries(
  entries: ConversationEntry[],
  assistantId: string,
  ev: SessionEvent,
  now: number = Date.now(),
): ConversationEntry[] {
  const payload = ev.payload || {}

  const mapAssistant = (
    transform: (item: ConversationEntry) => ConversationEntry,
  ): ConversationEntry[] =>
    entries.map((item) => (item.id === assistantId ? transform(item) : item))

  switch (ev.event_type) {
    case 'reasoning_delta': {
      const delta = String(payload.delta ?? payload.text ?? payload.content ?? '')
      if (!delta) return entries
      return mapAssistant((item) => ({
        ...item,
        reasoning: (item.reasoning || '') + delta,
        status: 'streaming',
      }))
    }
    case 'reasoning': {
      const full = String(payload.reasoning ?? payload.text ?? payload.content ?? '')
      if (!full) return entries
      return mapAssistant((item) => ({
        ...item,
        reasoning: full,
        status: 'running',
      }))
    }
    case 'talk_delta':
    case 'content_delta': {
      const delta = String(payload.delta ?? payload.text ?? payload.content ?? '')
      if (!delta) return entries
      return mapAssistant((item) => ({
        ...item,
        text: item.text + delta,
        status: 'streaming',
      }))
    }
    case 'talk':
    case 'message': {
      const msg = String(payload.message ?? payload.text ?? payload.content ?? '')
      if (!msg) return entries
      return mapAssistant((item) => ({
        ...item,
        text: msg,
        status: 'running',
      }))
    }
    case 'action_proposed':
    case 'action_executed': {
      const { summary, detail } = summarizeAction(payload)
      const chip: ActionChipItem = {
        id: `${ev.event_type}-${ev.step}-${now}-${Math.random().toString(36).slice(2, 6)}`,
        step: ev.step,
        summary,
        detail,
        status: ev.event_type === 'action_executed' ? 'executed' : 'proposed',
      }
      return mapAssistant((item) => {
        const existing = item.actions ?? []
        if (
          ev.event_type === 'action_executed' &&
          existing.length > 0 &&
          existing[existing.length - 1].step === ev.step &&
          existing[existing.length - 1].status === 'proposed'
        ) {
          const updated = [...existing]
          updated[updated.length - 1] = {
            ...updated[updated.length - 1],
            status: 'executed',
          }
          return { ...item, actions: updated }
        }
        return { ...item, actions: [...existing, chip] }
      })
    }
    case 'task_completed':
    case 'turn_finished': {
      const finalSummary = String(payload.message ?? payload.summary ?? '').trim()
      return mapAssistant((item) => ({
        ...item,
        text:
          ev.event_type === 'task_completed'
            ? finalSummary || item.text
            : item.text || finalSummary,
        status: 'completed',
      }))
    }
    case 'aborted':
      return mapAssistant((item) => ({ ...item, status: 'aborted' }))
    case 'error': {
      const errText = String(payload.error ?? payload.message ?? 'Unknown error')
      return mapAssistant((item) => ({ ...item, status: 'error', error: errText }))
    }
    default:
      return entries
  }
}
