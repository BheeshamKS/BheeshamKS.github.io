import { useEffect, useRef, useState } from 'react'
import { site } from '../data/content'

export default function Header() {
  const headerRef = useRef<HTMLElement>(null)
  const [scrolled, setScrolled] = useState(false)
  const [active, setActive] = useState('')

  useEffect(() => {
    let frame = 0
    let followUntil = 0
    let followCap = 0
    let lastTransform = ''
    const tick = () => {
      frame = 0
      update()
      // ScrollSmoother keeps easing after native scroll events stop (long
      // jumps take a couple of seconds), so follow the content transform for
      // a short time and keep going while it is still moving.
      const content = document.getElementById('smooth-content')
      const transform = content ? content.style.transform : ''
      const moving = transform !== lastTransform
      lastTransform = transform
      const now = performance.now()
      if (now < followUntil || (moving && now < followCap)) {
        frame = requestAnimationFrame(tick)
      }
    }
    const update = () => {
      frame = 0
      setScrolled(window.scrollY > 24)
      // The active section is the last one whose top has passed a line a
      // little below the header. Above the first section, nothing is active.
      const headerHeight = headerRef.current?.offsetHeight ?? 64
      const line = headerHeight + window.innerHeight * 0.3
      let current = ''
      for (const item of site.nav) {
        const id = item.href.replace('#', '')
        const section = document.getElementById(id)
        if (section && section.getBoundingClientRect().top <= line) current = id
      }
      // On short viewports the last section may never reach the line, so at
      // the very bottom of the page the last link is the active one.
      if (
        window.scrollY > 0 &&
        window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 2
      ) {
        current = site.nav[site.nav.length - 1].href.replace('#', '')
      }
      setActive((prev) => (prev === current ? prev : current))
    }
    const onScroll = () => {
      const now = performance.now()
      followUntil = now + 1400
      followCap = now + 5000
      if (!frame) frame = requestAnimationFrame(tick)
    }
    update()
    window.addEventListener('scroll', onScroll, { passive: true })
    window.addEventListener('resize', onScroll)
    return () => {
      window.removeEventListener('scroll', onScroll)
      window.removeEventListener('resize', onScroll)
      if (frame) cancelAnimationFrame(frame)
    }
  }, [])

  return (
    <header ref={headerRef} className={`site-header${scrolled ? ' is-scrolled' : ''}`}>
      <div className="wrap site-header-inner">
        <a className="wordmark" href="#top" aria-label={`${site.name}, back to top`}>
          {site.wordmark}
        </a>
        <nav className="site-nav" aria-label="Main">
          <ul>
            {site.nav.map((item) => {
              const id = item.href.replace('#', '')
              return (
                <li key={item.href}>
                  <a href={item.href} aria-current={active === id ? 'location' : undefined}>
                    {item.label}
                  </a>
                </li>
              )
            })}
          </ul>
        </nav>
      </div>
      <span className="scroll-progress" aria-hidden="true">
        <span className="scroll-progress-bar" />
      </span>
    </header>
  )
}
