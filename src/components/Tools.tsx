import { sections } from '../data/content'
import SectionBar from './SectionBar'
import ToolTilesMount from './ToolTilesMount'

/** 03 / Tools I work in: the 3D logo strip. Sits on ink so the strip blends. */
export default function Tools() {
  return (
    <section id="tools" className="section wrap tools-section" aria-labelledby="tools-heading">
      <div id="tools-heading">
        <SectionBar
          index={sections.tools.index}
          label={sections.tools.label}
          meta={sections.tools.meta}
        />
      </div>
      <ToolTilesMount />
    </section>
  )
}
