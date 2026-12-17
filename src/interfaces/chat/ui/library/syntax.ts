export type TokenKind = "plain" | "comment" | "string" | "keyword" | "number" | "type" | "fn" | "add" | "del";

export interface Token {
  kind: TokenKind;
  value: string;
}

const keywords = new Set([
  "as",
  "async",
  "await",
  "break",
  "case",
  "catch",
  "class",
  "const",
  "continue",
  "def",
  "default",
  "defer",
  "delete",
  "do",
  "elif",
  "else",
  "enum",
  "export",
  "extends",
  "false",
  "finally",
  "fn",
  "for",
  "from",
  "func",
  "function",
  "go",
  "if",
  "impl",
  "import",
  "in",
  "interface",
  "let",
  "match",
  "mut",
  "new",
  "nil",
  "None",
  "null",
  "of",
  "package",
  "private",
  "protected",
  "pub",
  "public",
  "raise",
  "readonly",
  "return",
  "select",
  "self",
  "static",
  "struct",
  "super",
  "switch",
  "this",
  "throw",
  "trait",
  "true",
  "True",
  "False",
  "try",
  "type",
  "typeof",
  "undefined",
  "use",
  "var",
  "void",
  "where",
  "while",
  "with",
  "yield",
]);

const shellKeywords = new Set([
  "case",
  "do",
  "done",
  "elif",
  "else",
  "esac",
  "exec",
  "export",
  "fi",
  "for",
  "function",
  "if",
  "in",
  "local",
  "return",
  "set",
  "then",
  "unset",
  "while",
]);

const pattern =
  /(\/\/[^\n]*|\/\*[\s\S]*?\*\/|#[^\n]*)|("(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'|`(?:\\.|[^`\\])*`)|\b(0x[0-9a-fA-F_]+|\d+(?:[._]\d+)*(?:e[+-]?\d+)?)\b|\b([A-Za-z_$][A-Za-z0-9_$]*)\b/g;

function diffKind(line: string): TokenKind {
  if (line.startsWith("+") && !line.startsWith("+++")) return "add";
  if (line.startsWith("-") && !line.startsWith("---")) return "del";
  if (line.startsWith("@@")) return "type";
  return "plain";
}

function highlightDiff(code: string): Token[] {
  return code.split(/(?<=\n)/).map((value) => ({ kind: diffKind(value), value }));
}

export function tokenizeCode(code: string, language?: string): Token[] {
  const lang = language?.toLowerCase() ?? "";
  if (lang === "diff" || lang === "patch") return highlightDiff(code);
  const shell = lang === "sh" || lang === "bash" || lang === "zsh" || lang === "shell";
  const hashComments =
    shell || lang === "py" || lang === "python" || lang === "yaml" || lang === "yml" || lang === "toml";
  const words = shell ? shellKeywords : keywords;
  const tokens: Token[] = [];
  let cursor = 0;

  for (const match of code.matchAll(pattern)) {
    const index = match.index ?? 0;
    const raw = match[0];
    if (raw.startsWith("#") && !hashComments) continue;
    if (index > cursor) tokens.push({ kind: "plain", value: code.slice(cursor, index) });

    let kind: TokenKind = "plain";
    if (match[1]) kind = "comment";
    else if (match[2]) kind = "string";
    else if (match[3]) kind = "number";
    else if (match[4]) {
      const word = match[4];
      const next = code[index + word.length];
      if (words.has(word)) kind = "keyword";
      else if (next === "(") kind = "fn";
      else if (/^[A-Z][A-Za-z0-9_]*$/.test(word) && /[a-z]/.test(word)) kind = "type";
    }
    tokens.push({ kind, value: raw });
    cursor = index + raw.length;
  }

  if (cursor < code.length) tokens.push({ kind: "plain", value: code.slice(cursor) });
  return tokens;
}
