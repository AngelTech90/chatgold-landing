import { Group, Matrix4, Vector3 } from "three";
import { disposeTree } from "../props/common";
import { solveArm } from "../rig/ik";
import { hipHeight } from "../rig/legs";
import { clamp, DIMS, type LegPose, type Pose, type Vec3 } from "../rig/pose";
import type { SceneEnv } from "../types";
import type { Expression } from "./expressions";
import { buildFlashi, HEAD_CENTER, TIP, type ArmNodes, type FlashiNodes, type LegNodes } from "./model";

type Side = "L" | "R";

const shortest = (from: number, to: number): number => Math.atan2(Math.sin(to - from), Math.cos(to - from));
const damp = (rate: number, dt: number): number => 1 - Math.exp(-rate * dt);

/**
 * Flashi on stage. Scenes hand him a pose every frame plus optional world-space wishes:
 * where to stand, what to look at, what each tweezer should reach for.
 */
export class Flashi {
  readonly group: Group;
  private readonly nodes: FlashiNodes;
  private heading = 0;
  private placed = false;
  private lookYaw = 0;
  private lookPitch = 0;
  private lookAt: Vector3 | null = null;
  private readonly reach: Record<Side, { at: Vector3; weight: number }> = {
    L: { at: new Vector3(), weight: 0 },
    R: { at: new Vector3(), weight: 0 },
  };
  private level = 0;
  private expression: Expression = "idle";
  private frame = 0;
  private readonly tmp = new Vector3();
  private readonly basis = new Matrix4();
  private readonly ax = new Vector3();
  private readonly ay = new Vector3();
  private readonly az = new Vector3();

  constructor(env: SceneEnv) {
    this.nodes = buildFlashi(env);
    this.group = this.nodes.root;
  }

  /** Stand at (x, z) turning smoothly toward `heading` (0 faces the camera). */
  place(x: number, z: number, heading: number, dt: number): void {
    this.group.position.set(x, 0, z);
    this.heading = this.placed ? this.heading + shortest(this.heading, heading) * damp(9, dt) : heading;
    this.placed = true;
    this.group.rotation.y = this.heading;
  }

  /** World point for the head to follow, or null to face forward. */
  look(target: Vector3 | null): void {
    this.lookAt = target;
  }

  /** Pull a tweezer toward a world point; weight 0 leaves the pose alone. */
  reachFor(side: Side, target: Vector3, weight: number): void {
    this.reach[side].at.copy(target);
    this.reach[side].weight = clamp(weight, 0, 1);
  }

  face(expression: Expression, frame = 0): void {
    this.expression = expression;
    this.frame = frame;
  }

  /** Status light on the chest, 0..1. */
  glow(level: number): void {
    this.level = clamp(level, 0, 1);
  }

  apply(pose: Pose, ms: number, dt: number): void {
    const n = this.nodes;
    n.hips.position.y = hipHeight(pose);
    n.torso.rotation.set(pose.lean, pose.twist, pose.sway, "YXZ");
    this.leg(n.legL, pose.legL);
    this.leg(n.legR, pose.legR);
    n.earL.rotation.z = -0.22 + pose.ears;
    n.earR.rotation.z = 0.22 - pose.ears;
    n.led.emissiveIntensity = 0.4 + 2.2 * this.level;
    const lifted = clamp(pose.lift / 0.2, 0, 1);
    n.shadow.scale.setScalar(1 - 0.3 * lifted);
    this.group.updateMatrixWorld(true);

    let yaw = 0;
    let pitch = 0;
    if (this.lookAt) {
      const v = n.torso.worldToLocal(this.tmp.copy(this.lookAt));
      v.y -= DIMS.neckY + HEAD_CENTER;
      yaw = clamp(Math.atan2(v.x, v.z), -0.95, 0.95);
      pitch = clamp(-Math.atan2(v.y, Math.hypot(v.x, v.z)), -0.5, 0.45);
    }
    const k = damp(7, dt);
    this.lookYaw += (yaw - this.lookYaw) * k;
    this.lookPitch += (pitch - this.lookPitch) * k;
    n.head.rotation.set(pose.headPitch + this.lookPitch, pose.headYaw + this.lookYaw, pose.headRoll, "YXZ");

    this.arm(n.armL, 1, pose.handL, pose.gripL, this.reach.L);
    this.arm(n.armR, -1, pose.handR, pose.gripR, this.reach.R);
    this.reach.L.weight = 0;
    this.reach.R.weight = 0;

    const blinking = this.expression === "idle" && ms % 3700 < 130;
    n.face.show(blinking ? "blink" : this.expression, this.frame);
    this.group.updateMatrixWorld(true);
  }

  /** World position of a tweezer's tips. */
  hand(side: Side, out: Vector3): Vector3 {
    const arm = side === "L" ? this.nodes.armL : this.nodes.armR;
    return arm.hand.localToWorld(out.set(0, -TIP, 0));
  }

  /** World position just above the head (for speech bubbles). */
  crown(out: Vector3): Vector3 {
    return this.nodes.head.localToWorld(out.set(0, HEAD_CENTER + 0.62, 0));
  }

  /** World position of the face (for things that fly to him). */
  chest(out: Vector3): Vector3 {
    return this.nodes.torso.localToWorld(out.set(0, 0.3, 0.3));
  }

  dispose(): void {
    this.nodes.face.dispose();
    disposeTree(this.group);
  }

  private leg(nodes: LegNodes, leg: LegPose): void {
    nodes.hip.rotation.x = -leg.hip;
    nodes.knee.rotation.x = leg.knee;
    nodes.foot.rotation.x = (leg.hip - leg.knee) * 0.9;
  }

  private arm(nodes: ArmNodes, sign: number, hand: Vec3, grip: number, reach: { at: Vector3; weight: number }): void {
    const target = this.tmp.set(sign * hand.x, hand.y, hand.z);
    if (reach.weight > 0) {
      const local = this.nodes.torso.worldToLocal(this.ax.copy(reach.at));
      local.x -= sign * DIMS.shoulderHalf;
      local.y -= DIMS.shoulderY;
      // Aim the wrist short of the point so the tweezer tips land on it.
      local.setLength(Math.max(0.05, local.length() - TIP));
      target.lerp(local, reach.weight);
    }
    const sol = solveArm(target, { x: sign * 0.55, y: -0.35, z: -1 }, DIMS.upper, DIMS.fore);
    this.ax.set(sol.hinge.x, sol.hinge.y, sol.hinge.z);
    this.ay.set(-sol.upper.x, -sol.upper.y, -sol.upper.z);
    this.az.crossVectors(this.ax, this.ay);
    nodes.shoulder.quaternion.setFromRotationMatrix(this.basis.makeBasis(this.ax, this.ay, this.az));
    const along = sol.fore.x * sol.upper.x + sol.fore.y * sol.upper.y + sol.fore.z * sol.upper.z;
    const across = sol.fore.x * this.az.x + sol.fore.y * this.az.y + sol.fore.z * this.az.z;
    nodes.elbow.rotation.x = Math.atan2(-across, along);
    const open = 0.08 + 0.5 * clamp(grip, 0, 1);
    nodes.prongA.rotation.z = open;
    nodes.prongB.rotation.z = -open;
  }
}
