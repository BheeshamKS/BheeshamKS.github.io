/**
 * Motion for the portfolio.
 *
 * - Content is visible by default. Every start state is set from JS, so the
 *   page works without JS and shows everything at once with reduced motion.
 * - One motion system: GSAP + ScrollTrigger load on demand after first paint
 *   (dynamic import). Ambient loops, the marquee and the player dialog all
 *   run on GSAP; global.css has no @keyframes.
 * - Loops pause when their section is off-screen or the tab is hidden.
 * - Scroll reveals run once (once: true): nothing re-animates on scroll back.
 * - All motion sits inside gsap.matchMedia('(prefers-reduced-motion: no-preference)');
 *   with reduced motion GSAP is not loaded at all and the page is static.
 */

const EASE = 'expo.out'
const EASE_SOFT = 'power3.out'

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
}

let bundle: Bundle | null = null
let loading: Promise<Bundle> | null = null

async function loadBundle(): Promise<Bundle> {
  if (bundle) return bundle
  if (!loading) {
    loading = Promise.all([import('gsap'), import('gsap/ScrollTrigger')]).then(
      ([g, s]) => {
        const gsap = (g as { gsap?: unknown }).gsap ?? (g as { default?: unknown }).default
        const ScrollTrigger =
          (s as { ScrollTrigger?: unknown }).ScrollTrigger ?? (s as { default?: unknown }).default
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        const gsapApi = gsap as any
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        const stApi = ScrollTrigger as any
        gsapApi.registerPlugin(stApi)
        gsapApi.defaults({ ease: EASE, duration: 0.8 })
        bundle = { gsap: gsapApi, ScrollTrigger: stApi }
        return bundle
      },
    )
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

/* ---------- word splitting for headings (never per letter) ---------- */

type Split = { words: HTMLElement[]; restore: () => void }

function splitWords(el: HTMLElement): Split | null {
  if (el.dataset.mSplit === '1') return null
  const text = el.textContent ?? ''
  if (!text.trim() || el.children.length > 0) return null
  const original = el.innerHTML
  // Screen readers get the whole heading as one label. The word spans are
  // hidden from assistive tech, so the heading is never read word by word.
  el.setAttribute('aria-label', text.replace(/\s+/g, ' ').trim())
  el.dataset.mSplit = '1'
  el.textContent = ''
  const words: HTMLElement[] = []
  for (const part of text.split(/(\s+)/)) {
    if (!part) continue
    if (/^\s+$/.test(part)) {
      el.appendChild(document.createTextNode(part))
      continue
    }
    const mask = document.createElement('span')
    mask.className = 'm-word'
    mask.setAttribute('aria-hidden', 'true')
    const inner = document.createElement('span')
    inner.className = 'm-word-i'
    inner.textContent = part
    mask.appendChild(inner)
    el.appendChild(mask)
    words.push(inner)
  }
  return {
    words,
    restore: () => {
      el.innerHTML = original
      el.removeAttribute('aria-label')
      delete el.dataset.mSplit
    },
  }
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

const PLAY_BUTTONS = '.hero-actions .btn-solid, .feature-actions .btn, .media-hit, .tile'
const NEAR_BUTTONS = '.hero-actions .btn-solid, .feature-actions .btn'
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

/* ---------- scroll reveals + hero sequence ---------- */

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

  const { gsap, ScrollTrigger } = b
  const splits: Split[] = []
  let disposed = false

  const toArray = <T extends Element>(selector: string, scope?: Element): T[] =>
    gsap.utils.toArray(selector, scope) as T[]

  const splitAll = (selector: string) => {
    toArray<HTMLElement>(selector, root).forEach((el) => {
      const split = splitWords(el)
      if (split) {
        splits.push(split)
        gsap.set(split.words, { yPercent: 120 })
      }
    })
  }

  splitAll('.section-name')
  splitAll('.feature-title')
  splitAll('.software-name')
  splitAll('.experience-company')
  splitAll('.experience-role-title')
  splitAll('.education-qualification')

  const ctx = gsap.context(() => {
    const mm = gsap.matchMedia()

    /* All motion is created only for visitors who allow motion. With reduced
       motion GSAP is not loaded at all; if the setting changes at runtime,
       matchMedia reverts every tween to the static page. */
    mm.add('(prefers-reduced-motion: no-preference)', () => {
    /* Reveal helper: runs once when the trigger enters, at `top <start>`. */
    const once = (
      trigger: Element | string,
      start: string,
      build: (tl: ReturnType<typeof gsap.timeline>) => void,
      delay = 0,
    ) => {
      ScrollTrigger.create({
        trigger,
        start,
        once: true,
        onEnter: () => {
          const tl = gsap.timeline({
            defaults: { ease: EASE, duration: 0.8 },
            delay,
          })
          build(tl)
        },
      })
    }

    /* ---- 1. Hero load sequence ---------------------------------- */
    const hero = root.querySelector<HTMLElement>('.hero')
    if (hero) {
      const lines = toArray<HTMLElement>('.hero-line-inner', hero)
      const fades = toArray<HTMLElement>('.hero-fade', hero)
      const media = hero.querySelector<HTMLElement>('.hero-media .media')
      const header = root.querySelector<HTMLElement>('.site-header')
      const nearTop = window.scrollY < 40

      const tl = gsap.timeline({ defaults: { ease: EASE }, delay: 0.04 })
      if (lines.length) {
        gsap.set(lines, { yPercent: 108 })
        tl.to(lines, { yPercent: 0, duration: 1.15, stagger: 0.09 }, 0)
      }
      if (media) {
        gsap.set(media, { scale: 1.06 })
        tl.to(media, { scale: 1, duration: 1.6 }, 0)
      }
      if (header && nearTop) {
        gsap.set(header, { autoAlpha: 0, y: -12 })
        tl.to(header, { autoAlpha: 1, y: 0, duration: 0.75, ease: EASE_SOFT }, 0.38)
      }
      if (fades.length) {
        gsap.set(fades, { autoAlpha: 0, y: 22 })
        tl.to(fades, { autoAlpha: 1, y: 0, duration: 0.8, stagger: 0.09 }, 0.42)
      }
    }

    /* ---- 2. Section bars: rule draw, number, words, meta, counter ---- */
    toArray<HTMLElement>('.section-bar', root).forEach((bar) => {
      const rule = bar.querySelector<HTMLElement>('.bar-rule')
      const index = bar.querySelector<HTMLElement>('.section-index')
      const slash = bar.querySelector<HTMLElement>('.section-slash')
      const meta = bar.querySelector<HTMLElement>('.section-meta')
      const count = bar.querySelector<HTMLElement>('.section-count')
      const fill = bar.querySelector<HTMLElement>('.bar-fill')
      const words = toArray<HTMLElement>('.section-name .m-word-i', bar)

      if (rule) gsap.set(rule, { scaleX: 0 })
      if (index) gsap.set(index, { autoAlpha: 0, y: 10 })
      if (slash) gsap.set(slash, { autoAlpha: 0 })
      if (meta) gsap.set(meta, { autoAlpha: 0, y: 10 })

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
              start: 'top 92%',
              end: 'bottom 45%',
              scrub: 0.4,
            },
          },
        )
      }

      once(bar, 'top 90%', (tl) => {
        if (rule) tl.to(rule, { scaleX: 1, duration: 0.95 }, 0)
        if (index) tl.to(index, { autoAlpha: 1, y: 0, duration: 0.6, ease: EASE_SOFT }, 0.05)
        if (slash) tl.to(slash, { autoAlpha: 1, duration: 0.5 }, 0.1)
        if (words.length) tl.to(words, { yPercent: 0, duration: 0.7, stagger: 0.04 }, 0.12)
        if (meta) tl.to(meta, { autoAlpha: 1, y: 0, duration: 0.5, ease: EASE_SOFT }, 0.22)
        if (count) {
          const target = Number(count.dataset.count ?? '0')
          const state = { v: 0 }
          count.textContent = '00'
          tl.to(
            state,
            {
              v: target,
              duration: 0.7,
              ease: 'power2.out',
              onUpdate: () => {
                count.textContent = String(Math.round(state.v)).padStart(2, '0')
              },
              onComplete: () => {
                count.textContent = String(target).padStart(2, '0')
              },
            },
            0.25,
          )
        }
      })
    })

    /* ---- 3. Selected work: media mask, words, copy, badge ---- */
    toArray<HTMLElement>('.feature', root).forEach((feature) => {
      const media = feature.querySelector<HTMLElement>('.feature-media-col .media')
      const badge = feature.querySelector<HTMLElement>('.media-hit .media-badge')
      const copy = toArray<HTMLElement>('.feature-desc, .feature-actions', feature)
      const words = toArray<HTMLElement>('.feature-title .m-word-i', feature)

      if (media) gsap.set(media, { scale: 1.06, autoAlpha: 0 })
      if (badge) gsap.set(badge, { scale: 0.6, autoAlpha: 0 })
      if (copy.length) gsap.set(copy, { autoAlpha: 0, y: 20 })

      once(feature, 'top 82%', (tl) => {
        if (media) tl.to(media, { scale: 1, autoAlpha: 1, duration: 1.1 }, 0)
        if (words.length) tl.to(words, { yPercent: 0, duration: 0.7, stagger: 0.04 }, 0.12)
        if (copy.length) tl.to(copy, { autoAlpha: 1, y: 0, duration: 0.6, stagger: 0.05 }, 0.25)
        if (badge) tl.to(badge, { scale: 1, autoAlpha: 1, duration: 0.6 }, 0.55)
      })
    })

    /* ---- 4. More work: grid tiles ---- */
    const gridCols = () => (window.innerWidth > 1000 ? 3 : window.innerWidth > 620 ? 2 : 1)
    const cols = gridCols()
    toArray<HTMLElement>('.work-grid li', root).forEach((li, i) => {
      const media = li.querySelector<HTMLElement>('.tile-media .media')
      const badge = li.querySelector<HTMLElement>('.media-badge')
      const texts = toArray<HTMLElement>('.tile-title, .tile-cat, .tile-desc', li)

      if (media) gsap.set(media, { scale: 1.06, autoAlpha: 0 })
      if (badge) gsap.set(badge, { scale: 0.6, autoAlpha: 0 })
      if (texts.length) gsap.set(texts, { autoAlpha: 0, y: 16 })

      const delay = cols > 1 ? (i % cols) * 0.07 : 0
      once(
        li,
        'top 90%',
        (tl) => {
          if (media) tl.to(media, { scale: 1, autoAlpha: 1, duration: 0.95 }, 0)
          if (badge) tl.to(badge, { scale: 1, autoAlpha: 1, duration: 0.55 }, 0.35)
          if (texts.length) tl.to(texts, { autoAlpha: 1, y: 0, duration: 0.65, stagger: 0.04 }, 0.12)
        },
        delay,
      )
    })

    /* ---- 5. Tools: reveal the strip wrapper only (3D code is separate) ---- */
    const slot = root.querySelector<HTMLElement>('#tools .tool-tiles-slot')
    if (slot) {
      gsap.set(slot, { autoAlpha: 0, scale: 0.97 })
      once(slot, 'top 86%', (tl) => {
        tl.to(slot, { autoAlpha: 1, scale: 1, duration: 1.0 }, 0)
      })
    }

    /* ---- 6. Software I made ---- */
    toArray<HTMLElement>('.software-item', root).forEach((item) => {
      const words = toArray<HTMLElement>('.software-name .m-word-i', item)
      const copy = toArray<HTMLElement>(
        '.software-tagline, .software-desc, .software-meta, .software-links',
        item,
      )
      if (copy.length) gsap.set(copy, { autoAlpha: 0, y: 18 })

      once(item, 'top 84%', (tl) => {
        if (words.length) tl.to(words, { yPercent: 0, duration: 0.7, stagger: 0.04 }, 0)
        if (copy.length) tl.to(copy, { autoAlpha: 1, y: 0, duration: 0.6, stagger: 0.05 }, 0.12)
      })
    })

    /* ---- 7. Experience ---- */
    toArray<HTMLElement>('.experience-item', root).forEach((item, i) => {
      const companyWords = toArray<HTMLElement>('.experience-company .m-word-i', item)
      const location = item.querySelector<HTMLElement>('.experience-location')
      const roles = toArray<HTMLElement>('.experience-role', item)
      const summary = item.querySelector<HTMLElement>('.experience-summary')
      if (location) gsap.set(location, { autoAlpha: 0, y: 10 })
      if (summary) gsap.set(summary, { autoAlpha: 0, y: 16 })
      roles.forEach((role) => {
        const dates = role.querySelector<HTMLElement>('.experience-role-dates')
        const desc = role.querySelector<HTMLElement>('.experience-role-desc')
        if (dates) gsap.set(dates, { autoAlpha: 0, y: 10 })
        if (desc) gsap.set(desc, { autoAlpha: 0, y: 16 })
      })

      once(
        item,
        'top 84%',
        (tl) => {
          if (companyWords.length) {
            tl.to(companyWords, { yPercent: 0, duration: 0.65, stagger: 0.05 }, 0)
          }
          if (location) {
            tl.to(location, { autoAlpha: 1, y: 0, duration: 0.5, ease: EASE_SOFT }, 0.06)
          }
          let at = 0.1
          roles.forEach((role) => {
            const titleWords = toArray<HTMLElement>('.experience-role-title .m-word-i', role)
            const dates = role.querySelector<HTMLElement>('.experience-role-dates')
            const desc = role.querySelector<HTMLElement>('.experience-role-desc')
            if (titleWords.length) {
              tl.to(titleWords, { yPercent: 0, duration: 0.6, stagger: 0.04 }, at)
            }
            if (dates) tl.to(dates, { autoAlpha: 1, y: 0, duration: 0.5, ease: EASE_SOFT }, at + 0.04)
            if (desc) tl.to(desc, { autoAlpha: 1, y: 0, duration: 0.6 }, at + 0.08)
            at += 0.14
          })
          if (summary) tl.to(summary, { autoAlpha: 1, y: 0, duration: 0.6 }, at)
        },
        (i % 2) * 0.05,
      )
    })

    /* ---- 8. Education ---- */
    toArray<HTMLElement>('.education-item', root).forEach((item, i) => {
      const words = toArray<HTMLElement>('.education-qualification .m-word-i', item)
      const institution = item.querySelector<HTMLElement>('.education-institution')
      const dates = item.querySelector<HTMLElement>('.education-dates')
      if (institution) gsap.set(institution, { autoAlpha: 0, y: 14 })
      if (dates) gsap.set(dates, { autoAlpha: 0, y: 10 })

      once(
        item,
        'top 86%',
        (tl) => {
          if (words.length) tl.to(words, { yPercent: 0, duration: 0.65, stagger: 0.05 }, 0)
          if (institution) tl.to(institution, { autoAlpha: 1, y: 0, duration: 0.6 }, 0.08)
          if (dates) tl.to(dates, { autoAlpha: 1, y: 0, duration: 0.5, ease: EASE_SOFT }, 0.14)
        },
        (i % 2) * 0.06,
      )
    })

    /* ---- 9. About ---- */
    toArray<HTMLElement>('.about-text p', root).forEach((p) => {
      gsap.set(p, { autoAlpha: 0, y: 26 })
      once(p, 'top 86%', (tl) => {
        tl.to(p, { autoAlpha: 1, y: 0, duration: 0.65 }, 0)
      })
    })
    toArray<HTMLElement>('.about-facts .fact', root).forEach((fact, i) => {
      gsap.set(fact, { autoAlpha: 0, y: 16 })
      once(
        fact,
        'top 90%',
        (tl) => {
          tl.to(fact, { autoAlpha: 1, y: 0, duration: 0.65, ease: EASE_SOFT }, 0)
        },
        (i % 2) * 0.06,
      )
    })

    /* ---- 10. Contact + footer ---- */
    const contactLine = root.querySelector<HTMLElement>('.contact-line')
    if (contactLine) {
      gsap.set(contactLine, { autoAlpha: 0, y: 22 })
      once(contactLine, 'top 88%', (tl) => {
        tl.to(contactLine, { autoAlpha: 1, y: 0, duration: 0.6 }, 0)
      })
    }
    const email = root.querySelector<HTMLElement>('.contact-email')
    if (email) {
      const startY = () => email.offsetHeight + 48
      gsap.set(email, { y: startY })
      once(email, 'top 92%', (tl) => {
        tl.to(email, { y: 0, duration: 0.7 }, 0)
      })
    }
    const socials = toArray<HTMLElement>('.contact-socials li', root)
    if (socials.length) {
      gsap.set(socials, { autoAlpha: 0, y: 14 })
      once(socials[0], 'top 94%', (tl) => {
        tl.to(socials, { autoAlpha: 1, y: 0, duration: 0.6, stagger: 0.05, ease: EASE_SOFT }, 0)
      })
    }
    const footer = root.querySelector<HTMLElement>('.site-footer')
    const footerCopy = toArray<HTMLElement>('.site-footer-inner p', root)
    if (footer && footerCopy.length) {
      gsap.set(footerCopy, { autoAlpha: 0, y: 12 })
      once(footer, 'top 97%', (tl) => {
        tl.to(footerCopy, { autoAlpha: 1, y: 0, duration: 0.5, stagger: 0.05, ease: EASE_SOFT }, 0)
      })
    }

    /* ---- 11. Ambient loops (GSAP tweens, repeat: -1) ------------------- */
    type Loop = { el: Element; anim: { play: () => void; pause: () => void } }
    const loops: Loop[] = []
    const stops: (() => void)[] = []
    const addLoop = (el: Element, anim: Loop['anim']) => {
      loops.push({ el, anim })
    }

    // Hero media drifts slowly so the reel never sits still (26 s, both ways).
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

    // Shimmer sweeping across the accent line under the role (3.6 s).
    const shimmer = root.querySelector<HTMLElement>('.hero-role-line')
    if (shimmer) {
      addLoop(
        hero ?? shimmer,
        gsap.fromTo(
          shimmer,
          { backgroundPosition: '120% 0%' },
          { backgroundPosition: '-120% 0%', duration: 3.6, ease: 'none', repeat: -1 },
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

    // Pause each loop when its section is off-screen or the tab is hidden.
    const visible = new Map<Element, boolean>()
    const syncLoops = () => {
      const hidden = document.hidden
      loops.forEach(({ el, anim }) => {
        if (hidden || visible.get(el) === false) anim.pause()
        else anim.play()
      })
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
    }
    })

    /* ---- 12. Short parallax on the big Selected work media (desktop) ---- */
    mm.add('(min-width: 1000px) and (prefers-reduced-motion: no-preference)', () => {
      toArray<HTMLElement>('.feature-media-col', root).forEach((col) => {
        gsap.fromTo(
          col,
          { y: 26 },
          {
            y: -26,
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
    })

    return () => mm.revert()
  }, root)

  // If the page height changes after setup (for example when the lazy 3D
  // strip replaces its placeholder, or a web font settles), refresh the
  // trigger positions so late sections still reveal.
  let roTimer = 0
  const ro =
    typeof ResizeObserver !== 'undefined'
      ? new ResizeObserver(() => {
          window.clearTimeout(roTimer)
          roTimer = window.setTimeout(() => ScrollTrigger.refresh(), 120)
        })
      : null
  ro?.observe(root)

  const mq = window.matchMedia('(prefers-reduced-motion: reduce)')
  const onReduce = () => {
    if (mq.matches) cleanup()
  }
  function cleanup() {
    if (disposed) return
    disposed = true
    mq.removeEventListener('change', onReduce)
    ro?.disconnect()
    window.clearTimeout(roTimer)
    ctx.revert()
    splits.forEach((s) => s.restore())
    splits.length = 0
  }
  mq.addEventListener('change', onReduce)

  return cleanup
}
