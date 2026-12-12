import { describe, expect, test } from "bun:test";
import { cheerPose, idlePose, wavePose } from "../src/scene/rig/gestures";
import { handOf, solveArm } from "../src/scene/rig/ik";
import { footClearance, hipHeight, legForward } from "../src/scene/rig/legs";
import { DIMS, mixPose, restPose, v3 } from "../src/scene/rig/pose";
import { HALF_STEP, STRIDE, walkLeg, walkPhase, walkPose } from "../src/scene/rig/walk";

const phases = Array.from({ length: 200 }, (_, i) => i / 200);

describe("walk cycle", () => {
  test("one foot is always planted, neither floats nor sinks", () => {
    for (const p of phases) {
      const pose = walkPose(p);
      const low = Math.min(footClearance(pose, "L"), footClearance(pose, "R"));
      expect(low).toBeCloseTo(0, 9);
      expect(Math.max(footClearance(pose, "L"), footClearance(pose, "R"))).toBeGreaterThanOrEqual(0);
    }
  });

  test("the planted foot does not slide while the body advances", () => {
    // In stance, foot position in the world = body travel + foot offset from the hip: constant.
    const worldFoot = (p: number): number => p * STRIDE + legForward(walkLeg(p));
    const start = worldFoot(0);
    for (let p = 0; p < 0.5; p += 0.01) expect(worldFoot(p)).toBeCloseTo(start, 9);
  });

  test("legs are half a cycle apart and the swing foot clears the ground", () => {
    for (const p of phases) expect(walkPose(p).legR).toEqual(walkLeg(p + 0.5));
    const mid = walkPose(0.25);
    expect(footClearance(mid, "R")).toBeGreaterThan(0.05);
  });

  test("the cycle is continuous at every phase, including the wrap", () => {
    for (const p of phases) {
      const a = walkPose(p);
      const b = walkPose(p + 0.005);
      expect(Math.abs(a.legL.hip - b.legL.hip)).toBeLessThan(0.06);
      expect(Math.abs(a.legL.knee - b.legL.knee)).toBeLessThan(0.08);
      expect(Math.abs(hipHeight(a) - hipHeight(b))).toBeLessThan(0.01);
    }
  });

  test("arms counter-swing the legs", () => {
    const pose = walkPose(0); // left foot forward
    expect(pose.legL.hip).toBeGreaterThan(0);
    expect(pose.handL.z).toBeLessThan(pose.handR.z);
  });

  test("phase follows distance: one stride is one cycle", () => {
    expect(STRIDE).toBeCloseTo(HALF_STEP * 4);
    expect(walkPhase(STRIDE * 2.25)).toBeCloseTo(0.25);
  });
});

describe("arm IK", () => {
  const pole = v3(0.55, -0.35, -1);
  const reach = DIMS.upper + DIMS.fore;

  test("the hand lands on any reachable target", () => {
    for (const target of [v3(0.1, -0.3, 0.2), v3(0.27, 0.33, 0.1), v3(-0.2, 0.2, 0.27), v3(0.2, 0.4, 0.06)]) {
      const hand = handOf(solveArm(target, pole, DIMS.upper, DIMS.fore), DIMS.upper, DIMS.fore);
      expect(hand.x).toBeCloseTo(target.x, 6);
      expect(hand.y).toBeCloseTo(target.y, 6);
      expect(hand.z).toBeCloseTo(target.z, 6);
    }
  });

  test("an out-of-reach target stretches the arm toward it", () => {
    const sol = solveArm(v3(0, 2, 2), pole, DIMS.upper, DIMS.fore);
    const hand = handOf(sol, DIMS.upper, DIMS.fore);
    expect(Math.hypot(hand.x, hand.y, hand.z)).toBeCloseTo(reach * 0.999, 4);
    expect(hand.y).toBeCloseTo(hand.z, 6);
    expect(sol.bend).toBeLessThan(0.12);
  });

  test("the hinge is perpendicular to both bones and never NaN", () => {
    for (const target of [v3(0, -0.46, 0), v3(0, 0, 0.3), v3(0.001, 0.001, -0.3)]) {
      const sol = solveArm(target, pole, DIMS.upper, DIMS.fore);
      const dot = sol.hinge.x * sol.upper.x + sol.hinge.y * sol.upper.y + sol.hinge.z * sol.upper.z;
      expect(Math.abs(dot)).toBeLessThan(1e-6);
      expect(Number.isFinite(sol.bend)).toBe(true);
    }
  });
});

describe("poses", () => {
  test("mixing returns the endpoints and interpolates between", () => {
    const a = restPose();
    const b = cheerPose(0.3);
    expect(mixPose(a, b, 0)).toBe(a);
    expect(mixPose(a, b, 1)).toBe(b);
    expect(mixPose(a, b, 0.5).handL.y).toBeCloseTo((a.handL.y + b.handL.y) / 2);
  });

  test("gestures move the arms: wave lifts the right hand, cheer lifts both and hops", () => {
    expect(wavePose(0.4).handR.y).toBeGreaterThan(0.25);
    expect(wavePose(0.4).handL.y).toBeLessThan(0);
    const cheer = cheerPose(0.3);
    expect(cheer.handL.y).toBeGreaterThan(0.3);
    expect(cheer.handR.y).toBeGreaterThan(0.3);
    expect(cheer.lift).toBeGreaterThan(0);
    expect(idlePose(1).lift).toBe(0);
  });

  test("standing height is the full leg plus the ankle", () => {
    expect(hipHeight(restPose())).toBeCloseTo(DIMS.thigh + DIMS.shin + DIMS.ankle);
  });
});
