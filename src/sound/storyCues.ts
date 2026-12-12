import type { ChatState } from "../story/chat";
import { COMMUNITY_SPAM } from "../story/features";
import type { DeliveryState } from "../story/delivery";
import type { HeroState } from "../story/hero";
import type { MeasureState } from "../story/measure";
import type { PaidState } from "../story/paid";
import type { SeqState } from "../story/seq";
import type { StockState } from "../story/stock";
import type { CueName, CueRequest } from "./cues";

// Which sounds a story makes between two moments. Pure: each function compares the state a
// caption showed 100 ms ago with the one it shows now, so sound and picture share one clock
// and a beat can be tested without a speaker.

const done = (lines: readonly string[]): number => lines.filter((line) => line === "done").length;

export function heroCues(a: HeroState, b: HeroState): CueRequest[] {
  const cues: CueRequest[] = [];
  if (a.seg !== "wave" && b.seg === "wave") cues.push({ cue: "hello" });
  const lit = done(b.lines);
  // One note per checkpoint, climbing; the sale itself replaces the fourth-to-all jump.
  if (b.seg === "lap" && lit > done(a.lines)) cues.push({ cue: "gate", step: lit - 1 });
  if (a.seg !== "cheer" && b.seg === "cheer") cues.push({ cue: "sold" });
  return cues;
}

export function chatCues(a: ChatState, b: ChatState): CueRequest[] {
  const cues: CueRequest[] = [];
  if (!a.asked && b.asked) cues.push({ cue: "msgIn" });
  if (a.reply === "hidden" && b.reply === "dots") cues.push({ cue: "typing" });
  if (a.reply === "dots" && b.reply === "shown") cues.push({ cue: "msgOut" });
  return cues;
}

export function stockCues(a: StockState, b: StockState): CueRequest[] {
  const cues: CueRequest[] = [];
  if (a.carry === "reaching" && b.carry === "holding") cues.push({ cue: "pick" });
  if (a.carry === "lowering" && b.carry === "none") cues.push({ cue: "drop" });
  if (a.first !== "done" && b.first === "done") cues.push({ cue: "reserve" });
  if (a.second !== "flag" && b.second === "flag") cues.push({ cue: "hold" });
  if (b.seg === "restock" && a.onShelf === 0 && b.onShelf > 0) cues.push({ cue: "restock" });
  if (a.second === "flag" && b.second === "done") cues.push({ cue: "reserve" });
  return cues;
}

export function paidCues(a: PaidState, b: PaidState): CueRequest[] {
  const cues: CueRequest[] = [];
  if (a.seg !== "show" && b.seg === "show") cues.push({ cue: "paper" });
  if (a.scan === null && b.scan !== null) cues.push({ cue: "scan" });
  if (a.bank !== "dots" && b.bank === "dots") cues.push({ cue: "bank" });
  if (!a.settled && b.settled) cues.push({ cue: b.outcome === "paid" ? "paid" : "flag" });
  return cues;
}

export function deliveryCues(a: DeliveryState, b: DeliveryState): CueRequest[] {
  const cues: CueRequest[] = [];
  if (a.parcel === "lowering" && b.parcel === "case") cues.push({ cue: "drop" });
  if (a.assigned !== "done" && b.assigned === "done") cues.push({ cue: "reserve" });
  if (a.seg !== "ride" && b.seg === "ride") cues.push({ cue: "engine" });
  if (a.collected !== "done" && b.collected === "done") cues.push({ cue: "coin" });
  if (a.seg !== "return" && b.seg === "return") cues.push({ cue: "engine" });
  return cues;
}

export function measureCues(a: MeasureState, b: MeasureState): CueRequest[] {
  if (b.linked <= a.linked) return [];
  return b.all ? [{ cue: "linked" }] : [{ cue: "link", step: b.linked - 1 }];
}

type SeqDiff = (a: SeqState, b: SeqState) => CueRequest[];

/**
 * Cues of a sequence story: `each` when a step completes (climbing the scale when the cue is
 * a stepped one), `all` in its place when the last one does, `start` when the steps begin.
 */
export function seqCues(each: CueName, all?: CueName, start?: CueName): SeqDiff {
  return (a, b) => {
    const cues: CueRequest[] = [];
    if (start && a.phase === "lead" && b.phase === "run") cues.push({ cue: start });
    if (b.loop === a.loop && b.done > a.done) cues.push(b.phase === "hold" && all ? { cue: all } : { cue: each, step: b.done - 1 });
    return cues;
  };
}

/** Community: something arrives, then it is answered; the spam is hidden instead. */
const communityCues: SeqDiff = (a, b) => {
  const cues: CueRequest[] = [];
  if (b.phase === "run" && (a.phase !== "run" || b.step !== a.step)) cues.push({ cue: "msgIn" });
  if (b.loop === a.loop && b.done > a.done) cues.push({ cue: b.done - 1 === COMMUNITY_SPAM ? "flag" : "msgOut" });
  return cues;
};

/** Backup: each of its four steps has its own sound. */
const BACKUP_STEP: readonly CueName[] = ["paper", "stamp", "whoosh", "reserve"];
const backupCues: SeqDiff = (a, b) => (b.loop === a.loop && b.done > a.done ? [{ cue: BACKUP_STEP[b.done - 1] ?? "tick" }] : []);

export const FEATURE_CUES = {
  metrics: seqCues("link", "linked"),
  community: communityCues,
  catalog: seqCues("pop", "reserve", "pick"),
  methods: seqCues("coin", "paid"),
  studio: seqCues("gate", "sold", "shutter"),
  publish: seqCues("pop", "linked", "stamp"),
  email: seqCues("whoosh", "linked", "stamp"),
  backup: backupCues,
  app: seqCues("tick"),
  emod: seqCues("pop", "reserve"),
} as const;
