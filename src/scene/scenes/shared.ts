import {
  BufferAttribute,
  BufferGeometry,
  CylinderGeometry,
  Mesh,
  MeshBasicMaterial,
  Points,
  PointsMaterial,
  Vector3,
  type PerspectiveCamera,
} from "three";
import { radialTexture } from "../props/common";
import { cheerPose } from "../rig/gestures";
import { bell, mixPose, type Pose } from "../rig/pose";
import type { Frame } from "../types";

const POKE_S = 1.3;

/** A tap on the stage: Flashi hops and throws his arms up, whatever he was doing. */
export class Poke {
  private at = -1e9;
  hit(ms: number): void {
    this.at = ms;
  }
  active(ms: number): boolean {
    return ms - this.at < POKE_S * 1000;
  }
  blend(pose: Pose, ms: number): Pose {
    const s = (ms - this.at) / 1000;
    if (s < 0 || s > POKE_S) return pose;
    return mixPose(pose, cheerPose(s), bell(s / POKE_S, 0.2));
  }
}

/** A point beside the camera that follows the visitor's pointer, for Flashi to look at. */
export function visitor(camera: PerspectiveCamera, pointer: Frame["pointer"], out: Vector3): Vector3 {
  out.copy(camera.position);
  if (pointer.active) {
    out.x += pointer.x * 2.6;
    out.y += pointer.y * 1.8;
  }
  return out;
}

const UP = new Vector3(0, 1, 0);
const span = new Vector3();

/** A thin laser between two points. */
export function makeBeam(color: number): Mesh<CylinderGeometry, MeshBasicMaterial> {
  const beam = new Mesh(
    new CylinderGeometry(0.008, 0.008, 1, 6),
    new MeshBasicMaterial({ color, transparent: true, toneMapped: false, depthWrite: false }),
  );
  beam.visible = false;
  return beam;
}

export function aimBeam(beam: Mesh, from: Vector3, to: Vector3): void {
  span.subVectors(to, from);
  const length = span.length();
  beam.position.copy(from).addScaledVector(span, 0.5);
  beam.quaternion.setFromUnitVectors(UP, span.normalize());
  beam.scale.set(1, Math.max(0.001, length), 1);
}

/** Deterministic 0..1 noise per index, so particle layouts repeat exactly. */
export const noise = (i: number, salt: number): number => {
  const v = Math.sin(i * 127.1 + salt * 311.7) * 43758.5453;
  return v - Math.floor(v);
};

/** Slow dust filling a volume; one draw call, moved as a whole. */
export function makeDust(count: number, color: number, radius: number, height: number): Points {
  const positions = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) {
    const a = noise(i, 1) * Math.PI * 2;
    const r = radius * (0.35 + 0.65 * noise(i, 2));
    positions[i * 3] = Math.cos(a) * r;
    positions[i * 3 + 1] = noise(i, 3) * height;
    positions[i * 3 + 2] = Math.sin(a) * r;
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new BufferAttribute(positions, 3));
  const material = new PointsMaterial({
    color,
    size: 0.045,
    map: radialTexture(0xffffff, 1),
    transparent: true,
    opacity: 0.55,
    depthWrite: false,
  });
  return new Points(geometry, material);
}

export interface Confetti {
  points: Points;
  /** Seconds since the burst; negative hides it. */
  update(seconds: number, origin: Vector3): void;
}

/** A burst of coloured specks whose flight is a pure function of time. */
export function makeConfetti(count: number, colors: readonly number[]): Confetti {
  const positions = new Float32Array(count * 3);
  const tints = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) {
    const hex = colors[i % colors.length]!;
    tints[i * 3] = ((hex >> 16) & 255) / 255;
    tints[i * 3 + 1] = ((hex >> 8) & 255) / 255;
    tints[i * 3 + 2] = (hex & 255) / 255;
  }
  const geometry = new BufferGeometry();
  const attribute = new BufferAttribute(positions, 3);
  geometry.setAttribute("position", attribute);
  geometry.setAttribute("color", new BufferAttribute(tints, 3));
  const material = new PointsMaterial({
    size: 0.07,
    vertexColors: true,
    map: radialTexture(0xffffff, 1, 0.5),
    transparent: true,
    depthWrite: false,
    toneMapped: false,
  });
  const points = new Points(geometry, material);
  points.frustumCulled = false;
  points.visible = false;
  return {
    points,
    update(seconds, origin) {
      points.visible = seconds >= 0 && seconds < 2;
      if (!points.visible) return;
      material.opacity = Math.min(1, 2 - seconds);
      for (let i = 0; i < count; i++) {
        const a = noise(i, 4) * Math.PI * 2;
        const out = 0.5 + 1.1 * noise(i, 5);
        const up = 1.6 + 1.6 * noise(i, 6);
        positions[i * 3] = origin.x + Math.cos(a) * out * seconds;
        positions[i * 3 + 1] = Math.max(0.02, origin.y + up * seconds - 2.6 * seconds * seconds);
        positions[i * 3 + 2] = origin.z + Math.sin(a) * out * seconds;
      }
      attribute.needsUpdate = true;
    },
  };
}
