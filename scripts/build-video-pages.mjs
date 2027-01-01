#!/usr/bin/env node
/**
 * Build-time generator for the static video share pages.
 *
 * Runs after `vite build` (see package.json). Reads `dist/.video-manifest.json`
 * that vite.config.ts emits from src/data/videos.ts, then writes:
 *
 *   dist/video/<slug>/index.html   one page per video, with its own head tags
 *                                  so shared links show a preview card
 *   dist/sitemap.xml               homepage + every /video/<slug>/ URL
 *   public/sitemap.xml             same list, kept in the repo
 *   dist/404.html                  copy of the built index.html (SPA fallback)
 *
 * The pages are plain HTML with a small inline player: no app bundle, no
 * JavaScript needed to play the clip. They use the full mp4 with sound (the
 * `<slug>-preview.mp4` files are 5 s muted loops for the cards on the site).
 */
import {
  copyFileSync,
  existsSync,
  mkdirSync,
  readFileSync,
  readdirSync,
  rmSync,
  writeFileSync,
} from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const DIST = join(ROOT, 'dist')
const PUBLIC = join(ROOT, 'public')
const MANIFEST = join(DIST, '.video-manifest.json')

if (!existsSync(MANIFEST)) {
  console.error('build-video-pages: dist/.video-manifest.json is missing. Run `vite build` first.')
  process.exit(1)
}

const manifest = JSON.parse(readFileSync(MANIFEST, 'utf8'))
const site = manifest.site
const origin = String(site.url).replace(/\/+$/, '')
const home = `${origin}/`
const videos = Array.isArray(manifest.videos) ? manifest.videos : []

const esc = (value) =>
  String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')

