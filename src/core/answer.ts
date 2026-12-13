// A terminal indents responses and may wrap them before xterm gets the text.
// Keep Markdown structure, especially the relative indentation inside code.
const tools =
  /^(?:[•◦] (?:Ran |Called |Explored$|Opened https?:|Searched the web|Browsing the web|Hook failed|Working \()|⏺ (?:Bash|Read|Write|Edit|Search|Grep|Glob)\(|▸ Thought for )/u;
const item = /^(?:[-+*•]|\d+[.)])\s/u;
const block = /^(?:#{1,6}\s|>|\||[─━┌└│]|[-*_]{3,}|~~~|```)/u;
const tableDivider = /^ {0,3}\|(?:[ \t]*:?-+:?[ \t]*\|)+[ \t]*$/;

function pipeCount(line: string) {
  return line.match(/(?<!\\)\|/g)?.length ?? 0;
}

function joinWrap(left: string, right: string) {
  const end = left.trimEnd();
  // The terminal can even break a link immediately after the scheme.
  const inAddress = /(?:\]\(|<)(?:https?|file):[^\s)>]*$|https?:\/\/$/i.test(end);
  return end + (inAddress && !/^["'(]/.test(right) ? "" : " ") + right;
}

// Some CLIs insert real newlines before xterm sees the answer. Wait for the
// missing cell delimiters unless the last row is still streaming.
function tableRow(rows: string[], start: number, expected: number, preview: boolean): [string, number] {
  const row = rows[start] ?? "";
  let missing = expected - pipeCount(row);
  let joined = row;
  for (let i = start + 1; missing > 0 && i < rows.length; i++) {
    const part = rows[i]?.trimStart();
    if (!part || item.test(part) || (block.test(part) && !part.startsWith("|"))) break;
    missing -= pipeCount(part);
    if (missing < 0) break;
    joined = joinWrap(joined, part);
    if ((!missing && /(?<!\\)\|\s*$/.test(part)) || (preview && i === rows.length - 1)) return [joined, i];
  }
  return [row, start];
}

export function cleanAnswer(text: string, width?: number, preview = false) {
  let rows = text.trimEnd().split("\n");
  // Older prompts only marked the start of the turn. Tool blocks and the final
  // answer have separate speaker marks at column zero, unlike nested lists.
  let fence = "";
  let tool = -1;
  let speaker = -1;
  for (const [i, row] of rows.entries()) {
    const marker = /^\s*(`{3,}|~{3,})/.exec(row)?.[1];
    if (marker && !fence) fence = marker;
    else if (fence && row.trim() === fence) fence = "";
    else if (!fence) {
      if (tools.test(row)) tool = i;
      else if (/^[•⏺✦] /u.test(row)) speaker = i;
    }
  }
  if (tool !== -1) {
    if (speaker < tool) return "";
    rows = rows.slice(speaker);
    rows[0] = rows[0]?.replace(/^[•⏺✦] /u, "  ") ?? "";
  }

  // Saved replies used to be trimmed at both ends, including the first indent.
  const indents = rows.flatMap((line, i) => (line.trim() && (i || width) ? [line.search(/\S/)] : []));
  const margin = indents.length ? Math.min(...indents) : 0;
  // Saved replies still need structural repairs, but never reflow their prose.
  const saved = !width && tool === -1 && (margin !== 2 || item.test(rows[0] ?? ""));
  if (saved) rows = text.split("\n");
  else {
    rows = rows.map((row) => row.slice(Math.min(margin, row.match(/^ */)?.[0].length ?? 0)));
    if (/^`{4,}(?:markdown|md)?\s*$/i.test(rows[0] ?? "")) {
      rows.shift();
      if (/^`{4,}$/.test(rows.at(-1) ?? "")) rows.pop();
    }
  }

  const result: string[] = [];
  let previous = "";
  let tablePipes = 0;
  fence = "";
  for (let i = 0; i < rows.length; i++) {
    let row = rows[i] ?? "";
    const marker = /^\s*(`{3,}|~{3,})/.exec(row)?.[1];
    if (fence || marker) {
      if (!fence) fence = marker ?? "";
      else if (row.trim() === fence) fence = "";
      result.push(row);
      previous = "";
      tablePipes = 0;
      continue;
    }
    if (tableDivider.test(row)) {
      const count = pipeCount(row);
      tablePipes = previous.trimStart().startsWith("|") && pipeCount(previous) === count ? count : 0;
    } else if (!/^ {0,3}\|/.test(row)) tablePipes = 0;
    else if (tablePipes) [row, i] = tableRow(rows, i, tablePipes, preview);

    if (!saved) row = row.replace(/^(\s*)• /u, "$1- ");
    const next = row.trimStart();
    const length = previous.length + margin;
    const wrapped = width ? length + (next.split(/\s/, 1)[0]?.length ?? 0) >= width - 12 : length >= 68;
    const comparison = /^ {1,3}>\d/.test(row);
    const join =
      previous &&
      next &&
      wrapped &&
      (comparison || (!saved && !block.test(next))) &&
      !item.test(next) &&
      !block.test(previous.trimStart()) &&
      !previous.endsWith("  ") &&
      (!row.startsWith("    ") || item.test(previous.trimStart()));
    previous = row;
    if (join) row = joinWrap(result.pop() ?? "", next);
    // Older versions inserted a space at the wrap in inline file:line references.
    if (!/^(?: {4}|\t)/.test(row)) row = row.replace(/(`(?:[\w.-]+\/)+) (?=[\w.-]+\.\w+:\d+(?:-\d+)?`)/g, "$1");
    result.push(row);
  }
  const answer = result.join("\n");
  return saved ? answer : answer.trim();
}
