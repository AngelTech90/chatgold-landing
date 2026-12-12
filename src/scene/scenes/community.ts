import { Vector3 } from "three";
import { COMMUNITY_SPAM, FEATURE_AT } from "../../story/features";
import { emblem, lit, orb, uiCard, type Emblem } from "../props/bits";
import { buildChannelAtom } from "../props/channelAtom";
import { arc } from "../props/common";
import { presentPose, shrugPose, thinkPose } from "../rig/gestures";
import { bell, clamp01, ease, mixPose } from "../rig/pose";
import { defineScene } from "./base";

// Community management: comments and posts from four places land in one inbox. Flashi
// catches each, answers three of them back where they came from, and hides the spam.

const HOMES = [new Vector3(-1.35, 1.95, -0.25), new Vector3(1.35, 1.95, -0.25), new Vector3(-1.52, 0.95, 0.1), new Vector3(1.52, 0.95, 0.1)] as const;
const MARKS: readonly Emblem[] = ["bubble", "play", "people", "people"];
const CATCH = new Vector3(-0.34, 1.0, 0.86);
const IN = 0.42;
const OUT = 0.62;

export const communityScene = defineScene({ width: 3.9, height: 2.8, target: new Vector3(0, 1.1, 0.1) }, ({ env, scene, flashi }) => {
  const { palette } = env;
  const colors = [palette.instagram, palette.tiktok, palette.skool, palette.whatsapp];
  const atoms = HOMES.map((home, i) => {
    const atom = buildChannelAtom(env, colors[i]!, i * 1.3 + 0.2, emblem(MARKS[i]!, colors[i]!, env));
    atom.group.position.copy(home);
    atom.group.scale.setScalar(0.9);
    return atom;
  });
  const incoming = lit(0xffffff, 1.1);
  const ask = orb(0.1, incoming);
  const answer = orb(0.1, lit(palette.accent, 1.2));
  // The one inbox: a card per handled item, fanned at his feet.
  const cards = colors.map((color, i) => {
    const card = uiCard(env, 0.36, 0.26, i === COMMUNITY_SPAM ? palette.warn : color, 2);
    card.position.set((i - 1.5) * 0.4, 0.2, 1.05);
    card.rotation.x = -0.75;
    return card;
  });
  scene.add(ask, answer, ...cards, ...atoms.map((a) => a.group));
  const hand = new Vector3();
  const at = new Vector3();

  return ({ frame, sec, pose }) => {
    const s = FEATURE_AT.community(frame.ms);
    flashi.place(0, 0.3, 0, frame.dt);
    const running = s.phase === "run";
    const step = Math.min(s.step, HOMES.length - 1);
    const home = HOMES[step]!;
    const spam = step === COMMUNITY_SPAM;
    let pulse = 0;
    ask.visible = false;
    answer.visible = false;
    cards.forEach((card, i) => {
      const shown = i < s.done ? 1 : running && i === step ? ease((s.t - OUT) / 0.2) : 0;
      // The spam card shows up flagged and is put away while the others stay.
      const gone = i === COMMUNITY_SPAM && s.phase === "hold" ? ease(s.phaseT * 2.5) : 0;
      card.scale.setScalar(Math.max(0.001, shown * (1 - gone)));
      card.visible = shown > 0.01 && gone < 0.99;
    });
    if (running && s.t < IN) {
      const fly = ease(s.t / IN);
      arc(home, CATCH, fly, 0.35, at);
      ask.visible = true;
      ask.position.copy(at);
      ask.scale.setScalar(0.4 + 0.6 * clamp01(s.t * 8));
      incoming.color.setHex(colors[step]!);
      incoming.emissive.setHex(colors[step]!);
      flashi.reachFor("R", s.t > IN * 0.75 ? CATCH : at, ease((s.t - 0.1) / 0.2));
      flashi.look(at);
    } else if (running && s.t < OUT) {
      Object.assign(pose, mixPose(pose, thinkPose(sec), 1));
      flashi.face("pensando", Math.floor(((s.t - IN) / (OUT - IN)) * 4));
      flashi.glow(0.7);
      ask.visible = true;
      ask.position.copy(CATCH);
      ask.scale.setScalar(1 - 0.6 * ease((s.t - IN) / (OUT - IN)));
      if (spam) {
        incoming.color.setHex(palette.warn);
        incoming.emissive.setHex(palette.warn);
      }
    } else if (running) {
      const q = (s.t - OUT) / (1 - OUT);
      if (spam) {
        Object.assign(pose, mixPose(pose, shrugPose(q * 2), bell(q, 0.2)));
        flashi.face("ups");
      } else {
        Object.assign(pose, mixPose(pose, presentPose(sec, "L"), bell(q, 0.2)));
        flashi.look(home);
        pulse = q > 0.75 ? 1 : 0;
      }
    } else if (s.phase === "hold") flashi.face("feliz");
    atoms.forEach((atom, i) => atom.update(sec, running && i === step ? pulse : 0));
    return () => {
      if (!running || s.t < OUT || spam) return;
      const q = (s.t - OUT) / (1 - OUT);
      flashi.hand("L", hand);
      answer.visible = q < 0.78;
      arc(hand, home, ease(q / 0.78), 0.3, answer.position);
    };
  };
});
