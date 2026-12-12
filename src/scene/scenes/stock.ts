import { Mesh, MeshBasicMaterial, MeshStandardMaterial, SphereGeometry, TorusGeometry, Vector3 } from "three";
import {
  CONTEST_HOLDS,
  CONTEST_RESERVES,
  DROP_LANDS,
  PICK_GRABS,
  STOCK_LANE_Z,
  STOCK_UNITS,
  stockStateAt,
} from "../../story/stock";
import { Flashi } from "../flashi/actor";
import { arc, disposeTree, makeStage } from "../props/common";
import { buildCrate, buildDispatchPad, buildStockShelf } from "../props/stockShelf";
import { carryPose, idlePose, wavePose } from "../rig/gestures";
import { bell, ease, mixPose, type Pose } from "../rig/pose";
import { walkPhase, walkPose } from "../rig/walk";
import type { SceneFactory } from "../types";
import { Poke, visitor } from "./shared";

// Animation 2, "never sell what is not in stock": Flashi walks units from the gravity shelf
// to the dispatch pad. When two orders want the last one, the first locks it with a green
// ring and the second waits, flagged, until the shelf is restocked.

const SHELF_X = -0.99;
const PAD_X = 0.99;
const ORDER_FROM = new Vector3(1.2, 2.5, STOCK_LANE_Z);
const HOLD_AT = new Vector3(-0.95, 1.62, STOCK_LANE_Z);

