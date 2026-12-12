import { ConeGeometry, Group, Mesh, MeshBasicMaterial, MeshStandardMaterial, SphereGeometry, TorusGeometry } from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import type { SceneEnv } from "../types";

// Channel atom: a clear core with the channel mark spinning inside, proportional rings,
// small workflow spheres and one message sphere riding a ring. The whole atom levitates.
// The mark here is a neutral chat bubble in the channel colour; swap `mark` for the logo
// meshes of the existing channelAtom.ts when merging.

export interface ChannelAtom {
  group: Group;
  /** Advance the idle motion; `pulse` (0..1) flashes the atom when a reply lands. */
  update(seconds: number, pulse: number): void;
}

export function buildChannelAtom(env: SceneEnv, color: number, seed: number, custom?: Group): ChannelAtom {
  const hi = env.budget.detail === "high";
  const round = hi ? 24 : 14;
  const group = new Group();
  const body = new Group();
  group.add(body);

  const tint = new MeshStandardMaterial({ color, emissive: color, emissiveIntensity: 0.9, roughness: 0.35 });
  const shell = new Mesh(
    new SphereGeometry(0.27, round, round - 4),
    new MeshStandardMaterial({ color, emissive: color, emissiveIntensity: 0.9, transparent: true, opacity: 0.26, roughness: 0.1, depthWrite: false }),
  );
  const mark = new Group();
  const bubble = new Mesh(new RoundedBoxGeometry(0.22, 0.16, 0.07, 3, 0.05), tint);
  const tail = new Mesh(new ConeGeometry(0.045, 0.08, 4), tint);
  tail.position.set(-0.06, -0.1, 0);
  tail.rotation.z = Math.PI;
  if (custom) mark.add(custom);
  else mark.add(bubble, tail);
  mark.scale.setScalar(1.2);
  body.add(mark, shell);

  const wire = new MeshBasicMaterial({ color: env.palette.light ? 0x44505e : 0xdfe6ee, transparent: true, opacity: 0.55 });
  const dot = new MeshStandardMaterial({ color: 0xf2f5f7, roughness: 0.4 });
  const note = new MeshStandardMaterial({ color: env.palette.accent, emissive: env.palette.accent, emissiveIntensity: 0.9 });
  const rings: Group[] = [];
  [0.4, 0.53].forEach((radius, i) => {
    const ring = new Group();
    ring.add(new Mesh(new TorusGeometry(radius, 0.006, 6, hi ? 56 : 36), wire));
    const count = i === 0 ? 3 : 1;
    for (let k = 0; k < count; k++) {
      const a = (k / count) * Math.PI * 2 + seed;
      const ball = new Mesh(new SphereGeometry(i === 0 ? 0.026 : 0.05, 12, 10), i === 0 ? dot : note);
      ball.position.set(Math.cos(a) * radius, Math.sin(a) * radius, 0);
      ring.add(ball);
    }
    const tilt = new Group();
    tilt.rotation.set(1.15 + i * 0.5 + seed * 0.2, i * 0.9 + seed, 0);
    tilt.add(ring);
    body.add(tilt);
    rings.push(ring);
  });

  return {
    group,
    update(seconds, pulse) {
      body.position.y = Math.sin(seconds * 1.3 + seed * 2) * 0.05;
      mark.rotation.y = seconds * 1.6 + seed;
      rings[0]!.rotation.z = seconds * 0.7;
      rings[1]!.rotation.z = -seconds * 0.5;
      shell.scale.setScalar(1 + 0.35 * pulse);
      tint.emissiveIntensity = 0.9 + 1.6 * pulse;
    },
  };
}
