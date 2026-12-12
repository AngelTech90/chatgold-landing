import type { ReactElement, ReactNode } from "react";
import type { LineStatus } from "../story/timeline";
import { Icon } from "./Icon";

interface Props {
  status: LineStatus;
  /** Screen-reader word for the status. */
  label: string;
  children: ReactNode;
}

/** One caption line of a stage: waiting, loading dots, confirmed check, or amber flag. */
export function StatusLine({ status, label, children }: Props): ReactElement {
  return (
    <li className="line" data-status={status}>
      <span className="line-mark" aria-hidden="true">
        {status === "done" ? <Icon name="check" /> : status === "flag" ? <Icon name="flag" /> : status === "dots" ? <span className="dots"><i /><i /><i /></span> : null}
      </span>
      <span className="line-text">{children}</span>
      <span className="sr-only">{label}</span>
    </li>
  );
}
