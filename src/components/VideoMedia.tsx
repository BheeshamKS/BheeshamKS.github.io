import { useEffect, useRef, useState } from 'react'
import type { VideoItem } from '../data/videos'
import { useReducedMotion } from '../hooks/useReducedMotion'

type Props = {
  item: Pick<VideoItem, 'slug' | 'poster' | 'preview'>
  /** Empty string when the media is decorative (for example inside a labelled button). */
  alt: string
  /** Load the preview right away (hero). Otherwise it loads only when near the screen. */
  eager?: boolean
  /**
   * Fade the video out to the poster just before the loop point, then fade it
   * back in at the start. Use when the clip does not end on its first frame.
   */
  fadeLoop?: boolean
  className?: string
}

/**
 * Poster first. The muted preview loop loads when the media is near the screen
 * (IntersectionObserver, 400px margin) and plays only while it is visible.
 * With reduced motion, the preview never loads; the poster stays.
 * If the preview fails, the poster stays and no error is thrown.
 */
export default function VideoMedia({ item, alt, eager = false, fadeLoop = false, className }: Props) {
  const reduced = useReducedMotion()
  const wrapRef = useRef<HTMLDivElement>(null)
  const videoRef = useRef<HTMLVideoElement>(null)
  const [near, setNear] = useState(eager)
  const [failed, setFailed] = useState(false)

  // 1. Load the preview when near the screen.
  useEffect(() => {
    if (reduced || failed || near) return
    const el = wrapRef.current
    if (!el) return
    if (typeof IntersectionObserver === 'undefined') {
      setNear(true)
      return
    }
    const io = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            setNear(true)
            io.disconnect()
            break
          }
        }
      },
      { rootMargin: '400px 0px' },
    )
    io.observe(el)
    return () => io.disconnect()
  }, [reduced, failed, near])

  // 2. Play only while visible; pause when scrolled away.
  useEffect(() => {
    const v = videoRef.current
    const el = wrapRef.current
    if (!v || !el || !near || failed || reduced) return

    const start = () => {
      v.muted = true
      const p = v.play()
      if (p && typeof p.catch === 'function') p.catch(() => {})
    }

    // Fade out to the poster before the loop point and back in at the start,
    // so a clip that ends on a different frame loops without a hard cut.
    let lastT = v.currentTime
    const onTime = () => {
      const d = v.duration
      if (!Number.isFinite(d) || d <= 0) return
      const t = v.currentTime
      if (t + 0.5 < lastT) {
        // Wrapped to the start. The poster is the first frame.
        v.style.opacity = '0'
        requestAnimationFrame(() => {
          requestAnimationFrame(() => {
            v.style.opacity = ''
          })
        })
      } else if (d - t <= 0.9) {
        v.style.opacity = '0'
      } else {
        v.style.opacity = ''
      }
      lastT = t
    }
    if (fadeLoop) v.addEventListener('timeupdate', onTime)

    if (typeof IntersectionObserver === 'undefined') {
      start()
      return () => {
        v.pause()
        if (fadeLoop) v.removeEventListener('timeupdate', onTime)
      }
    }

    const io = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) start()
          else v.pause()
        }
      },
      { threshold: 0.2 },
    )
    io.observe(el)
    return () => {
      io.disconnect()
      v.pause()
      if (fadeLoop) v.removeEventListener('timeupdate', onTime)
      v.style.opacity = ''
    }
  }, [near, failed, reduced, fadeLoop])

  const showVideo = near && !reduced && !failed

  return (
    <div ref={wrapRef} className={`media${className ? ` ${className}` : ''}`}>
      <img
        src={item.poster}
        alt={alt}
        width={1280}
        height={720}
        loading={eager ? 'eager' : 'lazy'}
        decoding="async"
        fetchPriority={eager ? 'high' : 'auto'}
        draggable={false}
      />
      {showVideo && (
        <video
          ref={videoRef}
          src={item.preview}
          className={`media-video${fadeLoop ? ' media-video--loopfade' : ''}`}
          poster={item.poster}
          muted
          loop
          playsInline
          preload="auto"
          tabIndex={-1}
          aria-hidden="true"
          disablePictureInPicture
          onError={() => setFailed(true)}
        />
      )}
    </div>
  )
}
