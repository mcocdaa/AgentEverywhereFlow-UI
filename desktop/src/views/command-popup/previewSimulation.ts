import type { Locale } from '../../i18n/translations'
import type { PermissionMode, SessionEvent } from '../../lib/types'

interface PreviewSimulationOptions {
  assistantId: string
  promptText: string
  locale: Locale
  permissionMode: PermissionMode
  targetTitle?: string
  onEvent: (assistantId: string, ev: SessionEvent) => void
}

/**
 * Isolated browser-preview simulation for `pnpm --filter aeflow-desktop dev`.
 * Never invoked when a live daemon is attached or inside native Tauri.
 */
export function schedulePreviewSimulation({
  assistantId,
  promptText,
  locale,
  permissionMode,
  targetTitle,
  onEvent,
}: PreviewSimulationOptions): number[] {
  const timers: number[] = []
  const isZh = locale === 'zh-CN'

  const reasoningChunks = isZh
    ? [
        '已捕获目标视口，正在识别界面主操作区域… ',
        '定位到目标按钮坐标 (642, 318)，准备执行点击与输入操作。',
      ]
    : [
        'Captured bound viewport and located primary controls… ',
        'Target control aligned at (642, 318); preparing precision input.',
      ]

  const talkChunks = isZh
    ? [
        `已在「${targetTitle ?? '目标窗口'}」上完成「`,
        promptText.slice(0, 32),
        '」的执行流程，视口状态已验证正常。',
      ]
    : [
        `Completed “${promptText.slice(0, 32)}” inside `,
        targetTitle ?? 'bound viewport',
        ' and verified the updated state.',
      ]

  const schedule = (ms: number, fn: () => void) => {
    timers.push(window.setTimeout(fn, ms))
  }

  schedule(180, () => {
    onEvent(assistantId, {
      session_id: 'preview',
      event_type: 'reasoning_delta',
      step: 1,
      payload: { delta: reasoningChunks[0] },
      timestamp: Date.now(),
    })
  })
  schedule(520, () => {
    onEvent(assistantId, {
      session_id: 'preview',
      event_type: 'reasoning_delta',
      step: 1,
      payload: { delta: reasoningChunks[1] },
      timestamp: Date.now(),
    })
  })
  schedule(840, () => {
    onEvent(assistantId, {
      session_id: 'preview',
      event_type: 'action_proposed',
      step: 1,
      payload: { code: 'click(642, 318)\nwait(0.3)' },
      timestamp: Date.now(),
    })
  })

  if (permissionMode === 'manual') {
    schedule(1000, () => {
      onEvent(assistantId, {
        session_id: 'preview',
        event_type: 'approval_required',
        step: 1,
        payload: {
          action: 'click',
          code_snippet: 'click(642, 318)',
          description: isZh
            ? '点击目标视口坐标 (642, 318)'
            : 'Click target viewport at (642, 318)',
        },
        timestamp: Date.now(),
      })
    })
    return timers
  }

  schedule(1220, () => {
    onEvent(assistantId, {
      session_id: 'preview',
      event_type: 'action_executed',
      step: 1,
      payload: { code: 'click(642, 318)' },
      timestamp: Date.now(),
    })
  })
  schedule(1520, () => {
    onEvent(assistantId, {
      session_id: 'preview',
      event_type: 'talk_delta',
      step: 2,
      payload: { delta: talkChunks[0] },
      timestamp: Date.now(),
    })
  })
  schedule(1780, () => {
    onEvent(assistantId, {
      session_id: 'preview',
      event_type: 'talk_delta',
      step: 2,
      payload: { delta: talkChunks[1] + talkChunks[2] },
      timestamp: Date.now(),
    })
  })
  schedule(2040, () => {
    onEvent(assistantId, {
      session_id: 'preview',
      event_type: 'task_completed',
      step: 2,
      payload: {},
      timestamp: Date.now(),
    })
  })

  return timers
}

export function runPreviewApprovalContinuation(
  assistantId: string,
  approved: boolean,
  currentStep: number,
  locale: Locale,
  onEvent: (assistantId: string, ev: SessionEvent) => void,
): number | null {
  if (!approved) {
    onEvent(assistantId, {
      session_id: 'preview',
      event_type: 'aborted',
      step: currentStep,
      payload: {},
      timestamp: Date.now(),
    })
    return null
  }
  onEvent(assistantId, {
    session_id: 'preview',
    event_type: 'action_executed',
    step: currentStep,
    payload: { code: 'click(642, 318)' },
    timestamp: Date.now(),
  })
  return window.setTimeout(() => {
    onEvent(assistantId, {
      session_id: 'preview',
      event_type: 'talk',
      step: currentStep + 1,
      payload: {
        message:
          locale === 'zh-CN'
            ? '已按批准执行操作，目标视口状态已更新。'
            : 'Approved action executed cleanly; target viewport updated.',
      },
      timestamp: Date.now(),
    })
    onEvent(assistantId, {
      session_id: 'preview',
      event_type: 'task_completed',
      step: currentStep + 1,
      payload: {},
      timestamp: Date.now(),
    })
  }, 420)
}
