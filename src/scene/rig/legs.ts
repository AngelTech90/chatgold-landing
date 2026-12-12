import { DIMS, type LegPose, type Pose } from "./pose";

/** Vertical distance from the hip joint down to the ankle for one leg. */
export function legDrop(leg: LegPose): number {
  return DIMS.thigh * Math.cos(leg.hip) + DIMS.shin * Math.cos(leg.hip - leg.knee);
}

/** How far ahead of the hip joint the ankle sits. */
export function legForward(leg: LegPose): number {
  return DIMS.thigh * Math.sin(leg.hip) + DIMS.shin * Math.sin(leg.hip - leg.knee);
}

/**
 * Hip height that plants the lower foot exactly on the ground. Whatever the legs do,
 * Flashi never floats and never sinks: the body rides on the longer leg.
 */
export function hipHeight(pose: Pose): number {
  return Math.max(legDrop(pose.legL), legDrop(pose.legR)) + DIMS.ankle + pose.lift;
}

/** Height of one ankle above the ground for a pose (0 = planted). */
export function footClearance(pose: Pose, side: "L" | "R"): number {
  const leg = side === "L" ? pose.legL : pose.legR;
  return hipHeight(pose) - DIMS.ankle - legDrop(leg);
}
