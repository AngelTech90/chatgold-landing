import { Mesh, MeshStandardMaterial, SphereGeometry, Vector3 } from "three";
import { CHANNELS, chatStateAt, REPLY_LANDS } from "../../story/chat";
import { Flashi } from "../flashi/actor";
import { buildChannelAtom } from "../props/channelAtom";
import { arc, disposeTree, makeStage } from "../props/common";
import { idlePose, presentPose, thinkPose } from "../rig/gestures";
import { bell, clamp01, ease, mixPose, type Pose } from "../rig/pose";
import type { SceneFactory } from "../types";
import { Poke, visitor } from "./shared";

// Animation 1, "no chat left unanswered": the four channel atoms surround Flashi. A message
// leaves one, he catches it with the right tweezer, thinks, and sends the answer back from
// his left hand. The atom flashes when the reply lands.

const HOMES = [
  new Vector3(-1.25, 1.95, -0.25),
  new Vector3(1.25, 1.95, -0.25),
  new Vector3(1.42, 0.8, 0.15),
  new Vector3(-1.42, 0.8, 0.15),
] as const;
const CATCH = new Vector3(-0.34, 1.0, 0.86);

export const chatScene: SceneFactory = (env) => {
  const { palette } = env;
  const stage = makeStage(env, { width: 3.85, height: 2.8, target: new Vector3(0, 1.1, 0) });
  const flashi = new Flashi(env);
  const poke = new Poke();
  const colors = [palette.whatsapp, palette.instagram, palette.messenger, palette.telegram];
  const atoms = CHANNELS.map((_, i) => {
    const atom = buildChannelAtom(env, colors[i]!, i * 1.7 + 0.4);
    atom.group.position.copy(HOMES[i]!);
    atom.group.scale.setScalar(0.92);
    return atom;
  });
  const askMat = new MeshStandardMaterial({ color: 0xffffff, emissive: 0xffffff, emissiveIntensity: 1.1 });
  const ask = new Mesh(new SphereGeometry(0.1, 18, 14), askMat);
  const answer = new Mesh(
    new SphereGeometry(0.1, 18, 14),
    new MeshStandardMaterial({ color: palette.accent, emissive: palette.accent, emissiveIntensity: 1.2 }),
  );
  stage.scene.add(flashi.group, ask, answer, ...atoms.map((a) => a.group));

  const eye = new Vector3();
  const hand = new Vector3();
  const chest = new Vector3();
  const at = new Vector3();

  return {
    scene: stage.scene,
    camera: stage.camera,
    poke: () => poke.hit(performance.now()),
    update(frame) {
      stage.fit(frame.aspect);
      const s = chatStateAt(frame.ms);
      const sec = frame.ms / 1000;
      const home = HOMES[s.channel]!;
      flashi.place(0, 0.3, 0, frame.dt);

      let pose: Pose = idlePose(sec);
      let pulse = 0;
      ask.visible = false;
      answer.visible = false;
      flashi.look(visitor(stage.camera, frame.pointer, eye));
      flashi.face("idle");
      flashi.glow(0.1);

      if (s.seg === "incoming") {
        const fly = ease(s.t);
        arc(home, CATCH, fly, 0.35, at);
        ask.visible = true;
        ask.position.copy(at);
        ask.scale.setScalar(0.4 + 0.6 * clamp01(s.t * 4));
        askMat.color.setHex(colors[s.channel]!);
        askMat.emissive.setHex(colors[s.channel]!);
        pose.gripR = 1 - ease((s.t - 0.8) / 0.2) * 0.8;
        flashi.reachFor("R", s.t > 0.75 ? CATCH : at, ease((s.t - 0.3) / 0.45));
        flashi.look(at);
      } else if (s.seg === "think") {
        pose = mixPose(pose, thinkPose(sec), bell(s.t, 0.25));
        // The message sinks into his chest light while he works out the answer.
        flashi.chest(chest);
        const sink = ease(s.t / 0.45);
        ask.visible = sink < 1;
        ask.position.lerpVectors(CATCH, chest, sink);
        ask.scale.setScalar(1 - sink);
        flashi.reachFor("R", CATCH, 1 - ease(s.t / 0.3));
        flashi.face("pensando", Math.floor(s.t * 4));
        flashi.glow(0.4 + 0.6 * Math.abs(Math.sin(sec * 8)));
      } else if (s.seg === "reply") {
        const offer = presentPose(sec, "L");
        offer.handL.y += 0.16 * ease((s.t - 0.1) / 0.2);
        pose = mixPose(pose, offer, bell(s.t, 0.18));
        const fly = ease((s.t - 0.15) / (REPLY_LANDS - 0.15));
        flashi.apply(pose, frame.ms, 0);
        flashi.hand("L", hand);
        answer.visible = s.t < REPLY_LANDS;
        arc(hand, home, fly, 0.3, answer.position);
        answer.scale.setScalar(0.3 + 0.7 * clamp01(s.t * 6));
        flashi.look(home);
        if (s.t >= REPLY_LANDS) pulse = 1 - (s.t - REPLY_LANDS) / (1 - REPLY_LANDS) * 0.4;
      } else {
        pulse = Math.max(0, 0.6 - s.t * 2.4);
        flashi.face(s.t < 0.55 ? "feliz" : "idle");
        flashi.glow(0.6);
      }

      atoms.forEach((atom, i) => atom.update(sec, i === s.channel ? pulse : 0));
      if (poke.active(performance.now())) flashi.face("feliz");
      flashi.apply(poke.blend(pose, performance.now()), frame.ms, frame.dt);
    },
    dispose() {
      flashi.dispose();
      disposeTree(stage.scene);
    },
  };
};
