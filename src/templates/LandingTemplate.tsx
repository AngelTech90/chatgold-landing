import type { ReactElement, ReactNode } from "react";

interface Props {
  header: ReactNode;
  tracker: ReactNode;
  footer: ReactNode;
  children: ReactNode;
}

export function LandingTemplate({ header, tracker, footer, children }: Props): ReactElement {
  return (
    <div className="page">
      {header}
      <main>{children}</main>
      {footer}
      {tracker}
    </div>
  );
}
