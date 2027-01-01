# 3D tool logos

`src/components/ToolTiles.tsx` (default export `<ToolTiles />`, no props) draws the
Software section visual: three separate 3D logo objects (**Blender** first and
largest, then DaVinci Resolve, then Photoshop), each in its own space with its
own halo ring, reflective floor, light pool and drifting chrome shards. No
plates, no cards.

- Desktop (> 720px): a wide staggered row, left to right Blender, DaVinci
  Resolve, Photoshop. Box is **16:10** (`aspect-ratio: 16 / 10`).
- Phone (<= 720px): a vertical stack of three big objects, top to bottom
  Blender, DaVinci Resolve, Photoshop. Box is **20:63** (`aspect-ratio: 20 / 63`,
  about 1:3.15).
- Names are HTML text placed under each object by projecting a point in 3D each
  frame. They track the object at every width.
- Lazy scene chunk: about 627 kB raw, 163 kB gzip.

## Files

| File | Role |
| --- | --- |
| `src/components/ToolTiles.tsx` | React wrapper. Poster first, lazy `three` load, visibility, fallback rules, label elements. |
| `src/three/scene.ts` | The Three.js scene (lazy chunk): extruded logos, studio env, layout, motion, entry. |
| `src/three/tiles.ts` | Tool list, accent colours, order. Start here to edit. |
| `src/three/logos.ts` | Logo marks as SVG path data (sources in the header). |
| `src/three/logos/` | Source SVG for the Photoshop mark. |
| `src/three/tool-tiles.css` | Scoped styles (`.tt*`), including the two aspect ratios. |
| `public/tool-tiles.webp` | Still poster (1200x750, 16:10, ink background baked in). |
| `src/three/preview/` | Last screenshots: desktop, mobile, poster. |

## How it works

1. A poster `<img>` shows at once. Nothing 3D loads yet.
2. When the box comes within 200px of the screen (IntersectionObserver) and the
   device passes the checks, `import("../three/scene")` pulls one lazy chunk
   (three.js + SVGLoader + scene).
3. Each logo path is parsed with `SVGLoader` and extruded with a deep bevel
   (`ExtrudeGeometry`, depth 0.3, bevel 0.085/0.07). Faces are bone-white
   clearcoat; sides use the tool accent.
4. Reflections come from a code-built studio: bright panels in a dark room,
   baked once with `PMREMGenerator` (no external HDR file). A warm key, a cobalt
   rim and a low fill light add crisp bevel highlights.
5. Each object has its own dark mirror floor disc, two thin track rings, an
   additive light pool, a glow sprite, two halo rings orbiting slowly, and ten
   chrome shards drifting around it. The accent colour is per tool in `tiles.ts`.
6. Motion: each logo bobs and turns on its own axis (a wide swing, not a full
   spin, so the mark is never seen mirrored). The whole field leans toward the
   pointer on a spring. The first time the field comes into view, the objects
   swing in one by one on a spring (staggered). The entry plays once.
7. The canvas fades in over the poster. The loop stops when the box is off-screen
   or the tab is hidden (`document.hidden`).
8. Pixel ratio is capped at 1.5. `prefers-reduced-motion` draws one still frame:
   no swing, no bob, no pointer tilt, no entry animation.
9. The poster stays (and `three` is never fetched) when there is no WebGL,
   save-data is on, `hardwareConcurrency <= 4`, `deviceMemory <= 2` or
   `prefers-reduced-data` is set. On narrow screens in poster mode, the names
   show as one line under the image.
10. On WebGL context loss the canvas hides and the poster returns. On restore
    the scene resumes or re-draws its still frame.

## Change the tool list or colours

- **Tools:** edit `TOOLS` in `src/three/tiles.ts` (`label`, `logo`, `accent`,
  `hero`). Add the mark to `LOGOS` in `src/three/logos.ts` first. Wide layout
  positions are `pitch` and `lift` in `planFor()`; the stack uses `pitch`.
- **Sizes:** `LOGO_SIZE`, `HERO_SIZE`, `FLOOR_R`, `RING_R` at the top of `scene.ts`.
- **Colours:** `PALETTE` and the `accent` values in `tiles.ts`; glow strength in
  `glowTexture()` and the `pool` / `glow` opacity values in `scene.ts`.
- **Lighting:** `studioEnvironment()` (panel colours and power) in `scene.ts`.
- **Motion:** `REST_YAW`, the swing amplitude in `pose()`, the pointer spring
  (`ks`, `ds`), and the intro spring in `pose()`.
- **Box shape:** `.tt` in `tool-tiles.css` (16:10 desktop, 20:63 at 720px and
  below). If you change it, match `boxW` / `boxH` in `planFor()`.

## After a visual change

Re-render the poster: load the component in a 1200x750 box (16:10), force
reduced motion, screenshot the box and save it as WebP (quality ~86) to
`public/tool-tiles.webp`.

## Logo sources

- Blender, DaVinci Resolve: Simple Icons (`simple-icons` npm package, MIT).
- Photoshop: Adobe Photoshop CC icon SVG, the two "Ps" glyph paths, via Wikimedia
  Commons (`Adobe_Photoshop_CC_icon.svg`).

All marks belong to their owners and are used only to name the tools.
