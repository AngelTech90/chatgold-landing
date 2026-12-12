import { Mesh, MeshStandardMaterial, SphereGeometry, Vector3 } from "three";
import { paidStateAt } from "../../story/paid";
import { Flashi } from "../flashi/actor";
import { buildBankVault, buildReceipt, type VaultSignal } from "../props/bankVault";
import { arc, disposeTree, makeStage } from "../props/common";
import { cheerPose, idlePose, shrugPose, thinkPose } from "../rig/gestures";
import { bell, ease, mixPose, type Pose } from "../rig/pose";
import type { SceneFactory } from "../types";
import { aimBeam, makeBeam, makeConfetti, Poke, visitor } from "./shared";

// Animation 3, "never count as paid what the bank does not show": the receipt photo lands in
// Flashi's left tweezer, a beam reads it, a laser link searches the bank's statement, and
// only a matching movement turns everything green. A mismatch turns red and he shrugs.

const HOME = new Vector3(-0.92, 0, 0.3);
const HOLD = new Vector3(-0.2, 0.93, 0.62);
const FROM = new Vector3(-2.3, 2.7, 0.6);
const VAULT = new Vector3(0.9, 0, -0.1);

export const paidScene: SceneFactory = (env) => {
  const { palette } = env;
  const stage = makeStage(env, { width: 3.55, height: 2.55, target: new Vector3(0.02, 1.0, 0) });
  const flashi = new Flashi(env);
  const poke = new Poke();
  const vault = buildBankVault(env);
  vault.group.position.copy(VAULT);
  vault.group.rotation.y = -0.42;
  const receipt = buildReceipt(env);
  const beam = makeBeam(palette.accent);
  const pulseMat = new MeshStandardMaterial({ color: palette.accent, emissive: palette.accent, emissiveIntensity: 1.5 });
  const pulses = [0, 1, 2].map(() => new Mesh(new SphereGeometry(0.035, 12, 10), pulseMat));
  const confetti = makeConfetti(env.budget.detail === "high" ? 70 : 40, palette.chart);
  stage.scene.add(flashi.group, vault.group, receipt.group, beam, confetti.points, ...pulses);

  const eye = new Vector3();
  const hand = new Vector3();
  const hub = new Vector3();
  const paper = new Vector3();
  const burst = new Vector3();

  return {
    scene: stage.scene,
    camera: stage.camera,
    poke: () => poke.hit(performance.now()),
    update(frame) {
      stage.fit(frame.aspect);
      const s = paidStateAt(frame.ms);
      const sec = frame.ms / 1000;
      const flagged = s.settled && s.outcome !== "paid";
      const paid = s.settled && s.outcome === "paid";
      flashi.place(HOME.x, HOME.z, 0.32, frame.dt);
      vault.group.updateMatrixWorld();
      hub.copy(vault.hub).applyMatrix4(vault.group.matrixWorld);

      let pose: Pose = idlePose(sec);
      let hold = 1;
      flashi.face("idle");
      flashi.look(visitor(stage.camera, frame.pointer, eye));
      if (s.seg === "show") {
        hold = ease(s.t / 0.5);
        flashi.look(receipt.group.position);
      }
      if (s.seg === "read") flashi.look(receipt.group.position);
      if (s.seg === "bank" || (s.seg === "verdict" && !s.settled)) {
        pose = mixPose(pose, thinkPose(sec), s.seg === "bank" ? ease(s.t / 0.15) : 1);
        flashi.face("pensando", Math.floor(sec * 3.2) % 4);
        flashi.look(hub);
      }
      if (s.seg === "done" || (s.seg === "verdict" && s.settled)) {
        const t = s.seg === "done" ? s.t : 0;
        if (paid) {
          pose = mixPose(pose, cheerPose(t * 2.4), s.seg === "done" ? bell(t, 0.12) : 0);
          flashi.face(t < 0.8 ? "vendio" : "feliz");
          hold = s.seg === "done" ? 1 - bell(t, 0.12) : 1;
        } else {
          pose = mixPose(pose, shrugPose(t * 2.4), s.seg === "done" ? bell(t, 0.15) : 0);
          flashi.face("ups");
        }
      }
      if (s.seg === "clear") hold = 1 - ease(s.t / 0.6);
      flashi.reachFor("L", HOLD, hold);
      flashi.glow(paid ? 1 : s.link * 0.6);
      if (poke.active(performance.now())) flashi.face("feliz");
      flashi.apply(poke.blend(pose, performance.now()), frame.ms, frame.dt);

      // Receipt: flies in to the tweezer, rides the hand, leaves upward.
      flashi.hand("L", hand);
      paper.copy(hand).setY(hand.y + 0.24);
      receipt.group.visible = s.receipt > 0.01;
      if (s.seg === "show") arc(FROM, paper, ease(s.receipt), 0.2, receipt.group.position);
      else if (s.seg === "clear") receipt.group.position.copy(paper).setY(paper.y + (1 - s.receipt) * 1.4);
      else receipt.group.position.copy(paper);
      receipt.group.scale.setScalar(0.4 + 0.6 * s.receipt);
      receipt.group.rotation.set(-0.12, 0.1 + 0.05 * Math.sin(sec * 1.7), 0.04);
      receipt.scan(s.scan);
      receipt.flag(flagged);

      // Laser link to the bank and the pulses riding it (outbound while searching, back on verdict).
      const tone = flagged ? palette.warn : paid ? palette.ok : palette.accent;
      beam.visible = s.link > 0.01;
      beam.material.color.setHex(tone);
      beam.material.opacity = 0.75 * s.link;
      pulseMat.color.setHex(tone);
      pulseMat.emissive.setHex(tone);
      aimBeam(beam, receipt.group.position, hub);
      pulses.forEach((p, i) => {
        p.visible = beam.visible;
        const along = (sec * 1.3 + i / pulses.length) % 1;
        p.position.lerpVectors(receipt.group.position, hub, s.seg === "verdict" ? 1 - along : along);
      });

      const signal: VaultSignal = paid ? "match" : flagged ? "flag" : s.seg === "bank" || s.seg === "verdict" ? "search" : "idle";
      vault.update(sec, s.seg === "clear" && s.t > 0.5 ? "idle" : signal, s.seg === "bank" ? s.t : 1);
      confetti.update(paid && s.seg === "done" ? s.t * 2.4 : -1, burst.copy(hub).setZ(hub.z + 0.2));
    },
    dispose() {
      flashi.dispose();
      disposeTree(stage.scene);
    },
  };
};
