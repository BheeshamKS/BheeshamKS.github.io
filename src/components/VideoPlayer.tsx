import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import type { KeyboardEvent, MouseEvent } from 'react'
import type { VideoItem } from '../data/videos'
import { videoShareUrl } from '../data/videos'
import { player } from '../data/content'
import {
  animatePlayerClose,
  animatePlayerOpen,
  isMotionReady,
  preloadMotion,
  prefersReducedMotion,
} from '../lib/motion'

type Props = {
  item: VideoItem
  /** Element to focus again when the player closes (the button that opened it). */
  returnFocus?: HTMLElement | null
  onClose: () => void
}

/**
 * Modal video player using the native <dialog> element.
 * - Loads the full mp4 only when opened (the component mounts on Play).
 * - Esc, the Close button, or a click on the backdrop closes it.
 * - Tab is trapped inside the dialog; focus returns to the trigger on close.
 * - If the file fails, the poster and a short message are shown instead.
 */
export default function VideoPlayer({ item, returnFocus, onClose }: Props) {
  const dialogRef = useRef<HTMLDialogElement>(null)
  const triggerRef = useRef<Element | null>(null)
  const closingRef = useRef(false)
  const [failed, setFailed] = useState(false)
  const [copyState, setCopyState] = useState<'idle' | 'copied' | 'failed'>('idle')
  const copyTimer = useRef(0)
  const shareUrl = videoShareUrl(item.slug)

  // Copy the video's public share link (the /video/<slug>/ page). Falls back to
  // a hidden textarea + execCommand when the async clipboard API is unavailable.
  const copyShareLink = useCallback(async () => {
    let ok = false
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(shareUrl)
        ok = true
      }
    } catch {
      ok = false
    }
    if (!ok) {
      const area = document.createElement('textarea')
      area.value = shareUrl
      area.setAttribute('readonly', '')
      area.style.position = 'fixed'
      area.style.top = '0'
      area.style.left = '0'
      area.style.opacity = '0'
      document.body.appendChild(area)
      area.select()
      try {
        ok = document.execCommand('copy')
      } catch {
        ok = false
      }
      area.remove()
    }
    setCopyState(ok ? 'copied' : 'failed')
    window.clearTimeout(copyTimer.current)
    copyTimer.current = window.setTimeout(() => setCopyState('idle'), 2200)
  }, [shareUrl])

  useEffect(() => () => window.clearTimeout(copyTimer.current), [])

  // Open: show the modal, then let GSAP fade and scale the dialog and the
  // backdrop in. Layout effect so the start state is set before first paint.
  // If Play is clicked before GSAP has loaded, the dialog stays closed for a
  // moment until the bundle resolves, then opens with the same timeline. A
  // short guard opens it without animation if the load fails or is too slow,
  // so the click never does nothing.
  useLayoutEffect(() => {
    triggerRef.current =
      returnFocus ??
      (document.activeElement instanceof Element ? document.activeElement : null)
    const dialog = dialogRef.current
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    let cancelled = false
    let guard = 0

    const reveal = (animate: boolean) => {
      if (cancelled || !dialog || dialog.open) return
      if (typeof dialog.showModal === 'function') dialog.showModal()
      else dialog.setAttribute('open', '')
      if (animate) animatePlayerOpen(dialog)
    }

    if (dialog) {
      if (prefersReducedMotion() || isMotionReady()) {
        reveal(isMotionReady())
      } else {
        let settled = false
        const finish = (fallback = false) => {
          if (settled || cancelled) return
          settled = true
          window.clearTimeout(guard)
          reveal(!fallback && isMotionReady())
        }
        preloadMotion().then(() => finish())
        guard = window.setTimeout(() => finish(true), 450)
      }
    }

    return () => {
      cancelled = true
      window.clearTimeout(guard)
      document.body.style.overflow = previousOverflow
      if (dialog && dialog.open) dialog.close()
      const trigger = triggerRef.current as HTMLElement | null
      if (trigger && typeof trigger.focus === 'function') {
        trigger.focus({ preventScroll: true })
      }
    }
  }, [])

  // Close: GSAP fades and scales the dialog, backdrop and close button out,
  // then the dialog unmounts. Reduced motion (or no GSAP) closes at once.
  const close = useCallback(() => {
    const dialog = dialogRef.current
    if (closingRef.current) return
    const animation = dialog ? animatePlayerClose(dialog) : null
    if (!dialog || !animation) {
      onClose()
      return
    }
    closingRef.current = true
    animation.then(onClose)
  }, [onClose])

  const handleCancel = useCallback(
    (event: { preventDefault: () => void }) => {
      event.preventDefault()
      close()
    },
    [close],
  )

  const handleBackdropClick = useCallback(
    (event: MouseEvent<HTMLDialogElement>) => {
      if (event.target === dialogRef.current) close()
    },
    [close],
  )

  const handleKeyDown = useCallback((event: KeyboardEvent<HTMLDialogElement>) => {
    if (event.key !== 'Tab') return
    const dialog = dialogRef.current
    if (!dialog) return
    const nodes = dialog.querySelectorAll<HTMLElement>(
      'button, [href], video[controls], [tabindex]:not([tabindex="-1"])',
    )
    const focusable = Array.from(nodes).filter(
      (el) => !el.hasAttribute('disabled') && el.getClientRects().length > 0,
    )
    if (focusable.length === 0) return
    const first = focusable[0]
    const last = focusable[focusable.length - 1]
    const active = document.activeElement
    if (event.shiftKey) {
      if (active === first || !dialog.contains(active)) {
        event.preventDefault()
        last.focus()
      }
    } else if (active === last || !dialog.contains(active)) {
      event.preventDefault()
      first.focus()
    }
  }, [])

  return (
    <dialog
      ref={dialogRef}
      className="player"
      aria-labelledby="player-title"
      onCancel={handleCancel}
      onClick={handleBackdropClick}
      onKeyDown={handleKeyDown}
    >
      <div className="player-inner">
        <div className="player-head">
          <div>
            <p className="mono player-cat">{item.category}</p>
            <h2 id="player-title" className="player-title">
              {item.title}
            </h2>
          </div>
          <div className="player-tools">
            <button
              type="button"
              className="player-copy"
              data-state={copyState === 'idle' ? undefined : copyState}
              onClick={copyShareLink}
              title={shareUrl}
            >
              {copyState === 'copied'
                ? player.copied
                : copyState === 'failed'
                  ? player.copyFailed
                  : player.copyLink}
            </button>
            <button type="button" className="player-close" onClick={close} autoFocus>
              {player.closeLabel}
            </button>
          </div>
          <span className="visually-hidden" role="status" aria-live="polite">
            {copyState === 'copied' ? player.copiedStatus : ''}
          </span>
        </div>

        <div className="player-stage">
          {failed ? (
            <div className="player-fallback">
              <img
                src={item.poster}
                alt={`Poster for ${item.title}`}
                width={1280}
                height={720}
              />
              <p role="status">{player.loadError}</p>
            </div>
          ) : (
            <video
              key={item.slug}
              src={item.mp4}
              poster={item.poster}
              controls
              autoPlay
              playsInline
              preload="auto"
              aria-label={`${item.title}, full video with sound`}
              onError={() => setFailed(true)}
            />
          )}
        </div>

        {item.description && <p className="player-desc">{item.description}</p>}
      </div>
    </dialog>
  )
}
