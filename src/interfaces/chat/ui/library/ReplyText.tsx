import { CopyButton } from "./CopyButton";
import { tokenizeCode } from "./syntax";
import { isValidElement, memo, type ReactNode } from "react";
import Markdown, { type Components } from "react-markdown";
import remarkGfm from "remark-gfm";
import remarkParse from "remark-parse";
import { unified } from "unified";

interface AstNode {
  type: string;
  value?: string;
  children?: AstNode[];
}

const excerptParser = unified().use(remarkParse).use(remarkGfm);

function collectText(node: AstNode): string {
  if (node.type === "table") {
    const rows = (node.children ?? [])
      .map((row) =>
        (row.children ?? [])
          .map((cell) => (cell.children ?? []).map(collectText).join("").trim())
          .filter(Boolean)
          .join(" · "),
      )
      .filter(Boolean);
    return rows.join("; ");
  }
  if (typeof node.value === "string") return node.value;
  if (!node.children?.length) return "";
  const separator =
    node.type === "root" || node.type === "list" || node.type === "blockquote" || node.type === "listItem" ? " " : "";
  return node.children
    .map(collectText)
    .filter((part) => (separator ? part.trim().length > 0 : part.length > 0))
    .join(separator);
}

export function plainExcerpt(text: string): string {
  const tree = excerptParser.parse(text.slice(0, 320)) as unknown as AstNode;
  return collectText(tree).replace(/\s+/g, " ").trim().slice(0, 160);
}

function CodeBlock({ children }: { children?: ReactNode }) {
  if (!isValidElement<{ className?: string; children?: string }>(children)) return <pre>{children}</pre>;
  const language = children.props.className?.match(/language-(\S+)/)?.[1];
  const text = children.props.children ?? "";
  // A streaming reply can contain a fence before its first line of code.
  if (!text.trim()) return null;
  const tokens = tokenizeCode(text, language);
  return (
    <div className="code-block">
      <div>
        <span className="code-lang">{language || "code"}</span>
        <CopyButton text={text.replace(/\n$/, "")} label="Copy" ariaLabel="Copy code" />
      </div>
      <pre>
        <code className={children.props.className}>
          {tokens.map((token, i) =>
            token.kind === "plain" ? (
              token.value
            ) : (
              <span key={`${i}-${token.kind}`} className={`tok tok-${token.kind}`}>
                {token.value}
              </span>
            ),
          )}
        </code>
      </pre>
    </div>
  );
}

// Treat terminal text as untrusted. Never fetch images, inject HTML or run custom URL schemes.
const components: Components = {
  pre: CodeBlock,
  img: ({ alt }) => <span>{alt}</span>,
  a: ({ href, children }) =>
    href && /^https?:\/\//i.test(href) ? (
      <a href={href} target="_blank" rel="noopener noreferrer">
        {children}
      </a>
    ) : (
      children
    ),
};

export const ReplyText = memo(function ReplyText({ text, excerpt = false }: { text: string; excerpt?: boolean }) {
  // A reply preview sits inside a button. It must not include links or controls.
  if (excerpt) return <span>{plainExcerpt(text)}</span>;
  return (
    <div className="prose answer">
      <Markdown remarkPlugins={[remarkGfm]} components={components}>
        {text}
      </Markdown>
    </div>
  );
});
