import { useRef, type ReactElement } from "react";
import type { Copy } from "../content";
import { useStoryMs } from "../loop/useStoryMs";
import { FEATURE_CUES } from "../sound/storyCues";
import { useStoryCues } from "../sound/useStoryCues";
import { FEATURE_AT, featureRest } from "../story/features";
import { seqFill } from "../story/seq";

const group = (value: number, separator: string): string => String(value).replace(/\B(?=(\d{3})+(?!\d))/g, separator);
/** Fast at first, settling on the figure. */
const settle = (t: number): number => 1 - (1 - t) ** 3;

/** Four figures that count up in turn, in step with the columns rising on the stage. */
export function MetricsBoard({ copy }: { copy: Copy }): ReactElement {
  const ref = useRef<HTMLDListElement>(null);
  const ms = useStoryMs(ref, featureRest("metrics"));
  useStoryCues(ref, ms, FEATURE_AT.metrics, FEATURE_CUES.metrics);
  const state = FEATURE_AT.metrics(ms);
  return (
    <dl className="stats" ref={ref}>
      {copy.metrics.stats.map((stat, i) => {
        const fill = seqFill(state, i);
        return (
          <div key={i} className="stat glass" data-done={fill >= 1 ? "" : undefined}>
            <dt className="stat-label">{stat.label}</dt>
            <dd className="stat-value">
              {stat.prefix}
              {group(Math.round(stat.value * settle(fill)), copy.thousands)}
              {stat.suffix}
            </dd>
          </div>
        );
      })}
    </dl>
  );
}
