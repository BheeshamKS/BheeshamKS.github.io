import { sections, software } from '../data/content'
import { ExternalIcon } from './icons'
import SectionBar from './SectionBar'

/** 04 / Software I made: FreeFlow, FreeFlow Pocket, Render Night Mini. */
export default function Software() {
  return (
    <section id="software" className="section wrap" aria-labelledby="software-heading">
      <div id="software-heading">
        <SectionBar
          index={sections.software.index}
          label={sections.software.label}
          count={{
            value: software.length,
            unit: software.length === 1 ? 'app' : 'apps',
          }}
        />
      </div>

      <ul className="software-list">
        {software.map((entry) => (
          <li key={entry.name} className="software-item">
            <div className="software-intro">
              <h3 className="software-name">{entry.name}</h3>
              <p className="software-tagline">{entry.tagline}</p>
            </div>
            <div className="software-body">
              <p className="software-desc">{entry.description}</p>
              <p className="mono software-meta">{entry.meta}</p>
              <div className="software-links">
                {entry.links.map((link) => (
                  <a
                    key={link.href}
                    className="link"
                    href={link.href}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    {link.label}
                    <ExternalIcon />
                    <span className="vh"> (opens in a new tab)</span>
                  </a>
                ))}
              </div>
            </div>
          </li>
        ))}
      </ul>
    </section>
  )
}
