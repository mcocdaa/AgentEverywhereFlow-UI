import React, { useEffect, useMemo, useState } from 'react'
import {
  Download,
  Globe,
  Moon,
  Plus,
  RotateCcw,
  Server,
  Settings,
  ShieldAlert,
  ShieldCheck,
  Sun,
  Tv,
} from 'lucide-react'
import type { PermissionMode, SessionDetail, SessionSummary } from '../api/types'
import type { ConnectionStatus } from '../hooks/useSessionSocket'
import { useLanguage } from '../i18n/LanguageContext'
import { SessionSelector } from './SessionSelector'
import { Tooltip } from './Tooltip'

interface HeaderProps {
  sessions: SessionSummary[]
  activeSession: SessionDetail | null
  activeSessionId: string | null
  backendOnline: boolean
  connectionStatus: ConnectionStatus
  backendVersion: string | null
  permissionMode: PermissionMode
  apiKeyUnconfigured?: boolean
  onSelectSession: (sessionId: string) => void
  onOpenNewSessionModal: () => void
  onTogglePermission: () => void
  onOpenExportModal: () => void
  onResetSession: () => void
  onOpenEndpointModal: () => void
  onOpenSettingsModal: () => void
  onDeleteSession: (sessionId: string) => Promise<void>
  onRenameSession: (sessionId: string, newTitle: string) => Promise<void>
}

type ThemeMode = 'dark' | 'light'

function readInitialTheme(): ThemeMode {
  if (typeof window === 'undefined') return 'dark'
  try {
    const saved = window.localStorage.getItem('aef_theme')
    if (saved === 'light' || saved === 'dark') return saved
  } catch {
    // Ignore restricted storage environments
  }
  return document.documentElement.dataset.theme === 'light' ? 'light' : 'dark'
}

