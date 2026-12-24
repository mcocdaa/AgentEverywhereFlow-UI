import React from 'react'
import { AppWindow, Monitor, RefreshCw } from 'lucide-react'
import { api } from '../../api/client'
import type { TargetInfo } from '../../api/types'
import { useLanguage } from '../../i18n/LanguageContext'
import { formatTargetTitle } from '../../i18n/translations'
import { Tooltip } from '../Tooltip'

export type TargetFilterType = 'all' | 'window' | 'display'

interface OsTargetsTabProps {
  targets: TargetInfo[]
  selectedTargetIds: string[]
  filterType: TargetFilterType
  thumbnailNonce: number
  failedThumbs: Record<string, boolean>
  loadingTargets: boolean
  refreshedNotice: boolean
  onFilterChange: (next: TargetFilterType) => void
  onRefresh: () => void
  onCardSelect: (targetId: string, multiToggle: boolean) => void
  onCheckboxToggle: (targetId: string) => void
  onThumbError: (targetId: string) => void
}

export const OsTargetsTab: React.FC<OsTargetsTabProps> = ({
  targets,
  selectedTargetIds,
  filterType,
  thumbnailNonce,
  failedThumbs,
  loadingTargets,
  refreshedNotice,
  onFilterChange,
  onRefresh,
  onCardSelect,
  onCheckboxToggle,
  onThumbError,
}) => {
  const { t, language } = useLanguage()

  const filteredTargets = targets.filter((item) => {
    if (filterType === 'all') return true
    return item.target_type === filterType
  })

  return (
    <div className="space-y-2.5 pt-1">
      {/* Sub-filters & Refresh */}
      <div className="flex items-center justify-between gap-2">
        <div className="flex bg-slate-950 p-0.5 rounded-lg border border-slate-800 text-xs shrink-0">
          <button
            type="button"
            onClick={() => onFilterChange('all')}
            className={`px-2.5 py-1 rounded-md whitespace-nowrap shrink-0 transition cursor-pointer ${
              filterType === 'all'
                ? 'bg-slate-800 text-slate-100 font-medium'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            {t('newSession.all')}
          </button>
          <button
            type="button"
            onClick={() => onFilterChange('window')}
            className={`px-2.5 py-1 rounded-md whitespace-nowrap shrink-0 transition cursor-pointer ${
              filterType === 'window'
                ? 'bg-slate-800 text-slate-100 font-medium'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            {t('newSession.windows')}
          </button>
          <button
            type="button"
            onClick={() => onFilterChange('display')}
            className={`px-2.5 py-1 rounded-md whitespace-nowrap shrink-0 transition cursor-pointer ${
              filterType === 'display'
                ? 'bg-slate-800 text-slate-100 font-medium'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            {t('newSession.displays')}
          </button>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {refreshedNotice && (
            <span
              role="status"
              className="text-[11px] text-emerald-600 dark:text-emerald-400 font-medium whitespace-nowrap"
            >
              {t('newSession.updated')}
            </span>
          )}
          <Tooltip content={t('newSession.refreshTargets')}>
            <button
              type="button"
              onClick={onRefresh}
              disabled={loadingTargets}
              aria-label={t('newSession.refreshTargets')}
              className="p-1.5 rounded-lg bg-slate-800/90 text-slate-300 hover:text-slate-100 border border-slate-700/70 transition disabled:opacity-50 cursor-pointer"
            >
              <RefreshCw
                className={`w-3.5 h-3.5 ${
                  loadingTargets ? 'animate-spin text-indigo-400' : ''
                }`}
                aria-hidden="true"
              />
            </button>
          </Tooltip>
        </div>
      </div>

      {/* Thumbnail Grid */}
      {filteredTargets.length === 0 ? (
        <div className="text-center py-10 text-xs text-slate-500 bg-slate-950/50 rounded-xl border border-slate-800/80">
          {loadingTargets ? t('newSession.discovering') : t('newSession.noTargets')}
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5 max-h-72 overflow-y-auto pr-1">
          {filteredTargets.map((target) => {
            const isSelected = selectedTargetIds.includes(target.target_id)
            const thumbFailed = Boolean(failedThumbs[target.target_id])
            const localizedTitle =
              formatTargetTitle(target.title, language) ||
              t('newSession.untitledTarget')
            const thumbUrl = api.getTargetThumbnailUrl(
              target.target_id,
              360,
              thumbnailNonce,
            )
            const processLabel =
              target.process_name &&
              target.process_name.toLowerCase() !== 'display' &&
              target.process_name.toLowerCase() !== 'window'
                ? target.process_name
                : target.target_type === 'display'
                  ? t('newSession.targetTypeDisplay')
                  : t('newSession.targetTypeWindow')

            return (
              <div
                key={target.target_id}
                className={`group relative rounded-xl border overflow-hidden transition flex flex-col ${
                  isSelected
                    ? 'bg-indigo-600/12 border-indigo-500/80 ring-1 ring-indigo-500/40 shadow-md shadow-indigo-500/10'
                    : 'bg-slate-950/70 border-slate-800 hover:border-slate-700 hover:bg-slate-950'
                }`}
              >
                <Tooltip
                  content={t('newSession.toggleTargetCheck')}
                  className="absolute top-2 right-2 z-20 inline-flex"
                >
                  <label className="flex items-center justify-center w-6 h-6 rounded-md bg-slate-950/80 border border-slate-700/80 backdrop-blur-sm cursor-pointer hover:border-indigo-400 transition">
                    <input
                      type="checkbox"
                      checked={isSelected}
                      onChange={() => onCheckboxToggle(target.target_id)}
                      aria-label={`${t('newSession.toggleTargetCheck')}: ${localizedTitle}`}
                      className="w-3.5 h-3.5 accent-indigo-500 cursor-pointer"
                    />
                  </label>
                </Tooltip>

                <button
                  type="button"
                  onClick={(e) =>
                    onCardSelect(target.target_id, e.metaKey || e.ctrlKey)
                  }
                  aria-pressed={isSelected}
                  className="text-left w-full flex flex-col flex-1 cursor-pointer"
                >
                  <div className="relative aspect-[16/10] w-full bg-slate-950 border-b border-slate-800/80 flex items-center justify-center overflow-hidden">
                    {!thumbFailed ? (
                      <img
                        src={thumbUrl}
                        alt=""
                        loading="lazy"
                        onError={() => onThumbError(target.target_id)}
                        className="w-full h-full object-cover object-center transition-transform duration-200 group-hover:scale-[1.02]"
                      />
                    ) : (
                      <div className="w-full h-full flex flex-col items-center justify-center gap-1.5 bg-gradient-to-br from-slate-900 via-slate-950 to-slate-900 text-slate-500 px-3">
                        <div
                          className={`w-9 h-9 rounded-xl flex items-center justify-center border ${
                            isSelected
                              ? 'bg-indigo-500/20 border-indigo-500/40 text-indigo-300'
                              : 'bg-slate-900 border-slate-800 text-slate-400'
                          }`}
                        >
                          {target.target_type === 'display' ? (
                            <Monitor className="w-4 h-4" aria-hidden="true" />
                          ) : (
                            <AppWindow className="w-4 h-4" aria-hidden="true" />
                          )}
                        </div>
                        <span className="text-[10px] font-mono tabular-nums text-slate-500">
                          {target.rect.width} × {target.rect.height}
                        </span>
                      </div>
                    )}

                    <div className="absolute top-2 left-2 flex items-center gap-1 pointer-events-none">
                      <span className="inline-flex items-center gap-1 text-[10px] font-medium px-1.5 py-0.5 rounded bg-slate-950/80 text-slate-200 border border-slate-700/80 backdrop-blur-sm whitespace-nowrap">
                        {target.target_type === 'display' ? (
                          <Monitor className="w-2.5 h-2.5 text-indigo-400" aria-hidden="true" />
                        ) : (
                          <AppWindow className="w-2.5 h-2.5 text-indigo-400" aria-hidden="true" />
                        )}
                        <span>
                          {target.target_type === 'display'
                            ? t('newSession.targetTypeDisplay')
                            : t('newSession.targetTypeWindow')}
                        </span>
                      </span>
                      {target.is_minimized && (
                        <span className="text-[10px] px-1.5 py-0.5 rounded bg-amber-950/90 text-amber-300 border border-amber-500/40 whitespace-nowrap">
                          {t('newSession.minimized')}
                        </span>
                      )}
                    </div>

                    {!thumbFailed && (
                      <span className="absolute bottom-1.5 right-1.5 text-[10px] font-mono tabular-nums px-1.5 py-0.5 rounded bg-slate-950/80 text-slate-300 border border-slate-800/80 backdrop-blur-sm pointer-events-none">
                        {target.rect.width}×{target.rect.height}
                      </span>
                    )}
                  </div>

                  <div className="p-2.5 space-y-0.5 min-w-0">
                    <div className="flex items-center gap-1.5 min-w-0">
                      <span className="text-xs font-semibold text-slate-100 truncate">
                        {localizedTitle}
                      </span>
                      {target.title.includes('AgentEverywhereFlow Studio') && (
                        <span className="text-[9px] text-cyan-300 bg-cyan-500/10 px-1.5 py-0.2 rounded border border-cyan-500/30 shrink-0 whitespace-nowrap">
                          {t('newSession.studioBadge')}
                        </span>
                      )}
                    </div>
                    <div className="text-[10px] text-slate-400 font-mono truncate">
                      {processLabel} • {target.target_id.slice(0, 14)}
                    </div>
                  </div>
                </button>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}
