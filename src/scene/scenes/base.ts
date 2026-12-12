import { Vector3, type Scene } from "three";
import { Flashi } from "../flashi/actor";
import { disposeTree, makeStage, type Stage, type StageOptions } from "../props/common";
import { idlePose } from "../rig/gestures";
import type { Pose } from "../rig/pose";
import type { Frame, SceneEnv, SceneFactory } from "../types";
import { Poke, visitor } from "./shared";

// The frame every feature stage shares: a stage, Flashi, the tap reaction, and the order of
// work each frame (set defaults, let the scene decide, apply the pose, move what he holds).

export interface Cast {
  env: SceneEnv;
  stage: Stage;
  scene: Scene;
  flashi: Flashi;
  /** The visitor's position for this frame (follows the pointer); refreshed before each beat. */
  eye: Vector3;
  /** True while Flashi is reacting to a tap. */
  poked(): boolean;
}

export interface Beat {
  frame: Frame;
  /** Shared clock in seconds. */
  sec: number;
  /** Starts as the idle pose; the scene replaces or edits it. */
  pose: Pose;
}

/** Runs each frame; may return work to do after Flashi's pose is applied (things in his hands). */
export type Direct = (beat: Beat) => void | (() => void);

export function defineScene(options: StageOptions, setup: (cast: Cast) => Direct): SceneFactory {
  return (env) => {
    const stage = makeStage(env, options);
    const flashi = new Flashi(env);
    const poke = new Poke();
    stage.scene.add(flashi.group);
    const cast: Cast = { env, stage, scene: stage.scene, flashi, eye: new Vector3(), poked: () => poke.active(performance.now()) };
    const direct = setup(cast);
    return {
      scene: stage.scene,
      camera: stage.camera,
      poke: () => poke.hit(performance.now()),
      update(frame) {
        stage.fit(frame.aspect);
        const sec = frame.ms / 1000;
        const beat: Beat = { frame, sec, pose: idlePose(sec) };
        flashi.face("idle");
        flashi.glow(0.2);
        flashi.look(visitor(stage.camera, frame.pointer, cast.eye));
        const after = direct(beat);
        if (cast.poked()) flashi.face("feliz");
        flashi.apply(poke.blend(beat.pose, performance.now()), frame.ms, frame.dt);
        if (after) after();
      },
      dispose() {
        flashi.dispose();
        disposeTree(stage.scene);
      },
    };
  };
}
