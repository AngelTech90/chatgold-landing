import { describe, expect, test } from "bun:test";
import { CueWindow, GAP_MS, LOOKAHEAD_MS } from "../src/sound/cueWindow";
import { CUE_NAMES, CUES, cueMs, MAX_CUE_MS, MAX_TONE_GAIN, SCALE, toneHz, type CueName, type CueRequest } from "../src/sound/cues";
import { playCue, setSound, soundEnabled, soundSupported } from "../src/sound/engine";
import { BAR_S, barNotes, LOOP_BARS, MAX_MUSIC_GAIN } from "../src/sound/score";
import { chatCues, deliveryCues, FEATURE_CUES, heroCues, measureCues, paidCues, stockCues } from "../src/sound/storyCues";
import { COMMUNITY_SPAM, FEATURE_AT, FEATURE_NAMES, FEATURES } from "../src/story/features";
import { seqAt, seqFill, seqLine, seqRest, seqTotal } from "../src/story/seq";
import { CHAT_TOTAL_MS, chatStateAt } from "../src/story/chat";
import { DELIVERY_TOTAL_MS, deliveryStateAt } from "../src/story/delivery";
import { HERO_TOTAL_MS, heroStateAt } from "../src/story/hero";
import { HOLD_S, LINK_S, MEASURE_LINKS, measureStateAt } from "../src/story/measure";
import { PAID_TOTAL_MS, paidStateAt } from "../src/story/paid";
import { STOCK_TOTAL_MS, stockStateAt } from "../src/story/stock";

/** Every cue a story fires over `loops` loops, sampled at the captions' 100 ms tick. */
function heard<S>(total: number, stateAt: (ms: number) => S, diff: (a: S, b: S) => CueRequest[], loops = 1): CueRequest[] {
  const out: CueRequest[] = [];
  for (let ms = 100; ms <= total * loops; ms += 100) out.push(...diff(stateAt(ms - 100), stateAt(ms)));
  return out;
}
const names = (cues: CueRequest[]): CueName[] => cues.map((c) => c.cue);
const count = (cues: CueRequest[], name: CueName): number => cues.filter((c) => c.cue === name).length;

describe("cues", () => {
  test("no cue lasts longer than 600 ms", () => {
    for (const name of CUE_NAMES) {
      expect(cueMs(CUES[name])).toBeGreaterThan(0);
      expect(cueMs(CUES[name])).toBeLessThanOrEqual(MAX_CUE_MS);
    }
  });

  test("every tone is audible, bounded and has a positive pitch and length", () => {
    for (const name of CUE_NAMES) {
      expect(CUES[name].length).toBeGreaterThan(0);
      for (const tone of CUES[name]) {
        expect(tone.gain).toBeGreaterThan(0);
        expect(tone.gain).toBeLessThanOrEqual(MAX_TONE_GAIN);
        expect(tone.hz).toBeGreaterThan(20);
        expect(tone.ms).toBeGreaterThanOrEqual(25);
        expect(tone.at).toBeGreaterThanOrEqual(0);
      }
    }
  });

  test("the summed peak of a cue stays under full scale even if every tone peaked at once", () => {
    for (const name of CUE_NAMES) expect(CUES[name].reduce((sum, tone) => sum + tone.gain, 0)).toBeLessThan(1);
  });

  test("stepped tones climb the scale and stop at its top", () => {
    const gate = CUES.gate[0];
    expect(toneHz(gate, 0)).toBeCloseTo(SCALE[0]);
    expect(toneHz(gate, 3)).toBeCloseTo(SCALE[3]);
    expect(toneHz(gate, 99)).toBeCloseTo(SCALE[SCALE.length - 1]!);
    expect(toneHz(CUES.paid[0], 5)).toBe(CUES.paid[0].hz);
    for (let step = 1; step < SCALE.length; step++) expect(toneHz(gate, step)).toBeGreaterThan(toneHz(gate, step - 1));
  });
});

describe("engine without a browser", () => {
  test("is off by default and playing is a silent no-op", () => {
    expect(soundSupported()).toBe(false);
    expect(soundEnabled()).toBe(false);
    expect(() => playCue("paid")).not.toThrow();
    expect(setSound(true)).toBe(false);
    expect(soundEnabled()).toBe(false);
  });
});

