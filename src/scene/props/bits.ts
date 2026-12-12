import {
  CapsuleGeometry,
  ConeGeometry,
  CylinderGeometry,
  Group,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  OctahedronGeometry,
  SphereGeometry,
  TorusGeometry,
  type Material,
} from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import type { SceneEnv } from "../types";

// Small building blocks shared by the feature stages: glowing materials, orbs, halos, UI
// cards, and emblems made of primitives. Emblems are neutral shapes on purpose (a play
// triangle, an envelope, a padlock): no third-party logo is ever drawn.

export const lit = (color: number, intensity = 0.8): MeshStandardMaterial =>
  new MeshStandardMaterial({ color, emissive: color, emissiveIntensity: intensity, roughness: 0.4 });
export const matte = (color: number, roughness = 0.6): MeshStandardMaterial =>
  new MeshStandardMaterial({ color, roughness, metalness: 0.1 });
export const flat = (color: number, opacity = 1): MeshBasicMaterial =>
  new MeshBasicMaterial({ color, toneMapped: false, transparent: opacity < 1, opacity, depthWrite: opacity >= 1 });

export const orb = (r: number, material: Material): Mesh => new Mesh(new SphereGeometry(r, 18, 14), material);
export const halo = (r: number, color: number, tube = 0.008): Mesh => new Mesh(new TorusGeometry(r, tube, 6, 44), flat(color));
export const slab = (w: number, h: number, d: number, material: Material, r = 0.03): Mesh =>
  new Mesh(new RoundedBoxGeometry(w, h, d, 2, Math.min(r, w / 2.01, h / 2.01, d / 2.01)), material);

const at = <T extends Mesh | Group>(node: T, x: number, y: number, z = 0): T => {
  node.position.set(x, y, z);
  return node;
};

/** A floating interface card: dark panel, a coloured header strip and a few text-like lines. */
export function uiCard(env: SceneEnv, w: number, h: number, color: number, lines = 3): Group {
  const card = new Group();
  const panel = new MeshStandardMaterial({ color: env.palette.light ? 0xffffff : 0x1d2733, roughness: 0.35, metalness: 0.1 });
  card.add(slab(w, h, 0.03, panel, 0.035));
  card.add(at(slab(w * 0.82, h * 0.16, 0.012, lit(color, 0.9), 0.02), 0, h * 0.3, 0.02));
  const line = matte(env.palette.steel, 0.5);
  for (let i = 0; i < lines; i++) {
    const width = w * (i % 2 ? 0.52 : 0.72);
    card.add(at(slab(width, h * 0.07, 0.01, line, 0.01), (width - w * 0.82) / 2, h * (0.08 - i * 0.17), 0.02));
  }
  return card;
}

/** A short pedestal with a glowing ring on top. */
export function pedestal(env: SceneEnv, r: number, h: number, color = env.palette.accent): Group {
  const base = new Group();
  base.add(at(new Mesh(new CylinderGeometry(r, r * 1.12, h, 32), matte(env.palette.steelDark, 0.55)), 0, h / 2));
  const ring = new Mesh(new TorusGeometry(r * 0.9, 0.012, 8, 44), lit(color, 0.9));
  ring.rotation.x = Math.PI / 2;
  base.add(at(ring, 0, h + 0.004));
  return base;
}

export type Emblem =
  | "bubble" | "play" | "mail" | "lock" | "cloud" | "db" | "coin" | "bag" | "cross" | "bread"
  | "moto" | "megaphone" | "people" | "chart" | "phone" | "calendar" | "film" | "star" | "shop";

