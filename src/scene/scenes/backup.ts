import { Vector3 } from "three";
import { FEATURE_AT } from "../../story/features";
import { emblem, halo, pedestal } from "../props/bits";
import { arc } from "../props/common";
import { bell, ease } from "../rig/pose";
import { defineScene } from "./base";

// Backups: a copy of the data lifts off the stack, a padlock closes on it (encrypted before
// it leaves), it flies up into the cloud, and a restored copy comes down to the test bench:
// a backup that was never restored does not count.

const STACK = new Vector3(-0.2, 0.62, 0.2);
const STAGING = new Vector3(0.2, 1.4, 0.3);
const CLOUD = new Vector3(1.05, 1.95, -0.2);
const BENCH = new Vector3(1.2, 0.34, 0.45);

export const backupScene = defineScene({ width: 3.6, height: 2.6, target: new Vector3(0.1, 1.08, 0) }, ({ env, scene, flashi }) => {
  const { palette } = env;
  const base = pedestal(env, 0.36, 0.22);
  base.position.set(STACK.x, 0, STACK.z);
  const stack = emblem("db", palette.steel, env);
  stack.scale.setScalar(3);
  stack.position.copy(STACK);
  const cloud = emblem("cloud", palette.light ? 0x8fa3b8 : 0xdfe6ee, env);
  cloud.scale.setScalar(3.6);
  cloud.position.copy(CLOUD);
  const bench = pedestal(env, 0.26, 0.3, palette.ok);
  bench.position.set(BENCH.x, 0, BENCH.z);
  const copy = emblem("db", palette.accent, env);
  const padlock = emblem("lock", palette.gold, env);
  const restored = emblem("db", palette.accent, env);
  const check = halo(0.3, palette.ok, 0.012);
  check.rotation.x = Math.PI / 2;
  scene.add(base, stack, cloud, bench, copy, padlock, restored, check);
  const benchTop = new Vector3(BENCH.x, BENCH.y + 0.14, BENCH.z);

  return ({ frame, sec }) => {
    const s = FEATURE_AT.backup(frame.ms);
    flashi.place(-1.2, 0.4, 0.4, frame.dt);
    const run = s.phase === "run";
    cloud.position.y = CLOUD.y + 0.05 * Math.sin(sec * 0.9);
    cloud.scale.setScalar(3.6 * (run && s.step === 2 && s.t > 0.8 ? 1 + 0.12 * bell((s.t - 0.8) / 0.2, 0.4) : 1));
    stack.rotation.y = sec * 0.3;

    // 0 copy, 1 encrypt, 2 upload.
    copy.visible = run && s.step <= 2;
    padlock.visible = run && (s.step === 1 || s.step === 2);
    if (run && s.step === 0) {
      copy.position.lerpVectors(STACK, STAGING, ease(s.t / 0.8));
      copy.scale.setScalar(0.6 + 1.0 * ease(s.t / 0.8));
      flashi.reachFor("R", STACK, 1 - ease(s.t / 0.5));
    }
    if (run && s.step === 1) {
      copy.position.copy(STAGING);
      copy.scale.setScalar(1.6);
      const clamp = ease(s.t / 0.55);
      padlock.position.set(STAGING.x, STAGING.y + 0.75 * (1 - clamp), STAGING.z + 0.2);
      padlock.scale.setScalar(1.2 + 0.4 * bell((s.t - 0.55) / 0.45, 0.3));
      flashi.reachFor("L", padlock.position, 0.9);
    }
    if (run && s.step === 2) {
      const fly = ease(s.t / 0.85);
      arc(STAGING, CLOUD, fly, 0.25, copy.position);
      copy.scale.setScalar(1.6 * (1 - 0.85 * fly));
      padlock.position.copy(copy.position).setZ(copy.position.z + 0.2);
      padlock.scale.setScalar(1.2 * (1 - 0.85 * fly));
    }
    copy.rotation.y = sec * 1.2;

    // 3 restore test: a copy comes back down and is checked.
    const back = run && s.step === 3 ? ease(s.t / 0.7) : s.phase === "hold" ? 1 : 0;
    restored.visible = back > 0;
    arc(CLOUD, benchTop, back, -0.2, restored.position);
    restored.scale.setScalar(0.4 + 0.9 * back);
    restored.rotation.y = -sec * 0.8;
    check.visible = (run && s.step === 3 && s.t > 0.7) || s.phase === "hold";
    check.position.copy(benchTop).setY(benchTop.y - 0.1);
    check.scale.setScalar(run ? 1 + 0.6 * bell((s.t - 0.7) / 0.3, 0.3) : 1);

    flashi.glow(s.done / 4);
    if (run) flashi.look(s.step === 3 ? restored.position : copy.position);
    if (s.phase === "hold") {
      flashi.face("feliz");
      flashi.look(benchTop);
    }
  };
});