describe("story cues: sound follows the same beats as the captions", () => {
  test("hero: a hello, four climbing checkpoints, then the sale", () => {
    const cues = heard(HERO_TOTAL_MS, heroStateAt, heroCues, 2).slice(0);
    const loop = heard(HERO_TOTAL_MS, heroStateAt, heroCues);
    expect(names(loop)).toEqual(["gate", "gate", "gate", "gate", "sold"]);
    expect(loop.slice(0, 4).map((c) => c.step)).toEqual([0, 1, 2, 3]);
    // The greeting belongs to the start of each new loop.
    expect(count(cues, "hello")).toBe(1);
    expect(count(cues, "sold")).toBe(2);
  });

  test("chat: every message in is followed by typing and by its reply", () => {
    const cues = names(heard(CHAT_TOTAL_MS, chatStateAt, chatCues, 4));
    expect(cues.slice(0, 3)).toEqual(["msgIn", "typing", "msgOut"]);
    expect(cues.length).toBe(12);
    for (let i = 0; i < cues.length; i += 3) expect(cues.slice(i, i + 3)).toEqual(["msgIn", "typing", "msgOut"]);
  });

  test("stock: three picks, three drops, one reservation, one hold, one restock that serves the waiting order", () => {
    const cues = heard(STOCK_TOTAL_MS, stockStateAt, stockCues);
    expect(count(cues, "pick")).toBe(3);
    expect(count(cues, "drop")).toBe(3);
    expect(count(cues, "hold")).toBe(1);
    expect(count(cues, "restock")).toBe(1);
    expect(count(cues, "reserve")).toBe(2);
    const order = names(cues);
    expect(order.indexOf("reserve")).toBeLessThan(order.indexOf("hold"));
    expect(order.lastIndexOf("reserve")).toBeGreaterThan(order.indexOf("restock"));
  });

  test("paid: the verdict sounds only after the bank search, and a flag is never a 'paid'", () => {
    const cues = heard(PAID_TOTAL_MS, paidStateAt, paidCues, 4);
    const order = names(cues).filter((n) => n !== "paper" && n !== "scan");
    expect(order).toEqual(["bank", "paid", "bank", "flag", "bank", "paid", "bank", "flag"]);
    expect(count(cues, "paper")).toBe(4);
    expect(count(cues, "scan")).toBe(4);
  });

  test("delivery: the unit lands, the courier is assigned and leaves, the cash arrives, the courier returns", () => {
    expect(names(heard(DELIVERY_TOTAL_MS, deliveryStateAt, deliveryCues))).toEqual(["drop", "reserve", "engine", "coin", "engine"]);
  });

  test("measure: one pluck per ad, a chord when all are connected, silence while they let go", () => {
    const cycle = (MEASURE_LINKS * LINK_S * 2 + HOLD_S * 2) * 1000;
    const cues = heard(cycle, measureStateAt, measureCues);
    expect(names(cues)).toEqual(["link", "link", "link", "link", "link", "linked"]);
    expect(cues.slice(0, 5).map((c) => c.step)).toEqual([0, 1, 2, 3, 4]);
  });

  test("nothing sounds when nothing changed", () => {
    expect(heroCues(heroStateAt(500), heroStateAt(500))).toEqual([]);
    expect(paidCues(paidStateAt(3000), paidStateAt(3000))).toEqual([]);
    expect(stockCues(stockStateAt(100), stockStateAt(100))).toEqual([]);
  });
});

describe("look-ahead scheduling", () => {
  /** Drive a window with ticks at the given intervals and collect every cue with its due time. */
  function run<S>(total: number, gaps: () => number, stateAt: (ms: number) => S, diff: (a: S, b: S) => CueRequest[]): { cue: CueName; due: number; delay: number }[] {
    const win = new CueWindow();
    const out: { cue: CueName; due: number; delay: number }[] = [];
    for (let now = 0; now < total; now += gaps()) {
      for (const cue of win.take(now, stateAt, diff)) out.push({ cue: cue.cue, due: now + cue.delay, delay: cue.delay });
    }
    return out;
  }
  /** Deterministic jitter: ticks between 60 and 260 ms apart. */
  const jitter = (): (() => number) => {
    let seed = 7;
    return () => {
      seed = (seed * 16807) % 2147483647;
      return 60 + (seed % 200);
    };
  };

  test("steady or jittery ticks hand out the same cues, each exactly once", () => {
    const steady = run(STOCK_TOTAL_MS, () => 100, stockStateAt, stockCues).map((c) => c.cue);
    const shaky = run(STOCK_TOTAL_MS, jitter(), stockStateAt, stockCues).map((c) => c.cue);
    expect(shaky).toEqual(steady);
    expect(steady.filter((c) => c === "pick").length).toBe(3);
    expect(steady.filter((c) => c === "drop").length).toBe(3);
  });

  test("a cue is due within 20 ms of its beat, never later than the look-ahead", () => {
    // The unit lands in the courier's case 825 ms into the delivery story.
    for (const gaps of [() => 100, jitter()]) {
      const cues = run(DELIVERY_TOTAL_MS, gaps, deliveryStateAt, deliveryCues);
      const drop = cues.find((c) => c.cue === "drop");
      expect(drop).toBeDefined();
      expect(Math.abs((drop?.due ?? 0) - 825)).toBeLessThanOrEqual(20);
      for (const cue of cues) {
        expect(cue.delay).toBeGreaterThanOrEqual(0);
        expect(cue.delay).toBeLessThanOrEqual(LOOKAHEAD_MS);
      }
    }
  });

  test("a seek or a long pause starts fresh instead of replaying what was missed", () => {
    const win = new CueWindow();
    expect(win.take(0, chatStateAt, chatCues)).toEqual([]);
    // Back from a hidden tab two loops later: nothing from the gap is played.
    const back = CHAT_TOTAL_MS * 2 + 2000;
    expect(back).toBeGreaterThan(GAP_MS);
    expect(win.take(back, chatStateAt, chatCues)).toEqual([]);
    // Seek to just before a message arrives: it is scheduled once, then not again.
    const before = CHAT_TOTAL_MS * 5 + 400;
    expect(win.take(before, chatStateAt, chatCues).map((c) => c.cue)).toEqual(["msgIn"]);
    expect(win.take(before + 100, chatStateAt, chatCues)).toEqual([]);
  });
});

