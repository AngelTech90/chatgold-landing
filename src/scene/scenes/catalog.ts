import { Vector3 } from "three";
import { FEATURE_AT } from "../../story/features";
import { emblem, halo, lit, pedestal, slab, uiCard, type Emblem } from "../props/bits";
import { buildCrate } from "../props/stockShelf";
import { bell, ease } from "../rig/pose";
import { defineScene } from "./base";
import { aimBeam, makeBeam } from "./shared";

// One inventory, many shop windows: a unit sells from the master stack and the new count
// reaches six catalogues, one beam at a time. Each window drops its third stock pip.

const MASTER = new Vector3(-0.2, 0, 0.45);
const MARKS: readonly Emblem[] = ["shop", "bag", "star", "bag", "coin", "shop"];

export const catalogScene = defineScene({ width: 4.0, height: 2.6, target: new Vector3(0.2, 1.08, 0.1) }, ({ env, scene, flashi }) => {
  const { palette } = env;
  const base = pedestal(env, 0.3, 0.42);
  base.position.copy(MASTER);
  const crates = [0, 1, 2].map((i) => {
    const crate = buildCrate(env);
    crate.position.set(MASTER.x, 0.52 + i * 0.205, MASTER.z);
    return crate;
  });
  const windows = MARKS.map((kind, i) => {
    const color = palette.chart[i % palette.chart.length]!;
    const card = uiCard(env, 0.48, 0.4, color, 0);
    card.position.set(0.42 + (i % 3) * 0.58, i < 3 ? 1.82 : 1.2, -0.1);
    const mark = emblem(kind, color, env);
    mark.scale.setScalar(0.62);
    mark.position.set(-0.11, -0.04, 0.05);
    const pips = [0, 1, 2].map((k) => {
      const pip = slab(0.05, 0.05 + k * 0.035, 0.02, lit(palette.accent, 0.8), 0.01);
      pip.position.set(0.06 + k * 0.07, -0.13 + (0.05 + k * 0.035) / 2, 0.03);
      return pip;
    });
    const ring = halo(0.27, palette.accent, 0.008);
    card.add(mark, ring, ...pips);
    return { card, ring, last: pips[2]! };
  });
  const beam = makeBeam(palette.accent);
  scene.add(base, beam, ...crates, ...windows.map((w) => w.card));
  const from = new Vector3();
  const gaze = new Vector3();

  return ({ frame, sec, pose }) => {
    const s = FEATURE_AT.catalog(frame.ms);
    flashi.place(-1.2, 0.5, 0.42, frame.dt);
    // The top unit sells during the lead and stays sold until the loop starts again.
    const sold = s.phase === "lead" ? ease((s.phaseT - 0.3) / 0.5) : 1;
    const top = crates[2]!;
    top.position.set(MASTER.x - 0.5 * sold, 0.93 + 0.9 * sold, MASTER.z);
    top.scale.setScalar(Math.max(0.001, 1 - sold));
    top.rotation.y = sold * 2;
    from.set(MASTER.x, 0.95, MASTER.z);
    windows.forEach(({ ring, last }, i) => {
      const synced = i < s.done;
      const now = s.phase === "run" && i === s.step;
      ring.visible = synced || now;
      ring.scale.setScalar(now ? 1 + 0.25 * bell(s.t, 0.3) : 1);
      ring.rotation.z = sec * 0.5 + i;
      last.visible = !synced;
    });
    const target = windows[Math.min(s.step, windows.length - 1)]!.card.position;
    beam.visible = s.phase === "run";
    if (beam.visible) {
      aimBeam(beam, from, target);
      beam.material.opacity = 0.8 * bell(s.t, 0.25);
      flashi.reachFor("L", target, 0.85);
      flashi.look(gaze.copy(target).lerp(frame.pointer.active ? target : from, 0.2));
    }
    if (s.phase === "lead") flashi.look(top.position);
    if (s.phase === "hold") {
      flashi.face("feliz");
      pose.lift = 0.03 * Math.abs(Math.sin(sec * 6)) * (s.phaseT < 0.3 ? 1 : 0);
    }
    flashi.glow(s.done / windows.length);
  };
});
