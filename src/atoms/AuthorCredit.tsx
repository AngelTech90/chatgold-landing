export const AUTHOR_URL = "https://angeltech90.github.io/portafolio-angel-molina/";

export const AUTHOR_CREDIT = "Created by ANGEL AUGUSTO MOLINA SAYAVERDE";

/** The author credit (landing-corety S6): it keeps the business verified in Meta, so its text and link never change, on every page. */
export function AuthorCredit() {
  return (
    <p className="author-credit footer-credit">
      <a href={AUTHOR_URL} target="_blank" rel="noopener noreferrer">{AUTHOR_CREDIT}</a>
    </p>
  );
}
