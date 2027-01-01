type Props = {
  items: string[]
  label: string
}

/**
 * Thin keyword band between sections.
 * - Renders two copies of the list so the loop has no seam.
 * - Motion lives in src/lib/motion.ts (GSAP xPercent loop, hover slow-down,
 *   pause off-screen) so there is one motion system.
 * - The duplicate list is hidden from assistive tech and in reduced motion.
 */
export default function Marquee({ items, label }: Props) {
  const row = (hidden: boolean) => (
    <ul className="marquee-list" aria-hidden={hidden ? 'true' : undefined}>
      {items.map((item) => (
        <li key={item}>{item}</li>
      ))}
    </ul>
  )

  return (
    <div className="marquee" aria-label={label}>
      <div className="marquee-track">
        {row(false)}
        {row(true)}
      </div>
    </div>
  )
}
