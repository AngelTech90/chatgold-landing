import {
  CapsuleGeometry,
  CylinderGeometry,
  Group,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  PlaneGeometry,
  SphereGeometry,
  type BufferGeometry,
  type Material,
} from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { groundBlob, radialTexture } from "../props/common";
import { DIMS } from "../rig/pose";
import type { SceneEnv } from "../types";
import { FaceScreen } from "./face";

// Flashi: cubic funko-style tiger robot. Big rounded head with the black screen face,
// tiger ears and stripes (never on the screen), lime joints, cylindrical limbs, tweezer hands.
// Every limb hangs from a pivot group so the rig can drive it.

export interface ArmNodes {
  shoulder: Group;
  elbow: Group;
  hand: Group;
  prongA: Group;
  prongB: Group;
}

export interface LegNodes {
  hip: Group;
  knee: Group;
  foot: Group;
}

export interface FlashiNodes {
  root: Group;
  hips: Group;
  torso: Group;
  head: Group;
  earL: Group;
  earR: Group;
  armL: ArmNodes;
  armR: ArmNodes;
  legL: LegNodes;
  legR: LegNodes;
  led: MeshStandardMaterial;
  shadow: Mesh;
  face: FaceScreen;
}

/** Height of the head centre above the neck pivot. */
export const HEAD_CENTER = 0.42;
/** Tweezer tips sit this far past the wrist. */
export const TIP = 0.13;

