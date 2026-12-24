import type { FormEvent, KeyboardEvent, RefObject } from 'react'
import { Square } from 'lucide-react'
import { Tooltip } from '../../../../src/components/Tooltip'
import { EnterReturnIcon } from '../../components/Icons'
import type { Translations } from '../../i18n/translations'

interface CommandComposerProps {
  t: Translations
  inputId: string
  formRef: RefObject<HTMLFormElement | null>
  textareaRef: RefObject<HTMLTextAreaElement | null>
  input: string
  hasText: boolean
  isRunning: boolean
  disabled: boolean
  onInputChange: (value: string) => void
  onKeyDown: (event: KeyboardEvent<HTMLTextAreaElement>) => void
  onSubmit: (event: FormEvent) => void
  onStop: () => void
}

export function CommandComposer({
  t,
  inputId,
  formRef,
  textareaRef,
  input,
  hasText,
  isRunning,
  disabled,
  onInputChange,
  onKeyDown,
  onSubmit,
  onStop,
}: CommandComposerProps) {
  return (
    <form ref={formRef} onSubmit={onSubmit} className="px-4 py-3">
      <label htmlFor={inputId} className="sr-only">
        {t.commandInputLabel}
      </label>
      <div className="flex items-end gap-3">
        <textarea
          ref={textareaRef}
          id={inputId}
          rows={1}
          value={input}
          onChange={(e) => onInputChange(e.target.value)}
          onKeyDown={onKeyDown}
          placeholder={t.commandPlaceholder}
          disabled={disabled}
          autoFocus
          className="aef-command-textarea flex-1 bg-transparent py-1 text-[15px] leading-relaxed text-slate-50 placeholder:text-slate-500 focus:outline-none disabled:opacity-45"
        />

        {isRunning ? (
          <Tooltip content={t.stopExecution}>
            <button
              type="button"
              onClick={onStop}
              aria-label={t.stopExecution}
              className="aef-smooth-transition inline-flex h-8 shrink-0 items-center gap-1.5 rounded-xl border border-rose-400/35 bg-rose-500/20 px-3 text-xs font-medium text-rose-100 hover:bg-rose-500/30"
            >
              <Square className="w-3 h-3 fill-current" aria-hidden="true" />
              <span>{t.stopExecution}</span>
            </button>
          </Tooltip>
        ) : (
          <Tooltip content={t.sendActionAria}>
            <button
              type="submit"
              disabled={!hasText || disabled}
              aria-label={t.sendActionAria}
              className={`aef-smooth-transition inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border ${
                hasText && !disabled
                  ? 'border-indigo-400/60 bg-indigo-500 text-white shadow-[0_0_20px_rgba(99,102,241,0.45)] hover:bg-indigo-400'
                  : 'border-white/10 bg-white/[0.04] text-slate-500 cursor-default'
              }`}
            >
              <EnterReturnIcon className="w-4 h-4" />
            </button>
          </Tooltip>
        )}
      </div>
    </form>
  )
}
