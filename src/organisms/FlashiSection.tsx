import type { ReactElement } from "react";
import { SECTIONS } from "../config";
import type { Copy } from "../content";
import { FlashiChat } from "../molecules/FlashiChat";
import { FeatureSection } from "./FeatureSection";

/** Flashi inside the app: the dashboard on stage, a sample exchange, and who sees what. */
export function FlashiSection({ copy }: { copy: Copy }): ReactElement {
  const f = copy.flashi;
  return (
    <>
      <FeatureSection
        id={SECTIONS.flashi}
        feature="app"
        scene="app"
        copy={f}
        all={copy}
        mode="now"
        extra={
          <p className="aside points-block" data-reveal>
            {f.approvals}
          </p>
        }
      />
      <section className="section section--flow section--tight">
        <div className="container split split--top">
          <div data-reveal>
            <FlashiChat copy={copy} />
          </div>
          <div className="copy">
            <h3 className="subtitle" data-reveal>
              {f.rolesTitle}
            </h3>
            <dl className="roles" data-reveal>
              {f.roles.map((role) => (
                <div key={role.name} className="role">
                  <dt>{role.name}</dt>
                  <dd>{role.body}</dd>
                </div>
              ))}
            </dl>
          </div>
        </div>
      </section>
    </>
  );
}
