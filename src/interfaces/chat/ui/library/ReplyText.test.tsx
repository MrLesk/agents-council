import { expect, test } from "bun:test";
import { renderToStaticMarkup } from "react-dom/server";
import { cleanAnswer } from "../../../../core/answer";
import { ReplyText } from "./ReplyText";

test("agent Markdown shows lists, tables and code without loading remote content", () => {
  const text = [
    "**Review**",
    "",
    "- A",
    "- B",
    "",
    "| A | B |",
    "| - | - |",
    "| 0 | 1 |",
    "",
    "```ts",
    "if (ok) {",
    "  run();",
    "}",
    "```",
    "",
    "Try `run()`. [Info](https://example.com) [Bad](javascript:alert(1))",
    "",
    "![Description](https://example.com/track) <script>alert(1)</script>",
  ].join("\n");
  const html = renderToStaticMarkup(<ReplyText text={text} />);
  expect(html).toContain("<strong>Review</strong>");
  expect(html).toContain("<li>A</li>");
  expect(html).toContain("<table>");
  expect(html.replace(/<[^>]+>/g, "")).toContain("  run();");
  expect(html).toContain('aria-label="Copy code"');
  expect(html).toContain("<code>run()</code>");
  expect(html).toContain('href="https://example.com"');
  expect(html).not.toContain("javascript:");
  expect(html).not.toContain("<img");
  expect(html).not.toContain("<script>");
});

test("restored tables show one row per finding with an intact, safe link", () => {
  const text = [
    "| Issue | Finding |",
    "|---|---|",
    "| Load | Each batch,",
    "including the first, is checked. |",
    "| Limits | See the [documented limit](https://",
    "example.org/api/#limits) for each request. |",
    "| Access | [Untrusted](javascript:alert(1)) |",
  ].join("\n");
  const restored = cleanAnswer(text);
  const html = renderToStaticMarkup(<ReplyText text={restored} />);
  expect(cleanAnswer(restored)).toBe(restored);
  expect(html.match(/<td>/g)).toHaveLength(6);
  expect(html).not.toContain("<td></td>");
  expect(html).toContain("<td>Each batch, including the first, is checked.</td>");
  expect(html).toContain('href="https://example.org/api/#limits"');
  expect(html).toContain(">documented limit</a>");
  expect(html).not.toContain("javascript:");
});

test("a reply preview shows the words without Markdown punctuation or interactive elements", () => {
  const html = renderToStaticMarkup(<ReplyText text="**Run** `hello()`. [More](https://example.com)" excerpt />);
  expect(html).toBe("<span>Run hello(). More</span>");
  const tableHtml = renderToStaticMarkup(
    <ReplyText
      text={"| Layer | Cost |\n| --- | --- |\n| Client jitter | ~10 LOC |\n| Edge bucket | 1 counter |"}
      excerpt
    />,
  );
  expect(tableHtml).toBe("<span>Layer · Cost; Client jitter · ~10 LOC; Edge bucket · 1 counter</span>");
  expect(tableHtml).not.toContain("|");
  expect(tableHtml).not.toContain("---");
});

test("streaming Markdown shows code controls only once there is code to copy", () => {
  const start = "4. **Review**\n   - A reference to [file](file:/\n\n";
  const render = (suffix: string) => renderToStaticMarkup(<ReplyText text={start + suffix} />);
  for (const fence of ["```", "````", "```js\n  \n", "~~~\n\n~~~"]) {
    const html = render(fence);
    expect(html).toContain("Review");
    expect(html).not.toContain("code-block");
    expect(html).not.toContain("Copy code");
    expect(html).not.toContain("<pre>");
  }
  const code = "```js\n  const value = 42;";
  for (const suffix of [code, [code, "```", "", "```"].join("\n")]) {
    const html = render(suffix);
    expect(html.match(/Copy code/g)).toHaveLength(1);
    expect(html).toContain('class="language-js"');
    expect(html.replace(/<[^>]+>/g, "")).toContain("  const value = 42;");
  }
});
