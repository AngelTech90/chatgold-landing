import type { PerspectiveCamera, Scene, Vector3 } from "three";
import type { Budget } from "./settings";
import type { Palette } from "./theme";

export interface SceneEnv {
  palette: Palette;
  budget: Budget;
}

export interface Frame {
  /** Shared clock, milliseconds. */
  ms: number;
  /** What the visitor picked in the section's own controls (the stage's `data-pick`), or "". */
  pick: string;
  /** Seconds since this view's previous frame (clamped). */
  dt: number;
  /** Stage width / height. */
  aspect: number;
  /** Pointer inside the stage, -1..1 on both axes; `active` when it moved recently. */
  pointer: { x: number; y: number; active: boolean };
}

export interface SceneView {
  readonly scene: Scene;
  readonly camera: PerspectiveCamera;
  update(frame: Frame): void;
  /** The visitor tapped the stage. */
  poke?(): void;
  /** Named world points the kit projects to CSS variables on the stage (--name-x, --name-y). */
  anchors?(): Record<string, Vector3>;
  dispose(): void;
}

export type SceneFactory = (env: SceneEnv) => SceneView;
