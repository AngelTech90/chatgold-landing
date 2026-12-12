import { audioGraph, onSoundChange, soundEnabled } from "./engine";
import { BAR_S, BEATS_PER_BAR, barNotes, type Note } from "./score";

// Plays the score on the engine's audio context. A timer wakes twice a second and schedules
// the bars due in the next stretch on the audio clock, so the music keeps time whatever the
// page is doing. It only sounds while sound is on and music is wanted.

const AHEAD_S = 1.2;
const BEAT_S = BAR_S / BEATS_PER_BAR;

let wanted = true;
let bus: GainNode | null = null;
let echo: DelayNode | null = null;
let timer = 0;
let bar = 0;
let nextBarAt = 0;

function ensureBus(): GainNode | null {
  const graph = audioGraph();
  if (!graph) return null;
  if (bus && bus.context === graph.ctx) return bus;
  bus = graph.ctx.createGain();
  bus.gain.value = 0;
  bus.connect(graph.master);
  // A quiet echo gives the plucks some room.
  echo = graph.ctx.createDelay(1);
  echo.delayTime.value = BEAT_S * 0.75;
  const feedback = graph.ctx.createGain();
  feedback.gain.value = 0.32;
  const wet = graph.ctx.createGain();
  wet.gain.value = 0.35;
  echo.connect(feedback).connect(echo);
  echo.connect(wet).connect(bus);
  return bus;
}

function strike(ctx: AudioContext, out: GainNode, note: Note, barAt: number): void {
  const start = barAt + note.at * BEAT_S;
  const length = note.beats * BEAT_S;
  const env = ctx.createGain();
  env.gain.setValueAtTime(0, start);
  if (note.voice === "pluck") {
    env.gain.linearRampToValueAtTime(note.gain, start + 0.008);
    env.gain.exponentialRampToValueAtTime(0.0006, start + length);
  } else {
    // Pad and bass swell in and fade across the chord change, so chords overlap softly.
    env.gain.linearRampToValueAtTime(note.gain, start + (note.voice === "pad" ? 1.4 : 0.25));
    env.gain.setValueAtTime(note.gain, start + length - 0.6);
    env.gain.linearRampToValueAtTime(0, start + length + 1.2);
  }
  const end = start + length + 1.3;
  let tail: AudioNode = env;
  if (note.voice === "pad") {
    const soft = ctx.createBiquadFilter();
    soft.type = "lowpass";
    soft.frequency.value = 720;
    env.connect(soft);
    tail = soft;
  }
  tail.connect(out);
  if (note.voice === "pluck" && echo) env.connect(echo);
  const detunes = note.voice === "pad" ? [-6, 6] : [0];
  for (const cents of detunes) {
    const osc = ctx.createOscillator();
    osc.type = note.voice === "pad" ? "triangle" : "sine";
    osc.frequency.value = note.hz;
    osc.detune.value = cents;
    osc.connect(env);
    osc.start(start);
    osc.stop(end);
  }
}

function tick(): void {
  const graph = audioGraph();
  const out = ensureBus();
  if (!graph || !out) return;
  const playing = wanted && soundEnabled() && graph.ctx.state === "running";
  out.gain.setTargetAtTime(playing ? 1 : 0, graph.ctx.currentTime, playing ? 0.8 : 0.08);
  if (!playing) {
    nextBarAt = 0;
    return;
  }
  const now = graph.ctx.currentTime;
  if (nextBarAt < now) nextBarAt = now + 0.12;
  while (nextBarAt < now + AHEAD_S) {
    for (const note of barNotes(bar)) strike(graph.ctx, out, note, nextBarAt);
    bar += 1;
    nextBarAt += BAR_S;
  }
}

/** Start following the sound switch. Safe to call more than once; does nothing on the server. */
export function startMusic(): void {
  if (typeof window === "undefined" || timer) return;
  timer = window.setInterval(tick, 500);
  onSoundChange(tick);
}

export function setMusic(on: boolean): void {
  wanted = on;
  tick();
}

export const musicWanted = (): boolean => wanted;
/** Bars scheduled so far (the preview's checks read this). */
export const musicBars = (): number => bar;
