import { education, sections } from '../data/content'
import SectionBar from './SectionBar'

/** 06 / Education: BS Data Science, then CS50x. */
export default function Education() {
  const count = education.length
  return (
    <section id="education" className="section wrap" aria-labelledby="education-heading">
      <div id="education-heading">
        <SectionBar
          index={sections.education.index}
          label={sections.education.label}
          count={{ value: count, unit: count === 1 ? 'program' : 'programs' }}
        />
      </div>

      <ol className="education-list">
        {education.map((entry) => (
          <li className="education-item" key={entry.qualification}>
            <h3 className="education-qualification">{entry.qualification}</h3>
            <div className="education-body">
              <p className="education-institution">{entry.institution}</p>
              <p className="mono education-dates">{entry.dates}</p>
            </div>
          </li>
        ))}
      </ol>
    </section>
  )
}
