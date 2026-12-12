// Entry of the single-file preview: the real page plus review hooks for the console.
//   __seek(9000)            jump the shared story clock to a beat
//   __cues                  every sound cue scheduled so far, as "name:step"
//   await __renderCue("paid")  render a cue offline and measure it (length, peak, loudness)
//   __audio()               whether sound is on, the audio context's state, music bars scheduled
// Production's entry stays src/main.tsx.
import "../src/main";
import { seekClock } from "../src/loop/clock";
import { CUES, type CueName } from "../src/sound/cues";
import { audioGraph, makeNoise, scheduleCue, soundEnabled, watchCues } from "../src/sound/engine";
import { musicBars } from "../src/sound/music";

interface CueReport {
  ms: number;
  peak: number;
  rms: number;
}

const heard: string[] = [];
watchCues((name, step) => heard.push(`${name}:${step}`));

async function renderCue(name: CueName, step = 0): Promise<CueReport> {
  const rate = 44100;
  const offline = new OfflineAudioContext(1, rate, rate);
  scheduleCue(offline, offline.destination, makeNoise(offline), CUES[name], 0, step);
  const data = (await offline.startRendering()).getChannelData(0);
  let peak = 0;
  let sum = 0;
  let lastAudible = 0;
  for (let i = 0; i < data.length; i++) {
    const v = Math.abs(data[i] ?? 0);
    if (v > peak) peak = v;
    if (v > 0.002) lastAudible = i;
    sum += v * v;
  }
  const audible = Math.max(1, lastAudible);
  return { ms: Math.round((lastAudible / rate) * 1000), peak, rms: Math.sqrt(sum / audible) };
}

Object.assign(window, {
  __seek: seekClock,
  __cues: heard,
  __renderCue: renderCue,
  __cueNames: Object.keys(CUES),
  __audio: () => ({ on: soundEnabled(), state: audioGraph()?.ctx.state ?? "none", bars: musicBars() }),
});
