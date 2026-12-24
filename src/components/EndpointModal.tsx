import React, { useEffect, useId, useState } from 'react'
import { AlertCircle, CheckCircle2, Globe, RefreshCw, Server, X } from 'lucide-react'
import { api } from '../api/client'
import { useLanguage } from '../i18n/LanguageContext'
import { ModalDialog } from './ModalDialog'
import { Tooltip } from './Tooltip'

interface EndpointModalProps {
  isOpen: boolean
  onClose: () => void
  onEndpointChanged: () => void
}

export const EndpointModal: React.FC<EndpointModalProps> = ({
  isOpen,
  onClose,
  onEndpointChanged,
}) => {
  const { t, language } = useLanguage()
  const titleId = useId()
  const currentBase = api.getBaseUrl()
  const [url, setUrl] = useState(currentBase || '')
  const [testStatus, setTestStatus] = useState<'idle' | 'testing' | 'success' | 'failed'>('idle')
  const [testMessage, setTestMessage] = useState<string>('')
  const [lastTestMeta, setLastTestMeta] = useState<{
    version?: string
    rawMsg?: string
    isGenericErr?: boolean
  }>({})

  useEffect(() => {
    if (testStatus === 'success') {
      const next = t('endpoint.connected').replace('{version}', lastTestMeta.version || '0.1.x')
      if (next !== testMessage) setTestMessage(next)
    } else if (testStatus === 'failed') {
      const msg =
        language === 'zh' && lastTestMeta.isGenericErr
          ? t('header.offline')
          : lastTestMeta.rawMsg || t('header.offline')
      const next = t('endpoint.failed').replace('{msg}', msg)
      if (next !== testMessage) setTestMessage(next)
    }
  }, [language, testStatus, lastTestMeta, testMessage, t])

  const handleTestConnection = async (targetUrl: string) => {
    setTestStatus('testing')
    setTestMessage('')
    try {
      const formatted = targetUrl.replace(/\/$/, '')
      const testEndpoint = formatted ? `${formatted}/api/v1/health` : '/api/v1/health'
      const res = await fetch(testEndpoint, { signal: AbortSignal.timeout(3000) })
      if (!res.ok) {
        throw new Error(`HTTP ${res.status}: ${res.statusText}`)
      }
      const data = await res.json()
      const version = data.version || '0.1.x'
      setLastTestMeta({ version })
      setTestStatus('success')
      setTestMessage(t('endpoint.connected').replace('{version}', version))
    } catch (err: unknown) {
      const rawMsg = err instanceof Error ? err.message : String(err)
      const isGenericErr = /^(Failed to fetch|NetworkError|HTTP \d+|Load failed)/i.test(rawMsg)
      setLastTestMeta({ rawMsg, isGenericErr })
      setTestStatus('failed')
      const msg = language === 'zh' && isGenericErr ? t('header.offline') : rawMsg
      setTestMessage(t('endpoint.failed').replace('{msg}', msg))
    }
  }

  const handleSave = () => {
    const trimmed = url.trim()
    api.setBaseUrl(trimmed)
    onEndpointChanged()
    onClose()
  }

  const handleSelectPreset = (presetUrl: string) => {
    setUrl(presetUrl)
    void handleTestConnection(presetUrl)
  }

  return (
    <ModalDialog isOpen={isOpen} onClose={onClose} labelledBy={titleId} className="w-full max-w-md">
      <div className="bg-slate-900 border border-slate-800 rounded-2xl w-full shadow-2xl overflow-hidden flex flex-col">
        {/* Header */}
        <div className="px-6 py-4 border-b border-slate-800 flex items-center justify-between bg-slate-950/50">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="p-2 rounded-lg bg-indigo-500/10 border border-indigo-500/30 text-indigo-500 dark:text-indigo-400 shrink-0">
              <Server className="w-5 h-5" aria-hidden="true" />
            </div>
            <h2 id={titleId} className="text-base font-semibold text-slate-100 truncate">
              {t('endpoint.title')}
            </h2>
          </div>
          <Tooltip content={t('endpoint.cancel')}>
            <button
              type="button"
              onClick={onClose}
              aria-label={t('endpoint.cancel')}
              className="p-1.5 rounded-lg text-slate-400 hover:text-slate-100 hover:bg-slate-800 transition cursor-pointer shrink-0"
            >
              <X className="w-5 h-5" aria-hidden="true" />
            </button>
          </Tooltip>
        </div>

        {/* Body */}
        <div className="p-6 space-y-5">
          <div>
            <label className="block text-xs font-semibold text-slate-300 uppercase tracking-wider mb-2">
              {t('endpoint.apiUrl')}
            </label>
            <div className="relative">
              <input
                type="text"
                value={url}
                onChange={(e) => {
                  setUrl(e.target.value)
                  setTestStatus('idle')
                }}
                placeholder={
                  currentBase ||
                  (typeof window !== 'undefined'
                    ? window.location.origin
                    : 'http://127.0.0.1:8000')
                }
                className="w-full bg-slate-950 border border-slate-700/80 rounded-xl pl-3.5 pr-20 py-2.5 text-sm text-slate-100 placeholder-slate-500 focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 font-mono transition"
              />
              <button
                type="button"
                onClick={() => void handleTestConnection(url)}
                disabled={testStatus === 'testing'}
                className="absolute right-2 top-1/2 -translate-y-1/2 px-2.5 py-1 rounded-lg text-xs font-medium bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 transition disabled:opacity-50 cursor-pointer flex items-center gap-1.5"
              >
                <RefreshCw
                  className={`w-3 h-3 ${testStatus === 'testing' ? 'animate-spin' : ''}`}
                  aria-hidden="true"
                />
                <span>{t('endpoint.test')}</span>
              </button>
            </div>
            <p className="text-[11px] text-slate-500 mt-1.5">{t('endpoint.apiDesc')}</p>
          </div>

          {/* Quick Presets */}
          <div>
            <label className="block text-xs font-semibold text-slate-400 mb-2">
              {t('endpoint.quickPresets')}
            </label>
            <div className="grid grid-cols-3 gap-2">
              {(['8000', '8001', '8002'] as const).map((port) => {
                const preset = `http://127.0.0.1:${port}`
                return (
                  <button
                    key={port}
                    type="button"
                    onClick={() => handleSelectPreset(preset)}
                    className={`px-2.5 py-2 rounded-lg text-xs font-medium tabular-nums border text-center transition cursor-pointer ${
                      url === preset
                        ? 'bg-indigo-600/20 border-indigo-500/50 text-indigo-600 dark:text-indigo-300'
                        : 'bg-slate-950 border-slate-800 text-slate-300 hover:border-slate-700 hover:bg-slate-800'
                    }`}
                  >
                    {t('endpoint.port').replace('{port}', port)}
                  </button>
                )
              })}
            </div>
          </div>

          {/* Test Status feedback */}
          {testStatus !== 'idle' && (
            <div
              role={testStatus === 'failed' ? 'alert' : 'status'}
              className={`p-3 rounded-xl border text-xs flex items-start gap-2.5 ${
                testStatus === 'success'
                  ? 'bg-emerald-500/10 border-emerald-500/40 text-emerald-700 dark:text-emerald-300'
                  : testStatus === 'failed'
                    ? 'bg-rose-500/10 border-rose-500/40 text-rose-700 dark:text-rose-300'
                    : 'bg-slate-950 border-slate-800 text-slate-300'
              }`}
            >
              {testStatus === 'success' ? (
                <CheckCircle2
                  className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5"
                  aria-hidden="true"
                />
              ) : testStatus === 'failed' ? (
                <AlertCircle
                  className="w-4 h-4 text-rose-600 dark:text-rose-400 shrink-0 mt-0.5"
                  aria-hidden="true"
                />
              ) : (
                <RefreshCw
                  className="w-4 h-4 text-slate-400 animate-spin shrink-0 mt-0.5"
                  aria-hidden="true"
                />
              )}
              <div className="leading-relaxed">
                {testStatus === 'testing' ? t('endpoint.testing') : testMessage}
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-6 py-4 border-t border-slate-800 bg-slate-950/40 flex items-center justify-between">
          <button
            type="button"
            onClick={() => handleSelectPreset('')}
            className="text-xs text-slate-400 hover:text-slate-100 transition cursor-pointer flex items-center gap-1"
          >
            <Globe className="w-3.5 h-3.5" aria-hidden="true" />
            <span>{t('endpoint.resetAuto')}</span>
          </button>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-3.5 py-1.5 rounded-lg text-xs font-medium text-slate-400 hover:text-slate-100 hover:bg-slate-800 transition cursor-pointer"
            >
              {t('endpoint.cancel')}
            </button>
            <button
              type="button"
              onClick={handleSave}
              className="px-4 py-1.5 rounded-lg text-xs font-semibold bg-indigo-600 hover:bg-indigo-500 text-white shadow-sm shadow-indigo-600/30 transition cursor-pointer"
            >
              {t('endpoint.save')}
            </button>
          </div>
        </div>
      </div>
    </ModalDialog>
  )
}
