import { AgentLabel, Button, MenuItem, SelectField } from "../library";
import { ArrowLeft } from "lucide-react";
import { useState } from "react";
import { effortNames, efforts, profile, type Slot } from "../../../../core/protocol";
import type { Send } from "../hooks/useCouncil";

export function hasSettings(agent: string) {
  const { models, efforts } = profile(agent);
  return Boolean(Object.keys(models ?? {}).length || efforts?.length);
}
export function ModelPicker({ room, slot, send, close }: { room: string; slot: Slot; send: Send; close: () => void }) {
  const { agent, run, ready, preferences } = slot;
  const [model, setModel] = useState(preferences?.model ?? "");
  const [effort, setEffort] = useState(preferences?.effort ?? "");
  if (!hasSettings(agent)) return null;
  const { models, efforts: defaultEfforts, modelEfforts } = profile(agent);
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
        {models && (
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
            {Object.entries(models).map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </SelectField>
        )}
        {!!(defaultEfforts?.length || modelEfforts) && (
          <SelectField
            label="Reasoning"
            value={effort}
            disabled={!levels.length}
            onChange={(event) => setEffort(event.target.value)}
          >
            <option value="">{levels.length ? "Default" : "Automatic"}</option>
            {levels.map((value) => (
              <option key={value} value={value}>
                {effortNames[value] ?? value}
              </option>
            ))}
          </SelectField>
        )}
        {run && changed && !ready && <p>Wait until the agent is ready to change its settings.</p>}
        {run && changed && ready && (!model || (!effort && levels.length > 0)) && (
          <p>Default leaves the choice to the agent. It can keep its current setting.</p>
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
            {run ? "Apply changes" : "Save settings"}
          </Button>
        )}
      </div>
    </>
  );
}
