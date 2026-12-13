import { AgentLabel, Button, MenuItem, SelectField } from "../library";
import { ArrowLeft } from "lucide-react";
import { useState } from "react";
import { effortNames, efforts, models, names, type Slot } from "../../../../core/protocol";
import type { Send } from "../hooks/useCouncil";

export function ModelPicker({ room, slot, send, close }: { room: string; slot: Slot; send: Send; close: () => void }) {
  const { agent, run, ready, preferences } = slot;
  const [model, setModel] = useState(preferences?.model ?? "");
  const [effort, setEffort] = useState(preferences?.effort ?? "");
  const levels = efforts(agent, model);
  const changed = model !== (preferences?.model ?? "") || effort !== (preferences?.effort ?? "");
  return (
    <>
      {!slot.member && (
        <MenuItem onClick={close}>
          <ArrowLeft /> <AgentLabel agent={agent} />
        </MenuItem>
      )}
      <div className="model-picker">
        <SelectField
          label="Model"
          value={model}
          onChange={(event) => {
            const value = event.target.value;
            setModel(value);
            if (!efforts(agent, value).includes(effort)) setEffort("");
          }}
        >
          <option value="">Default</option>
          {Object.entries(models[agent]).map(([value, label]) => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
        </SelectField>
        <SelectField
          label="Reasoning"
          value={effort}
          disabled={!levels.length}
          onChange={(event) => setEffort(event.target.value)}
        >
          <option value="">{levels.length ? "Default" : "Automatic"}</option>
          {levels.map((value) => (
            <option key={value} value={value}>
              {effortNames[value]}
            </option>
          ))}
        </SelectField>
        {run && changed && (
          <p>
            {ready
              ? "Your chat stays saved. This agent won’t remember earlier messages."
              : "Wait until the agent is ready to change its settings."}
          </p>
        )}
        {(changed || !slot.member) && (
          <Button
            variant="primary"
            size="small"
            disabled={!!run && !ready}
            onClick={() => {
              if (changed) send({ type: "configure", room, agent, run, preferences: { model, effort } });
              close();
            }}
          >
            {run ? `Restart ${names[agent]}` : "Save settings"}
          </Button>
        )}
      </div>
    </>
  );
}
