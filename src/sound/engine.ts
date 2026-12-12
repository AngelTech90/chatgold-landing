import { CUES, toneHz, type CueName, type Tone } from "./cues";

// Web Audio engine. Off until the visitor turns sound on (browsers only allow audio after a
// gesture, and nobody wants a page that starts making noise). Everything is scheduled on the
// audio thread, so a cue never blocks the page; nothing here runs on the server.

const MASTER_GAIN = 0.7;
/** Band-passed noise loses most of its energy to the filter; this brings a hiss back to its written gain. */
const NOISE_MAKEUP = 3;
/** The same cue cannot fire again inside this window (two captions confirming at once). */
const REPEAT_GUARD_MS = 70;

type Ctor = typeof AudioContext;

let ctx: AudioContext | null = null;
let master: AudioNode | null = null;
let noise: AudioBuffer | null = null;
let enabled = false;
let wired = false;
const last = new Map<CueName, number>();
let watcher: ((name: CueName, step: number) => void) | null = null;

/** Be told about every cue that is actually scheduled (the preview's checks use this). */
export function watchCues(listener: ((name: CueName, step: number) => void) | null): void {
  watcher = listener;
}

function audioCtor(): Ctor | null {
  if (typeof window === "undefined") return null;
  const w = window as unknown as { AudioContext?: Ctor; webkitAudioContext?: Ctor };
  return w.AudioContext ?? w.webkitAudioContext ?? null;
}

export const soundSupported = (): boolean => audioCtor() !== null;

/** The live context and the node everything plays into (the music joins the same mix). */
export function audioGraph(): { ctx: AudioContext; master: AudioNode } | null {
  return ctx && master ? { ctx, master } : null;
}

const listeners = new Set<() => void>();
/** Be told when sound is turned on or off, or when audio actually starts running. */
export function onSoundChange(listener: () => void): void {
  listeners.add(listener);
}
const announce = (): void => listeners.forEach((listener) => listener());
export const soundEnabled = (): boolean => enabled;

/** One second of white noise, reused by every hiss. */
export function makeNoise(context: BaseAudioContext): AudioBuffer {
  const buffer = context.createBuffer(1, context.sampleRate, context.sampleRate);
  const data = buffer.getChannelData(0);
  let seed = 22222;
  for (let i = 0; i < data.length; i++) {
    seed = (seed * 16807) % 2147483647;
    data[i] = (seed / 2147483647) * 2 - 1;
  }
  return buffer;
}

/**
 * Schedule a cue's tones on any audio context (the live one, or an offline one in the
 * preview's checks). Each tone: 5 ms attack, exponential decay to silence at its end.
 */
export function scheduleCue(
  context: BaseAudioContext,
  out: AudioNode,
  hiss: AudioBuffer,
  tones: readonly Tone[],
  when: number,
  step = 0,
): void {
  for (const tone of tones) {
    const start = when + tone.at / 1000;
    const end = start + tone.ms / 1000;
    const hz = toneHz(tone, step);
    const glide = tone.to === undefined ? null : (tone.to / tone.hz) * hz;
    const env = context.createGain();
    env.gain.setValueAtTime(0, start);
    const peak = tone.wave === "noise" ? tone.gain * NOISE_MAKEUP : tone.gain;
    env.gain.linearRampToValueAtTime(peak, start + 0.005);
    env.gain.exponentialRampToValueAtTime(0.0008, end);
    let tail: AudioNode = env;
    if (tone.lp) {
      const soft = context.createBiquadFilter();
      soft.type = "lowpass";
      soft.frequency.value = tone.lp;
      env.connect(soft);
      tail = soft;
    }
    tail.connect(out);
    if (tone.wave === "noise") {
      const source = context.createBufferSource();
      source.buffer = hiss;
      source.loop = true;
      const band = context.createBiquadFilter();
      band.type = "bandpass";
      band.Q.value = 1.4;
      band.frequency.setValueAtTime(hz, start);
      if (glide) band.frequency.exponentialRampToValueAtTime(glide, end);
      source.connect(band).connect(env);
      source.start(start);
      source.stop(end + 0.02);
    } else {
      const osc = context.createOscillator();
      osc.type = tone.wave;
      osc.frequency.setValueAtTime(hz, start);
      if (glide) osc.frequency.exponentialRampToValueAtTime(glide, end);
      osc.connect(env);
      osc.start(start);
      osc.stop(end + 0.02);
    }
  }
}

function ensure(): AudioContext | null {
  if (ctx) return ctx;
  const Ctor = audioCtor();
  if (!Ctor) return null;
  try {
    ctx = new Ctor();
  } catch {
    return null;
  }
  const gain = ctx.createGain();
  gain.gain.value = MASTER_GAIN;
  // A limiter after the mix: overlapping cues can never clip.
  const limiter = ctx.createDynamicsCompressor();
  limiter.threshold.value = -14;
  limiter.ratio.value = 6;
  gain.connect(limiter).connect(ctx.destination);
  master = gain;
  noise = makeNoise(ctx);
  if (!wired) {
    wired = true;
    document.addEventListener("visibilitychange", () => {
      if (!ctx) return;
      if (document.hidden) void ctx.suspend();
      else if (enabled) void ctx.resume();
    });
  }
  return ctx;
}

/**
 * Play a cue now, or `delayMs` from now on the audio clock. Silent no-op while sound is off,
 * the tab is hidden or audio is not running.
 */
export function playCue(name: CueName, step = 0, delayMs = 0): void {
  if (!enabled || !ctx || !master || !noise || ctx.state !== "running") return;
  const due = performance.now() + delayMs;
  if (due - (last.get(name) ?? -1e9) < REPEAT_GUARD_MS) return;
  last.set(name, due);
  scheduleCue(ctx, master, noise, CUES[name], ctx.currentTime + 0.01 + delayMs / 1000, step);
  watcher?.(name, step);
}

/**
 * Turn sound on or off. Must be called from a user gesture to turn on (a click on the
 * toggle); returns whether sound is on afterwards. `chime` confirms the change audibly.
 */
export function setSound(on: boolean, chime = true): boolean {
  if (!on) {
    if (chime) playCue("off");
    enabled = false;
    announce();
    const closing = ctx;
    // Let the goodbye cue finish, then stop the audio clock (unless sound came back on).
    window.setTimeout(() => {
      if (!enabled && closing) void closing.suspend();
    }, 400);
    return false;
  }
  const context = ensure();
  if (!context) return false;
  enabled = true;
  void context.resume().then(() => {
    if (enabled && chime) playCue("on");
    announce();
  });
  return true;
}

/**
 * A saved "sound on" cannot start audio by itself: wait for the first gesture, then start
 * quietly. Returns a function that cancels the wait.
 */
export function armSound(): () => void {
  const start = (): void => {
    cancel();
    setSound(true, false);
  };
  const cancel = (): void => {
    window.removeEventListener("pointerdown", start);
    window.removeEventListener("keydown", start);
  };
  window.addEventListener("pointerdown", start, { passive: true });
  window.addEventListener("keydown", start);
  return cancel;
}
