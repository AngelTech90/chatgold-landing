import { Group, Vector3 } from "three";
import { emblem, lit, matte, slab, type Emblem } from "../props/bits";
import { presentPose } from "../rig/gestures";
import { mixPose } from "../rig/pose";
import { defineScene } from "./base";

// Plans: four cards turn around Flashi like a carousel. The one the visitor picked (the
// stage's `data-pick`, 0 to 3) swings to the front right, grows and lights up, and he
// presents it. The others pass behind him.

export const PLAN_MARKS: readonly Emblem[] = ["bubble", "shop", "film", "people"];
const RADIUS = 1.18;
/** Where the picked card rests: a little right of straight ahead, so it never hides him. */
const FRONT = 0.62;
const QUARTER = Math.PI / 2;

const shortest = (from: number, to: number): number => Math.atan2(Math.sin(to - from), Math.cos(to - from));

export const plansScene = defineScene({ width: 3.3, height: 2.6, target: new Vector3(0.15, 1.05, 0) }, ({ env, scene, flashi }) => {
  const { palette } = env;
  const colors = [palette.accent, palette.telegram, palette.gold, palette.chart[3]!];
  const cards = PLAN_MARKS.map((kind, i) => {
    const card = new Group();
    const rim = lit(colors[i]!, 0.6);
    const panel = matte(palette.light ? 0xffffff : 0x1d2733, 0.35);
    const mark = emblem(kind, colors[i]!, env);
    mark.scale.setScalar(1.55);
    mark.position.set(0, 0.12, 0.07);
    const price = slab(0.3, 0.05, 0.012, lit(colors[i]!, 0.9), 0.012);
    price.position.set(0, -0.2, 0.03);
    const line = slab(0.42, 0.035, 0.012, matte(palette.steel, 0.5), 0.01);
    line.position.set(0, -0.3, 0.03);
    const back = slab(0.7, 0.94, 0.03, rim, 0.07);
    back.position.z = -0.014;
    card.add(back, slab(0.64, 0.88, 0.04, panel, 0.06), mark, price, line);
    scene.add(card);
    return { card, rim };
  });
  let turn = FRONT;
  const picked = new Vector3();
  const gaze = new Vector3();

  return ({ frame, sec, pose }) => {
    const pick = Math.max(0, Math.min(cards.length - 1, Number(frame.pick) || 0));
    flashi.place(-0.1, 0, 0.3, frame.dt);
    turn += shortest(turn, FRONT - pick * QUARTER) * (1 - Math.exp(-5 * frame.dt));
    cards.forEach(({ card, rim }, i) => {
      const a = turn + i * QUARTER;
      const on = i === pick;
      card.position.set(Math.sin(a) * RADIUS, 1.08 + 0.05 * Math.sin(sec * 1.2 + i * 1.7), Math.cos(a) * RADIUS);
      // Always facing the visitor, turned a little the way it travels.
      card.rotation.y = 0.45 * Math.sin(a);
      const target = on ? 1.14 : 0.86;
      card.scale.setScalar(card.scale.x + (target - card.scale.x) * (1 - Math.exp(-8 * frame.dt)));
      rim.emissiveIntensity = on ? 1.5 + 0.3 * Math.sin(sec * 3) : 0.35;
    });
    picked.copy(cards[pick]!.card.position);
    Object.assign(pose, mixPose(pose, presentPose(sec, "L"), 1));
    flashi.reachFor("L", picked, 0.6);
    flashi.look(gaze.copy(picked).lerp(new Vector3(0, 1.4, 4), 0.5));
    flashi.face("feliz");
    flashi.glow(0.4 + 0.2 * pick);
  };
});
