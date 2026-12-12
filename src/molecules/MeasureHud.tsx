import { useRef, type ReactElement } from "react";
import { StatusLine } from "../atoms/StatusLine";
import type { Copy } from "../content";
import { useStoryMs } from "../loop/useStoryMs";
import { measureCues } from "../sound/storyCues";
import { useStoryCues } from "../sound/useStoryCues";
import { MEASURE_LINKS, MEASURE_REST_MS, measureStateAt } from "../story/measure";

/** How many ads the atom has connected to their chats so far. */
export function MeasureHud({ copy }: { copy: Copy }): ReactElement {
  const ref = useRef<HTMLDivElement>(null);
  const ms = useStoryMs(ref, MEASURE_REST_MS);
  useStoryCues(ref, ms, measureStateAt, measureCues);
  const state = measureStateAt(ms);
  const h = copy.measure.hud;
  return (
    <div className="hud hud--measure glass" ref={ref}>
      <div className="hud-row">
        <span className="hud-title">{h.title}</span>
        <span className="count">{h.count(state.linked, MEASURE_LINKS)}</span>
      </div>
      <p className="pips" aria-hidden="true">
        {Array.from({ length: MEASURE_LINKS }, (_, i) => (
          <i key={i} data-on={i < state.linked ? "" : undefined} />
        ))}
      </p>
      <ul className="lines">
        <StatusLine status={state.all ? "done" : "dots"} label={copy.status[state.all ? "done" : "dots"]}>
          {state.all ? h.linked : h.linking}
        </StatusLine>
      </ul>
    </div>
  );
}
