import { sections, player } from '../data/content'
import type { VideoItem } from '../data/videos'
import { PlayIcon } from './icons'
import SectionBar from './SectionBar'
import VideoMedia from './VideoMedia'

type Props = {
  items: VideoItem[]
  onPlay: (item: VideoItem, trigger?: HTMLElement | null) => void
}

export default function SelectedWork({ items, onPlay }: Props) {
  return (
    <section id="work" className="section wrap" aria-labelledby="work-heading">
      <div id="work-heading">
        <SectionBar
          index={sections.work.index}
          label={sections.work.label}
          count={{
            value: items.length,
            unit: items.length === 1 ? 'piece' : 'pieces',
          }}
        />
      </div>

      {items.map((item, index) => {
        const titleId = `feature-${item.slug}`
        const flip = index % 2 === 1
        return (
          <article
            key={item.slug}
            className={`feature${flip ? ' feature--flip' : ''}`}
            aria-labelledby={titleId}
          >
            <div className="feature-media-col">
              <VideoMedia item={item} alt="" />
              <button
                type="button"
                className="media-hit"
                onClick={(event) => onPlay(item, event.currentTarget)}
                aria-label={`${player.playWithSound}: ${item.title}`}
              >
                <span className="media-badge" aria-hidden="true">
                  <PlayIcon />
                </span>
              </button>
            </div>

            <div className="feature-text">
              <h3 id={titleId} className="feature-title">
                {item.title}
              </h3>
              {item.description && <p className="feature-desc">{item.description}</p>}
              <div className="feature-actions">
                <button
                  type="button"
                  className="btn btn-ghost"
                  aria-label={`${player.playWithSound}: ${item.title}`}
                  onClick={(event) => onPlay(item, event.currentTarget)}
                >
                  <PlayIcon />
                  {player.playWithSound}
                </button>
                <span className="mono feature-cat">{item.category}</span>
              </div>
            </div>
          </article>
        )
      })}
    </section>
  )
}
