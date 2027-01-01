import { mkdirSync, writeFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { defineConfig, type Plugin } from 'vite'
import react from '@vitejs/plugin-react'
import { allVideos } from './src/data/videos'
import { site } from './src/data/content'

/**
 * Writes dist/.video-manifest.json (site info + resolved video list) for
 * scripts/build-video-pages.mjs, which runs after `vite build` and generates
 * the static /video/<slug>/ share pages, sitemap and 404 fallback.
 */
function videoManifest(): Plugin {
  let outDir = 'dist'
  return {
    name: 'video-manifest',
    apply: 'build',
    configResolved(config) {
      outDir = resolve(config.root, config.build.outDir)
    },
    closeBundle() {
      mkdirSync(outDir, { recursive: true })
      const manifest = {
        site: { url: site.url, name: site.name, role: site.role, title: site.title },
        videos: allVideos,
      }
      writeFileSync(join(outDir, '.video-manifest.json'), JSON.stringify(manifest, null, 2) + '\n')
    },
  }
}

export default defineConfig({
  plugins: [react(), videoManifest()],
  base: '/',
  build: {
    target: 'es2022',
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (id.includes('node_modules/react') || id.includes('node_modules/scheduler')) {
            return 'react'
          }
        },
      },
    },
  },
})
