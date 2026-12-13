import { Check, type LucideIcon } from "lucide-react";
import type { ComponentProps, ReactNode } from "react";

type ButtonProps = ComponentProps<"button"> & {
  variant?: "plain" | "quiet" | "accent" | "primary" | "danger" | "icon" | "bare";
  size?: "small" | "compact";
};

export function Button({ type = "button", variant = "plain", size, ...props }: ButtonProps) {
  return <button type={type} data-variant={variant} data-size={size} {...props} />;
}

type IconButtonProps = Omit<ButtonProps, "children" | "aria-label"> & { label: string; icon: LucideIcon };

export function IconButton({ icon: Icon, label, title = label, variant = "icon", ...props }: IconButtonProps) {
  return (
    <Button variant={variant} aria-label={label} title={title} {...props}>
      <Icon aria-hidden="true" />
    </Button>
  );
}

type MenuItemProps = Omit<ButtonProps, "variant" | "aria-current"> & {
  selected?: boolean;
  tone?: "accent" | "danger";
};

export function MenuItem({ selected, tone, children, className = "", ...props }: MenuItemProps) {
  return (
    <Button
      variant="bare"
      className={`menu-action ${className}`.trim()}
      data-tone={tone}
      aria-current={selected}
      {...props}
    >
      {children}
      {selected && <Check className="selected-mark" aria-hidden="true" />}
    </Button>
  );
}

export function MenuLabel({ children }: { children: ReactNode }) {
  return <div className="menu-label">{children}</div>;
}

export function TextField({
  label,
  className = "",
  ...props
}: Omit<ComponentProps<"input">, "type"> & { label: string }) {
  return <input type="text" className={`text-field ${className}`.trim()} aria-label={label} {...props} />;
}

export function SelectField({ label, ...props }: ComponentProps<"select"> & { label: string }) {
  return (
    <label className="select-field">
      {label}
      <select {...props} />
    </label>
  );
}

export function RadioOption({
  label,
  description,
  ...props
}: Omit<ComponentProps<"input">, "type"> & {
  label: string;
  description: string;
}) {
  return (
    <label className="radio-option">
      <input type="radio" {...props} />
      <span>
        {label}
        <small>{description}</small>
      </span>
    </label>
  );
}
