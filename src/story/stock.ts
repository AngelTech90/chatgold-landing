import { bell } from "../scene/rig/pose";
import { cursorAt, totalMs, trapezoid, type LineStatus, type Seg } from "./timeline";

// Promise 2: never sell what is not in stock. Flashi carries units from the shelf to the
// dispatch pad. Two orders want the last unit: the first reserves it, the second waits.

export type StockSeg = "toShelf" | "pick" | "toPad" | "drop" | "contest" | "sold" | "restock";

const FETCH: readonly Seg<StockSeg>[] = [
  { name: "toShelf", ms: 1450 },
  { name: "pick", ms: 750 },
  { name: "toPad", ms: 1450 },
  { name: "drop", ms: 650 },
];

export const STOCK_SEGS: readonly Seg<StockSeg>[] = [
  ...FETCH,
  ...FETCH,
  { name: "contest", ms: 1900 },
  ...FETCH,
  { name: "sold", ms: 1500 },
  { name: "restock", ms: 1500 },
];

export const STOCK_UNITS = 3;
/** Where Flashi stands at each end of his walk (x), and the lane he walks on (z). */
export const STOCK_SHELF_X = -0.52;
export const STOCK_PAD_X = 0.52;
export const STOCK_LANE_Z = 0.42;
/** Fraction of `pick` at which the unit leaves the shelf, and of `drop` at which it lands. */
export const PICK_GRABS = 0.55;
export const DROP_LANDS = 0.5;
/** Fractions of `contest` at which the first order reserves and the second goes on hold. */
export const CONTEST_RESERVES = 0.42;
export const CONTEST_HOLDS = 0.74;

export type Carry = "none" | "reaching" | "holding" | "lowering";

export interface StockState {
  seg: StockSeg;
  t: number;
  /** Which of the three trips this is (0..2); 2 during sold and restock. */
  fetch: number;
  x: number;
  heading: number;
  distance: number;
  walk: number;
  carry: Carry;
  /** Units still on the shelf. */
  onShelf: number;
  /** Order 1042 reserved the last unit; order 1043 is on hold. */
  first: LineStatus;
  second: LineStatus;
}

export const STOCK_TOTAL_MS = totalMs(STOCK_SEGS);
/** Resting moment: full shelf, nothing in flight. */
export const STOCK_REST_MS = 0;

const SPAN = STOCK_PAD_X - STOCK_SHELF_X;

export function stockStateAt(ms: number): StockState {
  const cur = cursorAt(STOCK_SEGS, ms);
  // Trips are segments 0-3, 4-7 and 9-12; contest is 8.
  const fetch = cur.index < 4 ? 0 : cur.index < 8 ? 1 : 2;
  const done = cur.index < 4 ? 0 : cur.index < 9 ? (cur.index < 8 ? 1 : 2) : 2;
  let x = STOCK_PAD_X;
  let heading = 0;
  let walk = 0;
  let distance = 0;
  let carry: Carry = "none";
  let onShelf = STOCK_UNITS - done;
  const q = trapezoid(cur.t, 0.1);
  switch (cur.name) {
    case "toShelf":
      x = STOCK_PAD_X - SPAN * q;
      heading = -Math.PI / 2;
      walk = bell(cur.t, 0.12);
      distance = SPAN * q;
      break;
    case "pick":
      x = STOCK_SHELF_X;
      heading = -Math.PI / 2;
      carry = cur.t >= PICK_GRABS ? "holding" : "reaching";
      if (cur.t >= PICK_GRABS) onShelf -= 1;
      break;
    case "toPad":
      x = STOCK_SHELF_X + SPAN * q;
      heading = Math.PI / 2;
      walk = bell(cur.t, 0.12);
      distance = SPAN * q;
      carry = "holding";
      onShelf -= 1;
      break;
    case "drop":
      heading = Math.PI / 2;
      carry = cur.t >= DROP_LANDS ? "none" : "lowering";
      onShelf -= 1;
      break;
    case "sold":
      onShelf = 0;
      break;
    case "restock":
      onShelf = cur.t >= 0.4 ? STOCK_UNITS : 0;
      break;
    case "contest":
      break;
  }
  const contested = cur.index >= 8;
  let first: LineStatus = "wait";
  let second: LineStatus = "wait";
  if (cur.name === "contest") {
    first = cur.t >= CONTEST_RESERVES ? "done" : cur.t >= 0.1 ? "dots" : "wait";
    second = cur.t >= CONTEST_HOLDS ? "flag" : cur.t >= 0.35 ? "dots" : "wait";
  } else if (contested) {
    first = "done";
    second = cur.name === "restock" && cur.t >= 0.7 ? "done" : "flag";
  }
  return { seg: cur.name, t: cur.t, fetch, x, heading, distance, walk, carry, onShelf, first, second };
}
