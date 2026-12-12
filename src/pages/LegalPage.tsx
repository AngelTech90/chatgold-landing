import { AuthorCredit } from "../atoms/AuthorCredit";
import { Logo } from "../atoms/Logo";
import type { LegalPage as Page, LegalText } from "../legal";

function Text({ text, level }: { text: LegalText; level: "h1" | "h2" }) {
  const Title = level;
  return (
    <>
      {level === "h1" ? <Title>{text.title}</Title> : <Title id="en">{text.title}</Title>}
      {text.sections.map((s) => (
        <section key={s.heading}>
          <h3>{s.heading}</h3>
          {s.paragraphs.map((p) => <p key={p}>{p}</p>)}
        </section>
      ))}
    </>
  );
}

/** One legal page (meta-tech-provider S6): static, no script, Spanish first and the English text below it. */
export function LegalPage({ page }: { page: Page }) {
  return (
    <main className="container legal">
      <p><a href="/" aria-label="ChatGoldGPT"><Logo /></a></p>
      <p><a href="#en">English version below</a></p>
      <article lang="es"><Text text={page.es} level="h1" /></article>
      <article lang="en"><Text text={page.en} level="h2" /></article>
      <p><a href="/privacy">Privacidad / Privacy</a> · <a href="/terms">Términos / Terms</a> · <a href="/data-deletion">Eliminación de datos / Data deletion</a></p>
      <AuthorCredit />
    </main>
  );
}
