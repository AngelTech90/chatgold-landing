import { Vector3 } from "three";
import { buildBankVault, buildReceipt, type VaultSignal } from "../props/bankVault";
import { cheerPose, shrugPose, thinkPose } from "../rig/gestures";
import { bell, ease, mixPose } from "../rig/pose";
import { defineScene } from "./base";
import { aimBeam, makeBeam } from "./shared";

// The bank's eight answers, acted out. The stage's `data-pick` is "case|tone": on each new
// pick the bank is searched again, then the vault and Flashi show how that case ends
// (confirmed, waiting for the owner, or flagged).

const VAULT = new Vector3(0.9, 0, -0.1);
const HOLD = new Vector3(-0.42, 0.95, 0.72);
const SEARCH_MS = 900;

export const verdictScene = defineScene({ width: 3.5, height: 2.5, target: new Vector3(0.02, 1.0, 0) }, ({ env, scene, flashi, eye }) => {
  const { palette } = env;
  const vault = buildBankVault(env);
  vault.group.position.copy(VAULT);
  vault.group.rotation.y = -0.42;
  const receipt = buildReceipt(env);
  const beam = makeBeam(palette.accent);
  scene.add(vault.group, receipt.group, beam);
  let shown = "";
  let since = -1e9;
  const hand = new Vector3();
  const hub = new Vector3();

  return ({ frame, sec, pose }) => {
    if (frame.pick !== shown) {
      // The first pick is the page's default: show it settled rather than searching.
      since = shown === "" ? -1e9 : frame.ms;
      shown = frame.pick;
    }
    const tone = frame.pick.split("|")[1] ?? "ok";
    const age = frame.ms - since;
    const searching = age < SEARCH_MS;
    const settle = Math.min(1, (age - SEARCH_MS) / 1400);
    flashi.place(-0.95, 0.3, 0.32, frame.dt);
    vault.group.updateMatrixWorld();
    hub.copy(vault.hub).applyMatrix4(vault.group.matrixWorld);
    flashi.reachFor("L", HOLD, 1);
    let signal: VaultSignal = "search";
    if (searching) {
      Object.assign(pose, mixPose(pose, thinkPose(sec), 1));
      flashi.face("pensando", Math.floor(sec * 4) % 4);
      flashi.look(hub);
    } else if (tone === "ok") {
      signal = "match";
      Object.assign(pose, mixPose(pose, cheerPose(settle * 2.4), bell(settle, 0.12)));
      flashi.face(settle < 1 ? "vendio" : "feliz");
    } else if (tone === "warn") {
      signal = "flag";
      Object.assign(pose, mixPose(pose, shrugPose(settle * 2.4), bell(settle, 0.15)));
      flashi.face("ups");
    } else {
      // Waiting for the owner: he points at the visitor. The decision is theirs.
      signal = "flag";
      flashi.reachFor("R", eye, 0.7 * ease(settle * 2));
      flashi.face("pensando", 3);
    }
    flashi.glow(searching ? 0.5 : tone === "ok" ? 1 : 0.3);
    vault.update(sec, signal, searching ? age / SEARCH_MS : tone === "hold" ? 0.5 + 0.02 * Math.sin(sec * 3) : 1);
    return () => {
      flashi.hand("L", hand);
      receipt.group.position.copy(hand).setY(hand.y + 0.24);
      receipt.group.rotation.set(-0.12, 0.1 + 0.05 * Math.sin(sec * 1.7), 0.04);
      receipt.scan(null);
      receipt.flag(!searching && tone !== "ok");
      beam.visible = searching;
      beam.material.opacity = 0.75;
      aimBeam(beam, receipt.group.position, hub);
    };
  };
});
