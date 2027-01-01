import { about, sections } from '../data/content'
import SectionBar from './SectionBar'

export default function About() {
  return (
    <section id="about" className="section wrap" aria-labelledby="about-heading">
      <div id="about-heading">
        <SectionBar
          index={sections.about.index}
          label={sections.about.label}
          meta={sections.about.meta}
        />
      </div>

      <div className="about-grid">
        <div className="about-text">
          {about.paragraphs.map((text) => (
            <p key={text}>{text}</p>
          ))}
        </div>
        <dl className="about-facts">
          {about.facts.map((fact) => (
            <div className="fact" key={fact.label}>
              <dt className="mono">{fact.label}</dt>
              <dd>{fact.value}</dd>
            </div>
          ))}
        </dl>
      </div>
    </section>
  )
}
