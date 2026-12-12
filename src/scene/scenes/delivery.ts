import { CylinderGeometry, Mesh, MeshStandardMaterial, Vector3 } from "three";
import { deliveryStateAt, ENTER_X, ENTER_Z, LOAD_LANDS, PARK_X, PARK_Z } from "../../story/delivery";
import { Flashi } from "../flashi/actor";
import { arc, disposeTree, makeStage } from "../props/common";
import { buildScooter } from "../props/scooter";
import { buildCrate } from "../props/stockShelf";
import { carryPose, cheerPose, idlePose, wavePose } from "../rig/gestures";
import { bell, ease, mixPose, type Pose } from "../rig/pose";
import type { SceneFactory } from "../types";
import { Poke, visitor } from "./shared";

// Animation 4, delivery: Flashi lifts the unit into the courier's top case, the scooter
// pulls away, and the cash comes back to his hand once the courier marks the order
// delivered and collected. Then the courier returns for the next one.

const HOME = new Vector3(-0.52, 0, 0.42);
const FACING_SCOOTER = 0.95;
/** The scooter is built at rider scale; Flashi is a big-headed robot, so it is enlarged to stand beside him. */
const SCOOTER_SCALE = 1.3;
const FACING_VISITOR = 0.3;
const CASH_FROM = new Vector3(2.7, 2.0, 0.3);
const CATCH = new Vector3(-0.16, 1.22, 0.74);
const RETURN_YAW = -Math.atan2(PARK_Z - ENTER_Z, PARK_X - ENTER_X);

export const deliveryScene: SceneFactory = (env) => {
  const { palette } = env;
  const stage = makeStage(env, { width: 3.5, height: 2.5, target: new Vector3(0.05, 0.95, 0.2) });
  const flashi = new Flashi(env);
  const poke = new Poke();
  const scooter = buildScooter(env);
  scooter.group.scale.setScalar(SCOOTER_SCALE);
  const crate = buildCrate(env);
  const cash = new Mesh(
    new CylinderGeometry(0.1, 0.1, 0.022, 28),
    new MeshStandardMaterial({ color: palette.gold, emissive: palette.gold, emissiveIntensity: 0.6, metalness: 0.4, roughness: 0.25 }),
  );
  stage.scene.add(flashi.group, scooter.group, crate, cash);

  const eye = new Vector3();
  const left = new Vector3();
  const right = new Vector3();
  const hands = new Vector3();
  const hatch = new Vector3();
  const chest = new Vector3();
  const gaze = new Vector3();

  return {
    scene: stage.scene,
    camera: stage.camera,
    poke: () => poke.hit(performance.now()),
    update(frame) {
      stage.fit(frame.aspect);
      const s = deliveryStateAt(frame.ms);
      const sec = frame.ms / 1000;

      // Courier.
      scooter.group.visible = s.scooter;
      scooter.group.position.set(s.scooterX, 0, s.scooterZ);
      scooter.group.rotation.y = s.seg === "return" ? RETURN_YAW * (1 - ease((s.t - 0.55) / 0.45)) : 0;
      const closed = s.seg === "load" && s.t >= LOAD_LANDS ? 1 - (s.t - LOAD_LANDS) / (1 - LOAD_LANDS) : 0;
      scooter.update(s.rolled / SCOOTER_SCALE, s.seg === "ride" ? bell(s.t / 0.5, 0.3) * (s.t < 0.5 ? 1 : 0) : 0, closed);
      scooter.group.updateMatrixWorld(true);
      hatch.copy(scooter.hatch).applyMatrix4(scooter.group.matrixWorld);

      // Flashi: holds the unit facing the scooter, then turns to the visitor until the next run.
      const loading = s.seg === "load";
      const fetching = s.seg === "return" && s.t >= 0.4;
      flashi.place(HOME.x, HOME.z, loading || fetching ? FACING_SCOOTER : FACING_VISITOR, frame.dt);
      const carrying = carryPose();
      let pose: Pose = idlePose(sec);
      let lowering = 0;
      flashi.face("idle");
      flashi.look(visitor(stage.camera, frame.pointer, eye));
      if (loading) {
        lowering = s.parcel === "hands" ? 0 : ease(Math.min(1, s.t / LOAD_LANDS));
        const release = s.t >= LOAD_LANDS ? ease((s.t - LOAD_LANDS) / 0.3) : 0;
        pose = mixPose(carrying, pose, release);
        pose.lean = 0.2 * lowering * (1 - release);
        // Both tweezers follow the unit up into the case, then let go.
        const follow = lowering * (1 - release);
        flashi.reachFor("L", hatch, follow);
        flashi.reachFor("R", hatch, follow);
        // Half toward the case, half toward the visitor, so his face stays readable.
        flashi.look(gaze.copy(hatch).lerp(stage.camera.position, 0.55));
        if (release > 0.5) flashi.face("feliz");
      }
      if (s.seg === "ride") {
        pose = mixPose(pose, wavePose(sec), bell(s.t, 0.2));
        flashi.face("feliz");
        flashi.look(gaze.copy(scooter.group.position).setY(1).lerp(stage.camera.position, 0.6));
      }
      if (s.seg === "away") flashi.face("pensando", Math.floor(sec * 3) % 4);
      if (s.seg === "back") flashi.look(cash.position);
      if (s.seg === "settle") {
        pose = mixPose(pose, cheerPose(s.t * 2.2), bell(s.t, 0.14) * (s.t < 0.75 ? 1 : 0));
        flashi.face(s.t < 0.7 ? "vendio" : "feliz");
      }
      if (s.seg === "return" && s.parcel === "new") pose = mixPose(pose, carrying, ease((s.t - 0.55) / 0.3));
      if (s.cash !== null) flashi.reachFor("L", CATCH, ease(s.cash / 0.6));
      if (s.seg === "settle") flashi.reachFor("L", CATCH, 1 - ease(s.t / 0.25));
      flashi.glow(s.collected === "done" ? 1 : s.route === "dots" ? 0.45 : 0.15);
      if (poke.active(performance.now())) flashi.face("feliz");
      flashi.apply(poke.blend(pose, performance.now()), frame.ms, frame.dt);
      flashi.hand("L", left);
      flashi.hand("R", right);
      hands.addVectors(left, right).multiplyScalar(0.5);

      // The unit: in his hands, going into the case, or a fresh one for the next order.
      crate.visible = s.parcel === "hands" || s.parcel === "lowering" || s.parcel === "new";
      crate.rotation.y = flashi.group.rotation.y;
      crate.position.copy(hands);
      crate.scale.setScalar(1);
      if (s.parcel === "lowering") {
        crate.position.lerp(hatch, lowering);
        crate.scale.setScalar(1 - 0.45 * ease((lowering - 0.7) / 0.3));
      }
      if (s.parcel === "new") crate.scale.setScalar(ease((s.t - 0.55) / 0.3));

      // The cash: flies in, is caught, and sinks into the core.
      flashi.chest(chest);
      cash.visible = s.cash !== null || (s.seg === "settle" && s.t < 0.25);
      cash.rotation.set(Math.PI / 2, 0, sec * 7);
      if (s.cash !== null) {
        arc(CASH_FROM, CATCH, ease(s.cash), 0.25, cash.position);
        cash.scale.setScalar(1);
      } else if (cash.visible) {
        const sink = ease(s.t / 0.25);
        cash.position.lerpVectors(CATCH, chest, sink);
        cash.scale.setScalar(1 - sink);
      }
    },
    dispose() {
      flashi.dispose();
      disposeTree(stage.scene);
    },
  };
};
