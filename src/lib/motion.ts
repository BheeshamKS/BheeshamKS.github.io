/**
 * Motion for the portfolio.
 *
 * - Content is visible by default. Every start state is set from JS, so the
 *   page works without JS and shows everything at once with reduced motion.
 * - One motion system: GSAP + ScrollTrigger + SplitText + ScrollSmoother load
 *   on demand after first paint (dynamic import). Ambient loops, the marquee
 *   and the player dialog all run on GSAP; global.css has no @keyframes.
 * - Every reveal is reversible: it plays when its element enters the viewport
 *   from either direction and reverses when it leaves, so it works on the 1st
 *   and the 20th pass without a refresh (toggleActions: play reverse ...).
 *   Scroll-linked motion (bar fills, timeline line, hero and preview
 *   parallax, scroll progress) is scrubbed to scroll position.
 * - Only transform, opacity and clip-path are animated. One set of eases,
 *   durations and staggers keeps the motion consistent.
 * - ScrollSmoother gently smooths wheel scrolling on desktop; touch scrolling
 *   stays native. With reduced motion GSAP is not loaded at all.
 */

const EASE = 'expo.out'
const EASE_SOFT = 'power3.out'
const D = { micro: 0.65, base: 0.9, slow: 1.05 }
const STAGGER = { word: 0.06, line: 0.075, item: 0.08 }

export function prefersReducedMotion(): boolean {
  return (
    typeof window !== 'undefined' &&
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches
  )
}

type Bundle = {
  // The dynamic imports are untyped here on purpose; GSAP types are not imported
  // at build time so the library stays out of the main chunk.
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  gsap: any
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  ScrollTrigger: any
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  ScrollSmoother: any
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  SplitText: any
}

let bundle: Bundle | null = null
let loading: Promise<Bundle> | null = null

function pick(mod: unknown, name: string): unknown {
  const m = mod as Record<string, unknown>
  return m[name] ?? (m.default as Record<string, unknown> | undefined)?.[name] ?? m.default
}

async function loadBundle(): Promise<Bundle> {
  if (bundle) return bundle
  if (!loading) {
    loading = Promise.all([
      import('gsap'),
      import('gsap/ScrollTrigger'),
      import('gsap/ScrollSmoother'),
      import('gsap/SplitText'),
    ]).then(([g, s, sm, sp]) => {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const gsapApi = pick(g, 'gsap') as any
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const stApi = pick(s, 'ScrollTrigger') as any
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const smootherApi = pick(sm, 'ScrollSmoother') as any
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const splitApi = pick(sp, 'SplitText') as any
      gsapApi.registerPlugin(stApi, smootherApi, splitApi)
      gsapApi.defaults({ ease: EASE, duration: D.base })
      bundle = {
        gsap: gsapApi,
        ScrollTrigger: stApi,
        ScrollSmoother: smootherApi,
        SplitText: splitApi,
      }
      return bundle
    })
  }
  return loading
}

/** True once GSAP and ScrollTrigger are loaded and ready to animate. */
export function isMotionReady(): boolean {
  return bundle !== null
}

/**
 * Start loading GSAP + ScrollTrigger now (for example when the pointer nears
 * a play button) so an early click can animate. No-op with reduced motion.
 */
export function preloadMotion(): Promise<void> {
  if (prefersReducedMotion()) return Promise.resolve()
  return loadBundle().then(
    () => undefined,
    () => undefined,
  )
}

/* ---------- pointer-follow glow (tiny, no GSAP needed) ---------- */

const GLOW_SELECTOR = '.btn, .tile-media, .feature-media-col, .software-item'

export function initPointerGlow(): () => void {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return () => {}
  if (!window.matchMedia('(hover: hover) and (pointer: fine)').matches) return () => {}
  if (prefersReducedMotion()) return () => {}

  let frame = 0
  let pending: { el: HTMLElement; x: number; y: number } | null = null

  const apply = () => {
    frame = 0
    if (!pending) return
    const { el, x, y } = pending
    pending = null
    const rect = el.getBoundingClientRect()
    el.style.setProperty('--mx', `${Math.round(x - rect.left)}px`)
    el.style.setProperty('--my', `${Math.round(y - rect.top)}px`)
  }

  const onMove = (event: PointerEvent) => {
    if (event.pointerType !== 'mouse' || prefersReducedMotion()) return
    const target = event.target instanceof Element ? event.target.closest<HTMLElement>(GLOW_SELECTOR) : null
    if (!target) return
    pending = { el: target, x: event.clientX, y: event.clientY }
    if (!frame) frame = requestAnimationFrame(apply)
  }

  window.addEventListener('pointermove', onMove, { passive: true })
  return () => {
    window.removeEventListener('pointermove', onMove)
    if (frame) cancelAnimationFrame(frame)
  }
}

/* ---------- preload GSAP near play buttons ---------- */

const PLAY_BUTTONS = '.reel-btn, .feature-actions .btn, .media-hit, .tile'
const NEAR_BUTTONS = '.reel-btn, .feature-actions .btn'
const NEAR_PX = 140

/**
 * Starts loading the GSAP bundle as soon as a play button is hovered, focused
 * or the pointer comes near it, so a very early click still gets the open
 * timeline. The listeners remove themselves once the load has started.
 */
