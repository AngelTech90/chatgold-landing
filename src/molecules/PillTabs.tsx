import { useRef, type KeyboardEvent, type ReactElement } from "react";
import type { Tone } from "../content";

export interface TabItem {
  id: string;
  label: string;
  tone?: Tone;
}

interface Props {
  /** Accessible name of the set. */
  label: string;
  /** Prefix for tab and panel ids: tab is `${base}-tab-${id}`, panel `${base}-panel-${id}`. */
  base: string;
  items: readonly TabItem[];
  active: string;
  onPick: (id: string) => void;
}

/** A row of pill tabs with arrow-key movement. The panel is rendered by the caller. */
export function PillTabs({ label, base, items, active, onPick }: Props): ReactElement {
  const list = useRef<HTMLDivElement>(null);
  const onKey = (ev: KeyboardEvent): void => {
    const move = ev.key === "ArrowRight" || ev.key === "ArrowDown" ? 1 : ev.key === "ArrowLeft" || ev.key === "ArrowUp" ? -1 : 0;
    if (!move) return;
    ev.preventDefault();
    const at = items.findIndex((item) => item.id === active);
    const next = items[(at + move + items.length) % items.length];
    if (!next) return;
    onPick(next.id);
    list.current?.querySelector<HTMLElement>(`#${base}-tab-${next.id}`)?.focus();
  };
  return (
    <div className="tabs" role="tablist" aria-label={label} ref={list} onKeyDown={onKey}>
      {items.map((item) => {
        const on = item.id === active;
        return (
          <button
            key={item.id}
            type="button"
            role="tab"
            id={`${base}-tab-${item.id}`}
            className="tab"
            data-tone={item.tone}
            aria-selected={on}
            aria-controls={`${base}-panel-${item.id}`}
            tabIndex={on ? 0 : -1}
            onClick={() => onPick(item.id)}
          >
            {item.tone ? <span className="tab-dot" aria-hidden="true" /> : null}
            {item.label}
          </button>
        );
      })}
    </div>
  );
}
