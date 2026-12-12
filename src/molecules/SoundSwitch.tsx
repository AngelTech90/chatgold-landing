import type { ReactElement } from "react";
import { Icon, type IconName } from "../atoms/Icon";

interface Props {
  on: boolean;
  /** Accessible names of the action: turn on, mute. */
  labelOn: string;
  labelOff: string;
  onChange: (on: boolean) => void;
  /** Visible words beside the icon (the hero's version). Without it, a round chip. */
  text?: string;
  /** Icons for on and off (speaker and muted speaker unless told otherwise). */
  icons?: readonly [IconName, IconName];
}

/** A sound or music switch: a round chip in the header, a pill with words in the hero. */
export function SoundSwitch({ on, labelOn, labelOff, onChange, text, icons = ["speaker", "mute"] }: Props): ReactElement {
  return (
    <button
      type="button"
      className={text ? "sound-pill" : "chip"}
      aria-pressed={on}
      aria-label={text ? undefined : on ? labelOff : labelOn}
      title={on ? labelOff : labelOn}
      onClick={() => onChange(!on)}
    >
      <Icon name={on ? icons[0] : icons[1]} />
      {text ? <span>{text}</span> : null}
    </button>
  );
}
