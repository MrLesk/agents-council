import { useRef } from "react";
import { File as FileIcon, Paperclip, X } from "lucide-react";
import { IconButton } from "./Controls";
import type { Attachment } from "../../../../core/protocol";

function fileSize(bytes: number) {
  if (bytes < 1024) return `${bytes} B`;
  const mb = bytes >= 1024 * 1024;
  const value = bytes / (mb ? 1024 * 1024 : 1024);
  return `${Number(value.toFixed(1))} ${mb ? "MB" : "KB"}`;
}

interface Props {
  files?: Attachment[];
  remove?: (index: number) => void;
  disabled?: boolean;
}

export function Attachments({ files, remove, disabled }: Props) {
  if (!files?.length) return null;
  return (
    <ul className="attachments" aria-label="Attachments">
      {files.map(({ name, size }, index) => (
        // biome-ignore lint/suspicious/noArrayIndexKey: The order distinguishes files with the same name and size.
        <li key={`${name}-${index}`}>
          <FileIcon aria-hidden="true" />
          <span title={name}>{name}</span>
          <small>{fileSize(size)}</small>
          {remove && (
            <IconButton
              icon={X}
              size="compact"
              disabled={disabled}
              label={`Remove ${name}`}
              title="Remove attachment"
              onClick={() => remove(index)}
            />
          )}
        </li>
      ))}
    </ul>
  );
}

export function FilePicker({
  onPick,
  disabled,
  title,
}: {
  onPick: (files: File[]) => void;
  disabled?: boolean;
  title?: string;
}) {
  const picker = useRef<HTMLInputElement>(null);
  return (
    <>
      <input
        ref={picker}
        type="file"
        multiple
        hidden
        disabled={disabled}
        onChange={(event) => {
          const input = event.currentTarget;
          if (input.files?.length) onPick(Array.from(input.files));
          input.value = "";
        }}
      />
      <IconButton
        icon={Paperclip}
        className="attach"
        label="Attach files"
        title={title}
        disabled={disabled}
        onClick={() => picker.current?.click()}
      />
    </>
  );
}
