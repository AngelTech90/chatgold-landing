import { useCallback, useEffect, useState, type ReactElement } from "react";
import { STORAGE } from "./config";
import { COPY, pickLang, type Lang } from "./content";
import type { Theme } from "./molecules/ThemeSwitch";
import { LandingPage } from "./pages/LandingPage";
import { armSound, playCue, setSound } from "./sound/engine";
import { setMusic, startMusic } from "./sound/music";

const THEME_COLOR: Record<Theme, string> = { dark: "#0f1419", light: "#f2f5ee" };

function read(key: string): string | null {
  try {
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
}

function write(key: string, value: string): void {
  try {
    window.localStorage.setItem(key, value);
  } catch {
    // Storage can be unavailable (private mode, sandboxed frame): the choice lasts the visit.
  }
}

/**
 * Language, theme, sound and music. The server render is Spanish and dark; the client then
 * applies the saved choices. Sound and music are on unless the visitor turned them off, but
 * browsers only let audio start after a gesture, so they begin with the first tap or key.
 */
export function App({ initialLang = "es" }: { initialLang?: Lang }): ReactElement {
  const [lang, setLang] = useState<Lang>(initialLang);
  const [theme, setTheme] = useState<Theme>("dark");
  const [sound, setSoundOn] = useState(true);
  const [music, setMusicOn] = useState(true);

  useEffect(() => {
    setLang(pickLang(read(STORAGE.lang), navigator.languages?.[0] ?? navigator.language));
    if (read(STORAGE.theme) === "light") setTheme("light");
    const wantsMusic = read(STORAGE.music) !== "off";
    setMusicOn(wantsMusic);
    setMusic(wantsMusic);
    startMusic();
    if (read(STORAGE.sound) === "off") {
      setSoundOn(false);
      return;
    }
    return armSound();
  }, []);

  useEffect(() => {
    document.documentElement.lang = lang;
    document.title = COPY[lang].meta.title;
  }, [lang]);

  useEffect(() => {
    if (theme === "light") document.documentElement.dataset.theme = "light";
    else delete document.documentElement.dataset.theme;
    document.querySelector('meta[name="theme-color"]')?.setAttribute("content", THEME_COLOR[theme]);
  }, [theme]);

  const onLang = useCallback((next: Lang) => {
    playCue("tick");
    setLang(next);
    write(STORAGE.lang, next);
  }, []);
  const onTheme = useCallback((next: Theme) => {
    playCue("tick");
    setTheme(next);
    write(STORAGE.theme, next);
  }, []);
  const onSound = useCallback((next: boolean) => {
    // Called from the toggle's click, which is the gesture browsers require to start audio.
    const now = setSound(next);
    setSoundOn(now);
    write(STORAGE.sound, now ? "on" : "off");
  }, []);

  const onMusic = useCallback((next: boolean) => {
    playCue("tick");
    setMusic(next);
    setMusicOn(next);
    write(STORAGE.music, next ? "on" : "off");
  }, []);

  return (
    <LandingPage
      copy={COPY[lang]}
      lang={lang}
      theme={theme}
      sound={sound}
      music={music}
      onLang={onLang}
      onTheme={onTheme}
      onSound={onSound}
      onMusic={onMusic}
    />
  );
}
