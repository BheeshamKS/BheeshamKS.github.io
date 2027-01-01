type Props = {
  index: string
  label: string
  meta?: string
  /** Count-up number for the right side: shows "03 pieces", counts up on reveal. */
  count?: { value: number; unit: string }
  /** Heading level for the bar label. Bars introduce sections, so h2 by default. */
  as?: 'h2' | 'p'
}

/** Numbered section rail: "01 / Selected work" with the hairline and accent bar. */
export default function SectionBar({ index, label, meta, count, as = 'h2' }: Props) {
  const Tag = as
  return (
    <div className="section-bar">
      <div className="section-bar-label">
        <span className="mono section-index">{index}</span>
        <span className="mono section-slash" aria-hidden="true">
          /
        </span>
        <Tag className="section-name">{label}</Tag>
      </div>
      {count ? (
        <p className="mono section-meta">
          <span className="section-count" data-count={count.value}>
            {String(count.value).padStart(2, '0')}
          </span>{' '}
          {count.unit}
        </p>
      ) : meta ? (
        <p className="mono section-meta">{meta}</p>
      ) : null}
      <span className="bar-rule" aria-hidden="true" />
      <span className="bar-fill" aria-hidden="true" />
    </div>
  )
}
