import { Alert, Button, Dialog, IconButton, MenuItem, MenuLabel, Popover, TextField } from "../library";
import {
  ArrowRight,
  ArrowUp,
  ChevronDown,
  ChevronRight,
  Folder,
  FolderOpen,
  FolderPlus,
  House,
  MessageCircle,
  Plus,
} from "lucide-react";
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { flushSync } from "react-dom";
import type { FolderListing, Project, Workspace } from "../../../../core/protocol";
import type { Send } from "../hooks/useCouncil";

function title(path: Project) {
  return path === null ? "No folder" : path.split(/[\\/]/).pop() || path;
}

function FolderPicker({
  start,
  select,
  cancel,
}: {
  start: string;
  select: (path: string) => void;
  cancel: () => void;
}) {
  const [path, setPath] = useState(start);
  const [listing, setListing] = useState<FolderListing>();
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const request = useRef<AbortController | null>(null);

  const browse = useCallback(async (input: string, choose?: (path: string) => void) => {
    request.current?.abort();
    const controller = new AbortController();
    request.current = controller;
    // Populate the path before browsing. A late directory listing must not
    // replace a path the user is already selecting or pasting over.
    setPath(input);
    setError("");
    setLoading(true);
    try {
      const result = await fetch("/folders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(input),
        signal: controller.signal,
      });
      if (!result.ok) throw new Error();
      const next: FolderListing = await result.json();
      if (controller.signal.aborted) return;
      setListing(next);
      choose?.(next.path);
    } catch {
      if (!controller.signal.aborted) setError("Can’t open this folder. Check the path and your access.");
    } finally {
      if (!controller.signal.aborted) setLoading(false);
    }
  }, []);

  useEffect(() => {
    void browse(start);
    return () => request.current?.abort();
  }, [start, browse]);

  return (
    <Dialog
      className="folder-picker"
      title="Choose a project folder"
      closeLabel="Close folder picker"
      onDismiss={cancel}
    >
      <form
        className="folder-bar"
        onSubmit={(event) => {
          event.preventDefault();
          void browse(path);
        }}
      >
        <IconButton icon={House} label="Home folder" onClick={() => browse("~")} />
        <IconButton
          icon={ArrowUp}
          label="Parent folder"
          disabled={!listing?.parent}
          onClick={() => listing?.parent && browse(listing.parent)}
        />
        <TextField
          label="Folder path"
          value={path}
          placeholder="Enter a folder path"
          autoComplete="off"
          spellCheck={false}
          onFocus={(event) => event.target.select()}
          onChange={(event) => {
            request.current?.abort();
            setLoading(false);
            setError("");
            setPath(event.target.value);
          }}
        />
        <IconButton icon={ArrowRight} type="submit" disabled={!path} label="Open folder" />
      </form>
      {error && <Alert>{error}</Alert>}
      <div className="subfolders" key={listing?.path} aria-busy={loading}>
        {listing?.folders.map((child) => (
          <MenuItem key={child} onClick={() => browse(child)}>
            <Folder />
            <span>{title(child)}</span>
            <ChevronRight />
          </MenuItem>
        ))}
        {listing && !listing.folders.length && <p>No subfolders</p>}
      </div>
      <div className="folder-bar">
        <Button variant="quiet" onClick={cancel}>
          Cancel
        </Button>
        <Button
          variant="primary"
          disabled={!path || loading}
          onClick={() => (path === listing?.path ? select(path) : browse(path, select))}
        >
          Use folder
        </Button>
      </div>
    </Dialog>
  );
}

interface Props {
  workspace: Workspace;
  placement: "sidebar" | "header" | "intro";
  send: Send;
  back: () => void;
}

