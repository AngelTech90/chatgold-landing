import { Vector3 } from "three";
import { FEATURE_AT } from "../../story/features";
import { emblem, halo, lit, orb, uiCard, type Emblem } from "../props/bits";
import { buildChannelAtom } from "../props/channelAtom";
import { arc } from "../props/common";
import { carryPose, cheerPose } from "../rig/gestures";
import { bell, ease, mixPose } from "../rig/pose";
import { defineScene } from "./base";

// Publishing: the owner approves the piece (a ring drops onto it), and only then does it go
// out, one copy to each of eight networks arranged in an arch over Flashi.

const MARKS: readonly Emblem[] = ["bubble", "bubble", "play", "play", "bubble", "star", "shop", "bubble"];
const PIECE = new Vector3(0, 0.98, 0.78);

export const publishScene = defineScene({ width: 3.8, height: 2.75, target: new Vector3(0, 1.12, 0) }, ({ env, scene, flashi }) => {
  const { palette } = env;
  const colors = [palette.instagram, palette.meta, palette.tiktok, palette.youtube, palette.threads, palette.pinterest, palette.google, palette.whatsapp];
  const atoms = MARKS.map((kind, i) => {
    const a = Math.PI * (1.07 - i * 0.163);
    const atom = buildChannelAtom(env, colors[i]!, i * 0.9 + 0.3, emblem(kind, colors[i]!, env));
    atom.group.position.set(Math.cos(a) * 1.52, 1.1 + Math.sin(a) * 1.0, -0.3);
    atom.group.scale.setScalar(0.62);
    return atom;
  });
  const piece = uiCard(env, 0.46, 0.34, palette.accent, 2);
  const approval = halo(0.34, palette.ok, 0.014);
  approval.rotation.x = Math.PI / 2;
  const copyMat = lit(palette.accent, 1.2);
  const copy = orb(0.07, copyMat);
  scene.add(piece, approval, copy, ...atoms.map((a) => a.group));

  return ({ frame, sec, pose }) => {
    const s = FEATURE_AT.publish(frame.ms);
    flashi.place(0, 0.28, 0, frame.dt);
    Object.assign(pose, mixPose(pose, carryPose(), s.phase === "hold" ? 1 - ease(s.phaseT * 4) : 1));
    piece.visible = s.phase !== "hold" || s.phaseT < 0.25;
    piece.position.copy(PIECE);
    piece.rotation.x = -0.25;
    // Approval: the ring comes down, flashes on the piece and stays as its border.
    const drop = s.phase === "lead" ? ease((s.phaseT - 0.3) / 0.4) : 1;
    approval.visible = piece.visible && (s.phase !== "lead" || s.phaseT > 0.3);
    approval.position.set(PIECE.x, PIECE.y + 0.9 * (1 - drop), PIECE.z);
    approval.scale.setScalar(s.phase === "lead" && drop >= 1 ? 1 + 0.5 * bell((s.phaseT - 0.7) / 0.3, 0.3) : 1);
    const step = Math.min(s.step, atoms.length - 1);
    const target = atoms[step]!.group.position;
    copy.visible = s.phase === "run" && s.t < 0.85;
    if (copy.visible) {
      arc(PIECE, target, ease(s.t / 0.85), 0.35, copy.position);
      copyMat.color.setHex(colors[step]!);
      copyMat.emissive.setHex(colors[step]!);
      flashi.look(target);
    }
    atoms.forEach((atom, i) => {
      const landing = s.phase === "run" && i === s.step && s.t >= 0.85 ? 1 : 0;
      const live = i < s.done ? 0.25 + 0.15 * Math.sin(sec * 3 + i) : 0;
      atom.update(sec, Math.max(landing, live));
    });
    flashi.glow(s.done / atoms.length);
    if (s.phase === "lead") {
      flashi.look(approval.position);
      if (drop >= 1) flashi.face("feliz");
    }
    if (s.phase === "hold") {
      Object.assign(pose, mixPose(pose, cheerPose(s.phaseT * 2.6), bell(Math.min(1, s.phaseT * 1.5), 0.12)));
      flashi.face("vendio");
    }
  };
});
