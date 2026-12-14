import { describe, expect, it } from 'vitest'
import {
  extractPopupEventEffects,
  reducePopupEntries,
  summarizeAction,
} from '../actionSummary'
import type { ConversationEntry } from '../types'

describe('CommandPopup action summary & stream reducer', () => {
  it('summarizes Guarded nested envelopes and multiline CodeAct snippets', () => {
    const guarded = summarizeAction({
      type: 'guarded',
      payload: { action: 'click', x: 120, y: 240 },
    })
    expect(guarded.summary).toContain('click(')
    expect(guarded.detail).toContain('"x": 120')

    const codeact = summarizeAction({
      code: 'click(642, 318)\nwait(0.5)',
    })
    expect(codeact.summary).toBe('click(642, 318)')
    expect(codeact.detail).toBe('click(642, 318)\nwait(0.5)')
  })

  it('promotes proposed action chip to executed on matching step and clears state on completion', () => {
    let entries: ConversationEntry[] = [
      { id: 'a-1', role: 'assistant', text: '', status: 'streaming', actions: [] },
    ]

    entries = reducePopupEntries(
      entries,
      'a-1',
      {
        session_id: 's1',
        event_type: 'action_proposed',
        step: 1,
        payload: { code: 'click(10, 20)' },
        timestamp: 100,
      },
      100,
    )
    expect(entries[0].actions).toHaveLength(1)
    expect(entries[0].actions?.[0].status).toBe('proposed')

    entries = reducePopupEntries(
      entries,
      'a-1',
      {
        session_id: 's1',
        event_type: 'action_executed',
        step: 1,
        payload: { code: 'click(10, 20)' },
        timestamp: 120,
      },
      120,
    )
    expect(entries[0].actions).toHaveLength(1)
    expect(entries[0].actions?.[0].status).toBe('executed')

    const doneEvent = {
      session_id: 's1',
      event_type: 'task_completed' as const,
      step: 2,
      payload: { summary: 'All done.' },
      timestamp: 200,
    }
    const effects = extractPopupEventEffects(doneEvent)
    expect(effects).toMatchObject({
      step: 2,
      running: false,
      pendingApproval: null,
      hideBorder: true,
    })

    entries = reducePopupEntries(entries, 'a-1', doneEvent, 200)
    expect(entries[0].status).toBe('completed')
    expect(entries[0].text).toBe('All done.')
  })
})
