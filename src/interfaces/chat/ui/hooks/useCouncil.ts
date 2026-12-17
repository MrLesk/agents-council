import { profiles } from "../../../../agents/catalog";
import { useCallback, useEffect, useRef, useState } from "react";
import type { Command, Event, Workspace } from "../../../../core/protocol";

export type Send = (command: Command, files?: File[]) => void;
export type ScreenEvent = Exclude<Event, Workspace | { type: "error" }>;

export function fileInfo(files: File[]) {
  return files.map(({ name, size }) => ({ name, size }));
}

export function useCouncil() {
  const connection = useRef<WebSocket | null>(null);
  const outgoing = useRef(Promise.resolve());
  const terminal = useRef<((event: ScreenEvent) => void) | null>(null);
  const [workspace, setWorkspace] = useState<Workspace>();
  const [connected, setConnected] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    let retry: number;
    let room = new URLSearchParams(location.search).get("chat") ?? "";
    function connect() {
      const socket = new WebSocket(`ws://${location.host}/ws?room=${encodeURIComponent(room)}`);
      connection.current = socket;
      socket.onmessage = ({ data }) => {
        const event: Event = JSON.parse(data);
        if (event.type === "workspace") {
          if (event.catalog) {
            profiles.clear();
            for (const profile of event.catalog) profiles.set(profile.id, profile);
          }
          room = event.room.id;
          const query = event.room.turns.length || event.room.slots.some((s) => s.member) ? `?chat=${room}` : "";
          if (location.search !== query) history.replaceState(null, "", location.pathname + query);
          setWorkspace(event);
          setConnected(true);
        } else if (event.type === "error") setError(event.message);
        else terminal.current?.(event);
      };
      socket.onclose = () => {
        setConnected(false);
        retry = window.setTimeout(connect, 1000);
      };
    }
    connect();
    return () => {
      clearTimeout(retry);
      if (connection.current) {
        connection.current.onclose = null;
        connection.current.close();
      }
    };
  }, []);

  const send = useCallback<Send>((command, files) => {
    const socket = connection.current;
    if (socket?.readyState !== WebSocket.OPEN) {
      if (command.type !== "unwatch" && command.type !== "resize") setError("Connection lost. Nothing was sent.");
      return;
    }
    if (command.type === "send") setError("");
    // Keep a later chat switch behind the send while the browser reads the files.
    outgoing.current = outgoing.current
      .then(async () => {
        let data: string | ArrayBuffer;
        if (command.type === "send" && files?.length) {
          const header = JSON.stringify({ ...command, files: fileInfo(files) });
          try {
            data = await new Blob([header, "\n", ...files]).arrayBuffer();
          } catch {
            setError("Can’t read the attachments. Remove them and add them again.");
            return;
          }
        } else data = JSON.stringify(command);
        if (socket === connection.current && socket.readyState === WebSocket.OPEN) socket.send(data);
      })
      .catch(() => setError("Couldn’t send. Try again."));
  }, []);
  return { workspace, send, connected, error, setError, terminal };
}
