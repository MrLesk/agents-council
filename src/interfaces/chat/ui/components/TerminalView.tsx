import { AgentMark, Button, IconButton } from "../library";
import { useEffect, useRef, useState, type RefObject } from "react";
import { Terminal } from "@xterm/xterm";
import { FitAddon } from "@xterm/addon-fit";
import { Check, Square, TextQuote, X } from "lucide-react";
import { nameOf, columns, rows as rowLimits, type Slot } from "../../../../core/protocol";
import type { Send, ScreenEvent } from "../hooks/useCouncil";

// The server emulator handles device queries even with zero viewers. Avoid duplicate replies.
function deviceReply(data: string) {
  return (
    data.startsWith("\x1b]") ||
    data.startsWith("\x1bP") ||
    (data.startsWith("\x1b[") && /^[?>\d;]*[cnRIO]$/.test(data.slice(2)))
  );
}

export interface TerminalProps {
  room: string;
  slot: Slot;
  run: string;
  review?: string;
  send: Send;
  terminal: RefObject<((event: ScreenEvent) => void) | null>;
  quote: (text: string) => void;
  back: () => void;
}

export function TerminalView({ room, slot, run, send, terminal, quote, back, review }: TerminalProps) {
  const element = useRef<HTMLDivElement>(null);
  const [selection, setSelection] = useState("");
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    const host = element.current;
    if (!host) return;
    const term = new Terminal({
      cursorBlink: true,
      fontSize: 14,
      fontFamily: "'SFMono-Regular', Consolas, 'Liberation Mono', monospace",
      lineHeight: 1.2,
      scrollback: 2000,
      theme: { background: "#0d0e11", foreground: "#ededee", cursor: "#f4c27a" },
    });
    const fit = new FitAddon();
    term.loadAddon(fit);
    term.open(host);
    const resize = () => {
      if (!host.isConnected || !host.clientWidth || !host.clientHeight) return;
      const dims = fit.proposeDimensions();
      if (!dims || !Number.isFinite(dims.cols) || !Number.isFinite(dims.rows)) return;
      const cols = Math.max(columns.min, Math.min(dims.cols, columns.max));
      const rows = Math.max(rowLimits.min, Math.min(dims.rows, rowLimits.max));
      if (cols !== term.cols || rows !== term.rows) send({ type: "resize", room, run, cols, rows });
    };
    const observer = new ResizeObserver(resize);
    term.onSelectionChange(() => setSelection(term.getSelection()));
    term.onData((data) => {
      if (!deviceReply(data)) send({ type: "input", room, run, data });
    });
    terminal.current = (event) => {
      if (event.run !== run) return;
      if (event.type === "output") term.write(event.data);
      else if (event.type === "size") term.resize(event.cols, event.rows);
      else {
        term.resize(event.cols, event.rows);
        term.write(event.data, () => {
          if (!host.isConnected) return;
          observer.observe(host);
          setLoaded(true);
          term.focus();
        });
      }
    };
    send({ type: "watch", room, run });
    return () => {
      observer.disconnect();
      terminal.current = null;
      send({ type: "unwatch", room, run });
      term.dispose();
    };
  }, [room, run, send, terminal]);

  const endLabel = `End session for ${nameOf(slot.agent)}`;
  function endSession() {
    if (
      !confirm(
        `${endLabel}?\n\n${nameOf(slot.agent)} will leave this chat. Its work will stop and its pending messages will be cancelled. You’ll keep the chat history.`,
      )
    )
      return;
    send({ type: "stop", room, run });
    back();
  }
  return (
    <section
      className={review ? "terminal-view inline" : "terminal-view"}
      aria-label={`${nameOf(slot.agent)} terminal`}
    >
      <div className="terminal-bar">
        <AgentMark agent={slot.agent} />
        <strong>{nameOf(slot.agent)}</strong>
        {review ? (
          <>
            <output>
              {slot.attention === "hooks"
                ? "Choose whether to allow this project’s scripts to run."
                : slot.attention === "folder"
                  ? "Review folder access."
                  : slot.attention === "model"
                    ? "Check the model and reasoning level, then confirm when ready."
                    : review}
            </output>
            <IconButton icon={X} label="Close review" title="Back to chat" onClick={back} />
          </>
        ) : (
          <>
            {selection && (
              <Button
                variant="quiet"
                className="terminal-quote"
                aria-label="Quote in Council"
                title="Quote in Council"
                onClick={() => quote(selection)}
              >
                <TextQuote />
                <span>Quote in Council</span>
              </Button>
            )}
            <Button
              variant="danger"
              className="end-session"
              aria-label={endLabel}
              title={endLabel}
              onClick={endSession}
            >
              <Square aria-hidden="true" fill="currentColor" />
              End session
            </Button>
          </>
        )}
      </div>
      <div className="terminal-host" ref={element} />
      {(slot.canConfirm || slot.attention === "model") && (
        <div className="terminal-footer">
          <span>
            {slot.attention === "model"
              ? "Choose your settings in /model. Confirm to resume delivery."
              : "Only confirm if the agent is ready and its message box is empty."}
          </span>
          <Button
            variant="primary"
            disabled={!loaded || !slot.canConfirm}
            onClick={() => send({ type: "confirmPrompt", room, run })}
          >
            <Check />
            Confirm ready
          </Button>
        </div>
      )}
    </section>
  );
}
