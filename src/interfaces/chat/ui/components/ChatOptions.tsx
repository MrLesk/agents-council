import { Button, CopyButton, MenuItem, MenuLabel, Popover, RadioOption } from "../library";
import { Download, Ellipsis, Printer, Trash2 } from "lucide-react";
import { posts, type Room } from "../../../../core/protocol";
import type { Send } from "../hooks/useCouncil";
import { downloadChat } from "./Transcript";

const modes = [
  {
    value: "immediate",
    title: "Discuss together",
    description: "Agents can reply to each other once, right away. Extra replies may count toward your usage limit.",
  },
  {
    value: "next",
    title: "Answer independently",
    description: "Agents see each other’s answers when you send your next message.",
  },
] as const;

export function SharingOptions({
  selected,
  onChange,
}: {
  selected: Room["sharing"];
  onChange: (choice: Room["sharing"]) => void;
}) {
  return (
    <fieldset>
      <legend>How should agents reply?</legend>
      {modes.map(({ value, title, description }) => (
        <RadioOption
          key={value}
          label={title}
          description={description}
          name="sharing"
          checked={selected === value}
          onChange={() => onChange(value)}
        />
      ))}
    </fieldset>
  );
}

export function ChatOptions({ room, send, close }: { room: Room; send: Send; close: () => void }) {
  const hasMessages = room.turns.length > 0;
  return (
    <Popover variant="icon" className="chat-menu" label="Chat options" trigger={<Ellipsis />}>
      {(dismiss) => (
        <div className="chat-options">
          <SharingOptions
            selected={room.sharing}
            onChange={(sharing) => send({ type: "sharing", room: room.id, sharing })}
          />
          {hasMessages && (
            <div className="export-chat">
              <MenuLabel>
                Export chat
                {room.turns.some((turn) =>
                  posts(turn).some((r) => r.status === "waiting" || r.status === "queued"),
                ) && <small>Only finished replies are exported.</small>}
              </MenuLabel>
              <div className="formats">
                {(["txt", "md"] as const).map((format) => (
                  <Button
                    key={format}
                    size="small"
                    onClick={() => {
                      downloadChat(room, format);
                      dismiss();
                    }}
                  >
                    <Download /> {format === "txt" ? "TXT" : "Markdown"}
                  </Button>
                ))}
                <Button
                  size="small"
                  title="Choose Save as PDF in the print dialog"
                  onClick={() => {
                    dismiss();
                    window.print();
                  }}
                >
                  <Printer /> PDF
                </Button>
              </div>
              {room.transcriptPath ? (
                <CopyButton
                  key={room.transcriptPath}
                  text={room.transcriptPath}
                  label="Copy chat path"
                  copiedLabel="Path copied"
                  manualFieldLabel="Chat file path"
                />
              ) : (
                <p>Chat path unavailable. You can still export a copy.</p>
              )}
            </div>
          )}
          {(hasMessages || room.slots.some((s) => s.member)) && (
            <div className="delete-chat">
              <MenuItem
                onClick={() => {
                  dismiss();
                  close();
                }}
                tone="danger"
              >
                <Trash2 /> Delete chat
              </MenuItem>
            </div>
          )}
        </div>
      )}
    </Popover>
  );
}
