import raw from '../../videos.json'
import { hero, selectedWorkSlugs, videoCopy } from './content'

export type VideoItem = {
  slug: string
  title: string
  description: string
  category: string
  mp4: string
  preview: string
  poster: string
}

type RawVideo = {
  slug?: unknown
  title?: unknown
  description?: unknown
  category?: unknown
  order?: unknown
  mp4?: unknown
  preview?: unknown
  poster?: unknown
}

function readRaw(): RawVideo[] {
  const data = raw as { videos?: unknown } | unknown[]
  const list = Array.isArray(data) ? data : (data as { videos?: unknown }).videos
  return Array.isArray(list) ? (list as RawVideo[]) : []
}

function asString(value: unknown, fallback = ''): string {
  return typeof value === 'string' ? value : fallback
}

/** Every video in videos.json, with copy from content.ts taking priority. */
export const allVideos: VideoItem[] = readRaw()
  .map((v, index) => {
    const slug = asString(v.slug)
    const copy = videoCopy[slug]
    return {
      slug,
      title: copy?.title ?? asString(v.title, slug),
      description: copy?.description ?? asString(v.description),
      category: copy?.category ?? asString(v.category, 'Work'),
      mp4: asString(v.mp4),
      preview: asString(v.preview),
      poster: asString(v.poster),
      _order: typeof v.order === 'number' ? v.order : index,
    }
  })
  .filter((v) => v.slug && v.mp4)
  .sort((a, b) => a._order - b._order)
  .map(({ _order, ...item }) => item)

/** Featured pieces, in the order set by content.ts. */
export const selectedWork: VideoItem[] = selectedWorkSlugs
  .map((slug) => allVideos.find((v) => v.slug === slug))
  .filter((v): v is VideoItem => Boolean(v))

/** Everything that is not in Selected work or the hero showreel. */
export const moreWork: VideoItem[] = allVideos.filter(
  (v) => !selectedWorkSlugs.includes(v.slug) && v.slug !== hero.reelSlug,
)

export function findVideo(slug: string): VideoItem | undefined {
  return allVideos.find((v) => v.slug === slug)
}
