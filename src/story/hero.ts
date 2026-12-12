import { bell } from "../scene/rig/pose";
import { WALK_SPEED } from "../scene/rig/walk";
import { cursorAt, lineAt, totalMs, trapezoid, type LineStatus, type Seg } from "./timeline";

// Hero: Flashi waves, walks one lap around the ring tapping four checkpoints (one order,
// start to finish), celebrates the sale, rests looking at the visitor.

export type HeroSeg = "wave" | "lap" | "cheer" | "rest";
export type HeroBubble = "hello" | "sold" | null;

export const HERO_RADIUS = 0.86;
export const HERO_LAP_MS = Math.round(((Math.PI * 2 * HERO_RADIUS) / WALK_SPEED) * 1000);

export const HERO_SEGS: readonly Seg<HeroSeg>[] = [
  { name: "wave", ms: 2400 },
  { name: "lap", ms: HERO_LAP_MS },
  { name: "cheer", ms: 2200 },
  { name: "rest", ms: 2800 },
];

/** Lap progress (0..1) at which each checkpoint is tapped. */
export const HERO_GATES = [0.2, 0.4, 0.6, 0.8] as const;

export interface HeroState {
  seg: HeroSeg;
  t: number;
  /** Angle around the ring; 0 is the front, facing the camera. */
  angle: number;
  x: number;
  z: number;
  heading: number;
  distance: number;
  /** Walk blend, 0 standing to 1 walking. */
  walk: number;
  lines: LineStatus[];
  bubble: HeroBubble;
}

export const HERO_TOTAL_MS = totalMs(HERO_SEGS);
/** Moment shown on the server and with reduced motion: the sale is done. */
export const HERO_REST_MS = HERO_TOTAL_MS - 2800 - 1100;

export function heroStateAt(ms: number): HeroState {
  const cur = cursorAt(HERO_SEGS, ms);
  const lapping = cur.name === "lap";
  const q = lapping ? trapezoid(cur.t, 0.07) : 0;
  const angle = q * Math.PI * 2;
  const after = cur.name === "cheer" || cur.name === "rest";
  const lines = HERO_GATES.map((gate): LineStatus => {
    if (after) return "done";
    return lapping ? lineAt(q, gate, HERO_LAP_MS) : "wait";
  });
  return {
    seg: cur.name,
    t: cur.t,
    angle,
    x: HERO_RADIUS * Math.sin(angle),
    z: HERO_RADIUS * Math.cos(angle),
    heading: lapping ? angle + Math.PI / 2 : 0,
    distance: q * Math.PI * 2 * HERO_RADIUS,
    walk: lapping ? bell(cur.t, 0.06) : 0,
    lines,
    bubble: cur.name === "wave" ? "hello" : cur.name === "cheer" ? "sold" : null,
  };
}
