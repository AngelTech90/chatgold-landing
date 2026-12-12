import type { ReactElement } from "react";
import type { Lang } from "../content";

interface Props {
  lang: Lang;
  label: string;
  onChange: (lang: Lang) => void;
}

export function LanguageSwitch({ lang, label, onChange }: Props): ReactElement {
  const next: Lang = lang === "es" ? "en" : "es";
  return (
    <button type="button" className="chip" aria-label={label} onClick={() => onChange(next)}>
      <span className="chip-text" lang={next}>
        {next.toUpperCase()}
      </span>
    </button>
  );
}
