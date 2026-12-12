import type { ReactElement } from "react";
import { Icon } from "../atoms/Icon";

export type Theme = "dark" | "light";

interface Props {
  theme: Theme;
  toLight: string;
  toDark: string;
  onChange: (theme: Theme) => void;
}

export function ThemeSwitch({ theme, toLight, toDark, onChange }: Props): ReactElement {
  const dark = theme === "dark";
  return (
    <button type="button" className="chip" aria-label={dark ? toLight : toDark} onClick={() => onChange(dark ? "light" : "dark")}>
      <Icon name={dark ? "sun" : "moon"} />
    </button>
  );
}
