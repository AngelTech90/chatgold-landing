import { cursorAt, startOf, totalMs, trapezoid, type LineStatus, type Seg } from "./timeline";

// Delivery: Flashi loads the unit into the courier's top case, the scooter leaves, and what
// comes back is the cash, recorded the moment the courier marks "delivered and collected".

export type DeliverySeg = "load" | "ride" | "away" | "back" | "settle" | "return";

export const DELIVERY_SEGS: readonly Seg<DeliverySeg>[] = [
  { name: "load", ms: 1500 },
  { name: "ride", ms: 1700 },
  { name: "away", ms: 1100 },
  { name: "back", ms: 1300 },
  { name: "settle", ms: 2000 },
  { name: "return", ms: 1700 },
];

/** Where the scooter parks, and how far it travels to leave the stage. */
export const PARK_X = 0.8;
export const PARK_Z = 0.1;
export const EXIT_X = 3.9;
/** It comes back from the left, passing behind Flashi. */
export const ENTER_X = -3.6;
export const ENTER_Z = -1.0;

/** Fraction of `load` at which the unit is inside the case, and of `back` at which the cash is caught. */
export const LOAD_LANDS = 0.55;
export const CASH_LANDS = 0.82;

export type Parcel = "hands" | "lowering" | "case" | "gone" | "new";

export interface DeliveryState {
  seg: DeliverySeg;
  t: number;
  scooterX: number;
  scooterZ: number;
  /** Ground covered in this move (wheel spin). */
  rolled: number;
  /** The scooter is on stage. */
  scooter: boolean;
  parcel: Parcel;
  /** Flight of the cash back to Flashi, 0..1, or null when there is none. */
  cash: number | null;
  /** Assigned to the nearest courier, on the way, delivered and collected. */
  assigned: LineStatus;
  route: LineStatus;
  collected: LineStatus;
}

export const DELIVERY_TOTAL_MS = totalMs(DELIVERY_SEGS);
/** Resting moment: delivered and collected. */
export const DELIVERY_REST_MS = startOf(DELIVERY_SEGS, "settle") + 700;

export function deliveryStateAt(ms: number): DeliveryState {
  const cur = cursorAt(DELIVERY_SEGS, ms);
  let scooterX = PARK_X;
  let scooterZ = PARK_Z;
  let rolled = 0;
  let scooter = true;
  let parcel: Parcel = "gone";
  let cash: number | null = null;
  let assigned: LineStatus = "done";
  let route: LineStatus = "done";
  let collected: LineStatus = "done";
  switch (cur.name) {
    case "load":
      parcel = cur.t >= LOAD_LANDS ? "case" : cur.t > 0.08 ? "lowering" : "hands";
      assigned = cur.t >= 0.8 ? "done" : "dots";
      route = "wait";
      collected = "wait";
      break;
    case "ride": {
      // Pulls away gently, then speeds off.
      const q = cur.t * cur.t;
      rolled = (EXIT_X - PARK_X) * q;
      scooterX = PARK_X + rolled;
      parcel = "case";
      route = "dots";
      collected = "wait";
      break;
    }
    case "away":
      scooter = false;
      route = "dots";
      collected = "wait";
      break;
    case "back":
      scooter = false;
      cash = Math.min(1, cur.t / CASH_LANDS);
      route = "done";
      collected = cur.t >= CASH_LANDS ? "done" : "dots";
      break;
    case "settle":
      scooter = false;
      break;
    case "return": {
      const q = trapezoid(cur.t, 0.2);
      scooterX = ENTER_X + (PARK_X - ENTER_X) * q;
      scooterZ = ENTER_Z + (PARK_Z - ENTER_Z) * q;
      rolled = Math.hypot(PARK_X - ENTER_X, PARK_Z - ENTER_Z) * q;
      parcel = cur.t >= 0.55 ? "new" : "gone";
      break;
    }
  }
  return { seg: cur.name, t: cur.t, scooterX, scooterZ, rolled, scooter, parcel, cash, assigned, route, collected };
}
