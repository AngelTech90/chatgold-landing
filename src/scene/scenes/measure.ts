import { Vector3 } from "three";
import { Flashi } from "../flashi/actor";
import { disposeTree, makeStage } from "../props/common";
import { buildMetaAtom } from "../props/metaAtom";
import { idlePose } from "../rig/gestures";
import type { SceneFactory } from "../types";
import { Poke } from "./shared";

// Measure: the Meta atom connects its chart spheres one laser at a time while Flashi, face
// switched to the chart screen, points his left tweezer at whichever one is linking.

const ATOM = new Vector3(0.62, 1.32, 0);

export const measureScene: SceneFactory = (env) => {
  const stage = makeStage(env, { width: 3.6, height: 2.55, target: new Vector3(0.05, 1.05, 0) });
  const flashi = new Flashi(env);
  const poke = new Poke();
  const atom = buildMetaAtom(env);
  atom.group.position.copy(ATOM);
  stage.scene.add(flashi.group, atom.group);
  const focus = new Vector3();
  const gaze = new Vector3();
  const total = env.palette.chart.length;

  return {
    scene: stage.scene,
    camera: stage.camera,
    poke: () => poke.hit(performance.now()),
    update(frame) {
      stage.fit(frame.aspect);
      const sec = frame.ms / 1000;
      atom.update(sec);
      atom.focus(focus).add(ATOM);
      const all = atom.linked() === total;
      const busy = atom.linked() > 0 && !all;
      flashi.place(-1.05, 0.35, 0.22, frame.dt);
      const pose = idlePose(sec);
      pose.gripL = 0.1;
      if (all) pose.lift = 0.03 * Math.abs(Math.sin(sec * 6));
      flashi.reachFor("L", focus, busy ? 0.92 : 0);
      // Half toward the chart he is pointing at, half toward the visitor, so the face stays readable.
      flashi.look(gaze.copy(busy ? focus : ATOM).lerp(stage.camera.position, 0.4));
      flashi.face(poke.active(performance.now()) || all ? "feliz" : "pantalla");
      flashi.glow(atom.linked() / total);
      flashi.apply(poke.blend(pose, performance.now()), frame.ms, frame.dt);
    },
    dispose() {
      flashi.dispose();
      disposeTree(stage.scene);
    },
  };
};
