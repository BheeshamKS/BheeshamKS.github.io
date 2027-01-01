import { useEffect, useRef, useState } from "react";
import { TOOLS } from "../three/tiles";
import "../three/tool-tiles.css";

/**
 * 3D tool tiles for the Software section.
 * Fills the parent width: 16:5 on desktop, 16:10 on small screens.
 *
 * - Shows a still poster image first. No 3D code loads until the strip is
 *   near the screen (IntersectionObserver).
 * - `three` and the scene load as one lazy chunk, only on capable devices.
 * - The render loop stops off-screen and while the tab is hidden.
 * - prefers-reduced-motion: no idle turn, no pointer tilt, one still frame.
 * - No WebGL, save-data or a weak device: the poster stays.
 */

const POSTER = "/tool-tiles.webp";
const LABEL = `3D tiles with the logos of the tools Bheesham works in: ${TOOLS.map((t) => t.label).join(", ")}.`;

interface SceneHandle {
  setActive(active: boolean): void;
  setScroll(progress: number): void;
  dispose(): void;
}

/** WebGL 2 or WebGL 1 on a throwaway canvas. */
function hasWebGL(): boolean {
  try {
    const canvas = document.createElement("canvas");
    return Boolean(canvas.getContext("webgl2") ?? canvas.getContext("webgl"));
  } catch {
    return false;
  }
}

/** Save-data, low memory or few cores: keep the poster and skip `three`. */
function isConstrained(): boolean {
  if (window.matchMedia("(prefers-reduced-data: reduce)").matches) return true;
  const nav = navigator as Navigator & {
    deviceMemory?: number;
    connection?: { saveData?: boolean };
  };
  if (nav.connection?.saveData) return true;
  if ((nav.hardwareConcurrency ?? 8) <= 4) return true;
  if (nav.deviceMemory !== undefined && nav.deviceMemory <= 2) return true;
  return false;
}

export default function ToolTiles() {
  const hostRef = useRef<HTMLDivElement>(null);
  const handleRef = useRef<SceneHandle | null>(null);
  const activeRef = useRef(false);
  const [enabled, setEnabled] = useState(false);
  const [ready, setReady] = useState(false);
  const [lost, setLost] = useState(false);

  // Decide once, when the strip first comes near the screen.
  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;
    if (isConstrained() || !hasWebGL()) return;

    const io = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setEnabled(true);
          io.disconnect();
        }
      },
      { rootMargin: "200px 0px" },
    );
    io.observe(host);
    return () => io.disconnect();
  }, []);

  // Load the lazy scene chunk and build it in the host.
  useEffect(() => {
    if (!enabled) return;
    const host = hostRef.current;
    if (!host) return;

    let cancelled = false;
    let handle: SceneHandle | null = null;
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    import("../three/scene")
      .then(({ createToolTilesScene }) =>
        createToolTilesScene(host, {
          reducedMotion,
          onReady: () => {
            if (!cancelled) {
              setReady(true);
              setLost(false);
              // Let the motion system recalculate trigger positions.
              window.dispatchEvent(new Event("portfolio:layout"));
            }
          },
          onContextLost: () => {
            if (!cancelled) setLost(true);
          },
          onContextRestored: () => {
            if (!cancelled) {
              setLost(false);
              handle?.setActive(activeRef.current);
            }
          },
        }),
      )
      .then((created) => {
        if (cancelled) {
          created.dispose();
          return;
        }
        handle = created;
        handleRef.current = created;
        created.setScroll(Number(host.dataset.scrollProgress ?? 0) || 0);
        created.setActive(activeRef.current);
      })
      .catch(() => {
        // No 3D: the poster stays in place.
      });

    return () => {
      cancelled = true;
      handleRef.current = null;
      handle?.dispose();
      setReady(false);
      setLost(false);
    };
  }, [enabled]);

  // Scroll progress through the strip drives a small extra rotation of the
  // tiles (rAF-throttled; follows smooth scrolling after the wheel stops).
  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let frame = 0;
    let followUntil = 0;
    const update = () => {
      frame = 0;
      const rect = host.getBoundingClientRect();
      const vh = window.innerHeight || 1;
      const p = Math.min(1, Math.max(0, (vh - rect.top) / (vh + rect.height)));
      host.dataset.scrollProgress = p.toFixed(3);
      handleRef.current?.setScroll(p);
      if (performance.now() < followUntil) frame = requestAnimationFrame(tick);
    };
    const tick = () => update();
    const onScroll = () => {
      followUntil = performance.now() + 1400;
      if (!frame) frame = requestAnimationFrame(tick);
    };
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      if (frame) cancelAnimationFrame(frame);
    };
  }, []);

  // Run the loop only while the strip is on screen and the tab is visible.
  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;

    let inView = false;
    const update = () => {
      const active = inView && !document.hidden;
      activeRef.current = active;
      handleRef.current?.setActive(active);
    };
    const io = new IntersectionObserver(
      (entries) => {
        const entry = entries[entries.length - 1];
        inView = entry ? entry.isIntersecting : false;
        update();
      },
      { rootMargin: "60px 0px" },
    );
    io.observe(host);
    document.addEventListener("visibilitychange", update);
    return () => {
      io.disconnect();
      document.removeEventListener("visibilitychange", update);
    };
  }, []);

  const showPoster = !ready || lost;

  return (
    <div ref={hostRef} className="tt" role="img" aria-label={LABEL}>
      <picture>
        <img
          className={`tt__media tt__poster${showPoster ? "" : " tt__poster--out"}`}
          src={POSTER}
          width={1200}
          height={375}
          alt=""
          loading="lazy"
          decoding="async"
          draggable={false}
        />
      </picture>
      <div className="tt__labels" aria-hidden="true">
        {TOOLS.map((tool) => (
          <span key={tool.id} data-tile={tool.id}>
            {tool.label}
          </span>
        ))}
      </div>
      <ul className="tt__names" aria-hidden="true">
        {TOOLS.map((tool) => (
          <li key={tool.id}>{tool.label}</li>
        ))}
      </ul>
    </div>
  );
}
