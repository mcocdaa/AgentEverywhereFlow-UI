import type { ReactNode } from 'react'
import { useCallback, useEffect, useId, useRef, useState } from 'react'

export type TooltipSide = 'top' | 'bottom'

interface TooltipProps {
  content: string | null | undefined
  side?: TooltipSide
  className?: string
  children: ReactNode
}

const VIEWPORT_MARGIN = 8
const TRIGGER_GAP = 8

/**
 * Shared top-layer popover="manual" tooltip primitive with viewport clamping.
 * Satisfies WCAG 1.4.13 (hoverable, persistent, dismissible via Escape without
 * closing a parent <dialog>) and prevents clipping inside scroll containers.
 */
export function Tooltip({
  content,
  side = 'top',
  className = 'inline-flex',
  children,
}: TooltipProps) {
  const tipId = useId()
  const triggerRef = useRef<HTMLSpanElement | null>(null)
  const popoverRef = useRef<HTMLDivElement | null>(null)
  const hideTimerRef = useRef<number | null>(null)
  const [open, setOpen] = useState(false)

  const clearHideTimer = useCallback(() => {
    if (hideTimerRef.current !== null) {
      window.clearTimeout(hideTimerRef.current)
      hideTimerRef.current = null
    }
  }, [])

  const positionTooltip = useCallback(() => {
    const trigger = triggerRef.current
    const tip = popoverRef.current
    if (!trigger || !tip) return

    const triggerRect = trigger.getBoundingClientRect()
    const tipRect = tip.getBoundingClientRect()
    const vw = window.innerWidth
    const vh = window.innerHeight

    let left = triggerRect.left + (triggerRect.width - tipRect.width) / 2
    left = Math.max(
      VIEWPORT_MARGIN,
      Math.min(left, vw - tipRect.width - VIEWPORT_MARGIN),
    )

    const topCandidate = triggerRect.top - tipRect.height - TRIGGER_GAP
    const bottomCandidate = triggerRect.bottom + TRIGGER_GAP

    let top: number
    if (side === 'bottom') {
      top =
        bottomCandidate + tipRect.height <= vh - VIEWPORT_MARGIN
          ? bottomCandidate
          : topCandidate >= VIEWPORT_MARGIN
            ? topCandidate
            : Math.max(
                VIEWPORT_MARGIN,
                Math.min(bottomCandidate, vh - tipRect.height - VIEWPORT_MARGIN),
              )
    } else {
      top =
        topCandidate >= VIEWPORT_MARGIN
          ? topCandidate
          : bottomCandidate + tipRect.height <= vh - VIEWPORT_MARGIN
            ? bottomCandidate
            : Math.max(
                VIEWPORT_MARGIN,
                Math.min(topCandidate, vh - tipRect.height - VIEWPORT_MARGIN),
              )
    }

    tip.style.left = `${Math.round(left)}px`
    tip.style.top = `${Math.round(top)}px`
  }, [side])

  const showNow = useCallback(() => {
    if (!content) return
    clearHideTimer()
    setOpen(true)
  }, [content, clearHideTimer])

  const hideNow = useCallback(() => {
    clearHideTimer()
    setOpen(false)
  }, [clearHideTimer])

  const scheduleHide = useCallback(() => {
    clearHideTimer()
    hideTimerRef.current = window.setTimeout(() => {
      setOpen(false)
      hideTimerRef.current = null
    }, 80)
  }, [clearHideTimer])

  useEffect(() => {
    return () => {
      clearHideTimer()
    }
  }, [clearHideTimer])

  useEffect(() => {
    const tip = popoverRef.current
    if (!tip) return

    if (open && content) {
      try {
        if (typeof tip.showPopover === 'function' && !tip.matches(':popover-open')) {
          tip.showPopover()
        }
      } catch {
        // Fallback if top-layer popover API is unavailable in the host runtime
      }
      positionTooltip()

      const handleReposition = () => positionTooltip()
      const handleKeyDown = (e: KeyboardEvent) => {
        if (e.isComposing || e.keyCode === 229) return
        if (e.key === 'Escape') {
          e.preventDefault()
          e.stopPropagation()
          hideNow()
        }
      }

      window.addEventListener('resize', handleReposition)
      window.addEventListener('scroll', handleReposition, true)
      window.addEventListener('keydown', handleKeyDown, true)
      return () => {
        window.removeEventListener('resize', handleReposition)
        window.removeEventListener('scroll', handleReposition, true)
        window.removeEventListener('keydown', handleKeyDown, true)
      }
    }

    try {
      if (typeof tip.hidePopover === 'function' && tip.matches(':popover-open')) {
        tip.hidePopover()
      }
    } catch {
      // Ignore already-closed or unsupported popover state
    }
    return undefined
  }, [open, content, positionTooltip, hideNow])

  if (!content) {
    return <>{children}</>
  }

  return (
    <span
      ref={triggerRef}
      className={className}
      aria-describedby={open ? tipId : undefined}
      onPointerEnter={showNow}
      onPointerLeave={scheduleHide}
      onFocus={showNow}
      onBlur={hideNow}
    >
      {children}
      <div
        ref={popoverRef}
        id={tipId}
        role="tooltip"
        popover="manual"
        onPointerEnter={clearHideTimer}
        onPointerLeave={scheduleHide}
        className={`aef-tooltip${open ? ' aef-tooltip-open' : ''}`}
      >
        {content}
      </div>
    </span>
  )
}
