import { clamp, v3, type Vec3 } from "./pose";

export interface ArmSolution {
  /** Unit direction of the upper arm. */
  upper: Vec3;
  /** Unit direction of the forearm. */
  fore: Vec3;
  /** Unit hinge axis of the elbow (normal of the bend plane). */
  hinge: Vec3;
  /** Elbow bend in radians, 0 = straight. */
  bend: number;
}

const dot = (a: Vec3, b: Vec3): number => a.x * b.x + a.y * b.y + a.z * b.z;
const scale = (a: Vec3, k: number): Vec3 => v3(a.x * k, a.y * k, a.z * k);
const add = (a: Vec3, b: Vec3): Vec3 => v3(a.x + b.x, a.y + b.y, a.z + b.z);
const sub = (a: Vec3, b: Vec3): Vec3 => v3(a.x - b.x, a.y - b.y, a.z - b.z);
const len = (a: Vec3): number => Math.hypot(a.x, a.y, a.z);
const cross = (a: Vec3, b: Vec3): Vec3 => v3(a.y * b.z - a.z * b.y, a.z * b.x - a.x * b.z, a.x * b.y - a.y * b.x);
const unit = (a: Vec3): Vec3 => {
  const l = len(a);
  return l > 1e-9 ? scale(a, 1 / l) : v3(0, -1, 0);
};

/**
 * Two-bone analytic IK. `target` is the hand position relative to the shoulder; `pole` says
 * which way the elbow should point. Out-of-reach targets are clamped, so the hand stretches
 * toward them instead of snapping.
 */
export function solveArm(target: Vec3, pole: Vec3, l1: number, l2: number): ArmSolution {
  const raw = len(target);
  const d = clamp(raw, Math.abs(l1 - l2) + 1e-3, (l1 + l2) * 0.999);
  const n = unit(target);
  // Pole made perpendicular to the shoulder-hand line; fall back if they are parallel.
  let p = sub(pole, scale(n, dot(pole, n)));
  if (len(p) < 1e-4) p = sub(v3(0, 0, -1), scale(n, -n.z));
  if (len(p) < 1e-4) p = v3(1, 0, 0);
  p = unit(p);
  const a = Math.acos(clamp((l1 * l1 + d * d - l2 * l2) / (2 * l1 * d), -1, 1));
  const upper = unit(add(scale(n, Math.cos(a)), scale(p, Math.sin(a))));
  const fore = unit(sub(scale(n, d), scale(upper, l1)));
  const hinge = unit(cross(n, p));
  const bend = Math.acos(clamp(dot(upper, fore), -1, 1));
  return { upper, fore, hinge, bend };
}

/** Where the hand ends up for a solution (for tests and debugging). */
export function handOf(sol: ArmSolution, l1: number, l2: number): Vec3 {
  return add(scale(sol.upper, l1), scale(sol.fore, l2));
}
