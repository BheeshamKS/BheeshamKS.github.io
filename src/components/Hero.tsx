import { hero, site } from '../data/content'
import type { VideoItem } from '../data/videos'
import { PlayIcon } from './icons'
import VideoMedia from './VideoMedia'

type Props = {
  reel: VideoItem | undefined
  onPlay: (item: VideoItem, trigger?: HTMLElement | null) => void
}

export default function Hero({ reel, onPlay }: Props) {
  return (
    <>
      <section id="top" className="hero" aria-labelledby="hero-name">
        {reel && (
          <div className="hero-media">
            <VideoMedia item={reel} alt={hero.reelAlt} eager fadeLoop />
          </div>
        )}
        <div className="hero-scrim" aria-hidden="true" />
        <span className="hero-glow" aria-hidden="true" />

        <div className="wrap hero-content">
          <h1 id="hero-name" className="hero-name">
            {site.nameLines.map((line) => (
              <span className="hero-line" key={line}>
                <span className="hero-line-inner">
                  {line}
                  {' '}
                </span>
              </span>
            ))}
          </h1>

          <p className="hero-role hero-fade">
            {site.role}
            <span className="hero-role-line" aria-hidden="true" />
          </p>

          <div className="hero-actions hero-fade">
            {reel && (
              <button
                type="button"
                className="reel-btn"
                aria-haspopup="dialog"
                onClick={(event) => onPlay(reel, event.currentTarget)}
              >
                <span className="reel-btn-icon" aria-hidden="true">
                  <span className="reel-btn-halo" />
                  <PlayIcon />
                </span>
                <span className="reel-btn-label">{hero.playLabel}</span>
              </button>
            )}
            <a className="mono hero-cue" href="#work">
              {hero.scrollCue} <span aria-hidden="true">↓</span>
            </a>
          </div>
        </div>
      </section>
      {/* Full-width ink seal over the hero's bottom edge (see .hero-seam). */}
      <div className="hero-seam" aria-hidden="true" />
    </>
  )
}
