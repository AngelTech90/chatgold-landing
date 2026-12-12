import type { ReactElement, ReactNode } from "react";
import type { PromiseCopy } from "../content";
import type { Expression } from "../scene/flashi/expressions";
import type { ViewName } from "../scene/views";
import { Stage } from "./Stage";

interface Props {
  id: string;
  /** Position in the order tracker, for the sections that are part of the order's journey. */
  step?: number;
  scene: ViewName;
  copy: PromiseCopy;
  tap: string;
  poster: Expression;
  /** Put the stage before the text on wide screens (sections alternate). */
  flip?: boolean;
  /** Something more for the text column, after the points. */
  extra?: ReactNode;
  children?: ReactNode;
}

/** One promise, one stage: text on one side, its animation and captions on the other. */
export function PromiseSection({ id, step, scene, copy, tap, poster, flip, extra, children }: Props): ReactElement {
  return (
    <section className="section promise" id={id} data-step={step}>
      <div className={`container split${flip ? " split--flip" : ""}`}>
        <div className="copy">
          <h2 className="title" data-reveal>
            {copy.title}
          </h2>
          <p className="lead" data-reveal>
            {copy.lead}
          </p>
          <ul className="points" data-reveal>
            {copy.points.map((point, i) => (
              <li key={i}>{point}</li>
            ))}
          </ul>
          {extra}
        </div>
        <Stage scene={scene} label={copy.stage} tap={tap} poster={poster}>
          {children}
        </Stage>
      </div>
    </section>
  );
}
