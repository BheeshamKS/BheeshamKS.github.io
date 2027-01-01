import { footer, site } from '../data/content'

export default function Footer() {
  const year = new Date().getFullYear()
  return (
    <footer className="site-footer">
      <span className="footer-sweep" aria-hidden="true">
        <span />
      </span>
      <div className="wrap site-footer-inner">
        <p>
          © {year} {site.name}
        </p>
        <p>{footer.madeLine}</p>
      </div>
    </footer>
  )
}
