import { useRef, type ReactElement } from "react";
import { StatusLine } from "../atoms/StatusLine";
import type { Copy, SeqHudCopy } from "../content";
import { useStoryMs } from "../loop/useStoryMs";
import { FEATURE_CUES } from "../sound/storyCues";
import { useStoryCues } from "../sound/useStoryCues";
import { FEATURE_AT, featureRest, FEATURES, type FeatureName } from "../story/features";
import { seqLine } from "../story/seq";

interface Props {
  feature: FeatureName;
  copy: SeqHudCopy;
  status: Copy["status"];
  /** "lines": one caption line per step. "now": progress pips and only the step in progress. */
  mode?: "lines" | "now";
  /** A step that ends flagged instead of confirmed (the hidden spam). */
  flagged?: number;
}

/** Caption of a sequence stage, ticking with its 3D scene and scheduling its sounds. */
export function SeqHud({ feature, copy, status, mode = "lines", flagged }: Props): ReactElement {
  const ref = useRef<HTMLDivElement>(null);
  const ms = useStoryMs(ref, featureRest(feature));
  useStoryCues(ref, ms, FEATURE_AT[feature], FEATURE_CUES[feature]);
  const state = FEATURE_AT[feature](ms);
  const steps = FEATURES[feature].steps;
  const all = state.phase === "hold";
  const label = (index: number): string => copy.lines[Math.min(index, copy.lines.length - 1)] ?? "";
  return (
    <div className="hud hud--seq glass" ref={ref}>
      <div className="hud-row">
        <span className="hud-title">{copy.title}</span>
        {copy.tag ? <span className="hud-tag">{copy.tag}</span> : null}
      </div>
      {mode === "now" ? (
        <>
          <p className="pips pips--fine" aria-hidden="true">
            {Array.from({ length: steps }, (_, i) => (
              <i key={i} data-on={i < state.done ? "" : undefined} />
            ))}
          </p>
          <ul className="lines">
            <StatusLine status={all ? "done" : state.phase === "run" ? "dots" : "wait"} label={status[all ? "done" : "dots"]}>
              {all ? (copy.done ?? label(steps - 1)) : label(state.step)}
            </StatusLine>
          </ul>
        </>
      ) : (
        <ul className="lines">
          {copy.lines.map((line, i) => {
            const line_status = i === flagged && i < state.done ? "flag" : seqLine(state, i);
            return (
              <StatusLine key={i} status={line_status} label={status[line_status]}>
                {line}
              </StatusLine>
            );
          })}
        </ul>
      )}
      {copy.note ? <p className="hud-note">{copy.note}</p> : null}
    </div>
  );
}
