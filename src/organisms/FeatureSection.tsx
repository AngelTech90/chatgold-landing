import type { ReactElement, ReactNode } from "react";
import type { Copy, FeatureCopy } from "../content";
import { SeqHud } from "../molecules/SeqHud";
import type { Expression } from "../scene/flashi/expressions";
import type { ViewName } from "../scene/views";
import type { FeatureName } from "../story/features";
import { PromiseSection } from "./PromiseSection";

interface Props {
  id: string;
  feature: FeatureName;
  scene: ViewName;
  copy: FeatureCopy;
  all: Copy;
  poster?: Expression;
  flip?: boolean;
  mode?: "lines" | "now";
  flagged?: number;
  /** Tracker step, for the one feature section that marks the end of the order's journey. */
  step?: number;
  extra?: ReactNode;
}

/** A feature with its own stage: text, the 3D scene, and a caption that follows the scene. */
export function FeatureSection({ id, feature, scene, copy, all, poster = "feliz", flip, mode, flagged, step, extra }: Props): ReactElement {
  return (
    <PromiseSection id={id} step={step} scene={scene} copy={copy} tap={all.hero.tap} poster={poster} flip={flip} extra={extra}>
      <SeqHud feature={feature} copy={copy.hud} status={all.status} mode={mode} flagged={flagged} />
    </PromiseSection>
  );
}
