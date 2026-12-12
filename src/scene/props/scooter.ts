import { CapsuleGeometry, CylinderGeometry, Group, Mesh, MeshStandardMaterial, SphereGeometry, TorusGeometry, Vector3, type Material } from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import type { SceneEnv } from "../types";

// New component: the courier. A delivery scooter with a top case and its rider, built facing
// +X. The case is where a confirmed order goes; its band flashes when the lid closes on one.

export const WHEEL_R = 0.15;

export interface Scooter {
  group: Group;
  /** Where a unit enters the top case, in scooter space. */
  hatch: Vector3;
  /** `rolled`: ground covered, for the wheels. `kick`: 0..1 nose lift when pulling away. `closed`: 0..1 flash of the case band. */
  update(rolled: number, kick: number, closed: number): void;
}

const UP = new Vector3(0, 1, 0);

export function buildScooter(env: SceneEnv): Scooter {
  const { palette } = env;
  const hi = env.budget.detail === "high";
  const round = hi ? 20 : 12;
  const paint = new MeshStandardMaterial({ color: palette.shell, roughness: 0.38, metalness: 0.12 });
  const dark = new MeshStandardMaterial({ color: palette.stripe, roughness: 0.6 });
  const steel = new MeshStandardMaterial({ color: palette.steel, roughness: 0.4, metalness: 0.2 });
  const white = new MeshStandardMaterial({ color: palette.belly, roughness: 0.4 });
  const band = new MeshStandardMaterial({ color: palette.ok, emissive: palette.ok, emissiveIntensity: 0.2 });
  const lamp = new MeshStandardMaterial({ color: 0xfff3c4, emissive: 0xffe08a, emissiveIntensity: 1.6 });

  const body = new Group();
  const part = (geometry: ConstructorParameters<typeof Mesh>[0], material: Material, x: number, y: number, z = 0): Mesh => {
    const m = new Mesh(geometry, material);
    m.position.set(x, y, z);
    body.add(m);
    return m;
  };
  /** A rod between two points (frame tubes, the rider's limbs). */
  const strut = (a: Vector3, b: Vector3, r: number, material: Material): void => {
    const span = new Vector3().subVectors(b, a);
    const rod = part(new CylinderGeometry(r, r, span.length(), 8), material, (a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2);
    rod.quaternion.setFromUnitVectors(UP, span.normalize());
  };

  const wheels = [0.37, -0.37].map((x) => {
    const wheel = new Group();
    wheel.position.set(x, WHEEL_R, 0);
    const hub = new Mesh(new CylinderGeometry(0.06, 0.06, 0.07, round), steel);
    hub.rotation.x = Math.PI / 2;
    const spoke = new Mesh(new CylinderGeometry(0.012, 0.012, 0.2, 6), steel);
    wheel.add(new Mesh(new TorusGeometry(WHEEL_R - 0.045, 0.045, 10, round + 8), dark), hub, spoke);
    body.add(wheel);
    return wheel;
  });

  part(new RoundedBoxGeometry(0.52, 0.06, 0.2, 2, 0.025), paint, 0.02, 0.2);
  part(new RoundedBoxGeometry(0.4, 0.2, 0.22, 3, 0.07), paint, -0.26, 0.36);
  part(new RoundedBoxGeometry(0.32, 0.06, 0.2, 2, 0.025), dark, -0.2, 0.49);
  part(new RoundedBoxGeometry(0.07, 0.44, 0.24, 3, 0.03), paint, 0.3, 0.42).rotation.z = -0.24;
  strut(new Vector3(0.37, WHEEL_R, 0), new Vector3(0.24, 0.8, 0), 0.02, steel);
  part(new CylinderGeometry(0.017, 0.017, 0.38, 8), dark, 0.24, 0.8).rotation.x = Math.PI / 2;
  part(new SphereGeometry(0.05, round, 10), lamp, 0.37, 0.6);

  // Top case behind the seat.
  part(new RoundedBoxGeometry(0.32, 0.28, 0.32, 3, 0.05), white, -0.44, 0.67);
  part(new RoundedBoxGeometry(0.33, 0.045, 0.33, 2, 0.02), band, -0.44, 0.735);

  // Rider: jacket, helmet with a dark visor, arms on the bar, legs on the deck.
  const jacket = new MeshStandardMaterial({ color: palette.steelDark, roughness: 0.7 });
  part(new CapsuleGeometry(0.09, 0.2, 4, round), jacket, -0.13, 0.72).rotation.z = -0.28;
  part(new SphereGeometry(0.105, round, round - 4), white, -0.05, 0.96);
  part(new RoundedBoxGeometry(0.06, 0.07, 0.16, 2, 0.02), dark, 0.035, 0.955);
  for (const side of [-1, 1]) {
    strut(new Vector3(-0.08, 0.82, side * 0.1), new Vector3(0.23, 0.8, side * 0.16), 0.032, jacket);
    strut(new Vector3(-0.2, 0.54, side * 0.08), new Vector3(0.04, 0.27, side * 0.08), 0.04, dark);
  }

  const group = new Group();
  group.add(body);
  return {
    group,
    hatch: new Vector3(-0.44, 0.86, 0),
    update(rolled, kick, closed) {
      for (const wheel of wheels) wheel.rotation.z = -rolled / WHEEL_R;
      // The nose lifts around the rear axle when it pulls away.
      body.rotation.z = 0.07 * kick;
      body.position.set(-0.37 * (1 - Math.cos(0.07 * kick)), 0.37 * Math.sin(0.07 * kick), 0);
      band.emissiveIntensity = 0.2 + 2.2 * closed;
    },
  };
}
