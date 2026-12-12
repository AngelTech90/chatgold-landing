import type { ReactElement } from "react";
import { ButtonLink } from "../atoms/ButtonLink";
import { LINKS } from "../config";
import type { Copy } from "../content";

export function AuthActions({ copy, size = "md" }: { copy: Copy; size?: "md" | "lg" }): ReactElement {
  return (
    <div className="auth-actions">
      <ButtonLink href={LINKS.signUp} size={size}>
        {copy.header.signUp}
      </ButtonLink>
      <ButtonLink href={LINKS.signIn} variant="ghost" size={size}>
        {copy.header.signIn}
      </ButtonLink>
    </div>
  );
}
