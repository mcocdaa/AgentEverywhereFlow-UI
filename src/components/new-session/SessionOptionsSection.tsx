import React from 'react'
import { Code2, Layers, ShieldAlert, ShieldCheck } from 'lucide-react'
import type { ExecutionMode, PermissionMode } from '../../api/types'
import { useLanguage } from '../../i18n/LanguageContext'

interface SessionOptionsSectionProps {
  mode: ExecutionMode
  permissionMode: PermissionMode
  onModeChange: (mode: ExecutionMode) => void
  onPermissionChange: (mode: PermissionMode) => void
}

export const SessionOptionsSection: React.FC<SessionOptionsSectionProps> = ({
  mode,
  permissionMode,
  onModeChange,
  onPermissionChange,
}) => {
  const { t } = useLanguage()

  return (
    <>
      <fieldset className="space-y-1.5 lg:space-y-2 border-0 p-0 m-0">
        <legend className="text-xs font-semibold text-slate-300 uppercase tracking-wider">
          {t('newSession.executionMode')}
        </legend>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          <button
            type="button"
            aria-pressed={mode === 'minimal'}
            onClick={() => onModeChange('minimal')}
            className={`text-left p-3 rounded-xl border cursor-pointer transition ${
              mode === 'minimal'
                ? 'bg-indigo-600/15 border-indigo-500/60 shadow-sm'
                : 'bg-slate-950/50 border-slate-800/80 hover:border-slate-700'
            }`}
          >
            <div className="flex items-center gap-2 mb-1">
              <Code2 className="w-4 h-4 text-indigo-400 shrink-0" aria-hidden="true" />
              <span className="text-xs font-semibold text-slate-100">
                {t('newSession.modeMinimal')}
              </span>
            </div>
            <p className="text-[11px] text-slate-400 leading-snug">
              {t('newSession.modeMinimalDesc')}
            </p>
          </button>

          <button
            type="button"
            aria-pressed={mode === 'guarded'}
            onClick={() => onModeChange('guarded')}
            className={`text-left p-3 rounded-xl border cursor-pointer transition ${
              mode === 'guarded'
                ? 'bg-indigo-600/15 border-indigo-500/60 shadow-sm'
                : 'bg-slate-950/50 border-slate-800/80 hover:border-slate-700'
            }`}
          >
            <div className="flex items-center gap-2 mb-1">
              <Layers className="w-4 h-4 text-purple-400 shrink-0" aria-hidden="true" />
              <span className="text-xs font-semibold text-slate-100">
                {t('newSession.modeGuarded')}
              </span>
            </div>
            <p className="text-[11px] text-slate-400 leading-snug">
              {t('newSession.modeGuardedDesc')}
            </p>
          </button>
        </div>
      </fieldset>

      <fieldset className="space-y-1.5 lg:space-y-2 border-0 p-0 m-0">
        <legend className="text-xs font-semibold text-slate-300 uppercase tracking-wider">
          {t('newSession.permissionMode')}
        </legend>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          <button
            type="button"
            aria-pressed={permissionMode === 'auto'}
            onClick={() => onPermissionChange('auto')}
            className={`text-left p-3 rounded-xl border cursor-pointer transition ${
              permissionMode === 'auto'
                ? 'bg-emerald-600/15 border-emerald-500/60 shadow-sm'
                : 'bg-slate-950/50 border-slate-800/80 hover:border-slate-700'
            }`}
          >
            <div className="flex items-center gap-2 mb-1">
              <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0" aria-hidden="true" />
              <span className="text-xs font-semibold text-slate-100">
                {t('newSession.permAuto')}
              </span>
            </div>
            <p className="text-[11px] text-slate-400 leading-snug">
              {t('newSession.permAutoDesc')}
            </p>
          </button>

          <button
            type="button"
            aria-pressed={permissionMode === 'manual'}
            onClick={() => onPermissionChange('manual')}
            className={`text-left p-3 rounded-xl border cursor-pointer transition ${
              permissionMode === 'manual'
                ? 'bg-amber-600/15 border-amber-500/60 shadow-sm'
                : 'bg-slate-950/50 border-slate-800/80 hover:border-slate-700'
            }`}
          >
            <div className="flex items-center gap-2 mb-1">
              <ShieldAlert className="w-4 h-4 text-amber-400 shrink-0" aria-hidden="true" />
              <span className="text-xs font-semibold text-slate-100">
                {t('newSession.permManual')}
              </span>
            </div>
            <p className="text-[11px] text-slate-400 leading-snug">
              {t('newSession.permManualDesc')}
            </p>
          </button>
        </div>
      </fieldset>
    </>
  )
}
