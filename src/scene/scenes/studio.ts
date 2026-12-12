import { Vector3 } from "three";
import { FEATURE_AT } from "../../story/features";
import { emblem, flat, halo, uiCard } from "../props/bits";
import { ease } from "../rig/pose";
import { defineScene } from "./base";

// Content studio: a clip leaves the phone, passes seven rings (the seven layers: probe,
// enhance, understand, write, design, render, package) under Flashi's hand, and comes out as
// three pieces: wide, tall and square.

const LAYERS = 7;
const LINE_Y = 1.08;
const LINE_Z = 0.35;
const FIRST_X = -0.3;
const GAP = 0.2;
const PHONE = new Vector3(-0.78, LINE_Y + 0.02, LINE_Z + 0.25);
const FORMATS = [
  { w: 0.62, h: 0.36, at: new Vector3(1.62, 1.86, 0.2) },
  { w: 0.32, h: 0.56, at: new Vector3(1.48, 1.14, 0.35) },
  { w: 0.42, h: 0.42, at: new Vector3(1.78, 0.52, 0.45) },
] as const;

export const studioScene = defineScene({ width: 4.4, height: 2.6, target: new Vector3(0.12, 1.1, 0.1) }, ({ env, scene, flashi }) => {
  const { palette } = env;
  const phone = emblem("phone", palette.accent, env);
  phone.scale.setScalar(1.7);
  phone.position.copy(PHONE);
  phone.rotation.set(0, 0.3, 0.1);
  const rings = Array.from({ length: LAYERS }, (_, i) => {
    const ring = halo(0.3, palette.accent, 0.013);
    ring.material = flat(palette.accent, 0.99);
    // Turned most of the way toward the line, so each ring reads as an ellipse the clip passes through.
    ring.rotation.y = Math.PI / 2 - 0.55;
    ring.position.set(FIRST_X + i * GAP, LINE_Y, LINE_Z);
    return ring;
  });
  const clip = uiCard(env, 0.34, 0.24, palette.accent, 1);
  const pieces = FORMATS.map((f, i) => {
    const piece = uiCard(env, f.w, f.h, palette.chart[i]!, 1);
    const mark = emblem("play", palette.chart[i]!, env);
    mark.scale.setScalar(0.5);
    mark.position.set(0, -f.h * 0.12, 0.04);
    piece.add(mark);
    piece.position.copy(f.at);
    piece.rotation.y = -0.25;
    return piece;
  });
  scene.add(phone, clip, ...rings, ...pieces);
  const guide = new Vector3();

  return ({ frame, sec }) => {
    const s = FEATURE_AT.studio(frame.ms);
    // He stands at the start of the line holding the phone the clip comes out of.
    flashi.place(-1.3, 0.35, 0.5, frame.dt);
    const end = FIRST_X + (LAYERS - 1) * GAP + 0.14;
    let x = PHONE.x + 0.2;
    if (s.phase === "lead") x = PHONE.x + 0.2 + (FIRST_X - 0.16 - PHONE.x - 0.2) * ease(s.phaseT);
    if (s.phase === "run") x = FIRST_X - 0.16 + (end - FIRST_X + 0.16) * ((s.step + s.t) / LAYERS);
    clip.visible = s.phase !== "hold";
    clip.position.set(x, LINE_Y, LINE_Z);
    clip.rotation.y = -0.35;
    clip.scale.setScalar(s.phase === "lead" ? 0.4 + 0.6 * ease(s.phaseT * 2) : 1);
    rings.forEach((ring, i) => {
      const done = i < s.done;
      const now = s.phase === "run" && i === s.step;
      const mat = ring.material as ReturnType<typeof flat>;
      mat.color.setHex(done || now ? palette.accent : palette.steel);
      mat.opacity = done ? 0.95 : now ? 0.6 + 0.35 * Math.sin(sec * 14) : 0.35;
      ring.scale.setScalar(now ? 1.14 + 0.05 * Math.sin(sec * 14) : 1);
    });
    pieces.forEach((piece, i) => {
      const out = s.phase === "hold" ? ease((s.phaseT - i * 0.06) / 0.14) * (1 - ease((s.phaseT - 0.9) / 0.1)) : 0;
      piece.visible = out > 0.01;
      piece.scale.setScalar(Math.max(0.001, out));
      piece.position.y = FORMATS[i]!.at.y + 0.04 * Math.sin(sec * 1.5 + i * 2);
    });
    phone.position.y = PHONE.y + 0.03 * Math.sin(sec * 1.3);
    flashi.glow(s.done / LAYERS);
    if (s.phase === "hold") {
      flashi.face("vendio");
      flashi.look(pieces[1]!.position);
    } else {
      flashi.reachFor("L", guide.copy(PHONE).setY(PHONE.y - 0.2), 0.9);
      flashi.look(guide.copy(clip.position).lerp(new Vector3(0, 1.4, 4), 0.4));
      if (s.phase === "run") flashi.face("pensando", s.step % 4);
    }
  };
});
