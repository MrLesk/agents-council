import {
  AgentInfo,
  Alert,
  Attachments,
  Button,
  IconButton,
  MenuItem,
  Message,
  Receipt,
  ReplyPreview,
  ReplyText,
} from "../library";
import { ChevronDown, ChevronUp, Paperclip, Quote, Reply as ReplyIcon, X } from "lucide-react";
import { type ReactNode, useEffect, useRef, useState } from "react";
import { flushSync } from "react-dom";
import {
  attachmentList,
  posts,
  nameOf,
  agentNames,
  timeline,
  type Agent,
  type Reply,
  type Slot,
  type Turn,
} from "../../../../core/protocol";
import { fileInfo } from "../hooks/useCouncil";
import { type MemberActions, memberState, needsReview, OpenTerminalAction, waiting } from "./Members";
import { Composer, type Draft } from "./Composer";
import { TerminalView, type TerminalProps } from "./TerminalView";

interface Props extends MemberActions {
  intro?: ReactNode;
  collapsed?: ReadonlySet<string>;
  onCollapse: (refs: ReadonlySet<string>) => void;
  review?: Slot;
  back: () => void;
  quote: (agent: Agent, text: string) => void;
  terminal: TerminalProps["terminal"];
  draft: Draft;
  edit: (draft: Draft) => void;
}

type UserMessageProps = Pick<Props, "room" | "send" | "open"> & { turn: Turn };

function receiptStatus(reply: Reply, followUp?: Reply) {
  const { status, needsEnter } = followUp ?? reply;
  if (status === "queued") return followUp ? "Waiting for follow-up" : "Waiting to send";
  if (status === "waiting" && needsEnter) return "Check terminal";
  if (reply.status === "cancelled") return "Not sent";
  if (reply.status === "interrupted") return reply.acknowledged ? "Read · Interrupted" : "Interrupted";
  return reply.acknowledged ? "Read" : "Sent";
}

function UserReceipt({ reply, room, turn, send, open }: UserMessageProps & { reply: Reply }) {
  const { agent, acknowledged } = reply;
  const followUp = turn.followUps?.find(
    (post) => post.agent === agent && (post.status === "queued" || post.status === "waiting"),
  );
  const { status, needsEnter } = followUp ?? reply;
  const slot = room.slots.find((s) => s.agent === agent);
  const run = slot?.run;
  const queued = status === "queued";
  const attention = status === "interrupted" || status === "cancelled" || needsEnter;
  const state = queued ? "queued" : attention ? "attention" : acknowledged ? "read" : "sent";
  const label = receiptStatus(reply, followUp);
  return (
    <Receipt agent={agent} state={state} label={`${nameOf(agent)} · ${label}`}>
      {(close) => (
        <>
          <AgentInfo agent={agent} status={label} />
          {needsEnter && status === "waiting" && (
            <p>If your message is still in the terminal’s input box, press Enter there.</p>
          )}
          {run && <OpenTerminalAction agent={agent} open={open} close={close} />}
          {run && (queued || status === "waiting") && (
            <MenuItem
              onClick={() => {
                close();
                send({ type: "release", room: room.id, run, turn: turn.id, followUp: !!followUp });
              }}
            >
              <X />
              {queued ? (followUp ? "Cancel follow-up" : "Cancel delivery") : "Stop waiting"}
            </MenuItem>
          )}
        </>
      )}
    </Receipt>
  );
}

function PeerReceipts({ post }: { post: Reply }) {
  return (
    <>
      {Object.keys(post.receipts ?? {}).map((agent) => {
        const state = post.receipts?.[agent];
        if (!state || agent === post.agent) return null;
        const label = state === "read" ? `Read by ${nameOf(agent)}` : `Sent to ${nameOf(agent)}`;
        return (
          <Receipt key={agent} agent={agent} state={state} align="left" label={label}>
            {() => <AgentInfo agent={agent} label={label} />}
          </Receipt>
        );
      })}
    </>
  );
}

type Edge = "top" | "bottom";
type Toggle = (ref: string, edge: Edge) => void;

function selectedPassage() {
  const selection = document.getSelection();
  if (!selection || selection.isCollapsed || selection.rangeCount !== 1) return;
  const range = selection.getRangeAt(0);
  // The common ancestor excludes selections that span multiple messages or include a reply preview.
  const node = range.commonAncestorContainer;
  const element = node instanceof Element ? node : node.parentElement;
  const answer = element?.closest(".answer");
  const ref = answer?.closest(".message.reply")?.id;
  const view = answer?.closest(".scroll")?.getBoundingClientRect();
  if (!ref || !view || view.height < 44) return;
  const text = selection.toString();
  if (!text.trim()) return;

  const rect = range.getBoundingClientRect();
  if (rect.bottom <= view.top || rect.top >= view.bottom) return;
  // Leave space for the 36px button and a gap. Touch devices often show their own menu above the text.
  const left = Math.max(view.left + 54, Math.min(rect.left + rect.width / 2, view.right - 54));
  const below = window.matchMedia("(pointer: coarse)").matches && rect.bottom + 44 <= view.bottom;
  const top = !below && rect.top - 44 >= view.top ? rect.top - 44 : Math.min(rect.bottom + 8, view.bottom - 44);
  return { ref, text, left, top };
}

