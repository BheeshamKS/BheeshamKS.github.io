import { experience, sections } from '../data/content'
import SectionBar from './SectionBar'

/** 05 / Experience: Aydieo International, then Independent. Newest role first. */
export default function Experience() {
  const roleCount = experience.reduce((total, entry) => total + entry.roles.length, 0)
  return (
    <section id="experience" className="section wrap" aria-labelledby="experience-heading">
      <div id="experience-heading">
        <SectionBar
          index={sections.experience.index}
          label={sections.experience.label}
          count={{ value: roleCount, unit: roleCount === 1 ? 'role' : 'roles' }}
        />
      </div>

      <div className="experience-timeline">
        <span className="experience-line" aria-hidden="true">
          <span />
        </span>
        <ol className="experience-list">
          {experience.map((entry) => (
            <li className="experience-item" key={entry.company}>
              <div className="experience-id">
                <h3 className="experience-company">{entry.company}</h3>
                {entry.location && (
                  <p className="mono experience-location">{entry.location}</p>
                )}
              </div>
              <div className="experience-body">
                <ol className="experience-roles">
                  {entry.roles.map((role) => (
                    <li className="experience-role" key={role.title}>
                      <div className="experience-role-head">
                        <h4 className="experience-role-title">{role.title}</h4>
                        <p className="mono experience-role-dates">{role.dates}</p>
                      </div>
                      {role.description && (
                        <p className="experience-role-desc">{role.description}</p>
                      )}
                    </li>
                  ))}
                </ol>
                {entry.summary && <p className="experience-summary">{entry.summary}</p>}
              </div>
            </li>
          ))}
        </ol>
      </div>
    </section>
  )
}
