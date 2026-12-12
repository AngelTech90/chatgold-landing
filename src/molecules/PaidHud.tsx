import { useRef, type ReactElement } from "react";
import { StatusLine } from "../atoms/StatusLine";
import type { Copy } from "../content";
import { useStoryMs } from "../loop/useStoryMs";
import { paidCues } from "../sound/storyCues";
import { useStoryCues } from "../sound/useStoryCues";
import { PAID_REST_MS, paidStateAt } from "../story/paid";

/** What was read on the receipt and what the bank answered. */
export function PaidHud({ copy }: { copy: Copy }): ReactElement {
  const ref = useRef<HTMLDivElement>(null);
  const ms = useStoryMs(ref, PAID_REST_MS);
  useStoryCues(ref, ms, paidStateAt, paidCues);
  const state = paidStateAt(ms);
  const c = copy.paid;
  const verdict = state.settled ? c.verdicts[state.outcome] : c.verdicts.pending;
  return (
    <div className="hud hud--paid glass" ref={ref} data-outcome={state.settled ? state.outcome : undefined}>
      <div className="hud-row">
        <span className="hud-title">{c.method}</span>
        <span className="receipt-data" data-show={state.read === "done" ? "" : undefined}>
          {c.reference} <b>{c.amount}</b>
        </span>
      </div>
      <ul className="lines" data-show="">
        <StatusLine status={state.read} label={copy.status[state.read]}>
          {c.read}
        </StatusLine>
        <StatusLine status={state.bank} label={copy.status[state.bank]}>
          {c.bank}
        </StatusLine>
        <StatusLine status={state.verdict} label={copy.status[state.verdict]}>
          {verdict}
        </StatusLine>
      </ul>
      <p className="hud-note">{c.rate}</p>
    </div>
  );
}