/** A neutral 3D pictogram, about 0.3 units across, facing +Z. */
export function emblem(kind: Emblem, color: number, env: SceneEnv): Group {
  const g = new Group();
  const m = lit(color, 0.75);
  const dark = matte(env.palette.stripe, 0.5);
  const add = (...nodes: (Mesh | Group)[]): void => void g.add(...nodes);
  switch (kind) {
    case "bubble": {
      const tail = at(new Mesh(new ConeGeometry(0.045, 0.08, 4), m), -0.06, -0.1);
      tail.rotation.z = Math.PI;
      add(slab(0.24, 0.17, 0.07, m, 0.05), tail);
      break;
    }
    case "play": {
      const tri = new Mesh(new CylinderGeometry(0.1, 0.1, 0.05, 3), m);
      tri.rotation.set(Math.PI / 2, -Math.PI / 2, 0);
      add(slab(0.3, 0.22, 0.04, dark, 0.05), at(tri, 0.01, 0, 0.035));
      break;
    }
    case "mail": {
      add(slab(0.28, 0.19, 0.04, m, 0.02));
      for (const side of [-1, 1]) {
        const flap = at(slab(0.17, 0.016, 0.012, dark, 0.004), side * 0.065, 0.035, 0.024);
        flap.rotation.z = -side * 0.62;
        add(flap);
      }
      break;
    }
    case "lock": {
      const shackle = at(new Mesh(new TorusGeometry(0.06, 0.018, 8, 20, Math.PI), dark), 0, 0.06);
      add(at(slab(0.19, 0.15, 0.07, m, 0.03), 0, -0.02), shackle, at(orb(0.02, dark), 0, -0.02, 0.04));
      break;
    }
    case "cloud":
      add(at(orb(0.085, m), -0.09, -0.02), at(orb(0.11, m), 0.01, 0.03), at(orb(0.08, m), 0.11, -0.02), at(slab(0.26, 0.08, 0.1, m, 0.04), 0.01, -0.06));
      break;
    case "db":
      for (let i = 0; i < 3; i++) add(at(new Mesh(new CylinderGeometry(0.11, 0.11, 0.065, 24), i === 1 ? dark : m), 0, (i - 1) * 0.085));
      break;
    case "coin": {
      const disc = new Mesh(new CylinderGeometry(0.12, 0.12, 0.03, 28), m);
      disc.rotation.x = Math.PI / 2;
      add(disc, at(new Mesh(new TorusGeometry(0.075, 0.012, 6, 24), dark), 0, 0, 0.017));
      break;
    }
    case "bag":
      add(at(slab(0.22, 0.2, 0.09, m, 0.03), 0, -0.03), at(new Mesh(new TorusGeometry(0.055, 0.013, 6, 18, Math.PI), dark), 0, 0.07));
      break;
    case "cross":
      add(slab(0.26, 0.085, 0.06, m, 0.02), slab(0.085, 0.26, 0.06, m, 0.02));
      break;
    case "bread": {
      const loaf = new Mesh(new CapsuleGeometry(0.075, 0.16, 4, 14), m);
      loaf.rotation.z = Math.PI / 2;
      add(loaf);
      for (const x of [-0.07, 0, 0.07]) {
        const cut = at(slab(0.016, 0.1, 0.02, dark, 0.004), x, 0.02, 0.066);
        cut.rotation.z = 0.5;
        add(cut);
      }
      break;
    }
    case "moto":
      for (const x of [-0.1, 0.1]) add(at(new Mesh(new TorusGeometry(0.055, 0.022, 8, 18), dark), x, -0.06));
      add(at(slab(0.2, 0.07, 0.06, m, 0.025), -0.01, 0.01), at(slab(0.03, 0.14, 0.04, m, 0.01), 0.1, 0.04));
      break;
    case "megaphone": {
      const horn = new Mesh(new ConeGeometry(0.11, 0.24, 20, 1, true), m);
      horn.rotation.z = Math.PI / 2;
      add(horn, at(slab(0.05, 0.12, 0.05, dark, 0.015), -0.07, -0.08));
      break;
    }
    case "people":
      for (const [x, s] of [[-0.1, 0.8], [0, 1], [0.1, 0.8]] as const) {
        add(at(orb(0.042 * s, m), x, 0.06 * s), at(new Mesh(new CapsuleGeometry(0.04 * s, 0.05 * s, 4, 10), m), x, -0.045));
      }
      break;
    case "chart":
      for (const [i, h] of [0.1, 0.19, 0.14].entries()) add(at(slab(0.065, h, 0.06, m, 0.012), (i - 1) * 0.09, h / 2 - 0.1));
      break;
    case "phone":
      add(slab(0.16, 0.29, 0.025, dark, 0.03), at(slab(0.13, 0.24, 0.008, m, 0.02), 0, 0, 0.014));
      break;
    case "calendar":
      add(slab(0.26, 0.24, 0.04, dark, 0.03), at(slab(0.26, 0.06, 0.045, m, 0.02), 0, 0.09));
      for (let i = 0; i < 6; i++) add(at(slab(0.04, 0.04, 0.01, m, 0.008), ((i % 3) - 1) * 0.07, i < 3 ? 0.005 : -0.065, 0.022));
      break;
    case "film": {
      const top = at(slab(0.28, 0.055, 0.045, m, 0.012), 0.01, 0.105);
      top.rotation.z = 0.2;
      add(at(slab(0.27, 0.17, 0.04, dark, 0.02), 0, -0.02), top);
      break;
    }
    case "star":
      add(new Mesh(new OctahedronGeometry(0.13, 0), m));
      break;
    case "shop": {
      add(at(slab(0.26, 0.16, 0.12, dark, 0.02), 0, -0.05), at(slab(0.3, 0.06, 0.16, m, 0.02), 0, 0.06), at(slab(0.07, 0.1, 0.01, m, 0.01), 0, -0.08, 0.062));
      break;
    }
  }
  return g;
}
