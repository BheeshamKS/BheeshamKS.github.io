import { useCallback, useEffect, useRef, useState } from 'react'
import About from './components/About'
import Contact from './components/Contact'
import Education from './components/Education'
import Experience from './components/Experience'
import Footer from './components/Footer'
import Header from './components/Header'
import Hero from './components/Hero'
import Marquee from './components/Marquee'
import MoreWork from './components/MoreWork'
import SelectedWork from './components/SelectedWork'
import Software from './components/Software'
import Tools from './components/Tools'
import VideoPlayer from './components/VideoPlayer'
import { hero, marquee, site } from './data/content'
import { findVideo, moreWork, selectedWork } from './data/videos'
import type { VideoItem } from './data/videos'
import { initMotion, initPlayerPreload, initPointerGlow } from './lib/motion'

export default function App() {
  const [active, setActive] = useState<VideoItem | null>(null)
  const triggerRef = useRef<HTMLElement | null>(null)
  const openPlayer = useCallback((item: VideoItem, trigger?: HTMLElement | null) => {
    triggerRef.current =
      trigger ??
      (document.activeElement instanceof HTMLElement ? document.activeElement : null)
    setActive(item)
  }, [])
  const closePlayer = useCallback(() => setActive(null), [])
  const reel = findVideo(hero.reelSlug)

  useEffect(() => {
    let disposed = false
    let cleanupMotion: () => void = () => {}
    const stopGlow = initPointerGlow()
    const stopPreload = initPlayerPreload()
    initMotion(document.body).then((fn) => {
      if (disposed) fn()
      else cleanupMotion = fn
    })
    return () => {
      disposed = true
      cleanupMotion()
      stopGlow()
      stopPreload()
    }
  }, [])

  return (
    <>
      <div className="site-bg" aria-hidden="true" />
      <a className="skip" href="#main">
        {site.skipLabel}
      </a>
      <Header />
      {/* ScrollSmoother wrapper: plain blocks until GSAP creates the smoother
          on desktop; phones keep native touch scrolling. */}
      <div id="smooth-wrapper">
        <div id="smooth-content">
          <main id="main" tabIndex={-1}>
            <Hero reel={reel} onPlay={openPlayer} />
            <SelectedWork items={selectedWork} onPlay={openPlayer} />
            <Marquee items={marquee.sets[0]} label="Keywords" />
            <MoreWork items={moreWork} onPlay={openPlayer} />
            <Tools />
            <Software />
            <Marquee items={marquee.sets[1]} label="Keywords" />
            <Experience />
            <Education />
            <About />
            <Contact />
          </main>
          <Footer />
        </div>
      </div>
      {active && (
        <VideoPlayer
          key={active.slug}
          item={active}
          returnFocus={triggerRef.current}
          onClose={closePlayer}
        />
      )}
    </>
  )
}
