import type { ReactElement } from "react";
import type { Copy } from "../content";

/**
 * A sample exchange with Flashi, the assistant inside the app. Static on purpose: it is an
 * illustration of the in-app chat, not a working one, and the confirm chip is not a button.
 */
export function FlashiChat({ copy }: { copy: Copy }): ReactElement {
  const c = copy.flashi.chat;
  return (
    <figure className="flashi-chat glass" aria-label={c.label}>
      <figcaption className="flashi-head">
        <span className="flashi-avatar" aria-hidden="true" />
        <span>
          <b className="flashi-name">{c.name}</b>
          <span className="flashi-role">{c.role}</span>
        </span>
      </figcaption>
      <ul className="flashi-thread">
        {c.thread.map((line, i) => (
          <li key={i} className={`msg msg--${line.from === "you" ? "out" : "in"}`} data-show="">
            {line.text}
          </li>
        ))}
      </ul>
      <span className="flashi-confirm">{c.confirm}</span>
    </figure>
  );
}
