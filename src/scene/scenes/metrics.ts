import { Vector3 } from "three";
import { FEATURE_AT } from "../../story/features";
import { seqFill } from "../../story/seq";
import { halo, lit, orb, slab } from "../props/bits";
import { buildChannelAtom } from "../props/channelAtom";
import { arc } from "../props/common";
import { cheerPose } from "../rig/gestures";
import { bell, mixPose } from "../rig/pose";
import { defineScene } from "./base";

// WhatsApp in numbers: messages stream out of the WhatsApp atom into four columns that rise
// as each figure counts up, while Flashi, chart face on, points at the one being counted.

const HEIGHTS = [1.3, 0.92, 0.66, 0.46] as const;
const ATOM = new Vector3(1.5, 2.05, -0.25);

export const metricsScene = defineScene({ width: 3.8, height: 2.6, target: new Vector3(0.2, 1.08, 0.1) }, ({ env, scene, flashi }) => {
  const { palette } = env;
  const atom = buildChannelAtom(env, palette.whatsapp, 0.6);
  atom.group.position.copy(ATOM);
  const bars = HEIGHTS.map((_, i) => {
    const glow = lit(palette.accent, 0.3);
    const bar = slab(0.25, 1, 0.25, glow, 0.04);
    const cap = halo(0.2, palette.accent, 0.01);
    cap.rotation.x = Math.PI / 2;
    bar.position.set(0.22 + i * 0.37, 0, 0.3);
    scene.add(bar, cap);
    return { bar, cap, glow };
  });
  const stream = Array.from({ length: 7 }, () => orb(0.045, lit(palette.whatsapp, 1.2)));
  scene.add(atom.group, ...stream);
  const top = new Vector3();

  return ({ frame, sec, pose }) => {
    const s = FEATURE_AT.metrics(frame.ms);
    flashi.place(-1.0, 0.45, 0.35, frame.dt);
    bars.forEach(({ bar, cap, glow }, i) => {
      const fill = seqFill(s, i);
      const h = Math.max(0.02, HEIGHTS[i]! * fill * fill * (3 - 2 * fill));
      bar.scale.y = h;
      bar.position.y = h / 2;
      cap.position.set(bar.position.x, h + 0.03, bar.position.z);
      cap.visible = fill >= 1;
      cap.rotation.z = sec;
      glow.emissiveIntensity = fill >= 1 ? 1.1 : 0.3 + 0.5 * fill;
    });
    const active = bars[Math.min(s.step, bars.length - 1)]!;
    top.set(active.bar.position.x, active.bar.scale.y + 0.05, active.bar.position.z);
    stream.forEach((dot, i) => {
      dot.visible = s.phase === "run";
      arc(ATOM, top, (sec * 0.9 + i / stream.length) % 1, 0.25, dot.position);
    });
    atom.update(sec, s.phase === "run" ? 0.4 + 0.4 * Math.sin(sec * 9) : 0);
    flashi.face(s.phase === "hold" ? "feliz" : "pantalla");
    flashi.glow(s.done / bars.length);
    if (s.phase === "run") {
      flashi.reachFor("L", top, 0.9);
      flashi.look(top.clone().lerp(new Vector3(0, 1.4, 4), 0.45));
    }
    if (s.phase === "hold") Object.assign(pose, mixPose(pose, cheerPose(s.phaseT * 3), bell(Math.min(1, s.phaseT * 3), 0.15)));
  };
});
