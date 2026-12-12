import type { ReactElement } from "react";
import { AuthorCredit } from "../atoms/AuthorCredit";
import { LINKS } from "../config";
import type { Copy } from "../content";

/** Links to sign in/up and the three legal pages, plus the pinned author credit. */
export function SiteFooter({ copy }: { copy: Copy }): ReactElement {
  const f = copy.footer;
  return (
    <footer className="site-footer">
      <div className="container site-footer-row">
        <nav className="site-footer-links">
          <a href={LINKS.signUp}>{copy.header.signUp}</a>
          <a href={LINKS.signIn}>{copy.header.signIn}</a>
          <a href={LINKS.privacy}>{f.privacy}</a>
          <a href={LINKS.terms}>{f.terms}</a>
          <a href={LINKS.dataDeletion}>{f.dataDeletion}</a>
        </nav>
        <AuthorCredit />
      </div>
    </footer>
  );
}
