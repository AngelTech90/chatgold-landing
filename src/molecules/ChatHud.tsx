import { useRef, type ReactElement } from "react";
import { Icon } from "../atoms/Icon";
import type { Copy } from "../content";
import { useStoryMs } from "../loop/useStoryMs";
import { chatCues } from "../sound/storyCues";
import { useStoryCues } from "../sound/useStoryCues";
import { CHANNELS, CHAT_REST_MS, chatStateAt } from "../story/chat";

/** The conversation on stage: the customer bubble, the reply, the count of unanswered chats. */
export function ChatHud({ copy }: { copy: Copy }): ReactElement {
  const ref = useRef<HTMLDivElement>(null);
  const ms = useStoryMs(ref, CHAT_REST_MS);
  useStoryCues(ref, ms, chatStateAt, chatCues);
  const state = chatStateAt(ms);
  const line = copy.chat.thread[state.channel] ?? copy.chat.thread[0];
  return (
    <div className="hud hud--chat glass" ref={ref} data-channel={CHANNELS[state.channel]}>
      <div className="hud-row">
        <span className="channel">{line.channel}</span>
        <span className="pending" data-zero={state.pending === 0 ? "" : undefined}>
          {copy.chat.pending} <b>{state.pending}</b>
        </span>
      </div>
      <p className="msg msg--in" data-show={state.asked ? "" : undefined}>
        {line.voice ? <Icon name="mic" /> : null}
        {line.ask}
      </p>
      <p className="msg msg--out" data-show={state.reply !== "hidden" ? "" : undefined}>
        {state.reply === "dots" ? (
          <>
            <span className="dots" aria-hidden="true"><i /><i /><i /></span>
            <span className="sr-only">{copy.chat.typing}</span>
          </>
        ) : (
          line.reply
        )}
      </p>
    </div>
  );
}