export function initPlayerPreload(): () => void {
  if (typeof window === 'undefined' || typeof document === 'undefined') return () => {}
  if (prefersReducedMotion() || bundle) return () => {}

  let started = false
  let frame = 0

  function stop() {
    document.removeEventListener('pointerover', onOver, true)
    document.removeEventListener('focusin', onFocus, true)
    document.removeEventListener('pointermove', onMove)
    if (frame) cancelAnimationFrame(frame)
    frame = 0
  }

  const start = () => {
    if (started) return
    started = true
    stop()
    void preloadMotion()
  }

  const onOver = (event: PointerEvent) => {
    const target = event.target
    if (target instanceof Element && target.closest(PLAY_BUTTONS)) start()
  }

  const onFocus = (event: FocusEvent) => {
    const target = event.target
    if (target instanceof Element && target.closest(PLAY_BUTTONS)) start()
  }

  // Nearest point of the button box within NEAR_PX of the pointer.
  const onMove = (event: PointerEvent) => {
    if (event.pointerType !== 'mouse' || frame) return
    const x = event.clientX
    const y = event.clientY
    frame = requestAnimationFrame(() => {
      frame = 0
      const buttons = document.querySelectorAll<HTMLElement>(NEAR_BUTTONS)
      for (const button of buttons) {
        const r = button.getBoundingClientRect()
        if (r.width === 0 && r.height === 0) continue
        const dx = Math.max(r.left - x, 0, x - r.right)
        const dy = Math.max(r.top - y, 0, y - r.bottom)
        if (dx * dx + dy * dy <= NEAR_PX * NEAR_PX) {
          start()
          return
        }
      }
    })
  }

  document.addEventListener('pointerover', onOver, true)
  document.addEventListener('focusin', onFocus, true)
  document.addEventListener('pointermove', onMove, { passive: true })
  return stop
}

/* ---------- player dialog (GSAP timelines, called from VideoPlayer) ---------- */

/** Open: fade and scale the dialog in (0.98 -> 1) and fade the backdrop in. */
export function animatePlayerOpen(dialog: HTMLElement): void {
  if (!bundle || prefersReducedMotion()) return
  const { gsap } = bundle
  const state = { v: 0 }
  dialog.style.setProperty('--player-backdrop', '0')
  gsap.fromTo(
    dialog,
    { opacity: 0, scale: 0.98 },
    { opacity: 1, scale: 1, duration: 0.42, ease: 'expo.out', clearProps: 'transform' },
  )
  gsap.fromTo(
    state,
    { v: 0 },
    {
      v: 1,
      duration: 0.38,
      ease: 'expo.out',
      onUpdate: () => dialog.style.setProperty('--player-backdrop', state.v.toFixed(3)),
      onComplete: () => dialog.style.removeProperty('--player-backdrop'),
    },
  )
}

/**
 * Close: play the exit timeline (dialog scales to 0.98 and fades, backdrop
 * fades, close button lifts away) and resolve when done. Returns null when
 * there is nothing to animate (reduced motion or GSAP not loaded yet), so
 * the caller closes at once.
 */
export function animatePlayerClose(dialog: HTMLElement): Promise<void> | null {
  if (!bundle || prefersReducedMotion()) return null
  const { gsap } = bundle
  const btn = dialog.querySelector<HTMLElement>('.player-close')
  const raw = parseFloat(getComputedStyle(dialog).getPropertyValue('--player-backdrop'))
  const state = { v: Number.isFinite(raw) && raw > 0 ? raw : 1 }
  return new Promise((resolve) => {
    const tl = gsap.timeline({ onComplete: resolve })
    tl.to(dialog, { opacity: 0, scale: 0.98, duration: 0.26, ease: 'power1.in' }, 0)
    tl.to(
      state,
      {
        v: 0,
        duration: 0.26,
        ease: 'power1.out',
        onUpdate: () => dialog.style.setProperty('--player-backdrop', state.v.toFixed(3)),
      },
      0,
    )
    if (btn) tl.to(btn, { autoAlpha: 0, y: -6, duration: 0.2, ease: 'power1.out' }, 0)
  })
}

/* ---------- scroll reveals, loops and scroll-linked motion ---------- */

type Cleanup = () => void

