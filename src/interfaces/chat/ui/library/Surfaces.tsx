import { ChevronDown, X } from "lucide-react";
import { useId, useLayoutEffect, useRef, type ReactNode } from "react";
import { IconButton } from "./Controls";

interface DialogProps {
  title: string;
  closeLabel: string;
  onDismiss: () => void;
  className?: string;
  children: ReactNode;
}

export function Dialog({ title, closeLabel, onDismiss, className, children }: DialogProps) {
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  useLayoutEffect(() => {
    const element = ref.current;
    element?.showModal();
    return () => element?.close();
  }, []);
  return (
    <dialog ref={ref} className={className} onCancel={onDismiss} aria-labelledby={titleId}>
      <div className="dialog-heading">
        <h2 id={titleId}>{title}</h2>
        <IconButton label={closeLabel} icon={X} onClick={onDismiss} />
      </div>
      {children}
    </dialog>
  );
}

export function Disclosure({ title, group, children }: { title: string; group?: string; children: ReactNode }) {
  return (
    <details
      className="disclosure"
      name={group}
      onToggle={({ currentTarget }) => {
        if (currentTarget.open) currentTarget.scrollIntoView({ block: "nearest" });
      }}
    >
      <summary>
        {title}
        <ChevronDown aria-hidden="true" />
      </summary>
      {children}
    </details>
  );
}

export function Alert({
  children,
  onDismiss,
  dismissLabel = "Dismiss",
}: {
  children: ReactNode;
  onDismiss?: () => void;
  dismissLabel?: string;
}) {
  return (
    <div role="alert" className="alert">
      {children}
      {onDismiss && <IconButton label={dismissLabel} icon={X} onClick={onDismiss} />}
    </div>
  );
}