function QuoteSelection({ byRef, quote }: { byRef: Map<string, Reply>; quote: Props["quote"] }) {
  const [passage, setPassage] = useState<ReturnType<typeof selectedPassage>>();
  useEffect(() => {
    function update() {
      setPassage(selectedPassage());
    }
    document.addEventListener("selectionchange", update);
    document.addEventListener("scroll", update, true);
    window.addEventListener("resize", update);
    return () => {
      document.removeEventListener("selectionchange", update);
      document.removeEventListener("scroll", update, true);
      window.removeEventListener("resize", update);
    };
  }, []);

  const post = passage && byRef.get(passage.ref);
  const visible = post?.status === "complete";
  useEffect(() => {
    if (!visible) return;
    function dismiss(event: KeyboardEvent) {
      if (event.key === "Escape") document.getSelection()?.removeAllRanges();
    }
    document.addEventListener("keydown", dismiss);
    return () => document.removeEventListener("keydown", dismiss);
  }, [visible]);

  if (!passage || !visible) return null;
  return (
    <Button
      variant="primary"
      className="quote-selection"
      style={{ left: passage.left, top: passage.top }}
      aria-label={`Quote selected text from ${nameOf(post.agent)}`}
      onPointerDown={(event) => event.preventDefault()}
      onClick={() => {
        document.getSelection()?.removeAllRanges();
        quote(post.agent, passage.text);
      }}
    >
      <Quote /> Quote
    </Button>
  );
}

function AgentAnswer({
  post,
  parent,
  respond,
  collapsed,
  toggle,
}: {
  post: Reply;
  parent?: Reply;
  respond: (post: Reply) => void;
  collapsed: boolean;
  toggle: Toggle;
}) {
  const { agent, status, text = "", ref } = post;
  const body = useRef<HTMLDivElement>(null);
  const control = useRef<HTMLButtonElement>(null);
  // Keep the focused toggle mounted while a previously folded answer is remeasured.
  const [long, setLong] = useState(collapsed);

  useEffect(() => {
    const element = body.current;
    if (!element) return;
    // Use the height of twelve lines of body text. Hidden replies report zero height.
    const resize = new ResizeObserver(([entry]) => {
      if (entry?.contentRect.height) setLong(entry.contentRect.height >= 12 * 24);
    });
    resize.observe(element);
    return () => resize.disconnect();
  }, []);

  function foldButton(edge: Edge) {
    const label = collapsed ? "Expand" : "Collapse";
    return (
      <Button
        variant="quiet"
        ref={edge === "top" ? control : undefined}
        className="fold-answer"
        aria-label={`${label} answer from ${nameOf(agent)}`}
        aria-controls={`answer-${ref}`}
        aria-expanded={!collapsed}
        onClick={() => {
          toggle(ref, edge);
          if (edge === "bottom") control.current?.focus({ preventScroll: true });
        }}
        size="compact"
      >
        {collapsed ? <ChevronDown /> : <ChevronUp />} {label}
      </Button>
    );
  }

  return (
    <Message
      id={ref}
      agent={agent}
      receipts={status === "complete" && post.receipts && <PeerReceipts post={post} />}
      actions={
        <>
          {status === "complete" && (
            <IconButton
              icon={ReplyIcon}
              className="reply-button"
              label={`Reply to ${nameOf(agent)}`}
              onClick={() => respond(post)}
              size="compact"
            />
          )}
          {(long || collapsed) && foldButton("top")}
        </>
      }
    >
      {collapsed && (
        <div className="fold-preview">
          <ReplyText text={text} excerpt />
        </div>
      )}
      <div id={`answer-${ref}`} ref={body} hidden={collapsed}>
        {parent && <ReplyPreview post={parent} />}
        <ReplyText text={text} />
      </div>
      {long && !collapsed && foldButton("bottom")}
    </Message>
  );
}

function UserMessage({ room, turn, send, open, parent }: UserMessageProps & { parent?: Reply }) {
  return (
    <Message
      receipts={
        <>
          <time>{new Date(turn.time).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}</time>
          {turn.replies.map((reply) => (
            <UserReceipt key={reply.agent} {...{ reply, room, turn, send, open }} />
          ))}
        </>
      }
    >
      {parent && <ReplyPreview post={parent} />}
      {turn.to && <div className="directed">To {agentNames(turn.to)}</div>}
      {turn.text && <div className="prose">{turn.text}</div>}
      <Attachments files={turn.files} />
    </Message>
  );
}

