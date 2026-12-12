import { Group, Vector3 } from "three";
import { FEATURE_AT } from "../../story/features";
import { emblem, lit, matte, slab, uiCard, type Emblem } from "../props/bits";
import { bell } from "../rig/pose";
import { defineScene } from "./base";

// Flashi inside the app: a big phone with the dashboard's four parts (orders, chats,
// inventory, notices). One at a time, a card pops out of the screen and he explains it.

const MARKS: readonly Emblem[] = ["bag", "bubble", "db", "megaphone"];

export const appScene = defineScene({ width: 3.5, height: 2.6, target: new Vector3(0, 1.1, 0) }, ({ env, scene, flashi }) => {
  const { palette } = env;
  const phone = new Group();
  phone.position.set(0.62, 1.12, -0.25);
  phone.rotation.y = -0.3;
  const screen = slab(0.92, 1.72, 0.012, lit(palette.light ? 0xdfe8d2 : 0x16202b, 0.25), 0.07);
  screen.position.z = 0.045;
  phone.add(slab(1.04, 1.86, 0.08, matte(palette.stripe, 0.4), 0.12), screen);
  const colors = [palette.accent, palette.messenger, palette.gold, palette.warn];
  const cards = MARKS.map((kind, i) => {
    const card = uiCard(env, 0.78, 0.32, colors[i]!, 2);
    const mark = emblem(kind, colors[i]!, env);
    mark.scale.setScalar(0.7);
    mark.position.set(0.25, -0.03, 0.05);
    card.add(mark);
    card.position.set(0, 0.6 - i * 0.4, 0.07);
    phone.add(card);
    return card;
  });
  scene.add(phone);
  const world = new Vector3();
  const gaze = new Vector3();

  return ({ frame, sec }) => {
    const s = FEATURE_AT.app(frame.ms);
    flashi.place(-0.85, 0.4, 0.38, frame.dt);
    phone.position.y = 1.12 + 0.02 * Math.sin(sec * 1.1);
    const step = Math.min(s.step, cards.length - 1);
    const pop = s.phase === "run" ? bell(s.t, 0.18) : 0;
    cards.forEach((card, i) => {
      const out = i === step ? pop : 0;
      card.position.z = 0.07 + 0.42 * out;
      card.scale.setScalar(1 + 0.2 * out);
    });
    phone.updateMatrixWorld(true);
    cards[step]!.getWorldPosition(world);
    flashi.reachFor("L", world, 0.9 * pop);
    flashi.look(gaze.copy(world).lerp(scene.position, 0).lerp(new Vector3(0, 1.4, 4), 0.45));
    flashi.face(pop > 0.5 ? "feliz" : "idle");
    flashi.glow(0.3 + 0.6 * pop);
  };
});
