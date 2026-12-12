import { Group, Vector3 } from "three";
import { emblem, halo, lit, matte, slab, type Emblem } from "../props/bits";
import { ease, mixPose } from "../rig/pose";
import { WALK_SPEED, walkPhase, walkPose } from "../rig/walk";
import { defineScene } from "./base";

// Who it is for: six little shops in a row (store, food, clinic, delivery fleet, agency,
// creator). Flashi walks to the one the visitor picked and points up at its sign.

export const BUSINESS_MARKS: readonly Emblem[] = ["bag", "bread", "cross", "moto", "megaphone", "play"];
const GAP = 0.8;
const LANE_Z = 0.75;
const ROW_Z = -0.35;
/** He stops beside the shop, not in front of it. */
const ASIDE = 0.34;

export const businessScene = defineScene({ width: 5.9, height: 2.3, target: new Vector3(-0.1, 0.95, 0.1) }, ({ env, scene, flashi }) => {
  const { palette } = env;
  const shops = BUSINESS_MARKS.map((kind, i) => {
    const x = (i - (BUSINESS_MARKS.length - 1) / 2) * GAP;
    const shop = new Group();
    const awning = lit(palette.shell, 0.15);
    const body = slab(0.46, 0.5, 0.38, matte(palette.steelDark, 0.6), 0.04);
    body.position.y = 0.25;
    const roof = slab(0.54, 0.09, 0.46, awning, 0.03);
    roof.position.y = 0.53;
    const door = slab(0.13, 0.24, 0.02, lit(palette.accent, 0.5), 0.02);
    door.position.set(0, 0.13, 0.19);
    const sign = emblem(kind, palette.accent, env);
    sign.position.y = 1.02;
    const ring = halo(0.26, palette.ok, 0.008);
    ring.position.y = 1.02;
    shop.add(body, roof, door, sign, ring);
    shop.position.set(x, 0, ROW_Z);
    shop.scale.setScalar(1.3);
    scene.add(shop);
    return { x, sign, ring, awning };
  });
  let x = shops[0]!.x - ASIDE;
  let walked = 0;
  let heading = 0;
  const signAt = new Vector3();

  return ({ frame, sec, pose }) => {
    const pick = Math.max(0, Math.min(shops.length - 1, Number(frame.pick) || 0));
    const goal = shops[pick]!.x - ASIDE;
    const gap = goal - x;
    const step = Math.sign(gap) * Math.min(Math.abs(gap), WALK_SPEED * 1.5 * frame.dt);
    x += step;
    walked += Math.abs(step);
    const moving = Math.abs(gap) > 0.01;
    // Ease out of the walk over the last few centimetres, so he settles instead of stopping dead.
    const stride = moving ? ease(Math.abs(gap) / 0.12) : 0;
    heading = moving ? (gap > 0 ? Math.PI / 2 : -Math.PI / 2) : 0;
    flashi.place(x, LANE_Z, heading, frame.dt);
    if (stride > 0) Object.assign(pose, mixPose(pose, walkPose(walkPhase(walked)), stride));
    shops.forEach(({ sign, ring, awning }, i) => {
      const on = i === pick && !moving;
      sign.rotation.y = on ? sec * 1.4 : 0.3 * Math.sin(sec * 0.8 + i);
      sign.scale.setScalar(sign.scale.x + ((on ? 1.5 : 0.95) - sign.scale.x) * (1 - Math.exp(-8 * frame.dt)));
      ring.visible = on;
      ring.rotation.set(sec, sec * 0.7, 0);
      awning.emissiveIntensity = i === pick ? 0.6 : 0.15;
    });
    if (!moving) {
      signAt.set(shops[pick]!.x, 1.33, ROW_Z + 0.2);
      flashi.reachFor("L", signAt, 0.85);
      flashi.face("feliz");
    } else flashi.look(null);
    flashi.glow(moving ? 0.3 : 0.9);
  };
});
