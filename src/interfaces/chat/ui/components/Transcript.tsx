import { CouncilMark, AgentMark, ReplyText, tone } from "../library";
import type { Nodes } from "mdast";
import { useEffect, useEffectEvent, useState } from "react";
import { flushSync } from "react-dom";
import remarkGfm from "remark-gfm";
import remarkParse from "remark-parse";
import { unified } from "unified";
import { type Agent, type Room, nameOf, agentNames, timeline } from "../../../../core/protocol";

const timestamp = new Intl.DateTimeFormat("en-GB", { dateStyle: "medium", timeStyle: "short" });
const markdown = unified().use(remarkParse).use(remarkGfm);

// Use the chat's Markdown grammar so punctuation inside code stays literal.
function plain(node: Nodes): string {
  if ("value" in node) return node.value;
  if (node.type === "break") return "\n";
  if (node.type === "thematicBreak") return "---";
  if (node.type === "image" || node.type === "imageReference") return node.alt ?? "";
  if (node.type === "definition") return `${node.identifier}: ${node.url}`;
  if (node.type === "footnoteReference") return `[${node.identifier}]`;
  const parts = node.children.map(plain);
  switch (node.type) {
    case "root":
      return parts.join("\n\n");
    case "list":
      return parts
        .map((part, i) => {
          const bullet = node.ordered ? `${(node.start ?? 1) + i}.` : "-";
          const checked = node.children[i]?.checked;
          const box = checked == null ? "" : checked ? "[x] " : "[ ] ";
          return `${bullet} ${box}${part.replaceAll("\n", "\n  ")}`;
        })
        .join("\n");
    case "listItem":
    case "table":
      return parts.join("\n");
    case "tableRow":
      return parts.join("\t");
    case "link": {
      const label = parts.join("");
      return label === node.url ? label : `${label} (${node.url})`;
    }
    default:
      return parts.join("");
  }
}

interface Message {
  id: string;
  author: string;
  agent?: Agent;
  text: string;
  details: string;
}

// Follow the order on screen. Only include text that belongs in the saved conversation.
function messages(room: Room) {
  const result: Message[] = [];
  const references = new Map<string, string>();
  function context(ref?: string) {
    const target = ref && references.get(ref);
    return target ? `Reply to ${target}` : "";
  }
  for (const { turn, post } of timeline(room.turns)) {
    if (post) {
      const { agent, text, ref, replyTo, status } = post;
      if (status !== "complete" || !text) continue;
      result.push({ id: ref, author: nameOf(agent), agent, text, details: context(replyTo) });
      references.set(ref, `#${result.length} (${nameOf(agent)})`);
      continue;
    }
    result.push({
      id: turn.id,
      author: turn.to?.length ? `You to ${agentNames(turn.to)}` : "You",
      text: [turn.text, ...(turn.files ?? []).map(({ name, size }) => `Attached file: ${name} (${size} bytes)`)]
        .filter(Boolean)
        .join("\n\n"),
      details: [timestamp.format(turn.time), context(turn.replyTo)].filter(Boolean).join(" · "),
    });
  }
  return result;
}

function filename(room: Room) {
  const title = room.name
    .replace(/[^\p{L}\p{N}\p{M} _-]+/gu, " ")
    .trim()
    .replace(/\s+/g, " ");
  return title ? `Council - ${Array.from(title).slice(0, 60).join("").trimEnd()}` : "Council chat";
}

export function textExport(room: Room, format: "txt" | "md") {
  const md = format === "md";
  const blocks = [`${md ? "# " : ""}${room.name || "Council chat"}`];
  for (const [index, { author, agent, details, text }] of messages(room).entries()) {
    const heading = `${md ? "## " : ""}${index + 1}. ${author}`;
    const label = details ? `${heading} · ${details}` : heading;
    const body = !md && agent ? plain(markdown.parse(text)) : text;
    blocks.push(`${label}${md ? "\n\n" : "\n"}${body}`);
  }
  return { name: `${filename(room)}.${format}`, content: `${blocks.join("\n\n")}\n` };
}

export function downloadChat(room: Room, format: "txt" | "md") {
  const { name, content } = textExport(room, format);
  const type = format === "md" ? "text/markdown" : "text/plain";
  const url = URL.createObjectURL(new Blob([content], { type: `${type};charset=utf-8` }));
  const link = document.createElement("a");
  link.download = name;
  link.href = url;
  link.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

// Render a fresh snapshot only for printing. The active view may be a terminal.
export function PrintChat({ room }: { room: Room }) {
  const [snapshot, setSnapshot] = useState<Room>();
  const prepare = useEffectEvent(() => {
    document.title = filename(room);
    flushSync(() => setSnapshot(room));
  });
  useEffect(() => {
    const title = document.title;
    const before = () => prepare();
    function after() {
      document.title = title;
      setSnapshot(undefined);
    }
    window.addEventListener("beforeprint", before);
    window.addEventListener("afterprint", after);
    return () => {
      window.removeEventListener("beforeprint", before);
      window.removeEventListener("afterprint", after);
    };
  }, []);
  if (!snapshot) return null;
  return (
    <section className="print-chat">
      <div className="print-brand">
        <CouncilMark /> Agents Council
      </div>
      {snapshot.name !== snapshot.turns[0]?.text && <h1>{snapshot.name || "Council chat"}</h1>}
      {messages(snapshot).map(({ id, author, agent, details, text }, index) => (
        <section key={id} className={agent ? "agent" : "human"} style={agent ? tone(agent) : undefined}>
          <div className="print-author">
            <span>#{index + 1}</span> {agent && <AgentMark agent={agent} />} {author}
            {details && <small>{details}</small>}
          </div>
          {agent ? (
            <ReplyText text={text} />
          ) : index === 0 && text === snapshot.name ? (
            <h1>{text}</h1>
          ) : (
            <div className="prose">{text}</div>
          )}
        </section>
      ))}
    </section>
  );
}