/** Absolute URL for a root-relative site path such as /videos/x.mp4. */
const abs = (path) => (/^https?:\/\//.test(path) ? path : `${origin}${path.startsWith('/') ? '' : '/'}${path}`)

// --- Fonts: reuse the hashed woff2 files Vite copied from @fontsource -------

const assetFiles = existsSync(join(DIST, 'assets')) ? readdirSync(join(DIST, 'assets')) : []
const findAsset = (pattern) => assetFiles.find((name) => pattern.test(name))
const archivo = findAsset(/^archivo-latin-wght-normal-.*\.woff2$/)
const mono = findAsset(/^jetbrains-mono-latin-wght-normal-.*\.woff2$/)

const fontFaces = [
  archivo &&
    `@font-face{font-family:'Archivo Variable';font-style:normal;font-display:swap;font-weight:100 900;src:url('/assets/${archivo}') format('woff2-variations');}`,
  mono &&
    `@font-face{font-family:'JetBrains Mono Variable';font-style:normal;font-display:swap;font-weight:100 800;src:url('/assets/${mono}') format('woff2-variations');}`,
]
  .filter(Boolean)
  .join('\n      ')

const CSS = `
      :root {
        --ink: #090a0b;
        --panel: #121314;
        --text: #f1eee8;
        --soft: #c9c5bd;
        --muted: #98948c;
        --line: #232323;
        --line-strong: #3a3a3a;
        --accent: #4f6bff;
        --sans: 'Archivo Variable', 'Archivo', system-ui, -apple-system, 'Segoe UI', sans-serif;
        --mono: 'JetBrains Mono Variable', 'JetBrains Mono', ui-monospace, Menlo, monospace;
        --pad: clamp(18px, 4vw, 56px);
      }
      *, *::before, *::after { box-sizing: border-box; }
      html { background: var(--ink); color-scheme: dark; -webkit-text-size-adjust: 100%; }
      body {
        margin: 0;
        min-height: 100svh;
        display: flex;
        flex-direction: column;
        background:
          radial-gradient(rgba(241, 238, 232, 0.055) 1px, transparent 1.3px) 0 0 / 32px 32px,
          var(--ink);
        color: var(--text);
        font-family: var(--sans);
        line-height: 1.5;
        -webkit-font-smoothing: antialiased;
        text-rendering: optimizeLegibility;
      }
      a { color: inherit; text-decoration: none; }
      :focus-visible { outline: 2px solid var(--accent); outline-offset: 3px; border-radius: 2px; }
      .mono { font-family: var(--mono); }
      .wrap { width: 100%; max-width: 1160px; margin-inline: auto; padding-inline: var(--pad); }
      .site-head { border-bottom: 1px solid var(--line); }
      .site-head .wrap {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 16px;
        min-height: 64px;
        padding-block: 10px;
      }
      .wordmark { font-weight: 800; font-size: 1.05rem; letter-spacing: -0.035em; }
      .role {
        margin: 0;
        color: var(--muted);
        font-size: 0.6rem;
        letter-spacing: 0.1em;
        text-transform: uppercase;
        text-align: right;
      }
      main { flex: 1; padding-block: clamp(22px, 3.6vw, 44px) clamp(36px, 6vw, 72px); }
      .cat {
        margin: 0;
        color: var(--accent);
        font-size: 0.64rem;
        letter-spacing: 0.1em;
        text-transform: uppercase;
      }
      h1 {
        margin: 10px 0 0;
        font-size: clamp(1.75rem, 4.6vw, 3.3rem);
        font-weight: 800;
        line-height: 1.02;
        letter-spacing: -0.04em;
        text-wrap: balance;
      }
      .stage {
        margin-top: clamp(16px, 2.4vw, 26px);
        background: #000;
        border: 1px solid #2c2c2c;
        border-radius: 8px;
        overflow: hidden;
      }
      .stage video {
        display: block;
        width: 100%;
        aspect-ratio: 16 / 9;
        max-height: 74svh;
        object-fit: contain;
        background: #000;
      }
      .desc {
        margin: clamp(14px, 2vw, 20px) 0 0;
        max-width: 62ch;
        color: var(--soft);
        font-size: clamp(0.95rem, 1.5vw, 1.08rem);
      }
      .actions {
        margin-top: clamp(18px, 2.6vw, 28px);
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        gap: 12px 22px;
      }
      .back {
        display: inline-flex;
        align-items: center;
        gap: 10px;
        padding: 13px 20px;
        border-radius: 3px;
        background: var(--text);
        color: var(--ink);
        font-weight: 600;
        font-size: 0.95rem;
        transition: background-color 0.2s ease, color 0.2s ease;
      }
      .back:hover { background: var(--accent); color: #fff; }
      .all { color: var(--text); font-weight: 600; font-size: 0.93rem; text-decoration: underline; text-decoration-color: #56544f; text-underline-offset: 5px; transition: color 0.2s ease, text-decoration-color 0.2s ease; }
      .all:hover { color: #fff; text-decoration-color: var(--accent); }
      .site-foot { border-top: 1px solid var(--line); }
      .site-foot p { margin: 0; padding-block: 18px; color: var(--muted); font-size: 0.72rem; }
      @media (max-width: 520px) {
        .role { display: none; }
      }
      @media (prefers-reduced-motion: reduce) {
        * { transition-duration: 0.01ms !important; }
      }
`

function sharePage(video) {
  const url = `${origin}/video/${video.slug}/`
  const title = `${video.title} — ${site.name}`
  const description = video.description || site.role
  const poster = abs(video.poster)
  const mp4 = abs(video.mp4)
  const pageTitle = esc(title)
  const pageDesc = esc(description)
  const imageAlt = esc(`${video.title} — poster frame`)

  return `<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <meta name="color-scheme" content="dark" />
    <meta name="theme-color" content="#090A0B" />
    <title>${pageTitle}</title>
    <meta name="description" content="${pageDesc}" />
    <link rel="canonical" href="${esc(url)}" />
    <link rel="icon" type="image/svg+xml" href="/favicon.svg" />
    <link rel="apple-touch-icon" href="/apple-touch-icon.png" sizes="180x180" />

    <!-- Open Graph (WhatsApp, LinkedIn, etc.) -->
    <meta property="og:type" content="video.other" />
    <meta property="og:site_name" content="${esc(site.name)}" />
    <meta property="og:url" content="${esc(url)}" />
    <meta property="og:title" content="${pageTitle}" />
    <meta property="og:description" content="${pageDesc}" />
    <meta property="og:image" content="${esc(poster)}" />
    <meta property="og:image:alt" content="${imageAlt}" />
    <meta property="og:video" content="${esc(mp4)}" />
    <meta property="og:video:secure_url" content="${esc(mp4)}" />
    <meta property="og:video:type" content="video/mp4" />

    <!-- Twitter -->
    <meta name="twitter:card" content="summary_large_image" />
    <meta name="twitter:title" content="${pageTitle}" />
    <meta name="twitter:description" content="${pageDesc}" />
    <meta name="twitter:image" content="${esc(poster)}" />
    <meta name="twitter:image:alt" content="${imageAlt}" />

    <style>
      ${fontFaces}
      ${CSS}
    </style>
  </head>
  <body>
    <header class="site-head">
      <div class="wrap">
        <a class="wordmark" href="${esc(home)}">Bheesham</a>
        <p class="role mono">${esc(site.role)}</p>
      </div>
    </header>
    <main>
      <div class="wrap">
        <p class="cat mono">${esc(video.category)}</p>
        <h1>${esc(video.title)}</h1>
        <div class="stage">
          <video
            controls
            playsinline
            preload="metadata"
            poster="${esc(video.poster)}"
            aria-label="${esc(video.title)}, full video with sound"
          >
            <source src="${esc(video.mp4)}" type="video/mp4" />
            Your browser cannot play this video. <a href="${esc(video.mp4)}">Download it here</a>.
          </video>
        </div>
        <p class="desc">${esc(description)}</p>
        <div class="actions">
          <a class="back" href="${esc(home)}">&larr; Back to portfolio</a>
          <a class="all" href="${esc(home)}#work">See all work</a>
        </div>
      </div>
    </main>
    <footer class="site-foot">
      <div class="wrap">
        <p class="mono">${esc(site.name)} &middot; <a href="${esc(home)}">bheeshamks.github.io</a></p>
      </div>
    </footer>
  </body>
</html>
`
}

// --- Pages ------------------------------------------------------------------

let written = 0
for (const video of videos) {
  const slug = String(video.slug || '')
  if (!/^[a-z0-9-]+$/.test(slug)) {
    console.error(`build-video-pages: skipping bad slug "${slug}"`)
    process.exitCode = 1
    continue
  }
  if (!video.mp4 || !video.poster) {
    console.error(`build-video-pages: skipping "${slug}" (missing mp4 or poster)`)
    process.exitCode = 1
    continue
  }
  const dir = join(DIST, 'video', slug)
  mkdirSync(dir, { recursive: true })
  writeFileSync(join(dir, 'index.html'), sharePage(video))
  written += 1
}

// --- Sitemap (dist + kept copy in public/) ----------------------------------

const sitemapUrls = [home, ...videos.map((v) => `${origin}/video/${v.slug}/`)]
const sitemap = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${sitemapUrls.map((loc) => `  <url>\n    <loc>${esc(loc)}</loc>\n  </url>`).join('\n')}
</urlset>
`
writeFileSync(join(DIST, 'sitemap.xml'), sitemap)
writeFileSync(join(PUBLIC, 'sitemap.xml'), sitemap)

// --- SPA fallback: copy of the built index.html -----------------------------

const indexPath = join(DIST, 'index.html')
if (existsSync(indexPath)) {
  copyFileSync(indexPath, join(DIST, '404.html'))
} else {
  console.error('build-video-pages: dist/index.html not found; 404.html was not written')
  process.exitCode = 1
}

// The manifest is a build intermediate; do not publish it.
rmSync(MANIFEST, { force: true })

console.log(
  `build-video-pages: ${written} share page(s) -> dist/video/<slug>/index.html, sitemap (${sitemapUrls.length} URLs), dist/404.html`,
)
