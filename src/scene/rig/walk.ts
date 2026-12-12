import { DIMS, restPose, v3, type LegPose, type Pose } from "./pose";

const TAU = Math.PI * 2;
const LEG = DIMS.thigh + DIMS.shin;

/** Half a step: how far ahead of the hip a foot lands. */
export const HALF_STEP = 0.17;
/** Ground covered by one full cycle (left step + right step). */
export const STRIDE = HALF_STEP * 4;
/** Comfortable walking speed in scene units per second. */
export const WALK_SPEED = 0.95;

const SWING = Math.asin(HALF_STEP / LEG);
const KNEE_LIFT = 1.05;

const frac = (v: number): number => v - Math.floor(v);

/**
 * One leg over a cycle. First half is stance: the leg is straight and the foot moves back at
 * constant speed, so with the body advancing STRIDE per cycle the planted foot does not slide.
 * Second half is swing: the knee folds and the foot comes forward.
 */
export function walkLeg(phase: number): LegPose {
  const p = frac(phase);
  if (p < 0.5) {
    const u = p / 0.5;
    const footZ = HALF_STEP * (1 - 2 * u);
    return { hip: Math.asin(footZ / LEG), knee: 0 };
  }
  const u = (p - 0.5) / 0.5;
  return { hip: -SWING * Math.cos(Math.PI * u), knee: KNEE_LIFT * Math.sin(Math.PI * u) ** 1.3 };
}

/** Walk phase for a distance travelled along the path. */
export const walkPhase = (distance: number): number => frac(distance / STRIDE);

/**
 * Full-body walk pose. Arms counter-swing the legs, shoulders twist against the hips,
 * the head stays on the heading, the ears bounce twice per cycle.
 */
export function walkPose(phase: number): Pose {
  const p = frac(phase);
  const c = Math.cos(TAU * p);
  const s = Math.sin(TAU * p);
  const pose = restPose();
  pose.legL = walkLeg(p);
  pose.legR = walkLeg(p + 0.5);
  pose.lean = 0.07;
  pose.twist = 0.12 * c;
  pose.sway = 0.035 * s;
  pose.headYaw = -0.1 * c;
  pose.headRoll = -0.02 * s;
  pose.headPitch = 0.02 * Math.cos(2 * TAU * p);
  pose.handL = v3(0.07, -0.4 + 0.035 * Math.abs(c), -0.17 * c + 0.03);
  pose.handR = v3(0.07, -0.4 + 0.035 * Math.abs(c), 0.17 * c + 0.03);
  pose.ears = 0.12 * Math.sin(2 * TAU * p);
  return pose;
}
