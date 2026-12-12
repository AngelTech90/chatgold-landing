import { restPose, v3, type Pose } from "./pose";

// Every gesture is a pure function of its own local time in seconds.

/** Standing: breathing, a slow weight shift, hands barely moving. */
export function idlePose(t: number): Pose {
  const pose = restPose();
  const breath = Math.sin(t * 1.9);
  pose.sway = 0.018 * Math.sin(t * 0.8);
  pose.lean = 0.01 * breath;
  pose.headRoll = 0.03 * Math.sin(t * 0.7 + 1);
  pose.handL = v3(0.07 + 0.008 * breath, -0.42 + 0.008 * breath, 0.05);
  pose.handR = v3(0.07 + 0.008 * breath, -0.42 + 0.008 * breath, 0.05);
  return pose;
}

/** Right hand up beside the head, forearm sweeping. */
export function wavePose(t: number): Pose {
  const pose = idlePose(t);
  const sweep = Math.sin(t * 9.5);
  pose.handR = v3(0.27 + 0.1 * sweep, 0.33 + 0.02 * Math.abs(sweep), 0.1);
  pose.gripR = 0.9;
  pose.headRoll = -0.14;
  pose.sway = -0.05;
  pose.ears = 0.2 * sweep;
  return pose;
}

/** Both arms up and a hop: the "¡Vendió!" celebration. */
export function cheerPose(t: number): Pose {
  const pose = restPose();
  const hop = Math.abs(Math.sin(t * 5.2));
  const crouch = 1 - hop;
  const shake = Math.sin(t * 15);
  pose.lift = 0.16 * hop ** 0.8;
  pose.legL = { hip: 0.34 * crouch, knee: 0.68 * crouch };
  pose.legR = { hip: 0.34 * crouch, knee: 0.68 * crouch };
  pose.handL = v3(0.2 + 0.03 * shake, 0.4, 0.06);
  pose.handR = v3(0.2 - 0.03 * shake, 0.4, 0.06);
  pose.gripL = 1;
  pose.gripR = 1;
  pose.headPitch = -0.16;
  pose.lean = -0.05;
  pose.ears = 0.3 * shake;
  return pose;
}

/** Right tweezer to the chin, head tilted: thinking while the dots load. */
export function thinkPose(t: number): Pose {
  const pose = idlePose(t);
  pose.handR = v3(-0.2, 0.2 + 0.01 * Math.sin(t * 4), 0.27);
  pose.gripR = 0.15;
  pose.headRoll = 0.13;
  pose.headPitch = -0.08;
  return pose;
}

/** Both hands forward at chest height, holding a box. */
export function carryPose(): Pose {
  const pose = restPose();
  pose.handL = v3(-0.2, -0.13, 0.33);
  pose.handR = v3(-0.2, -0.13, 0.33);
  pose.gripL = 0.1;
  pose.gripR = 0.1;
  pose.lean = -0.04;
  return pose;
}

/** One hand held out, palm side up, offering something. */
export function presentPose(t: number, side: "L" | "R"): Pose {
  const pose = idlePose(t);
  const hand = v3(0.1, -0.02 + 0.012 * Math.sin(t * 2.4), 0.34);
  if (side === "L") {
    pose.handL = hand;
    pose.gripL = 1;
  } else {
    pose.handR = hand;
    pose.gripR = 1;
  }
  pose.headPitch = 0.06;
  return pose;
}

/** Arms open and low, head shaking: something did not match. */
export function shrugPose(t: number): Pose {
  const pose = idlePose(t);
  pose.handL = v3(0.3, -0.18, 0.14);
  pose.handR = v3(0.3, -0.18, 0.14);
  pose.gripL = 1;
  pose.gripR = 1;
  pose.headYaw = 0.32 * Math.sin(t * 8.5);
  pose.headPitch = 0.1;
  pose.ears = -0.25;
  return pose;
}
