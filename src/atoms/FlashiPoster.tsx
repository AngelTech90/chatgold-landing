import type { ReactElement } from "react";
import { FACE_COLS, FACE_ROWS, faceCells, type Expression } from "../scene/flashi/expressions";

/**
 * Static fallback for a stage: Flashi's screen face, drawn from the same pixel grid as the 3D
 * model. It is what shows without WebGL or with reduced motion, and fades once the scene is live.
 */
export function FlashiPoster({ expression }: { expression: Expression }): ReactElement {
  return (
    <svg className="poster" viewBox={`-3 -5 ${FACE_COLS + 6} ${FACE_ROWS + 9}`} aria-hidden="true" focusable="false">
      <circle className="poster-ear" cx="1.5" cy="-2" r="2.6" />
      <circle className="poster-ear" cx={FACE_COLS - 1.5} cy="-2" r="2.6" />
      <rect className="poster-head" x="-3" y="-3" width={FACE_COLS + 6} height={FACE_ROWS + 6} rx="4.5" />
      <rect className="poster-screen" x="-1" y="-1" width={FACE_COLS + 2} height={FACE_ROWS + 2} rx="2.4" />
      {faceCells(expression, 3).map(([c, r]) => (
        <rect key={`${c}-${r}`} className="poster-pixel" x={c + 0.1} y={r + 0.1} width="0.8" height="0.8" rx="0.2" />
      ))}
    </svg>
  );
}
