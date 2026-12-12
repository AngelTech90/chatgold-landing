import { useRef, type ReactElement } from "react";
import { StatusLine } from "../atoms/StatusLine";
import type { Copy } from "../content";
import { useStoryMs } from "../loop/useStoryMs";
import { stockCues } from "../sound/storyCues";
import { useStoryCues } from "../sound/useStoryCues";
import { STOCK_REST_MS, STOCK_UNITS, stockStateAt } from "../story/stock";

/** The server's count for the unit on stage, and the two orders that compete for the last one. */
export function StockHud({ copy }: { copy: Copy }): ReactElement {
  const ref = useRef<HTMLDivElement>(null);
  const ms = useStoryMs(ref, STOCK_REST_MS);
  useStoryCues(ref, ms, stockStateAt, stockCues);
  const state = stockStateAt(ms);
  const c = copy.stock;
  const served = state.second === "done";
  return (
    <div className="hud hud--stock glass" ref={ref}>
      <div className="hud-row">
        <span className="hud-title">{c.product}</span>
        <span className="count" data-empty={state.onShelf === 0 ? "" : undefined}>
          {state.onShelf === 0 ? c.soldOut : c.left(state.onShelf)}
        </span>
      </div>
      <p className="pips" aria-hidden="true">
        {Array.from({ length: STOCK_UNITS }, (_, i) => (
          <i key={i} data-on={i < state.onShelf ? "" : undefined} />
        ))}
      </p>
      <ul className="lines" data-show={state.first !== "wait" ? "" : undefined}>
        <StatusLine status={state.first} label={copy.status[state.first]}>
          {c.first}
        </StatusLine>
        <StatusLine status={state.second} label={copy.status[state.second]}>
          {served ? c.secondServed : c.secondHold}
        </StatusLine>
      </ul>
    </div>
  );
}
