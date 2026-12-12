import { seqAt, seqRest, type SeqSpec, type SeqState } from "./seq";

// One sequence per feature stage. The 3D scene, the caption and the sound all read these.

const spec = (steps: number, stepMs: number, leadMs: number, holdMs: number): SeqSpec => ({ steps, stepMs, leadMs, holdMs });

export const FEATURES = {
  /** Four figures count up in turn. */
  metrics: spec(4, 900, 400, 5200),
  /** Four things arrive in the one inbox: three get an answer, the last (spam) is hidden. */
  community: spec(4, 2300, 300, 1400),
  /** A unit sells (lead), then six catalogues take the new count. */
  catalog: spec(6, 420, 1500, 3200),
  /** Five ways to pay, each verified in turn. */
  methods: spec(5, 1500, 300, 2000),
  /** The clip arrives (lead) and passes the studio's seven layers. */
  studio: spec(7, 650, 900, 3600),
  /** The owner approves (lead), then the piece goes out to eight networks. */
  publish: spec(8, 480, 1700, 2800),
  /** The campaign is written and signed (lead), then lands in five inboxes. */
  email: spec(5, 520, 1900, 2600),
  /** Copy, encrypt, upload, restore test. */
  backup: spec(4, 1500, 300, 2400),
  /** Flashi walks the owner through four parts of the app. */
  app: spec(4, 2600, 0, 300),
  /** The associate's order path: video, chat, payment, dispatch. */
  emod: spec(4, 1800, 300, 1800),
} as const satisfies Record<string, SeqSpec>;

export type FeatureName = keyof typeof FEATURES;
export const FEATURE_NAMES = Object.keys(FEATURES) as FeatureName[];

const at = (name: FeatureName) => (ms: number): SeqState => seqAt(FEATURES[name], ms);

/** `stateAt` per feature, as stable functions (hooks compare them by identity). */
export const FEATURE_AT: Record<FeatureName, (ms: number) => SeqState> = {
  metrics: at("metrics"),
  community: at("community"),
  catalog: at("catalog"),
  methods: at("methods"),
  studio: at("studio"),
  publish: at("publish"),
  email: at("email"),
  backup: at("backup"),
  app: at("app"),
  emod: at("emod"),
};

export const featureRest = (name: FeatureName): number => seqRest(FEATURES[name]);

/** In the community story the last arrival is spam: it is hidden, not answered. */
export const COMMUNITY_SPAM = FEATURES.community.steps - 1;
