import {
  BoxGeometry,
  CylinderGeometry,
  Group,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  SphereGeometry,
  Vector3,
} from "three";
import { linkProgress, shuffled } from "../../story/measure";
import type { SceneEnv } from "../types";

// Meta atom: a Meta-blue core with levitating chart sub-spheres. Laser links connect them in
// a shuffled order and disconnect in reverse, one colour per link.

export interface MetaAtom {
  group: Group;
  update(seconds: number): void;
  /** Local position of the sub-sphere whose link is newest (for Flashi to point at). */
  focus(out: Vector3): Vector3;
  /** How many links are connected right now. */
  linked(): number;
}

export function buildMetaAtom(env: SceneEnv): MetaAtom {
  const { palette } = env;
  const round = env.budget.detail === "high" ? 24 : 14;
  const group = new Group();
  const core = new Mesh(
    new SphereGeometry(0.3, round, round - 4),
    new MeshStandardMaterial({ color: palette.meta, emissive: palette.meta, emissiveIntensity: 0.5, roughness: 0.3 }),
  );
  group.add(core);

  const count = palette.chart.length;
  const order = shuffled(count, 20261114);
  const homes: Vector3[] = [];
  const subs: Group[] = [];
  const links: Mesh[] = [];
  const up = new Vector3(0, 1, 0);
  palette.chart.forEach((color, i) => {
    const a = (i / count) * Math.PI * 2;
    const home = new Vector3(Math.cos(a) * 0.95, Math.sin(a) * 0.62, Math.sin(a * 2 + 1) * 0.3);
    homes.push(home);
    const sub = new Group();
    sub.add(
      new Mesh(
        new SphereGeometry(0.17, round, round - 4),
        new MeshStandardMaterial({ color, emissive: color, emissiveIntensity: 0.8, transparent: true, opacity: 0.3, roughness: 0.1, depthWrite: false }),
      ),
    );
    const solid = new MeshStandardMaterial({ color, emissive: color, emissiveIntensity: 0.6 });
    [0.07, 0.13, 0.1].forEach((h, b) => {
      const bar = new Mesh(new BoxGeometry(0.04, h, 0.04), solid);
      bar.position.set((b - 1) * 0.06, h / 2 - 0.07, 0);
      sub.add(bar);
    });
    group.add(sub);
    subs.push(sub);
    const link = new Mesh(
      new CylinderGeometry(0.008, 0.008, 1, 6),
      new MeshBasicMaterial({ color, transparent: true, opacity: 0.9, toneMapped: false }),
    );
    link.visible = false;
    group.add(link);
    links.push(link);
  });

  const at = new Vector3();
  let newest = 0;
  let connected = 0;
  return {
    group,
    update(seconds) {
      core.rotation.y = seconds * 0.4;
      core.scale.setScalar(1 + 0.03 * Math.sin(seconds * 2.2));
      const progress = linkProgress(seconds, count);
      connected = 0;
      order.forEach((index, step) => {
        const sub = subs[index]!;
        const home = homes[index]!;
        sub.position.set(home.x, home.y + Math.sin(seconds * 1.1 + index) * 0.07, home.z);
        sub.rotation.y = seconds * 0.6 + index;
        const p = progress[step]!;
        const link = links[index]!;
        link.visible = p > 0.001;
        if (p >= 1) connected += 1;
        if (p > 0.001 && p < 1) newest = index;
        if (!link.visible) return;
        // Draw the laser from the core outward: a unit cylinder stretched along the way.
        at.copy(sub.position);
        const length = at.length() * p;
        link.quaternion.setFromUnitVectors(up, at.normalize());
        link.scale.set(1, length, 1);
        link.position.copy(at.multiplyScalar(length / 2));
      });
    },
    focus(out) {
      return out.copy(subs[newest]!.position);
    },
    linked() {
      return connected;
    },
  };
}
