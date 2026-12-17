/** Public adapter contract. This file is self-contained and has no runtime dependencies. */
export type Preferences = { model: string; effort: string };

export interface AgentProfile {
  /** Stable lowercase name used in transcripts and --to. */
  id: string;
  name: string;
  color: string;
  /** A short text mark, or strokes on a 32 by 32 canvas. Defaults to the first letter. */
  icon?: string | { path: string; width: number; color?: string }[];
  models?: Record<string, string>;
  efforts?: string[];
  /** A model can override the default choices. An empty list means automatic. */
  modelEfforts?: Record<string, string[]>;
}

export type PromptState =
  | "ready"
  | "blocked"
  | "unknown"
  | "login"
  | "folder"
  | "approval"
  | "choice"
  | "busy"
  | "setup"
  | "hooks";

/** The visible terminal after cursor movements and formatting have been applied. */
export interface TerminalView {
  text: string;
  startup: boolean;
  bracketedPaste: boolean;
  cursor: {
    line: string;
    column: number;
    before: string;
    after: string;
    above: string;
    below: string;
    wrapped: boolean;
    dimHint: boolean;
    grayHint: boolean;
  };
}

export interface AgentMessage {
  id: string;
  /** Includes Council's instructions and message tag. Preserve the tag. */
  text: string;
  followUp: boolean;
}

export type FolderMenu = {
  /** True when the highlighted choice grants access. */
  selected: boolean;
  /** True when the first row of the pair grants access. */
  acceptFirst: boolean;
};

/** A new function per settings change. Return one key, wait (undefined), or true after verification. */
export type ModelStep = (view: TerminalView, ready: boolean) => string | true | undefined;

export interface AgentAdapter extends AgentProfile {
  /** One executable on PATH. Defaults to id. No arguments or shell syntax. */
  command?: string;
  /** Request styled hints even when Council's own output is redirected. */
  colorHints?: boolean;
  /** Return ready only for a verified empty editor. Unknown requires manual review. */
  inspect(view: TerminalView): PromptState;
  /** Optional outgoing adaptation before Council sanitizes controls and wraps the paste. */
  formatMessage?(message: AgentMessage): string;
  /** Recognize a collapsed paste when the CLI hides the message tag. */
  pasted?(before: TerminalView, after: TerminalView): boolean;
  /** Remove CLI decorations from a rendered line before the shared reply parser reads it. */
  replyLine?(line: string): string;
  /** Only report a complete folder menu that names the exact working directory. */
  folder?(text: string, cwd: string): FolderMenu | undefined;
  /** Optional startup dialog with an explicit Escape to skip, once per reason. */
  escape?(text: string): "update" | "hooks" | undefined;
  /** Required when advertising model or reasoning choices. */
  configure?(preferences: Preferences): ModelStep;
}