export const stockScene: SceneFactory = (env) => {
  const { palette } = env;
  const stage = makeStage(env, { width: 3.45, height: 2.45, target: new Vector3(-0.26, 0.92, 0.3) });
  const flashi = new Flashi(env);
  const poke = new Poke();
  const shelf = buildStockShelf(env);
  shelf.group.position.set(SHELF_X, 0, STOCK_LANE_Z);
  const pad = buildDispatchPad(env);
  pad.group.position.set(PAD_X, 0, STOCK_LANE_Z);
  const crates = Array.from({ length: STOCK_UNITS }, () => buildCrate(env));
  const slots = crates.map((_, i) => i);

  const lock = new Mesh(
    new TorusGeometry(0.25, 0.012, 8, 40),
    new MeshBasicMaterial({ color: palette.ok, toneMapped: false }),
  );
  lock.rotation.x = Math.PI / 2;
  const firstOrder = new Mesh(
    new SphereGeometry(0.07, 16, 12),
    new MeshStandardMaterial({ color: palette.accent, emissive: palette.accent, emissiveIntensity: 1.2 }),
  );
  const waitMat = new MeshStandardMaterial({ color: palette.accent, emissive: palette.accent, emissiveIntensity: 1.2 });
  const secondOrder = new Mesh(new SphereGeometry(0.07, 16, 12), waitMat);
  const waitRing = new Mesh(new TorusGeometry(0.13, 0.008, 6, 32), new MeshBasicMaterial({ color: palette.warn, toneMapped: false }));
  secondOrder.add(waitRing);
  stage.scene.add(flashi.group, shelf.group, pad.group, lock, firstOrder, secondOrder, ...crates);

  const eye = new Vector3();
  const at = new Vector3();
  const left = new Vector3();
  const right = new Vector3();
  const face0 = new Vector3();

  return {
    scene: stage.scene,
    camera: stage.camera,
    poke: () => poke.hit(performance.now()),
    update(frame) {
      stage.fit(frame.aspect);
      const s = stockStateAt(frame.ms);
      const sec = frame.ms / 1000;
      flashi.place(s.x, STOCK_LANE_Z, s.heading, frame.dt);
      shelf.slot(0, face0).add(shelf.group.position);

      let pose: Pose = idlePose(sec);
      const carrying = carryPose();
      flashi.look(null);
      flashi.face("idle");
      if (s.seg === "toShelf") pose = mixPose(pose, walkPose(walkPhase(s.distance)), s.walk);
      if (s.seg === "toPad") {
        pose = mixPose(carrying, walkPose(walkPhase(s.distance)), s.walk);
        pose.handL = carrying.handL;
        pose.handR = carrying.handR;
        pose.gripL = carrying.gripL;
        pose.gripR = carrying.gripR;
        pose.twist *= 0.3;
      }
      if (s.seg === "pick") {
        const grab = ease(s.t / PICK_GRABS);
        pose.lean = 0.14 * bell(s.t, 0.3);
        if (s.carry === "holding") pose = mixPose(pose, carrying, ease((s.t - PICK_GRABS) / 0.3));
        else {
          // Facing the shelf, his left tweezer is the one nearer the camera.
          flashi.reachFor("L", at.copy(face0).setZ(face0.z + 0.12), grab);
          flashi.reachFor("R", left.copy(face0).setZ(face0.z - 0.12), grab);
        }
      }
      if (s.seg === "drop") {
        const down = s.carry === "lowering" ? ease(s.t / DROP_LANDS) : 1 - ease((s.t - DROP_LANDS) / 0.4);
        pose = mixPose(pose, carrying, s.carry === "lowering" ? 1 : down);
        pose.lean = 0.26 * down;
        pose.legL = { hip: 0.3 * down, knee: 0.6 * down };
        pose.legR = { hip: 0.3 * down, knee: 0.6 * down };
        if (s.carry === "none") flashi.face("feliz");
      }
      if (s.seg === "sold") {
        pose = mixPose(pose, wavePose(sec), bell(s.t, 0.2));
        flashi.face("feliz");
        flashi.look(visitor(stage.camera, frame.pointer, eye));
      }
      if (s.seg === "restock") flashi.look(face0);
      if (s.seg === "contest") {
        flashi.look(secondOrder.visible ? secondOrder.position : firstOrder.position);
        if (s.t > CONTEST_HOLDS) flashi.face("pensando", Math.floor(sec * 3) % 4);
      }
      flashi.glow(s.onShelf / STOCK_UNITS);
      if (poke.active(performance.now())) flashi.face("feliz");
      flashi.apply(poke.blend(pose, performance.now()), frame.ms, frame.dt);
      flashi.hand("L", left);
      flashi.hand("R", right);

      // Units: on the lane (sliding to the pick face), in his hands, or leaving from the pad.
      const removed = STOCK_UNITS - s.onShelf;
      const inFlight = s.seg === "toPad" || s.seg === "drop" || (s.seg === "pick" && s.carry === "holding");
      crates.forEach((crate, i) => {
        crate.visible = true;
        crate.scale.setScalar(1);
        crate.rotation.set(0, 0, 0);
        if (s.seg === "restock") {
          slots[i] = i;
          crate.scale.setScalar(ease((s.t - 0.4) / 0.25));
        } else if (s.seg === "sold" || i < s.fetch) {
          crate.visible = false;
          return;
        } else if (i === s.fetch && inFlight) {
          crate.position.addVectors(left, right).multiplyScalar(0.5);
          crate.rotation.y = flashi.group.rotation.y;
          if (s.seg === "drop") {
            at.copy(pad.top).add(pad.group.position);
            if (s.carry === "lowering") crate.position.lerp(at, ease(s.t / DROP_LANDS));
            else {
              // Dispatched: the unit lifts off the pad and is gone.
              const gone = ease((s.t - DROP_LANDS) / (1 - DROP_LANDS));
              crate.position.copy(at).setY(at.y + 0.35 * gone);
              crate.scale.setScalar(1 - gone);
            }
          }
          return;
        }
        const target = Math.max(0, i - removed);
        slots[i] = slots[i]! + (target - slots[i]!) * (1 - Math.exp(-6 * frame.dt));
        shelf.slot(slots[i]!, crate.position).add(shelf.group.position);
        crate.rotation.z = -shelf.tilt;
      });
      pad.ring.emissiveIntensity = s.seg === "drop" && s.carry === "none" ? 2.4 * (1 - s.t) + 0.6 : 0.6;

      // The two competing orders.
      const last = crates[STOCK_UNITS - 1]!;
      const contest = s.seg === "contest";
      firstOrder.visible = contest && s.t >= 0.1 && s.t < CONTEST_RESERVES;
      if (firstOrder.visible) arc(ORDER_FROM, last.position, ease((s.t - 0.1) / (CONTEST_RESERVES - 0.1)), 0.2, firstOrder.position);
      lock.visible = s.first === "done" && s.seg !== "sold" && s.seg !== "restock" && last.visible && last.scale.x > 0.5;
      lock.position.copy(last.position);
      lock.rotation.z = sec * 2;
      lock.scale.setScalar(contest ? 1 + 0.5 * Math.max(0, 1 - (s.t - CONTEST_RESERVES) * 8) : 1);

      const waiting = s.second === "flag";
      const served = s.seg === "restock" && s.second === "done";
      secondOrder.visible = (contest && s.t >= 0.35) || waiting || served;
      if (contest && !waiting) arc(ORDER_FROM, HOLD_AT, ease((s.t - 0.35) / (CONTEST_HOLDS - 0.35)), 0.15, secondOrder.position);
      else if (served) {
        const land = ease((s.t - 0.7) / 0.3);
        secondOrder.position.lerpVectors(HOLD_AT, face0, land);
        secondOrder.scale.setScalar(1 - land);
      } else secondOrder.position.copy(HOLD_AT).setY(HOLD_AT.y + 0.05 * Math.sin(sec * 2.4));
      if (!served) secondOrder.scale.setScalar(1);
      const tone = waiting ? palette.warn : palette.accent;
      waitMat.color.setHex(tone);
      waitMat.emissive.setHex(tone);
      waitRing.visible = waiting;
      waitRing.rotation.set(sec * 1.5, sec, 0);
    },
    dispose() {
      flashi.dispose();
      disposeTree(stage.scene);
    },
  };
};
