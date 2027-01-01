import type { LogoId } from "./logos";

/**
 * Tool list and colours for the 3D logo objects.
 * Edit TOOLS to change the tools, PALETTE to re-skin them.
 */

export const PALETTE = {
  ink: 0x090a0b, // page background
  bone: 0xf1eee8, // logo faces, chrome
  cobalt: 0x4f6bff, // main accent
  floor: 0x07080b, // reflective floor under each object
  track: 0x1d2130, // faint floor rings
} as const;

export interface Tool {
  id: string;
  label: string;
  logo: LogoId;
  /** Accent colour for the halo, floor pool, rings and logo sides. */
  accent: number;
  /** The largest logo and the brightest light pool. */
  hero?: boolean;
}

/**
 * Order matters. Desktop: left to right in a staggered row. Phone: top to
 * bottom in a stack. Blender is first and largest.
 */
export const TOOLS: readonly Tool[] = [
  { id: "blender", label: "Blender", logo: "blender", accent: 0x6a5cff, hero: true },
  { id: "davinci", label: "DaVinci Resolve", logo: "davinci", accent: 0x4f6bff },
  { id: "photoshop", label: "Photoshop", logo: "photoshop", accent: 0x3d8cff },
];
