import { Check, CheckCheck, CircleAlert, Clock3 } from "lucide-react";
import type { ComponentProps } from "react";
import { Popover } from "./Popover";
import { names, type Agent } from "../../../../core/protocol";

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

export function AgentMark({ agent }: { agent: Agent }) {
  return (
    <svg viewBox="0 0 32 32" className={`mark ${agent}`} aria-hidden="true">
      {agent === "claude" && (
        <g stroke="currentColor" strokeWidth="3.2" strokeLinecap="round">
          {[0, 29, 59, 90, 120, 150].map((n) => (
            <path key={n} d="M3 16H29" transform={`rotate(${n} 16 16)`} />
          ))}
        </g>
      )}
      {agent === "codex" && (
        <g stroke="currentColor" strokeWidth="2.7" fill="none" strokeLinecap="round" strokeLinejoin="round">
          <path d="M4 10Q4 6 8 6H24Q28 6 28 10V22Q28 26 24 26H8Q4 26 4 22Z" />
          <path d="m10 12 4 4-4 4m7 0h5" />
        </g>
      )}
      {agent === "agy" && (
        <g fill="none" strokeWidth="4.3" strokeLinecap="round">
          <path d="M3 25C10 22 9 6 16 6" stroke="#6dacff" />
          <path d="M16 6C23 6 22 22 29 25" stroke="#7ee1b3" />
          <path d="M12.5 8Q16 3.8 19.5 8" stroke="#ffd476" />
          <path d="M3 25Q5 24 6 22" stroke="#ff8778" />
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
    <span className={`profile ${agent}${delivery ? ` receipt ${delivery}` : ""}`} aria-hidden="true">
      <AgentMark agent={agent} />
      {delivery ? <DeliveryIcon state={delivery} /> : status && <i className={`dot ${status}`} />}
    </span>
  );
}

export function AgentLabel({ agent, label = names[agent], detail }: { agent: Agent; label?: string; detail?: string }) {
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
