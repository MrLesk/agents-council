import { Check, Copy } from "lucide-react";
import { useEffect, useState } from "react";
import { Button, MenuItem, TextField } from "./Controls";

type Props = {
  text: string;
  label: string;
  copiedLabel?: string;
  ariaLabel?: string;
  manualFieldLabel?: string;
};

export function CopyButton({ text, label, copiedLabel = "Copied", ariaLabel, manualFieldLabel }: Props) {
  const [status, setStatus] = useState<"ready" | "copied" | "manual">("ready");
  useEffect(() => {
    if (manualFieldLabel || status === "ready") return;
    const timeout = window.setTimeout(() => setStatus("ready"), 2000);
    return () => window.clearTimeout(timeout);
  }, [manualFieldLabel, status]);
  async function copy() {
    try {
      await navigator.clipboard.writeText(text);
      setStatus("copied");
    } catch {
      setStatus("manual");
    }
  }
  const content = (
    <>
      {status === "copied" ? <Check /> : <Copy />}
      <span aria-live="polite">
        {status === "copied" ? copiedLabel : status === "manual" && !manualFieldLabel ? "Select to copy" : label}
        {status === "manual" && manualFieldLabel && <small>Select and copy the text below.</small>}
      </span>
    </>
  );
  if (!manualFieldLabel)
    return (
      <Button variant="quiet" size="small" className="copy-action" onClick={copy} aria-label={ariaLabel}>
        {content}
      </Button>
    );
  return (
    <>
      <MenuItem className="copy-action" title={text} onClick={copy} aria-label={ariaLabel}>
        {content}
      </MenuItem>
      {status === "manual" && (
        <TextField label={manualFieldLabel} readOnly value={text} onFocus={(event) => event.target.select()} />
      )}
    </>
  );
}
