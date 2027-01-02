/**
 * All editable copy for the site lives in this file.
 *
 * - Change a title, description or category in `videoCopy` and the site updates.
 * - Change the order of featured pieces in `selectedWorkSlugs`.
 * - Video paths (mp4, preview, poster) come from `videos.json` at the repo root.
 *   Run `python3 compress_videos.py` to refresh paths after adding a video.
 *
 * Notes on wording:
 * - Brand names (Apple Watch, Ferrari, etc.) only describe the product shown.
 * - All brand pieces are personal studies. No client or earnings claims.
 */

export type VideoCopy = {
  title: string
  description: string
  category: string
}

export const site = {
  /** Origin of the live site (no trailing slash). Used for share URLs and meta tags. */
  url: 'https://bheeshamks.github.io',
  name: 'Bheesham Kumar Sajnani',
  nameLines: ['Bheesham Kumar', 'Sajnani'],
  wordmark: 'Bheesham',
  role: '3D Animator · Software Developer',
  title: 'Bheesham Kumar Sajnani — 3D Animator · Software Developer',
  nav: [
    { label: 'Work', href: '#work' },
    { label: 'Tools', href: '#tools' },
    { label: 'Software', href: '#software' },
    { label: 'Experience', href: '#experience' },
    { label: 'Education', href: '#education' },
    { label: 'About', href: '#about' },
    { label: 'Contact', href: '#contact' },
  ],
  skipLabel: 'Skip to content',
}

export const hero = {
  /**
   * Slug of the clip used as the hero showreel. Must exist in videos.json.
   * The hero loop uses its `preview` file (720p) and Play reel opens its `mp4`.
   * The clip is left out of More work.
   */
  reelSlug: 'hero-reel',
  playLabel: 'Play reel',
  reelAlt:
    'Showreel: Earth seen from space, moving from a close view of the surface to the full planet at night.',
  scrollCue: 'Scroll',
}

export const sections = {
  // The piece counts for Selected work and More work are computed from videos.json.
  work: { index: '01', label: 'Selected work' },
  more: { index: '02', label: 'More work' },
  tools: { index: '03', label: 'Tools I work in', meta: 'Daily 3D and motion software' },
  software: { index: '04', label: 'Software I made' },
  experience: { index: '05', label: 'Experience' },
  education: { index: '06', label: 'Education' },
  about: { index: '07', label: 'About' },
  contact: { index: '08', label: 'Contact', meta: 'Open to remote work' },
}

/** Featured pieces, in display order. Slugs must exist in videos.json. */
export const selectedWorkSlugs = [
  'website-hero-page-video',
  'macbook-pro',
  'drone',
]

