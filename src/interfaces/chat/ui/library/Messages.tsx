import { Reply as ReplyIcon, X } from "lucide-react";
import type { ComponentProps, ReactNode } from "react";
import { names, type Agent, type Reply } from "../../../../core/protocol";
import { Button, IconButton } from "./Controls";
import { Avatar } from "./Marks";
import { ReplyText } from "./ReplyText";

export function Message({
  agent,
  id,
  children,
  actions,
  receipts,
}: {
  agent?: Agent;
  id?: string;
  children: ReactNode;
  actions?: ReactNode;
  receipts?: ReactNode;
}) {
  const footer = receipts && <div className="receipts">{receipts}</div>;
  if (!agent) {
    return (
      <section className="message user" aria-label="You">
        <div className="bubble">{children}</div>
        {footer}
      </section>
    );
  }
  return (
    <div id={id} tabIndex={-1} className={`message reply ${agent}`}>
      <Avatar agent={agent} />
      <div className="bubble">
        <div className="byline">
          {names[agent]}
          {actions && <div className="reply-actions">{actions}</div>}
        </div>
        {children}
      </div>
      {footer}
    </div>
  );
}

export function MessageInput({
  onSend,
  className = "",
  ...props
}: Omit<ComponentProps<"textarea">, "onKeyDown"> & { onSend: () => void }) {
  return (
    <textarea
      className={`message-input ${className}`.trim()}
      rows={2}
      {...props}
      onKeyDown={(event) => {
        if (event.key !== "Enter" || event.shiftKey || event.nativeEvent.isComposing) return;
        event.preventDefault();
        if (!event.repeat) onSend();
      }}
    />
  );
}

export function TypingIndicator({ agents, label }: { agents: Agent[]; label: string }) {
  return (
    <output className="reply-activity" aria-atomic="true">
      {label && (
        <>
          <span className="active-profiles" aria-hidden="true">
            {agents.map((agent) => (
              <Avatar agent={agent} key={agent} />
            ))}
          </span>
          <span>{label}</span>
          <span className="typing-dots" aria-hidden="true">
            <i />
            <i />
            <i />
          </span>
        </>
      )}
    </output>
  );
}

export function ReplyPreview({ post, cancel }: { post?: Reply; cancel?: () => void }) {
  if (!post) return null;
  const author = names[post.agent];
  return (
    <div className={`reply-preview ${post.agent}`}>
      <Button
        variant="bare"
        className="original"
        title={`Go to ${author}’s message`}
        onClick={() => {
          const original = document.getElementById(post.ref);
          original?.scrollIntoView({ block: "center" });
          original?.focus({ preventScroll: true });
        }}
      >
        <strong>
          <ReplyIcon /> {cancel ? "Replying to " : ""}
          {author}
        </strong>
        <ReplyText text={post.text ?? ""} excerpt />
      </Button>
      {cancel && <IconButton icon={X} label="Cancel reply" onClick={cancel} />}
    </div>
  );
}
