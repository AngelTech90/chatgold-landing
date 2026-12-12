import type { ReactElement, ReactNode } from "react";

interface Props {
  href: string;
  variant?: "primary" | "ghost";
  size?: "md" | "lg";
  children: ReactNode;
}

export function ButtonLink({ href, variant = "primary", size = "md", children }: Props): ReactElement {
  return (
    <a className={`btn btn--${variant} btn--${size}`} href={href}>
      {children}
    </a>
  );
}
