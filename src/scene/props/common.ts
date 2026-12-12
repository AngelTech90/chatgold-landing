import {
  CanvasTexture,
  Color,
  DirectionalLight,
  HemisphereLight,
  Mesh,
  MeshBasicMaterial,
  PerspectiveCamera,
  PlaneGeometry,
  Scene,
  SRGBColorSpace,
  Vector3,
  type Material,
  type Object3D,
  type Texture,
} from "three";
import type { SceneEnv } from "../types";

/**
 * Soft round blob: `hex` at `alpha` in the centre fading to the same colour at zero alpha
 * (fading to transparent black would leave a grey box on light backgrounds).
 */
export function radialTexture(hex: number, alpha: number, inner = 0): CanvasTexture {
  const size = 128;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");
  if (ctx) {
    const g = ctx.createRadialGradient(size / 2, size / 2, (size / 2) * inner, size / 2, size / 2, size / 2);
    g.addColorStop(0, cssOf(hex, alpha));
    g.addColorStop(1, cssOf(hex, 0));
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, size, size);
  }
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  return texture;
}

/** Flat disc on the ground showing a radial texture. */
export function groundBlob(texture: Texture, size: number, opacity: number): Mesh<PlaneGeometry, MeshBasicMaterial> {
  const mesh = new Mesh(
    new PlaneGeometry(size, size),
    new MeshBasicMaterial({ map: texture, transparent: true, opacity, depthWrite: false, toneMapped: false }),
  );
  mesh.rotation.x = -Math.PI / 2;
  mesh.renderOrder = -1;
  return mesh;
}

export const cssOf = (hex: number, alpha = 1): string => {
  const c = new Color(hex);
  return `rgba(${Math.round(c.r * 255)},${Math.round(c.g * 255)},${Math.round(c.b * 255)},${alpha})`;
};

export interface Stage {
  scene: Scene;
  camera: PerspectiveCamera;
  /** Keep a box of `width` x `height` world units around `target` inside the stage. */
  fit(aspect: number): void;
}

export interface StageOptions {
  width: number;
  height: number;
  target: Vector3;
  /** Camera elevation in degrees (the brand angle is about 22). */
  elevation?: number;
  glow?: number;
}

/** Scene with the shared light rig, a soft floor glow and a camera that reframes per aspect. */
export function makeStage(env: SceneEnv, options: StageOptions): Stage {
  const { palette } = env;
  const scene = new Scene();
  scene.add(new HemisphereLight(0xdfeaff, palette.ground, palette.sky));
  const key = new DirectionalLight(0xffffff, palette.key);
  key.position.set(2.6, 4.2, 3.6);
  const rim = new DirectionalLight(palette.accent, palette.light ? 0.6 : 1.5);
  rim.position.set(-3.2, 2.2, -3);
  scene.add(key, rim);
  // Sized to fade out before the stage edge, so the view never shows a cut-off glow.
  const glow = groundBlob(radialTexture(palette.glow, palette.glowAlpha), options.glow ?? 3.4, 1);
  glow.position.y = 0.001;
  scene.add(glow);

  const fov = 30;
  const camera = new PerspectiveCamera(fov, 1, 0.1, 60);
  const elevation = ((options.elevation ?? 22) * Math.PI) / 180;
  const half = Math.tan((fov * Math.PI) / 360);
  const fit = (aspect: number): void => {
    const distance = Math.max(options.height / (2 * half), options.width / (2 * half * aspect)) * 1.04;
    camera.aspect = aspect;
    camera.position.set(
      options.target.x,
      options.target.y + Math.sin(elevation) * distance,
      options.target.z + Math.cos(elevation) * distance,
    );
    camera.lookAt(options.target);
    camera.updateProjectionMatrix();
  };
  fit(1);
  return { scene, camera, fit };
}

/** Free every geometry, material and texture under a node. */
export function disposeTree(root: Object3D): void {
  const seen = new Set<Material>();
  root.traverse((node) => {
    const mesh = node as Mesh;
    if (mesh.geometry) mesh.geometry.dispose();
    const mats = Array.isArray(mesh.material) ? mesh.material : mesh.material ? [mesh.material] : [];
    for (const m of mats) {
      if (seen.has(m)) continue;
      seen.add(m);
      const map = (m as MeshBasicMaterial).map;
      if (map) map.dispose();
      m.dispose();
    }
  });
}

/** Point on a quadratic arc from a to b lifted by `rise`, written into `out`. */
export function arc(a: Vector3, b: Vector3, t: number, rise: number, out: Vector3): Vector3 {
  out.lerpVectors(a, b, t);
  out.y += Math.sin(Math.PI * t) * rise;
  return out;
}
