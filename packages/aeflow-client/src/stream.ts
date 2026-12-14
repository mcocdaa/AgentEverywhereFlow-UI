import type {
  ActionMarker,
  PendingApproval,
  SessionEvent,
  StreamingTextState,
} from './types.ts'

export const EMPTY_STREAMING: StreamingTextState = {
  reasoning: '',
  talk: '',
  step: 0,
}

export interface SessionStreamState {
  events: SessionEvent[]
  streaming: StreamingTextState
  pendingApproval: PendingApproval | null
  isExecuting: boolean
  currentTurn: number
  currentStep: number
}

export interface SessionEventEffects {
  actionMarkers: ActionMarker[]
  refreshScreenshot: boolean
  refreshSessionDetail: boolean
}

export function createInitialStreamState(): SessionStreamState {
  return {
    events: [],
    streaming: EMPTY_STREAMING,
    pendingApproval: null,
    isExecuting: false,
    currentTurn: 0,
    currentStep: 0,
  }
}

export function isDeltaEvent(eventType: string): boolean {
  return (
    eventType === 'reasoning_delta' ||
    eventType === 'talk_delta' ||
    eventType === 'content_delta'
  )
}

export function extractDeltaChunk(payload: Record<string, unknown> | undefined): string {
  if (!payload) return ''
  const raw = payload.delta ?? payload.text ?? payload.content ?? payload.chunk ?? ''
  return typeof raw === 'string' ? raw : ''
}

export function getEventKey(ev: SessionEvent): string {
  const idDisc =
    (ev.payload?.id as string | undefined) ||
    (ev.payload?.request_id as string | undefined) ||
    JSON.stringify(ev.payload ?? {})
  return `${ev.timestamp}-${ev.event_type}-${ev.step}-${idDisc}`
}

export function mergeHistoryEvents(
  historyEvents: SessionEvent[],
  existingEvents: SessionEvent[],
): SessionEvent[] {
  const durable = historyEvents.filter((e) => !isDeltaEvent(e.event_type))
  if (existingEvents.length === 0) return durable

  const seen = new Set<string>()
  const merged: SessionEvent[] = []
  for (const ev of [...durable, ...existingEvents]) {
    const key = getEventKey(ev)
    if (!seen.has(key)) {
      seen.add(key)
      merged.push(ev)
    }
  }
  merged.sort((a, b) => a.timestamp - b.timestamp)
  return merged
}

export function parsePendingApproval(
  payload: Record<string, unknown>,
  now: number = Date.now(),
): PendingApproval {
  const params = ((payload.details || payload.params || {}) as Record<string, unknown>)
  return {
    action: String(payload.action_type || payload.action || 'unknown'),
    params,
    context: String(payload.description || payload.context || ''),
    description:
      typeof payload.description === 'string'
        ? payload.description
        : typeof payload.context === 'string'
          ? payload.context
          : undefined,
    code_snippet:
      typeof payload.code_snippet === 'string' ? payload.code_snippet : undefined,
    requested_at: now,
  }
}

