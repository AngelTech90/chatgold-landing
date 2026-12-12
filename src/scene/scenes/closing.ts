import { Group, Vector3 } from "three";
import { halo } from "../props/bits";
import { buildCrate } from "../props/stockShelf";
import { cheerPose, wavePose } from "../rig/gestures";
import { bell, mixPose } from "../rig/pose";
import { defineScene } from "./base";
import { makeConfetti } from "./shared";

// The send-off: Flashi waves, the first order floats beside him with its four rings, and
// every few seconds he cheers under a burst of confetti.

const CYCLE_S = 6.5;

export const closingScene = defineScene({ width: 3.2, height: 2.5, target: new Vector3(0.15, 1.02, 0) }, ({ env, scene, flashi }) => {
  const { palette } = env;
  const order = new Group();
  const crate = buildCrate(env);
  crate.scale.setScalar(1.25);
  const rings = [0, 1, 2, 3].map((i) => {
    const ring = halo(0.32 + i * 0.05, palette.accent, 0.007);
    ring.rotation.set(Math.PI / 2 + (i - 1.5) * 0.35, i * 0.8, 0);
    return ring;
  });
  order.add(crate, ...rings);
  const confetti = makeConfetti(env.budget.detail === "high" ? 90 : 48, palette.chart);
  scene.add(order, confetti.points);
  const burst = new Vector3(0.1, 1.2, 0.2);

  return ({ frame, sec, pose }) => {
    const t = (sec % CYCLE_S) / CYCLE_S;
    flashi.place(-0.4, 0.3, 0.15, frame.dt);
    const cheering = t > 0.62 && t < 0.9;
    if (cheering) Object.assign(pose, mixPose(pose, cheerPose((t - 0.62) * CYCLE_S), bell((t - 0.62) / 0.28, 0.15)));
    else if (t < 0.4) Object.assign(pose, mixPose(pose, wavePose(sec), bell(t / 0.4, 0.15)));
    order.position.set(0.95, 1.0 + 0.06 * Math.sin(sec * 1.2), 0.1);
    crate.rotation.y = sec * 0.6;
    rings.forEach((ring, i) => (ring.rotation.z = sec * (0.5 + i * 0.15)));
    confetti.update(cheering ? (t - 0.62) * CYCLE_S : -1, burst);
    flashi.face(cheering ? "vendio" : "feliz");
    flashi.glow(1);
  };
});
