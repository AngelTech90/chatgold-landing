import { useState, type ReactElement } from "react";
import { StatePill } from "../atoms/StatePill";
import { SECTIONS } from "../config";
import type { Copy, Tone } from "../content";
import { PillTabs } from "../molecules/PillTabs";
import type { CueName } from "../sound/cues";
import { playCue } from "../sound/engine";
import { Stage } from "./Stage";

const BASE = "verdict";
/** Each kind of answer has its own sound, the same one the bank stage uses. */
const TONE_CUE: Record<Tone, CueName> = { ok: "paid", hold: "hold", warn: "flag" };

/** The eight answers of the bank check: pick one and the stage acts out how it ends. */
export function VerdictExplorer({ copy }: { copy: Copy }): ReactElement {
  const v = copy.verdicts;
  const [active, setActive] = useState(v.cases[0]?.id ?? "");
  const current = v.cases.find((c) => c.id === active) ?? v.cases[0];
  const pick = (id: string): void => {
    setActive(id);
    const tone = v.cases.find((c) => c.id === id)?.tone;
    // The bank is searched first; the answer sounds when the stage shows it.
    playCue("bank");
    if (tone) playCue(TONE_CUE[tone], 0, 900);
  };
  return (
    <section className="section section--flow" id={SECTIONS.verdicts}>
      <div className="container stack">
        <h2 className="title" data-reveal>
          {v.title}
        </h2>
        <p className="lead" data-reveal>
          {v.lead}
        </p>
        <div className="duo">
          <div className="explorer glass" data-reveal>
            <PillTabs label={v.pick} base={BASE} items={v.cases.map((c) => ({ id: c.id, label: c.tab, tone: c.tone }))} active={active} onPick={pick} />
            {v.cases.map((c) => (
              <div key={c.id} className="panel" role="tabpanel" id={`${BASE}-panel-${c.id}`} aria-labelledby={`${BASE}-tab-${c.id}`} hidden={c.id !== active}>
                <StatePill tone={c.tone}>{v.tones[c.tone]}</StatePill>
                <dl className="rows">
                  <div className="row">
                    <dt>{v.rows.bank}</dt>
                    <dd>{c.bank}</dd>
                  </div>
                  <div className="row">
                    <dt>{v.rows.system}</dt>
                    <dd>{c.system}</dd>
                  </div>
                  <div className="row">
                    <dt>{v.rows.you}</dt>
                    <dd>{c.you}</dd>
                  </div>
                </dl>
              </div>
            ))}
          </div>
          <Stage scene="verdict" label={v.stage} tap={copy.hero.tap} poster="pensando" pick={`${current?.id ?? ""}|${current?.tone ?? "ok"}`} bare />
        </div>
      </div>
    </section>
  );
}