export function buildFlashi(env: SceneEnv): FlashiNodes {
  const { palette, budget } = env;
  const hi = budget.detail === "high";
  const seg = hi ? 5 : 3;
  const round = hi ? 20 : 12;

  const shell = new MeshStandardMaterial({ color: palette.shell, roughness: 0.42, metalness: 0.05 });
  const stripe = new MeshStandardMaterial({ color: palette.stripe, roughness: 0.55 });
  const belly = new MeshStandardMaterial({ color: palette.belly, roughness: 0.6 });
  const joint = new MeshStandardMaterial({
    color: palette.joint,
    emissive: palette.joint,
    emissiveIntensity: palette.light ? 0.15 : 0.4,
    roughness: 0.3,
  });
  const steel = new MeshStandardMaterial({ color: palette.steel, roughness: 0.4, metalness: 0.15 });
  const screen = new MeshStandardMaterial({ color: palette.screen, roughness: 0.12, metalness: 0.35 });
  const led = new MeshStandardMaterial({ color: palette.joint, emissive: palette.joint, emissiveIntensity: 1 });

  const mesh = (geometry: BufferGeometry, material: Material, x = 0, y = 0, z = 0): Mesh => {
    const m = new Mesh(geometry, material);
    m.position.set(x, y, z);
    return m;
  };
  const group = (x = 0, y = 0, z = 0, ...children: (Mesh | Group)[]): Group => {
    const g = new Group();
    g.position.set(x, y, z);
    if (children.length) g.add(...children);
    return g;
  };
  const box = (w: number, h: number, d: number, r: number): RoundedBoxGeometry =>
    new RoundedBoxGeometry(w, h, d, seg, r);
  const ball = (r: number): SphereGeometry => new SphereGeometry(r, round, Math.max(8, round - 6));

  // Head: screen bezel and face on the front, ears and stripes on the shell.
  const face = new FaceScreen(palette.faceInk);
  const head = group(0, DIMS.neckY);
  head.add(
    mesh(box(0.98, 0.8, 0.8, 0.2), shell, 0, HEAD_CENTER, 0),
    mesh(box(0.82, 0.58, 0.05, 0.1), screen, 0, HEAD_CENTER, 0.395),
    mesh(new PlaneGeometry(0.7, 0.4375), new MeshBasicMaterial({ map: face.texture, toneMapped: false }), 0, HEAD_CENTER, 0.4215),
    mesh(new CylinderGeometry(0.13, 0.15, 0.06, round), stripe, 0, 0, 0),
  );
  const topY = HEAD_CENTER + 0.392;
  for (const [x, depth] of [[-0.21, 0.3], [0, 0.42], [0.21, 0.3]] as const) {
    head.add(mesh(box(0.085, 0.03, depth, 0.012), stripe, x, topY, -0.08));
  }
  for (const side of [-1, 1]) {
    for (const [y, depth] of [[0.14, 0.3], [-0.07, 0.22]] as const) {
      const bar = mesh(box(0.03, 0.085, depth, 0.012), stripe, side * 0.482, HEAD_CENTER + y, -0.06);
      bar.rotation.x = 0.12;
      head.add(bar);
    }
  }
  // Stripes down the back of the head, so he reads as a tiger from behind too.
  for (const [x, height] of [[-0.22, 0.26], [0, 0.4], [0.22, 0.26]] as const) {
    head.add(mesh(box(0.085, height, 0.03, 0.012), stripe, x, HEAD_CENTER + 0.4 - height / 2 - 0.06, -0.392));
  }
  const ear = (side: number): Group => {
    const outer = mesh(ball(0.15), shell, 0, 0.08, 0);
    outer.scale.set(1, 1, 0.45);
    const inner = mesh(ball(0.085), joint, 0, 0.08, 0.045);
    inner.scale.set(1, 1, 0.35);
    return group(side * 0.33, HEAD_CENTER + 0.36, -0.04, outer, inner);
  };
  const earL = ear(1);
  const earR = ear(-1);
  head.add(earL, earR);

  // Torso: belly plate, status light, side stripes.
  const torso = group();
  torso.add(
    mesh(box(0.6, 0.5, 0.42, 0.13), shell, 0, 0.26, 0),
    mesh(box(0.34, 0.26, 0.03, 0.012), belly, 0, 0.23, 0.2),
    mesh(ball(0.028), led, 0, 0.41, 0.205),
    head,
  );
  for (const side of [-1, 1]) {
    for (const y of [0.34, 0.2]) torso.add(mesh(box(0.03, 0.07, 0.24, 0.012), stripe, side * 0.292, y, -0.02));
    torso.add(mesh(box(0.2, 0.06, 0.03, 0.012), stripe, side * 0.13, 0.33, -0.202));
  }

  const upperLen = DIMS.upper;
  const foreLen = DIMS.fore;
  const arm = (side: number): ArmNodes => {
    const prong = (dir: number): Group => {
      const blade = mesh(box(0.03, TIP, 0.045, 0.012), steel, dir * 0.012, -TIP / 2 - 0.02, 0);
      const tip = mesh(ball(0.02), joint, dir * 0.012, -TIP - 0.015, 0);
      return group(dir * 0.02, 0, 0, blade, tip);
    };
    const prongA = prong(1);
    const prongB = prong(-1);
    const hand = group(0, -foreLen, 0, mesh(ball(0.045), stripe), prongA, prongB);
    const elbow = group(
      0,
      -upperLen,
      0,
      mesh(ball(0.06), joint),
      mesh(new CapsuleGeometry(0.05, foreLen - 0.1, 4, round), shell, 0, -foreLen / 2, 0),
      mesh(new CylinderGeometry(0.054, 0.054, 0.04, round), stripe, 0, -foreLen / 2, 0),
      hand,
    );
    const shoulder = group(
      side * DIMS.shoulderHalf,
      DIMS.shoulderY,
      0,
      mesh(ball(0.078), joint),
      mesh(new CapsuleGeometry(0.052, upperLen - 0.1, 4, round), shell, 0, -upperLen / 2, 0),
      elbow,
    );
    torso.add(shoulder);
    return { shoulder, elbow, hand, prongA, prongB };
  };

  const hips = group();
  hips.add(mesh(box(0.44, 0.14, 0.34, 0.06), stripe, 0, 0.01, 0), torso);
  const leg = (side: number): LegNodes => {
    const foot = group(
      0,
      -DIMS.shin,
      0,
      mesh(ball(0.05), joint),
      mesh(box(0.17, 0.075, 0.26, 0.034), steel, 0, -DIMS.ankle + 0.0375, 0.045),
    );
    const knee = group(
      0,
      -DIMS.thigh,
      0,
      mesh(ball(0.058), joint),
      mesh(new CapsuleGeometry(0.058, DIMS.shin - 0.1, 4, round), shell, 0, -DIMS.shin / 2, 0),
      mesh(new CylinderGeometry(0.062, 0.062, 0.035, round), stripe, 0, -DIMS.shin / 2, 0),
      foot,
    );
    const hip = group(
      side * DIMS.hipHalf,
      0,
      0,
      mesh(ball(0.07), joint),
      mesh(new CapsuleGeometry(0.064, DIMS.thigh - 0.1, 4, round), shell, 0, -DIMS.thigh / 2, 0),
      knee,
    );
    hips.add(hip);
    return { hip, knee, foot };
  };

  const shadow = groundBlob(radialTexture(0x000000, 0.75), 1.25, palette.light ? 0.35 : 0.6);
  shadow.position.y = 0.004;
  const root = group(0, 0, 0, hips, shadow);
  return { root, hips, torso, head, earL, earR, armL: arm(1), armR: arm(-1), legL: leg(1), legR: leg(-1), led, shadow, face };
}
