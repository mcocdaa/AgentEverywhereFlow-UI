import type { TargetType } from '../../lib/types'

export interface ActionChipItem {
  id: string
  step: number
  summary: string
  detail: string
  status: 'proposed' | 'executed'
}

export interface ConversationEntry {
  id: string
  role: 'user' | 'assistant' | 'system'
  text: string
  reasoning?: string
  actions?: ActionChipItem[]
  status?: 'streaming' | 'running' | 'completed' | 'aborted' | 'error'
  error?: string
  meta?: {
    kind: 'target_switch'
    targetTitle: string
    targetType?: TargetType
    extraCount?: number
  }
}

export interface SlashCommandItem {
  cmd: string
  label: string
  desc: string
  meta?: string
}
