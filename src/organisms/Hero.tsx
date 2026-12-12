import type { ReactElement } from "react";
import type { Copy } from "../content";
import { AuthActions } from "../molecules/AuthActions";
import { HeroHud } from "../molecules/HeroHud";
import { SoundSwitch } from "../molecules/SoundSwitch";
import { Stage } from "./Stage";

interface Props {
  copy: Copy;
  sound: boolean;
  music: boolean;
  onSound: (on: boolean) => void;
  onMusic: (on: boolean) => void;
}

/** Main section: Flashi's lap on one side, the three promises as the headline on the other. */
export function Hero({ copy, sound, music, onSound, onMusic }: Props): ReactElement {
  return (
    <section className="section hero" id="inicio">
      <div className="container split split--stage-first">
        <Stage scene="main" label={copy.hero.stage} tap={copy.hero.tap} poster="vendio">
          <HeroHud copy={copy} />
        </Stage>
        <div className="copy">
          <h1 className="hero-title" data-reveal>
            {copy.hero.title.map((line, i) => (
              <span key={i} className="hero-line">
                {line}{" "}
              </span>
            ))}
          </h1>
          <p className="lead" data-reveal>
            {copy.hero.lead}
          </p>
          <div className="hero-actions" data-reveal>
            <AuthActions copy={copy} size="lg" />
            <div className="hero-sound">
              <SoundSwitch
                on={sound}
                labelOn={copy.header.soundOn}
                labelOff={copy.header.soundOff}
                onChange={onSound}
                text={sound ? copy.hero.sound.on : copy.hero.sound.off}
              />
              <SoundSwitch
                on={music}
                labelOn={copy.hero.music.off}
                labelOff={copy.hero.music.on}
                onChange={onMusic}
                text={music ? copy.hero.music.on : copy.hero.music.off}
                icons={["note", "note"]}
              />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
