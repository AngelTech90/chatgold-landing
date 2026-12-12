import type { ReactElement, ReactNode } from "react";
import type { Tone } from "../content";
import { Icon } from "./Icon";

const ICON = { ok: "check", hold: "clock", warn: "flag" } as const;

/** A state in words plus an icon, so colour is never the only signal. */
export function StatePill({ tone, children }: { tone: Tone; children: ReactNode }): ReactElement {
  return (
    <span className="state" data-tone={tone}>
      <Icon name={ICON[tone]} />
      {children}
    </span>
  );
}
