// Every visible word of the landing, Spanish and English. By the owner's decision every
// feature is presented as part of the product; the figures come from the owner's documents.
import { en } from "./en";
import { es } from "./es";
import type { Copy, Lang } from "./types";

export type { ChatLine, Copy, FeatureCopy, Lang, Plan, PromiseCopy, SeqHudCopy, Stat, Tone, VerdictCase, Vertical } from "./types";

export const COPY: Record<Lang, Copy> = { es, en };

/** Saved choice first, then the browser's first language, Spanish otherwise. */
export function pickLang(saved: string | null, browser: string | undefined): Lang {
  if (saved === "es" || saved === "en") return saved;
  return browser?.toLowerCase().startsWith("en") ? "en" : "es";
}
