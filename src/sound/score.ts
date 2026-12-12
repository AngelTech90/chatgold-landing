import { SCALE } from "./cues";

// The page's background music, as data: a slow four-chord loop in D with a soft bass, a pad
// and sparse plucks from the same pentatonic scale the sound cues use, so music and cues are
// always in key. Generated, not recorded: no audio file is downloaded. Pure and deterministic.

export const BPM = 72;
export const BEATS_PER_BAR = 4;
export const BAR_S = (60 / BPM) * BEATS_PER_BAR;
/** The plucks repeat every 16 bars (about 53 seconds), long enough not to feel like a loop. */
export const LOOP_BARS = 16;

export type Voice = "pad" | "bass" | "pluck";

export interface Note {
  voice: Voice;
  /** Start and length, in beats from the start of the bar. */
  at: number;
  beats: number;
  hz: number;
  gain: number;
}

/** Two bars each: Dadd9, Bm7, Gmaj with a ninth, Asus4. Bass note first, then the pad. */
const CHORDS: readonly (readonly number[])[] = [
  [73.42, 146.83, 220, 329.63, 369.99],
  [61.74, 123.47, 185, 220, 293.66],
  [49, 146.83, 196, 246.94, 329.63],
  [55, 110, 164.81, 220, 293.66],
];

export const MAX_MUSIC_GAIN = 0.08;

/** Small deterministic generator, so bar N always sounds the same. */
function random(seed: number): () => number {
  let s = (seed * 2654435761) >>> 0 || 1;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

/** Everything that sounds in one bar. */
export function barNotes(bar: number): Note[] {
  const index = ((bar % LOOP_BARS) + LOOP_BARS) % LOOP_BARS;
  const chord = CHORDS[Math.floor(index / 2) % CHORDS.length]!;
  const notes: Note[] = [];
  // The chord changes every two bars; bass and pad are struck on the first.
  if (index % 2 === 0) {
    notes.push({ voice: "bass", at: 0, beats: BEATS_PER_BAR * 2, hz: chord[0]!, gain: 0.08 });
    for (const hz of chord.slice(1)) notes.push({ voice: "pad", at: 0, beats: BEATS_PER_BAR * 2, hz, gain: 0.022 });
  }
  // Plucks: eighth-note slots, fewer than half of them sound, never two bars alike in a row.
  const next = random(index + 1);
  for (let slot = 0; slot < BEATS_PER_BAR * 2; slot++) {
    const strong = slot % 2 === 0;
    if (next() > (strong ? 0.5 : 0.24)) continue;
    const degree = Math.floor(next() * 6);
    notes.push({ voice: "pluck", at: slot / 2, beats: 1.5, hz: SCALE[degree]!, gain: strong ? 0.036 : 0.026 });
  }
  return notes;
}
