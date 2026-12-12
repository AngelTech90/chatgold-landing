import { cursorAt, totalMs, type LineStatus, type Seg } from "./timeline";

// Promise 3: never count as paid what the bank does not show. A receipt photo arrives,
// Flashi reads it, the bank is searched, and only then the order is marked.

export type PaidSeg = "show" | "read" | "bank" | "verdict" | "done" | "clear";
/** Exact match, underpaid, or a reference already claimed by an older order. */
export const OUTCOMES = ["paid", "short", "paid", "reused"] as const;
export type Outcome = (typeof OUTCOMES)[number];

export const PAID_SEGS: readonly Seg<PaidSeg>[] = [
  { name: "show", ms: 1300 },
  { name: "read", ms: 1500 },
  { name: "bank", ms: 2300 },
  { name: "verdict", ms: 700 },
  { name: "done", ms: 2400 },
  { name: "clear", ms: 900 },
];

export interface PaidState {
  seg: PaidSeg;
  t: number;
  outcome: Outcome;
  /** Receipt presence in Flashi's hand, 0 gone to 1 held up. */
  receipt: number;
  /** Scan beam position down the receipt (0..1), or null when off. */
  scan: number | null;
  /** Bank link strength, 0..1. */
  link: number;
  /** Receipt read, bank searched, verdict. */
  read: LineStatus;
  bank: LineStatus;
  verdict: LineStatus;
  /** The verdict is known and showing. */
  settled: boolean;
}

export const PAID_TOTAL_MS = totalMs(PAID_SEGS);
/** Resting moment: first receipt, verified and paid. */
export const PAID_REST_MS = PAID_TOTAL_MS - 900 - 1000;

export function paidStateAt(ms: number): PaidState {
  const cur = cursorAt(PAID_SEGS, ms);
  const outcome = OUTCOMES[cur.loop % OUTCOMES.length]!;
  const settled = cur.name === "done" || cur.name === "clear" || (cur.name === "verdict" && cur.t >= 0.6);
  const order = PAID_SEGS.findIndex((s) => s.name === cur.name);
  const read: LineStatus = order > 1 ? "done" : cur.name === "read" ? (cur.t >= 0.85 ? "done" : "dots") : "wait";
  const bank: LineStatus = order > 2 ? "done" : cur.name === "bank" ? "dots" : "wait";
  const verdict: LineStatus = settled ? (outcome === "paid" ? "done" : "flag") : cur.name === "verdict" ? "dots" : "wait";
  let receipt = 1;
  if (cur.name === "show") receipt = Math.min(1, cur.t / 0.7);
  if (cur.name === "clear") receipt = Math.max(0, 1 - cur.t / 0.7);
  let link = 0;
  if (cur.name === "bank") link = Math.min(1, cur.t / 0.15);
  if (cur.name === "verdict") link = 1 - cur.t;
  return {
    seg: cur.name,
    t: cur.t,
    outcome,
    receipt,
    scan: cur.name === "read" && cur.t < 0.85 ? cur.t / 0.85 : null,
    link,
    read,
    bank,
    verdict,
    settled,
  };
}
