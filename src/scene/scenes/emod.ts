import { Group, MeshStandardMaterial, Vector3 } from "three";
import { FEATURE_AT } from "../../story/features";
import { emblem, halo, pedestal, type Emblem } from "../props/bits";
import { buildEmodLogo } from "../props/emodLogo";
import { presentPose } from "../rig/gestures";
import { ease, mixPose } from "../rig/pose";
import { defineScene } from "./base";

// The associate brand, presented like a product: eMOD Motos' mark as a polished emblem on a
// lit turntable, with the four moments of its order path (video, chat, payment, dispatch)
// circling it. Flashi presents it.

const CENTRE = new Vector3(0.6, 0, 0);
const MARKS: readonly Emblem[] = ["film", "bubble", "coin", "moto"];
const ORBIT = 1.05;

export const emodScene = defineScene({ width: 4.1, height: 2.8, target: new Vector3(0.05, 1.15, 0) }, ({ env, scene, flashi }) => {
  const { palette } = env;
  const base = pedestal(env, 0.62, 0.3);
  base.position.copy(CENTRE);
  const chrome = new MeshStandardMaterial({
    color: palette.light ? 0x111a22 : 0xffffff,
    emissive: palette.light ? 0x000000 : 0xffffff,
    emissiveIntensity: 0.5,
    metalness: 0.2,
    roughness: 0.3,
  });
  const logo = buildEmodLogo(chrome, 1.5);
  logo.position.set(CENTRE.x, 1.16, CENTRE.z);
  const aura = halo(0.98, palette.accent, 0.012);
  aura.position.set(CENTRE.x, 1.16, CENTRE.z - 0.12);
  const track = halo(ORBIT, palette.steel, 0.006);
  track.rotation.x = Math.PI / 2;
  track.position.set(CENTRE.x, 0.5, CENTRE.z);
  const steps = MARKS.map((kind) => {
    const node = new Group();
    const mark = emblem(kind, palette.accent, env);
    const ring = halo(0.2, palette.ok, 0.008);
    node.add(mark, ring);
    return { node, ring };
  });
  scene.add(base, logo, aura, track, ...steps.map((s) => s.node));
  const gaze = new Vector3();

  return ({ frame, sec, pose }) => {
    const s = FEATURE_AT.emod(frame.ms);
    flashi.place(-1.4, 0.5, 0.5, frame.dt);
    Object.assign(pose, mixPose(pose, presentPose(sec, "L"), 1));
    // A slow swing, never edge-on, so the mark stays readable.
    logo.rotation.y = 0.55 * Math.sin(sec * 0.55);
    logo.position.y = 1.16 + 0.03 * Math.sin(sec * 1.1);
    aura.rotation.z = sec * 0.25;
    aura.scale.setScalar(1 + 0.03 * Math.sin(sec * 2.2));
    steps.forEach(({ node, ring }, i) => {
      const a = sec * 0.35 + (i / steps.length) * Math.PI * 2;
      node.position.set(CENTRE.x + Math.sin(a) * ORBIT, 0.5 + 0.06 * Math.sin(sec * 1.3 + i), CENTRE.z + Math.cos(a) * ORBIT);
      const now = s.phase === "run" && i === s.step;
      const lit = i < s.done || now;
      node.scale.setScalar(now ? 1 + 0.35 * ease(s.t * 4) : lit ? 1 : 0.8);
      ring.visible = lit;
      ring.rotation.set(sec * 1.2, sec * 0.8 + i, 0);
    });
    flashi.reachFor("L", logo.position, 0.55);
    flashi.look(gaze.copy(logo.position).lerp(new Vector3(0, 1.4, 4), 0.5));
    flashi.face(s.phase === "hold" ? "vendio" : "feliz");
    flashi.glow(s.done / steps.length);
  };
});
