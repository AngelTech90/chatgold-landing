import type { ReactElement, ReactNode } from "react";
import { FlashiPoster } from "../atoms/FlashiPoster";
import type { Expression } from "../scene/flashi/expressions";
import { playCue } from "../sound/engine";
import type { ViewName } from "../scene/views";

interface Props {
  scene: ViewName;
  /** Description of what the 3D shows, for screen readers. */
  label: string;
  /** Name of the tap action (Flashi hops when the stage is tapped). */
  tap: string;
  poster: Expression;
  /** What the visitor picked in the section's controls; the scene reads it every frame. */
  pick?: string;
  /** No caption card under this stage, so it needs no room for one. */
  bare?: boolean;
  /** Extra work when the stage is tapped (the plans carousel turns). */
  onTap?: () => void;
  children?: ReactNode;
}

/**
 * A 3D stage. The kit finds it by `data-scene`, draws behind it and marks it `data-live`.
 * Until then (or forever, without WebGL or with reduced motion) the poster and glow show.
 */
export function Stage({ scene, label, tap, poster, pick, bare, onTap, children }: Props): ReactElement {
  return (
    <div className={bare ? "stage stage--bare" : "stage"} data-scene={scene} data-pick={pick}>
      <span className="stage-glow" aria-hidden="true" />
      <FlashiPoster expression={poster} />
      <p className="sr-only">{label}</p>
      <button type="button" className="stage-tap" aria-label={tap} onClick={() => (onTap ? onTap() : playCue("tap"))} />
      {children}
    </div>
  );
}
