// The page's sound, as data. Every cue is a handful of synthesised tones (no audio files),
// tuned to one scale so any two cues that overlap still sound in key, and never longer than
// 600 ms (rule R5: celebrations are brief and never block navigation).
// Pure module: tests pin the limits, and the engine only schedules what is written here.

export type Wave = "sine" | "triangle" | "sawtooth" | "noise";

export interface Tone {
  wave: Wave;
  /** Start and length in milliseconds from the cue's start. */
  at: number;
  ms: number;
  /** Pitch in Hz (for noise: the centre of the band-pass filter). */
  hz: number;
  /** Glide to this pitch by the end of the tone. */
  to?: number;
  /** Peak gain, 0..1. */
  gain: number;
  /** Low-pass cutoff in Hz, to soften a buzzy wave. */
  lp?: number;
  /** Follow the cue's `step` up the scale instead of using `hz` as written. */
  stepped?: boolean;
}

export const MAX_CUE_MS = 600;
export const MAX_TONE_GAIN = 0.3;

/** D major pentatonic from D5: every pitched cue takes its notes from here. */
export const SCALE = [587.33, 659.25, 739.99, 880, 987.77, 1174.66, 1318.51, 1479.98] as const;
const [D5, E5, FS5, A5, , D6, E6] = SCALE;
const A4 = 440;
const B4 = 493.88;
const F4 = 349.23;
const A6 = 1760;
const D7 = 2349.32;
const FS6 = 1479.98;

const sine = (hz: number, at: number, ms: number, gain: number, to?: number): Tone => ({ wave: "sine", hz, at, ms, gain, to });
const tri = (hz: number, at: number, ms: number, gain: number, to?: number): Tone => ({ wave: "triangle", hz, at, ms, gain, to });
const hiss = (hz: number, at: number, ms: number, gain: number, to?: number): Tone => ({ wave: "noise", hz, at, ms, gain, to });

export const CUES = {
  // Interface
  on: [sine(D5, 0, 150, 0.15), sine(A5, 90, 190, 0.15), sine(D6, 190, 330, 0.12)],
  off: [sine(A5, 0, 130, 0.13), sine(D5, 100, 230, 0.13)],
  tick: [tri(1400, 0, 45, 0.06, 900)],
  nav: [{ ...sine(D5 / 2, 0, 130, 0.07), stepped: true }, { ...tri(D5, 0, 60, 0.025), stepped: true }],
  // Flashi
  tap: [sine(320, 0, 110, 0.2, 760), sine(760, 100, 150, 0.13, 520)],
  hello: [tri(900, 0, 90, 0.09, 1500), tri(1200, 120, 120, 0.09, 1900)],
  // Promise 1: no chat left unanswered
  msgIn: [sine(A5, 0, 90, 0.14), sine(D6, 70, 160, 0.14)],
  typing: [tri(520, 0, 45, 0.08), tri(620, 90, 45, 0.08), tri(520, 180, 45, 0.08)],
  msgOut: [hiss(1800, 0, 180, 0.05, 5200), sine(FS5, 20, 180, 0.12, 987.77), sine(D6, 170, 210, 0.1)],
  // Hero: the four checkpoints of one order, then the sale
  gate: [{ ...sine(D5, 0, 260, 0.16), stepped: true }, { ...tri(D5 * 2, 0, 110, 0.035), stepped: true }],
  sold: [sine(D5, 0, 260, 0.13), sine(FS5, 80, 260, 0.13), sine(A5, 160, 260, 0.13), sine(D6, 240, 350, 0.13), hiss(7000, 240, 180, 0.03)],
  // Promise 2: never sell what is not in stock
  pick: [tri(1900, 0, 35, 0.07, 1300), sine(420, 20, 70, 0.08)],
  drop: [sine(150, 0, 160, 0.28, 60), hiss(700, 0, 50, 0.05)],
  reserve: [sine(A5, 0, 110, 0.13), sine(D6, 90, 250, 0.13), tri(D7, 90, 80, 0.03)],
  hold: [tri(E5, 0, 150, 0.11), tri(B4, 140, 270, 0.11)],
  restock: [sine(D5, 0, 80, 0.1), sine(FS5, 60, 80, 0.1), sine(A5, 120, 110, 0.1)],
  // Promise 3: paid is what the bank shows
  paper: [hiss(3000, 0, 130, 0.045, 1600)],
  scan: [tri(1200, 0, 50, 0.075), tri(1400, 90, 50, 0.075), tri(1600, 180, 50, 0.075), tri(1800, 270, 50, 0.075)],
  bank: [sine(196, 0, 380, 0.1), sine(293.66, 0, 380, 0.06)],
  paid: [sine(D6, 0, 500, 0.08), sine(FS6, 0, 440, 0.1), sine(A6, 20, 430, 0.1), sine(D7, 40, 400, 0.07), hiss(6000, 0, 40, 0.04)],
  flag: [tri(A4, 0, 150, 0.12), tri(F4, 150, 290, 0.12)],
  // Delivery
  engine: [{ wave: "sawtooth", hz: 82, to: 150, at: 0, ms: 420, gain: 0.07, lp: 520 }, hiss(400, 0, 300, 0.03, 900)],
  coin: [sine(E6, 0, 70, 0.12), sine(A6, 60, 310, 0.12)],
  // Feature stages
  pop: [{ ...sine(D5, 0, 120, 0.12), stepped: true }, { ...tri(D5 * 2, 0, 40, 0.03), stepped: true }],
  whoosh: [hiss(900, 0, 260, 0.06, 4200), sine(A4, 40, 200, 0.05, 880)],
  stamp: [sine(180, 0, 120, 0.24, 70), tri(2100, 0, 30, 0.06, 1500), hiss(1200, 0, 45, 0.04)],
  shutter: [tri(2400, 0, 28, 0.07, 1600), tri(1900, 70, 30, 0.07, 1300)],
  // Measure: one pluck per ad connected, a chord when every chat has its origin
  link: [{ ...sine(D5, 0, 200, 0.11), stepped: true }, { ...tri(D5 * 1.5, 0, 60, 0.03), stepped: true }],
  linked: [sine(D5, 0, 520, 0.08), sine(A5, 0, 520, 0.08), sine(D6, 0, 520, 0.08)],
} as const satisfies Record<string, readonly Tone[]>;

export type CueName = keyof typeof CUES;
export const CUE_NAMES = Object.keys(CUES) as CueName[];

/** A cue to play, with its place on the scale when the cue is a stepped one. */
export interface CueRequest {
  cue: CueName;
  step?: number;
}

/** Length of a cue in milliseconds. */
export const cueMs = (tones: readonly Tone[]): number => tones.reduce((end, tone) => Math.max(end, tone.at + tone.ms), 0);

/** Pitch of a tone for a step: stepped tones climb the scale, keeping their own interval. */
export function toneHz(tone: Tone, step = 0): number {
  if (!tone.stepped) return tone.hz;
  const index = Math.min(SCALE.length - 1, Math.max(0, Math.round(step)));
  return (tone.hz / SCALE[0]) * SCALE[index]!;
}
