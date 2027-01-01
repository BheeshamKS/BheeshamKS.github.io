import { Component, lazy, Suspense } from 'react'
import type { ReactNode } from 'react'
import { tools } from '../data/content'

/**
 * Slot for the 3D tool tiles (src/components/ToolTiles.tsx, owned by the 3D work).
 *
 * - ToolTiles is loaded with React.lazy so its code stays out of the main bundle.
 *   ToolTiles loads three.js itself, only when the strip is near the screen and
 *   the device can handle it.
 * - The placeholder has the same aspect ratio (16:10, 20:63 on small screens) as
 *   the strip, so the layout does not move while the chunk loads or if it fails.
 */
const ToolTiles = lazy(() => import('./ToolTiles'))

function Placeholder() {
  return (
    <div className="tool-tiles-placeholder" role="img" aria-label={tools.placeholderLabel}>
      <span className="mono">3D tool tiles</span>
    </div>
  )
}

class TilesBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false }

  static getDerivedStateFromError() {
    return { failed: true }
  }

  render() {
    return this.state.failed ? <Placeholder /> : this.props.children
  }
}

export default function ToolTilesMount() {
  return (
    <div className="tool-tiles-slot">
      <TilesBoundary>
        <Suspense fallback={<Placeholder />}>
          <ToolTiles />
        </Suspense>
      </TilesBoundary>
    </div>
  )
}