export function Projects({ workspace, placement, send, back }: Props) {
  const { room, projects, cwd } = workspace;
  const sidebar = placement === "sidebar";
  const [browsing, setBrowsing] = useState<string>();
  const request = useRef<AbortController | null>(null);
  const openButton = useRef<HTMLButtonElement>(null);
  const live = room.slots.filter((s) => s.run);
  const busy = live.some((s) => !s.ready);
  const label = title(room.project);

  // Both project controls are keyed by chat and project. Discard a late choice on switch.
  useLayoutEffect(() => () => request.current?.abort(), []);

  useEffect(() => {
    if (!sidebar) return;
    function shortcut(event: KeyboardEvent) {
      if (
        event.defaultPrevented ||
        event.isComposing ||
        event.shiftKey ||
        event.altKey ||
        !(event.metaKey || event.ctrlKey) ||
        event.key.toLowerCase() !== "o" ||
        document.querySelector("dialog[open], .xterm")
      )
        return;
      event.preventDefault();
      if (!event.repeat) openButton.current?.click();
    }
    document.addEventListener("keydown", shortcut);
    return () => document.removeEventListener("keydown", shortcut);
  }, [sidebar]);

  function closePicker() {
    // A typed path is checked asynchronously. The modal must close before chat can take focus.
    if (browsing) flushSync(() => setBrowsing(undefined));
  }

  function cancel() {
    closePicker();
    if (placement === "intro") back();
  }

  async function openFolder() {
    if (request.current || browsing) return;
    const controller = new AbortController();
    request.current = controller;
    try {
      const response = await fetch("/folders/choose", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(room.project),
        signal: controller.signal,
      });
      if (!response.ok) throw new Error();
      const result: { path: Project } | { fallback: string } = await response.json();
      if (controller.signal.aborted) return;
      if ("fallback" in result) setBrowsing(result.fallback);
      else if (result.path) choose(result.path);
      else cancel();
    } catch {
      if (!controller.signal.aborted) setBrowsing("~");
    } finally {
      if (request.current === controller) request.current = null;
    }
  }

  function choose(project: Project) {
    if (room.project === project) return cancel();
    closePicker();
    if (
      !sidebar &&
      live.length &&
      !confirm(
        `Move this chat to ${project ?? "No folder"}?\n\nAgents will restart without the chat history. Your messages and draft stay in this chat. Files stay in place.`,
      )
    )
      return;
    back();
    if (sidebar) send({ type: "project", room: room.id, project });
    else send({ type: "move", room: room.id, from: room.project, project, runs: live.flatMap((s) => s.run ?? []) });
  }

  function options(close?: () => void) {
    function option(project: Project) {
      const active = project === room.project;
      const Icon = project === null ? MessageCircle : active ? FolderOpen : Folder;
      const name = title(project);
      const duplicate = projects.some((path) => path !== project && title(path) === name);
      return (
        <MenuItem
          key={project ?? "none"}
          selected={active}
          title={project ?? "Work without a project folder"}
          disabled={!sidebar && busy && !active}
          onClick={() => {
            close?.();
            choose(project);
          }}
        >
          <Icon />
          <span>
            {name}
            {project && (!sidebar || duplicate) && (
              <small>
                <bdi dir="ltr">{project}</bdi>
              </small>
            )}
          </span>
        </MenuItem>
      );
    }
    return (
      <>
        <div className="project-folders">{projects.map(option)}</div>
        {option(null)}
      </>
    );
  }

  return (
    <>
      {sidebar ? (
        <>
          <div className="section-label">
            Projects
            <IconButton
              icon={Plus}
              ref={openButton}
              title={navigator.platform.startsWith("Mac") ? "Open folder… (⌘O)" : "Open folder… (Ctrl+O)"}
              label="Open folder…"
              aria-keyshortcuts="Meta+O Control+O"
              onClick={openFolder}
            />
          </div>
          <nav className="projects" aria-label="Projects">
            {options()}
          </nav>
        </>
      ) : (
        <Popover
          variant={placement === "intro" ? "accent" : "bare"}
          className="chat-project"
          label={`Change project for this chat · ${label}`}
          align={placement === "intro" ? "center" : "left"}
          trigger={
            <>
              {room.project ? <Folder /> : <MessageCircle />}
              <span>{label}</span>
              <ChevronDown />
            </>
          }
        >
          {(close) => (
            <>
              <MenuLabel>{room.turns.length ? "Move this chat to" : "Project for this chat"}</MenuLabel>
              <div className="projects">{options(close)}</div>
              <MenuItem
                disabled={busy}
                onClick={() => {
                  close();
                  void openFolder();
                }}
                tone="accent"
              >
                <FolderPlus /> Open folder…
              </MenuItem>
              {busy && <p>Wait for agents to finish and clear any drafts in their terminals.</p>}
              {!room.project && (
                <p className="working-path">
                  Chat folder <span>{cwd}</span>
                </p>
              )}
            </>
          )}
        </Popover>
      )}
      {browsing && <FolderPicker start={browsing} select={choose} cancel={cancel} />}
    </>
  );
}
