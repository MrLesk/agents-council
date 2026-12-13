import { CopyButton } from "./CopyButton";
import { isValidElement, memo, type ReactNode } from "react";
import Markdown, { type Components } from "react-markdown";
import remarkGfm from "remark-gfm";

function CodeBlock({ children }: { children?: ReactNode }) {
  if (!isValidElement<{ className?: string; children?: string }>(children)) return <pre>{children}</pre>;
  const language = children.props.className?.match(/language-(\S+)/)?.[1];
  const text = children.props.children ?? "";
  // A streaming reply can contain a fence before its first line of code.
  if (!text.trim()) return null;
  return (
    <div className="code-block">
      <div>
        <span>{language || "Code"}</span>
        <CopyButton text={text.replace(/\n$/, "")} label="Copy" ariaLabel="Copy code" />
      </div>
      <pre>{children}</pre>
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
  if (excerpt)
    return (
      <span>
        <Markdown allowedElements={[]} unwrapDisallowed>
          {text.slice(0, 160)}
        </Markdown>
      </span>
    );
  return (
    <div className="prose answer">
      <Markdown remarkPlugins={[remarkGfm]} components={components}>
        {text}
      </Markdown>
    </div>
  );
});
