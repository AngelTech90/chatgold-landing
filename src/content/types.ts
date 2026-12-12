// Shape of every visible word of the landing. Components hold no text: they read a Copy.

export type Lang = "es" | "en";

/** How a state reads: confirmed, waiting on the owner, or needs attention. */
export type Tone = "ok" | "hold" | "warn";

export interface PromiseCopy {
  title: string;
  lead: string;
  points: readonly string[];
  /** What the 3D stage shows, for people who cannot see it. */
  stage: string;
}

/** Caption of a sequence stage: one label per step, and what it says when all are done. */
export interface SeqHudCopy {
  title: string;
  tag?: string;
  lines: readonly string[];
  done?: string;
  note?: string;
}

export type FeatureCopy = PromiseCopy & { hud: SeqHudCopy };

export interface ChatLine {
  channel: string;
  ask: string;
  /** The ask is a voice note (shows the microphone). */
  voice?: boolean;
  reply: string;
}

/** One answer the bank check can give, and who does what next. */
export interface VerdictCase {
  id: string;
  tab: string;
  tone: Tone;
  bank: string;
  system: string;
  you: string;
}

export interface Vertical {
  id: string;
  tab: string;
  headline: string;
  points: readonly string[];
}

export interface Plan {
  name: string;
  price: string;
  body: string;
  includes: readonly string[];
  note?: string;
}

export interface Stat {
  prefix: string;
  value: number;
  suffix: string;
  label: string;
}

export interface Copy {
  meta: { title: string; description: string };
  /** Thousands separator for counted figures. */
  thousands: string;
  header: {
    home: string;
    signIn: string;
    signUp: string;
    language: string;
    toLight: string;
    toDark: string;
    soundOn: string;
    soundOff: string;
    navLabel: string;
    nav: { how: string; grow: string; business: string; plans: string; faq: string };
  };
  hero: {
    /** Three short sentences, one per line: the three promises of the page. */
    title: readonly [string, string, string];
    lead: string;
    stage: string;
    tap: string;
    hello: string;
    sold: string;
    hudTitle: string;
    lines: readonly [string, string, string, string];
    sound: { off: string; on: string };
    music: { off: string; on: string };
  };
  metrics: { title: string; lead: string; stage: string; stats: readonly [Stat, Stat, Stat, Stat]; note: string };
  chat: PromiseCopy & { pending: string; typing: string; thread: readonly [ChatLine, ChatLine, ChatLine, ChatLine] };
  community: FeatureCopy;
  stock: PromiseCopy & {
    product: string;
    left: (units: number) => string;
    soldOut: string;
    first: string;
    secondHold: string;
    secondServed: string;
  };
  catalog: FeatureCopy;
  paid: PromiseCopy & {
    method: string;
    reference: string;
    amount: string;
    read: string;
    bank: string;
    verdicts: { pending: string; paid: string; short: string; reused: string };
    rate: string;
  };
  verdicts: {
    title: string;
    lead: string;
    stage: string;
    pick: string;
    rows: { bank: string; system: string; you: string };
    tones: Record<Tone, string>;
    cases: readonly VerdictCase[];
  };
  methods: FeatureCopy;
  delivery: {
    title: string;
    lead: string;
    stage: string;
    modes: readonly { icon: "pin" | "store" | "box"; title: string; body: string }[];
    hud: { order: string; method: string; assigned: string; route: string; collected: string; note: string };
  };
  measure: PromiseCopy & { hud: { title: string; count: (linked: number, total: number) => string; linking: string; linked: string } };
  studio: FeatureCopy;
  publish: FeatureCopy;
  email: FeatureCopy;
  flashi: FeatureCopy & {
    approvals: string;
    rolesTitle: string;
    roles: readonly { name: string; body: string }[];
    chat: {
      name: string;
      role: string;
      label: string;
      thread: readonly { from: "you" | "flashi"; text: string }[];
      confirm: string;
    };
  };
  backup: FeatureCopy & { sample: string; sampleLabel: string };
  verticals: { title: string; lead: string; stage: string; pick: string; items: readonly Vertical[] };
  partner: FeatureCopy & { kicker: string; logo: string; note: string };
  plans: {
    title: string;
    lead: string;
    stage: string;
    pick: string;
    previous: string;
    next: string;
    includes: string;
    items: readonly [Plan, Plan, Plan, Plan];
  };
  faq: { title: string; items: readonly { q: string; a: string }[] };
  closing: { title: string; lead: string; stage: string; steps: readonly string[] };
  tracker: { label: string; nav: string; steps: readonly [string, string, string, string, string]; status: readonly string[] };
  status: { wait: string; dots: string; done: string; flag: string };
  footer: { privacy: string; terms: string; dataDeletion: string };
}
