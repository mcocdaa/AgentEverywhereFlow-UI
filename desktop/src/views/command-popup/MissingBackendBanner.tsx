import { Download, RefreshCw, Terminal } from 'lucide-react'
import { Tooltip } from '../../../../src/components/Tooltip'
import { CopyCommandButton } from '../../components/CopyCommandButton'
import type { Translations } from '../../i18n/translations'

interface MissingBackendBannerProps {
  t: Translations
  installHint: string
  bootstrapping: boolean
  bootstrapLog: string | null
  bootstrapError: string | null
  onRestart: () => void
  onBootstrap: () => void
}

export function MissingBackendBanner({
  t,
  installHint,
  bootstrapping,
  bootstrapLog,
  bootstrapError,
  onRestart,
  onBootstrap,
}: MissingBackendBannerProps) {
  return (
    <section
      aria-label={t.missingBackendTitle}
      className="aef-fade-in bg-slate-950/65 px-4 py-3.5"
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <span className="h-2 w-2 rounded-full bg-amber-400 shrink-0" aria-hidden="true" />
            <h2 className="text-xs font-semibold text-slate-100">{t.missingBackendTitle}</h2>
          </div>
          <p className="mt-1 text-[11px] leading-relaxed text-slate-400">
            {t.missingBackendDesc}
          </p>
        </div>
        <Tooltip content={t.restartEngine}>
          <button
            type="button"
            onClick={onRestart}
            aria-label={t.restartEngine}
            className="aef-toolbar-btn aef-smooth-transition inline-flex items-center justify-center rounded-lg border border-white/10 bg-white/5 px-1.5 text-slate-300 hover:bg-white/10 hover:text-white"
          >
            <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
          </button>
        </Tooltip>
      </div>

      <div className="mt-3 flex flex-wrap items-center gap-2">
        <button
          type="button"
          disabled={bootstrapping}
          onClick={onBootstrap}
          className="aef-smooth-transition inline-flex items-center gap-1.5 rounded-xl bg-indigo-500 px-3 py-1.5 text-xs font-medium text-white shadow-md hover:bg-indigo-400 disabled:opacity-60 whitespace-nowrap shrink-0"
        >
          <Download className="w-3.5 h-3.5" aria-hidden="true" />
          <span>{bootstrapping ? t.installingViaUv : t.installViaUv}</span>
        </button>

        <div className="flex items-center gap-1.5 rounded-xl border border-white/10 bg-slate-900/80 px-2.5 py-1 text-[11px] text-slate-300">
          <Terminal className="w-3 h-3 text-slate-500 shrink-0" aria-hidden="true" />
          <code className="font-mono text-cyan-200/95">{installHint}</code>
          <CopyCommandButton
            text={installHint}
            ariaLabel={t.copyCommandAria}
            copiedLabel={t.copied}
            failedLabel={t.copyFailed}
          />
        </div>
      </div>

      {bootstrapLog && (
        <p className="mt-2 font-mono text-[11px] text-indigo-300/90">{bootstrapLog}</p>
      )}
      {bootstrapError && (
        <p role="alert" className="mt-2 text-[11px] text-rose-300">
          {bootstrapError}
        </p>
      )}
    </section>
  )
}
