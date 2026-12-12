import { ExtrudeGeometry, Mesh, type Material } from "three";
import { SVGLoader } from "three/examples/jsm/loaders/SVGLoader.js";
import { EMOD_PATH, EMOD_VIEWBOX } from "../../brand/emod";

/** The associate's mark as a solid emblem `height` units tall, centred, facing +Z. */
export function buildEmodLogo(material: Material, height: number): Mesh {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${EMOD_VIEWBOX}"><path d="${EMOD_PATH}"/></svg>`;
  const shapes = new SVGLoader().parse(svg).paths.flatMap((path) => path.toShapes());
  const geometry = new ExtrudeGeometry(shapes, { depth: 46, bevelEnabled: true, bevelThickness: 5, bevelSize: 4, bevelSegments: 2, curveSegments: 10 });
  geometry.center();
  const scale = height / 654;
  // SVG's y axis points down.
  geometry.scale(scale, -scale, scale);
  return new Mesh(geometry, material);
}