export const Header: React.FC<HeaderProps> = ({
  sessions,
  activeSession,
  activeSessionId,
  backendOnline,
  connectionStatus,
  backendVersion,
  permissionMode,
  apiKeyUnconfigured = false,
  onSelectSession,
  onOpenNewSessionModal,
  onTogglePermission,
  onOpenExportModal,
  onResetSession,
  onOpenEndpointModal,
  onOpenSettingsModal,
  onDeleteSession,
  onRenameSession,
}) => {
  const { t, language, toggleLanguage } = useLanguage()
  const [theme, setTheme] = useState<ThemeMode>(() => readInitialTheme())

  useEffect(() => {
    document.title = t('header.title')
  }, [language, t])

  useEffect(() => {
    document.documentElement.dataset.theme = theme
    document.documentElement.classList.toggle('dark', theme === 'dark')
    try {
      window.localStorage.setItem('aef_theme', theme)
    } catch {
      // Ignore restricted storage environments
    }
  }, [theme])

  const toggleTheme = () => {
    setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'))
  }

  // Silence on healthy state: render status indicator only when degraded or offline
  const degradedStatus = useMemo(() => {
    if (!backendOnline) {
      return {
        label: t('header.offline'),
        dotClass: 'bg-rose-500 shadow-[0_0_8px_rgba(244,63,94,0.6)]',
        pillClass:
          'text-rose-700 dark:text-rose-300 bg-rose-500/10 border-rose-500/35 hover:bg-rose-500/20',
        tooltip: t('header.offlineTooltip'),
      }
    }
    if (!activeSessionId || connectionStatus === 'connected') {
      return null
    }
    if (connectionStatus === 'connecting') {
      return {
        label: t('header.syncing'),
        dotClass: 'bg-amber-400 animate-pulse',
        pillClass:
          'text-amber-700 dark:text-amber-300 bg-amber-500/10 border-amber-500/35 hover:bg-amber-500/20',
        tooltip: backendVersion
          ? `${t('header.syncingTooltip')} (v${backendVersion})`
          : t('header.syncingTooltip'),
      }
    }
    return {
      label: t('header.connecting'),
      dotClass: 'bg-amber-500',
      pillClass:
        'text-amber-700 dark:text-amber-300 bg-amber-500/10 border-amber-500/35 hover:bg-amber-500/20',
      tooltip: backendVersion
        ? `${t('header.connectingTooltip')} (v${backendVersion})`
        : t('header.connectingTooltip'),
    }
  }, [backendOnline, activeSessionId, connectionStatus, backendVersion, t])

  return (
    <header className="h-14 border-b border-slate-800 bg-slate-900/90 backdrop-blur-md px-3 lg:px-5 flex items-center justify-between gap-2 lg:gap-3 relative sticky top-0 z-40 select-none">
      {/* Left: Brand & Degraded-Only Status */}
      <div className="flex items-center gap-2 lg:gap-3 min-w-0 shrink-0">
        <div className="flex items-center gap-2 shrink-0">
          <div className="w-8 h-8 rounded-lg bg-gradient-to-tr from-indigo-600 via-indigo-500 to-purple-500 flex items-center justify-center shadow-sm shadow-indigo-500/20 ring-1 ring-white/20">
            <Tv className="w-4 h-4 text-white" aria-hidden="true" />
          </div>
          <span className="font-bold text-sm lg:text-base tracking-tight text-slate-100 whitespace-nowrap">
            AgentEverywhere<span className="text-indigo-500 dark:text-indigo-400">Flow</span>
          </span>
        </div>

        {degradedStatus && (
          <Tooltip content={degradedStatus.tooltip} side="bottom">
            <button
              type="button"
              onClick={onOpenEndpointModal}
              className={`flex items-center gap-1.5 text-xs px-2.5 py-1 rounded-full border transition cursor-pointer shrink-0 whitespace-nowrap font-medium ${degradedStatus.pillClass}`}
            >
              <span className={`w-2 h-2 rounded-full shrink-0 ${degradedStatus.dotClass}`} />
              <span>{degradedStatus.label}</span>
              <Server className="w-3 h-3 shrink-0 opacity-80" aria-hidden="true" />
            </button>
          </Tooltip>
        )}
      </div>

      {/* Center: Session Switcher & Primary Session Actions */}
      <div className="flex-1 flex items-center justify-center gap-1.5 lg:gap-2 min-w-0">
        <SessionSelector
          sessions={sessions}
          activeSessionId={activeSessionId}
          activeSession={activeSession}
          onSelectSession={onSelectSession}
          onOpenNewSessionModal={onOpenNewSessionModal}
          onDeleteSession={onDeleteSession}
          onRenameSession={onRenameSession}
        />

        <Tooltip content={t('header.newSession')} side="bottom">
          <button
            type="button"
            onClick={onOpenNewSessionModal}
            className="flex items-center gap-1.5 px-2.5 lg:px-3 py-1.5 rounded-lg text-xs font-medium bg-indigo-600 hover:bg-indigo-500 text-white shadow-sm shadow-indigo-600/25 whitespace-nowrap transition active:scale-95 cursor-pointer shrink-0"
          >
            <Plus className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span>{t('header.newSession')}</span>
          </button>
        </Tooltip>

        {activeSession && (
          <Tooltip content={t('header.resetTooltip')} side="bottom">
            <button
              type="button"
              onClick={onResetSession}
              aria-label={t('header.resetTooltip')}
              className="w-8 h-8 flex items-center justify-center rounded-lg text-slate-400 hover:text-slate-100 hover:bg-slate-800 border border-slate-800 transition active:scale-95 cursor-pointer shrink-0"
            >
              <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          </Tooltip>
        )}
      </div>

      {/* Right: Permission Mode, Export, Locale, Theme & Consolidated Settings */}
      <div className="flex items-center gap-1.5 shrink-0">
        <Tooltip
          content={
            permissionMode === 'manual'
              ? t('header.permissionManualTooltip')
              : t('header.permissionAutoTooltip')
          }
          side="bottom"
        >
          <button
            type="button"
            onClick={onTogglePermission}
            className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-semibold border whitespace-nowrap shrink-0 transition cursor-pointer ${
              permissionMode === 'manual'
                ? 'bg-amber-500/10 text-amber-700 dark:text-amber-300 border-amber-500/40 hover:bg-amber-500/20'
                : 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border-emerald-500/40 hover:bg-emerald-500/20'
            }`}
          >
            {permissionMode === 'manual' ? (
              <>
                <ShieldAlert
                  className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400 shrink-0"
                  aria-hidden="true"
                />
                <span>{t('header.permissionManual')}</span>
              </>
            ) : (
              <>
                <ShieldCheck
                  className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0"
                  aria-hidden="true"
                />
                <span>{t('header.permissionAuto')}</span>
              </>
            )}
          </button>
        </Tooltip>

        <Tooltip content={t('header.exportTooltip')} side="bottom">
          <button
            type="button"
            onClick={onOpenExportModal}
            disabled={!activeSession}
            aria-label={t('header.exportTooltip')}
            className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium bg-slate-800/80 hover:bg-slate-700/70 text-slate-200 border border-slate-700/60 whitespace-nowrap shrink-0 transition disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
          >
            <Download className="w-3.5 h-3.5 text-slate-400 shrink-0" aria-hidden="true" />
            <span className="hidden xl:inline">{t('header.export')}</span>
          </button>
        </Tooltip>

        <Tooltip content={t('header.language')} side="bottom">
          <button
            type="button"
            data-action="toggle-locale"
            onClick={toggleLanguage}
            aria-label={t('header.language')}
            className="flex items-center gap-1.5 h-8 px-2.5 rounded-lg text-xs text-slate-300 bg-slate-950/60 hover:bg-slate-800 hover:text-slate-100 border border-slate-800 transition cursor-pointer shrink-0 font-medium whitespace-nowrap"
          >
            <Globe className="w-3.5 h-3.5 text-indigo-500 dark:text-indigo-400 shrink-0" aria-hidden="true" />
            <span className="locale-toggle-badge">
              {language === 'zh' ? t('header.langEn') : t('header.langZh')}
            </span>
          </button>
        </Tooltip>

        <Tooltip
          content={theme === 'dark' ? t('header.themeToLight') : t('header.themeToDark')}
          side="bottom"
        >
          <button
            type="button"
            data-action="toggle-theme"
            onClick={toggleTheme}
            aria-label={theme === 'dark' ? t('header.themeToLight') : t('header.themeToDark')}
            className="w-8 h-8 flex items-center justify-center rounded-lg text-slate-300 hover:text-slate-100 bg-slate-950/60 hover:bg-slate-800 border border-slate-800 transition cursor-pointer shrink-0"
          >
            {theme === 'dark' ? (
              <Sun className="w-4 h-4" aria-hidden="true" />
            ) : (
              <Moon className="w-4 h-4" aria-hidden="true" />
            )}
          </button>
        </Tooltip>

        <Tooltip
          content={
            apiKeyUnconfigured
              ? t('header.modelSettingsUnconfiguredTooltip')
              : t('header.modelSettingsTooltip')
          }
          side="bottom"
        >
          <button
            type="button"
            onClick={onOpenSettingsModal}
            aria-label={
              apiKeyUnconfigured
                ? t('header.modelSettingsUnconfiguredTooltip')
                : t('header.modelSettingsTooltip')
            }
            className="relative w-8 h-8 flex items-center justify-center rounded-lg text-slate-300 hover:text-slate-100 bg-slate-800/80 hover:bg-slate-700/70 border border-slate-700/60 transition cursor-pointer shrink-0"
          >
            <Settings className="w-4 h-4" aria-hidden="true" />
            {apiKeyUnconfigured && (
              <span className="w-2 h-2 rounded-full bg-amber-400 ring-2 ring-slate-900 absolute -top-0.5 -right-0.5" />
            )}
          </button>
        </Tooltip>
      </div>
    </header>
  )
}
