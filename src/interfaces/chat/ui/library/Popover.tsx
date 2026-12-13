import { Button } from "./Controls";
import { type ComponentProps, useLayoutEffect, useState, useId, useRef, type ReactNode, type RefObject } from "react";

interface Props extends Pick<ComponentProps<typeof Button>, "variant" | "size" | "className"> {
  buttonRef?: RefObject<HTMLButtonElement | null>;
  label: string;
  trigger: ReactNode;
  align?: "left" | "center" | "right";
  children: (close: () => void) => ReactNode;
}

// Native popovers get keyboard dismissal and can escape the scrolling message area.
export function Popover({
  buttonRef,
  label,
  trigger,
  children,
  align = "right",
  variant = "bare",
  ...buttonProps
}: Props) {
  const id = useId();
  const [shown, setShown] = useState(false);
  const ownButton = useRef<HTMLButtonElement>(null);
  const button = buttonRef ?? ownButton;
  const panel = useRef<HTMLDivElement>(null);
  function close() {
    panel.current?.hidePopover();
  }
  useLayoutEffect(() => {
    const box = panel.current;
    if (!shown || !box) return;
    function position() {
      const anchor = button.current?.getBoundingClientRect();
      const box = panel.current;
      if (!anchor || !box || !box.matches(":popover-open")) return;
      const offset = anchor.width - box.offsetWidth;
      const origin = anchor.left + (align === "left" ? 0 : align === "center" ? offset / 2 : offset);
      const left = Math.max(12, Math.min(origin, window.innerWidth - 12 - box.offsetWidth));
      const top =
        anchor.bottom + 8 + box.offsetHeight <= window.innerHeight - 12
          ? anchor.bottom + 8
          : Math.max(12, anchor.top - box.offsetHeight - 8);
      box.style.left = `${left}px`;
      box.style.top = `${top}px`;
    }
    position();
    const observer = new ResizeObserver(position);
    observer.observe(box);
    window.addEventListener("resize", position);
    // Enter in an empty chat opens the picker from the text field. Keep it usable by keyboard.
    if (buttonRef) box.querySelector("button")?.focus({ preventScroll: true });
    return () => {
      observer.disconnect();
      window.removeEventListener("resize", position);
    };
  }, [align, shown, button, buttonRef]);
  return (
    <>
      <Button ref={button} {...buttonProps} variant={variant} aria-label={label} title={label} popoverTarget={id}>
        {trigger}
      </Button>
      <div
        id={id}
        ref={panel}
        className="popover"
        popover="auto"
        onToggle={(event) => setShown(event.currentTarget.matches(":popover-open"))}
      >
        {shown && children(close)}
      </div>
    </>
  );
}
