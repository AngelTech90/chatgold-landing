import { useRef, type ReactElement } from "react";
import { StatusLine } from "../atoms/StatusLine";
import type { Copy } from "../content";
import { useStoryMs } from "../loop/useStoryMs";
import { heroCues } from "../sound/storyCues";
import { useStoryCues } from "../sound/useStoryCues";
import { HERO_REST_MS, heroStateAt } from "../story/hero";

/** Hero captions: the four steps of one order, ticking as Flashi taps each checkpoint. */
export function HeroHud({ copy }: { copy: Copy }): ReactElement {
  const ref = useRef<HTMLDivElement>(null);
  const ms = useStoryMs(ref, HERO_REST_MS);
  useStoryCues(ref, ms, heroStateAt, heroCues);
  const state = heroStateAt(ms);
  // The step being worked on: the first one not yet confirmed, or the last when all are done.
  const pending = state.lines.findIndex((line) => line !== "done");
  const now = pending === -1 ? state.lines.length - 1 : pending;
  const bubble = state.bubble === "hello" ? copy.hero.hello : state.bubble === "sold" ? copy.hero.sold : null;
  return (
    <>
      <p className="bubble glass" data-show={bubble ? "" : undefined} data-tone={state.bubble ?? undefined} aria-hidden="true">
        {bubble ?? copy.hero.sold}
      </p>
      <div className="hud hud--hero glass" ref={ref}>
        <p className="hud-title">{copy.hero.hudTitle}</p>
        {/* Phones show only the step in progress; wide screens show the whole list. */}
        <ul className="lines lines--now" aria-hidden="true">
          <StatusLine status={state.lines[now] ?? "wait"} label="">
            {copy.hero.lines[now]}
          </StatusLine>
        </ul>
        <ul className="lines lines--all">
          {copy.hero.lines.map((line, i) => (
            <StatusLine key={i} status={state.lines[i] ?? "wait"} label={copy.status[state.lines[i] ?? "wait"]}>
              {line}
            </StatusLine>
          ))}
        </ul>
      </div>
    </>
  );
}
