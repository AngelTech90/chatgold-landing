import { Group, Mesh, MeshBasicMaterial, MeshStandardMaterial, SphereGeometry, TorusGeometry, Vector3 } from "three";
import { HERO_GATES, HERO_RADIUS, heroStateAt } from "../../story/hero";
import { Flashi } from "../flashi/actor";
import { disposeTree, makeStage } from "../props/common";
import { buildCrate } from "../props/stockShelf";
import { cheerPose, idlePose, wavePose } from "../rig/gestures";
import { bell, ease, mixPose, type Pose } from "../rig/pose";
import { walkPhase, walkPose } from "../rig/walk";
import type { SceneFactory } from "../types";
import { makeConfetti, makeDust, Poke, visitor } from "./shared";

// Hero: Flashi waves, walks a lap tapping four checkpoints with his right tweezer while the
// order in the middle collects its rings, then celebrates the sale.

const GATE_OUT = HERO_RADIUS + 0.66;

export const heroScene: SceneFactory = (env) => {
  const { palette } = env;
  const stage = makeStage(env, { width: 3.5, height: 2.7, target: new Vector3(0, 0.96, 0) });
  const flashi = new Flashi(env);
  const poke = new Poke();

  const track = new Mesh(
    new TorusGeometry(HERO_RADIUS, 0.012, 6, 72),
    new MeshBasicMaterial({ color: palette.accent, transparent: true, opacity: 0.45, toneMapped: false }),
  );
  track.rotation.x = Math.PI / 2;
  track.position.y = 0.012;

  const gates = HERO_GATES.map((at) => {
    const a = at * Math.PI * 2;
    const core = new MeshStandardMaterial({ color: palette.steel, emissive: palette.ok, emissiveIntensity: 0 });
    const gate = new Group();
    const halo = new Mesh(new TorusGeometry(0.17, 0.008, 6, 36), new MeshBasicMaterial({ color: palette.accent, toneMapped: false }));
    gate.add(new Mesh(new SphereGeometry(0.085, 18, 14), core), halo);
    gate.position.set(GATE_OUT * Math.sin(a), 1, GATE_OUT * Math.cos(a));
    return { gate, core, halo, angle: a };
  });

  // The order itself: a unit floating in the middle that gains one ring per confirmed step.
  const order = new Group();
  const crate = buildCrate(env);
  crate.scale.setScalar(1.15);
  const rings = HERO_GATES.map((_, i) => {
    const ring = new Mesh(
      new TorusGeometry(0.3 + i * 0.045, 0.007, 6, 48),
      new MeshBasicMaterial({ color: palette.accent, toneMapped: false }),
    );
    ring.rotation.set(Math.PI / 2 + (i - 1.5) * 0.35, i * 0.8, 0);
    order.add(ring);
    return ring;
  });
  order.add(crate);

  const dust = makeDust(Math.round(env.budget.particles / 10), palette.accent, 2.6, 2.6);
  const confetti = makeConfetti(env.budget.detail === "high" ? 90 : 48, palette.chart);
  stage.scene.add(flashi.group, track, order, dust, confetti.points, ...gates.map((g) => g.gate));

  const eye = new Vector3();
  const crown = new Vector3();
  const burst = new Vector3();

  return {
    scene: stage.scene,
    camera: stage.camera,
    poke: () => poke.hit(performance.now()),
    update(frame) {
      stage.fit(frame.aspect);
      const s = heroStateAt(frame.ms);
      const sec = frame.ms / 1000;
      flashi.place(s.x, s.z, s.heading, frame.dt);

      let pose: Pose = idlePose(sec);
      if (s.seg === "wave") pose = mixPose(pose, wavePose(sec), bell(s.t, 0.15));
      if (s.seg === "lap") pose = mixPose(pose, walkPose(walkPhase(s.distance)), s.walk);
      if (s.seg === "cheer") pose = mixPose(pose, cheerPose(s.t * 2.2), bell(s.t, 0.12));

      gates.forEach((g, i) => {
        const lit = s.lines[i] === "done";
        const near = 1 - Math.abs(s.angle - g.angle) / 0.5;
        if (s.seg === "lap" && near > 0) flashi.reachFor("R", g.gate.position, ease(near));
        g.core.emissiveIntensity = lit ? 1.6 : s.lines[i] === "dots" ? 0.5 + 0.4 * Math.sin(sec * 12) : 0;
        g.halo.rotation.set(sec * 0.9 + i, sec * 0.6, 0);
        g.halo.scale.setScalar(lit ? 1 : 0.7);
        g.gate.position.y = 1 + 0.04 * Math.sin(sec * 1.4 + i * 1.7);
        const ring = rings[i]!;
        ring.visible = lit;
        ring.rotation.z = sec * (0.5 + i * 0.15);
      });

      const hop = s.seg === "cheer" ? Math.abs(Math.sin(s.t * 2.2 * 5.2)) * 0.12 : 0;
      order.position.set(0, 0.78 + 0.05 * Math.sin(sec * 1.2) + hop, 0);
      crate.rotation.y = sec * 0.5;
      dust.rotation.y = sec * 0.03;
      dust.position.y = 0.06 * Math.sin(sec * 0.4);
      confetti.update(s.seg === "cheer" ? s.t * 2.2 : -1, burst.set(0, 1.05, 0));

      const watching = s.seg !== "lap" || poke.active(performance.now());
      flashi.look(watching ? visitor(stage.camera, frame.pointer, eye) : null);
      flashi.face(s.seg === "cheer" ? "vendio" : s.seg === "wave" || poke.active(performance.now()) ? "feliz" : "idle");
      flashi.glow(s.lines.filter((l) => l === "done").length / HERO_GATES.length);
      flashi.apply(poke.blend(pose, performance.now()), frame.ms, frame.dt);
    },
    anchors: () => ({ bubble: flashi.crown(crown) }),
    dispose() {
      flashi.dispose();
      disposeTree(stage.scene);
    },
  };
};
