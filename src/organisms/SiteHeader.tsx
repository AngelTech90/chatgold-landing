import type { ReactElement } from "react";
import { ButtonLink } from "../atoms/ButtonLink";
import { Logo } from "../atoms/Logo";
import { LINKS } from "../config";
import type { Copy, Lang } from "../content";
import { HeaderNav } from "../molecules/HeaderNav";
import { LanguageSwitch } from "../molecules/LanguageSwitch";
import { SoundSwitch } from "../molecules/SoundSwitch";
import { ThemeSwitch, type Theme } from "../molecules/ThemeSwitch";

export interface Prefs {
  lang: Lang;
  theme: Theme;
  sound: boolean;
  music: boolean;
  onLang: (lang: Lang) => void;
  onTheme: (theme: Theme) => void;
  onSound: (on: boolean) => void;
  onMusic: (on: boolean) => void;
}

export function SiteHeader({ copy, prefs }: { copy: Copy; prefs: Prefs }): ReactElement {
  const h = copy.header;
  return (
    <header className="site-header">
      <div className="site-header-bar glass">
        <Logo label={h.home} />
        <HeaderNav copy={copy} />
        <div className="site-header-actions">
          <LanguageSwitch lang={prefs.lang} label={h.language} onChange={prefs.onLang} />
          <SoundSwitch on={prefs.sound} labelOn={h.soundOn} labelOff={h.soundOff} onChange={prefs.onSound} />
          <span className="site-header-theme">
            <ThemeSwitch theme={prefs.theme} toLight={h.toLight} toDark={h.toDark} onChange={prefs.onTheme} />
          </span>
          <span className="site-header-signin">
            <ButtonLink href={LINKS.signIn} variant="ghost">
              {h.signIn}
            </ButtonLink>
          </span>
          <ButtonLink href={LINKS.signUp}>{h.signUp}</ButtonLink>
        </div>
      </div>
    </header>
  );
}