/** Copy for every video, keyed by slug (see videos.json). */
export const videoCopy: Record<string, VideoCopy> = {
  // Selected work
  'website-hero-page-video': {
    title: 'Highway Ramp Jump',
    description:
      'A car drives along a highway, hits a ramp and jumps over a truck.',
    category: 'Motion study',
  },
  'macbook-pro': {
    title: 'MacBook Pro',
    description: 'Product animation study of a MacBook Pro on a dark set.',
    category: 'Product visualization',
  },
  drone: {
    title: 'Drone',
    description: 'Product animation study of a drone on a dark set.',
    category: 'Product visualization',
  },

  // Showreel (hero only, not in More work)
  'hero-reel': {
    title: 'Showreel',
    description: 'Montage of product and motion studies.',
    category: 'Showreel',
  },

  // More work
  'airpod-product-animation': {
    title: 'AirPod Product Animation',
    description: 'Product animation study of an AirPod.',
    category: 'Product visualization',
  },
  'apple-watch-ultra-2': {
    title: 'Apple Watch Ultra 2',
    description: 'Product animation study of an Apple Watch Ultra 2.',
    category: 'Product visualization',
  },
  'blender-in-blender': {
    title: 'Blender in Blender',
    description:
      'Product animation study of a kitchen blender, with fruit and colour variants.',
    category: 'Product visualization',
  },
  controller: {
    title: 'Controller',
    description: 'Product animation study of a game controller.',
    category: 'Product visualization',
  },
  'energy-drink-1-yt': {
    title: 'Energy Drink',
    description: 'Product animation study of an energy drink.',
    category: 'Product visualization',
  },
  'ferrari-488-pista-widebody': {
    title: 'Ferrari 488 Pista Widebody',
    description: 'Automotive animation study of a Ferrari 488 Pista Widebody.',
    category: 'Automotive',
  },
  'hoonicorn-ken-block': {
    title: 'Hoonicorn',
    description: 'Automotive animation study of the Hoonicorn.',
    category: 'Automotive',
  },
  'iphone-16-pro-max': {
    title: 'iPhone 16 Pro Max',
    description:
      'Product animation study of an iPhone 16 Pro Max, with colour variants, glass crystals and light effects.',
    category: 'Product visualization',
  },
  'keyboard-v1-denoised': {
    title: 'Keyboard',
    description: 'Product animation study of a keyboard.',
    category: 'Product visualization',
  },
  'lens-v2': {
    title: 'Lens',
    description: 'Product animation study of a camera lens.',
    category: 'Product visualization',
  },
  'lexus-rcf-guibone-600hp': {
    title: 'Lexus RC F',
    description: 'Automotive animation study of a Lexus RC F.',
    category: 'Automotive',
  },
  'perfume-2': {
    title: 'Perfume',
    description: 'Product animation study of a perfume bottle.',
    category: 'Product visualization',
  },
  'polyblend-energy-drink': {
    title: 'PolyBlend Energy Drink',
    description:
      'Product animation study of a PolyBlend 3D energy drink can, with colour variants and an orange liquid splash.',
    category: 'Product visualization',
  },
  scooter: {
    title: 'Scooter',
    description: 'Product animation study of a scooter.',
    category: 'Product visualization',
  },
  'si-fi-gun': {
    title: 'Sci-Fi Gun',
    description: 'Prop animation study of a sci-fi gun.',
    category: 'Motion graphics',
  },
  sneakers: {
    title: 'Sneakers',
    description: 'Product animation study of a sneaker.',
    category: 'Product visualization',
  },
  'the-earth': {
    title: 'The Earth',
    description: 'Motion study of planet Earth.',
    category: 'Motion graphics',
  },
}

export const player = {
  closeLabel: 'Close player',
  playWithSound: 'Play with sound',
  loadError: 'This video could not be loaded. The poster is shown instead.',
  copyLink: 'Copy link',
  copied: 'Link copied',
  copyFailed: 'Copy failed',
  copiedStatus: 'Share link copied to the clipboard.',
}

export const tools = {
  placeholderLabel: '3D tiles of the software tools shown as a decorative strip.',
}

export type SoftwareEntry = {
  name: string
  tagline: string
  description: string
  meta: string
  links: { label: string; href: string }[]
}

/** Verified facts from content/draft.md and the three repositories. */
export const software: SoftwareEntry[] = [
  {
    name: 'FreeFlow',
    tagline: 'Voice to text, at your cursor, on any desktop.',
    description:
      'FreeFlow is a desktop dictation app for Linux, Windows and macOS. Press a shortcut, speak, and your words are typed at the cursor in the app you are using. It runs speech recognition through Groq’s Whisper Large v3 service and keeps your dictation history on your device.',
    meta: 'Linux, Windows, macOS · Python · MIT License',
    links: [
      { label: 'GitHub repo', href: 'https://github.com/BheeshamKS/FreeFlow' },
      {
        label: 'Download',
        href: 'https://github.com/BheeshamKS/FreeFlow/releases/latest',
      },
    ],
  },
  {
    name: 'FreeFlow Pocket',
    tagline: 'FreeFlow dictation, made for Android.',
    description:
      'FreeFlow Pocket brings the same idea to Android phones: fast, private voice dictation with the words going where you type. It uses a floating voice capsule, a Quick Settings tile and a custom keyboard. Speech goes to Groq’s Whisper Large v3 service, and the API key is stored with Android’s encrypted storage.',
    meta: 'Android 8.0+ · Kotlin · MIT License',
    links: [
      {
        label: 'GitHub repo',
        href: 'https://github.com/BheeshamKS/FreeFlow-Pocket',
      },
      {
        label: 'Download',
        href: 'https://github.com/BheeshamKS/FreeFlow-Pocket/releases/latest',
      },
    ],
  },
  {
    name: 'Render Night Mini',
    tagline: 'Queue your .blend files and let Blender render them.',
    description:
      'Render Night Mini is a small desktop app that renders a queue of .blend files through Blender’s command line. It finds your Blender install, renders files one at a time and keeps a history of past queues. You can set frames and an output folder per file, and pause, resume or stop a queue.',
    meta: 'Linux, Windows, macOS · Python · Uses your own Blender install',
    links: [
      {
        label: 'GitHub repo',
        href: 'https://github.com/BheeshamKS/Render-Night-Mini',
      },
      {
        label: 'Latest release',
        href: 'https://github.com/BheeshamKS/Render-Night-Mini/releases/latest',
      },
    ],
  },
]

