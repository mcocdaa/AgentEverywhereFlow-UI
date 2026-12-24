import type { RefObject } from 'react'
import {
  ArrowUpRight,
  ChevronDown,
  Globe,
  Minimize2,
  Minus,
  Plus,
  Settings,
  X,
} from 'lucide-react'
import { AEFlowMark, TargetTypeIcon } from '../../components/Icons'
import { Tooltip } from '../../../../src/components/Tooltip'
import type { Translations } from '../../i18n/translations'
import type { PermissionMode, TargetInfo } from '../../lib/types'

interface CommandToolbarProps {
  t: Translations
  toolbarRef: RefObject<HTMLDivElement | null>
  primaryTarget: TargetInfo | null
  selectedCount: number
  targetSummaryText: string
  permissionMode: PermissionMode
  showConfigDrawer: boolean
  canCollapseToPill: boolean
  onStartDrag: () => void
  onShowPicker: () => void
  onTogglePermission: (next: PermissionMode) => void
  onOpenStudio: () => void
  onToggleConfigDrawer: () => void
  onToggleLocale: () => void
  onCollapseOrHide: () => void
  onQuit: () => void
}

export function CommandToolbar({
  t,
  toolbarRef,
  primaryTarget,
  selectedCount,
  targetSummaryText,
  permissionMode,
  showConfigDrawer,
  canCollapseToPill,
  onStartDrag,
  onShowPicker,
  onTogglePermission,
  onOpenStudio,
  onToggleConfigDrawer,
  onToggleLocale,
  onCollapseOrHide,
  onQuit,
}: CommandToolbarProps) {
  return (
    <div
      ref={toolbarRef}
      role="toolbar"
      aria-label={t.commandToolbarAria}
      {...({ focusgroup: 'toolbar wrap' } as Record<string, string>)}
      onMouseDown={(e) => {
        if ((e.target as HTMLElement).closest('button')) return
        onStartDrag()
      }}
      className="flex h-[40px] items-center justify-between gap-2 px-2.5 select-none cursor-grab active:cursor-grabbing"
    >
      <div className="flex items-center gap-1.5 min-w-0">
        <span className="inline-flex items-center justify-center pl-0.5 text-indigo-400 shrink-0">
          <AEFlowMark className="w-4 h-4" />
        </span>

        <Tooltip content={targetSummaryText} side="bottom" className="inline-flex min-w-0">
          <button
            type="button"
            onClick={onShowPicker}
            className="aef-toolbar-btn aef-smooth-transition inline-flex max-w-[205px] items-center gap-1.5 rounded-lg border border-white/10 bg-white/[0.045] px-2 py-1 text-xs font-medium text-slate-200 hover:border-indigo-400/35 hover:bg-white/[0.09] min-w-0"
          >
            <TargetTypeIcon
              type={primaryTarget?.target_type ?? 'window'}
              className="w-3.5 h-3.5 text-cyan-300/90 shrink-0"
            />
            <span className="truncate">{targetSummaryText}</span>
            {selectedCount > 1 && (
              <span className="rounded bg-indigo-500/25 px-1 text-[10px] font-semibold tabular-nums text-indigo-200 shrink-0">
                +{selectedCount - 1}
              </span>
            )}
            <ChevronDown className="w-3 h-3 text-slate-400 shrink-0" aria-hidden="true" />
          </button>
        </Tooltip>

        <button
          type="button"
          onClick={onShowPicker}
          className="aef-toolbar-btn aef-smooth-transition inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-medium text-slate-400 hover:bg-white/[0.07] hover:text-slate-100"
        >
          <Plus className="w-3 h-3" aria-hidden="true" />
          <span>{t.addTarget.replace(/^\+\s*/, '')}</span>
        </button>
      </div>

      <div className="flex items-center gap-1 shrink-0">
        <div
          role="group"
          aria-label={t.permGroupAria}
          className="inline-flex items-center rounded-lg border border-white/10 bg-slate-950/60 p-0.5"
        >
          <button
            type="button"
            aria-pressed={permissionMode === 'auto'}
            onClick={() => onTogglePermission('auto')}
            className="aef-toolbar-btn aef-smooth-transition rounded-md px-2 py-0.5 text-[11px] font-medium text-slate-400 hover:text-slate-100"
          >
            {t.permAuto}
          </button>
          <button
            type="button"
            aria-pressed={permissionMode === 'manual'}
            onClick={() => onTogglePermission('manual')}
            className="aef-toolbar-btn aef-smooth-transition rounded-md px-2 py-0.5 text-[11px] font-medium text-slate-400 hover:text-slate-100"
          >
            {t.permManual}
          </button>
        </div>

        <span
          role="separator"
          aria-orientation="vertical"
          className="mx-0.5 h-3.5 border-l border-white/10"
        />

        <button
          type="button"
          onClick={onOpenStudio}
          className="aef-toolbar-btn aef-smooth-transition inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-medium text-slate-300 hover:bg-white/[0.08] hover:text-white"
        >
          <span>{t.openStudio}</span>
          <ArrowUpRight className="w-3 h-3 text-slate-400" aria-hidden="true" />
        </button>

        <Tooltip content={t.settingsAria} side="bottom">
          <button
            type="button"
            aria-pressed={showConfigDrawer}
            aria-label={t.settingsAria}
            onClick={onToggleConfigDrawer}
            className="aef-toolbar-btn aef-smooth-transition inline-flex items-center justify-center rounded-lg px-1.5 text-slate-400 hover:bg-white/[0.08] hover:text-slate-100"
          >
            <Settings className="w-3.5 h-3.5" aria-hidden="true" />
          </button>
        </Tooltip>

        <Tooltip content={t.localeSwitchAria} side="bottom">
          <button
            type="button"
            data-action="toggle-locale"
            data-testid="locale-toggle"
            aria-label={t.localeSwitchAria}
            onClick={onToggleLocale}
            className="aef-toolbar-btn aef-smooth-transition inline-flex items-center gap-1 rounded-lg px-1.5 text-[11px] font-medium text-slate-300 hover:bg-white/[0.08] hover:text-white"
          >
            <Globe className="w-3.5 h-3.5 text-slate-400" aria-hidden="true" />
            <span>{t.localeSwitchLabel}</span>
          </button>
        </Tooltip>

        <Tooltip
          content={canCollapseToPill ? t.collapseToPillAria : t.hideWindowAria}
          side="bottom"
        >
          <button
            type="button"
            aria-label={canCollapseToPill ? t.collapseToPillAria : t.hideWindowAria}
            onClick={onCollapseOrHide}
            className="aef-toolbar-btn aef-smooth-transition inline-flex items-center justify-center rounded-lg px-1.5 text-slate-400 hover:bg-white/[0.08] hover:text-slate-100"
          >
            {canCollapseToPill ? (
              <Minimize2 className="w-3.5 h-3.5" aria-hidden="true" />
            ) : (
              <Minus className="w-3.5 h-3.5" aria-hidden="true" />
            )}
          </button>
        </Tooltip>

        <Tooltip content={t.quitAppAria} side="bottom">
          <button
            type="button"
            aria-label={t.quitAppAria}
            onClick={onQuit}
            className="aef-toolbar-btn aef-smooth-transition inline-flex items-center justify-center rounded-lg px-1.5 text-slate-400 hover:bg-rose-500/20 hover:text-rose-200"
          >
            <X className="w-3.5 h-3.5" aria-hidden="true" />
          </button>
        </Tooltip>
      </div>
    </div>
  )
}
