import React from 'react'
import { useLanguage } from '../../i18n/LanguageContext'

const REGION_PRESETS = [
  { label: '1280 × 720', width: 1280, height: 720 },
  { label: '1440 × 900', width: 1440, height: 900 },
  { label: '1920 × 1080', width: 1920, height: 1080 },
  { label: '800 × 600', width: 800, height: 600 },
] as const

export interface RegionFormState {
  x: string
  y: string
  width: string
  height: string
  title: string
}

export interface ParsedRegion {
  x: number
  y: number
  width: number
  height: number
}

interface RegionCropTabProps {
  baseId: string
  region: RegionFormState
  parsedRegion: ParsedRegion
  onChange: (patch: Partial<RegionFormState>) => void
  onClearError: () => void
}

export const RegionCropTab: React.FC<RegionCropTabProps> = ({
  baseId,
  region,
  parsedRegion,
  onChange,
  onClearError,
}) => {
  const { t } = useLanguage()

  return (
    <div className="space-y-3.5 pt-1 bg-slate-950/50 border border-slate-800/80 rounded-xl p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-xs font-medium text-slate-300">
          {t('newSession.regionPresets')}
        </span>
        <div className="flex flex-wrap items-center gap-1.5">
          {REGION_PRESETS.map((preset) => {
            const isMatch =
              parsedRegion.width === preset.width &&
              parsedRegion.height === preset.height
            return (
              <button
                key={preset.label}
                type="button"
                onClick={() => {
                  onChange({
                    width: String(preset.width),
                    height: String(preset.height),
                  })
                  onClearError()
                }}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-mono border transition cursor-pointer whitespace-nowrap ${
                  isMatch
                    ? 'bg-indigo-600/20 border-indigo-500/60 text-indigo-300'
                    : 'bg-slate-900 border-slate-800 text-slate-300 hover:border-slate-700 hover:text-slate-100'
                }`}
              >
                {preset.label}
              </button>
            )
          })}
        </div>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
        <div className="space-y-1">
          <label
            htmlFor={`${baseId}-reg-x`}
            className="block text-[11px] font-medium text-slate-400"
          >
            {t('newSession.regionX')}
          </label>
          <input
            id={`${baseId}-reg-x`}
            name="region_x"
            type="number"
            inputMode="numeric"
            value={region.x}
            onChange={(e) => onChange({ x: e.target.value })}
            className="w-full bg-slate-900 border border-slate-700/80 rounded-lg px-2.5 py-1.5 text-xs text-slate-100 font-mono focus:border-indigo-500 transition"
          />
        </div>
        <div className="space-y-1">
          <label
            htmlFor={`${baseId}-reg-y`}
            className="block text-[11px] font-medium text-slate-400"
          >
            {t('newSession.regionY')}
          </label>
          <input
            id={`${baseId}-reg-y`}
            name="region_y"
            type="number"
            inputMode="numeric"
            value={region.y}
            onChange={(e) => onChange({ y: e.target.value })}
            className="w-full bg-slate-900 border border-slate-700/80 rounded-lg px-2.5 py-1.5 text-xs text-slate-100 font-mono focus:border-indigo-500 transition"
          />
        </div>
        <div className="space-y-1">
          <label
            htmlFor={`${baseId}-reg-w`}
            className="block text-[11px] font-medium text-slate-400"
          >
            {t('newSession.regionWidth')}
          </label>
          <input
            id={`${baseId}-reg-w`}
            name="region_width"
            type="number"
            inputMode="numeric"
            min={64}
            value={region.width}
            aria-invalid={parsedRegion.width < 64 ? true : undefined}
            onChange={(e) => {
              onChange({ width: e.target.value })
              onClearError()
            }}
            className="w-full bg-slate-900 border border-slate-700/80 rounded-lg px-2.5 py-1.5 text-xs text-slate-100 font-mono focus:border-indigo-500 transition"
          />
        </div>
        <div className="space-y-1">
          <label
            htmlFor={`${baseId}-reg-h`}
            className="block text-[11px] font-medium text-slate-400"
          >
            {t('newSession.regionHeight')}
          </label>
          <input
            id={`${baseId}-reg-h`}
            name="region_height"
            type="number"
            inputMode="numeric"
            min={64}
            value={region.height}
            aria-invalid={parsedRegion.height < 64 ? true : undefined}
            onChange={(e) => {
              onChange({ height: e.target.value })
              onClearError()
            }}
            className="w-full bg-slate-900 border border-slate-700/80 rounded-lg px-2.5 py-1.5 text-xs text-slate-100 font-mono focus:border-indigo-500 transition"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 items-end">
        <div className="space-y-1">
          <label
            htmlFor={`${baseId}-reg-title`}
            className="block text-[11px] font-medium text-slate-400"
          >
            {t('newSession.regionTitle')}
          </label>
          <input
            id={`${baseId}-reg-title`}
            name="region_title"
            type="text"
            value={region.title}
            onChange={(e) => onChange({ title: e.target.value })}
            placeholder={t('newSession.regionTitlePlaceholder')}
            className="w-full bg-slate-900 border border-slate-700/80 rounded-lg px-2.5 py-1.5 text-xs text-slate-100 placeholder-slate-500 focus:border-indigo-500 transition"
          />
        </div>

        <div className="flex items-center justify-between gap-2 px-3 py-2 rounded-lg bg-slate-900/90 border border-slate-800 text-[11px]">
          <span className="text-slate-400 whitespace-nowrap">
            {t('newSession.regionSummary')}
          </span>
          <span className="font-mono text-indigo-300 whitespace-nowrap">
            ({parsedRegion.x}, {parsedRegion.y}) · {parsedRegion.width}×
            {parsedRegion.height}
          </span>
        </div>
      </div>
    </div>
  )
}
