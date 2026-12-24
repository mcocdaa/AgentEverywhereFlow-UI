import React, { useCallback, useEffect, useId, useRef, useState } from 'react'
import { Crop, Globe, Layers, Monitor, RefreshCw, X } from 'lucide-react'
import { api } from '../api/client'
import type {
  CdpTargetInfo,
  CreateSessionRequest,
  ExecutionMode,
  PermissionMode,
  TargetInfo,
} from '../api/types'
import { useLanguage } from '../i18n/LanguageContext'
import type { TranslationKey } from '../i18n/translations'
import { ModalDialog } from './ModalDialog'
import { Tooltip } from './Tooltip'
import { CdpTargetsTab } from './new-session/CdpTargetsTab'
import { OsTargetsTab, type TargetFilterType } from './new-session/OsTargetsTab'
import { RegionCropTab, type RegionFormState } from './new-session/RegionCropTab'
import { SessionOptionsSection } from './new-session/SessionOptionsSection'

interface NewSessionModalProps {
  isOpen: boolean
  onClose: () => void
  onSessionCreated: (sessionId: string) => void
}

type PickerTab = 'screens_windows' | 'region' | 'cdp'

export const NewSessionModal: React.FC<NewSessionModalProps> = ({
  isOpen,
  onClose,
  onSessionCreated,
}) => {
  const { t } = useLanguage()
  const baseId = useId()
  const titleId = `${baseId}-title`
  const tabIds: Record<PickerTab, string> = {
    screens_windows: `${baseId}-tab-screens`,
    region: `${baseId}-tab-region`,
    cdp: `${baseId}-tab-cdp`,
  }
  const tabRefs = useRef<Partial<Record<PickerTab, HTMLButtonElement | null>>>({})

  const [activeTab, setActiveTab] = useState<PickerTab>('screens_windows')

  const [targets, setTargets] = useState<TargetInfo[]>([])
  const [selectedTargetIds, setSelectedTargetIds] = useState<string[]>([])
  const [filterType, setFilterType] = useState<TargetFilterType>('all')
  const [thumbnailNonce, setThumbnailNonce] = useState<number>(() => Date.now())
  const [failedThumbs, setFailedThumbs] = useState<Record<string, boolean>>({})
  const [loadingTargets, setLoadingTargets] = useState(false)
  const [refreshedNotice, setRefreshedNotice] = useState(false)

  const [region, setRegion] = useState<RegionFormState>({
    x: '100',
    y: '100',
    width: '1280',
    height: '720',
    title: '',
  })

  const [cdpEndpoint, setCdpEndpoint] = useState('http://127.0.0.1:9222')
  const [cdpTargets, setCdpTargets] = useState<CdpTargetInfo[]>([])
  const [selectedCdpId, setSelectedCdpId] = useState<string>('')
  const [loadingCdp, setLoadingCdp] = useState(false)
  const [cdpLoadedOnce, setCdpLoadedOnce] = useState(false)
  const [copiedCdpCmd, setCopiedCdpCmd] = useState(false)

  const [mode, setMode] = useState<ExecutionMode>('minimal')
  const [permissionMode, setPermissionMode] = useState<PermissionMode>('auto')
  const [submitting, setSubmitting] = useState(false)
  const [errorState, setErrorState] = useState<{ key?: TranslationKey; raw?: string } | null>(null)

  const resolvedError = errorState
    ? errorState.key
      ? t(errorState.key)
      : errorState.raw || null
    : null

  const fetchTargets = useCallback(async () => {
    setLoadingTargets(true)
    setErrorState(null)
    const startTime = Date.now()
    try {
      const data = await api.listTargets()
      setTargets(data)
      setFailedThumbs({})
      setThumbnailNonce(Date.now())

      const elapsed = Date.now() - startTime
      if (elapsed < 300) {
        await new Promise((r) => setTimeout(r, 300 - elapsed))
      }

      setSelectedTargetIds((curr) => {
        if (data.length === 0) return []
        const valid = curr.filter((id) => data.some((item) => item.target_id === id))
        if (valid.length > 0) return valid

        const userApp = data.find(
          (item) =>
            item.target_type === 'window' && !item.title.includes('AgentEverywhereFlow Studio'),
        )
        if (userApp) return [userApp.target_id]

        const display = data.find((item) => item.target_type === 'display')
        if (display) return [display.target_id]

        return [data[0].target_id]
      })

      setRefreshedNotice(true)
      window.setTimeout(() => setRefreshedNotice(false), 1800)
    } catch (err: unknown) {
      const rawMsg = err instanceof Error ? err.message : ''
      const isGenericErr =
        !rawMsg || /^(Failed to fetch|NetworkError|HTTP \d+|Load failed)/i.test(rawMsg)
      setErrorState(
        isGenericErr ? { key: 'newSession.fetchTargetsError' } : { raw: rawMsg },
      )
    } finally {
      setLoadingTargets(false)
    }
  }, [])

  const fetchCdpTargets = useCallback(
    async (endpointOverride?: string) => {
      setLoadingCdp(true)
      setErrorState(null)
      try {
        const res = await api.listCdpTargets(endpointOverride ?? cdpEndpoint)
        setCdpTargets(res.targets)
        setCdpLoadedOnce(true)
        setSelectedCdpId((curr) => {
          if (res.targets.length === 0) return ''
          if (res.targets.some((item) => item.target_id === curr)) return curr
          return res.targets[0].target_id
        })
      } catch (err: unknown) {
        const rawMsg = err instanceof Error ? err.message : ''
        const isGenericErr =
          !rawMsg || /^(Failed to fetch|NetworkError|HTTP \d+|Load failed)/i.test(rawMsg)
        setCdpTargets([])
        setCdpLoadedOnce(true)
        setErrorState(isGenericErr ? { key: 'newSession.cdpFetchError' } : { raw: rawMsg })
      } finally {
        setLoadingCdp(false)
      }
    },
    [cdpEndpoint],
  )

  useEffect(() => {
    if (isOpen) {
      setErrorState(null)
      void fetchTargets()
    }
  }, [isOpen, fetchTargets])

  useEffect(() => {
    if (isOpen && activeTab === 'cdp' && !cdpLoadedOnce) {
      void fetchCdpTargets()
    }
  }, [isOpen, activeTab, cdpLoadedOnce, fetchCdpTargets])

  const handleCardSelect = (targetId: string, multiToggle: boolean) => {
    setErrorState(null)
    setSelectedTargetIds((prev) => {
      if (multiToggle || prev.length > 1) {
        return prev.includes(targetId)
          ? prev.filter((id) => id !== targetId)
          : [...prev, targetId]
      }
      return [targetId]
    })
  }

  const handleCheckboxToggle = (targetId: string) => {
    setErrorState(null)
    setSelectedTargetIds((prev) =>
      prev.includes(targetId) ? prev.filter((id) => id !== targetId) : [...prev, targetId],
    )
  }

  const handleTabKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    const order: PickerTab[] = ['screens_windows', 'region', 'cdp']
    const idx = order.indexOf(activeTab)
    let nextIdx = -1
    if (e.key === 'ArrowRight') nextIdx = (idx + 1) % order.length
    else if (e.key === 'ArrowLeft') nextIdx = (idx - 1 + order.length) % order.length
    else if (e.key === 'Home') nextIdx = 0
    else if (e.key === 'End') nextIdx = order.length - 1

    if (nextIdx >= 0) {
      e.preventDefault()
      const nextTab = order[nextIdx]
      setActiveTab(nextTab)
      setErrorState(null)
      tabRefs.current[nextTab]?.focus()
    }
  }

  const handleCopyCdpCmd = (cmd: string) => {
    navigator.clipboard
      .writeText(cmd)
      .then(() => {
        setCopiedCdpCmd(true)
        window.setTimeout(() => setCopiedCdpCmd(false), 1800)
      })
      .catch(() => {})
  }

  const parsedRegion = {
    x: Number.parseInt(region.x, 10) || 0,
    y: Number.parseInt(region.y, 10) || 0,
    width: Number.parseInt(region.width, 10) || 0,
    height: Number.parseInt(region.height, 10) || 0,
  }
  const isRegionValid = parsedRegion.width >= 64 && parsedRegion.height >= 64

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault()
    setErrorState(null)

    let payload: CreateSessionRequest

    if (activeTab === 'screens_windows') {
      if (selectedTargetIds.length === 0) {
        setErrorState({ key: 'newSession.selectTargetError' })
        return
      }
      payload = {
        target_id: selectedTargetIds[0],
        ...(selectedTargetIds.length > 1 ? { target_ids: selectedTargetIds } : {}),
        mode,
        permission_mode: permissionMode,
      }
    } else if (activeTab === 'region') {
      if (!isRegionValid) {
        setErrorState({ key: 'newSession.regionInvalidError' })
        return
      }
      const trimmedTitle = region.title.trim()
      payload = {
        target_id: `region:${parsedRegion.x},${parsedRegion.y},${parsedRegion.width},${parsedRegion.height}`,
        region: {
          ...parsedRegion,
          ...(trimmedTitle ? { title: trimmedTitle } : {}),
        },
        mode,
        permission_mode: permissionMode,
      }
    } else {
      const selectedCdp = cdpTargets.find((item) => item.target_id === selectedCdpId)
      if (!selectedCdp) {
        setErrorState({ key: 'newSession.cdpSelectError' })
        return
      }
      payload = {
        target_id: selectedCdp.target_id,
        cdp_ws_url: selectedCdp.ws_url,
        mode,
        permission_mode: permissionMode,
      }
    }

    setSubmitting(true)
    try {
      const session = await api.createSession(payload)
      onSessionCreated(session.session_id)
      onClose()
    } catch (err: unknown) {
      const rawMsg = err instanceof Error ? err.message : ''
      const isGenericErr =
        !rawMsg || /^(Failed to fetch|NetworkError|HTTP \d+|Load failed)/i.test(rawMsg)
      setErrorState(
        isGenericErr ? { key: 'newSession.createSessionError' } : { raw: rawMsg },
      )
    } finally {
      setSubmitting(false)
    }
  }

  const tabs: Array<{ id: PickerTab; label: string; icon: React.ReactNode }> = [
    {
      id: 'screens_windows',
      label: t('newSession.tabScreensWindows'),
      icon: <Monitor className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />,
    },
    {
      id: 'region',
      label: t('newSession.tabRegion'),
      icon: <Crop className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />,
    },
    {
      id: 'cdp',
      label: t('newSession.tabCdp'),
      icon: <Globe className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />,
    },
  ]

  const launchLabel =
    activeTab === 'screens_windows' && selectedTargetIds.length > 1
      ? t('newSession.launchMultiSession').replace('{count}', String(selectedTargetIds.length))
      : t('newSession.launchSession')

  return (
    <ModalDialog isOpen={isOpen} onClose={onClose} labelledBy={titleId} className="w-full max-w-3xl">
      <form
        onSubmit={handleCreate}
        noValidate
        className="bg-slate-900 border border-slate-800 rounded-2xl w-full shadow-2xl flex flex-col max-h-[92dvh] overflow-hidden"
      >
        <div className="px-5 lg:px-6 py-3.5 border-b border-slate-800 flex items-center justify-between gap-3 shrink-0 bg-slate-950/40">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-8 h-8 rounded-lg bg-indigo-500/15 text-indigo-400 flex items-center justify-center border border-indigo-500/30 shrink-0">
              <Layers className="w-4 h-4" aria-hidden="true" />
            </div>
            <div className="min-w-0">
              <h1 id={titleId} className="text-sm lg:text-base font-semibold text-slate-100 truncate">
                {t('newSession.title')}
              </h1>
            </div>
          </div>
          <Tooltip content={t('newSession.close')}>
            <button
              type="button"
              onClick={onClose}
              aria-label={t('newSession.close')}
              className="p-1.5 rounded-lg text-slate-400 hover:text-slate-100 hover:bg-slate-800 transition cursor-pointer shrink-0"
            >
              <X className="w-5 h-5" aria-hidden="true" />
            </button>
          </Tooltip>
        </div>

        <div className="p-4 lg:p-6 space-y-4 lg:space-y-5 overflow-y-auto flex-1 min-h-0">
          {resolvedError && (
            <div
              role="alert"
              className="p-3 text-xs bg-rose-500/10 border border-rose-500/30 text-rose-300 rounded-xl"
            >
              {resolvedError}
            </div>
          )}

          <section className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-semibold text-slate-300 uppercase tracking-wider">
                {t('newSession.selectTarget')}
              </span>
              {activeTab === 'screens_windows' && selectedTargetIds.length > 1 && (
                <div className="flex items-center gap-2">
                  <span className="text-[11px] font-medium text-indigo-300 bg-indigo-500/15 border border-indigo-500/30 px-2 py-0.5 rounded-full whitespace-nowrap">
                    {t('newSession.multiSelectedBadge').replace(
                      '{count}',
                      String(selectedTargetIds.length),
                    )}
                  </span>
                  <button
                    type="button"
                    onClick={() => setSelectedTargetIds((prev) => prev.slice(0, 1))}
                    className="text-[11px] text-slate-400 hover:text-slate-200 underline underline-offset-2 cursor-pointer whitespace-nowrap"
                  >
                    {t('newSession.clearSelection')}
                  </button>
                </div>
              )}
            </div>

            <div
              role="tablist"
              aria-label={t('newSession.targetSourceTabs')}
              onKeyDown={handleTabKeyDown}
              className="flex items-center gap-1 border-b border-slate-800 overflow-x-auto"
              {...({ focusgroup: 'tablist nomemory' } as Record<string, string>)}
            >
              {tabs.map((tab) => {
                const isSelected = activeTab === tab.id
                return (
                  <button
                    key={tab.id}
                    ref={(el) => {
                      tabRefs.current[tab.id] = el
                    }}
                    type="button"
                    role="tab"
                    id={tabIds[tab.id]}
                    aria-selected={isSelected}
                    tabIndex={isSelected ? 0 : -1}
                    onClick={() => {
                      setActiveTab(tab.id)
                      setErrorState(null)
                    }}
                    className={`aef-tab flex items-center gap-1.5 px-3.5 py-2.5 text-xs font-medium whitespace-nowrap shrink-0 transition cursor-pointer ${
                      isSelected ? 'text-indigo-300' : 'text-slate-400 hover:text-slate-200'
                    }`}
                    {...(isSelected ? ({ focusgroupstart: '' } as Record<string, string>) : {})}
                  >
                    {tab.icon}
                    <span>{tab.label}</span>
                  </button>
                )
              })}
            </div>

            <div
              role="tabpanel"
              aria-labelledby={tabIds.screens_windows}
              hidden={activeTab !== 'screens_windows'}
            >
              {activeTab === 'screens_windows' && (
                <OsTargetsTab
                  targets={targets}
                  selectedTargetIds={selectedTargetIds}
                  filterType={filterType}
                  thumbnailNonce={thumbnailNonce}
                  failedThumbs={failedThumbs}
                  loadingTargets={loadingTargets}
                  refreshedNotice={refreshedNotice}
                  onFilterChange={setFilterType}
                  onRefresh={() => void fetchTargets()}
                  onCardSelect={handleCardSelect}
                  onCheckboxToggle={handleCheckboxToggle}
                  onThumbError={(id) =>
                    setFailedThumbs((prev) => ({ ...prev, [id]: true }))
                  }
                />
              )}
            </div>

            <div role="tabpanel" aria-labelledby={tabIds.region} hidden={activeTab !== 'region'}>
              {activeTab === 'region' && (
                <RegionCropTab
                  baseId={baseId}
                  region={region}
                  parsedRegion={parsedRegion}
                  onChange={(patch) => setRegion((prev) => ({ ...prev, ...patch }))}
                  onClearError={() => setErrorState(null)}
                />
              )}
            </div>

            <div role="tabpanel" aria-labelledby={tabIds.cdp} hidden={activeTab !== 'cdp'}>
              {activeTab === 'cdp' && (
                <CdpTargetsTab
                  baseId={baseId}
                  endpoint={cdpEndpoint}
                  targets={cdpTargets}
                  selectedCdpId={selectedCdpId}
                  loading={loadingCdp}
                  copiedCmd={copiedCdpCmd}
                  onEndpointChange={setCdpEndpoint}
                  onScan={(ep) => void fetchCdpTargets(ep)}
                  onSelect={(id) => {
                    setSelectedCdpId(id)
                    setErrorState(null)
                  }}
                  onCopyCmd={handleCopyCdpCmd}
                />
              )}
            </div>
          </section>

          <SessionOptionsSection
            mode={mode}
            permissionMode={permissionMode}
            onModeChange={setMode}
            onPermissionChange={setPermissionMode}
          />
        </div>

        <div className="px-5 lg:px-6 py-3.5 border-t border-slate-800 bg-slate-950/60 flex items-center justify-end gap-3 shrink-0">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-1.5 lg:py-2 rounded-lg text-xs font-medium text-slate-300 hover:text-slate-100 hover:bg-slate-800 transition cursor-pointer whitespace-nowrap"
          >
            {t('newSession.cancel')}
          </button>
          <button
            type="submit"
            disabled={submitting}
            className="px-5 py-1.5 lg:py-2 rounded-lg text-xs font-semibold bg-indigo-600 hover:bg-indigo-500 text-white shadow-md shadow-indigo-600/30 transition disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2 cursor-pointer whitespace-nowrap"
          >
            {submitting ? (
              <>
                <RefreshCw className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
                <span>{t('newSession.bindingSession')}</span>
              </>
            ) : (
              <span>{launchLabel}</span>
            )}
          </button>
        </div>
      </form>
    </ModalDialog>
  )
}
