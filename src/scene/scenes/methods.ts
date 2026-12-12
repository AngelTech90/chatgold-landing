import { Vector3 } from "three";
import { FEATURE_AT } from "../../story/features";
import { buildBankVault, type VaultSignal } from "../props/bankVault";
import { emblem, halo, type Emblem } from "../props/bits";
import { arc } from "../props/common";
import { cheerPose, thinkPose } from "../rig/gestures";
import { bell, ease, mixPose } from "../rig/pose";
import { defineScene } from "./base";
import { makeConfetti } from "./shared";

// Every way to pay, verified the same way: five payment tokens fly to the vault one by one,
// the wheel turns while each is checked, and each docks on the vault's rim once confirmed.

const VAULT = new Vector3(0.95, 0, -0.1);
const MARKS: readonly Emblem[] = ["phone", "coin", "calendar", "coin", "shop"];
const FLY = 0.45;
const CHECK = 0.75;

export const methodsScene = defineScene({ width: 3.6, height: 2.75, target: new Vector3(0.05, 1.12, 0) }, ({ env, scene, flashi }) => {
  const { palette } = env;
  const vault = buildBankVault(env);
  vault.group.position.copy(VAULT);
  vault.group.rotation.y = -0.42;
  const colors = [palette.accent, palette.gold, palette.chart[3]!, palette.kraft, palette.messenger];
  const tokens = MARKS.map((kind, i) => {
    const token = emblem(kind, colors[i]!, env);
    const ring = halo(0.2, palette.ok, 0.008);
    token.add(ring);
    const rest = new Vector3(-0.5 + i * 0.34, 2.22 - Math.abs(i - 2) * 0.05, 0.1);
    const a = Math.PI * (1.05 - i * 0.275);
    const dock = new Vector3(Math.cos(a) * 0.8, 1.02 + Math.sin(a) * 0.8, 0.3);
    return { token, ring, rest, dock };
  });
  const confetti = makeConfetti(env.budget.detail === "high" ? 60 : 36, palette.chart);
  scene.add(vault.group, confetti.points, ...tokens.map((t) => t.token));
  const hub = new Vector3();
  const burst = new Vector3();

  return ({ frame, sec, pose }) => {
    const s = FEATURE_AT.methods(frame.ms);
    flashi.place(-0.95, 0.35, 0.32, frame.dt);
    vault.group.updateMatrixWorld();
    hub.copy(vault.hub).applyMatrix4(vault.group.matrixWorld);
    let signal: VaultSignal = s.phase === "hold" ? "match" : "idle";
    tokens.forEach(({ token, ring, rest, dock }, i) => {
      const docked = dock.clone().applyMatrix4(vault.group.matrixWorld);
      ring.visible = i < s.done;
      ring.rotation.z = sec + i;
      token.rotation.y = i < s.done ? 0.25 * Math.sin(sec + i) : sec * 0.8 + i;
      token.scale.setScalar(i < s.done ? 0.82 : 1);
      if (i < s.done) token.position.copy(docked);
      else if (s.phase === "run" && i === s.step) {
        if (s.t < FLY) arc(rest, hub, ease(s.t / FLY), 0.3, token.position);
        else if (s.t < CHECK) token.position.copy(hub);
        else token.position.lerpVectors(hub, docked, ease((s.t - CHECK) / (1 - CHECK)));
        signal = s.t < FLY ? "idle" : s.t < CHECK ? "search" : "match";
      } else token.position.set(rest.x, rest.y + 0.05 * Math.sin(sec * 1.4 + i), rest.z);
    });
    const checking = s.phase === "run" && s.t >= FLY && s.t < CHECK;
    vault.update(sec, signal, checking ? (s.t - FLY) / (CHECK - FLY) : 1);
    confetti.update(s.phase === "hold" ? s.phaseT * 2.2 : -1, burst.copy(hub).setZ(hub.z + 0.2));
    flashi.glow(s.done / tokens.length);
    if (s.phase === "run") {
      const current = tokens[s.step]!;
      flashi.look(s.t < FLY ? current.token.position : hub);
      if (s.t < 0.18) flashi.reachFor("R", current.rest, ease(s.t / 0.1));
      if (checking) {
        Object.assign(pose, mixPose(pose, thinkPose(sec), 1));
        flashi.face("pensando", Math.floor(sec * 4) % 4);
      }
    }
    if (s.phase === "hold") {
      Object.assign(pose, mixPose(pose, cheerPose(s.phaseT * 2.4), bell(Math.min(1, s.phaseT * 1.6), 0.12)));
      flashi.face("vendio");
    }
  };
});
