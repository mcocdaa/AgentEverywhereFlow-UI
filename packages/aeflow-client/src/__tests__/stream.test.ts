import { describe, expect, it } from 'vitest'
import {
  createInitialStreamState,
  extractActionMarkersFromEvent,
  mergeHistoryEvents,
  reduceSessionEvent,
  type SessionEvent,
} from '../index.ts'

function makeEvent(overrides: Partial<SessionEvent>): SessionEvent {
  return {
    session_id: 'sess-1',
    event_type: 'turn_start',
    step: 1,
    payload: {},
    timestamp: 1000,
    ...overrides,
  }
}

describe('SessionStreamState reducer & helpers', () => {
  it('ignores events addressed to a different session', () => {
    const initial = createInitialStreamState()
    const { state } = reduceSessionEvent(
      initial,
      makeEvent({ session_id: 'other-session', event_type: 'turn_start' }),
      'sess-1',
    )
    expect(state).toBe(initial)
  })

  it('accumulates token deltas and resets buffers when step advances without polluting durable events', () => {
    let state = createInitialStreamState()
    state = reduceSessionEvent(
      state,
      makeEvent({ event_type: 'reasoning_delta', step: 1, payload: { delta: 'Look ' } }),
      'sess-1',
    ).state
    state = reduceSessionEvent(
      state,
      makeEvent({ event_type: 'reasoning_delta', step: 1, payload: { delta: 'here' } }),
      'sess-1',
    ).state
    expect(state.events).toHaveLength(0)
    expect(state.isExecuting).toBe(true)
    expect(state.streaming).toEqual({ reasoning: 'Look here', talk: '', step: 1 })

    state = reduceSessionEvent(
      state,
      makeEvent({ event_type: 'talk_delta', step: 2, payload: { delta: 'Done!' } }),
      'sess-1',
    ).state
    expect(state.streaming).toEqual({ reasoning: '', talk: 'Done!', step: 2 })
  })

  it('extracts action markers for both Guarded JSON and CodeAct Python blocks', () => {
    const guardedMarkers = extractActionMarkersFromEvent(
      makeEvent({
        event_type: 'action_proposed',
        payload: { payload: { action: 'click', params: { x: 320, y: 180 } } },
      }),
      5000,
    )
    expect(guardedMarkers).toHaveLength(1)
    expect(guardedMarkers[0]).toMatchObject({ action: 'click', x: 320, y: 180 })

    const codeMarkers = extractActionMarkersFromEvent(
      makeEvent({
        event_type: 'action_proposed',
        payload: {
          code: 'click(120, 45)\ndrag(from_x=10, from_y=20, to_x=80, to_y=90)',
        },
      }),
      6000,
    )
    expect(codeMarkers).toHaveLength(2)
    expect(codeMarkers[0]).toMatchObject({ action: 'click', x: 120, y: 45 })
    expect(codeMarkers[1]).toMatchObject({ action: 'drag', x: 10, y: 20 })
  })

  it('tracks approval_required -> approval_resolved and task_completed refresh effects', () => {
    let state = createInitialStreamState()
    state = reduceSessionEvent(
      state,
      makeEvent({
        event_type: 'approval_required',
        step: 2,
        payload: { action_type: 'click', code_snippet: 'click(10, 20)', description: 'Confirm' },
      }),
      'sess-1',
      2000,
    ).state
    expect(state.pendingApproval).toMatchObject({
      action: 'click',
      code_snippet: 'click(10, 20)',
      context: 'Confirm',
    })

    state = reduceSessionEvent(
      state,
      makeEvent({ event_type: 'approval_resolved', step: 2, timestamp: 2100 }),
      'sess-1',
    ).state
    expect(state.pendingApproval).toBeNull()

    const finished = reduceSessionEvent(
      state,
      makeEvent({ event_type: 'task_completed', step: 3, timestamp: 2200 }),
      'sess-1',
    )
    expect(finished.state.isExecuting).toBe(false)
    expect(finished.effects.refreshScreenshot).toBe(true)
    expect(finished.effects.refreshSessionDetail).toBe(true)
  })

  it('merges history events while stripping deltas, deduplicating, and sorting by timestamp', () => {
    const e1 = makeEvent({ event_type: 'turn_start', timestamp: 100 })
    const delta = makeEvent({ event_type: 'talk_delta', timestamp: 150, payload: { delta: 'hi' } })
    const e2 = makeEvent({ event_type: 'task_completed', timestamp: 200 })

    const merged = mergeHistoryEvents([e2, delta, e1], [e1])
    expect(merged.map((e) => e.event_type)).toEqual(['turn_start', 'task_completed'])
  })
})