export type ExperienceRole = {
  title: string
  dates: string
  description?: string
}

export type ExperienceEntry = {
  company: string
  location?: string
  roles: ExperienceRole[]
  summary?: string
}

/** Real experience, newest first. Wording comes from Bheesham's brief. */
export const experience: ExperienceEntry[] = [
  {
    company: 'Aydieo International',
    location: 'Karachi',
    roles: [
      { title: '3D Animator', dates: 'Nov 2026 – Present' },
      { title: 'Junior 3D Animator', dates: 'Jul 2026 – Oct 2026' },
    ],
    summary:
      'Sole 3D animator. Product animation in Blender, photorealistic jewellery renders from manufacturing CAD, lighting and diamond shaders, post-production, video editing and graphic design.',
  },
  {
    company: 'Independent',
    roles: [
      {
        title: '3D Animator',
        dates: 'Dec 2023 – Jul 2026',
        description:
          'product animation and motion graphics with Blender, After Effects and Premiere Pro.',
      },
      {
        title: 'Full-Stack Developer',
        dates: 'Nov 2025 – Jul 2026',
        description: 'web applications with React, TypeScript, Python and Supabase.',
      },
    ],
  },
]

export type EducationEntry = {
  qualification: string
  institution: string
  dates: string
}

export const education: EducationEntry[] = [
  {
    qualification: 'BS Data Science',
    institution: 'Dawood University of Engineering and Technology',
    dates: 'Sep 2025 – 2029',
  },
  {
    qualification: 'CS50x',
    institution: 'Harvard University',
    dates: 'Nov 2025 – Feb 2026',
  },
]

export const about = {
  paragraphs: [
    'I’m a 3D animator and software developer. I work on product visualization and motion graphics at Aydieo International.',
    'I like turning a product into a clear, good-looking shot: the light, the materials, the camera and the motion.',
    'Outside of 3D I’m usually reading a book or tinkering with tech.',
  ],
  facts: [
    { label: 'Role', value: '3D Animator at Aydieo International' },
    { label: 'Focus', value: 'Product visualization and motion graphics' },
    { label: 'Interests', value: 'Reading books, tinkering with tech' },
  ],
}

export const contact = {
  line: 'Have a project or a role in mind? Email is best.',
  email: 'bheesham5564@gmail.com',
  socials: [
    { label: 'GitHub', href: 'https://github.com/BheeshamKS' },
    { label: 'LinkedIn', href: 'https://linkedin.com/in/bheeshamks' },
    { label: 'Instagram', href: 'https://instagram.com/polyblend_3d' },
  ],
}

export const footer = {
  madeLine: 'Made with Blender, a lot of patience, and a few scripts of my own.',
}

/** Keyword bands between sections (order differs per band). */
export const marquee = {
  sets: [
    [
      'Product visualization',
      'Motion graphics',
      '3D animation',
      'Software',
      'Blender',
      'DaVinci Resolve',
      'Photoshop',
    ],
    [
      '3D animation',
      'Product visualization',
      'Software',
      'Motion graphics',
      'Blender',
      'DaVinci Resolve',
      'Photoshop',
    ],
  ],
}