describe("sequence stories (the feature stages)", () => {
  const spec = { steps: 3, stepMs: 1000, leadMs: 500, holdMs: 2000 };

  test("lead, then each step in turn, then a hold with everything done, looped", () => {
    expect(seqTotal(spec)).toBe(5500);
    expect(seqAt(spec, 250)).toMatchObject({ phase: "lead", phaseT: 0.5, done: 0 });
    expect(seqAt(spec, 2000)).toMatchObject({ phase: "run", step: 1, t: 0.5, done: 1 });
    expect(seqAt(spec, 4500)).toMatchObject({ phase: "hold", step: 3, done: 3, phaseT: 0.5 });
    expect(seqAt(spec, 5500 + 250)).toMatchObject({ phase: "lead", loop: 1 });
    expect(seqAt(spec, seqRest(spec))).toMatchObject({ phase: "hold", done: 3 });
  });

  test("lines confirm in order and a counter fills only while its step runs", () => {
    const mid = seqAt(spec, 2000);
    expect([0, 1, 2].map((i) => seqLine(mid, i))).toEqual(["done", "dots", "wait"]);
    expect([0, 1, 2].map((i) => seqFill(mid, i))).toEqual([1, 0.5, 0]);
    expect([0, 1, 2].map((i) => seqLine(seqAt(spec, 100), i))).toEqual(["wait", "wait", "wait"]);
  });

  test("every feature stage completes all its steps once per loop and makes sound doing it", () => {
    for (const name of FEATURE_NAMES) {
      const total = seqTotal(FEATURES[name]);
      let done = 0;
      for (let ms = 0; ms < total; ms += 20) {
        const state = FEATURE_AT[name](ms);
        expect(state.done).toBeGreaterThanOrEqual(done);
        done = state.done;
      }
      expect(done).toBe(FEATURES[name].steps);
      const cues = heard(total, FEATURE_AT[name], FEATURE_CUES[name]);
      expect(cues.length).toBeGreaterThanOrEqual(FEATURES[name].steps);
    }
  });

  test("community: three answers and the spam flagged, last", () => {
    const cues = names(heard(seqTotal(FEATURES.community), FEATURE_AT.community, FEATURE_CUES.community));
    expect(cues.filter((c) => c === "msgIn").length).toBe(4);
    expect(cues.filter((c) => c === "msgOut").length).toBe(COMMUNITY_SPAM);
    expect(cues[cues.length - 1]).toBe("flag");
  });

  test("studio: seven layers climb the scale and end on the celebration", () => {
    const cues = heard(seqTotal(FEATURES.studio), FEATURE_AT.studio, FEATURE_CUES.studio);
    expect(names(cues)).toEqual(["shutter", "gate", "gate", "gate", "gate", "gate", "gate", "sold"]);
    expect(cues.slice(1, 7).map((c) => c.step)).toEqual([0, 1, 2, 3, 4, 5]);
  });
});

describe("music", () => {
  test("every bar is in key, quiet and deterministic", () => {
    const scale = new Set(SCALE.map((hz) => Math.round(hz)));
    for (let bar = 0; bar < LOOP_BARS; bar++) {
      const notes = barNotes(bar);
      expect(barNotes(bar)).toEqual(notes);
      for (const note of notes) {
        expect(note.gain).toBeGreaterThan(0);
        expect(note.gain).toBeLessThanOrEqual(MAX_MUSIC_GAIN);
        expect(note.at).toBeGreaterThanOrEqual(0);
        expect(note.at).toBeLessThan(4);
        if (note.voice === "pluck") expect(scale.has(Math.round(note.hz))).toBe(true);
      }
    }
  });

  test("a chord sounds every two bars, plucks are sparse, and the loop repeats after sixteen bars", () => {
    let plucks = 0;
    for (let bar = 0; bar < LOOP_BARS; bar++) {
      const notes = barNotes(bar);
      expect(notes.some((n) => n.voice === "bass")).toBe(bar % 2 === 0);
      plucks += notes.filter((n) => n.voice === "pluck").length;
    }
    expect(plucks).toBeGreaterThan(LOOP_BARS);
    expect(plucks).toBeLessThan(LOOP_BARS * 5);
    expect(barNotes(LOOP_BARS)).toEqual(barNotes(0));
    expect(BAR_S).toBeCloseTo(3.33, 1);
  });

  test("the summed music level stays well under the cues' headroom", () => {
    for (let bar = 0; bar < LOOP_BARS; bar++) expect(barNotes(bar).reduce((sum, n) => sum + n.gain, 0)).toBeLessThan(0.45);
  });
});
