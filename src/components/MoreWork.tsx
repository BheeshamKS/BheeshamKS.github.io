import { player, sections } from '../data/content'
import type { VideoItem } from '../data/videos'
import { PlayIcon } from './icons'
import SectionBar from './SectionBar'
import VideoMedia from './VideoMedia'

type Props = {
  items: VideoItem[]
  onPlay: (item: VideoItem, trigger?: HTMLElement | null) => void
}

export default function MoreWork({ items, onPlay }: Props) {
  if (items.length === 0) return null

  return (
    <section id="more-work" className="section wrap" aria-labelledby="more-heading">
      <div id="more-heading">
        <SectionBar
          index={sections.more.index}
          label={sections.more.label}
          count={{
            value: items.length,
            unit: items.length === 1 ? 'piece' : 'pieces',
          }}
        />
      </div>

      <ul className="work-grid">
        {items.map((item) => (
          <li key={item.slug}>
            <button
              type="button"
              className="tile"
              onClick={(event) => onPlay(item, event.currentTarget)}
              aria-label={`${player.playWithSound}: ${item.title}`}
            >
              <span className="tile-media">
                <VideoMedia item={item} alt="" />
                <span className="media-badge" aria-hidden="true">
                  <PlayIcon />
                </span>
              </span>
              <span className="tile-body">
                <span className="tile-head">
                  <span className="tile-title">{item.title}</span>
                  <span className="mono tile-cat">{item.category}</span>
                </span>
                {item.description && <span className="tile-desc">{item.description}</span>}
              </span>
            </button>
          </li>
        ))}
      </ul>
    </section>
  )
}