export async function initMotion(root: HTMLElement): Promise<Cleanup> {
  if (prefersReducedMotion()) return () => {}

  let b: Bundle
  try {
    b = await loadBundle()
  } catch {
    return () => {}
  }
  if (prefersReducedMotion()) return () => {}

  const { gsap, ScrollTrigger, ScrollSmoother, SplitText } = b

  const toArray = <T extends Element>(selector: string, scope?: Element): T[] =>
    gsap.utils.toArray(selector, scope) as T[]

  // Give the web fonts a short moment so word and line splits use the final
  // metrics. SplitText also re-splits lines when fonts finish later.
  if (typeof document !== 'undefined' && document.fonts?.ready) {
    await Promise.race([
      document.fonts.ready.catch(() => undefined),
      new Promise<void>((resolve) => window.setTimeout(resolve, 600)),
    ])
  }
  if (prefersReducedMotion()) return () => {}

  const triggers = new Set<unknown>()
  const registerTrigger = (st: unknown) => {
    if (st) triggers.add(st)
    return st
  }

  const liveTriggers = () => {
    const all = ScrollTrigger.getAll() as unknown[]
    return Array.from(triggers).filter((st) => all.includes(st)) as {
      disable: (revert?: boolean, allowAnimation?: boolean) => void
      enable: () => void
    }[]
  }

  let smoother: {
    kill: () => void
    paused: (value: boolean) => void
    scrollTo: (target: Element | number, smooth?: boolean, position?: string) => void
  } | null = null
  let setAmbientPaused: ((value: boolean) => void) | null = null
  let disposed = false
  let locked = false

  const mm = gsap.matchMedia()

  /* ---- ScrollSmoother (desktop, fine pointer only; touch scroll native) ---- */
  mm.add(
    '(prefers-reduced-motion: no-preference) and (min-width: 1000px) and (hover: hover) and (pointer: fine)',
    () => {
      const wrapper = document.getElementById('smooth-wrapper')
      const content = document.getElementById('smooth-content')
      if (!wrapper || !content) return
      try {
        smoother = ScrollSmoother.create({
          wrapper,
          content,
          smooth: 1.15,
          smoothTouch: 0,
          effects: false,
          normalizeScroll: false,
          ignoreMobileResize: true,
        })
      } catch {
        smoother = null
        return
      }

      // In-page links glide with the smoother and land below the header.
      const onClick = (event: MouseEvent) => {
        if (
          event.defaultPrevented ||
          event.button !== 0 ||
          event.metaKey ||
          event.ctrlKey ||
          event.shiftKey ||
          event.altKey
        ) {
          return
        }
        const link =
          event.target instanceof Element
            ? event.target.closest<HTMLAnchorElement>('a[href^="#"]')
            : null
        if (!link) return
        const hash = link.getAttribute('href') ?? ''
        if (hash.length < 2) return
        const target =
          document.getElementById(hash.slice(1)) ?? document.querySelector(hash)
        if (!target || !smoother) return
        event.preventDefault()
        const offset = window.innerWidth <= 620 ? 100 : 56
        smoother.scrollTo(target, true, `top ${offset}px`)
        try {
          history.pushState(null, '', hash)
        } catch {
          /* ignore */
        }
      }
      document.addEventListener('click', onClick)
      ScrollTrigger.refresh()

      return () => {
        document.removeEventListener('click', onClick)
        smoother?.kill()
        smoother = null
      }
    },
  )

  /* ---- Reveals: headings by word (masked), body by line, items in turn ---- */
  const setupReveals = (isMobile: boolean) => {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const splits: any[] = []
    const wordSplits = new Map<HTMLElement, Element[]>()
    const dist = (desktop: number, mobile: number) => (isMobile ? mobile : desktop)

    const heading = (selector: string) => {
      toArray<HTMLElement>(selector, root).forEach((el) => {
        try {
          const split = SplitText.create(el, {
            type: 'words',
            mask: 'words',
            // No aria-hidden on the words: the real split words stay in the
            // DOM with their spaces, so screen readers read the heading.
            aria: 'none',
            wordsClass: 'split-w',
          })
          split.masks?.forEach((m: HTMLElement) => m.classList.add('split-mask'))
          splits.push(split)
          wordSplits.set(el, split.words as Element[])
        } catch {
          /* leave the heading as plain text */
        }
      })
    }

    heading('.section-name')
    heading('.feature-title')
    heading('.software-name')
    heading('.experience-company')
    heading('.experience-role-title')
    heading('.education-qualification')
    heading('.tile-title')

    const lineReveal = (selector: string) => {
      toArray<HTMLElement>(selector, root).forEach((el) => {
        try {
          const split = SplitText.create(el, {
            type: 'lines',
            autoSplit: true,
            linesClass: 'split-line',
            aria: 'none',
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            onSplit(self: any) {
              const tl = gsap.timeline({
                defaults: { ease: EASE, duration: D.base },
                scrollTrigger: {
                  trigger: el,
                  start: 'top 88%',
                  toggleActions: 'play reverse play reverse',
                },
              })
              tl.fromTo(
                self.lines,
                { opacity: 0, y: dist(36, 24) },
                { opacity: 1, y: 0, duration: D.base, stagger: STAGGER.line },
              )
              registerTrigger(tl.scrollTrigger)
              return tl
            },
          })
          splits.push(split)
        } catch {
          /* leave the paragraph as plain text */
        }
      })
    }

    lineReveal('.feature-desc')
    lineReveal('.software-tagline')
    lineReveal('.software-desc')
    lineReveal('.experience-role-desc')
    lineReveal('.experience-summary')
    lineReveal('.education-institution')
    lineReveal('.about-text p')
    lineReveal('.contact-line')

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const reveal = (trigger: Element, build: (tl: any) => void, start = 'top 88%') => {
      const tl = gsap.timeline({
        defaults: { ease: EASE, duration: D.base },
        scrollTrigger: {
          trigger,
          start,
          toggleActions: 'play reverse play reverse',
        },
      })
      build(tl)
      registerTrigger(tl.scrollTrigger)
      return tl
    }

    const wordsOf = (el: Element | null | undefined) =>
      el ? (wordSplits.get(el as HTMLElement) ?? []) : []

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const riseWords = (tl: any, words: Element[], at = 0, stagger = STAGGER.word) => {
      if (words.length) {
        tl.fromTo(
          words,
          { yPercent: 120 },
          { yPercent: 0, duration: 0.95, stagger, ease: EASE },
          at,
        )
      }
    }

    /* ---- Hero: lines, media, copy. Replays when the hero re-enters. ---- */
    const hero = root.querySelector<HTMLElement>('.hero')
    if (hero) {
      const lines = toArray<HTMLElement>('.hero-line-inner', hero)
      const fades = toArray<HTMLElement>('.hero-fade', hero)
      const heroMedia = hero.querySelector<HTMLElement>('.hero-media .media')
      const tl = gsap.timeline({
        defaults: { ease: EASE },
        delay: 0.05,
        scrollTrigger: {
          trigger: hero,
          // Start at the viewport bottom so the hero is already inside its
          // active range at scrollY 0 and the intro plays on load. With
          // 'top top' the trigger sits on its start edge and never fires.
          start: 'top bottom',
          end: 'bottom top',
          toggleActions: 'play reverse play reverse',
        },
      })
      if (lines.length) {
        tl.fromTo(lines, { yPercent: 112 }, { yPercent: 0, duration: 1.15, stagger: 0.1 }, 0)
      }
      if (heroMedia) {
        tl.fromTo(heroMedia, { scale: 1.08 }, { scale: 1, duration: 1.5 }, 0)
      }
      if (fades.length) {
        tl.fromTo(
          fades,
          { opacity: 0, y: dist(28, 20) },
          { opacity: 1, y: 0, duration: 0.9, stagger: 0.09 },
          0.42,
        )
      }
      registerTrigger(tl.scrollTrigger)
    }

    /* ---- Section bars: rule draw, number, words, meta, counter ---- */
    toArray<HTMLElement>('.section-bar', root).forEach((bar) => {
      const rule = bar.querySelector<HTMLElement>('.bar-rule')
      const index = bar.querySelector<HTMLElement>('.section-index')
      const slash = bar.querySelector<HTMLElement>('.section-slash')
      const meta = bar.querySelector<HTMLElement>('.section-meta')
      const count = bar.querySelector<HTMLElement>('.section-count')
      const fill = bar.querySelector<HTMLElement>('.bar-fill')
      const words = wordsOf(bar.querySelector('.section-name'))

      // Accent bar fills with scroll progress (continuous, tied to scroll).
      if (fill) {
        gsap.fromTo(
          fill,
          { scaleX: 0 },
          {
            scaleX: 1,
            ease: 'none',
            scrollTrigger: {
              trigger: bar,
              start: 'top 94%',
              end: 'bottom 52%',
              scrub: 0.4,
            },
          },
        )
      }

      reveal(
        bar,
        (tl) => {
          if (rule) tl.fromTo(rule, { scaleX: 0 }, { scaleX: 1, duration: 0.95 }, 0)
          if (index) {
            tl.fromTo(
              index,
              { opacity: 0, y: 14 },
              { opacity: 1, y: 0, duration: D.micro, ease: EASE_SOFT },
              0.04,
            )
          }
          if (slash) tl.fromTo(slash, { opacity: 0 }, { opacity: 1, duration: D.micro }, 0.1)
          riseWords(tl, words, 0.08)
          if (meta) {
            tl.fromTo(
              meta,
              { opacity: 0, y: 12 },
              { opacity: 1, y: 0, duration: D.micro, ease: EASE_SOFT },
              0.18,
            )
          }
          if (count) {
            const target = Number(count.dataset.count ?? '0')
            const state = { v: 0 }
            const write = (v: number) => {
              count.textContent = String(Math.round(v)).padStart(2, '0')
            }
            tl.fromTo(
              state,
              { v: 0 },
              {
                v: target,
                duration: 0.9,
                ease: 'power2.out',
                onUpdate: () => write(state.v),
                onComplete: () => write(target),
              },
              0.2,
            )
          }
        },
        'top 92%',
      )
    })

    /* ---- Selected work: media, words, copy, badge ---- */
    toArray<HTMLElement>('.feature', root).forEach((feature) => {
      const media = feature.querySelector<HTMLElement>('.feature-media-col .media')
      const badge = feature.querySelector<HTMLElement>('.media-hit .media-badge')
      const actions = toArray<HTMLElement>('.feature-actions > *', feature)
      const titleWords = wordsOf(feature.querySelector('.feature-title'))

      reveal(
        feature,
        (tl) => {
          if (media) {
            tl.fromTo(
              media,
              { opacity: 0, y: dist(64, 42), scale: 1.08 },
              { opacity: 1, y: 0, scale: 1, duration: D.slow },
              0,
            )
          }
          riseWords(tl, titleWords, 0.12)
          if (actions.length) {
            tl.fromTo(
              actions,
              { opacity: 0, y: 22 },
              { opacity: 1, y: 0, duration: 0.7, stagger: 0.08 },
              0.28,
            )
          }
          if (badge) {
            tl.fromTo(
              badge,
              { opacity: 0, scale: 0.5 },
              { opacity: 1, scale: 1, duration: 0.65 },
              0.5,
            )
          }
        },
        'top 84%',
      )
    })

    /* ---- More work: grid cards, staggered by column ---- */
    const gridCols = () => (window.innerWidth > 1000 ? 3 : window.innerWidth > 620 ? 2 : 1)
    const cols = gridCols()
    toArray<HTMLElement>('.work-grid li', root).forEach((li, i) => {
      const media = li.querySelector<HTMLElement>('.tile-media .media')
      const badge = li.querySelector<HTMLElement>('.media-badge')
      const titleWords = wordsOf(li.querySelector('.tile-title'))
      const meta = toArray<HTMLElement>('.tile-cat, .tile-desc', li)
      const base = cols > 1 ? (i % cols) * (isMobile ? 0.05 : 0.08) : 0

      reveal(
        li,
        (tl) => {
          if (media) {
            tl.fromTo(
              media,
              { opacity: 0, y: dist(52, 36), scale: 1.07 },
              { opacity: 1, y: 0, scale: 1, duration: D.slow },
              base,
            )
          }
          riseWords(tl, titleWords, base + 0.08, 0.04)
          if (meta.length) {
            tl.fromTo(
              meta,
              { opacity: 0, y: 18 },
              { opacity: 1, y: 0, duration: 0.7, stagger: 0.06 },
              base + 0.14,
            )
          }
          if (badge) {
            tl.fromTo(
              badge,
              { opacity: 0, scale: 0.5 },
              { opacity: 1, scale: 1, duration: 0.6 },
              base + 0.34,
            )
          }
        },
        'top 90%',
      )
    })

    /* ---- Tools: reveal the strip wrapper (3D code is separate) ---- */
    const slot = root.querySelector<HTMLElement>('.tool-tiles-slot')
    if (slot) {
      reveal(
        slot,
        (tl) => {
          tl.fromTo(
            slot,
            { opacity: 0, y: dist(48, 34), scale: 0.96 },
            { opacity: 1, y: 0, scale: 1, duration: D.slow },
            0,
          )
        },
        'top 86%',
      )
    }

    /* ---- Software I made: rows slide in, one after another ---- */
    toArray<HTMLElement>('.software-item', root).forEach((item, i) => {
      const words = wordsOf(item.querySelector('.software-name'))
      const meta = item.querySelector<HTMLElement>('.software-meta')
      const links = toArray<HTMLElement>('.software-links .link', item)
      const base = i * (isMobile ? 0.04 : 0.07)

      reveal(
        item,
        (tl) => {
          tl.fromTo(
            item,
            { opacity: 0, y: dist(48, 34) },
            { opacity: 1, y: 0, duration: D.slow },
            base,
          )
          riseWords(tl, words, base + 0.06)
          if (meta) {
            tl.fromTo(
              meta,
              { opacity: 0, y: 16 },
              { opacity: 1, y: 0, duration: D.micro, ease: EASE_SOFT },
              base + 0.22,
            )
          }
          if (links.length) {
            tl.fromTo(
              links,
              { opacity: 0, y: 18 },
              { opacity: 1, y: 0, duration: 0.65, stagger: 0.07 },
              base + 0.3,
            )
          }
        },
        'top 86%',
      )
    })

    /* ---- Experience: timeline line draws with scroll; items slide in ---- */
    const expList = root.querySelector<HTMLElement>('.experience-list')
    const expLine = root.querySelector<HTMLElement>('.experience-line span')
    if (expList && expLine) {
      gsap.fromTo(
        expLine,
        { scaleY: 0 },
        {
          scaleY: 1,
          ease: 'none',
          scrollTrigger: {
            trigger: expList,
            start: 'top 78%',
            end: 'bottom 68%',
            scrub: 0.5,
          },
        },
      )
    }

    toArray<HTMLElement>('.experience-item', root).forEach((item, i) => {
      const companyWords = wordsOf(item.querySelector('.experience-company'))
      const location = item.querySelector<HTMLElement>('.experience-location')
      const base = i * (isMobile ? 0.05 : 0.1)

      reveal(
        item,
        (tl) => {
          tl.fromTo(
            item,
            { opacity: 0, y: dist(52, 36) },
            { opacity: 1, y: 0, duration: D.slow },
            base,
          )
          riseWords(tl, companyWords, base + 0.06)
          if (location) {
            tl.fromTo(
              location,
              { opacity: 0, y: 12 },
              { opacity: 1, y: 0, duration: D.micro, ease: EASE_SOFT },
              base + 0.16,
            )
          }
        },
        'top 84%',
      )

      toArray<HTMLElement>('.experience-role', item).forEach((role, r) => {
        const titleWords = wordsOf(role.querySelector('.experience-role-title'))
        const dates = role.querySelector<HTMLElement>('.experience-role-dates')
        reveal(
          role,
          (tl) => {
            riseWords(tl, titleWords, r * 0.07 + 0.02, 0.05)
            if (dates) {
              tl.fromTo(
                dates,
                { opacity: 0, y: 10 },
                { opacity: 1, y: 0, duration: D.micro, ease: EASE_SOFT },
                r * 0.07 + 0.1,
              )
            }
          },
          'top 88%',
        )
      })
    })

    /* ---- Education: items slide in, one after another ---- */
    toArray<HTMLElement>('.education-item', root).forEach((item, i) => {
      const words = wordsOf(item.querySelector('.education-qualification'))
      const dates = item.querySelector<HTMLElement>('.education-dates')
      const base = i * (isMobile ? 0.06 : 0.12)

      reveal(
        item,
        (tl) => {
          tl.fromTo(
            item,
            { opacity: 0, y: dist(46, 32) },
            { opacity: 1, y: 0, duration: D.slow },
            base,
          )
          riseWords(tl, words, base + 0.06)
          if (dates) {
            tl.fromTo(
              dates,
              { opacity: 0, y: 10 },
              { opacity: 1, y: 0, duration: D.micro, ease: EASE_SOFT },
              base + 0.18,
            )
          }
        },
        'top 86%',
      )
    })

    /* ---- About facts ---- */
    const facts = toArray<HTMLElement>('.about-facts .fact', root)
    if (facts.length) {
      const wrap = root.querySelector<HTMLElement>('.about-facts') ?? facts[0]
      reveal(
        wrap,
        (tl) => {
          tl.fromTo(
            facts,
            { opacity: 0, y: 26 },
            { opacity: 1, y: 0, duration: 0.75, stagger: STAGGER.item + 0.02, ease: EASE_SOFT },
            0,
          )
        },
        'top 90%',
      )
    }

    /* ---- Contact + footer ---- */
    const emailWrap = root.querySelector<HTMLElement>('.contact-email-wrap')
    const email = root.querySelector<HTMLElement>('.contact-email')
    if (emailWrap && email) {
      reveal(
        emailWrap,
        (tl) => {
          tl.fromTo(
            email,
            { yPercent: 118, opacity: 0 },
            { yPercent: 0, opacity: 1, duration: D.slow },
            0,
          )
        },
        'top 92%',
      )
    }
    const socials = toArray<HTMLElement>('.contact-socials li', root)
    if (socials.length) {
      const wrap = root.querySelector<HTMLElement>('.contact-socials') ?? socials[0]
      reveal(
        wrap,
        (tl) => {
          tl.fromTo(
            socials,
            { opacity: 0, y: 22 },
            { opacity: 1, y: 0, duration: 0.7, stagger: 0.08, ease: EASE_SOFT },
            0,
          )
        },
        'top 94%',
      )
    }
    const footer = root.querySelector<HTMLElement>('.site-footer')
    const footerCopy = toArray<HTMLElement>('.site-footer-inner p', root)
    if (footer && footerCopy.length) {
      reveal(
        footer,
        (tl) => {
          tl.fromTo(
            footerCopy,
            { opacity: 0, y: 16 },
            { opacity: 1, y: 0, duration: 0.65, stagger: 0.08, ease: EASE_SOFT },
            0,
          )
        },
        'top 97%',
      )
    }

    ScrollTrigger.refresh()

    return () => {
      splits.forEach((split) => {
        try {
          split.revert()
        } catch {
          /* already reverted */
        }
      })
      splits.length = 0
      wordSplits.clear()
    }
  }

  mm.add(
    '(prefers-reduced-motion: no-preference) and (max-width: 999px)',
    () => setupReveals(true),
  )
  mm.add(
    '(prefers-reduced-motion: no-preference) and (min-width: 1000px)',
    () => setupReveals(false),
  )

  /* ---- Scroll-linked motion: hero parallax, preview parallax, progress ---- */
  mm.add(
    '(min-width: 1000px) and (prefers-reduced-motion: no-preference)',
    () => {
      const hero = root.querySelector<HTMLElement>('.hero')
      const heroContent = hero?.querySelector<HTMLElement>('.hero-content')
      const heroMedia = hero?.querySelector<HTMLElement>('.hero-media')
      if (hero && heroContent) {
        gsap.fromTo(
          heroContent,
          { y: 0, opacity: 1 },
          {
            y: -150,
            opacity: 0.15,
            ease: 'none',
            scrollTrigger: { trigger: hero, start: 'top top', end: 'bottom top', scrub: true },
          },
        )
      }
      // The media wrapper is oversized by 8% on top and 4% under the hero;
      // the parallax (7.5% of the hero height) stays inside that oversize so
      // the reel never uncovers an edge.
      if (hero && heroMedia) {
        gsap.fromTo(
          heroMedia,
          { y: 0 },
          {
            y: () => Math.round((hero.offsetHeight || 0) * 0.075),
            ease: 'none',
            scrollTrigger: { trigger: hero, start: 'top top', end: 'bottom top', scrub: true },
          },
        )
      }
      toArray<HTMLElement>('.feature-media-col', root).forEach((col) => {
        gsap.fromTo(
          col,
          { y: 44 },
          {
            y: -44,
            ease: 'none',
            scrollTrigger: {
              trigger: col.closest('.feature') ?? col,
              start: 'top bottom',
              end: 'bottom top',
              scrub: 0.5,
            },
          },
        )
      })
    },
  )

  mm.add(
    '(max-width: 999px) and (prefers-reduced-motion: no-preference)',
    () => {
      const hero = root.querySelector<HTMLElement>('.hero')
      const heroContent = hero?.querySelector<HTMLElement>('.hero-content')
      const heroMedia = hero?.querySelector<HTMLElement>('.hero-media')
      if (hero && heroContent) {
        gsap.fromTo(
          heroContent,
          { y: 0, opacity: 1 },
          {
            y: -70,
            opacity: 0.25,
            ease: 'none',
            scrollTrigger: { trigger: hero, start: 'top top', end: 'bottom top', scrub: true },
          },
        )
      }
      if (hero && heroMedia) {
        gsap.fromTo(
          heroMedia,
          { y: 0 },
          {
            y: () => Math.round((hero.offsetHeight || 0) * 0.05),
            ease: 'none',
            scrollTrigger: { trigger: hero, start: 'top top', end: 'bottom top', scrub: true },
          },
        )
      }
      toArray<HTMLElement>('.feature-media-col', root).forEach((col) => {
        gsap.fromTo(
          col,
          { y: 16 },
          {
            y: -16,
            ease: 'none',
            scrollTrigger: {
              trigger: col.closest('.feature') ?? col,
              start: 'top bottom',
              end: 'bottom top',
              scrub: 0.4,
            },
          },
        )
      })
      // Light parallax on the More work cards (media inside each tile).
      toArray<HTMLElement>('.work-grid li .media', root).forEach((media) => {
        gsap.fromTo(
          media,
          { y: 12 },
          {
            y: -12,
            ease: 'none',
            scrollTrigger: {
              trigger: media.closest('li') ?? media,
              start: 'top bottom',
              end: 'bottom top',
              scrub: 0.4,
            },
          },
        )
      })
    },
  )

  /* ---- Ambient loops + scroll progress bar (transform/opacity only) ---- */
  mm.add('(prefers-reduced-motion: no-preference)', () => {
    type Loop = { el: Element; anim: { play: () => void; pause: () => void } }
    const loops: Loop[] = []
    const stops: (() => void)[] = []
    const addLoop = (el: Element, anim: Loop['anim']) => {
      loops.push({ el, anim })
    }

    // Navigation scroll progress bar.
    const progressBar = root.querySelector<HTMLElement>('.scroll-progress-bar')
    if (progressBar) {
      gsap.fromTo(
        progressBar,
        { scaleX: 0 },
        {
          scaleX: 1,
          ease: 'none',
          scrollTrigger: { start: 0, end: 'max', scrub: true },
        },
      )
    }

    // Hero media drifts slowly so the reel never sits still (26 s, both ways).
    const hero = root.querySelector<HTMLElement>('.hero')
    const heroMedia = root.querySelector<HTMLElement>('.hero-media')
    if (heroMedia) {
      addLoop(
        hero ?? heroMedia,
        gsap.fromTo(
          heroMedia,
          { scale: 1.04, xPercent: -0.5, yPercent: -0.4 },
          {
            scale: 1.09,
            xPercent: 0.5,
            yPercent: 0.4,
            duration: 26,
            ease: 'sine.inOut',
            repeat: -1,
            yoyo: true,
          },
        ),
      )
    }

    // Cobalt glow behind the name, breathing slowly (9 s).
    const glow = root.querySelector<HTMLElement>('.hero-glow')
    if (glow) {
      addLoop(
        hero ?? glow,
        gsap.fromTo(
          glow,
          { xPercent: -3, yPercent: 2, scale: 0.92, opacity: 0.5 },
          {
            xPercent: 4,
            yPercent: -3,
            scale: 1.08,
            opacity: 0.95,
            duration: 9,
            ease: 'sine.inOut',
            repeat: -1,
            yoyo: true,
          },
        ),
      )
    }

    // Accent line under the role: gentle stretch and brighten (3.2 s).
    const rule = root.querySelector<HTMLElement>('.hero-role-line')
    if (rule) {
      gsap.set(rule, { transformOrigin: '0% 50%' })
      addLoop(
        hero ?? rule,
        gsap.fromTo(
          rule,
          { scaleX: 0.55, opacity: 0.55 },
          { scaleX: 1, opacity: 1, duration: 3.2, ease: 'sine.inOut', repeat: -1, yoyo: true },
        ),
      )
    }

    // Reel button halo pulsing off the play disc (2.4 s out, 1.5 s rest).
    // The scale stops at 1.2 so the ring stays inside the pill border.
    const reelBtn = root.querySelector<HTMLElement>('.reel-btn')
    const halo = reelBtn?.querySelector<HTMLElement>('.reel-btn-halo')
    if (reelBtn && halo) {
      addLoop(
        reelBtn,
        gsap.fromTo(
          halo,
          { scale: 1, opacity: 0.7 },
          { scale: 1.2, opacity: 0, duration: 2.4, ease: 'power2.out', repeat: -1, repeatDelay: 1.5 },
        ),
      )
    }

    // Scroll cue arrow gently pulsing down (1.9 s per cycle).
    const cue = root.querySelector<HTMLElement>('.hero-cue span')
    if (cue) {
      addLoop(
        hero ?? cue,
        gsap.fromTo(
          cue,
          { y: 0, opacity: 0.75 },
          { y: 5, opacity: 1, duration: 0.95, ease: 'sine.inOut', repeat: -1, yoyo: true },
        ),
      )
    }

    // Faint dot grid drifting over the page (46 s; 32 px tile so the wrap is seamless).
    const bg = root.querySelector<HTMLElement>('.site-bg')
    if (bg) {
      addLoop(
        bg,
        gsap.fromTo(bg, { x: 0, y: 0 }, { x: 32, y: 32, duration: 46, ease: 'none', repeat: -1 }),
      )
    }

    // Contact arrows nudging up and to the right (2.2 s each way).
    const arrows = toArray<SVGElement>('.contact-socials .link svg', root)
    if (arrows.length) {
      addLoop(
        root.querySelector<HTMLElement>('#contact') ?? arrows[0],
        gsap.fromTo(
          arrows,
          { x: 0, y: 0 },
          { x: 3, y: -3, duration: 2.2, ease: 'sine.inOut', repeat: -1, yoyo: true },
        ),
      )
    }

    // Slow accent line sweeping across the top of the footer (7 s).
    const sweep = root.querySelector<HTMLElement>('.footer-sweep span')
    if (sweep) {
      addLoop(
        root.querySelector<HTMLElement>('.site-footer') ?? sweep,
        gsap.fromTo(
          sweep,
          { xPercent: -110 },
          { xPercent: 400, duration: 7, ease: 'none', repeat: -1 },
        ),
      )
    }

    // Keyword marquee bands: 38 s loop, hover slows to 0.3x.
    toArray<HTMLElement>('.marquee', root).forEach((band) => {
      const track = band.querySelector<HTMLElement>('.marquee-track')
      if (!track) return
      const loop = gsap.fromTo(
        track,
        { xPercent: 0 },
        { xPercent: -50, duration: 38, ease: 'none', repeat: -1 },
      )
      const slow = () => loop.timeScale(0.3)
      const normal = () => loop.timeScale(1)
      band.addEventListener('pointerenter', slow)
      band.addEventListener('pointerleave', normal)
      stops.push(() => {
        band.removeEventListener('pointerenter', slow)
        band.removeEventListener('pointerleave', normal)
      })
      addLoop(band, loop)
    })

    // Pause each loop when its section is off-screen, the tab is hidden, or
    // the video player dialog is open.
    const visible = new Map<Element, boolean>()
    let playerPaused = false
    const syncLoops = () => {
      const hidden = document.hidden || playerPaused
      loops.forEach(({ el, anim }) => {
        if (hidden || visible.get(el) === false) anim.pause()
        else anim.play()
      })
    }
    setAmbientPaused = (value: boolean) => {
      playerPaused = value
      syncLoops()
    }
    let io: IntersectionObserver | undefined
    if (typeof IntersectionObserver !== 'undefined') {
      io = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => visible.set(entry.target, entry.isIntersecting))
          syncLoops()
        },
        { rootMargin: '80px 0px' },
      )
      loops.forEach(({ el }) => io?.observe(el))
    }
    document.addEventListener('visibilitychange', syncLoops)
    syncLoops()

    return () => {
      io?.disconnect()
      document.removeEventListener('visibilitychange', syncLoops)
      stops.forEach((stop) => stop())
      setAmbientPaused = null
    }
  })

  /* ---- Hero reel button: magnetic pull, tilt and glyph nudge on hover ---- */
  mm.add(
    '(prefers-reduced-motion: no-preference) and (hover: hover) and (pointer: fine)',
    () => {
      const btn = root.querySelector<HTMLElement>('.reel-btn')
      const glyph = btn?.querySelector<HTMLElement>('.reel-btn-icon svg')
      if (!btn || !glyph) return
      const clamp = gsap.utils.clamp
      const xTo = gsap.quickTo(btn, 'x', { duration: 0.55, ease: 'power3' })
      const yTo = gsap.quickTo(btn, 'y', { duration: 0.55, ease: 'power3' })
      const rotTo = gsap.quickTo(btn, 'rotation', { duration: 0.65, ease: 'power3' })
      const scaleXTo = gsap.quickTo(btn, 'scaleX', { duration: 0.4, ease: 'power3' })
      const scaleYTo = gsap.quickTo(btn, 'scaleY', { duration: 0.4, ease: 'power3' })
      const glyphTo = gsap.quickTo(glyph, 'x', { duration: 0.4, ease: 'power3' })
      const PULL = 9
      let center: { x: number; y: number } | null = null

      const onEnter = (event: PointerEvent) => {
        if (event.pointerType !== 'mouse') return
        const r = btn.getBoundingClientRect()
        // The button may still be easing back from a previous hover.
        center = {
          x: r.left + r.width / 2 - Number(gsap.getProperty(btn, 'x') ?? 0),
          y: r.top + r.height / 2 - Number(gsap.getProperty(btn, 'y') ?? 0),
        }
        scaleXTo(1.04)
        scaleYTo(1.04)
        glyphTo(3)
      }
      const onMove = (event: PointerEvent) => {
        if (!center || event.pointerType !== 'mouse') return
        const dx = event.clientX - center.x
        const dy = event.clientY - center.y
        xTo(clamp(-PULL, PULL, dx * 0.22))
        yTo(clamp(-PULL, PULL, dy * 0.3))
        rotTo(clamp(-2.4, 2.4, dx * 0.03))
        glyphTo(dx >= 0 ? 3 : 1)
      }
      const onLeave = () => {
        center = null
        xTo(0)
        yTo(0)
        rotTo(0)
        scaleXTo(1)
        scaleYTo(1)
        glyphTo(0)
      }
      btn.addEventListener('pointerenter', onEnter)
      btn.addEventListener('pointermove', onMove)
      btn.addEventListener('pointerleave', onLeave)
      btn.addEventListener('pointercancel', onLeave)
      return () => {
        btn.removeEventListener('pointerenter', onEnter)
        btn.removeEventListener('pointermove', onMove)
        btn.removeEventListener('pointerleave', onLeave)
        btn.removeEventListener('pointercancel', onLeave)
      }
    },
  )

  /* ---- Refresh trigger positions after layout changes ---- */
  let refreshTimer = 0
  const dialogOpen = () => Boolean(document.querySelector('dialog.player[open]'))
  const refreshNow = () => {
    refreshTimer = 0
    if (disposed || dialogOpen()) return
    ScrollTrigger.refresh()
  }
  const refreshSoon = () => {
    window.clearTimeout(refreshTimer)
    refreshTimer = window.setTimeout(refreshNow, 120)
  }

  // Poster images (capture, because load does not bubble).
  const onImgLoad = (event: Event) => {
    if (event.target instanceof HTMLImageElement) refreshSoon()
  }
  root.addEventListener('load', onImgLoad, true)
  window.addEventListener('load', refreshSoon)
  window.addEventListener('portfolio:layout', refreshSoon)
  document.fonts?.addEventListener?.('loadingdone', refreshSoon)
  document.fonts?.ready.then(refreshSoon, () => {})

  const contentEl = document.getElementById('smooth-content') ?? root
  const ro =
    typeof ResizeObserver !== 'undefined'
      ? new ResizeObserver(refreshSoon)
      : null
  ro?.observe(contentEl)
  if (contentEl !== root) ro?.observe(root)

  /* ---- While the video player is open: no reveal replay, no scroll ---- */
  const syncPlayerLock = () => {
    const open = dialogOpen()
    if (open === locked) return
    locked = open
    if (open) {
      smoother?.paused(true)
      liveTriggers().forEach((st) => st.disable(false, true))
      setAmbientPaused?.(true)
    } else {
      liveTriggers().forEach((st) => st.enable())
      smoother?.paused(false)
      setAmbientPaused?.(false)
    }
  }
  const observer =
    typeof MutationObserver !== 'undefined'
      ? new MutationObserver(syncPlayerLock)
      : null
  observer?.observe(document.body, {
    childList: true,
    subtree: true,
    attributes: true,
    attributeFilter: ['open'],
  })

  // If the reduced-motion setting changes after load, revert everything.
  const mq = window.matchMedia('(prefers-reduced-motion: reduce)')
  const onReduce = () => {
    if (mq.matches) cleanup()
  }
  function cleanup() {
    if (disposed) return
    disposed = true
    mq.removeEventListener('change', onReduce)
    observer?.disconnect()
    root.removeEventListener('load', onImgLoad, true)
    window.removeEventListener('load', refreshSoon)
    window.removeEventListener('portfolio:layout', refreshSoon)
    document.fonts?.removeEventListener?.('loadingdone', refreshSoon)
    window.clearTimeout(refreshTimer)
    ro?.disconnect()
    mm.revert()
    liveTriggers().forEach((st) => {
      try {
        st.disable(false, false)
      } catch {
        /* ignore */
      }
    })
    triggers.clear()
    smoother?.kill()
    smoother = null
  }
  mq.addEventListener('change', onReduce)

  return cleanup
}