const CODEACT_COORD_REGEX =
  /\b(click|double_click|right_click|move|drag)\s*\(\s*(?:(?:x|from_x)\s*=\s*)?([0-9]+(?:\.[0-9]+)?)\s*,\s*(?:(?:y|from_y)\s*=\s*)?([0-9]+(?:\.[0-9]+)?)/g

export function extractActionMarkersFromEvent(
  ev: SessionEvent,
  now: number = Date.now(),
): ActionMarker[] {
  const markers: ActionMarker[] = []
  const payload = ev.payload ?? {}
  const innerPayload =
    payload.payload && typeof payload.payload === 'object'
      ? (payload.payload as Record<string, unknown>)
      : undefined
  const action =
    (innerPayload?.action as string | undefined) ||
    (payload.action as string | undefined)
  const params =
    (innerPayload?.params as Record<string, unknown> | undefined) ||
    (payload.params as Record<string, unknown> | undefined) ||
    innerPayload
  const rawX = params?.x ?? params?.from_x
  const rawY = params?.y ?? params?.from_y

  if (action && typeof rawX === 'number' && typeof rawY === 'number') {
    markers.push({
      id: `${now}-${markers.length}-${action}`,
      x: rawX,
      y: rawY,
      action,
      timestamp: now,
    })
  }

  const code = payload.code
  if (typeof code === 'string' && code.trim()) {
    for (const match of code.matchAll(CODEACT_COORD_REGEX)) {
      const matchedAction = match[1]
      const mx = Number(match[2])
      const my = Number(match[3])
      if (!Number.isNaN(mx) && !Number.isNaN(my)) {
        markers.push({
          id: `${now}-${markers.length}-${matchedAction}`,
          x: mx,
          y: my,
          action: matchedAction,
          timestamp: now,
        })
      }
    }
  }

  return markers
}

export function reduceSessionEvent(
  state: SessionStreamState,
  ev: SessionEvent,
  activeSessionId?: string | null,
  now: number = Date.now(),
): { state: SessionStreamState; effects: SessionEventEffects } {
  const effects: SessionEventEffects = {
    actionMarkers: [],
    refreshScreenshot: false,
    refreshSessionDetail: false,
  }

  if (activeSessionId && ev.session_id && ev.session_id !== activeSessionId) {
    return { state, effects }
  }

  const nextStep = ev.step !== undefined ? ev.step : state.currentStep

  if (isDeltaEvent(ev.event_type)) {
    const chunk = extractDeltaChunk(ev.payload)
    if (!chunk) {
      return {
        state: nextStep === state.currentStep ? state : { ...state, currentStep: nextStep },
        effects,
      }
    }
    const streamStep = ev.step ?? state.streaming.step
    const stepChanged = state.streaming.step !== 0 && streamStep !== state.streaming.step
    const baseReasoning = stepChanged ? '' : state.streaming.reasoning
    const baseTalk = stepChanged ? '' : state.streaming.talk

    return {
      state: {
        ...state,
        isExecuting: true,
        currentStep: nextStep,
        streaming:
          ev.event_type === 'reasoning_delta'
            ? { reasoning: baseReasoning + chunk, talk: baseTalk, step: streamStep }
            : { reasoning: baseReasoning, talk: baseTalk + chunk, step: streamStep },
      },
      effects,
    }
  }

  const evKey = getEventKey(ev)
  const hasDuplicate = state.events.some((p) => getEventKey(p) === evKey)
  const nextEvents = hasDuplicate ? state.events : [...state.events, ev]

  let nextStreaming = state.streaming
  let nextApproval = state.pendingApproval
  let nextExecuting = state.isExecuting
  let nextTurn = state.currentTurn

  switch (ev.event_type) {
    case 'turn_start': {
      nextExecuting = true
      nextStreaming = EMPTY_STREAMING
      nextTurn = typeof ev.payload.turn === 'number' ? ev.payload.turn : 1
      break
    }
    case 'observe': {
      effects.refreshScreenshot = true
      break
    }
    case 'reasoning': {
      if (nextStreaming.reasoning) {
        nextStreaming = { ...nextStreaming, reasoning: '' }
      }
      break
    }
    case 'talk':
    case 'message': {
      if (nextStreaming.talk) {
        nextStreaming = { ...nextStreaming, talk: '' }
      }
      break
    }
    case 'action_proposed': {
      nextStreaming = EMPTY_STREAMING
      effects.actionMarkers = extractActionMarkersFromEvent(ev, now)
      break
    }
    case 'action_executed': {
      effects.refreshScreenshot = true
      break
    }
    case 'approval_required': {
      nextApproval = parsePendingApproval(ev.payload ?? {}, now)
      break
    }
    case 'approval_resolved': {
      nextApproval = null
      break
    }
    case 'turn_finished':
    case 'task_completed':
    case 'aborted': {
      nextExecuting = false
      nextApproval = null
      nextStreaming = EMPTY_STREAMING
      effects.refreshScreenshot = true
      effects.refreshSessionDetail = true
      break
    }
    case 'error': {
      nextExecuting = false
      nextApproval = null
      nextStreaming = EMPTY_STREAMING
      const errMsg = String(ev.payload?.error ?? '')
      if (!errMsg.toLowerCase().includes('not found')) {
        effects.refreshScreenshot = true
      }
      break
    }
  }

  return {
    state: {
      events: nextEvents,
      streaming: nextStreaming,
      pendingApproval: nextApproval,
      isExecuting: nextExecuting,
      currentTurn: nextTurn,
      currentStep: nextStep,
    },
    effects,
  }
}
