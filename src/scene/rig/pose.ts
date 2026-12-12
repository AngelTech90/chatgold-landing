// Flashi's pose: plain numbers, no three.js, so every clip is pure and unit-tested.
// Conventions: Flashi faces +Z, his left is +X. Angles in radians.

export interface Vec3 {
  x: number;
  y: number;
  z: number;
}

export interface LegPose {
  /** Thigh swing, positive = forward. */
  hip: number;
  /** Knee bend, positive = shin folds back. */
  knee: number;
}

export interface Pose {
  /** Torso pitch (positive leans forward), yaw and roll. */
  lean: number;
  twist: number;
  sway: number;
  /** Extra height above the planted-foot height (hops). */
  lift: number;
  headYaw: number;
  headPitch: number;
  headRoll: number;
  /** Hand targets relative to each shoulder: x = outward, y = up, z = forward. */
  handL: Vec3;
  handR: Vec3;
  /** Tweezer opening, 0 closed to 1 open. */
  gripL: number;
  gripR: number;
  legL: LegPose;
  legR: LegPose;
  /** Ear wiggle. */
  ears: number;
}

/** Limb lengths shared by the model, the solver and the tests. */
export const DIMS = {
  thigh: 0.2,
  shin: 0.2,
  ankle: 0.075,
  upper: 0.23,
  fore: 0.23,
  hipHalf: 0.15,
  shoulderHalf: 0.385,
  shoulderY: 0.4,
  neckY: 0.5,
} as const;

export const v3 = (x: number, y: number, z: number): Vec3 => ({ x, y, z });
export const lerp = (a: number, b: number, w: number): number => a + (b - a) * w;
export const clamp = (v: number, lo: number, hi: number): number => Math.min(hi, Math.max(lo, v));
export const clamp01 = (v: number): number => clamp(v, 0, 1);
/** Smoothstep on 0..1. */
export const ease = (t: number): number => {
  const c = clamp01(t);
  return c * c * (3 - 2 * c);
};
/** 0 → 1 → 0 window over 0..1 with eased edges of width `edge`. */
export const bell = (t: number, edge = 0.25): number => ease(t / edge) * ease((1 - t) / edge);

export const lerpV = (a: Vec3, b: Vec3, w: number): Vec3 => v3(lerp(a.x, b.x, w), lerp(a.y, b.y, w), lerp(a.z, b.z, w));

export function restPose(): Pose {
  return {
    lean: 0,
    twist: 0,
    sway: 0,
    lift: 0,
    headYaw: 0,
    headPitch: 0,
    headRoll: 0,
    handL: v3(0.06, -0.42, 0.05),
    handR: v3(0.06, -0.42, 0.05),
    gripL: 0.35,
    gripR: 0.35,
    legL: { hip: 0, knee: 0 },
    legR: { hip: 0, knee: 0 },
    ears: 0,
  };
}

/** Blend two poses; w = 0 returns a, w = 1 returns b. */
export function mixPose(a: Pose, b: Pose, w: number): Pose {
  if (w <= 0) return a;
  if (w >= 1) return b;
  return {
    lean: lerp(a.lean, b.lean, w),
    twist: lerp(a.twist, b.twist, w),
    sway: lerp(a.sway, b.sway, w),
    lift: lerp(a.lift, b.lift, w),
    headYaw: lerp(a.headYaw, b.headYaw, w),
    headPitch: lerp(a.headPitch, b.headPitch, w),
    headRoll: lerp(a.headRoll, b.headRoll, w),
    handL: lerpV(a.handL, b.handL, w),
    handR: lerpV(a.handR, b.handR, w),
    gripL: lerp(a.gripL, b.gripL, w),
    gripR: lerp(a.gripR, b.gripR, w),
    legL: { hip: lerp(a.legL.hip, b.legL.hip, w), knee: lerp(a.legL.knee, b.legL.knee, w) },
    legR: { hip: lerp(a.legR.hip, b.legR.hip, w), knee: lerp(a.legR.knee, b.legR.knee, w) },
    ears: lerp(a.ears, b.ears, w),
  };
}
