import type { ReactElement } from "react";
import { EMOD_PATH, EMOD_VIEWBOX } from "../brand/emod";

/** eMOD Motos' mark, exactly as the brand supplied it, in the current text colour. */
export function EmodLogo({ label }: { label: string }): ReactElement {
  return (
    <svg className="brand-mark" viewBox={EMOD_VIEWBOX} role="img" aria-label={label}>
      <path d={EMOD_PATH} fill="currentColor" />
    </svg>
  );
}
