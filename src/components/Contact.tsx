import { contact, sections } from '../data/content'
import { ExternalIcon } from './icons'
import SectionBar from './SectionBar'

export default function Contact() {
  return (
    <section id="contact" className="section wrap contact-inner" aria-labelledby="contact-heading">
      <div id="contact-heading">
        <SectionBar
          index={sections.contact.index}
          label={sections.contact.label}
          meta={sections.contact.meta}
        />
      </div>

      <p className="contact-line">{contact.line}</p>
      <p className="contact-email-wrap">
        <a className="contact-email" href={`mailto:${contact.email}`}>
          {contact.email}
        </a>
      </p>

      <ul className="contact-socials">
        {contact.socials.map((social) => (
          <li key={social.href}>
            <a className="link" href={social.href} target="_blank" rel="noopener noreferrer">
              {social.label}
              <ExternalIcon />
              <span className="vh"> (opens in a new tab)</span>
            </a>
          </li>
        ))}
      </ul>
    </section>
  )
}
