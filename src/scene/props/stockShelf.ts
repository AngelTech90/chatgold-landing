import { BoxGeometry, CylinderGeometry, Group, Mesh, MeshStandardMaterial, TorusGeometry, Vector3 } from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import type { SceneEnv } from "../types";

// New component: a gravity-feed shelf. Units queue on an inclined roller lane and slide to
// the pick face; a dispatch pad waits on the other side. The shelf is the server's count
// made physical: what is not on the lane cannot be sold.

export const CRATE = { w: 0.27, h: 0.2, d: 0.25 } as const;
/** Lane geometry in shelf space: the pick face and the step back to the next slot. */
const FACE = new Vector3(0, 0.82, 0);
const STEP = new Vector3(-0.31, 0.062, 0);
const PAD_TOP = 0.5;

export interface StockShelf {
  group: Group;
  /** Centre of queue slot `index` (0 = pick face) in shelf space; fractional slots slide. */
  slot(index: number, out: Vector3): Vector3;
  /** Tilt of the lane, to lay the units along it. */
  tilt: number;
}

export function buildStockShelf(env: SceneEnv): StockShelf {
  const { palette } = env;
  const steel = new MeshStandardMaterial({ color: palette.steel, roughness: 0.45, metalness: 0.15 });
  const dark = new MeshStandardMaterial({ color: palette.steelDark, roughness: 0.6, metalness: 0.1 });
  const group = new Group();
  const tilt = Math.atan2(STEP.y, -STEP.x);
  const length = 1.02;
  const lane = new Group();
  lane.position.set(FACE.x - 0.36, FACE.y - CRATE.h / 2 + 0.036, 0);
  lane.rotation.z = -tilt;
  for (const z of [-0.15, 0.15]) {
    const rail = new Mesh(new BoxGeometry(length, 0.03, 0.03), steel);
    rail.position.set(0, -0.04, z);
    lane.add(rail);
  }
  for (let i = 0; i < 9; i++) {
    const roller = new Mesh(new CylinderGeometry(0.018, 0.018, 0.3, 10), dark);
    roller.rotation.x = Math.PI / 2;
    roller.position.set(-length / 2 + 0.06 + i * 0.113, -0.02, 0);
    lane.add(roller);
  }
  group.add(lane);
  const stop = new Mesh(new BoxGeometry(0.02, 0.07, 0.3), steel);
  stop.position.set(FACE.x + CRATE.w / 2 + 0.02, FACE.y - CRATE.h / 2 + 0.015, 0);
  group.add(stop);
  for (const [x, h] of [[0.1, 0.72], [-0.82, 0.92]] as const) {
    for (const z of [-0.17, 0.17]) {
      const post = new Mesh(new BoxGeometry(0.04, h, 0.04), dark);
      post.position.set(x, h / 2, z);
      group.add(post);
    }
  }
  return {
    group,
    tilt,
    slot: (index, out) => out.copy(STEP).multiplyScalar(index).add(FACE),
  };
}

/** One unit of stock: a carton with an accent tape strip. */
export function buildCrate(env: SceneEnv): Group {
  const { palette } = env;
  const crate = new Group();
  crate.add(
    new Mesh(
      new RoundedBoxGeometry(CRATE.w, CRATE.h, CRATE.d, 2, 0.025),
      new MeshStandardMaterial({ color: palette.kraft, roughness: 0.8 }),
    ),
  );
  const tape = new Mesh(
    new BoxGeometry(CRATE.w + 0.004, CRATE.h + 0.004, 0.05),
    new MeshStandardMaterial({ color: palette.accent, emissive: palette.accent, emissiveIntensity: 0.25, roughness: 0.5 }),
  );
  crate.add(tape);
  return crate;
}

export interface DispatchPad {
  group: Group;
  /** Where a unit rests on the pad, in pad space. */
  top: Vector3;
  ring: MeshStandardMaterial;
}

export function buildDispatchPad(env: SceneEnv): DispatchPad {
  const { palette } = env;
  const group = new Group();
  const base = new Mesh(
    new CylinderGeometry(0.3, 0.34, PAD_TOP, 28),
    new MeshStandardMaterial({ color: palette.steelDark, roughness: 0.55, metalness: 0.1 }),
  );
  base.position.y = PAD_TOP / 2;
  const ring = new MeshStandardMaterial({ color: palette.accent, emissive: palette.accent, emissiveIntensity: 0.6 });
  const halo = new Mesh(new TorusGeometry(0.27, 0.012, 8, 40), ring);
  halo.rotation.x = Math.PI / 2;
  halo.position.y = PAD_TOP + 0.004;
  group.add(base, halo);
  return { group, top: new Vector3(0, PAD_TOP + CRATE.h / 2, 0), ring };
}
