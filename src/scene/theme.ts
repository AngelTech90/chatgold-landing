// Scene colours per theme. Lime on dark, deep lime on light (same values as tokens.css).

export interface Palette {
  light: boolean;
  accent: number;
  /** Confirmed and needs-attention: lime and amber, as in the captions. */
  ok: number;
  warn: number;
  /** Flashi's shell, stripes and belly plate. */
  shell: number;
  stripe: number;
  belly: number;
  joint: number;
  screen: number;
  /** Lime drawn on the face screen (CSS colour, it goes to a 2D canvas). */
  faceInk: string;
  steel: number;
  steelDark: number;
  kraft: number;
  gold: number;
  paper: number;
  whatsapp: number;
  instagram: number;
  messenger: number;
  telegram: number;
  meta: number;
  /** Other networks and services, each in its own colour (marks stay neutral shapes). */
  tiktok: number;
  youtube: number;
  threads: number;
  pinterest: number;
  google: number;
  linkedin: number;
  x: number;
  skool: number;
  /** Chart sub-sphere colours of the Meta atom, one per link. */
  chart: readonly number[];
  /** Floor glow under each stage. */
  glow: number;
  glowAlpha: number;
  /** Light intensities and the hemisphere's ground colour. */
  sky: number;
  key: number;
  ground: number;
}

const SHARED = {
  shell: 0xf39a1e,
  stripe: 0x1b130a,
  belly: 0xfff1d6,
  screen: 0x05080a,
  faceInk: "#b8f048",
  kraft: 0xcfa36a,
  warn: 0xffb020,
  gold: 0xffc53d,
  paper: 0xf6f7f2,
  whatsapp: 0x25d366,
  instagram: 0xe1306c,
  messenger: 0x0a7cff,
  telegram: 0x2aabee,
  meta: 0x0866ff,
  tiktok: 0x25f4ee,
  youtube: 0xff3b30,
  threads: 0xb9c2cc,
  pinterest: 0xe60023,
  google: 0x4285f4,
  linkedin: 0x0a66c2,
  x: 0x8899a6,
  skool: 0xf8d481,
  chart: [0xb8f048, 0x2aabee, 0xff7a59, 0xc084fc, 0xffd166, 0x34d399],
} as const;

export const DARK: Palette = {
  ...SHARED,
  light: false,
  accent: 0xb8f048,
  ok: 0xb8f048,
  joint: 0xb8f048,
  steel: 0x9fb0c2,
  steelDark: 0x46566a,
  glow: 0xb8f048,
  glowAlpha: 0.3,
  sky: 1.15,
  key: 2.4,
  ground: 0x141a20,
};

export const LIGHT: Palette = {
  ...SHARED,
  light: true,
  accent: 0x3d6a08,
  ok: 0x3d6a08,
  joint: 0x6fa512,
  steel: 0xa9b6c4,
  steelDark: 0x5c6b7c,
  glow: 0x8fd11f,
  glowAlpha: 0.2,
  sky: 1.7,
  key: 2.1,
  ground: 0xb9c2b0,
};

export const paletteFor = (theme: string | null | undefined): Palette => (theme === "light" ? LIGHT : DARK);
