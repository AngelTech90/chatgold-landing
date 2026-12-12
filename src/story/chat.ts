import { cursorAt, totalMs, type Seg } from "./timeline";

// Promise 1: no chat left unanswered. A message leaves a channel atom, Flashi catches it,
// thinks, and sends the reply back. The channel rotates each iteration.

export type ChatSeg = "incoming" | "think" | "reply" | "settle";
export const CHANNELS = ["whatsapp", "instagram", "messenger", "telegram"] as const;
export type Channel = (typeof CHANNELS)[number];

export const CHAT_SEGS: readonly Seg<ChatSeg>[] = [
  { name: "incoming", ms: 1100 },
  { name: "think", ms: 800 },
  { name: "reply", ms: 900 },
  { name: "settle", ms: 1900 },
];

export type ReplyStatus = "hidden" | "dots" | "shown";

export interface ChatState {
  seg: ChatSeg;
  t: number;
  /** Index into CHANNELS for this iteration. */
  channel: number;
  /** Customer bubble visible. */
  asked: boolean;
  reply: ReplyStatus;
  /** Chats waiting for an answer right now. */
  pending: 0 | 1;
}

export const CHAT_TOTAL_MS = totalMs(CHAT_SEGS);
/** Resting moment: the first chat, answered. */
export const CHAT_REST_MS = CHAT_TOTAL_MS - 900;

/** Fraction of the reply segment at which the answer lands on the channel. */
export const REPLY_LANDS = 0.7;

export function chatStateAt(ms: number): ChatState {
  const cur = cursorAt(CHAT_SEGS, ms);
  const asked = cur.name !== "incoming" || cur.t >= 0.45;
  let reply: ReplyStatus = "hidden";
  if (cur.name === "think") reply = "dots";
  if (cur.name === "reply") reply = cur.t >= REPLY_LANDS ? "shown" : "dots";
  if (cur.name === "settle") reply = "shown";
  return {
    seg: cur.name,
    t: cur.t,
    channel: cur.loop % CHANNELS.length,
    asked,
    reply,
    pending: asked && reply !== "shown" ? 1 : 0,
  };
}
