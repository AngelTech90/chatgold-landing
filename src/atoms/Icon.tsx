import type { ReactElement } from "react";

export type IconName = "check" | "flag" | "clock" | "sun" | "moon" | "mic" | "pin" | "store" | "box" | "speaker" | "mute" | "lock" | "note" | "left" | "right";

const PATHS: Record<IconName, string> = {
  check: "M5 12.5l4.5 4.5L19 7.5",
  flag: "M12 7.5v6M12 16.6v.1",
  clock: "M12 7v5l3 2M12 3.5a8.5 8.5 0 100 17 8.5 8.5 0 000-17z",
  sun: "M12 8a4 4 0 100 8 4 4 0 000-8zM12 2.5v2M12 19.5v2M2.5 12h2M19.5 12h2M5.3 5.3l1.4 1.4M17.3 17.3l1.4 1.4M5.3 18.7l1.4-1.4M17.3 6.7l1.4-1.4",
  moon: "M20 14.5A8 8 0 019.5 4a8 8 0 1010.5 10.5z",
  mic: "M12 4a3 3 0 00-3 3v5a3 3 0 006 0V7a3 3 0 00-3-3zM6 11.5a6 6 0 0012 0M12 17.5V21",
  pin: "M12 21s-6.5-5.6-6.5-10.5a6.5 6.5 0 1113 0C18.5 15.4 12 21 12 21zM12 8.2a2.3 2.3 0 100 4.6 2.3 2.3 0 000-4.6z",
  store: "M4 10h16l-1.2-5H5.2L4 10zM5.5 10v9h13v-9M10 19v-5h4v5",
  speaker: "M4 9.5v5h3.5L12 18.5v-13L7.5 9.5H4zM15.5 9a4.2 4.2 0 010 6M18 6.5a7.8 7.8 0 010 11",
  mute: "M4 9.5v5h3.5L12 18.5v-13L7.5 9.5H4zM16 9.5l5 5M21 9.5l-5 5",
  note: "M9.5 17.5V6l9-2v11.5M9.5 17.5a2.5 2.5 0 11-5 0 2.5 2.5 0 015 0zM18.5 15.5a2.5 2.5 0 11-5 0 2.5 2.5 0 015 0z",
  left: "M14.5 5.5L8 12l6.5 6.5",
  right: "M9.5 5.5L16 12l-6.5 6.5",
  lock: "M7 10.5V8a5 5 0 0110 0v2.5M5.5 10.5h13v9h-13v-9zM12 14v2.5",
  box: "M3.5 8L12 3.5 20.5 8v8L12 20.5 3.5 16V8zM3.5 8l8.5 4.5L20.5 8M12 12.5v8",
};

/** The landing's only icon source: stroked 24px glyphs that inherit the text colour. */
export function Icon({ name }: { name: IconName }): ReactElement {
  return (
    <svg className="icon" viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
      <path d={PATHS[name]} />
    </svg>
  );
}
