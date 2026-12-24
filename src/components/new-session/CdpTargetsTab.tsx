import React from 'react'
import { Check, Copy, Globe, RefreshCw } from 'lucide-react'
import type { CdpTargetInfo } from '../../api/types'
import { useLanguage } from '../../i18n/LanguageContext'

const CDP_LAUNCH_CMD = 'chrome --remote-debugging-port=9222'

interface CdpTargetsTabProps {
  baseId: string
  endpoint: string
  targets: CdpTargetInfo[]
  selectedCdpId: string
  loading: boolean
  copiedCmd: boolean
  onEndpointChange: (endpoint: string) => void
  onScan: (endpoint: string) => void
  onSelect: (targetId: string) => void
  onCopyCmd: (cmd: string) => void
}

export const CdpTargetsTab: React.FC<CdpTargetsTabProps> = ({
  baseId,
  endpoint,
  targets,
  selectedCdpId,
  loading,
  copiedCmd,
  onEndpointChange,
  onScan,
  onSelect,
  onCopyCmd,
}) => {
  const { t } = useLanguage()

  return (
    <div className="space-y-3 pt-1">
      <div className="flex items-end gap-2">
        <div className="flex-1 space-y-1">
          <label
            htmlFor={`${baseId}-cdp-endpoint`}
            className="block text-[11px] font-medium text-slate-400"
          >
            {t('newSession.cdpEndpointLabel')}
          </label>
          <input
            id={`${baseId}-cdp-endpoint`}
            name="cdp_endpoint"
            type="url"
            value={endpoint}
            onChange={(e) => onEndpointChange(e.target.value)}
            placeholder={t('newSession.cdpEndpointPlaceholder')}
            autoCorrect="off"
            autoCapitalize="none"
            spellCheck={false}
            className="w-full bg-slate-950 border border-slate-700/80 rounded-lg px-3 py-1.5 text-xs text-slate-100 placeholder-slate-500 font-mono focus:border-indigo-500 transition"
          />
        </div>
        <button
          type="button"
          onClick={() => onScan(endpoint)}
          disabled={loading}
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 transition disabled:opacity-50 cursor-pointer whitespace-nowrap shrink-0"
        >
          <RefreshCw
            className={`w-3.5 h-3.5 ${loading ? 'animate-spin text-indigo-400' : ''}`}
            aria-hidden="true"
          />
          <span>{t('newSession.cdpScan')}</span>
        </button>
      </div>

      <div className="space-y-1.5 max-h-40 overflow-y-auto pr-1">
        {loading ? (
          <div className="text-center py-6 text-xs text-slate-500 bg-slate-950/50 rounded-xl border border-slate-800/80">
            {t('newSession.cdpScanning')}
          </div>
        ) : targets.length === 0 ? (
          <div className="text-center py-6 px-4 text-xs text-slate-400 bg-slate-950/50 rounded-xl border border-slate-800/80">
            {t('newSession.cdpNoTabs')}
          </div>
        ) : (
          targets.map((tab) => {
            const isSelected = selectedCdpId === tab.target_id
            return (
              <button
                key={tab.target_id}
                type="button"
                onClick={() => onSelect(tab.target_id)}
                aria-pressed={isSelected}
                className={`w-full text-left p-2.5 rounded-xl border transition flex items-center justify-between gap-3 cursor-pointer ${
                  isSelected
                    ? 'bg-indigo-600/15 border-indigo-500/70 shadow-sm'
                    : 'bg-slate-950/60 border-slate-800 hover:border-slate-700 hover:bg-slate-950'
                }`}
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <div
                    className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 border ${
                      isSelected
                        ? 'bg-indigo-600/25 border-indigo-500/40 text-indigo-300'
                        : 'bg-slate-900 border-slate-800 text-slate-400'
                    }`}
                  >
                    <Globe className="w-4 h-4" aria-hidden="true" />
                  </div>
                  <div className="min-w-0">
                    <div className="text-xs font-semibold text-slate-100 truncate">
                      {tab.title || tab.url || tab.target_id}
                    </div>
                    <div className="text-[11px] text-slate-400 font-mono truncate">
                      {tab.url}
                    </div>
                  </div>
                </div>
                {isSelected && (
                  <Check
                    className="w-4 h-4 text-indigo-400 shrink-0"
                    aria-hidden="true"
                  />
                )}
              </button>
            )
          })
        )}
      </div>

      <div className="p-3 rounded-xl bg-slate-950/70 border border-slate-800/90 space-y-1.5">
        <div className="text-[11px] font-semibold text-slate-200">
          {t('newSession.cdpTipTitle')}
        </div>
        <p className="text-[11px] text-slate-400 leading-relaxed">
          {t('newSession.cdpTipDesc')}
        </p>
        <div className="flex items-center justify-between gap-2 bg-slate-900 border border-slate-800 rounded-lg px-2.5 py-1.5">
          <code className="text-[11px] font-mono text-indigo-300 truncate">
            {CDP_LAUNCH_CMD}
          </code>
          <button
            type="button"
            onClick={() => onCopyCmd(CDP_LAUNCH_CMD)}
            aria-label={t('newSession.cdpCopyCmd')}
            className="flex items-center gap-1 text-[11px] text-slate-300 hover:text-slate-100 px-2 py-0.5 rounded bg-slate-800 hover:bg-slate-700 transition cursor-pointer whitespace-nowrap shrink-0"
          >
            {copiedCmd ? (
              <>
                <Check className="w-3 h-3 text-emerald-400" aria-hidden="true" />
                <span>{t('newSession.cdpCopied')}</span>
              </>
            ) : (
              <>
                <Copy className="w-3 h-3" aria-hidden="true" />
                <span>{t('newSession.cdpCopyCmd')}</span>
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  )
}
