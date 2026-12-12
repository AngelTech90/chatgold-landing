import { Vector3 } from "three";
import { FEATURE_AT } from "../../story/features";
import { emblem, halo, lit, matte, orb, slab } from "../props/bits";
import { arc } from "../props/common";
import { bell, ease } from "../rig/pose";
import { defineScene } from "./base";

// Email on our own server: a campaign rises out of the rack, Flashi brings the seal down on
// it (the signature that gets it into the inbox), and copies land in five inboxes.

const RACK = new Vector3(-0.15, 0, -0.15);
const LETTER = new Vector3(-0.15, 1.42, 0.25);

export const emailScene = defineScene({ width: 3.6, height: 2.6, target: new Vector3(0.1, 1.08, 0) }, ({ env, scene, flashi }) => {
  const { palette } = env;
  const leds = [0, 1, 2].map((i) => {
    const unit = slab(0.62, 0.2, 0.46, matte(palette.steelDark, 0.5), 0.04);
    unit.position.set(RACK.x, 0.11 + i * 0.22, RACK.z);
    const led = lit(palette.accent, 1);
    for (const x of [-0.2, -0.12]) {
      const dot = orb(0.022, led);
      dot.position.set(x, 0, 0.235);
      unit.add(dot);
    }
    const vent = slab(0.22, 0.05, 0.01, matte(palette.steel, 0.4), 0.01);
    vent.position.set(0.14, 0, 0.235);
    unit.add(vent);
    scene.add(unit);
    return led;
  });
  const letter = emblem("mail", palette.paper, env);
  letter.scale.setScalar(2.1);
  const seal = emblem("lock", palette.accent, env);
  const sealRing = halo(0.24, palette.ok, 0.012);
  const inboxes = Array.from({ length: 5 }, (_, i) => {
    const glow = lit(palette.steel, 0.1);
    const inbox = orb(0.13, glow);
    const a = -0.95 + i * 0.48;
    inbox.position.set(1.15 + Math.cos(a) * 0.5, 1.2 + Math.sin(a) * 0.95, 0.1);
    const ring = halo(0.19, palette.ok, 0.008);
    inbox.add(ring);
    return { inbox, glow, ring };
  });
  const flying = emblem("mail", palette.accent, env);
  scene.add(letter, seal, sealRing, flying, ...inboxes.map((b) => b.inbox));
  const sealAt = new Vector3();

  return ({ frame, sec }) => {
    const s = FEATURE_AT.email(frame.ms);
    flashi.place(-1.15, 0.4, 0.4, frame.dt);
    const rise = s.phase === "lead" ? ease(s.phaseT / 0.4) : 1;
    letter.position.set(LETTER.x, 0.75 + (LETTER.y - 0.75) * rise + 0.03 * Math.sin(sec * 1.4), LETTER.z);
    letter.scale.setScalar(2.1 * Math.max(0.05, rise));
    letter.rotation.y = 0.2 * Math.sin(sec * 0.8);
    // The seal comes down between 50% and 75% of the lead and stays on the letter.
    const press = s.phase === "lead" ? ease((s.phaseT - 0.5) / 0.25) : 1;
    sealAt.set(letter.position.x + 0.2, letter.position.y - 0.12 + 0.7 * (1 - press), letter.position.z + 0.08);
    seal.visible = s.phase !== "lead" || s.phaseT > 0.45;
    seal.position.copy(sealAt);
    seal.scale.setScalar(0.8);
    sealRing.visible = seal.visible && press >= 1;
    sealRing.position.copy(sealAt);
    sealRing.scale.setScalar(s.phase === "lead" ? 1 + 0.8 * bell((s.phaseT - 0.75) / 0.25, 0.3) : 1);
    sealRing.rotation.z = sec;
    leds.forEach((led, i) => (led.emissiveIntensity = 0.5 + 0.9 * Math.abs(Math.sin(sec * (3 + i) + i))));
    const step = Math.min(s.step, inboxes.length - 1);
    flying.visible = s.phase === "run" && s.t < 0.9;
    if (flying.visible) {
      arc(letter.position, inboxes[step]!.inbox.position, ease(s.t / 0.9), 0.3, flying.position);
      flying.scale.setScalar(0.9 - 0.4 * s.t);
      flashi.look(flying.position);
    }
    inboxes.forEach(({ glow, ring }, i) => {
      const got = i < s.done;
      glow.color.setHex(got ? palette.accent : palette.steel);
      glow.emissive.setHex(got ? palette.accent : palette.steel);
      glow.emissiveIntensity = got ? 0.9 : 0.1;
      ring.visible = got;
      ring.rotation.set(sec + i, sec * 0.7, 0);
    });
    flashi.glow(s.done / inboxes.length);
    if (s.phase === "lead") {
      flashi.reachFor("L", sealAt, press < 1 ? ease(s.phaseT / 0.5) : 1 - ease((s.phaseT - 0.75) / 0.2));
      flashi.look(letter.position);
    }
    if (s.phase === "hold") flashi.face("feliz");
  };
});
