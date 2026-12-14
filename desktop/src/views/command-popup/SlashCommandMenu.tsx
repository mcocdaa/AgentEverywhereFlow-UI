import type { Translations } from '../../i18n/translations'
import type { SlashCommandItem } from './types'

interface SlashCommandMenuProps {
  t: Translations
  items: SlashCommandItem[]
  activeIndex: number
  onHoverIndex: (index: number) => void
  onSelectCommand: (cmd: string) => void
}

export function SlashCommandMenu({
  t,
  items,
  activeIndex,
  onHoverIndex,
  onSelectCommand,
}: SlashCommandMenuProps) {
  return (
    <div
      role="listbox"
      aria-label={t.slashMenuAria}
      className="aef-fade-in bg-slate-950/65 px-2 py-1.5"
    >
      {items.map((item, idx) => {
        const active = idx === activeIndex
        return (
          <button
            key={item.cmd}
            type="button"
            role="option"
            aria-selected={active}
            onMouseEnter={() => onHoverIndex(idx)}
            onClick={() => onSelectCommand(item.cmd)}
            className={`aef-smooth-transition flex w-full items-center justify-between gap-3 rounded-lg px-2.5 py-1.5 text-left text-xs ${
              active
                ? 'bg-indigo-500/20 text-indigo-100'
                : 'text-slate-300 hover:bg-white/[0.05]'
            }`}
          >
            <div className="flex items-center gap-2.5 min-w-0">
              <span className="font-mono font-semibold text-indigo-300 shrink-0">
                {item.label}
              </span>
              <span className="truncate text-slate-400">{item.desc}</span>
            </div>
            {item.meta && (
              <span className="rounded-md border border-white/10 bg-white/[0.05] px-1.5 py-0.5 text-[10px] text-slate-300 whitespace-nowrap shrink-0">
                {item.meta}
              </span>
            )}
          </button>
        )
      })}
    </div>
  )
}
