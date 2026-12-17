import { Check, CheckCheck, CircleAlert, Clock3 } from "lucide-react";
import type { CSSProperties, ComponentProps } from "react";
import { Popover } from "./Popover";
import { nameOf, profile, type Agent } from "../../../../core/protocol";

export function CouncilMark() {
  return (
    <svg viewBox="0 0 40 40" className="brand-mark" aria-hidden="true">
      <g fill="none" stroke="currentColor" strokeWidth="3.3" strokeLinejoin="round">
        <path d="M20 3 31 9.5V22L20 28.5 9 22V9.5Z" />
        <path d="m13.5 11 11 6.5V30l-11 6.5L2.5 30V17.5Z" />
        <path d="m26.5 11 11 6.5V30l-11 6.5-11-6.5V17.5Z" />
      </g>
    </svg>
  );
}

export function tone(agent: Agent): CSSProperties {
  return { "--tone": profile(agent).color } as CSSProperties;
}
export function AgentMark({ agent }: { agent: Agent }) {
  const { name, icon = Array.from(name)[0]?.toUpperCase() ?? "?" } = profile(agent);
  return (
    <svg viewBox="0 0 32 32" className="mark" style={tone(agent)} aria-hidden="true">
      {typeof icon === "string" ? (
        <text
          fill="currentColor"
          textAnchor="middle"
          x="16"
          y="24"
          fontSize={icon.length > 1 ? 16 : 28}
          fontWeight="bold"
        >
          {icon}
        </text>
      ) : (
        <g fill="none" strokeLinecap="round" strokeLinejoin="round">
          {icon.map(({ path, width, color }) => (
            <path key={path} d={path} stroke={color ?? "currentColor"} strokeWidth={width} />
          ))}
        </g>
      )}
    </svg>
  );
}

type Delivery = "queued" | "attention" | "read" | "sent";

export function DeliveryIcon({ state }: { state: Delivery }) {
  const Icon = { queued: Clock3, attention: CircleAlert, read: CheckCheck, sent: Check }[state];
  return <Icon className={`badge ${state}`} aria-hidden="true" />;
}

export function Avatar({
  agent,
  status,
  delivery,
}: {
  agent: Agent;
  status?: "ready" | "busy" | "attention";
  delivery?: Delivery;
}) {
  return (
    <span
      style={tone(agent)}
      className={`profile agent-${agent}${delivery ? ` receipt ${delivery}` : ""}`}
      aria-hidden="true"
    >
      <AgentMark agent={agent} />
      {delivery ? <DeliveryIcon state={delivery} /> : status && <i className={`dot ${status}`} />}
    </span>
  );
}

export function AgentLabel({
  agent,
  label = nameOf(agent),
  detail,
}: {
  agent: Agent;
  label?: string;
  detail?: string;
}) {
  return (
    <span className="agent-label">
      <AgentMark agent={agent} />
      <span>
        {label}
        {detail && <small>{detail}</small>}
      </span>
    </span>
  );
}

export function AgentInfo({ agent, status, label }: { agent: Agent; status?: string; label?: string }) {
  return (
    <div className="agent-info">
      <AgentLabel agent={agent} label={label} />
      {status && <span>{status}</span>}
    </div>
  );
}

export function Receipt({
  agent,
  state,
  ...props
}: Pick<ComponentProps<typeof Popover>, "label" | "align" | "children"> & {
  agent: Agent;
  state: Delivery;
}) {
  return <Popover {...props} className="profile-trigger" trigger={<Avatar agent={agent} delivery={state} />} />;
}
