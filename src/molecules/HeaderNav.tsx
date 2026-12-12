import type { ReactElement } from "react";
import { SECTIONS } from "../config";
import type { Copy } from "../content";

/** In-page links for wide screens; phones navigate with the order tracker and by scrolling. */
export function HeaderNav({ copy }: { copy: Copy }): ReactElement {
  const n = copy.header.nav;
  const links: readonly [string, string][] = [
    [SECTIONS.chat, n.how],
    [SECTIONS.studio, n.grow],
    [SECTIONS.verticals, n.business],
    [SECTIONS.plans, n.plans],
    [SECTIONS.faq, n.faq],
  ];
  return (
    <nav className="site-nav" aria-label={copy.header.navLabel}>
      {links.map(([id, label]) => (
        <a key={id} href={`#${id}`}>
          {label}
        </a>
      ))}
    </nav>
  );
}