export function Conversation(props: Props) {
  const { room, send, open, quote, review, back, terminal } = props;
  const scroll = useRef<HTMLDivElement>(null);
  const atBottom = useRef(true);
  const [dragging, setDragging] = useState(false);
  const [fileError, setFileError] = useState("");

  function trackEnd(el: HTMLDivElement) {
    atBottom.current = el.scrollHeight - el.scrollTop - el.clientHeight < 70;
  }

  function toggle(ref: string, edge: Edge) {
    const el = scroll.current;
    const answer = document.getElementById(ref);
    if (!el || !answer) return;
    const next = new Set(props.collapsed);
    const expanding = next.delete(ref);
    if (!expanding) next.add(ref);

    // Keep the edge the reader clicked in place, even when the browser clamps
    // scrollTop. Reopen near the top if there is little reading room below it.
    const before = answer.getBoundingClientRect();
    flushSync(() => props.onCollapse(next));
    const after = answer.getBoundingClientRect();
    const view = el.getBoundingClientRect();
    let top = edge === "bottom" ? before.bottom - after.height : before.top;
    if (expanding && top > view.top + view.height / 2) top = view.top + 12;
    el.scrollTop += after.top - Math.max(view.top, top);
    trackEnd(el);
  }

  const finishedReview = review && (review.ready || (!!waiting(room, review.agent) && !needsReview(room, review)));

  useEffect(() => {
    if (!finishedReview) return;
    const timer = window.setTimeout(back, 350);
    return () => clearTimeout(timer);
  }, [finishedReview, back]);

  const hasMessages = room.turns.length > 0;
  useEffect(() => {
    const el = scroll.current;
    if (!el || !hasMessages || review) return;
    // Keep the last message visible as the reply preview, draft or thread grows.
    const resize = new ResizeObserver(() => {
      if (atBottom.current) el.scrollTop = el.scrollHeight;
    });
    resize.observe(el);
    if (el.firstElementChild) resize.observe(el.firstElementChild);
    return () => resize.disconnect();
  }, [hasMessages, review]);

  const byRef = new Map(room.turns.flatMap(posts).map((post) => [post.ref, post]));
  const { draft, edit } = props;
  function attach(added: File[]) {
    if (draft.sending) return;
    const files = [...(draft.files ?? []), ...added];
    const validation = attachmentList.safeParse(fileInfo(files));
    if (!validation.success) {
      setFileError(validation.error.issues[0]?.message ?? "Couldn’t attach these files. Try again.");
      return;
    }
    setFileError("");
    edit({ ...draft, files });
    document.getElementById("message")?.focus({ preventScroll: true });
  }
  function respond(post: Reply) {
    const member = room.slots.some((s) => s.member && s.agent === post.agent);
    edit({
      ...draft,
      replyTo: { ref: post.ref, previous: draft.replyTo?.previous ?? draft.excluded },
      excluded: member ? room.slots.filter((s) => s.member && s.agent !== post.agent).map((s) => s.agent) : [],
    });
    back();
  }
  return (
    <section
      aria-label="Conversation"
      className={props.intro ? "conversation blank" : "conversation"}
      onDragOver={(event) => {
        if (!event.dataTransfer.types.includes("Files")) return;
        event.preventDefault();
        event.dataTransfer.dropEffect = draft.sending ? "none" : "copy";
        setDragging(!draft.sending);
      }}
      onDragLeave={(event) => {
        if (!(event.relatedTarget instanceof Node && event.currentTarget.contains(event.relatedTarget)))
          setDragging(false);
      }}
      onDrop={(event) => {
        if (!event.dataTransfer.types.includes("Files")) return;
        event.preventDefault();
        setDragging(false);
        const folder = Array.from(event.dataTransfer.items).some((item) => item.webkitGetAsEntry?.()?.isDirectory);
        if (folder || !event.dataTransfer.files.length) setFileError("Choose individual files inside the folder.");
        else attach(Array.from(event.dataTransfer.files));
      }}
    >
      {dragging && (
        <div className="file-drop">
          <Paperclip />
          Drop files to attach
        </div>
      )}
      {review?.run && (
        <TerminalView
          key={review.run}
          room={room.id}
          slot={review}
          run={review.run}
          send={send}
          terminal={terminal}
          review={memberState(room, review)}
          quote={(text) => quote(review.agent, text)}
          back={back}
        />
      )}
      {props.intro ?? (
        <div className="scroll" hidden={!!review} ref={scroll} onScroll={(event) => trackEnd(event.currentTarget)}>
          <div className="thread">
            {timeline(room.turns).map(({ turn, post }) => {
              const { replyTo } = post ?? turn;
              const parent = replyTo ? byRef.get(replyTo) : undefined;
              return post ? (
                <AgentAnswer
                  key={post.ref}
                  collapsed={!!props.collapsed?.has(post.ref)}
                  {...{ post, parent, respond, toggle }}
                />
              ) : (
                <UserMessage key={turn.id} {...{ room, turn, send, open, parent }} />
              );
            })}
          </div>
          {!review && !draft.sending && <QuoteSelection byRef={byRef} quote={quote} />}
        </div>
      )}
      {fileError && (
        <Alert dismissLabel="Dismiss attachment error" onDismiss={() => setFileError("")}>
          {fileError}
        </Alert>
      )}
      <Composer
        {...props}
        attach={attach}
        parent={draft.replyTo && byRef.get(draft.replyTo.ref)}
        onSubmit={() => {
          setFileError("");
          atBottom.current = true;
        }}
      />
    </section>
  );
}
